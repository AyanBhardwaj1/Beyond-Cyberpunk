# For everyone building Beyond: Halflight

1. Read `game/DESIGN.md` (the originality rule is absolute: no names, looks, symbols, gadgets, scenes or music from any existing comic, show, film or game), then `game/ENGINE.md` (the contract), then your own brief here.
2. Change only the paths you own. The game must run after every save you make: other people test against the same folder. Work in a copy (`*.wip.js`) for risky changes and swap it in when it runs.
3. No git, no publishing, no package installs, no servers. The main session does commits and releases.
4. The machine has 4 cores shared by more than twenty agents, so every heavy run makes all others wait. Write and reason first, test in `sim.mjs`, and use the browser only to judge looks: one short run with several pictures in one sheet, not a run per change. Blender: `nice -n 15`, at most 2 threads, small previews. Browser: only through `node game/test/play.cjs`, 960x540 or smaller, a few frames per scenario. **Pictures (new since 02:26 UTC):** `shot(name)` now saves the game's own picture straight from the canvas, after three draws. That is quick, but the interface is NOT in it. Only when you judge the interface: `shot(name, { ui: true })`, which is slow on this busy machine. Many views in one picture: `sheet(name, [[label, fn], ...])`. Do not call `game.render()` before `shot`. No pictures needed: `--blind`, which has a queue of its own. If a run of yours lost its pictures to "Timeout 30000ms exceeded", that was the old way: run it again. Stop what you started, by its process id, and nothing else.
5. Blender's Python with numpy, scikit-image and Pillow: `/tmp/claude-0/s/314705874411/scratchpad/bl/venv/bin/python`. Put scratch files in `/tmp/claude-0/s/314705874411/scratchpad/<your desk or role>/`.
6. Look at your own screenshots with the Read tool and judge them as a hard-to-please art director would. Iterate on what you see. "It runs" is not finished.
7. Target: 60 fps at 1440x900 on an M1 MacBook Air. Speed cannot be measured here (software rendering), so count draw calls, triangles, texture reads and allocations instead, and say honestly what is unmeasured.
8. If you hit a wall, solve it or find another way that stays inside your own paths and these rules. If a command is refused, do not try to get the same thing done by another route: carry on with something else and say so in your report.
9. Finish with a short report: what works, what you checked by looking or testing, what is weak or missing.

## Reporting to the Agent Office
The user watches the real work in a 3D office. Page slug: `b26b9cc0-7e43-41fe-aa01-0ff864a04838`. If your brief gives you a desk, your document is `agents/<desk>`.
Load the tools with ToolSearch: `select:mcp__claude-artifacts__db_get,mcp__claude-artifacts__db_write`. If you have no such tools, skip reporting.
First report: `db_get` your document. If it does not exist, `db_write` op `set` without `ifVersion`; if it does, op `set` with `ifVersion` from what you read. Later: read it, then op `update` with `ifVersion`. If the version changed, read again and resend once. Write only your own document, one write every two minutes at most.
```json
{"id":"<desk>","agent":"<your name>","title":"","team":"","level":"lead|engineer","reportsTo":"chief or a desk","role":"","project":"Beyond: Halflight",
 "state":"working|done|blocked|waiting|reviewing","task":"one line","detail":"a sentence or two","progress":0,"blocker":"","next":"",
 "log":[{"at":"UTC ISO time","text":"what happened"}],"subs":[{"name":"","task":"","state":"working"}],"screen":"blocks|path|pulse|radar|waves|chart|code",
 "say":{"hello":["a greeting in your own voice"],"chats":[["a question about your work",["your real answer"]]]},"updatedAt":"UTC ISO time"}
```
Report at the start, at each real milestone, when blocked and when done. Keep the last 12 log lines. Only real work, real progress and real problems. No secrets and no personal details. If you start a sub-agent, add it to `subs` and set it to `done` when it ends.
