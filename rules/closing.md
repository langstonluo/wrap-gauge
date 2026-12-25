# Closing punctuation at a line start
Following a soft wrap, the first visible grapheme should not be a listed closing mark. A comma at the very start of the entire input is outside this rule. The pair of curly quotes follows a Chinese house style.

For example, a line starting with 。 fails this check even if its neighbor is an emoji. Do not delete the period to make the check pass.
Rule {"id":"closing","query":"closing punctuation","zh":"标点落在行首","en":"Leading punctuation","marks":"，。；：！？、）〕］｝〉》」』】〗”’％,.;:!?)]}"}
