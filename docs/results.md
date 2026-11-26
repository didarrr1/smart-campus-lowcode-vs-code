# Results: identical tests, effort, comparison, security (Tasks #05-#07)

Environment: Windows 11, Node.js 22.23.5, built-in browser of the Claude desktop app (Chromium), time zone UTC+5.
Run date: 2026-11-26. Code-based commit `2aa33e9`; low-code = Appsmith Cloud free plan, app
"Smart Campus Room Checker (low-code)", deployed version of 2026-11-26.

## 1. Eight-case test table (Task #05)
Code-based: automated run (`npm test`, 22/22 pass, log `T1_code_tests.txt`) **and** the same inputs typed into the
running page (screenshots 02-08). Low-code: inputs typed into the deployed Appsmith app (screenshots 12-19); Appsmith
has no test runner on the free plan, so these are manual runs.

| ID | Input | Expected | Code-based observed | Low-code observed |
|---|---|---|---|---|
| T1 | 2027-03-15 12:00, 60 min | Available, AVAILABLE | Available, AVAILABLE, "free from 12:00 to 13:00" - **pass** | Available, AVAILABLE, same message - **pass** |
| T2 | 10:30, 60 min | Unavailable, OVERLAP | Unavailable, OVERLAP, "B003 10:00-11:00" - **pass** | Unavailable, OVERLAP, "B003 10:00-11:00" - **pass** |
| T3 | 12:00, 60 min, blocked | Unavailable, ROOM_BLOCKED | Unavailable, ROOM_BLOCKED - **pass** | Unavailable, ROOM_BLOCKED - **pass** |
| T4 | duration 0 | validation error | Invalid input, DURATION_OUT_OF_RANGE - **pass** | Invalid input, DURATION_OUT_OF_RANGE - **pass** |
| T5 | duration 121 | validation error | Invalid input, DURATION_OUT_OF_RANGE - **pass** | Invalid input, DURATION_OUT_OF_RANGE - **pass** |
| T6 | 2026-01-10 12:00 | validation error | Invalid input, PAST_START - **pass** | Invalid input, PAST_START - **pass** |
| T7 | 11:00, 60 min (touches B003) | Available | Available, "11:00 to 12:00" - **pass** | Available, "11:00 to 12:00" - **pass** |
| T8 | after T1-T7 | bookings unchanged | deep-equal test passes; page shows "unchanged: yes (9 checks, 2 bookings)" - **pass** | table still B003/B004, "unchanged: yes (7 checks, 2 bookings)" - **pass** |
| | **Total** | | **8 / 8** | **8 / 8** |

Extra checks beyond T1-T8: code-based has 14 more unit tests (boundaries 1/120, start = now, malformed and impossible
dates, decimals and text, blocked vs overlap order, other rooms ignored, frozen data). Low-code: injection probe
(screenshot 20) and narrow-screen check (screenshot 21).

## 2. Engineering effort (Task #06)
**Measured** = wall-clock timestamps from the logs, file times and `evidence/timing.txt`. All building was done by the
AI agent (Claude Code) driving the editor or the browser; the student created the Appsmith account and approved the
publishing steps. The numbers therefore show the effort for an AI agent, not for a human developer.

| Phase | Code-based (measured) | Low-code (measured) |
|---|---|---|
| Setup | < 1 min: Node already available, `git init`, no packages | account sign-up by the student (not timed) + onboarding skip |
| Implementation | 2.3 min (15:49:31-15:51:47), rules + UI + 22 tests | 6.6 min (15:54:36-16:01:11), JS object + 9 widgets + bindings |
| Debugging | 1 fix: test script path in `package.json` (< 1 min) | 0 app defects; about 1 min lost because drag-and-drop from the widget panel did not work through browser automation (a tooling problem, not an Appsmith defect) |
| Testing | 0.7 min (22 automated + 9 browser checks) | 1.5 min (T1-T8 + probe, manual) |
| Publish / export | GitHub push + Pages (see the report) | deploy, make public, JSON export: about 5 min including waiting for approval |
| Acceptance tests passed | 8 / 8 | 8 / 8 |
| Unresolved defects | 0 | 1: fixed-layout canvas overflows at 375 px, the button label is cut off (screenshot 21) |

**Review, export and version control.**
- **Code:** every change is a git commit with a readable text diff. The tests run in one command, and the repository
  is the whole product.
- **Low-code:** changes are saved automatically in the Appsmith editor and become visible on "Deploy". There is no
  review step on the free plan. The export is one 52 KB JSON file; a diff of it is hard to read, because the widget
  positions and the JS code are inside JSON strings. "Connect Git" exists in the editor but was not used.

**Personal impressions (not measured).**
- Low-code felt faster for layout, because labels and widgets came ready-made.
- It felt slower for the rules: without a JS object, overlap and validation could not be expressed with widget
  settings alone.
- Debugging bindings is less transparent than reading a unit-test failure.

## 3. Comparison matrix (completed with evidence)
| Criterion | Code-based | Low-code (Appsmith) |
|---|---|---|
| Functional tests | **8 / 8** (automated + manual) | **8 / 8** (manual only) |
| Build and repair time | about 3 min build, < 1 min repair | about 8 min build + test, 0 min repair; 1 layout defect left open |
| Customization | full control of HTML/CSS, responsive layout (screenshot 10), CSP header, any rule | widget properties + one JS object; fixed layout overflowed on mobile; per-application permissions need the business plan (screenshot 22 text) |
| Security controls | `textContent` output, CSP meta tag, frozen data, 0 dependencies, static hosting (no server code) | platform-managed hosting and login for editors; "Make application public" toggle; workspace-level roles only; no control over CSP or headers; table Download button on by default |
| Versioning / portability | git history, plain files that run in any browser or static host | JSON export importable only into Appsmith (Cloud or self-hosted CE); Git sync available but not used here |
| Ongoing cost | $0 (GitHub Pages, no build) | $0 on the free plan; app-level access control, SSO and audit logs are paid features; platform updates are the vendor's responsibility |

## 4. Security checklist (Task #07, Lecture #12)
| # | Check | Code-based | Low-code | Evidence |
|---|---|---|---|---|
| S1 | Input validation (injection) | regex for start and duration, whole numbers only; `<img onerror>` -> INVALID_DURATION | the same rules in `Checker.evaluate`; `<img onerror>{{appsmith.user.email}}` -> INVALID_DURATION, binding not evaluated | screenshots 09, 20 |
| S2 | Output handling (XSS) | only `textContent`, no `innerHTML`/`eval` (grep: 0 code matches) + CSP | messages never contain user text; **not verified**: whether Text widgets would render HTML if they did | `T2_security_static_checks.txt` |
| S3 | Secrets | none in the repo (grep) | none in the export (scan: 0 emails/tokens); no datasources | `T2_security_static_checks.txt`, export scan |
| S4 | Permissions / sharing | public static site, nothing to log into | app public for viewing only (anonymous API call returned the page as `anonymousUser`, so the widget tree and the JS logic are readable by anyone); editing needs the owner's account; the free plan only has workspace-wide roles | screenshots 22, 23 |
| S5 | Connectors | none | none (`datasourceList` empty); "Connect data" prompts ignored | export JSON |
| S6 | Dependencies (SCA) | 0 runtime and 0 dev dependencies, so nothing to audit; Node is only the test runner | the platform and its widgets are third-party code we cannot audit; updates are applied by Appsmith | `package.json`; Appsmith release notes are the only source |
| S7 | Runtime checks (DAST, safe and manual) | local server: `../` paths stay inside the repo folder, `win.ini` -> 404 | manual probes in our own app only; Appsmith's servers were **not** scanned (no authorization) | `T3_dast_local_server.txt` |
| S8 | Data exposure | fictional data only; booking IDs, no names | fictional data only; screenshots 22-23 show the account display name of the student's own workspace, nothing else | screenshots |
| S9 | AI agent privileges | worked in this folder only; the GitHub push and the Appsmith public toggle needed the student's approval | the same; the student logged in, and the agent never entered passwords | session log |

## 5. Independent AI review: findings and decisions
A separate read-only reviewer (Claude sub-agent, no edit tools) was given the course's "comparison and review"
prompt. Its main points, with my decisions:

| # | Finding | Verified? | Decision |
|---|---|---|---|
| R1 | Start-time parsing differs: code uses a strict `YYYY-MM-DDTHH:MM` round-trip check; low-code uses `new Date(StartPicker.selectedDate)`. | yes (read both files) | **Accepted as a documented difference.** In UTC+5, T1/T2/T7 printed the expected local times (12:00-13:00, 10:00-11:00), so parsing was correct in this environment. Other time zones were not tested. |
| R2 | Low-code bookings have no `roomId` filter. | yes | **Accepted, not fixed.** The scenario has one room, so the results are equal. With a second room this would be a defect. |
| R3 | Low-code T8 check is weaker: the snapshot is lazy and the array is mutable; code data is frozen. | yes | **Accepted.** Recorded as a maintainability and integrity gap of the low-code track. |
| R4 | The injection probe never reaches a Text widget, so it does not prove the Text widgets are safe. | yes | **Accepted.** Marked "not verified" in S2. |
| R5 | "Blocked" comes only from the room-status control; the data flag is unused. | yes | **By design:** Task #04 asks for a room-status control. Both tracks behave the same. |
| R6 | Low-code manual tests depend on the live clock and stop being reproducible after 2027-03-15. | yes | **Accepted;** noted in the contract. |
| R7 | The screenshots say "My first application", but the export is named "Smart Campus Room Checker (low-code)". | yes | **Explained:** it is the same app, renamed after testing (same page id `6b080fd6...`). |

## 6. Recommendation
**Choose the code-based solution for the Smart Campus checker.** Both tracks passed 8/8. Only the code-based track has:
- repeatable automated tests;
- a reviewable git history;
- a responsive layout;
- full control over output encoding and headers;
- no vendor lock-in.

**Low-code (Appsmith) suits a quick internal admin prototype.** It works when the users are a known group and the
layout is desktop-only. It needs these conditions:
1. Git sync is turned on, so that changes can be reviewed.
2. The app stays private.
3. The rules stay in one JS object, so that they could later be copied into code.

**Incomplete or simulated low-code behaviour, clearly labelled:**
- The low-code tests are manual. Appsmith has no automated test runner on the free plan.
- Mobile layout is defective.
- Text-widget HTML rendering was not verified.
- The rules are a script (JS object), not visual configuration. The platform could not implement the overlap and
  duration rules without code.
