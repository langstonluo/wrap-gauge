# Browser capture

The headline and widths in `island.json` are original test data. Each trace row contains a first width, last width, line-start offsets and the furthest right edge in CSS pixels. Consecutive widths share a row only when every measured value matches. Offsets count UTF-16 code units and identify the first non-space grapheme on each line after the first.

The evaluator refuses gaps, overlaps and offsets inside a grapheme. The capture is an observation. Replay tests the decision on those observations. To repeat the measurement with the fonts on another machine, run `npm run browser` or export the island example in the app.
