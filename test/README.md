# Reproduction checks

`npm test` runs the pure layout cases and the local evidence checks. `npm run browser` uses a temporary profile with a locally installed Chrome. It checks an actual downloaded trace against the independent evaluator, both languages, keyboard navigation, all five examples and literal markup in the input. It flags external request attempts.

The live test checks internal consistency. Only the saved fixture asserts the exact Windows measurements.
