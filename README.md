# Why soda bubbles rise in lines: complete Remotion + Three.js project

A self-contained project: push it to an empty GitHub repo and run the workflow.

## Run it
- **GitHub:** copy `github-workflows/render-soda-video.yml` to `.github/workflows/`, then Actions -> Render soda bubbles video.
  First run `frames: 0-150`, then `600-750`, then `all`.
- **Locally:** `npm install`, `npm run data`, `npm start` (Remotion Studio), `npm run render`.
- **Tests (no browser):** `npm test` (74 + project checks, includes the sound-density audit).

## The six scenes (composition `SodaBubbles`, 720x1280, 30 fps, about 38 s)
| Scene | Sentences | Picture |
|---|---|---|
| hook | 1-2 | glass fills; five thin lines of bubbles start, each from one tiny spot (rings mark the spots) |
| gas | 3 | dissolved CO2 dots drift through the whole liquid; one pill "Dissolved CO₂" |
| need | 4-5 | macro view of the wall: dots jostle and want out, then bounce off smooth glass and never start a bubble |
| scratch | 6-7 | a scratch is carved, a fiber slides in, an air pocket forms; gas dots stream into it and it swells |
| release | 8-9 | the bubble lets go and rises, a small stub of air stays, the next bubble grows in the same spot |
| close | 10 | back to the glass: every spot makes a steady line; the camera returns to the first frame so it loops |

## What is in the picture (all from `src/lib/soda.ts`, all tested)
- Every bubble of a line is born at exactly its site's spot; the line stays thin (sideways wobble < 0.025 units).
- Bubbles leave at perfectly even time spacing per site (that is the "steady line"); they speed up and grow as they rise.
- Dots can never enter smooth glass; no pocket exists before the scratch/fiber appears.
- After each release a small pocket stays (never back to zero) and the next bubble leaves from the same coordinates.

## Files
`script.txt`, `src/data/sodabubbles.plan.json`, `src/lib/{soda,sodaPlan,sodaEvents}.ts` (pure model, beats, events),
`src/three/SodaParts.tsx`, `src/components/SodaFx.tsx`, `src/scenes/SodaScenes.tsx`, plus the shared project files
(`Root`, `Short`, `ThreeStage`, camera/resolve/captions libs, overlays, captions, sound track, build/retime/music/sfx scripts).

## Not verified
The 3D scenes have **not been rendered**: logic, timing, sound cues and TypeScript (against stand-in declarations) are checked,
but the first real look is the GitHub test render. Scene transitions are all cross-fades (`xfStyle` is ignored).
Package versions (Remotion 4.0.200, three 0.160, fiber 8.15) are my picks and were not checked against the registry.
