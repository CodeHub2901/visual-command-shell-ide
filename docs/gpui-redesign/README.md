<!-- SPDX-FileCopyrightText: 2026 Divyang S Mistry -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Command IDE redesign: final design

**Status: final, approved by the maintainer on 2026-12-26.** Build this design in Rust with GPUI, exactly as it is here. The Java worker stays. Don't redesign, rename or "improve" anything without asking.

The live board (private to the maintainer) is <https://claude.ai/artifact/MWPR6vujDVtF1HQFB6yiyd>, version `1798229326-9ac3`. The files in `prototype/` are that version. Only the prototype is current: the still frames elsewhere on the board show older designs.

## Which file answers which question

| Question | Look in |
| --- | --- |
| How should it behave, and why? | [SPEC.md](SPEC.md) |
| What can the Java worker really do, and where does it disagree with the design? | [BACKEND.md](BACKEND.md) |
| What does it look like? | `screenshots/*.png` (63 screens, menus and states, 1440 × 900) |
| Exact position, size, font, colour of an element? | `reference/layout/<screen>.jsonl`, one line per visible element |
| Exact colours and sizes for a theme or setting? | `reference/tokens.json` |
| Sample data, icons, shells, tasks, shortcuts, setting values? | `reference/data.json` |
| Is my logic right? | `reference/golden.json` (inputs and exact answers); `reference/worker.json` for the real worker's risk ratings |
| Anything else? | `prototype/*.dc.html` |

If two sources disagree about **looks or behaviour**, the prototype wins, then `reference/`, then the screenshots, then SPEC.md. For **risk, confirmation and running**, the Java worker always wins: see BACKEND.md.

## Prototype files

- `Prototype.dc.html`: window frame, tabs, sidebar, menus, terminal strip, and **all logic, data and themes** (the script at the end).
- `ProtoDiscover`: Home, Catalog, Manuals. `ProtoBuild`: Flow, Guided, Script, side by side, blocks.
- `ProtoRun`: Review, Terminal, History. `ProtoLibrary`: Projects, Bookmarks, AI assistant, Settings.
- `ProtoTools`: Files, Processes, Git. `ProtoPane`: one terminal pane.

In the markup, `{{t.rs}}` or `{{a.t.rs}}` is a token from `tokens.json`; `sc-for` is a loop and `sc-if` a condition.

## Open the prototype

`prototype/support.js` is the design board's page engine. Git ignores it because it isn't ours to redistribute. In a fresh clone, save the board's `artifact-type/dc-runtime.js` as `prototype/support.js` (needs the maintainer's access). Then:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs/gpui-redesign/prototype
# open http://127.0.0.1:8000/Prototype.dc.html
```

## Check it, or capture it again

Needs Python 3, Node, and Chrome or Chromium (set `CHROME` if it isn't found). A full capture takes about three minutes; set `JOBS` lower on a small computer.

```bash
cd docs/gpui-redesign
python3 tests/run.py test                # logic, contrast and real clicks
python3 tests/run.py capture             # all screenshots and layouts
python3 tests/run.py capture flow home   # only some; names are in tests/screens.json
python3 tests/worker_check.py            # real worker's risk ratings (needs pnpm build:worker)
node tests/export-data.cjs               # tokens.json, data.json, golden.json
```

The logic test alone (`node tests/logic.test.cjs`) and the export work without `support.js`.

## Rust setup (Fedora)

Not done yet on the maintainer's computer, and nothing here has been compiled. The packages follow Zed's own Linux list, checked on 2026-12-26.

```bash
sudo dnf install rustup gcc g++ clang lld cmake alsa-lib-devel fontconfig-devel glib2-devel wayland-devel libxcb-devel libxkbcommon-x11-devel openssl-devel libzstd-devel vulkan-loader
rustup-init -y
```

- Ask the maintainer to run these. Allow plenty of disk space: a GPUI debug build can take several GB, and only 5.5 GB was free.
- crates.io on that date: `gpui` 0.3.0 with `gpui_platform` 0.3.0, and `gpui-component` 1.1.0, which needs exactly `gpui` 0.3.0. All are Apache-2.0. Pin exact versions.
- `gpui-component` can supply text input and lists, but must be restyled to match this design exactly.
- `gpui-terminal` 0.1.0 needs the older `gpui` 0.2, so it doesn't fit. Use `alacritty_terminal` (Apache-2.0) to read the worker's output and draw the grid yourself.
- GPL code from Zed's editor or terminal crates must not be copied; only `gpui` itself is Apache-2.0.
- Work on `feature/gpui-desktop`, in a new folder `apps/desktop-gpui`. Keep the Electron app working until the maintainer says otherwise. Follow `AGENTS.md` for headers, sign-off and pull requests.
- The Java worker needs Java 21 (`pnpm build` makes its own runtime in `apps/worker/target/runtime`).

## Build order

1. Tokens and themes from `tokens.json`; bundle the fonts (Inter, JetBrains Mono, Fira Code, IBM Plex Mono) with their licences.
2. Window frame: tab row, navigation row, sidebar, terminal strip, status line.
3. Shared parts: button, segmented control, dropdown menu, switch, slider, risk badge, input, card, dialog.
4. Logic: make every case in `golden.json` pass as a Rust test.
5. Screens, in this order: Home, Flow, Guided, Script, Review, Terminal, Settings, then the rest.
6. Connect the Java worker in place of the sample data, following BACKEND.md. Stop and ask about the items marked for the maintainer.

**A screen is done when** a 1440 × 900 screenshot matches the one here side by side, in dark and light, and its boxes match the layout file within 1px (text widths may differ slightly between text engines).
