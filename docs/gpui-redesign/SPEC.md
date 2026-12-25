<!-- SPDX-FileCopyrightText: 2026 Divyang S Mistry -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Command IDE redesign: specification

Read [README.md](README.md) first. Exact numbers are in `reference/`; this file explains intent and behaviour. Names in `code` are functions or tokens in `prototype/Prototype.dc.html`.

## 1. Rules that must never break

1. **Nothing runs by itself.** Fixes, suggestions, searches, Home, history and AI only fill in text or open a page.
2. **Review comes first** for anything above Low. A Low command runs when typed in the terminal.
3. **Critical is always gated** by a typed phrase. No setting can turn that off.
4. **The app shows what will happen before it happens**: which files, what risk, which command.
5. **Secrets never reach history or suggestions.** History is redacted before it is stored.
6. **Any shell works**, not only Bash.
7. **Risk colours keep their meaning** in every theme: Low green, Medium yellow, High orange, Critical red. The word is always shown too.
8. All text reaches a contrast of at least 4.5:1 on every surface, including glass.
9. Copy the behaviour of other terminal tools; don't bundle their GPL code.

The prototype simulates runs. In the real app the Java worker stays the authority for risk, checks, files and running (see `docs/adr/`); the tables in the prototype are sample data.

## 2. Style

- Calm and plain. Dark first, light equally finished. Colour marks meaning, not decoration.
- Interface font Inter, 13px base; code font JetBrains Mono. Weights 400, 500 and 600. Sentence case. Short everyday words. No emoji.
- Icons are 24 × 24 line paths drawn at 16px, about 1.7 stroke, round ends (`ICONS` in `data.json`).
- Corners come from tokens: `ri` 7, `rs` 8, `rm` 10, `rl` 12, `rg` 10 by default. Pills use 999.
- Raised things (selected item, active tab) use `raised` plus the `lift` shadow. Cards use `card` and a 1px `border`.
- Every dropdown is the app's own rounded menu, never the system one: tick for the current choice, note underneath, arrow keys, Enter, Esc.
- Segmented controls: 3px inner padding, 28px buttons, selected one uses `raised`.
- Hover adds a light grey layer. Keyboard focus is a 2px `#6f93ff` outline, 1px away.
- Sliders: 4px track (`accent` then `wire`), 16px `accent` thumb. Scrollbars: thin, rounded, no arrows.
- Motion is short: 0.12s on buttons, 0.2s on Flow lines, none with Reduce motion.

## 3. Window

At 1440 × 900, top to bottom:

- **Tab row**: sidebar button, tabs (200 × 32, from x 55), round "+" button, window buttons. Close shows on the active tab, and on others when hovered. Up to 10 tabs. Closing the last one returns to Home.
- **Navigation row**: Back, Forward, then one long 36px pill showing where you are and opening the command bar (Ctrl+L). On Build and Review the steps Discover, Build, Review, Run, Save appear at its right. Keyboard shortcuts button at the end.
- **Sidebar**: 232px, or 56px collapsed (Ctrl+B). **Home stands alone at the top with no heading**, then Discover (Catalog, Manuals), Build (Flow, Guided, Script), Review and run (Review, Terminal, History), Library (Projects, Bookmarks), Tools (Files, Processes, Git), Assist (AI assistant), Tags. Settings is fixed at the bottom. Collapsed, thin lines replace the headings. It scrolls when it doesn't fit.
- **Page**: one rounded panel. Under it the terminal strip (40px, opens to 240px, Alt+T; hidden on the Terminal page) and a 28px status line.

Each tab keeps its own page, script, and Back/Forward history (`snap`, `load`, `back`, `forward`, `openTab`, `newTab`, `closeTab`). Going back within one script keeps the newest text. "+" opens Home.

## 4. Screens

**Home** (start page). "What do you want to do?" with one large input, three examples, six task cards, and "Do it again" with three recent commands. Typing shows results; Enter opens the highlighted one.
- `readAsk` turns sentences such as "delete logs older than 14 days" into the same form Flow and Guided use, and shows how many files match now.
- "Delete" in plain words always means the **trash**.
- Real commands open in Script. Typos offer the corrected command first when sure. Otherwise tasks match by keyword (`askTasks`), and last comes a catalog search. These are simple rules, not AI.

**Flow** (default Build view, `defView: 'canvas'`). Four columns: folder, name, age, action. **One line per file** runs left to right. It stops at the column that keeps it, with the reason ("Stays, 1 day old", "Stays, other name"), or reaches the end as Listed, Compressed, To the trash or Deleted.
- Only affected files are in the risk colour; the rest stay grey.
- The days slider goes from 0 to 60 and updates lines at once.
- Below: a plain sentence with count, size and whether it can be undone; "Use the trash instead" when deleting; then the real command.
- Scripts typed by hand can't be followed per file, so they show as connected blocks instead.

**Guided**: a sentence with clickable parts, one form row per part, and the live list of matching files with sizes and ages. **Script**: editor with colours, checks, completion and a side panel (problems, how to use the command, why this risk). **Side by side** (Ctrl+\\) shows both. If a script was edited by hand, Guided pauses and offers a way back.

**Review**: what each part does, the affected files with a preview, the exact script, risk with reasons, folder and script hash. The run button:

| Risk | What unlocks it |
| --- | --- |
| Low | Nothing; one click (Nushell and other "Basic" shells still need the tick) |
| Medium, High | Tick "I reviewed this exact script" |
| Critical | Open it in Script view (Guided and Flow only offer "go to Script"), then type the phrase shown: `RUN` + the start of the hash (4 characters in the prototype, **12 with the real worker**) |

The confirmation belongs to that exact script and shell; any change clears it. Problems that would make the run fail block it.

**Terminal**: sessions on the left; layouts single, side by side, stacked, four; shell chosen per pane; saved layout. The prompt shows folder, Git branch and time taken. Grey suggestion, completions, typo help with a "Use …" button that only fills the prompt.

**History**: redacted, with tags and search. **Projects**: cards, tags, export. **Bookmarks**: commands with blanks to fill in. **Files**: list and preview, "Use in a command". **Processes**: sort and filter; "Ask it to stop…" and "Force it to stop…" open Review. **Git**: stage, unstage, view changes, commit; every action opens Review. **AI assistant**: local Ollama, proposals only; opens as a draft in Build.

**Settings**: "Click the part you want to change." A **live picture of the app** is on the left: each part opens one page, and only that part is outlined: sidebar → Theme, tabs → Window, command line → Shell, editor → Editor, terminal → Terminal, status bar → Behavior (left) and Tools (right). The picture uses the real tokens, so it changes with every setting.
- **Try before you choose**: pointing at (or focusing) a theme, look, accent or segment shows it in the picture only, with "Trying Colors: Nord. Click to keep it." The app changes on click. Moving away restores the picture. Previews are never saved and never enter Undo. Switches, dropdowns and the opacity slider don't preview.
- **What you changed**: a setting that isn't at its default gets its own reset button, and its category a small dot. "3 changed" beside the search lists only those settings; the button becomes "Show all".
- Eight categories under it in two columns, each with its current value: Theme, Window, Shell, Editor, Terminal, Behavior, Accessibility, Tools. Every page fits without scrolling at 1440 × 900. Both halves share one surface, with no dividing line. Right below the categories: Undo (last 20 changes; one slider drag is one change; reset can be undone) and Reset to defaults.
- Right column: search in everyday words (`ALSO`), then cards of rows. The Window page starts with Quick looks (Standard, Easy reading, Compact, Glass; they never change colours). Controls share one width (`setCtl`, 320px) and one right edge.
- The left pane is 440px, or 340px at 110% zoom and above or with the Larger text size.

## 5. Shared behaviour

- **Command bar** (Ctrl+L): pages, actions (`>`), commands. **History search** (Ctrl+R): forgives typos; Enter puts the command where you were typing. **Shortcuts** (?): list in `SHORTCUTS`.
- **Checks** (`checkScript`): green command found, yellow not installed, red not a command, wavy underline, nearest fix. Unknown commands are at least Medium risk.
- **Completion**: Tab accepts, arrows move, Esc closes, Ctrl+Space opens. Items show their risk. The grey suggestion is accepted with →, or Tab when no list is open.
- **Shells** (`SHELLS`): Bash, Zsh, Fish, POSIX sh, Nushell, PowerShell (shown as not installed). A script keeps its own shell; the app warns when its syntax doesn't suit it (`compatOf`). In Nushell, `find` becomes `^find` and `{}` is quoted.
- **Finish message** shows only if you moved to another page.

## 6. Themes and settings

- Eight themes: Command IDE, Tokyo Night, Gruvbox, Nord, Dracula, Catppuccin, Solarized, High Contrast; each in dark and light. System mode follows the desktop.
- `resolveTheme` builds the tokens, then `readable` moves text colours toward white or black in 5% steps until they reach 4.55:1 on every surface. `tokens.json` holds the finished results.
- Glass (Translucent, Frosted) makes surfaces partly see-through using Opacity (60 to 100). High Contrast and Reduce transparency always turn glass off. The wallpaper in the prototype only stands in for the desktop; in GPUI use the window's own transparency and blur, and fall back to Translucent where blur isn't supported.
- Defaults and allowed values are `CFG_DEFAULTS` and `CFG_ALLOWED` in `data.json`. Ignore unknown or damaged saved values and use the default.

## 7. States to build as well

| State | See |
| --- | --- |
| Dropdown menus | `menu-*`, `shell-menu` |
| Terminal strip open; run finished | `dock-open`, `run-finished` |
| Review ticked and ready; Critical | `review-confirmed`, `review-critical`, `flow-critical` |
| Nothing found | `flow-empty`, `settings-nothing-found` |
| Short message at the bottom, gone after 2.4 s | `toast` |
| Hand-written script as blocks | `blocks` |
| Trying a setting; only changed settings | `settings-trying`, `settings-changed` |

The prototype has no design for: worker starting or crashed, slow loading, permission denied, a missing folder, or an update. Use a plain sentence in the page with one clear button, in the style of `flow-empty`, and show it to the maintainer.

## 8. Known limits of the prototype

- All data and runs are simulated.
- The AI assistant gives fixed sample answers.
- Window buttons and some system parts are for show only.
