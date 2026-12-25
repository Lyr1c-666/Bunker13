# Credits

## Uiverse Galaxy

Some visual patterns in `src/styles.css` are adapted for Bunker 13's amber/olive tactical theme from the open-source [Uiverse Galaxy](https://github.com/uiverse-io/galaxy) collection. Uiverse Galaxy is distributed under the MIT License.

Inspirations used:

- `Cards/Manish-Tamang_smooth-quail-65.html` — animated gradient border on the main console.
- `Cards/ShrinilDhorda_strong-mayfly-18.html` — floating glow blobs on the challenge card.
- `Cards/MijailVillegas_empty-otter-85.html` — cyberpunk scanline / terminal atmosphere.
- `Buttons/Dashrath-Sharma_popular-cobra-99.html` — angled primary button and border-sweep hover.
- `loaders/G4b413l_hot-crab-48.html` — scanning/reveal mood for the roulette.
- `Toggle-switches/vinodjangid07_quick-moth-22.html` — power-style sound toggle.

Uiverse.io MIT License:

```text
MIT License

Copyright (c) 2023 Uiverse.io

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Escape from Tarkov data

- Item names, descriptions and original item images: tarkov.dev public JSON API (`json.tarkov.dev`) and assets (`assets.tarkov.dev`).
- Escape from Tarkov and its assets belong to Battlestate Games. Bunker 13 is a non-commercial, unofficial fan tool.

## Design review references

Used as review guidance while polishing the interface (no code copied):

- [Taste Skill](https://github.com/Leonxlnx/taste-skill) (MIT) — art-direction checks around hierarchy, deliberate surfaces, and avoiding generic AI-UI patterns.
- [Impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0) — `impeccable detect` was run against the source and built page; its flagged side-tab bars, colored glow shadows, and repeating-gradient stripes were removed.

## Classmate reference

- [EduAIGuard](https://github.com/2414724375-prog/EduAIGuard) (MIT) — reviewed for its design-system discipline: semantic tokens, component state coverage, metric-card hierarchy, and serif/editorial voice. The light UI now follows its slate / blue / white-card surface style; the poster export and promo retain Bunker 13's amber-on-dark identity.

## Game data

- Helmet/headset compatibility is derived from item data published at [json.tarkov.dev](https://json.tarkov.dev/endpoints) (the tarkov.dev JSON API), captured 2026-12-25. It checks both items' `ConflictingItems` and headphone-slot blocking flags. The generated map is `src/data/compat.json`; rebuild with `node scripts/build-compat.mjs`.
