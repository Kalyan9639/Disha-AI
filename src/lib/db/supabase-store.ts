import crypto from 'node:crypto';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AssessmentCommentRecord,
  AssessmentSpec,
  CareerPath,
  JourneyRecord,
  MentorNoteContent,
  NotePodcastRecord,
  NoteTranslationRecord,
  PathSource,
  PodcastDraftRecord,
  PodcastDurationMode,
  RoadmapModule,
  RoadmapRecord,
  RubricEvaluationResult,
  SkillNoteRecord,
  UsageLogRecord,
} from './types';
import type { LangStyleKey } from '../languages';

const PODCAST_BUCKET = 'podcasts';
const UUID_AUDIO_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp3|wav)$/i;

function mapJourney(row: Record<string, unknown>): JourneyRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    goalText: String(row.goal_text),
    preferredLang: String(row.preferred_lang) as LangStyleKey,
    paths: (row.paths as CareerPath[]) ?? [],
    activePathId: row.active_path_id ? String(row.active_path_id) : null,
    xpTotal: Number(row.xp_total ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapRoadmap(row: Record<string, unknown>): RoadmapRecord {
  return {
    id: String(row.id),
    journeyId: String(row.journey_id),
    userId: String(row.user_id),
    pathId: String(row.path_id),
    pathTitle: String(row.path_title),
    summary: String(row.summary),
    softSkillRatio: Number(row.soft_skill_ratio ?? 60),
    modules: (row.modules as RoadmapModule[]) ?? [],
    createdAt: String(row.created_at),
  };
}

function mapNote(row: Record<string, unknown>): SkillNoteRecord {
  return {
    id: String(row.id),
    roadmapId: String(row.roadmap_id),
    userId: String(row.user_id),
    skillSlug: String(row.skill_slug),
    moduleType: (String(row.module_type) === 'milestone' ? 'milestone' : 'concept'),
    baseLang: String(row.base_lang) as LangStyleKey,
    note: row.note as MentorNoteContent,
    assessment: (row.assessment as AssessmentSpec | null) ?? null,
    completed: Boolean(row.completed),
    selfCheckState: (row.self_check_state as number[]) ?? [],
    createdAt: String(row.created_at),
  };
}

function mapTranslation(row: Record<string, unknown>): NoteTranslationRecord {
  return {
    id: String(row.id),
    noteId: String(row.note_id),
    langStyle: String(row.lang_style) as LangStyleKey,
    translatedNote: row.translated_note as MentorNoteContent,
    translatedAssessmentPrompt: row.translated_assessment_prompt
      ? String(row.translated_assessment_prompt)
      : undefined,
    translatedAssessmentTitle: row.translated_assessment_title
      ? String(row.translated_assessment_title)
      : undefined,
    translatedIdealOutput: row.translated_ideal_output
      ? String(row.translated_ideal_output)
      : undefined,
    createdAt: String(row.created_at),
  };
}

function mapDraft(row: Record<string, unknown>): PodcastDraftRecord {
  return {
    id: String(row.id),
    noteId: String(row.note_id),
    langStyle: String(row.lang_style) as LangStyleKey,
    durationMinutes: (Number(row.duration_minutes) as 5 | 10 | 15) || 5,
    scriptText: String(row.script_text),
    charCount: Number(row.char_count),
    wordCount: Number(row.word_count),
    estimatedMinutes: Number(row.estimated_minutes),
    estimatedTtsCostInr: Number(row.estimated_tts_cost_inr),
    modelUsed: String(row.model_used),
    updatedAt: String(row.updated_at),
  };
}

function mapPodcast(row: Record<string, unknown>): NotePodcastRecord {
  return {
    id: String(row.id),
    noteId: String(row.note_id),
    langStyle: String(row.lang_style) as LangStyleKey,
    durationMode: String(row.duration_mode) as PodcastDurationMode,
    durationMinutes: row.duration_minutes
      ? (Number(row.duration_minutes) as 5 | 10 | 15)
      : undefined,
    codec: row.codec === 'wav' ? 'wav' : 'mp3',
    modelUsed: row.model_used ? String(row.model_used) : undefined,
    scriptText: String(row.script_text),
    audioUrl: String(row.audio_url),
    durationSeconds: Number(row.duration_seconds),
    charCount: Number(row.char_count),
    speakerId: String(row.speaker_id),
    createdAt: String(row.created_at),
  };
}

function mapComment(row: Record<string, unknown>): AssessmentCommentRecord {
  return {
    id: String(row.id),
    noteId: String(row.note_id),
    userId: String(row.user_id),
    authorRole: row.author_role === 'ai_mentor' ? 'ai_mentor' : 'user',
    commentKind: String(row.comment_kind) as AssessmentCommentRecord['commentKind'],
    inputMode: String(row.input_mode) as AssessmentCommentRecord['inputMode'],
    body: String(row.body),
    rubric: (row.rubric as RubricEvaluationResult | null) ?? null,
    createdAt: String(row.created_at),
  };
}

function hashQuery(query: string): string {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
}

/**
 * Production Supabase Postgres + Private Storage adapter.
 * Server-only: uses SUPABASE_SERVICE_ROLE_KEY (`sb_secret_...` or legacy JWT)
 * after Clerk `auth()` verifies the caller inside API routes.
 */
export class SupabaseStore {
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  // --- Journeys ---

  async listJourneys(userId: string): Promise<JourneyRecord[]> {
    const { data, error } = await this.client
      .from('journeys')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(`Supabase listJourneys failed: ${error.message}`);
    return (data ?? []).map(mapJourney);
  }

  async getJourney(journeyId: string): Promise<JourneyRecord | null> {
    const { data, error } = await this.client
      .from('journeys')
      .select('*')
      .eq('id', journeyId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getJourney failed: ${error.message}`);
    return data ? mapJourney(data) : null;
  }

  async createJourney(
    input: Omit<JourneyRecord, 'id' | 'createdAt' | 'updatedAt' | 'xpTotal'>
  ): Promise<JourneyRecord> {
    const { data, error } = await this.client
      .from('journeys')
      .insert({
        user_id: input.userId,
        goal_text: input.goalText,
        preferred_lang: input.preferredLang,
        paths: input.paths,
        active_path_id: input.activePathId ?? null,
        xp_total: 0,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Supabase createJourney failed: ${error.message}`);
    return mapJourney(data);
  }

  async updateJourney(
    journeyId: string,
    patch: Partial<Pick<JourneyRecord, 'activePathId' | 'preferredLang' | 'xpTotal'>>
  ): Promise<JourneyRecord | null> {
    const updateBody: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.activePathId !== undefined) updateBody.active_path_id = patch.activePathId;
    if (patch.preferredLang !== undefined) updateBody.preferred_lang = patch.preferredLang;
    if (patch.xpTotal !== undefined) updateBody.xp_total = patch.xpTotal;

    const { data, error } = await this.client
      .from('journeys')
      .update(updateBody)
      .eq('id', journeyId)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(`Supabase updateJourney failed: ${error.message}`);
    return data ? mapJourney(data) : null;
  }

  async addXpToJourney(journeyId: string, deltaXp: number): Promise<number> {
    const { data, error } = await this.client.rpc('add_journey_xp', {
      p_journey_id: journeyId,
      p_delta: deltaXp,
    });
    if (error) throw new Error(`Supabase addXpToJourney failed: ${error.message}`);
    return Number(data ?? 0);
  }

  async deleteJourney(journeyId: string, userId: string): Promise<boolean> {
    const existing = await this.getJourney(journeyId);
    if (!existing || existing.userId !== userId) return false;

    // Gather podcast storage paths before cascade delete
    const { data: rms } = await this.client
      .from('roadmaps')
      .select('id')
      .eq('journey_id', journeyId);
    const roadmapIds = (rms ?? []).map((r) => String(r.id));

    if (roadmapIds.length > 0) {
      const { data: notes } = await this.client
        .from('skill_notes')
        .select('id')
        .in('roadmap_id', roadmapIds);
      const noteIds = (notes ?? []).map((n) => String(n.id));

      if (noteIds.length > 0) {
        const { data: pods } = await this.client
          .from('podcasts')
          .select('storage_path')
          .in('note_id', noteIds);
        const paths = (pods ?? [])
          .map((p) => String(p.storage_path || ''))
          .filter(Boolean);
        if (paths.length > 0) {
          await this.client.storage.from(PODCAST_BUCKET).remove(paths);
        }
      }
    }

    const { error } = await this.client
      .from('journeys')
      .delete()
      .eq('id', journeyId)
      .eq('user_id', userId);
    if (error) throw new Error(`Supabase deleteJourney failed: ${error.message}`);
    return true;
  }

  // --- Roadmaps ---

  async listRoadmapsByJourney(journeyId: string): Promise<RoadmapRecord[]> {
    const { data, error } = await this.client
      .from('roadmaps')
      .select('*')
      .eq('journey_id', journeyId);
    if (error) throw new Error(`Supabase listRoadmapsByJourney failed: ${error.message}`);
    return (data ?? []).map(mapRoadmap);
  }

  async getRoadmapByPath(journeyId: string, pathId: string): Promise<RoadmapRecord | null> {
    const { data, error } = await this.client
      .from('roadmaps')
      .select('*')
      .eq('journey_id', journeyId)
      .eq('path_id', pathId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getRoadmapByPath failed: ${error.message}`);
    return data ? mapRoadmap(data) : null;
  }

  async getRoadmap(roadmapId: string): Promise<RoadmapRecord | null> {
    const { data, error } = await this.client
      .from('roadmaps')
      .select('*')
      .eq('id', roadmapId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getRoadmap failed: ${error.message}`);
    return data ? mapRoadmap(data) : null;
  }

  async createRoadmap(input: Omit<RoadmapRecord, 'id' | 'createdAt'>): Promise<RoadmapRecord> {
    const existing = await this.getRoadmapByPath(input.journeyId, input.pathId);
    if (existing) return existing;

    const { data, error } = await this.client
      .from('roadmaps')
      .insert({
        journey_id: input.journeyId,
        user_id: input.userId,
        path_id: input.pathId,
        path_title: input.pathTitle,
        summary: input.summary,
        soft_skill_ratio: input.softSkillRatio,
        modules: input.modules,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Supabase createRoadmap failed: ${error.message}`);
    return mapRoadmap(data);
  }

  // --- Skill Notes ---

  async listNotesByRoadmap(roadmapId: string): Promise<SkillNoteRecord[]> {
    const { data, error } = await this.client
      .from('skill_notes')
      .select('*')
      .eq('roadmap_id', roadmapId);
    if (error) throw new Error(`Supabase listNotesByRoadmap failed: ${error.message}`);
    return (data ?? []).map(mapNote);
  }

  async getNoteBySlug(roadmapId: string, skillSlug: string): Promise<SkillNoteRecord | null> {
    const { data, error } = await this.client
      .from('skill_notes')
      .select('*')
      .eq('roadmap_id', roadmapId)
      .eq('skill_slug', skillSlug)
      .maybeSingle();
    if (error) throw new Error(`Supabase getNoteBySlug failed: ${error.message}`);
    return data ? mapNote(data) : null;
  }

  async getNote(noteId: string): Promise<SkillNoteRecord | null> {
    const { data, error } = await this.client
      .from('skill_notes')
      .select('*')
      .eq('id', noteId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getNote failed: ${error.message}`);
    return data ? mapNote(data) : null;
  }

  async createNote(input: Omit<SkillNoteRecord, 'id' | 'createdAt'>): Promise<SkillNoteRecord> {
    const existing = await this.getNoteBySlug(input.roadmapId, input.skillSlug);
    if (existing) return existing;

    const { data, error } = await this.client
      .from('skill_notes')
      .insert({
        roadmap_id: input.roadmapId,
        user_id: input.userId,
        skill_slug: input.skillSlug,
        module_type: input.moduleType,
        base_lang: input.baseLang,
        note: input.note,
        assessment: input.assessment ?? null,
        completed: input.completed,
        self_check_state: input.selfCheckState ?? [],
      })
      .select('*')
      .single();
    if (error) throw new Error(`Supabase createNote failed: ${error.message}`);
    return mapNote(data);
  }

  async updateNote(
    noteId: string,
    patch: Partial<Pick<SkillNoteRecord, 'completed' | 'selfCheckState'>>
  ): Promise<SkillNoteRecord | null> {
    const body: Record<string, unknown> = {};
    if (patch.completed !== undefined) body.completed = patch.completed;
    if (patch.selfCheckState !== undefined) body.self_check_state = patch.selfCheckState;

    const { data, error } = await this.client
      .from('skill_notes')
      .update(body)
      .eq('id', noteId)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(`Supabase updateNote failed: ${error.message}`);
    return data ? mapNote(data) : null;
  }

  // --- Translations Cache ---

  async getTranslation(noteId: string, langStyle: string): Promise<NoteTranslationRecord | null> {
    const { data, error } = await this.client
      .from('note_translations')
      .select('*')
      .eq('note_id', noteId)
      .eq('lang_style', langStyle)
      .maybeSingle();
    if (error) throw new Error(`Supabase getTranslation failed: ${error.message}`);
    return data ? mapTranslation(data) : null;
  }

  async listTranslationsByNote(noteId: string): Promise<NoteTranslationRecord[]> {
    const { data, error } = await this.client
      .from('note_translations')
      .select('*')
      .eq('note_id', noteId);
    if (error) throw new Error(`Supabase listTranslationsByNote failed: ${error.message}`);
    return (data ?? []).map(mapTranslation);
  }

  async saveTranslation(
    input: Omit<NoteTranslationRecord, 'id' | 'createdAt'>
  ): Promise<NoteTranslationRecord> {
    const { data, error } = await this.client
      .from('note_translations')
      .upsert(
        {
          note_id: input.noteId,
          lang_style: input.langStyle,
          translated_note: input.translatedNote,
          translated_assessment_prompt: input.translatedAssessmentPrompt ?? null,
          translated_assessment_title: input.translatedAssessmentTitle ?? null,
          translated_ideal_output: input.translatedIdealOutput ?? null,
        },
        { onConflict: 'note_id,lang_style' }
      )
      .select('*')
      .single();
    if (error) throw new Error(`Supabase saveTranslation failed: ${error.message}`);
    return mapTranslation(data);
  }

  // --- Podcast Drafts (Gemma 4 English master cache) ---

  async listPodcastDraftsByNote(noteId: string): Promise<PodcastDraftRecord[]> {
    const { data, error } = await this.client
      .from('podcast_drafts')
      .select('*')
      .eq('note_id', noteId);
    if (error) throw new Error(`Supabase listPodcastDraftsByNote failed: ${error.message}`);
    return (data ?? []).map(mapDraft);
  }

  async getPodcastDraft(
    noteId: string,
    langStyle: string,
    durationMinutes: 5 | 10 | 15
  ): Promise<PodcastDraftRecord | null> {
    const { data, error } = await this.client
      .from('podcast_drafts')
      .select('*')
      .eq('note_id', noteId)
      .eq('lang_style', langStyle)
      .eq('duration_minutes', durationMinutes)
      .maybeSingle();
    if (error) throw new Error(`Supabase getPodcastDraft failed: ${error.message}`);
    return data ? mapDraft(data) : null;
  }

  async savePodcastDraft(
    input: Omit<PodcastDraftRecord, 'id' | 'updatedAt'>
  ): Promise<PodcastDraftRecord> {
    const { data, error } = await this.client
      .from('podcast_drafts')
      .upsert(
        {
          note_id: input.noteId,
          lang_style: input.langStyle,
          duration_minutes: input.durationMinutes,
          script_text: input.scriptText,
          char_count: input.charCount,
          word_count: input.wordCount,
          estimated_minutes: input.estimatedMinutes,
          estimated_tts_cost_inr: input.estimatedTtsCostInr,
          model_used: input.modelUsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'note_id,lang_style,duration_minutes' }
      )
      .select('*')
      .single();
    if (error) throw new Error(`Supabase savePodcastDraft failed: ${error.message}`);
    return mapDraft(data);
  }

  // --- Podcasts (Metadata in Postgres + Raw Binary MP3/WAV in Private Storage Bucket) ---

  async getPodcast(
    noteId: string,
    langStyle: string,
    durationMode: PodcastDurationMode
  ): Promise<NotePodcastRecord | null> {
    const { data, error } = await this.client
      .from('podcasts')
      .select('*')
      .eq('note_id', noteId)
      .eq('lang_style', langStyle)
      .eq('duration_mode', durationMode)
      .maybeSingle();
    if (error) throw new Error(`Supabase getPodcast failed: ${error.message}`);
    return data ? mapPodcast(data) : null;
  }

  async listPodcastsByNote(noteId: string): Promise<NotePodcastRecord[]> {
    const { data, error } = await this.client
      .from('podcasts')
      .select('*')
      .eq('note_id', noteId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(`Supabase listPodcastsByNote failed: ${error.message}`);
    return (data ?? []).map(mapPodcast);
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
    const { data: notes, error: nErr } = await this.client
      .from('skill_notes')
      .select('id, roadmap_id, skill_slug, note')
      .eq('user_id', userId);
    if (nErr) throw new Error(`Supabase listAllPodcasts notes failed: ${nErr.message}`);
    if (!notes || notes.length === 0) return [];

    const noteIds = notes.map((n) => String(n.id));
    const roadmapIds = Array.from(new Set(notes.map((n) => String(n.roadmap_id))));

    const [{ data: pods, error: pErr }, { data: rms, error: rErr }] = await Promise.all([
      this.client
        .from('podcasts')
        .select('*')
        .in('note_id', noteIds)
        .order('created_at', { ascending: false }),
      this.client.from('roadmaps').select('id, journey_id, path_title').in('id', roadmapIds),
    ]);
    if (pErr) throw new Error(`Supabase listAllPodcasts pods failed: ${pErr.message}`);
    if (rErr) throw new Error(`Supabase listAllPodcasts roadmaps failed: ${rErr.message}`);

    const journeyIds = Array.from(new Set((rms ?? []).map((r) => String(r.journey_id))));
    const { data: journeys, error: jErr } = await this.client
      .from('journeys')
      .select('id, goal_text')
      .in('id', journeyIds);
    if (jErr) throw new Error(`Supabase listAllPodcasts journeys failed: ${jErr.message}`);

    const noteMap = new Map(notes.map((n) => [String(n.id), n]));
    const roadmapMap = new Map((rms ?? []).map((r) => [String(r.id), r]));
    const journeyMap = new Map((journeys ?? []).map((j) => [String(j.id), j]));

    const items: Array<{
      podcast: NotePodcastRecord;
      noteHeadline: string;
      skillSlug: string;
      pathTitle: string;
      journeyId: string;
      goalText: string;
    }> = [];

    for (const row of pods ?? []) {
      const note = noteMap.get(String(row.note_id));
      if (!note) continue;
      const rm = roadmapMap.get(String(note.roadmap_id));
      const j = rm ? journeyMap.get(String(rm.journey_id)) : undefined;
      if (!rm || !j) continue;
      const noteContent = note.note as MentorNoteContent;
      items.push({
        podcast: mapPodcast(row),
        noteHeadline: noteContent?.headline ?? 'Lesson audio',
        skillSlug: String(note.skill_slug),
        pathTitle: String(rm.path_title),
        journeyId: String(j.id),
        goalText: String(j.goal_text),
      });
    }

    return items;
  }

  async deletePodcast(podcastId: string, userId: string): Promise<boolean> {
    const { data: pod } = await this.client
      .from('podcasts')
      .select('id, note_id, storage_path')
      .eq('id', podcastId)
      .maybeSingle();
    if (!pod) return false;

    const note = await this.getNote(String(pod.note_id));
    if (!note || note.userId !== userId) return false;

    if (pod.storage_path) {
      await this.client.storage.from(PODCAST_BUCKET).remove([String(pod.storage_path)]);
    }

    const { error } = await this.client.from('podcasts').delete().eq('id', podcastId);
    if (error) throw new Error(`Supabase deletePodcast failed: ${error.message}`);
    return true;
  }

  async savePodcast(
    input: Omit<NotePodcastRecord, 'id' | 'audioUrl' | 'createdAt'>,
    audioBuffer: Buffer
  ): Promise<NotePodcastRecord> {
    const ext = input.codec === 'mp3' ? 'mp3' : 'wav';
    const contentType = ext === 'mp3' ? 'audio/mpeg' : 'audio/wav';
    const id = crypto.randomUUID();
    const filename = `${id}.${ext}`;

    // Remove previous audio file if regenerating same slot
    const existing = await this.getPodcast(input.noteId, input.langStyle, input.durationMode);
    if (existing) {
      const oldFile = path.basename(existing.audioUrl);
      if (UUID_AUDIO_RX.test(oldFile)) {
        await this.client.storage.from(PODCAST_BUCKET).remove([oldFile]);
      }
      await this.client.from('podcasts').delete().eq('id', existing.id);
    }

    // Upload raw binary bytes directly over HTTPS (zero text encoding / zero corruption)
    const { error: uploadErr } = await this.client.storage
      .from(PODCAST_BUCKET)
      .upload(filename, audioBuffer, {
        contentType,
        upsert: true,
        cacheControl: '31536000',
      });
    if (uploadErr) {
      throw new Error(`Supabase audio upload failed: ${uploadErr.message}`);
    }

    const { data, error } = await this.client
      .from('podcasts')
      .insert({
        id,
        note_id: input.noteId,
        lang_style: input.langStyle,
        duration_mode: input.durationMode,
        duration_minutes: input.durationMinutes ?? null,
        codec: ext,
        model_used: input.modelUsed ?? null,
        script_text: input.scriptText,
        storage_path: filename,
        audio_url: `/api/podcasts/file/${filename}`,
        duration_seconds: input.durationSeconds,
        char_count: input.charCount,
        speaker_id: input.speakerId,
      })
      .select('*')
      .single();
    if (error) {
      await this.client.storage.from(PODCAST_BUCKET).remove([filename]);
      throw new Error(`Supabase savePodcast metadata failed: ${error.message}`);
    }

    return mapPodcast(data);
  }

  /** Local filesystem helper returns null on Supabase; route uses getPodcastSignedUrl instead. */
  getPodcastFilePath(): string | null {
    return null;
  }

  /** Generates a short-lived signed URL for direct byte-range streaming from Supabase Storage. */
  async getPodcastSignedUrl(filename: string, expiresInSeconds = 3600): Promise<string | null> {
    if (!UUID_AUDIO_RX.test(filename)) return null;
    const { data, error } = await this.client.storage
      .from(PODCAST_BUCKET)
      .createSignedUrl(filename, expiresInSeconds);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  }

  // --- Assessment Comments ---

  async listComments(noteId: string): Promise<AssessmentCommentRecord[]> {
    const { data, error } = await this.client
      .from('assessment_comments')
      .select('*')
      .eq('note_id', noteId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(`Supabase listComments failed: ${error.message}`);
    return (data ?? []).map(mapComment);
  }

  async addComment(
    input: Omit<AssessmentCommentRecord, 'id' | 'createdAt'>
  ): Promise<AssessmentCommentRecord> {
    const { data, error } = await this.client
      .from('assessment_comments')
      .insert({
        note_id: input.noteId,
        user_id: input.userId,
        author_role: input.authorRole,
        comment_kind: input.commentKind,
        input_mode: input.inputMode,
        body: input.body,
        rubric: input.rubric ?? null,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Supabase addComment failed: ${error.message}`);
    return mapComment(data);
  }

  // --- Usage Logs ---

  async countRecentUsage(
    userId: string,
    action: UsageLogRecord['action'],
    windowMs: number
  ): Promise<number> {
    const cutoff = new Date(Date.now() - windowMs).toISOString();
    const { count, error } = await this.client
      .from('usage_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('action', action)
      .gte('created_at', cutoff);
    if (error) throw new Error(`Supabase countRecentUsage failed: ${error.message}`);
    return count ?? 0;
  }

  async logUsage(input: Omit<UsageLogRecord, 'id' | 'createdAt'>): Promise<void> {
    const { error } = await this.client.from('usage_logs').insert({
      user_id: input.userId,
      action: input.action,
      estimated_cost_inr: input.estimatedCostInr,
    });
    if (error) {
      // Usage logging should not crash a user's successful action
      console.warn('Supabase logUsage warning:', error.message);
    }
  }

  // --- Tavily Shared 24h Cache ---

  async getSearchCache(query: string, ttlMs: number): Promise<PathSource[] | null> {
    const key = hashQuery(query);
    const { data, error } = await this.client
      .from('search_cache')
      .select('results, cached_at')
      .eq('query_hash', key)
      .maybeSingle();
    if (error || !data) return null;
    if (Date.now() - new Date(String(data.cached_at)).getTime() > ttlMs) return null;
    return (data.results as PathSource[]) ?? null;
  }

  async setSearchCache(query: string, results: PathSource[]): Promise<void> {
    const key = hashQuery(query);
    const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
    await this.client.from('search_cache').upsert(
      {
        query_hash: key,
        query: normalized,
        results,
        cached_at: new Date().toISOString(),
      },
      { onConflict: 'query_hash' }
    );
  }
}
