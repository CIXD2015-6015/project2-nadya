# Co-Data

A phone-sized web piece about how we place trust in things we cannot fully see or understand: the algorithms that increasingly govern our digital lives. It turns a familiar app interface into a space for questioning. It is **not** a working prediction engine. What you "watch," "read" and the bag are written, and the same for everyone. Only the timing, your device and your answers are real, and nothing leaves your browser.

## Links
1. Live site: https://YOUR-USERNAME.github.io/YOUR-REPO/
2. GitHub repository: https://github.com/YOUR-USERNAME/YOUR-REPO
3. Figma design file: PASTE LINK (set to "Anyone with the link can view")
4. Figma prototype: PASTE LINK
5. Cover Story Canvas (FigJam): PASTE LINK

## How a headline becomes a frame becomes a screen
| Canvas headline | Figma frame | Where it lives on the site |
|---|---|---|
| "It asks permission to watch you, and won't work without it" | 01 Tracking prompt, 01B Tracking refused | `#gate` in `index.html` (prompt and the "No tracking, no reading." lockout) |
| "Tell it a little about you" | 02 Sign-up | `#s0` (name, wake-up time, first app, screen time) |
| "One tap, one reading, no instructions" | 03 Today, standby | `#s1` ("Read me") |
| "The daily reading, written by the algorithm" | 04 Today, reading | `#s2` (reading, TL;DR, exact match, quotes) |
| "Your behavior becomes your birth chart" | 05 Chart | `#v-chart` |
| "Ask the algorithm" | 06 Ask | `#v-ask` |
| "You, as it sees you" | 07 You | `#v-you` |

## The eight build requirements
| # | Requirement | Where |
|---|---|---|
| 1 | Loads at its live URL with no broken links | All paths are relative (`style.css`, `script.js`, `assets/`) |
| 2 | Reproduces the core Figma flow | Prompt, sign-up, Today, Chart, Ask, You |
| 3 | Figma colours as `--color-…` custom properties | Top of `style.css` (`--color-bg`, `--color-ink`, `--color-muted`, `--color-line`, `--color-card`, `--color-accent`). Rename to match the Figma Variables panel exactly. |
| 4 | JavaScript interaction that changes what you see | Allow / Don't Allow fork, chips, "Read me", tabs, "+" buttons, Ask box (`script.js`) |
| 5 | A CSS motion moment | The pixel wheel fades in square by square from the centre (`.w rect` transition) |
| 6 | An asset exported from Figma | `assets/pixel-wheel.svg` on the lockout screen (replace the placeholder with the Figma export) |
| 7 | Works at laptop and phone width | Phone frame on laptop, full-screen on phones (`@media (max-width:520px)`) |
| 8 | Alt text and keyboard access | Alt text on the wheel and bag; every control is a button or input |

## Files
- `index.html`: structure
- `style.css`: styles and colour variables (light and dark)
- `script.js`: interactions
- `assets/pixel-wheel.svg`: the pixel wheel

## Summary (200 to 500 words)
WRITE HERE: what you did, why you did it, and what you learned.
