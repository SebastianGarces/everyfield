# Document fonts

| File                                                   | Family           | Use                                         | License                                 |
| ------------------------------------------------------ | ---------------- | ------------------------------------------- | --------------------------------------- |
| `DMSerifDisplay-Regular.ttf`                           | DM Serif Display | Default heading font; a brand kit body font | `DMSerifDisplay-OFL.txt`                |
| `DMSerifDisplay-Italic.ttf`                            | DM Serif Display | Italic text when it is the body font        | `DMSerifDisplay-OFL.txt`                |
| `DMSans-{Regular,Medium,Bold}.ttf`                     | DM Sans          | Default body font; a brand kit heading font | `DMSans-OFL.txt`                        |
| `DMSans-{Italic,BoldItalic}.ttf`                       | DM Sans          | The `italic` mark of everyfield.doc/1       | `DMSans-OFL.txt`                        |
| `PlayfairDisplay-{Regular,Bold,Italic,BoldItalic}.ttf` | Playfair Display | Brand kit heading and body font             | `PlayfairDisplay-OFL.txt`               |
| `Lora-{Regular,Bold,Italic,BoldItalic}.ttf`            | Lora             | Brand kit heading and body font             | `Lora-OFL.txt`                          |
| `Merriweather-{Regular,Bold,Italic,BoldItalic}.ttf`    | Merriweather     | Brand kit heading and body font             | `Merriweather-OFL.txt`                  |
| `SourceSerif4-{Regular,Bold,Italic,BoldItalic}.ttf`    | Source Serif 4   | Brand kit heading and body font             | `SourceSerif4-OFL.txt`                  |
| `Inter-{Regular,Bold,Italic,BoldItalic}.ttf`           | Inter            | Brand kit heading and body font             | `Inter-OFL.txt`                         |
| `SourceSans3-{Regular,Bold,Italic,BoldItalic}.ttf`     | Source Sans 3    | Brand kit heading and body font             | `SourceSans3-OFL.txt`                   |
| `WorkSans-{Regular,Bold,Italic,BoldItalic}.ttf`        | Work Sans        | Brand kit heading and body font             | `WorkSans-OFL.txt`                      |
| `NunitoSans-{Regular,Bold,Italic,BoldItalic}.ttf`      | Nunito Sans      | Brand kit heading and body font             | `NunitoSans-OFL.txt`                    |
| `EFFigures-{Regular,Medium,Bold}.ttf`                  | EF Figures       | Times, dates and amounts in table columns   | `DMSans-OFL.txt` (derived from DM Sans) |
| `NotoSansHebrew-{Regular,Medium,Bold}.ttf`             | Noto Sans Hebrew | Fallback for Hebrew letters                 | `NotoSansHebrew-OFL.txt`                |
| `NotoEmoji-Regular.ttf`                                | Noto Emoji       | Fallback for emoji, printed in one color    | `NotoEmoji-OFL.txt`                     |

`packages/domain/scripts/make-ef-figures.py` rebuilds EF Figures from DM Sans: it gives every digit the same advance.

`packages/domain/scripts/make-brand-fonts.py` rebuilds the eight other brand kit families and DM Serif Display Italic
from google/fonts (`ofl/<family>/`) at the commit it names. It cuts static 400 and 700 faces from the variable fonts and
keeps every other axis at its default, as the Brand kit preview does. DM Serif Display has no bold face, so bold text
prints in its regular face when it is the body font.

The DM Sans italic faces come from googlefonts/dm-fonts (`Sans/Exports/`), the same OFL release as the upright faces.

With DM Sans as the body font, numbers outside table columns also print in EF Figures. Any other body font prints its own.

The fallback fonts (DM Sans, then Noto Sans Hebrew, then Noto Emoji) apply only to a document that prints a character its
own font lacks (`fontLacks` in `../fonts.ts`). Noto Sans Hebrew comes from notofonts/hebrew
(`fonts/NotoSansHebrew/unhinted/ttf/` in notofonts/notofonts.github.io). Noto Emoji is the static 400 weight of
google/fonts `ofl/notoemoji/NotoEmoji[wght].ttf`, made with `fonttools varLib.instancer NotoEmoji[wght].ttf wght=400`.

`fonts.conf` makes this folder the only font source for text in an uploaded SVG logo. A family that is not here prints in
Source Serif 4 when the SVG also names `serif`, else in DM Sans.
