// Script, scene map and a first-guess timing (words / 3.05 per second), shared by tests and cue generation.
export const SENTENCES = [
  "Bubbles in a soda rise in thin lines, not from everywhere.",
  "Each line starts from the same tiny spot.",
  "Soda is full of dissolved carbon dioxide gas.",
  "The gas wants to escape, but it needs a place to start a bubble.",
  "Smooth glass gives it almost nowhere to start.",
  "Tiny scratches and bits of fiber on the glass trap small pockets of air.",
  "Gas gathers in a pocket and grows into a bubble.",
  "The bubble rises and leaves a little air behind.",
  "The next bubble starts in the same spot.",
  "That is why each spot makes a steady line of bubbles.",
];
export const SCENES: { id: string; sentences: [number, number] }[] = [
  { id: "hook", sentences: [0, 1] },
  { id: "gas", sentences: [2, 2] },
  { id: "need", sentences: [3, 4] },
  { id: "scratch", sentences: [5, 6] },
  { id: "release", sentences: [7, 8] },
  { id: "close", sentences: [9, 9] },
];
export const WPS = 3.05, GAP = 0.35, START = 0.2, TAIL = 0.6;

export function estimateTimes(sentences = SENTENCES): { starts: number[]; total: number } {
  const starts: number[] = [];
  let t = START;
  for (const s of sentences) { starts.push(t); t += s.split(/\s+/).length / WPS + GAP; }
  return { starts, total: t + TAIL };
}

export type Span = { id: string; from: number; to: number; marks: number[]; len: number };
export function sceneSpans(starts: number[], total: number): Span[] {
  return SCENES.map((s, n) => {
    const from = n === 0 ? 0 : starts[s.sentences[0]];
    const next = SCENES[n + 1];
    const to = next ? starts[next.sentences[0]] : total;
    const marks: number[] = [];
    for (let k = s.sentences[0]; k <= s.sentences[1]; k++) marks.push(starts[k] - from);
    return { id: s.id, from, to, marks, len: to - from };
  });
}
