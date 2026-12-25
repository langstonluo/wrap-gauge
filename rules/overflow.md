# Horizontal overflow of the column
An unbreakable word or joined measurement can extend past the edge even if line endings look clean. Compare the measured right edge of the text with the column’s right boundary in CSS pixels. Allow at most half a pixel for rounding. Keep the original if a suggested style introduces overflow anywhere that previously fit.

For a column of 280 CSS pixels, a right edge of 280.5 is accepted and 280.75 fails. The observation concerns layout boxes, not decorative ink or shadows.
Rule {"id":"overflow","query":"horizontal overflow","zh":"文字超出栏宽","en":"Column overflow","tolerance":0.5}
