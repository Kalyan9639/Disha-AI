import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AssessmentCommentRecord,
  JourneyRecord,
  LocalDbSnapshot,
  NotePodcastRecord,
  NoteTranslationRecord,
  PathSource,
  PodcastDraftRecord,
  PodcastDurationMode,
  RoadmapRecord,
  SkillNoteRecord,
  UsageLogRecord,
} from './types';

function emptySnapshot(): LocalDbSnapshot {
  return {
    journeys: [],
    roadmaps: [],
    notes: [],
    translations: [],
    podcastDrafts: [],
    podcasts: [],
    comments: [],
    usageLogs: [],
    searchCache: [],
  };
}

function getDataDir(): string {
  const configured = process.env.LOCAL_DATA_DIR || '.local-data';
  return path.isAbsolute(configured)
    ? configured
    : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
}

/**
 * Simple in-process async mutex so concurrent Next.js route calls never clobber db.json.
 */
let writeChain: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeChain.then(fn, fn);
  writeChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export class LocalJsonStore {
  private readonly dataDir: string;
  private readonly dbPath: string;
  private readonly podcastsDir: string;

  constructor(customDataDir?: string) {
    this.dataDir = customDataDir ?? getDataDir();
    this.dbPath = path.join(this.dataDir, 'db.json');
    this.podcastsDir = path.join(this.dataDir, 'podcasts');
  }

  private async ensureDirs(): Promise<void> {
    await fs.mkdir(this.podcastsDir, { recursive: true });
  }

  private async readDb(): Promise<LocalDbSnapshot> {
    await this.ensureDirs();
    try {
      const raw = await fs.readFile(this.dbPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDbSnapshot>;
      return {
        journeys: parsed.journeys ?? [],
        roadmaps: parsed.roadmaps ?? [],
        notes: parsed.notes ?? [],
        translations: parsed.translations ?? [],
        podcastDrafts: parsed.podcastDrafts ?? [],
        podcasts: parsed.podcasts ?? [],
        comments: parsed.comments ?? [],
        usageLogs: parsed.usageLogs ?? [],
        searchCache: parsed.searchCache ?? [],
      };
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return emptySnapshot();
      }
      throw error;
    }
  }

  private async writeDb(db: LocalDbSnapshot): Promise<void> {
    await this.ensureDirs();
    const tmpPath = `${this.dbPath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, this.dbPath);
  }

  // --- Journeys ---

  async listJourneys(userId: string): Promise<JourneyRecord[]> {
    const db = await this.readDb();
    return db.journeys
      .filter((j) => j.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getJourney(journeyId: string): Promise<JourneyRecord | null> {
    const db = await this.readDb();
    return db.journeys.find((j) => j.id === journeyId) ?? null;
  }

  async createJourney(
    input: Omit<JourneyRecord, 'id' | 'createdAt' | 'updatedAt' | 'xpTotal'>
  ): Promise<JourneyRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const now = new Date().toISOString();
      const record: JourneyRecord = {
        ...input,
        id: crypto.randomUUID(),
        xpTotal: 0,
        createdAt: now,
        updatedAt: now,
      };
      db.journeys.push(record);
      await this.writeDb(db);
      return record;
    });
  }

  async updateJourney(
    journeyId: string,
    patch: Partial<Pick<JourneyRecord, 'activePathId' | 'preferredLang' | 'xpTotal'>>
  ): Promise<JourneyRecord | null> {
    return withLock(async () => {
      const db = await this.readDb();
      const idx = db.journeys.findIndex((j) => j.id === journeyId);
      if (idx === -1) return null;
      db.journeys[idx] = {
        ...db.journeys[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      await this.writeDb(db);
      return db.journeys[idx];
    });
  }

  async addXpToJourney(journeyId: string, deltaXp: number): Promise<number> {
    return withLock(async () => {
      const db = await this.readDb();
      const idx = db.journeys.findIndex((j) => j.id === journeyId);
      if (idx === -1) return 0;
      db.journeys[idx].xpTotal += deltaXp;
      db.journeys[idx].updatedAt = new Date().toISOString();
      await this.writeDb(db);
      return db.journeys[idx].xpTotal;
    });
  }

  async deleteJourney(journeyId: string, userId: string): Promise<boolean> {
    return withLock(async () => {
      const db = await this.readDb();
      const target = db.journeys.find((j) => j.id === journeyId && j.userId === userId);
      if (!target) return false;
      const roadmapIds = new Set(db.roadmaps.filter((r) => r.journeyId === journeyId).map((r) => r.id));
      const noteIds = new Set(db.notes.filter((n) => roadmapIds.has(n.roadmapId)).map((n) => n.id));
      const podcastFilesToDelete = db.podcasts
        .filter((p) => noteIds.has(p.noteId))
        .map((p) => path.basename(p.audioUrl));

      db.journeys = db.journeys.filter((j) => j.id !== journeyId);
      db.roadmaps = db.roadmaps.filter((r) => r.journeyId !== journeyId);
      db.notes = db.notes.filter((n) => !roadmapIds.has(n.roadmapId));
      db.translations = db.translations.filter((t) => !noteIds.has(t.noteId));
      db.podcastDrafts = (db.podcastDrafts ?? []).filter((d) => !noteIds.has(d.noteId));
      db.podcasts = db.podcasts.filter((p) => !noteIds.has(p.noteId));
      db.comments = db.comments.filter((c) => !noteIds.has(c.noteId));
      await this.writeDb(db);

      for (const file of podcastFilesToDelete) {
        if (this.getPodcastFilePath(file)) {
          await fs.unlink(path.join(this.podcastsDir, file)).catch(() => undefined);
        }
      }
      return true;
    });
  }

  // --- Roadmaps ---

  async listRoadmapsByJourney(journeyId: string): Promise<RoadmapRecord[]> {
    const db = await this.readDb();
    return db.roadmaps.filter((r) => r.journeyId === journeyId);
  }

  async getRoadmapByPath(journeyId: string, pathId: string): Promise<RoadmapRecord | null> {
    const db = await this.readDb();
    return db.roadmaps.find((r) => r.journeyId === journeyId && r.pathId === pathId) ?? null;
  }

  async getRoadmap(roadmapId: string): Promise<RoadmapRecord | null> {
    const db = await this.readDb();
    return db.roadmaps.find((r) => r.id === roadmapId) ?? null;
  }

  async createRoadmap(input: Omit<RoadmapRecord, 'id' | 'createdAt'>): Promise<RoadmapRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const existing = db.roadmaps.find(
        (r) => r.journeyId === input.journeyId && r.pathId === input.pathId
      );
      if (existing) return existing;
      const record: RoadmapRecord = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.roadmaps.push(record);
      await this.writeDb(db);
      return record;
    });
  }

  // --- Skill Notes ---

  async listNotesByRoadmap(roadmapId: string): Promise<SkillNoteRecord[]> {
    const db = await this.readDb();
    return db.notes.filter((n) => n.roadmapId === roadmapId);
  }

  async getNoteBySlug(roadmapId: string, skillSlug: string): Promise<SkillNoteRecord | null> {
    const db = await this.readDb();
    return db.notes.find((n) => n.roadmapId === roadmapId && n.skillSlug === skillSlug) ?? null;
  }

  async getNote(noteId: string): Promise<SkillNoteRecord | null> {
    const db = await this.readDb();
    return db.notes.find((n) => n.id === noteId) ?? null;
  }

  async createNote(input: Omit<SkillNoteRecord, 'id' | 'createdAt'>): Promise<SkillNoteRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const existing = db.notes.find(
        (n) => n.roadmapId === input.roadmapId && n.skillSlug === input.skillSlug
      );
      if (existing) return existing;
      const record: SkillNoteRecord = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.notes.push(record);
      await this.writeDb(db);
      return record;
    });
  }

  async updateNote(
    noteId: string,
    patch: Partial<Pick<SkillNoteRecord, 'completed' | 'selfCheckState'>>
  ): Promise<SkillNoteRecord | null> {
    return withLock(async () => {
      const db = await this.readDb();
      const idx = db.notes.findIndex((n) => n.id === noteId);
      if (idx === -1) return null;
      db.notes[idx] = { ...db.notes[idx], ...patch };
      await this.writeDb(db);
      return db.notes[idx];
    });
  }

  // --- Translations Cache ---

  async getTranslation(noteId: string, langStyle: string): Promise<NoteTranslationRecord | null> {
    const db = await this.readDb();
    return db.translations.find((t) => t.noteId === noteId && t.langStyle === langStyle) ?? null;
  }

  async listTranslationsByNote(noteId: string): Promise<NoteTranslationRecord[]> {
    const db = await this.readDb();
    return db.translations.filter((t) => t.noteId === noteId);
  }

  async saveTranslation(
    input: Omit<NoteTranslationRecord, 'id' | 'createdAt'>
  ): Promise<NoteTranslationRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const existingIdx = db.translations.findIndex(
        (t) => t.noteId === input.noteId && t.langStyle === input.langStyle
      );
      const record: NoteTranslationRecord = {
        ...input,
        id: existingIdx === -1 ? crypto.randomUUID() : db.translations[existingIdx].id,
        createdAt: new Date().toISOString(),
      };
      if (existingIdx === -1) {
        db.translations.push(record);
      } else {
        db.translations[existingIdx] = record;
      }
      await this.writeDb(db);
      return record;
    });
  }

  // --- Podcast Drafts (Editable Gemma 4 scripts saved before spending Bulbul credits) ---

  async listPodcastDraftsByNote(noteId: string): Promise<PodcastDraftRecord[]> {
    const db = await this.readDb();
    return (db.podcastDrafts ?? []).filter((d) => d.noteId === noteId);
  }

  async getPodcastDraft(
    noteId: string,
    langStyle: string,
    durationMinutes: 5 | 10 | 15
  ): Promise<PodcastDraftRecord | null> {
    const db = await this.readDb();
    return (
      (db.podcastDrafts ?? []).find(
        (d) =>
          d.noteId === noteId &&
          d.langStyle === langStyle &&
          d.durationMinutes === durationMinutes
      ) ?? null
    );
  }

  async savePodcastDraft(
    input: Omit<PodcastDraftRecord, 'id' | 'updatedAt'>
  ): Promise<PodcastDraftRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const drafts = db.podcastDrafts ?? [];
      const existingIdx = drafts.findIndex(
        (d) =>
          d.noteId === input.noteId &&
          d.langStyle === input.langStyle &&
          d.durationMinutes === input.durationMinutes
      );
      const record: PodcastDraftRecord = {
        ...input,
        id: existingIdx === -1 ? crypto.randomUUID() : drafts[existingIdx].id,
        updatedAt: new Date().toISOString(),
      };
      if (existingIdx === -1) {
        drafts.push(record);
      } else {
        drafts[existingIdx] = record;
      }
      db.podcastDrafts = drafts;
      await this.writeDb(db);
      return record;
    });
  }

  // --- Podcasts Cache (JSON metadata + local .mp3 or legacy .wav binary) ---

  async getPodcast(
    noteId: string,
    langStyle: string,
    durationMode: PodcastDurationMode
  ): Promise<NotePodcastRecord | null> {
    const db = await this.readDb();
    return (
      db.podcasts.find(
        (p) =>
          p.noteId === noteId && p.langStyle === langStyle && p.durationMode === durationMode
      ) ?? null
    );
  }

  async listPodcastsByNote(noteId: string): Promise<NotePodcastRecord[]> {
    const db = await this.readDb();
    return db.podcasts
      .filter((p) => p.noteId === noteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listAllPodcastsForUser(userId: string): Promise<
    Array<{
      podcast: NotePodcastRecord;
      noteHeadline: string;
      skillSlug: string;
      pathTitle: string;
      journeyId: string;
      goalText: string;
    }>
  > {
    const db = await this.readDb();
    const noteMap = new Map(db.notes.filter((n) => n.userId === userId).map((n) => [n.id, n]));
    const roadmapMap = new Map(
      db.roadmaps.filter((r) => r.userId === userId).map((r) => [r.id, r])
    );
    const journeyMap = new Map(
      db.journeys.filter((j) => j.userId === userId).map((j) => [j.id, j])
    );

    const items: Array<{
      podcast: NotePodcastRecord;
      noteHeadline: string;
      skillSlug: string;
      pathTitle: string;
      journeyId: string;
      goalText: string;
    }> = [];

    for (const podcast of db.podcasts) {
      const note = noteMap.get(podcast.noteId);
      if (!note) continue;
      const roadmap = roadmapMap.get(note.roadmapId);
      const journey = roadmap ? journeyMap.get(roadmap.journeyId) : undefined;
      if (!roadmap || !journey) continue;
      items.push({
        podcast,
        noteHeadline: note.note.headline,
        skillSlug: note.skillSlug,
        pathTitle: roadmap.pathTitle,
        journeyId: journey.id,
        goalText: journey.goalText,
      });
    }

    return items.sort((a, b) => b.podcast.createdAt.localeCompare(a.podcast.createdAt));
  }

  async deletePodcast(podcastId: string, userId: string): Promise<boolean> {
    return withLock(async () => {
      const db = await this.readDb();
      const idx = db.podcasts.findIndex((p) => p.id === podcastId);
      if (idx === -1) return false;
      const target = db.podcasts[idx];
      const note = db.notes.find((n) => n.id === target.noteId);
      if (!note || note.userId !== userId) return false;
      const file = path.basename(target.audioUrl);
      db.podcasts.splice(idx, 1);
      await this.writeDb(db);
      if (this.getPodcastFilePath(file)) {
        await fs.unlink(path.join(this.podcastsDir, file)).catch(() => undefined);
      }
      return true;
    });
  }

  async savePodcast(
    input: Omit<NotePodcastRecord, 'id' | 'audioUrl' | 'createdAt'>,
    audioBuffer: Buffer
  ): Promise<NotePodcastRecord> {
    await this.ensureDirs();
    const ext = input.codec === 'mp3' ? 'mp3' : 'wav';
    const id = crypto.randomUUID();
    const filename = `${id}.${ext}`;
    const filePath = path.join(/*turbopackIgnore: true*/ this.podcastsDir, filename);
    await fs.writeFile(filePath, audioBuffer);

    return withLock(async () => {
      const db = await this.readDb();
      const existingIdx = db.podcasts.findIndex(
        (p) =>
          p.noteId === input.noteId &&
          p.langStyle === input.langStyle &&
          p.durationMode === input.durationMode
      );
      if (existingIdx !== -1) {
        const oldFile = path.basename(db.podcasts[existingIdx].audioUrl);
        if (this.getPodcastFilePath(oldFile)) {
          await fs.unlink(path.join(this.podcastsDir, oldFile)).catch(() => undefined);
        }
        db.podcasts.splice(existingIdx, 1);
      }
      const record: NotePodcastRecord = {
        ...input,
        id,
        codec: ext,
        audioUrl: `/api/podcasts/file/${filename}`,
        createdAt: new Date().toISOString(),
      };
      db.podcasts.push(record);
      await this.writeDb(db);
      return record;
    });
  }

  getPodcastFilePath(filename: string): string | null {
    // Strictly allow UUID.mp3 or UUID.wav only (prevents any path traversal)
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp3|wav)$/i.test(filename)
    ) {
      return null;
    }
    return path.join(this.podcastsDir, filename);
  }

  // --- Assessment Comments (X-style Thread) ---

  async listComments(noteId: string): Promise<AssessmentCommentRecord[]> {
    const db = await this.readDb();
    return db.comments
      .filter((c) => c.noteId === noteId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addComment(
    input: Omit<AssessmentCommentRecord, 'id' | 'createdAt'>
  ): Promise<AssessmentCommentRecord> {
    return withLock(async () => {
      const db = await this.readDb();
      const record: AssessmentCommentRecord = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.comments.push(record);
      await this.writeDb(db);
      return record;
    });
  }

  // --- Usage Logs (Credit-Protection Rate Limits) ---

  async countRecentUsage(
    userId: string,
    action: UsageLogRecord['action'],
    windowMs: number
  ): Promise<number> {
    const db = await this.readDb();
    const cutoff = Date.now() - windowMs;
    return db.usageLogs.filter(
      (u) => u.userId === userId && u.action === action && new Date(u.createdAt).getTime() >= cutoff
    ).length;
  }

  async logUsage(input: Omit<UsageLogRecord, 'id' | 'createdAt'>): Promise<void> {
    await withLock(async () => {
      const db = await this.readDb();
      db.usageLogs.push({
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      });
      // Keep log file compact
      if (db.usageLogs.length > 2000) {
        db.usageLogs = db.usageLogs.slice(-1000);
      }
      await this.writeDb(db);
    });
  }

  // --- Persistent Tavily Search Cache (protects 500-credit Tavily limit across restarts!) ---

  async getSearchCache(query: string, ttlMs: number): Promise<PathSource[] | null> {
    const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const queryHash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
    const db = await this.readDb();
    const hit = db.searchCache.find((c) => c.queryHash === queryHash);
    if (!hit) return null;
    if (Date.now() - new Date(hit.cachedAt).getTime() > ttlMs) return null;
    return hit.results;
  }

  async setSearchCache(query: string, results: PathSource[]): Promise<void> {
    const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const queryHash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
    await withLock(async () => {
      const db = await this.readDb();
      const idx = db.searchCache.findIndex((c) => c.queryHash === queryHash);
      const entry = {
        queryHash,
        query: normalized,
        results,
        cachedAt: new Date().toISOString(),
      };
      if (idx === -1) db.searchCache.push(entry);
      else db.searchCache[idx] = entry;
      if (db.searchCache.length > 200) {
        db.searchCache = db.searchCache.slice(-200);
      }
      await this.writeDb(db);
    });
  }
}
