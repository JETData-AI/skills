# jet-brand: Data visualisation

> Part of the `jet-brand` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Data visualisation

A fill is not text. The bar it belongs to clears **3:1** against the page (WCAG
1.4.11 governs non-text contrast) and neighbouring bands sit roughly **1.3:1**
apart so they can be told from each other. Past about 6:1 a fill stops reading as
data and starts reading as a block of ink.

```css
:root{
  --viz-1: #119EAE;  --viz-2: #3980D0;  --viz-3: #CF7D1A;  --viz-4: #8658B4;
  --viz-good: #259D71; --viz-warn: #D37F17; --viz-bad: #DE5E4F; --viz-track: #EDF0F4;
}
```

Every band sits between 3.2:1 and 5.2:1, and separation is carried by **hue**
rather than darkness, which also survives both common forms of red-green colour
blindness. Note what is absent: brand navy measures 8.19:1 and brand teal 2.64:1,
so **neither is a chart colour** — one reads as a heavy block, the other
disappears against the page.

Four bands in a diverging ramp, not five. The 3:1 clearance caps the darkest band
near 0.30 luminance, and that range holds three or four steps; a five-step
version puts a neighbouring pair around 1.2:1, a band nobody can see printed as
though it carried meaning.

Add viz tokens in their **own `:root` block**. Appending to the end of a token
file lands the declarations inside whatever rule closes it, which parses without
complaint and resolves only on that selector.

### Spending the viz palette

Four colours exist so that a four-series chart is possible, not so that every
chart uses four. The palette is for **telling series apart** and nothing else.

- **One series is one colour.** A single line, a single bar set, a sparkline, a
  gauge: `--viz-1` and stop. Rotating through the palette across a dashboard so
  each card looks different is decoration, and it makes the colours meaningless
  the moment two cards actually need comparing.
- **The same series keeps the same colour on every chart on the page.** If
  revenue is `--viz-1` in the trend it is `--viz-1` in the breakdown. A legend
  the reader has to re-learn per card is the most common dashboard defect.
- **Past four categories, stop colouring.** Group the tail into "Other", or
  switch to a form that does not need one colour per item: a ranked bar list
  reads better than a nine-slice donut and costs one colour.
- **Axes, gridlines, ticks and labels are neutral and quiet.** Gridlines at
  `--color-border`, labels at `--color-text-muted`. A grid as dark as the data
  competes with it.
- **`--viz-good` / `--viz-warn` / `--viz-bad` are for judgement, not category.**
  Use them when a number is good or bad, never as series two, three and four.
- **Nothing decorative on data.** No gradient fills, no shadows on bars, no
  outlines around slices, no third dimension. Each of those changes the apparent
  size of a value, which is the one thing a chart must not do.

### Judge a palette by chroma, never by HSL saturation

**HSL saturation is not comparable across hues.** Two colours at the same HSL
saturation carry visibly different weight, so a palette tuned to equal saturation
looks uneven, and a palette that looks even reads as badly built when you inspect
the numbers. Measure in a perceptual space (OKLCH or HCL) and compare **chroma**.

This palette measured in OKLCH:

| Token | HSL saturation | OKLCH chroma |
|---|---|---|
| `--viz-1` teal | 82% | 0.107 |
| `--viz-2` blue | 62% | 0.142 |
| `--viz-3` orange | 78% | 0.143 |
| `--viz-4` violet | 38% | 0.144 |

The violet at 38% saturation is the same perceptual strength as the orange at
78%. Judged in HSL it looks like the odd one out and it is not; "correcting" it
to 70% saturation pushes its chroma to 0.209, half again as strong as the rest,
and it would then shout over every other series.

**Chroma has a ceiling that depends on hue, and sRGB is narrow in cyan.** Within
the 3.2 to 5.2 contrast band, the most chroma sRGB can produce is roughly:

| Hue | Chroma ceiling |
|---|---|
| Teal, around 208 | **0.110** |
| Orange, around 64 | 0.148 |
| Green, around 155 | 0.154 |
| Blue, around 254 | 0.200 |
| Violet, around 305 | 0.292 |

`--viz-1` sits at 0.107, which is 97% of everything teal can be. **A teal series
cannot be made more colourful**, so if a teal-led chart reads as flat, the fix is
never a stronger teal. It is the area rule below, or giving the leading series a
hue with more headroom and keeping teal for a supporting one.

Keep the four within about **0.10 to 0.15 chroma** and inside the contrast band.
Where a hue cannot reach the family chroma, that is the gamut, not a mistake.

### Colour has to cover area, not only strokes

A chart whose colour lives in a 2px stroke while a 12% tint covers the whole plot
reads as dull no matter how saturated the stroke is: the eye judges the large
surface. Measured on a real dashboard, the biggest coloured region on screen was
`rgba(--viz-1, 0.12)` and the screen read as washed out while the palette itself
was vivid.

- **An area fill under a line: 0.18 to 0.25** of the stroke colour. Below that the
  chart is a thin line on white.
- **Bars, slices and gauge arcs are the data**, so they are solid colour, never a
  tint of it.
- **A sequential ramp may start pale, but its top step is the full colour**, or
  the highest value in the data reads as barely anything.

The test: cover the legend. If you still know which series is which because each
colour is used for one thing across the whole screen, the palette is spent well.
