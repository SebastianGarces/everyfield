# Document fonts

| File                                       | Family           | Use                                           | License                                 |
| ------------------------------------------ | ---------------- | --------------------------------------------- | --------------------------------------- |
| `DMSerifDisplay-Regular.ttf`               | DM Serif Display | Document title only                           | `DMSerifDisplay-OFL.txt`                |
| `DMSans-{Regular,Medium,Bold}.ttf`         | DM Sans          | All other text                                | `DMSans-OFL.txt`                        |
| `DMSans-{Italic,BoldItalic}.ttf`           | DM Sans          | The `italic` mark of everyfield.doc/1         | `DMSans-OFL.txt`                        |
| `EFFigures-{Regular,Medium,Bold}.ttf`      | EF Figures       | Times, dates and amounts in table columns     | `DMSans-OFL.txt` (derived from DM Sans) |
| `NotoSansHebrew-{Regular,Medium,Bold}.ttf` | Noto Sans Hebrew | Fallback for Hebrew letters the DM fonts lack | `NotoSansHebrew-OFL.txt`                |
| `NotoEmoji-Regular.ttf`                    | Noto Emoji       | Fallback for emoji, printed in one color      | `NotoEmoji-OFL.txt`                     |

`packages/domain/scripts/make-ef-figures.py` rebuilds EF Figures from DM Sans: it gives every digit the same advance.

The italic faces come from googlefonts/dm-fonts (`Sans/Exports/`), the same OFL release as the upright faces.

The fallback fonts apply only to a document whose printed text holds a character that neither DM Sans nor DM Serif
Display has (`brandFontsLack` in `../fonts.ts`). Every other document keeps the plain DM families and prints exactly as
before. Noto Sans Hebrew comes from notofonts/hebrew (`fonts/NotoSansHebrew/unhinted/ttf/` in
notofonts/notofonts.github.io). Noto Emoji is the static 400 weight of google/fonts `ofl/notoemoji/NotoEmoji[wght].ttf`,
made with `fonttools varLib.instancer NotoEmoji[wght].ttf wght=400`.
