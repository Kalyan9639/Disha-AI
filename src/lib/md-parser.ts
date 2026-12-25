/**
 * Resilient Markdown Key-Value Parser for LLM Outputs.
 *
 * Replaces brittle JSON generation (`response_format: json_object`) with natural
 * Markdown blocks that LLMs generate far more reliably without escaping bugs:
 *
 * Single object:
 *   # keyword1
 *   value1
 *   ---
 *   # keyword2
 *   value2
 *
 * Multiple records:
 *   ===
 *   # title
 *   Path One
 *   ---
 *   # summary
 *   ...
 *   ===
 *   # title
 *   Path Two
 */

/**
 * Strips outer markdown code fences (```md ... ```) if the model wraps the whole reply.
 */
function stripOuterFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:markdown|md|text)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

/**
 * Normalizes a `# keyword` label into a lowercase snake_case lookup key.
 */
function normalizeKey(rawKey: string): string {
  return rawKey
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Parses a single `# keyword\nvalue\n---\n# keyword2\nvalue2` Markdown block
 * into a flat `Record<string, string>`.
 * Tolerates:
 * - `#keyword` OR `# keyword` OR `## keyword`
 * - `---`, `...`, or omitted separator before the next `# keyword`
 * - multi-line values containing quotes, colons, ₹ symbols, or regional scripts
 */
export function parseMarkdownKV(rawInput: string): Record<string, string> {
  const text = stripOuterFence(rawInput);
  if (!text) return {};

  const result: Record<string, string> = {};
  // Split into sections separated by lines that start with `#` or `##` followed by a key token
  const lines = text.split(/\r?\n/);

  let currentKey: string | null = null;
  let buffer: string[] = [];

  function flush() {
    if (!currentKey) return;
    // Drop trailing separator lines (`---` or `...`) and surrounding blank lines
    const cleanedLines = [...buffer];
    while (
      cleanedLines.length > 0 &&
      /^\s*(?:---+|\.\.\.+)\s*$/.test(cleanedLines[cleanedLines.length - 1])
    ) {
      cleanedLines.pop();
    }
    const value = cleanedLines.join('\n').trim();
    if (value) {
      result[currentKey] = value;
    }
    currentKey = null;
    buffer = [];
  }

  for (const line of lines) {
    // Ignore standalone divider lines outside values
    if (/^\s*(?:---+|\.\.\.+)\s*$/.test(line)) {
      if (currentKey) {
        flush();
      }
      continue;
    }

    // Match `# key`, `#key`, `## key`, `##key` (up to 48 chars so prose headers inside body don't falsely split)
    const headerMatch = line.match(/^#{1,3}\s*([a-zA-Z][a-zA-Z0-9_\- ]{0,42})\s*:?\s*$/);
    if (headerMatch) {
      flush();
      currentKey = normalizeKey(headerMatch[1]);
      continue;
    }

    if (currentKey) {
      buffer.push(line);
    }
  }

  flush();
  return result;
}

/**
 * Splits a multi-record Markdown output separated by `===` lines and parses each block.
 * Falls back to splitting on repeated `# title` headers if the model forgets `===`.
 */
export function parseMarkdownRecords(
  rawInput: string,
  primaryKey = 'title'
): Array<Record<string, string>> {
  const text = stripOuterFence(rawInput);
  if (!text) return [];

  let blocks = text
    .split(/^\s*={3,}\s*$/m)
    .map((b) => b.trim())
    .filter(Boolean);

  // Fallback if model omitted `===` markers between repeated items
  if (blocks.length <= 1) {
    const keyRx = new RegExp(`(?=^#{1,3}\\s*${primaryKey}\\s*:?\\s*$)`, 'gim');
    const altBlocks = text
      .split(keyRx)
      .map((b) => b.trim())
      .filter(Boolean);
    if (altBlocks.length > 1) {
      blocks = altBlocks;
    }
  }

  return blocks
    .map((block) => parseMarkdownKV(block))
    .filter((rec) => Object.keys(rec).length >= 2);
}

/**
 * Parses pipe-separated, comma-separated, or bulleted Markdown lists into a clean string array.
 */
export function parseListField(raw: string | undefined, maxItems = 6): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const byLines = trimmed
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  if (byLines.length > 1) {
    return byLines.slice(0, maxItems);
  }

  const sep = trimmed.includes('|') ? '|' : ',';
  return trimmed
    .split(sep)
    .map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Extracts integer citation indices (e.g. "1, 3, [5]" -> [1, 3, 5]).
 */
export function parseIntList(raw: string | undefined): number[] {
  if (!raw) return [];
  const matches = raw.match(/\d+/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)));
}
