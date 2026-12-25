/**
 * Sentence-aware text chunker for Sarvam Mayura v1 (1,000-char cap)
 * and Bulbul v4-flash (2,500-char cap).
 */

export function chunkTextByMaxChars(input: string, maxChars: number): string[] {
  const text = input.replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  if (text.length <= maxChars) return [text];

  // Split preserving sentence terminators (including Devanagari danda `।`)
  const sentences = text
    .split(/(?<=[.!?।|\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    // Handle a single giant sentence longer than maxChars
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(/\s+/);
      let piece = '';
      for (const word of words) {
        if (word.length > maxChars) {
          if (piece) {
            chunks.push(piece.trim());
            piece = '';
          }
          for (let i = 0; i < word.length; i += maxChars) {
            chunks.push(word.slice(i, i + maxChars));
          }
          continue;
        }
        const candidate = piece ? `${piece} ${word}` : word;
        if (candidate.length <= maxChars) {
          piece = candidate;
        } else {
          if (piece) chunks.push(piece.trim());
          piece = word;
        }
      }
      if (piece) current = piece;
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current.trim());
      current = sentence;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export const MAYURA_SAFE_CHUNK_SIZE = 880;
export const BULBUL_SAFE_CHUNK_SIZE = 2150;
