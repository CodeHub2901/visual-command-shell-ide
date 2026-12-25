<!-- SPDX-FileCopyrightText: 2026 Divyang S Mistry -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Connecting the design to the Java worker

Checked against the worker in this repository on 2026-12-26 (`0.1.0-beta.2`). The prototype runs on sample data; this file says what is real today.

## Talking to the worker

- Start `java -jar worker-…-all.jar` as a child process. Reference code: `apps/desktop/src/main/worker-path.ts` (finding Java and the jar), `apps/desktop/src/main/protocol/framing.ts` (frames), `FramedJsonRpcServer.java` (methods). `tests/worker_check.py` here is a small working client.
- JSON-RPC 2.0 over stdin and stdout: `Content-Length: <bytes>\r\n\r\n` then UTF-8 JSON, 16 MiB at most. `id` can be a string. Notifications arrive between replies.
- Message shapes: `packages/contracts/schemas/v1/*.json`. They are the only source of truth. Build Rust types from them; don't invent fields.
- Useful variables: `CMD_IDE_DATA_DIR` (use a throwaway folder in tests), `CMD_IDE_WORKER_JAR`, `CMD_IDE_JAVA`.
- The Bash language server needs a Node runtime (`CMD_IDE_BLS_RUNTIME`, `CMD_IDE_BLS_ENTRYPOINT`). Electron supplied it; the Rust app must bundle one or rely on the trusted PATH copy. **Undecided: ask the maintainer.**
- In the Electron app the main process owned file dialogs, the folder chooser, clipboard, and removing OSC sequences from terminal output. The Rust app takes over those jobs and must keep the same protections (`docs/architecture/threat-model.md`).

## Which screens are ready

| Screen | Worker today | Missing |
| --- | --- | --- |
| Catalog | `v1.catalog.search`, `.discover`, `.probeVersion` | Several sample commands may not be in the bundled catalog |
| Manuals | `v1.manual.get` | |
| Script | `v1.shell.parse`, `v1.language.*`, `v1.tooling.shellcheck`, `.shfmt` | Bash only; "did you mean" is app logic (`checkScript`) |
| Guided, Flow | `v1.shell.generate`, `v1.risk.assess` | **Matching files: no method** |
| Review | `v1.risk.assess` (level, reasons, hash) | **Affected files and preview: no method** |
| Run | `v1.execution.start`, `.input`, `.resize`, `.cancel`, event `v1.execution.event` | |
| Terminal | Same as Run; at most 4 at once | **No lasting interactive shell.** Each run is one reviewed script in Bash. Folder, Git branch and shell choice need new work |
| History | `v1.history.list` (redacted) | Tags, project name |
| Projects | `v1.projects.save`, `.get`, `.list`, `.import`, `v1.export.create` | Tags, descriptions |
| Bookmarks | `v1.bookmarks.save`, `.list`, `.delete` | Use counts |
| AI assistant | `v1.ai.models`, `.test`, `.probe`, `.propose`, `v1.credentials.*` | |
| Settings, Tools | `v1.system.detect`, `v1.tooling.detect` | **Saving settings: no method** (store them in the app). Shells other than the current one |
| Files, Processes, Git | none | **Everything** |
| Zsh, Fish, POSIX sh, Nushell, PowerShell | none | **Everything**: parsing, risk, checks and running are Bash only |

For each missing part: build the screen as designed on the sample data in `reference/data.json`, behind one Rust trait per service, and mark it clearly as sample data. **Never run such a command outside the worker** to fill the gap. New worker methods need a schema in `packages/contracts` first, then Java, then Rust, with the maintainer's approval.

## Where the worker and the design disagree

**The worker always wins for safety.** Never lower its rating and never build your own confirmation.

1. **Risk is often stricter.** The worker rates syntax it can't fully read (`shell.raw-code`) as Critical. In `reference/worker.json`, 12 of 24 example commands are stricter than in the design, including the main example `find … -delete` (design: High; worker: Critical), `kill -9`, `gio trash` and `git reset --hard`. `git status` is Medium, not Low.
   - Show the worker's level and reasons. Use the design's own rules (`riskOf`) only for instant hints while typing, and always show the stricter of the two.
   - To get the design's calmer ratings, the worker must learn these commands. That is a **maintainer decision** and a separate change in Java. Don't work around it in Rust.
2. **The Critical phrase is longer.** The worker needs exactly `RUN ` plus the first **12** characters of its SHA-256 `reviewHash`, in lower case, with `confirmed: true`. The prototype shows 4 upper-case characters of a stand-in hash. Use the worker's.
3. **Mode names.** Critical is refused with `interfaceMode: "guided"`. Send `"compact"` from Script view and `"guided"` from Flow and Guided.
4. **Confirmation** otherwise matches the design: Low none, Medium and High a tick, Critical the typed phrase.
5. **Script hash** in Review: show the start and end of `reviewHash`.

Check again after any worker change: `pnpm build:worker`, then `python3 tests/worker_check.py`.
