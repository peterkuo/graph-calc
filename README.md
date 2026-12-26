# Graph Calc

An interactive 2D graphing calculator for phones, tablets, and desktop browsers — 100% client-side, offline-ready, ad-free, and private.

Live site (pending GitHub Pages deployment): `https://peterkuo.github.io/graph-calc/`
App directory: `https://peterkuo.github.io/webApps/`

## Features

- **Explicit, parametric, and polar curves**: Plot `y = f(x)`, `(x(t), y(t))`, and `r = f(θ)` simultaneously with implicit multiplication (`2x`, `2sin(x)`, `r = a cos(kθ)`), clean asymptote breaks (`tan(x)`, `2/x`), and customizable domains.
- **Animated parameter sliders**: Define constants like `a = 1.8` or `k = 3` (or simply reference an undefined letter in a formula) to create live playable sliders with adjustable min, max, and step.
- **Roots, extrema, and intersections**: Click or tap curves and special points to inspect exact `(x, y)` coordinates and numerical slope `f'(x)` with one-tap copy.
- **Definite integrals & area between curves**: Shade `∫_a^b f(x) dx` or `∫_a^b (f(x) − g(x)) dx`, drag the `a` / `b` handles along the x-axis, and compute signed area, total area `∫|f − g|dx`, and single-curve arc length via adaptive Simpson quadrature.
- **Instant presets & sharing**: Ships with 5 ready-to-explore examples (Wave & Parabola, Lissajous Curve, Polar Rose, Area Between Curves, Tangent & Reciprocal). Share readable summaries and self-contained `#g=` URL snapshots.
- **Backup & export**: Export the current graph as PNG, export/import full JSON backups, and save a standalone offline HTML file via **Ctrl+S / ⌘S**.
- **Touch-safe mobile layout**: Separate graph stage and scrollable expression drawer prevent accidental panning while editing equations, with a full-graph expand button and built-in `f(x)` math keypad.
- **Zero-eval parser**: Custom recursive-descent expression parser (`math-engine.js`) with no `eval` or `new Function`, strict CSP compatibility, and zero external CDN dependencies.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/graph-calc/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, equations, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs (and launches from the public directory) check for a new release when opened or reloaded. An installed app keeps a separate cached copy; use **? → Check for updates and install** inside the installed app to upgrade it. Active slider animations and unsaved edits pause auto-reload until you reopen the app. Both modes work offline using their last complete cached copy.

To keep a fixed version, press **Ctrl+S / ⌘S** or use **? → Download offline HTML**. The saved single-file HTML never updates itself even when online — download a fresh copy after updates.

For iPhone and iPad, open in Safari and tap **Share → Add to Home Screen**. For Android phones and tablets, open Chrome's **⋮** menu and select **Install** or **Add to Home screen**. Launch once online to cache the app.

All 18 languages are supported, defaulting to the browser's primary language (or English if unsupported). Equations, view settings, theme, and language stay strictly in local browser storage.

## Version history

Open Help (**?**) and expand **Version history** while online. Earlier releases appear newest-first with **Open** (isolated fixed tab) and **Download** (standalone HTML). Each version isolates its own storage. The initial `v001 · Beta` release has an empty history index (`[]`).

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open `http://127.0.0.1:4173/`. Run `node tools/smoke.mjs` when Playwright is available to verify desktop (`1280×800`) and mobile (`390×844`) layout, control liveness, corrupt storage resilience, extreme locales (`de` / `ar` RTL), and `file://` `offline.html`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
