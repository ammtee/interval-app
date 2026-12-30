# Design guide

The design is approved. Pictures are in `design/screens/`, exact code in `design/html/`. If they disagree, the pictures win for sizes, spacing, colours and layout. This guide wins for Coolvetica and its spacing, motion, and touch targets. Never copy the absolute positioning, import sample text, or hard-code "her". Ask about anything else.

## The idea

**The artwork is the interface.** One film fills the screen, and everything else stays quiet. Always dark. No brand colour: colour comes only from posters. The two bars are the one ornament, and they always mean something.

## Type

- **Display: Coolvetica Regular**, self-hosted from `public/fonts/`. It is naturally tight, so use `letter-spacing: 0.01em`. **Never use negative tracking on it.** Set `font-synthesis: none` so the browser cannot fake a bold, and `font-kerning: normal`. Declare the file under the weight you use.
- **Text: Poppins** 400, 500, 600. Line height 1.5.
- Fallback for display only while loading: Inter Tight 700. The exported pictures use it, so Coolvetica will look slightly narrower and lighter. That is expected.
- Clocks and counts use tabular figures, so digits do not jump. Coolvetica has none, so use `Digits` in `src/components/ui/digits.tsx`, which gives each digit a fixed width.
- Nothing smaller than 13px. Inputs 16px or larger.
- Long titles step down in size, then wrap to at most three lines. They are never cut off.

## Colour

| Token | Value | Use |
|---|---|---|
| `ground` | `#121211` | Page |
| `raised` | `#1C1B1A` | Fields and grouped controls |
| `raised-2` | `#262422` | Blank posters |
| `line` | `#2E2C2A` | Hairlines |
| `ink` | `#F2F0EB` | Text, main button, filled bars |
| `on-ink` | `#171614` | Text on the main button |
| `soft` | `#A6A29A` | Secondary text |
| `danger` | `#E9573F` | Remove and errors only |
| `danger-on-tint` | `#F28674` | Remove on a title's own colour, where the red above can be too faint |
| `idle` | `#8E8A82` | Tabs that are not selected |
| `outline` | `#4A4643` | Outlines of choices, such as moods |
| `track` | `#3A3734` | A switch that is off |

**Tint.** Each title stores one dark colour from its artwork (`titles.tint`). It fills the page behind the art on Home, Title, Season and Watch together, so the picture melts into the screen. Darken it until ink reaches 7:1 and secondary text reaches 4.5:1. Work it out once, when the title is added.

**Text over artwork** always sits on a gradient into the tint. Real posters are busier than the drawings in the design, so test with bright and cluttered ones.

## Artwork

- The drawings in `design/html/art/` are stand-ins made for the mockups. The app uses TMDB posters and backdrops, and IGDB covers.
- For the full-screen views, prefer a TMDB poster **without text**, so the title is not written twice. If there is none, use the backdrop, cropped.
- Never stretch or squash artwork. Crop with `object-fit: cover` only.
- With no artwork: a flat `raised-2` panel with the title set large in Coolvetica. It should look deliberate.

## Shape and space

- 4px base. Side margin 20. Posters 138 x 207 on Browse shelves, with 12 between. Smaller posters, on Home and "What fits tonight?", 92 x 138 with 10 between.
- Corners: posters 6, buttons 10, grouped controls 12 with 9 for the choice inside, send options 14, swipe card 18, nav 32.
- Main button 54 high, 58 on Watch together, the match and sending, 62 on swipe. Touch targets at least 44 by 44.
- Use space between sections. Do not draw boxes around groups.

## Bottom bar

A floating frosted-glass pill, on Home, Browse, wanted-by-both, and Finished only.

- 64 high, 24 from the sides, 22 above the bottom safe area, radius 32, padding 6.
- `background: rgba(34,32,30,.52)`, `backdrop-filter: blur(20px) saturate(180%)`.
- Rim: `inset 0 1px 0 rgba(255,255,255,.26), inset 0 0 0 1px rgba(255,255,255,.1), 0 12px 32px rgba(0,0,0,.38)`.
- The current tab is a lighter pill, `rgba(255,255,255,.18)`, with its icon filled and its label shown. The others are icons only, with accessible names.
- It shrinks to 54 high and drops the label when scrolling down (02b), and returns when scrolling up.
- Glass is used here and nowhere else.
- If the browser has no backdrop filter, or reduced transparency is on, use solid `#262422`.
- If scrolling drops frames on a real phone, lower the blur first.

## Facts

- **Home, swipe, season:** three facts, each with an icon: rating (star), length (clock), kind or genre.
- **Title page:** four columns, value above label: IMDb, Length, Movie (or Season, Game) with the genre as its value, Year. A series shows Episodes and a game shows Platforms in place of Length. Unknown facts are left out.
- Never one long line of words separated by commas or dots.
- Icons are from one set: 24px grid, 2px stroke, round ends. No emoji.

## Laptop

Only the phone was drawn. For screens 900px and wider, design these in phase 1 and get them approved:
- The same glass pill, 420 wide, centred at the bottom.
- Home uses a wide backdrop, with the text bottom left at up to 560 wide.
- Browse uses 176 wide posters and a 48 margin.
- Title is two columns: art on the left, details on the right.

## Not drawn yet

Sign-in, partner invite, the public page, "See all" grid, edit title, search results, settings, the import review, the receiving side of a stream, and all empty, loading, error and offline states. Build them from the same parts, and show each one to the owner before moving on.

## Motion

Motion explains where things came from and went. It never decorates.

| Moment | What happens | Timing |
|---|---|---|
| Tap a poster | The poster grows into the title page. Text follows 60ms later | Spring, stiffness 320, damping 34 |
| Back | The exact reverse, to the same scroll position | Same spring |
| Press | Scale to 0.97 | 120ms, ease out |
| Change of pick on Home | Art slides and fades, tint changes with it | 700ms move, 420ms fade, 500ms tint |
| Nav shrinks or grows | Width and label | 260ms, `cubic-bezier(.2,.8,.2,1)` |
| Want bar fills | From the bottom up | 160ms |
| Season bar fills | From the bottom up | 320ms, `cubic-bezier(.2,.8,.2,1)` |
| Swipe | Card follows the finger and tilts. Leaves in 240ms, returns in 220ms | |
| Match | Card opens to full screen, then the two bars fill together | 400ms |
| Interval | The clock is replaced by the two large bars | 240ms |
| Mark watched | The poster lifts and fades, neighbours close the gap | 260ms |

- Only `transform` and `opacity`. Build bar fills with `scaleY`, and the nav shrink with a transform or a shared layout animation, even though the mockups animate size.
- 60 frames a second on a mid-range Android phone.
- Shelves appear at once. No fade-in on scroll.
- Any animation can be interrupted.
- With reduced motion on, use a 120ms cross-fade.

## Words

Short, sentence case, plain. Buttons say what happens: "Watch tonight", "Take an interval", "Only me". Always "you both" for the two people. No slogans, no exclamation marks.

## What to avoid

- Purple, blue or neon gradients. Glows. Glass anywhere except the bottom bar.
- Rows of identical rounded cards. A border and a shadow on every box.
- Emoji or sparkle icons. Pill badges above headings. Spaced-out small capitals.
- One word of a heading in another colour.
- Copying Netflix: no red on black, no giant outlined rank numbers.

## Review before calling a screen done

1. Put it beside its picture in `design/screens/`. List every difference. Fix each, or explain it.
2. Squint. Is there one clear thing to look at first?
3. Does it hold up with a very long title, a missing poster, a white poster, one item, and 200 items?
4. Is it right on the partner's phone, where left and right swap?
