# Browser source

The page builder embeds the CSS, the shared evaluator, the public rule records and the browser interface into one HTML file. Run `npm run site` to regenerate it.

A batch of hidden text boxes uses the same style as the preview. DOM ranges measure the graphemes before the preview is scaled. The evaluator receives geometry and the rule payloads separately. The highlight overlays never modify the measured text.
