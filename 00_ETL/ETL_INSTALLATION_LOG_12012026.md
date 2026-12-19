# PaperGraph Lite: Build and Installation Log
*Created: 2026-12-01 20:15 EST*

**Bottom line:** **PaperGraph Lite is concluded: Max closed release 1 as final on 2026-12-19 (DECISION-CLOSE-RELEASE-1-20261219), so the live site deployed from `87c2ac0` is the finished product.** Its code is as of `d9656c2`, deployed by CI run 50516715532. The final record is 92.6% (88 of 95 points), 51 of 53 tasks and 5 of 6 gates (M0 to M4), with 0 READY and 0 DRIFT. Two accepted residuals stay in the tracker: T-019, the M5 metrics gate (`blocked`, closed as not passed), and T-069, MedCPT (SPEC-035, `todo`, parked); `SHOW_METRICS` and `SHOW_MEDCPT` stay `false`. The tracker stays AMBER because baseline v1 is still `proposed` and the gate is closed, not because work is unfinished. No new build work is planned, and any later change, including a dependency or security update, needs a new decision row first. Only records changed after `87c2ac0`, so its checks still hold: vitest 1,890 of 1,890 in 89 files, tsc and eslint clean, pytest 168 passed. This log is synced to HEAD `3446abe` plus the closure decision (2026-12-19, from the 13:09 EST tracker refresh).

Here is where the build stands:

- **Closure:** at about 13:08 EST on 2026-12-19, Max approved DECISION-CLOSE-RELEASE-1-20261219 "as written", after choosing "Close release 1 as final" and "Keep both, final 92.6%" at about 13:05 EST. It is in `00_PROJECT_TRACKER/decisions.md`, uncommitted, to be committed with this sync. Release 1 is final: the live site (code as of `d9656c2`, deployed by CI run 50516715532 on `87c2ac0`) is the finished product and stays deployed. T-019 (metrics gate, `blocked`, closed as not passed) and T-069 (MedCPT, SPEC-035, `todo`, parked) stay in the tracker as accepted residuals, so the final record is 92.6% (88 of 95 points), 51 of 53 tasks and 5 of 6 gates; `SHOW_METRICS` and `SHOW_MEDCPT` stay `false`. No new build work is planned. Any later change, including a dependency or security update, needs a new decision row first (reopening metrics under SPEC-034 D7, shipping MedCPT under SPEC-035). Baseline v1 stays `proposed`, so the tracker stays AMBER, which reflects the open baseline and the closed gate, not unfinished work, and the 16 issue-log entries at `workaround` stay as they are.
- **Tracker** (at `3446abe`, the final refresh at 13:09 EST on 2026-12-19; the tracker change is committed in `aaa13e8`, and the numbers are unchanged since 11:18): AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`. 92.6% (88 of 95 points), 51 of 53 tasks done (96.2%), 0 in progress, 1 blocked (T-019), 1 `todo` (T-069, parked, Later phase), and 5 of 6 gates passed (M0 to M4), with 0 DRIFT and 0 READY; 51 tasks have evidence ok. The change from 92.4% (85 of 92 points, 50 of 52 tasks) is only T-071 (SPEC-037, 3 points, done, evidence `d9656c2`). In the same decision (DECISION-POST-GATE-SITE-PHASE-20261219, committed in `aaa13e8`), Max moved T-070 (SPEC-036) out of M1 into the new phase "Site design (after the gates)", which has no gate, so M1 is back to 22 points and 11 items; the move changes no total. Per phase: M0 9 of 9, M1 22 of 22, M2 11 of 11, M3 24 of 24, M4 9 of 9, M5 7 of 9, Site design 6 of 6 and Later 0 of 5. Parked T-069 keeps counting, and T-019 stays `blocked` (both reaffirmed in that decision). Earlier, `dfa2e12` raised the tracker from 92.1% (82 of 89 points) to 92.4% by adding T-070 to M1, and the drop from 97.6% (82 of 84 points, 49 of 50 tasks) was only T-069 (5 points) joining the denominator in the "Later" phase (`a5f857c`); no done work was lost. The printed forecast (2026-12-19) isn't meaningful, because baseline v1 is proposed and has no finish date. M2 is still 100%: turning the answer on isn't a tracker task. `fa0cbe5` removed T-063 to T-067 as superseded (SPEC-034 D2) and added T-068, and `880d7ee` recorded T-068 done with `b43247c`. `f707320` named ACCEPT-SPEC-034-20261216 as T-019's evidence, which made the closed gate show READY; `ae405aa` removed that evidence, so T-019 stays `blocked` and no task shows READY.
- **M2 Cited answer:** 11 of 11 points, signed off on 2026-12-11 (SIGNOFF-M2-20261211). **The public answer is now on.** `608526a` sets `SHOW_ANSWER = true` in `web/lib/config.ts` and adds the decision row SPEC-019 D1 requires, naming both M2 gate runs (10 of 10 and 9 of 10) and Max's review (0 of 35 quotes unsupported). The answer stays opt-in (SPEC-002 D4); the model is Llama-3.2-3B-Instruct-q4f16_1-MLC via WebLLM 0.2.89, and the privacy notice names the model hosts. SPEC-030 D1 ties `SHOW_ANSWER_METRICS` to the answer, so the panel shows a code-written summary, score chips and a score table from the quoted sentences; these aren't the card metrics SPEC-034 closed, and `SHOW_METRICS` stays `false`. Rollback is `SHOW_ANSWER = false` with its own decision row.
- **M5 Metrics:** 7 of 9 points done (78%): T-055, T-056, T-057, T-059, T-061, T-062 and T-068. The only open task is T-019 (2 points), the metrics gate, closed as not passed under SPEC-034 D1; it stays `blocked` because the tracker counts a gate as passed only when it is `done`. T-063 to T-067 were removed by SPEC-034 D2, so no M5 build work is pending. Two ways to reopen are parked (ISSUE-032): balanced 5-fold by paper (D5) and more labelled development abstracts (D6). Reopening needs a new decision spec that keeps the thresholds and the test4 freeze (D7), and the corrected dev3 labels (`d01819f`) apply to any reopening. **M5 stays closed:** at 19:58 EST on 2026-12-17 Max decided to "leave M5 closed" (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`), so no reopening spec is written, D5 and D6 stay parked, T-019 stays `blocked`, `SHOW_METRICS` stays `false`, and the thresholds and the test4 freeze are unchanged.
- **Site design (SPEC-036):** `f8d88c3` (32 files, +1,285/−423) gives the site the classic theme design in light and dark: a new palette, Geist and Geist Mono from the `geist` npm package pinned exactly at 1.10.0 (OFL-1.1, bundled, so no outside font request and no CSP change), a labelled Light/Dark switch, a new header and hero, a "How it works" strip, three columns from the `xl` breakpoint, restyled cards, table and filters, an answer panel that is dark in both themes, and a "Why trust it" card. The graph, checks, allowlist, CSP, budgets and thresholds are unchanged. Max accepted the spec on 2026-12-18 ("Approve SPEC-036", ACCEPT-SPEC-036-20261218 in `decisions.md`).
- **Paper details and filters (SPEC-037):** `d9656c2` (21 files, +1,293/−78) reads authors, volume, issue, pages, DOI and the MeSH major-topic flag from the efetch response the site already fetches, so it adds no request, address or CSP change. Each card shows an author line, year;volume(issue):pages, a DOI link, "· iCite", a MeSH row with major topics starred, a Cite panel (AMA, APA and NLM, built by code in `web/lib/cite.ts`) and Copy PMID. The sidebar gains a "Results by year" chart of the loaded papers, study-type checkboxes with counts, "Hide retracted papers" (off by default) and Clear filters. The new fields are display only, and a test checks they never reach the model (SPEC-037 D2); two tests now find the MedCPT switch by its label. The commit records unit tests 1,890 passed (89 files), tsc and ESLint clean, the webpack build and its checks passing, browser tests updated for CI, and a manual check on the built site with a live search. Max accepted the spec at about 10:56 EST on 2026-12-19 ("Approve SPEC-037", ACCEPT-SPEC-037-20261219), and the tracker counts it as T-071.
- **Matrix colour for the Site design phase:** `87c2ac0` makes a phase with no gate take its colour from its own tasks, so the traceability matrix and summary hub now show the finished Site design phase green; gated milestones still follow the status file, so M5 stays red.
- **Later backlog:** `a5f857c` parks SPEC-035 (MedCPT ranking on the public site) as T-069 in a new "Later" phase, "Parked for a later date (backlog)", with no gate: `todo`, owner Max, 5 points, not started. `SHOW_MEDCPT` stays `false`. At closure, T-069 stays parked as an accepted residual (DECISION-CLOSE-RELEASE-1-20261219).
- **Checks in this sync** (2026-12-19 12:30 EST, at `87c2ac0`): vitest 1,890 of 1,890 passed in 89 files; `tsc --noEmit` clean; eslint clean; pytest 168 passed, 1 skipped, 1 deselected, up from 162 because of the 6 new matrix tests in `87c2ac0`. No builds were run this sync. In the 11:18 sync (at `3e26b16`), vitest was 1,890 of 1,890 in 89 files, tsc and eslint were clean, and pytest was 162 passed, 1 skipped, 1 deselected. In the 10:22 sync (at `dfa2e12`), vitest was 1,833 of 1,833 in 86 files, with tsc, eslint and pytest the same. In the 09:05 sync (at `2384e77`), the counts were the same, and builds in the sandbox used `next build --webpack`, because Turbopack's CSS step binds a local port (ISSUE-001); CI uses the normal build. In the 2026-12-17 20:32 sync (20:32 to 20:38 EST, at `ce3505f`): vitest 1,733 of 1,733 in 84 files; `tsc --noEmit` clean; eslint clean; pytest 162 passed, 1 skipped, 1 deselected. `608526a` changed its tests test-first with none skipped, and its unit suite was 1,733 of 1,733. In the 19:42 sync (at `86f2024`), vitest was 1,729 of 1,729 in 84 files, tsc and eslint were clean, and pytest gave the same counts. In the 19:17 sync (at `d01819f`), vitest and pytest gave the same counts, and at 19:14, before that commit, `web/tests/evals/metrics-live-set.test.ts`, which reads the labels file, passed 6 of 6. `608526a` is the first change to the site's code since `b43247c`. Earlier, at `b43247c` (`check_committed.sh`, a clean copy), pytest was 152 passed, 5 skipped, 1 deselected, and Max's `npm run build:e2e` passed with the new `check-no-test-hooks` step.
- **Push state:** GitHub `main` is at `87c2ac0`, checked with the GitHub connector at 12:27 EST and again at about 13:09 EST on 2026-12-19; `3446abe` is local only (not pushed yet) as of about 13:09 EST. CI, read through the public GitHub Actions API, passed and deployed three times: run 50509366893 on `3e26b16` (deploy 16:15:07Z = 11:15 EST), run 50516033575 on `aaa13e8` (deploy 17:19:05Z = 12:19 EST) and run 50516715532 on `87c2ac0` (deploy 17:25:04Z = 12:25 EST). `d9656c2` has no run of its own (total_count 0), because it was pushed together with `3e26b16`, whose run built it. The live check with curl at 12:36 EST found the home page last-modified 17:25:01 GMT; the home, `/admin/` and 404 pages load 13 JavaScript chunks, `web/scripts/check-no-test-hooks.mjs` reported clean, `__loadSharedModel`, `createScriptedModel`, `0.71 (95% CI` and `NEXT_PUBLIC_TEST` appear 0 times, and the controls `eutils.ncbi.nlm.nih.gov` (1 chunk), "Copy PMID" (1) and "MeSH" (1) are present. At the 11:18 sync, GitHub `main` was at `3e26b16`, checked through the GitHub API at about 11:14 EST on 2026-12-19; `dfa2e12`, `d9656c2` and `3e26b16` were all on `main`. The CI run IDs weren't read then (`gh` fails certificate verification in the sandbox); they are now recorded above (run 50509366893 built `3e26b16`). The live check with curl at about 11:15 EST found the home page last-modified 16:15:01 GMT (11:15 EST); its 11 JavaScript chunks contained "Copy PMID", "AMA", "MeSH" and "Colour theme", and `__loadSharedModel` and `createScriptedModel` appeared 0 times. So CI passed and deployed SPEC-037. At the 10:22 sync, GitHub `main` was at `fe981aa`, checked through the GitHub API at about 10:20 EST, and `dfa2e12` was local only; no CI run was read, and the live site wasn't rechecked, because its code was unchanged since `2384e77` (last live check 09:05 EST). At the 09:05 sync, GitHub `main` was at `2384e77`, checked through the GitHub API on 2026-12-19, and local and remote matched. All four commits since `ce3505f` (`438c323`, `f8d88c3`, `a5f857c`, `2384e77`) were committed from Max's terminal. Max reported "CI passed" on `2384e77`; the run ID isn't visible from the sandbox (not recorded). The live check at about 09:05 EST on 2026-12-19, in the in-app browser, found the new header "PaperGraph Lite", the nav links How it works, Privacy and Eval scores, the "Colour theme" switch, the "How it works" strip and GeistSans loaded, with `connect-src` unchanged (`eutils.ncbi.nlm.nih.gov`, `icite.od.nih.gov`, `huggingface.co`, `raw.githubusercontent.com`, `us.aws.cdn.hf.co`). At the 2026-12-17 20:32 sync, GitHub `main` was at `ce3505f`, checked with `git ls-remote` at 20:31 EST; Max pushed every commit since `86f2024`. The first pushes of `4456cbc` went to the wrong folder, because a bare `git push` ran in a terminal tab sitting in `CLAUDE_PLUGINS`, and the commit landed with the `cd`-prefixed push (a further ISSUE-029 case, wrong folder). CI run 50199496781 on `608526a` failed at "Browser tests": `e2e/admin.spec.ts:50` failed in the metrics-off and metrics-on projects (2 failed, 85 passed), so the deploy was skipped and the live site kept the answer off. `b1e59b8` fixed the test (ISSUE-033), and run 50200844917 passed and deployed (python 01:24:38Z, web 01:27:01Z, deploy 01:27:15Z = 20:27 EST), the first deploy with the answer on. A push at 20:24 EST ran before `366e520` was committed and had nothing to send; `366e520` and `ce3505f` landed later, and run 50201745657 on `ce3505f` passed and deployed (python 01:31:21Z, web 01:34:33Z, deploy 01:34:52Z = 20:34 EST). The live checks at 20:27 and 20:35 EST (curl from the sandbox, no real browser) found home and `/admin/` returning 200 (last-modified 01:34:46 GMT at 20:35), CSP `connect-src` unchanged (`'self'`, `eutils.ncbi.nlm.nih.gov`, `icite.od.nih.gov`, `huggingface.co`, `raw.githubusercontent.com`, `us.aws.cdn.hf.co`), and 12 JS chunks of 1,834,849 bytes (1,814,098 with the answer off). "Write a short answer" appears once, "Built with Llama" twice, "Short answer" once and the model ID once, and the home page notice names Hugging Face; `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel` and `pickMetrics` appear 0 times. On `/admin/`, only rank (MedCPT) and metrics carry an off tag. Not checked here: that no model host is contacted before the click (CI's `e2e/privacy-requests.spec.ts` passed it), and a real answer on the live site. A parallel sync by another session ran at 20:35 EST and was withdrawn at 20:38 EST: it wrote and deleted its own status file and changed and restored the README and project documentation, so it left nothing in git. At the 19:42 sync, `main` was at `86f2024`, checked through the GitHub connector at 19:39 EST. Max pushed `45112c9`, which reached `main` on the first push, and `86f2024`. Run 50192907245 on `45112c9` passed and deployed: jobs python, web and deploy all succeeded (deploy 00:34:10 UTC = 19:34 EST). Run 50194124690 on `86f2024` passed and deployed the same way (deploy 00:41:58 UTC = 19:41 EST). Both commits change records only, not the site's code. The live check at 19:36 EST, after the `45112c9` deploy (last-modified 00:34:04 GMT), downloaded the home, `/admin/` and 404 pages and all 13 JavaScript chunks they load. `web/scripts/check-no-test-hooks.mjs` reported clean: 0 of 13 chunks contain `__loadSharedModel`, `0.71 (95% CI` or `NEXT_PUBLIC_TEST`, and the controls `eutils.ncbi.nlm.nih.gov` (1 chunk) and `Llama-3.2` (2 chunks) are present. Earlier on 2026-12-17, `main` was at `d01819f` (checked with `git ls-remote` at 19:17 EST): Max pushed `6456d2a` and `d01819f` together, and the first push landed; until then `main` stayed at `ae405aa`. CI for `f707320` to `ae405aa` is now recorded through the GitHub Actions API (read 2026-12-17), and every run passed: 49813565175 (`f707320`), 49814966135 (`0e9076d`), 49815537073 (`8f6a959`), 49816085803 (`c891c87`), 49816870306 (`695c82b`) and 49817953423 (`ae405aa`, deploy 14:22:46 UTC = 09:22 EST on 2026-12-16). After the `ae405aa` deploy, home and `/admin/` returned HTTP 200 (last-modified 14:22:41 GMT), CSP `connect-src` was unchanged, and the bundle had no `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel` or `pickMetrics`. Run 50190864308 on `d01819f` passed and deployed: jobs python (00:17:17 UTC), web (00:20:33 UTC) and deploy (00:20:52 UTC = 19:20 EST on 2026-12-17); `d01819f` changes only an eval labels file and records, not the site's code. The live check at 19:24 EST passed: home and `/admin/` return 200 (last-modified Fri, 18 Dec 2026 00:20:46 GMT), CSP `connect-src` is unchanged, and across the 12 JS chunks from home and `/admin/` (1.8 MB), `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel`, `pickMetrics` and `runAnswer` each appear 0 times. On 2026-12-16, Max pushed from the terminal after each commit group from `f707320` to `ae405aa` and checked `main` after each, and every push landed. Earlier, the first pushes of `fa0cbe5` to `880d7ee`, and of `565eeba` and `fa3bae0`, missed and landed on the second try (ISSUE-029). CI runs 49802710071 (`565eeba`) and 49804671967 (`6eb9c8a`) passed and deployed, at 13:05:31 and 13:14:56 UTC. Run 49811466495 on `b43247c` and run 49811813832 on `880d7ee` passed and deployed, at 13:50:18 and 13:52:07 UTC, so the live site carries the T-068 fix. The commits from `f707320` to `ae405aa` change records, the matrix generator and `.gitignore`, not the site's code. Live check on 2026-12-16 09:07 EST (`c891c87`): none of the 13 JS chunks served by the home page and `/admin/` contains `__loadSharedModel`, `createScriptedModel`, the scripted labels or any test flag name (controls `eutils.ncbi.nlm.nih.gov` and `Llama-3.2` found).
- **Issue log:** 33 entries: 17 resolved, 16 `workaround` and 0 open, unchanged since the 11:18 sync. ISSUE-033 was opened at 20:19 EST by another session (the browser test still listed the answer as switched off; the `/admin` page was right to drop the tag), fixed in `b1e59b8` and closed as resolved in `366e520`, pinned by `web/e2e/admin.spec.ts` "switched-off kinds carry Off on the site, and the answer and search carry none". `ce3505f` adds an "Evidence Added" section quoting CI 50200844917. The wrong-folder push of `4456cbc` is a further case of ISSUE-029, which stays `workaround`. At the 19:42 sync the log had 32 entries: 16 resolved, 16 `workaround` and 0 open. `86f2024` adds Approach steps 4 and 5 to ISSUE-029: on 2026-12-17 a multi-line commit command twice never reached git (HEAD stayed at `d01819f`, `.git/index` untouched), and the same command on one line with `git commit -F` landed `45112c9` first try. ISSUE-029 stays `workaround`. `d01819f` updated ISSUE-032's "what remains" note: the label typo is checked and fixed. ISSUE-032 (the learned metric scorer misses the development bar in every held-out rotation, so the metrics gate can't be reached) was opened at `workaround` in `fa0cbe5`, linked to SPEC-034. The missed first push of the new commits is a further case of ISSUE-029. ISSUE-031 (CI unit tests time out on the trainer's out-of-fold test) was opened (`27f1a0b`), fixed (`5b06c3d`) and resolved (`6f0f127`) on 2026-12-16; `16a23bd` corrected its CI evidence to run 49731534477.
- **Earlier results** (DEV-STOP-SPEC-033-20261216 and its held-out results, SPEC-033 plan Tasks 1 to 5 and ISSUE-031, SPEC-031's development runs and DEV-STOP, SPEC-032 closed under Option D, the M4 follow-ups, Task 7W, SPEC-027 MedCPT on WebGPU, the T-030 MedCPT test, the OMOP file, the deferred-minor triage) stay in their module sections and in Build Steps by Date.

The first public release decision is now recorded (DECISION-RELEASE-1-20261206).

The milestone line shows where the build stands:

![Vertical milestone line, 92.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Site design 100%; Later Parked for a later date 0%.](00_IMAGES/milestones_12192026_1309.png)

*This is the final milestone line, at closure. The pointer is on M5 Metrics, at 92.6% overall (88 of 95 points). M5 shows 78% (7 of 9 points): T-055, T-056, T-057, T-059, T-061, T-062 and T-068 are done, and the 2 missing points are T-019, the metrics gate, closed as not passed under SPEC-034 D1 and kept `blocked`. The new "Site design" node is the phase "Site design (after the gates)", 6 of 6 points: T-070 (SPEC-036) and T-071 (SPEC-037). The rise from 92.4% (85 of 92 points) is only T-071 (3 points); T-070 moved there from M1, so M1 is back to 22 of 22. The parked T-069 (5 points, the "Later" phase, 0 of 5) stays in the denominator by Max's choice (DECISION-POST-GATE-SITE-PHASE-20261219). M0 is 9 of 9 points, M2 11 of 11, M3 24 of 24, M4 9 of 9, and "M5 Metrics" is the phase "Metrics (new approach)", shortened for the figure. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `3446abe`, refreshed at 13:09 EST on 2026-12-19; the counts are unchanged since 11:18.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-19:

| Module | Goal | Exit gate | State at closure (2026-12-19 13:09) |
| -- | -- | -- | -- |
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). **On the public site since 2026-12-17** (DECISION-SHOW-ANSWER-ON-20261217, `608526a`; first deploy `b1e59b8`) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216) and **kept closed** (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`). The gate never ran: SPEC-033's development runs missed their bar (DEV-STOP-SPEC-033-20261216). Test4 frozen (`a6ae418`) and unseen; R4 not delivered in this release; reopening needs a new spec (SPEC-034 D7); accepted as a residual at closure (DECISION-CLOSE-RELEASE-1-20261219) |
| **Site design (after the gates)** | Site work shipped after M0 to M4 were signed off: T-070 (SPEC-036), T-071 (SPEC-037) | None; each task's evidence is its spec, Max's accept decision, its tests and CI | T-070 and T-071 done 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219) |
| **Later (backlog)** | Work parked for a later date: T-069, SPEC-035 (MedCPT ranking on the public site) | None: the phase has no gate | **Parked** (`a5f857c`): T-069 `todo`, owner Max, 5 points, not started; accepted as a residual at closure |

The State column is a snapshot; [decisions.md](../00_PROJECT_TRACKER/decisions.md) is the source of truth for gate sign-offs.

<!-- toc -->
## Contents

- [How to Read and Update This Log](#how-to-read-and-update-this-log)
- [Environment and Tools](#environment-and-tools)
- [Project Data Requirements](#project-data-requirements)
- [M0 Foundation](#m0-foundation)
- [M1 Live Search](#m1-live-search)
- [M2 Cited Answer](#m2-cited-answer)
- [M3 Better Ranking and Concepts](#m3-better-ranking-and-concepts)
- [M4 Admin](#m4-admin)
- [M5 Metrics (New Approach)](#m5-metrics-new-approach)
- [Site Design (After the Gates)](#site-design-after-the-gates)
- [Build Steps by Date](#build-steps-by-date)
- [Next Steps](#next-steps)

<!-- /toc -->

## How to Read and Update This Log

This log is for Max, and for anyone reviewing the public repository, who needs to know what was built, with which tools, and what evidence backs each gate. Read the bottom line first, then the module you're working on.

PaperGraph Lite is a browser-only static site with no ETL and no database, so **this file holds the project's build and installation history**. It keeps the `ETL_INSTALLATION_LOG_` name because the summary hub (`scripts/project_summary.py`) shows the newest `00_ETL/ETL_INSTALLATION_LOG_*.md` in its "ETL documentation" tab.

Follow these rules when you update it:

- Take every count, hash, date and version from a file or from git output. Write "not recorded" when there's no evidence.
- Take points and task counts from [tasks.yaml](../00_PROJECT_TRACKER/tasks.yaml), and gate sign-offs from [decisions.md](../00_PROJECT_TRACKER/decisions.md).
- Add one row per commit or sign-off to Build Steps by Date, then move the `etl-log:last-commit` marker to the new HEAD.
- Keep it public-safe: no local absolute paths, email addresses, keys, abstracts or article text.

## Environment and Tools

Versions here come only from the pinned files. A range such as `^5` isn't an exact pin, and `<pin>` marks a version nobody has pinned yet.

These are the runtimes and packages the build uses:

| Tool | Version | Pinned in | Used for |
| -- | -- | -- | -- |
| Node.js | 22 (CI); v22.19.0 local | `ci.yml` `node-version` | Build, unit and browser tests |
| Python | 3.11 (CI); 3.14.7 in local `.venv` | `ci.yml` `python-version` | Issue-log and summary hub tests |
| `next` | 16.4.6 | `web/package.json` | Static export under `/papergraph-lite/` |
| `react`, `react-dom` | 19.3.0 | `web/package.json` | UI |
| `@langchain/langgraph` | 1.7.5 | `web/package.json` | The fixed browser graph (from plan Task 9) |
| `@langchain/core` | 1.5.1 (approved, D10) | `web/package.json` | Required by `@langchain/langgraph` |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.3 | `web/package.json` | Styles |
| `vitest` | 5.1.2 | `web/package.json` | Unit tests |
| `jsdom` | 29.1.1 (approved, D10) | `web/package.json` | Reading XML in tests |
| `yaml` | 2.9.1 (approved, D10) | `web/package.json` | Checking the workflow file in tests |
| `eslint-config-next` | 16.4.6 | `web/package.json` | Lint rules |
| `@playwright/test` | `^1.65.0` (range) | `web/package.json` | Browser tests |
| `typescript`, `eslint` | `^5`, `^9` (ranges) | `web/package.json` | Type check, lint |
| `@types/node` | `^22` (range; approved, D10) | `web/package.json` | Node types for `vitest` 5.1.2 |
| `tsx` | 4.23.15 | `web/package.json` (devDependency, exact pin) | Runs `score:search`, `score:metrics` and `train:metric-scorer` (DECISION-TS-RUNNER-20261202; `train:metric-scorer` since `7f7f68d`) |
| `@mlc-ai/web-llm` | 0.2.89 (`2a677e6`) | `web/package.json` | The in-browser answer model runtime (M2, T-020); the chosen model is Llama-3.2-3B-Instruct-q4f16_1-MLC (SPEC-014, `5b044b2`) |
| `langsmith` | 0.14.1 (`0290582`) | `web/package.json` (devDependency) | Uploads the answer eval results (`web/scripts/eval-upload.ts`, M2, T-023) |
| `@huggingface/transformers` | 4.3.2 (`e92a468`) | `web/package.json` | MedCPT ranking, loaded only inside the Web Worker of the MedCPT eval build (M3, SPEC-025 D2, A2) |
| `geist` | 1.10.0 (`f8d88c3`) | `web/package.json` (exact pin) | The Geist and Geist Mono fonts, OFL-1.1, bundled with the site, so no outside font request (SPEC-036) |
| `pytest` | 9.1.1 | `requirements-dev.txt` | Python tests |
| `PyYAML`, `markdown-it-py` | 6.0.3, 4.3.0 (committed in `f879131`) | `requirements-dev.txt` | Summary hub (SPEC-003) |
| `psycopg[binary]`, `click` | 3.3.10, 8.5.1 (`fe0f551`) | `requirements-omop.txt` | The MeSH-to-OMOP builder, on Max's Mac only; CI and the site don't use them (SPEC-025 D10) |
| `torch`, `transformers`, `onnx`, `onnxruntime` | 2.15.0, 5.27.1, 1.23.2, 1.32.0 (`0fca269`, `106f1ab`) | `tools/medcpt/requirements.txt` | The MedCPT ONNX conversion and reference scores, development only (SPEC-025 D6) |

Four of these, `@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1 and `@types/node` `^22`, waited for Max under SPEC-002 D10. **Max approved all four** (APPROVAL-D10-PINS-20261201); the approval is recorded in decisions.md and committed in `6208fdb`. The UI kit packages (`@base-ui/react`, `lucide-react` and others) use ranges and aren't listed.

Every GitHub Action in [ci.yml](../.github/workflows/ci.yml) is pinned to a full commit hash, with its release after it:

| Action | Release |
| -- | -- |
| `actions/checkout` | v7.0.1 |
| `actions/setup-python` | v7.1.0 |
| `actions/setup-node` | v7.1.0 |
| `actions/upload-pages-artifact` | v5.0.0 |
| `actions/deploy-pages` | v5.0.1 |

The site has no keys and no `.env` file. CI reads one repository variable, `PAGES_ENABLED`, which kept deployment off until Max set it to `true`, and builds with `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`. (Superseded by the 2026-12-10 change below) **Deployment is on:** on 2026-12-06 Max set the Pages source to GitHub Actions and `PAGES_ENABLED=true` in GitHub's repository settings.

(Superseded by the next paragraph) **Deployment is off again.** On 2026-12-10 at about 04:02 UTC, after the ISSUE-020 rollback, Max set the repository variable `PAGES_ENABLED` to false. It stays off until CI is green on the fix for the browser test that failed in run 48473857266.

**Deployment is on again.** After CI run 48475236216 passed on `c17830e`, Max set `PAGES_ENABLED` back to true and re-ran that run, which deployed `c17830e` at 04:59:18 UTC on 2026-12-10.

SPEC-011 adds `SHOW_METRICS = false` to [web/lib/config.ts](../web/lib/config.ts), so the published site shows no metrics. A test-only build flag, `NEXT_PUBLIC_TEST_SHOW_METRICS=1`, turns metrics on for the metrics-on test build and nowhere else.

The Makefile gains `check-committed` (`scripts/check_committed.sh`, commit `8b74647`). It runs lint, typecheck and unit tests on `git archive HEAD`, so it checks exactly what's committed, but it doesn't run the production build or the browser tests. Commit `cf2e90e` made it run pytest too and list every uncommitted file. Since `fc84cb8`, its clean copy is a shared clone at HEAD instead of an archive, so tests that read git history run in it.

Since `6208fdb`, `web/package.json` gains three scripts:

| Script | Runs | Used for |
| -- | -- | -- |
| `build:metrics-on` | `node scripts/build-metrics-on.mjs` | The metrics-on test build (SPEC-011) |
| `build:e2e` | `build:metrics-on`, then `build` | Both builds before the browser tests |
| `pick:test-pmids` | `tsx scripts/pick-test-pmids.ts` | Picking the frozen metric test PMIDs (SPEC-010) |

None of them changes a dependency version, so the versions table above still holds.

From `c3fc2b7` to `d82f3ee`, no tool, version, Makefile target, `package.json` script or environment variable changed. The `pick:test-pmids` picker gained a repeatable `--exclude-pmids` option in `83d210d`, in its code rather than in `package.json`.

[ci.yml](../.github/workflows/ci.yml) gains 8 lines: a step, "Build the metrics-on test site" (`npm run build:metrics-on`), runs before the normal build. The browser tests now run two projects, metrics-off and metrics-on.

`.gitignore` gains three entries: `/web/next-env.d.ts` (`8a615f1`, DECISION-NEXTENV-20261201), `/web/out-metrics-on/`, the metrics-on build's output folder (`e7047ac`), and an entry for Archify receipts, which hold absolute local paths (`09ff000`).

In the sandbox, `npm run score:*` can't start, because tsx's IPC socket is refused ([ISSUE-011](../00_LOGS/ISSUE-011_score-scripts-cannot-start-under-npm-run_12022026.md)). The workaround is `node --import tsx scripts/score-search.ts`.

The test-PMID picker can't reach PubMed from the sandbox either, because Node's fetch resolves the host itself and the sandbox gives Node no DNS ([ISSUE-016](../00_LOGS/ISSUE-016_picker-cannot-reach-pubmed-from-the-sandbox_12042026.md)). The workaround is that Max runs the picker in their own terminal.

From `6429b73` to `0c89710`, no package, Makefile target, CI step or `pyproject` setting changed. The approved M2 plan listed `@mlc-ai/web-llm` 0.2.89 for M2 Task 2 as planned only.

From `0c89710` to `7d40199`, the only change is `@mlc-ai/web-llm` 0.2.89, pinned in `web/package.json` with its lock file in `2a677e6` (M2 Task 2). No Makefile target, CI step or `pyproject` setting changed.

From `7d40199` to `0455109`, `web/package.json` gains `langsmith` 0.14.1 (`0290582`) and three scripts, and `build:e2e` now also runs `build:fake-model`:

| Script | Builds or runs | Used for |
| -- | -- | -- |
| `build:fake-model` | A scripted test model, built into `web/out-fake-model` and never deployed | The answer browser tests (`e2e/answer.spec.ts`) |
| `build:answers-eval` | An eval-only build into `web/out-answers-eval` (from `0455109`) | The live answer eval |
| `eval:answers` | The live answer eval | M2 gate evidence (T-023) |

In the same range, [ci.yml](../.github/workflows/ci.yml) gains one step, "Build the fake-model test site" (`npm run build:fake-model`), and only `e2e/answer.spec.ts` uses it. Two Playwright configs are new, `web/playwright.model-trial.config.ts` and `web/playwright.answers-live.config.ts`, and both run on Max's Mac in a browser with WebGPU. Three environment variable names are new: `NEXT_PUBLIC_TEST_FAKE_MODEL` (test build only), `NEXT_PUBLIC_ANSWER_EVAL_HOOK` (eval build only, from `0455109`) and `LANGSMITH_API_KEY`. Only `web/scripts/eval-upload.ts` reads `LANGSMITH_API_KEY`, from the environment; it is never a `NEXT_PUBLIC_*` name, the upload is skipped when no key is set, and `web/.env.langsmith` is gitignored. `.gitignore` also ignores the full answer files `eval/results/answers-*.json`, keeping their summaries, and `/web/out-answers-eval/` (`0455109`).

From `0455109` to `09f3691`, no package, Makefile target or [ci.yml](../.github/workflows/ci.yml) step changed. SPEC-019 (`add75fa`) adds `SHOW_ANSWER = false` to [web/lib/config.ts](../web/lib/config.ts), so the public build shows no answer until M2. One environment variable name is new, the test-only build flag `NEXT_PUBLIC_TEST_SHOW_ANSWER`, and only `web/scripts/build-fake-model.mjs` and `web/scripts/build-answers-eval.mjs` set it (SPEC-019 D2, D4). `web/playwright.answers-live.config.ts` changed with it.

From `09f3691` to `034c5ab`, nothing changed in the Makefile, `web/package.json`, `.github/` or `pyproject.toml`, so the versions table above still holds. The files listed for `5acc0f6` (code, tests, SPEC-021 and records) don't include any of them.

From `5acc0f6` to `c6bc439`, `web/package.json` gains `@huggingface/transformers` 4.3.2 (`e92a468`) and three scripts:

| Script | Runs | Used for |
| -- | -- | -- |
| `build:medcpt-eval` | `node scripts/build-medcpt-eval.mjs` | The MedCPT eval build, into `web/out-medcpt-eval/`, never deployed (`e92a468`) |
| `rank:sheet` | `tsx scripts/rank-sheet.ts` | Max's blind rating sheet for the MedCPT experiment (`e690292`) |
| `score:rank` | `tsx scripts/score-rank.ts` | nDCG@10, the 50-paper median ranking time and the copy check (`e690292`) |

The rest of the range changes these files, and nothing else in the Makefile, `.github/` or `pyproject.toml`:

- **Makefile:** a new target, `omop-file` (`fe0f551`). It runs `scripts/build_mesh_omop.py` as `omop_agent_ro` over the Unix socket, and clears `OHDSI_DB_URL` so an exported URL can't change the role.
- **`requirements-omop.txt`** (new): `psycopg[binary]==3.3.10` and `click==8.5.1`, for Max's Mac only, never CI or the site.
- **`tools/medcpt/requirements.txt`** (new): the development-only conversion tools in the versions table above, plus `numpy` 2.4.6, `click` 8.5.1 and `huggingface_hub` 2.7.0. The site, the tests and CI never install them.
- **[web/lib/config.ts](../web/lib/config.ts):** `MAX_QUOTED_SENTENCES = 4` (SPEC-023 D3), `MIN_RESULTS` from 10 to 1 (SPEC-024 A1), `RANK_TIMEOUT_S = 60` (SPEC-025 D4), `EVAL_RANK_TIMEOUT_S = 180` for the MedCPT eval build only (SPEC-025 A3), `SHOW_MEDCPT = false` (SPEC-025 D9), and `MEDCPT_MODEL_REPO` `"datagodzilla/MedCPT-Cross-Encoder-ONNX"` at revision `cfc791bc52e286d79a52d4656788fb792e29222b` (SPEC-025 D1). `ALLOWED_ORIGINS` is unchanged.
- **Environment:** no new `.env` keys and no secrets. One test-only build flag is new, `NEXT_PUBLIC_TEST_MEDCPT=1`, which only `web/scripts/build-medcpt-eval.mjs` sets (SPEC-025 A3).
- **Playwright:** a new config, `web/playwright.medcpt-live.config.ts` (`0fca269`), for the live MedCPT runs on Max's Mac.
- **`.gitignore`:** `/data/local/` (SPEC-026 D1), `/web/out-medcpt-eval/`, `/web/public/ort/` (SPEC-025 A1) and `/tools/medcpt/build/` (SPEC-025 D6).

In the sandbox, `rank:sheet` can't start because tsx's IPC pipe is blocked, and then can't reach PubMed because Node's fetch ignores the proxy ([ISSUE-023](../00_LOGS/ISSUE-023_score-scripts-cant-run-or-reach-pubmed-in-the-claude-code-sandbox_12122026.md), workaround). The workaround is `node --import` with a proxy preload and tsx.

The metric scoring in this round used the same sandbox workaround. The tsx CLI fails with EPERM, so the scripts ran with `node --import tsx` from `web/`, and the PubMed records were fetched with curl and scored offline with `--records-xml`.

From `c6bc439` to `3fa9874`, no package version changed, so the versions table above still holds. SPEC-027 and SPEC-028 change these files:

- **`tools/medcpt/requirements.txt`:** `onnxruntime==1.32.0`, already pinned, now also supplies `onnxruntime.transformers.float16`, the fp16 converter (SPEC-027 D1).
- **`web/package.json`:** the `build` script now ends with `node scripts/check-medcpt-output.mjs out`, the build-output check (SPEC-027 D4 M8, amendment A1). The check itself is the new `web/scripts/check-medcpt-output.mjs`.
- **[web/lib/config.ts](../web/lib/config.ts):** `MEDCPT_LOAD_TIMEOUT_S` is new and set to `null`, so it is `<pin>` until Max measures one cold load (T-051, amendment A2). `MEDCPT_DEVICE = "webgpu"` is new. `MEDCPT_DTYPE` is still `"q8"` and `MEDCPT_REVISION` still `cfc791bc52e286d79a52d4656788fb792e29222b` until T-051 pins the fp16 file.
- **The fp16 file:** Hugging Face commit `df98c9787f19058d557407b362beff54e608c0b0` holds `onnx/model_fp16.onnx`, with an LFS sha256 that matches the local report, as recorded by Max. It isn't pinned in `web/lib/config.ts` yet.
- **Playwright:** `web/playwright.medcpt-live.config.ts` is updated for the SPEC-027 D5 live-run record (`87fe001`).
- **`.gitignore`:** ignores `/.archify/` (`23c127b`).
- **Claude Code hooks:** `.claude/settings.json` gains the SPEC-028 hooks that block agent pushes and merges, tested by `scripts/test_agent_hooks.sh` (`308fab3`).

No `.env` key, secret, Makefile target or CI step was added in this range.

From `3fa9874` to `b2dd1cf`, no package was added:

- **`web/package.json`:** gains the `rank:merge` script, `tsx scripts/rank-merge.ts` (`50d7469`).
- **[web/lib/config.ts](../web/lib/config.ts) pins:** `MEDCPT_REVISION` `df98c9787f19058d557407b362beff54e608c0b0` (`b7fd7e3`), `MEDCPT_DTYPE` `"fp16"` (`b7fd7e3`) and `MEDCPT_LOAD_TIMEOUT_S` 300 (`7e69288`). The "not pinned yet" and `null` notes above are now settled.
- **Sandbox note:** Node `fetch` in the Claude Code sandbox needs a proxy preload (`node --import <preload> --import tsx scripts/...`), the ISSUE-023 workaround.

From `b2dd1cf` to `b907a46`, M4 adds one workflow and two scripts, and no package version was pinned. `web/package.json` changed only by these two scripts:

| Script | Runs | Used for |
| -- | -- | -- |
| `eval:search:weekly` | `tsx scripts/search-weekly.ts` | The weekly live search run (`5d4fbfb`, M4 Task 1) |
| `eval:search:upload` | `tsx scripts/search-upload.ts` | Uploads the search score to LangSmith (`5d4fbfb`, M4 Task 1) |

The rest of the range changes these files:

- **`.github/workflows/search-eval.yml`** (new, 44 lines, `d3f1336`): the weekly live search eval (SPEC-029 D1, D3, D5, D8). It runs on a schedule (`cron: "0 6 * * 1"`) or by hand, never on a push or pull request. It is the only workflow that reads a secret: the repository secret `LANGSMITH_API_KEY`, set in the upload step's environment and nowhere else. Without the secret, only the upload is skipped.
- **[ci.yml](../.github/workflows/ci.yml):** gains `fetch-depth: 0` (`d3f1336`).

From `e1effa9` to `d83ba10`, no tool or package was added, and `web/package.json`, `pyproject.toml`, the Makefile and `.env.example` didn't change. Two settings changed:

- **[ci.yml](../.github/workflows/ci.yml):** the deploy job joins the concurrency group `pages` with `cancel-in-progress: false`, so Pages deploys queue (`061e0fb`, [ISSUE-028](../00_LOGS/ISSUE-028_pages-deploy-fails-when-two-pushes-land-close-together_12132026.md)).
- **[web/lib/config.ts](../web/lib/config.ts):** `METRIC_LABEL_TIMEOUT_S` is new and set to `null`, so labelling is off until SPEC-031's development runs set it (`d83ba10`).

Real builds still run only in Max's terminal. Turbopack can't bind a port in the sandbox, the cause behind [ISSUE-001](../00_LOGS/ISSUE-001_default-build-stops-at-globals-css_12012026.md), so Max ran the public and eval builds for the T-048 check.

From `ce3505f` to `2384e77`, the only new package is `geist` 1.10.0, pinned exactly in `web/package.json` (`f8d88c3`, SPEC-036). The fonts ship inside the site, so the CSP and `ALLOWED_ORIGINS` are unchanged. No environment variable, Makefile target, CI step or `pyproject.toml` setting changed. In the sandbox, this sync's builds used `next build --webpack`, because Turbopack's CSS step binds a local port (ISSUE-001); CI uses the normal build. `fe981aa` and `dfa2e12` change no package, environment variable, Makefile target or CI step, because both change records only.

`d9656c2` and `3e26b16` change no package, environment variable, Makefile target or CI step either: `web/package.json`, the Makefile, `pyproject.toml` and `.env.example` are untouched.

The repository is licensed under Apache-2.0, with a `NOTICE` file (DECISION-LICENCE-20261201, commit `6fbe7f5`).

## Project Data Requirements

The app reads live public data and stores none of it. Tests and fixtures stay synthetic (SPEC-002 D7), and nothing comes from MIMIC or any patient record.

These are the data sources and their rules:

- **PubMed** through NCBI E-utilities (`https://eutils.ncbi.nlm.nih.gov`), called from the visitor's browser only.
- **NIH iCite** (`https://icite.od.nih.gov`) for citation counts, also called from the browser only.
- Both origins are allowlisted in [web/lib/config.ts](../web/lib/config.ts) and repeated in the content security policy (CSP).
- [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) (accepted 2026-12-01): every E-utilities request sends `tool=papergraph-lite`, never `email` or `api_key`. Every page shows NLM's attribution and NCBI's policies link. Plan Tasks 6 and 10 build these.
- Plan Task 6 (`58ac128`) built the request half: `web/lib/config.ts` sets `NCBI_TOOL="papergraph-lite"`, and the client sends no `email` or `api_key`. The attribution and policies link came with Task 10 (T-015, built in `e069d7d`, now in review).
- SPEC-005 (accepted by Max, ACCEPT-SPEC-005-20261201) sets the request limits in `web/lib/config.ts`: `REQUEST_TIMEOUT_S=15` and `RETRY_BACKOFF_MS=1000` (D1, D2).

**Nothing is loaded into a database:** the app fetches live data and stores none. M1's gold data (T-010) is committed, and it holds PMIDs and values only, never abstract text:

- `eval/questions.json`: 10 questions written by Max before any results were seen (`757b9bf`).
- `eval/metric_labels.json`: 30 abstracts and 115 labelled values (41 `hr`, 26 `n`, 19 `auc`, 12 `rr`, 11 `or`, 6 `follow_up`), with 6 abstracts that have none. Max labelled them directly from PubMed, without the app's output (`12354ca`, `dc8d676`).
- `eval/relevance.json`: 48 ratings by Max (15 rated 2, 17 rated 1, 16 rated 0), committed in `2909678`.
- `eval/metric_test_pmids.json`: 30 PMIDs, picked round-robin by Max's run of `npm run pick:test-pmids` at 04:58 EST on 2026-12-04 (FREEZE-METRIC-TESTSET-20261204; sha256 starts `b60fdba4`).
- `eval/metric_labels_test.json`: 30 abstracts and 126 labelled values (45 `n`, 38 `hr`, 28 `auc`, 9 `follow_up`, 5 `rr`, 1 `or`), with 3 abstracts that have none. Claude labelled them under a one-time exception (DECISION-METRICS-TESTLABELS-EXCEPTION-20261204, SPEC-010 D3a), and a second labeller cross-checked them (Dice 0.915). Its sha256 starts `6639242a`.
- `eval/metric_test3_pmids.json`: the third test set, 30 PMIDs picked round-robin (SPEC-010 D2a) by Max's run of `npm run pick:test-pmids` at 09:38 EST on 2026-12-04. It skips the 30 development labels and the 30 PMIDs of the second set, with 0 overlap with the second set (FREEZE-METRIC-TESTSET3-20261204; sha256 `724a275f…18d1`). Max labels it next.
- `eval/metric_labels_test3.json`: the third set's labels, frozen with 116 values (34 `auc`, 42 `hr`, 37 `n`, 2 `or`, 1 `follow_up`) under FREEZE-METRIC-LABELS-TEST3-20261208. The labels' sha256 starts `0368c1f6`, and the PMIDs' sha256 (`724a275f…`) is unchanged.
- `eval/metric_labels.json` (set 1) gains `rr` 1.32 for one PMID (DECISION-SET1-IRR-LABEL-20261207).
- `eval/schema.md` now says that IRR, aIRR and other rate ratios are labelled `rr`, and that `n` is the total size of each population studied, never an arm or subgroup size (DECISION-TEST3-LABEL-RULES-20261208).

Under SPEC-011 D6, `eval/metric_labels_test.json` is now a development set. **With `eval/metric_labels.json` (30), that makes 60 development abstracts**, which the third test set for the M1-metrics gate must skip.

SPEC-013 D7 makes the third set (`eval/metric_test3_pmids.json` and `eval/metric_labels_test3.json`) a development set too, like the first two. Its labels and PMIDs stay frozen, and a new metrics approach in M5 needs a fresh set (D5).

The scoring runs wrote these result files to `eval/results/`:

- `score-search-2026-12-04T09-29-28Z-rescore.json`: search PASS, 9 of 10 hit@5.
- `score-metrics-2026-12-04T09-29-41Z.json`: development set, precision 0.897 and recall 0.530.
- `score-metrics-2026-12-04T10-39-36Z.json` and `score-metrics-2026-12-04T11-22-46Z.json`: test set, both precision 0.943 (82 of 87) and recall 0.651 (82 of 126), FAIL. The 11:22Z run is the official one.
- `score-metrics-2026-12-07T11-09-25Z`, `T11-09-42Z` and `T11-24-21Z`: development-set re-scores during the set-2 fix rounds (T-017).
- `score-metrics-2026-12-08T13-09-24Z.json`: the one M1-metrics gate run on the third set, precision 0.897 (70 of 78) and recall 0.603 (70 of 116), FAIL (T-019).
- `score-metrics-2026-12-08T13-34-17Z` and `T13-34-24Z`: development sets re-scored after the T-017 review fixes, set 1 at 0.968 precision and 0.784 recall, set 2 at 1.000 and 0.786.
- `score-metrics-2026-12-08T13-57-00Z.json`: a diagnostic, not a gate run, precision 0.897 and recall 0.603, the same as the 13:09Z gate run (SPEC-013 D6).

Max's labelling review pages are in a git-ignored `evals/` folder. The T-010 templates (`eval/templates/`, `web/tests/evals/templates.test.ts`) are committed in `a264d38`.

From `5acc0f6` to `c6bc439`, M2 and M3 committed these data files. They hold IDs, ratings and counts only, never abstract or article text:

- `eval/questions_query_check.json` (`8f5b3cc`): 6 fresh questions, F01 to F06, drafted by Claude before the SPEC-024 query rule ran on them, with the topic words each first query must keep (SPEC-024 D6).
- `eval/relevance.json` (`c58586d`): Max's ratings of the 33 new top-5 papers from the SPEC-024 search run, added to the 48 existing rows (81 in all, additions only).
- `eval/answer_review.json` (`b1663a4`): Max's review of the SPEC-023 gate runs, 24 of 38 quotes unsupported (REVIEW-M2-ANSWERS-SPEC023-20261210).
- `eval/answer_review_spec024.json` (`cd075ab`): Max's review of the SPEC-024 runs, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211).
- `eval/medcpt_pairs.json` (`0fca269`): 20 synthetic copy-check pairs (SPEC-025 D7), and `eval/medcpt_reference_scores.json` (`106f1ab`): NCBI's PyTorch scores for those pairs.
- `eval/rank_relevance.json` (`ce9a3c4`): Max's blind ratings of all 127 papers in either order's top 10 (SPEC-025 D8; sha256 `f612b236…f310`).

M3 also reads one local data source, on Max's machine only. `make omop-file` reads `vocabulary.concept`, `vocabulary.concept_relationship` and `vocabulary.vocabulary` in the local `ohdsi_learning` database as `omop_agent_ro`. It prints aggregate counts only, and its output file goes to the gitignored `data/local/`, never committed or deployed (SPEC-026 D1).

These are the aggregate counts from Max's live build at 15:41 EST on 2026-12-12 (RESULT-T032-OMOP-COUNTS-20261212):

| Measure | Count |
| -- | --: |
| MeSH descriptor codes (D plus digits) | 31,110 |
| Codes with a valid "Maps to" | 8,072 |
| Distinct target concept IDs | 7,978 |

The build read MeSH "2026 Release" and vocabulary "v5.0 29-AUG-26", the same release the licence brief counted. The output holds integer concept IDs only, no names, and the `live_db` test passed.

The scoring and eval runs since `5acc0f6` wrote these result files to `eval/results/`:

- `answers-summary-2026-12-10T05-40-02Z` to `answers-summary-2026-12-12T01-26-00Z`: 13 answer summaries (counts under [M2 Cited Answer](#m2-cited-answer)).
- `score-search-2026-12-11T02-06-20Z.json` and `score-search-2026-12-12T01-14-59Z-rescore.json`: the M1 search check on the SPEC-024 search, 10 of 10 (AC8).
- `rank-run-2026-12-12T13-07-03Z`, `T13-58-05Z`, `T16-24-04Z` and `T16-50-16Z`: the live MedCPT ranking runs.
- `score-rank-2026-12-12T18-41-07Z.json`: the MedCPT score, FAIL on speed only (RESULT-T030-MEDCPT-20261212).

## M0 Foundation

**Goal and gate criteria.** Deliver the static site shell, the test setup and CI ([SPEC-001 §7](../docs/specs/SPEC-001-project.md)). The gate requires AC1 (the site builds and opens under its repository path) and AC2 (no keys in the build, and requests to other addresses are blocked), plus CI's commands passing on Max's Mac.

**Tasks.** 5 of 5 tasks and the gate are done: 6 of 6 items, 9 of 9 points, 100%.

Here are the M0 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-000 | Review and accept SPEC-001 and SPEC-002 | Max | 1 | done |
| T-001 | Check that the template's tests pass | Max | 1 | done |
| T-002 | Write the M0 and M1 build plan | Claude | 1 | done |
| T-003 | Site shell and reused UI (AC1, AC2) | Claude | 3 | done |
| T-004 | CI, deploy off, template app removed (D12, AC18) | Claude | 2 | done |
| M0.G | M0 gate | Max | 1 | done |

**Tools installed or used.** Node 22, the `web/package.json` dependencies, Playwright's Chromium, the project `.venv` with `requirements-dev.txt`, and superpowers subagent-driven development.

**Build steps by Claude Code.** One agent built each plan task, and each task passed agent review after one fix round. Max committed each step:

1. `7d98631`: the static site shell with network limits. A Next.js static export under `/papergraph-lite/`; `scripts/csp-first.mjs` moves the CSP tag before anything loads; `allowedFetch` reaches only NCBI and iCite. Adds 16 unit tests and 5 Playwright browser tests.
2. `ee8b651`: CI, with `python` and `web` jobs and a `deploy` job that runs only on `main` when `PAGES_ENABLED` is set. Actions pinned to hashes, with 31 workflow tests.
3. `7e52d5d`: removed the template's 21 Python files (APPROVAL-DELETE-20261201). Adds the README, `CLAUDE.md`, the workflow doc, SPEC-000 to SPEC-002, and issues ISSUE-001 to ISSUE-008.

These steps came after sign-off, and Max has now committed them:

- `75b751d`: `npm audit fix` applied per DECISION-AUDIT-20261201, lockfile only, so the lockfile now has `cross-spawn` 7.1.2. Who ran it is not recorded. `npm audit` couldn't be re-run in the sandbox because the registry is blocked.
- `f879131`: the summary hub and traceability generators, ported from `_TEMPLATE` ([SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md), accepted), with Makefile targets `summary` and `traceability`. `requirements-dev.txt` adds `PyYAML==6.0.3` and `markdown-it-py==4.3.0`.
- `6fbe7f5`: the Apache-2.0 licence and `NOTICE` (DECISION-LICENCE-20261201).
- `b004c08`: `.gitignore` keeps the private status archive out of the repository.
- `f65e524` and `67ca803`: records only (the M0 sign-off and progress sync; the licence decision, lessons pairs and issue-log updates).

**Steps run in Max's terminal.** The default build and the browser tests. `web/test-results/.last-run.json` read `"passed"` at 19:34. Max's own output wasn't pasted, so everything else is not recorded.

**Data loaded.** None.

**Gate status and evidence.** Signed off by Max on 2026-12-01 at 19:53 EST: "M0.G signed off." The evidence at sign-off, from decisions.md:

- All three plan tasks passed their agent reviews, each after one fix round.
- Unit tests 47/47, typecheck and lint, run by Claude in the sandbox.
- Webpack build, CSP move and `check:css`, run by the Task 1 agent.
- Issue-log test 5/5 in the project's `.venv`.
- `web/test-results/.last-run.json` read `"status": "passed"` at 19:34.

Re-checked in this sync (2026-12-01 20:14, Claude Code, sandbox): `npm --prefix web test` 47/47, typecheck and lint clean, and `.venv/bin/python -m pytest -q` 88 passed.

After sign-off, GitHub Actions passed at `d1958c6` (run 46788038671), including the default (Turbopack) build, which resolved ISSUE-001. Later runs are not checked.

**Open items.** These are now settled:

- The SPEC-002 D10 package pins: Max approved them (APPROVAL-D10-PINS-20261201, in decisions.md, committed in `6208fdb`).
- `web/next-env.d.ts` is in `.gitignore` (DECISION-NEXTENV-20261201, committed in `8a615f1`).
- CI has run on GitHub and passed at `d1958c6`. Whether that run settles pytest on Python 3.11 is not recorded.
- The 4 DRIFT tasks are fixed; the tracker reports 0 DRIFT.
- ISSUE-001 is resolved. The [issue index](../00_LOGS/README.md) now has 16 entries: 5 resolved (ISSUE-001, ISSUE-010, ISSUE-012, ISSUE-013, ISSUE-015) and 11 at workaround status.
- LangGraph putting `LANGSMITH` text into the built site (AC2) is answered by SPEC-006: ship LangGraph without LangSmith's client and scan the site for real keys. Max accepted it per its header, and it's applied in Task 9 (see M1).
- `check:css` could pass on its own script text, because Tailwind generated `.h-64` from the check's own text. Fixed in `a3d245c` (DECISION-CHECKCSS-FIX-20261203): `web/app/globals.css` gained `@source not` for `../scripts`, `../tests` and `../e2e`, `web/scripts/check-css.mjs` requires only `.flex{` and `.w-full{`, and the regression test `web/tests/check-css.test.ts` is committed. ISSUE-012 is resolved.

These are still open:

- The test-first gaps in Tasks 1 and 2.

## M1 Live Search

**Goal and gate criteria.** Deliver search, cards, highlights, metrics, the table and diagnostics: the first working app. The gate requires the M1 thresholds in SPEC-001 §6 and AC3 to AC10, after which Max decides on the first public release.

SPEC-011 (ACCEPT-SPEC-011-20261204) splits that gate in two. The M1 release gate is the search threshold plus AC3 to AC6 and AC8 to AC10 with metrics off. Metrics get their own M1-metrics gate (T-019), with the thresholds unchanged, on a third test set that Max labels and freezes by sha256 before one run. SPEC-013 (ACCEPT-SPEC-013-20261208) later closed the M1-metrics gate as not passed, with the thresholds unchanged, and moved T-019 to M5 (see [M5 Metrics (New Approach)](#m5-metrics-new-approach)).

**Tasks.** 11 of 11 items done, 22 of 22 points, 100%. T-010 to T-018, T-024 and M1.G are done. T-019 was blocked and parked by Max (DECISION-PARK-T019-20261208), and SPEC-013 D3 then moved it, with its 2 points, to M5. Its row is removed from the table below. Tasks not yet done earn no points. M1.G now depends on T-010, T-016 and T-018 (DECISION-M1G-DEPS-20261204).

Here are the M1 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-010 | 10 questions and labels for 30 abstracts | Max | 2 | done |
| T-011 | Input and scope guards (R16, AC9) | Claude | 2 | done |
| T-012 | PubMed client, query rules and parser (AC3 to AC5) | Claude | 3 | done |
| T-013 | Highlights, metrics, criteria and study type (AC6, AC7) | Claude | 3 | done |
| T-014 | Results screen, table and citation counts (AC8) | Claude | 3 | done |
| T-015 | Diagnostics panel and privacy notice (AC10) | Claude | 1 | done |
| T-016 | Scoring scripts for the M1 thresholds | Claude | 1 | done |
| T-017 | SPEC-010 metric rules and test-set labels | Max | 2 | done |
| T-018 | SPEC-011 `SHOW_METRICS` switch, search published with metrics off | Claude | 2 | done |
| M1.G | M1 gate (search, with metrics off) | Max | 1 | done |
| T-024 | SPEC-012 study types for observational studies, guidelines and commentary; readable missing English titles | Claude | 2 | done |

The [build plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) works through M1 in this order:

1. Task 4: input and scope guards (T-011).
2. Task 5: query rules.
3. Task 6: PubMed client and parser.
4. Task 7: highlights.
5. Task 8: metrics and study type.
6. Task 9: the graph and results screen.
7. Task 10: diagnostics and the privacy notice.
8. Task 11: scoring scripts (T-010, T-016).

**Tools installed or used.** M0's tools, plus `tsx` 4.23.15 for the scoring scripts and the test-PMID picker (`pick:test-pmids`).

**Build steps by Claude Code.** Plan Tasks 4 to 11 are built, one agent per task, and Max committed each step:

- `d1958c6` (Task 4): input and scope guards (T-011; R16, AC9), with 74 guard tests. Passed agent review after one fix round.
- `15b1c81`: SPEC-005, the request time limit and retry backoff, accepted by Max (ACCEPT-SPEC-005-20261201). A record, not code.
- `22a11bc` (Task 5): fixed PubMed query rules (T-012 part 1, AC3). Passed first review.
- `58ac128` (Task 6): live PubMed client and parser (T-012 part 2, AC4, AC5). It follows SPEC-004 (`tool=papergraph-lite`, no `email` or `api_key`), and `web/lib/config.ts` adds `NCBI_TOOL="papergraph-lite"`, `REQUEST_TIMEOUT_S=15` and `RETRY_BACKOFF_MS=1000` (SPEC-005 D1, D2). Passed first review.
- `8ddf90e` (Task 7): evidence sentences and safe highlights (T-013 part 1, AC6). Passed first review.
- `62d337c` (Task 8): metrics and study type from abstracts (T-013 part 2, AC7). Passed agent review after one fix round.
- Task 9 (the graph, iCite with SPEC-005's limit, and the results screen; T-014) passed its agent reviews after 2 fix rounds. Its files landed in `e069d7d` and `d690d7d`.
- `e069d7d` (Task 10): local diagnostics and the privacy notice (T-015). It also carried `web/lib/graph.ts` and `results-screen.tsx` from Task 9. Passed agent review after 2 fix rounds.
- `f6794f4` (Task 11): the M1 scoring scripts (T-016). Passed agent review.
- `ba2b0be`: the final M1 review cycle's one fix wave (an e2e race, scoring errors, a unit guard and a duplicate `n`), followed by a clean re-review.
- `d690d7d`: adds the 7 files missing from the SPEC-005 and Task 9 commits (T-012, T-014).
- `2494ef0` (SPEC-007): caps the first PubMed query at 6 terms (T-012).
- `9229655` (SPEC-008): more personal words in the scope guard, with fewer false refusals (T-011).
- `a3d245c` (2026-12-03): `check:css` no longer passes on its own text (see M0 open items). Claude Code, after Max said "just fix it".
- `7fc5db7` (2026-12-03): Max committed the reviewed home page (`web/app/page.tsx`), `web/e2e/network.spec.ts`, SPEC-006 and ISSUE-011, which had been left uncommitted. CI run 47119974217 on `a3d245c` had failed in both jobs because of them.
- `cf2e90e` (2026-12-03): `make check-committed` also runs pytest and lists every uncommitted file (`scripts/check_committed.sh`, `tests/test_check_committed.py`). Another Claude Code session, with Max's approval.
- `6208fdb` (2026-12-03): progress sync of 2026-12-02 (status, docs, ETL log, matrix, hub, tracker refresh). A record, committed by Max.
- `96dca34` (2026-12-03, SPEC-009): the summary hub shows points per milestone, including tasks in review.
- `15f478c` (2026-12-03): browser tests scope `getByRole("alert")` to `<main>`, so they find the app's alert rather than another one on the page (ISSUE-013, resolved).
- `2909678` (2026-12-04): Max's relevance ratings (T-010) and the first scoring results: search passes (9 of 10), metrics fail (precision 0.897, recall 0.530).
- `e206755` (2026-12-04): the M1 metric gate result on the frozen test set, a fail (precision 0.943, recall 0.651; SPEC-010).
- `a264d38` (2026-12-04): SPEC-010 round-2 metric rules in `web/lib/evidence/metrics.ts`, the extractor of record, plus the test-PMID picker (T-017). It also records SPEC-011 as accepted.
- `ccf2db1` (2026-12-04): progress sync of 2026-12-03 (status, milestone images, ETL log, README, documentation). A record, committed by Max.
- `8a615f1` (2026-12-04): `.gitignore` gains `/web/next-env.d.ts` (DECISION-NEXTENV-20261201).
- `e7047ac` (2026-12-04): the SPEC-011 `SHOW_METRICS` switch (T-018). When it's off, the extract node skips `extractMetrics` (`metrics: []`), the cards drop the metrics section, and the table drops the Sample size and Metrics columns. A second test build runs the metric browser tests.
- `c3fc2b7` (2026-12-04): adds `npm run build:metrics-on` to the CI command allowlist test in `web/tests/workflows.test.ts` (ISSUE-015, resolved).
- `09ff000` (2026-12-04): records Max's sign-offs of T-010, T-014, T-015, T-016 and T-018, closes ISSUE-015 (resolved at `c3fc2b7`), moves ISSUE-014 to workaround, and adds the build-loop page in `00_PROJECT_STATUS/workflow/` (SPEC-001 §12). `.gitignore` now ignores Archify receipts, which hold absolute local paths. A record, committed by Max.
- `8218429` (2026-12-04): progress sync of 2026-12-04 (status, README, documentation, ETL log, summary hub, matrix). A record, committed by Max.
- `83d210d` (2026-12-04): built test-first by Claude Code's build session. The test-PMID picker (`web/lib/pick-test-pmids.ts`, `web/scripts/pick-test-pmids.ts`, tests in `web/tests/evals/pick-test-pmids.test.ts`) gains a repeatable `--exclude-pmids` option, and the commit freezes the third metric test set (SPEC-011 D6, D7). Decisions: DECISION-M1-PICKFIRST-20261204 (pick and freeze before any `metrics.ts` change) and FREEZE-METRIC-TESTSET3-20261204.
- `d82f3ee` (2026-12-04): records the M1 gate and T-013 sign-offs, the third-set freeze and ISSUE-016. A record, committed by Max.
- `940939a` (2026-12-06 13:05 EST): progress sync of 2026-12-05 (M1 signed off, 50%, status, README, documentation, ETL log, hub, matrix). A record, committed and pushed by Max with a script Claude Code wrote.
- `6429b73` (2026-12-06 15:04 EST): sample size around disease names in the metrics rules (ISSUE-014, T-019). Claude Code applied three fixes to `web/lib/evidence/metrics.ts` at Max's request, after walking Max through them, because Max's editor saves weren't reaching the file:
  - Singular disease words ending in -s, such as "diabetes", no longer count as plurals in the gap.
  - A short "with <condition>" phrase may come before the enrolment cue.
  - A number right after type, stage, grade, class or phase is a label, not a size, while "312 type 2 diabetes patients" still reads 312.

  It adds 8 regression rows to `web/tests/evidence/metrics.test.ts` (5 failed before the fix, 3 are guard rows), updates ISSUE-014 (still at workaround) and adds DECISION-M1METRICS-ROUND-20261206 to decisions.md. Unit tests 672 of 672. Who committed and pushed it is not recorded.
- `225a1f4` (2026-12-06 21:12 EST): progress sync of 2026-12-06 (site live on `6429b73`, status, README, documentation, ETL log, hub, matrix). A record, committed by Max.
- `7d18a51` (2026-12-06 23:51 EST): records the first public release decision (DECISION-RELEASE-1-20261206) and the tracker evidence for T-017 and T-019. A record, committed by Max.
- `d22dfbb` (2026-12-08 08:23 EST, SPEC-012, T-024): observational studies, guidelines and commentary get study-type labels, and missing English titles read clearly, with tests. Claude Code, committed by Max.
- `2e1adef` (2026-12-08 08:36 EST): freezes the third-set labels (FREEZE-METRIC-LABELS-TEST3-20261208), records the gate fail and the park, and adds the IRR-as-`rr` and sample-size label rules (DECISION-TEST3-LABEL-RULES-20261208, DECISION-SET1-IRR-LABEL-20261207). A record, committed by Max.
- `8e46e89` (2026-12-08 08:36 EST, T-017): six metric rule fixes plus nit 1 after two independent reviews (ISSUE-014 rows 17 to 23). Unit tests 752. Claude Code, committed by Max.
- `0c89710` (2026-12-08 08:36 EST): the M2 build plan (see M2). Claude Code wrote the plan, committed by Max.
- `29978ae` (2026-12-08 08:48 EST): the 08:40 progress sync of 2026-12-08 (status, README, documentation, ETL log with marker `0c89710`, summary hub, matrix, tracker refresh). A record, committed by Max.
- `cac568a` (2026-12-08 09:00 EST, M2 Task 1, T-021, AC11): answer checks (citation, grounding, number and output checks), answer types and the output guard (see M2). Claude Code (M2 session), committed by Max.
- `3e8bfb5` (2026-12-08 09:07 EST, SPEC-013): closes the M1-metrics gate as not passed and moves T-019 to M5 (see M5 Metrics (New Approach)). It adds the spec `docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md`, two decision rows (ACCEPT-SPEC-013-20261208 and the D6 diagnostic row) and the score file `eval/results/score-metrics-2026-12-08T13-57-00Z.json`. CI run 48077726101 passed. Claude Code, committed by Max.
- `2a677e6` (2026-12-08 09:11 EST, M2 Task 2, T-020): evidence selection, the prompt builder and the model interface, with tests; adds `@mlc-ai/web-llm` 0.2.89 and sets T-021 to review (see M2). Claude Code (M2 session), committed by Max.
- `7d40199` (2026-12-08 09:13 EST, T-021): the number check reads a percent range such as "50%–60%" as two positive numbers, not as a negative 60, with tests. Claude Code (M2 session), committed by Max.
- `22f1b7c` (2026-12-08 09:19 EST, T-021): a minus glued to a percent stays a sign ("5%−0.3") in the number check. Claude Code (M2 session), committed by Max.
- `2338c8f` (2026-12-08 19:40 EST, M2 Task 4, T-022): the answer half of the graph, `runAnswer` (see M2). Claude Code (M2 session), committed by Max.
- `48b7554` (2026-12-08 19:41 EST, M2 Task 3 Steps 1 and 2, T-020): the model trial through `runAnswer`, with a synthetic fixture. Claude Code (M2 session), committed by Max.
- `3608830` (2026-12-08 20:33 EST): progress sync of 2026-12-08 09:14 (status, README, documentation, ETL log with marker `7d40199`, hub, matrix). A record, committed by Max.
- `a17043b` (2026-12-08 21:02 EST): opens ISSUE-017 (the model trial's bare Error and load hang) and refreshes the stale tracker notes on T-017, T-021 and T-024. A record, committed and pushed by Max.
- `1194ca1` (2026-12-09 08:32 EST, T-020): the model trial survives a lost page, and the 4-model trial results are committed (ISSUE-017 workaround). Claude Code (M2 session), committed by Max.
- `5b044b2` (2026-12-09 08:33 EST, T-020): pins Llama-3.2-3B-Instruct-q4f16_1-MLC as the answer model, and the CSP `script-src` allows WebAssembly (SPEC-014, SPEC-015). Claude Code (M2 session), committed by Max.
- `64b39ef` (2026-12-09 08:37 EST): the tracker sets T-020 to done, with Llama-3.2-3B chosen (SPEC-014). A record, committed by Max.
- `bc2ecfd` (2026-12-09 08:49 EST, M2 Task 5, T-022): the answer panel with a cited answer, one shared model and fixed messages (SPEC-014 AC3, SPEC-015 AC2, SPEC-016). Claude Code (M2 session), committed by Max.
- `6d94fcc` (2026-12-09 09:08 EST, T-022): the answer button wraps at 375 px, the Download locator is scoped, the privacy notice lists every model host, and a guard keeps the fake model out (ISSUE-018, resolved). Claude Code (M2 session), committed by Max.
- `0290582` (2026-12-09 19:29 EST, M2 Task 6, T-023): the live answer eval, with per-question results, a committed summary and the LangSmith payload. Claude Code (M2 session), committed by Max.
- `440618a` (2026-12-09 19:30 EST, T-022, T-023): the ISSUE-019 fix, with JSON-schema decoding (`response_format`), grounded wording and previous claims on retry, and retry reasons in diagnostics (DECISION-ISSUE019-FIX-20261209). Claude Code (M2 session), committed by Max.
- `0455109` (2026-12-09 22:32 EST, T-023): the live eval records the words grounding held back on (SPEC-017 D3; SPEC-017 is proposed), with 3 more answer summaries and the decisions DECISION-LANGSMITH-UPLOADS-20261209 and DECISION-PROVE-IT-FIRST-20261209. Claude Code (M2 session), committed by Max.
- `32ad1dd` (2026-12-09 22:51 EST, T-023): proposes SPEC-018 from the ISSUE-019 evidence diagnosis, and `tests/evals/answers-guards.test.ts` now works without `.git`, so `scripts/check_committed.sh` passes again. It also commits the 03:39Z answer summary. Claude Code (M2 session), committed by Max.
- `9b6ec1e` (2026-12-09 22:52 EST): progress sync of 2026-12-09 22:30 (status, README, documentation, ETL log with marker `0455109`, hub, matrix, tracker refresh). A record, committed by Max.
- `ac71f24` (2026-12-09 22:58 EST, SPEC-018, T-022): evidence selection first covers the question's content words (ISSUE-019). Claude Code (M2 session), committed by Max.
- `add75fa` (2026-12-09 23:05 EST, SPEC-019, T-022): the `SHOW_ANSWER` switch, set to false, keeps the answer off the public site until M2; the test builds turn it on, and a browser guard in `e2e/metrics-off.spec.ts` checks it (ISSUE-020). Claude Code (M2 session), committed by Max.
- `09f3691` (2026-12-09 23:40 EST, SPEC-020, T-021): a grounding retry names the sentence IDs that hold each missing word (ISSUE-019). It also commits the 03:45Z and 03:58Z answer summaries. Claude Code (M2 session), committed by Max.
- `c17830e` (2026-12-09 23:52 EST, SPEC-019 D3, ISSUE-020): the privacy notice leaves out the model paragraph when the answer is off. It changes `web/components/privacy-notice.tsx`, `web/tests/privacy-notice.test.ts`, `web/tests/answer-panel.test.ts` and the ISSUE-020 file. Claude Code (M2 session), committed by Max.
- `3999d92` (2026-12-09 23:55 EST): progress sync of 2026-12-09 23:42 (tracker, status `PROJECT_STATUS_12092026_2342.md`, README, documentation, ETL log with marker `09f3691`, matrix, hub). A record by Claude Code (sync session), committed by Max.
- `7c8d910` (2026-12-10 00:07 EST): closes ISSUE-020, with the live site verified search-only at `c17830e`. Claude Code (M2 session), committed by Max.
- `062bb01` (2026-12-10 00:18 EST): adds the `papergraph-lite-coach` skill for studying the project (Pass 2), in `.claude/skills/papergraph-lite-coach/` (`SKILL.md` and 5 reference files). Who wrote it is not recorded; committed by Max.
- `e1fac90` (2026-12-10 00:18 EST): a plain-language study note on SPEC-018, `00_DOCUMENTS/SPEC018_EVIDENCE_SELECTION_EXPLAINED_12102026.md`. Who wrote it is not recorded; committed by Max.
- `5526454` (2026-12-10 00:18 EST, SPEC-018): the answer-trial comment in `web/e2e/model-trial/answer-trial.ts` names what `selectEvidence` reads. Who wrote it is not recorded; committed by Max.
- `034c5ab` (2026-12-10 00:29 EST): commits 7 model-trial result files from 2026-12-09 and the partial 03:37Z answers summary in `eval/results/`. Who wrote it is not recorded; committed by Max.
- `5acc0f6` (2026-12-10 00:34 EST, SPEC-021, ISSUE-019): drops ungrounded claims instead of holding back the whole answer. It commits `docs/specs/SPEC-021-drop-ungrounded-claims.md`, the ACCEPT-SPEC-021-20261210 row in decisions.md, ISSUE-019 rows 21 and 22, both gate-run summaries, and code in `web/lib/graph.ts` (verify node), `web/lib/answer/checks.ts`, `web/components/answer/answer-panel.tsx`, `web/e2e/answers-live.spec.ts`, `web/e2e/answers-live/record.ts` and `web/scripts/eval-answers.ts`, plus tests. Claude Code (M2 session), committed by Max. This is the current HEAD, and it isn't pushed.

**Steps run in Max's terminal.** Max wrote the 10 questions in a guided interview, labelled 30 abstracts directly from PubMed, and ran the commits and pushes. The scoring run (plan Task 11 Step 5) is now done; see below.

Since the last sync, Max also ran the pushes of `7fc5db7` and `6208fdb`, and `make check-committed` on `7fc5db7`: "90 passed, 2 skipped" and "check-committed: OK (7fc5db7)".

On 2026-12-04, Max ran these steps:

1. `npm run score:search`, then the rescore with the relevance ratings.
2. `npm run score:metrics` on the development set.
3. `npm run pick:test-pmids` at 04:58 EST, which froze the 30 test PMIDs.
4. `shasum -a 256 ../eval/metric_labels_test.json`, which gave the label hash (`6639242a…`).
5. `npm run score:metrics -- --labels ../eval/metric_labels_test.json` at 10:39Z, then the official run at 11:22Z.
6. Every git commit and push, each ending with `make check-committed`, except the first push of `e7047ac` alone at 09:01 EST.
7. `npm run pick:test-pmids -- --exclude-pmids ../eval/metric_test_pmids.json --out ../eval/metric_test3_pmids.json` at 09:38 EST, which froze the third set's 30 PMIDs. It ran in Max's terminal because the sandbox can't reach PubMed (ISSUE-016).
8. The commits and pushes of `09ff000`, `8218429`, `83d210d` and `d82f3ee`. `09ff000` and `8218429` came from the build session's commit script, which ran `make check-committed` on `8218429` before pushing and stopped at the first failure. Whether `make check-committed` ran before the push of `83d210d` and `d82f3ee` is not recorded.
9. The commit and push of `940939a` on 2026-12-06, with a script Claude Code wrote, which ran `make check-committed` between the commit and the push.

On 2026-12-06, in GitHub's web settings as the repository owner, Max ran these steps:

1. Decided "Release now", the first public release, in a fix-it round with Claude Code.
2. Set the Pages source to GitHub Actions and the repository variable `PAGES_ENABLED=true`.
3. Re-ran CI run 47683058411 (attempt 2): `deploy` passed, and `940939a` deployed to the github-pages environment at 2026-12-07 01:56 UTC.
4. Re-ran CI run 47695306965 (attempt 2): `deploy` passed at 02:00:51 UTC, and `6429b73` deployed at 2026-12-07 02:00 UTC.

On 2026-12-08, Max ran these steps:

1. The one M1-metrics gate run on the third set at 13:09Z (08:09 EST), which failed (GATE-M1-METRICS-FAIL-20261208). It used the rules as they were before `8e46e89`, the uncommitted set-2 rounds with 733 tests.
2. In the same round, parked T-019 and chose "go to M2" (DECISION-PARK-T019-20261208), approved T-024 as done (DECISION-T024-DONE-20261208), and approved the M2 plan, subagent-driven (APPROVAL-M2-PLAN-20261208, DECISION-MAX-ANSWER-TOKENS-20261208).
3. The tracker commands that set T-024 and T-017 to done in `tasks.yaml`. They were committed in `29978ae`.

Who ran the development-set re-scores of 2026-12-07 (11:09Z to 11:24Z) and 2026-12-08 (13:34Z) is not recorded.

After the 08:40 sync, Max ran these steps on 2026-12-08:

1. Accepted SPEC-013 ("accept SPEC-013 as written", ACCEPT-SPEC-013-20261208) and confirmed it ("Yes, accepted; do it").
2. Ran the SPEC-013 commit script: commit, `make check-committed`, push.
3. Committed and pushed M2 Tasks 1 and 2 and the percent-range fix (`cac568a`, `2a677e6`, `7d40199`).
4. Chose to fold T-020 (in progress, evidence `2a677e6`, actual start 2026-12-08) and T-021 (evidence `7d40199`) into this sync.
5. Chose to add the evidence entry `decision:GATE-M5-METRICS-PASS` to T-019, and to park the M5 approach spec until after M4.

After the 09:14 sync, Max ran these steps on 2026-12-08 and 2026-12-09:

1. Committed all 13 commits from `22f1b7c` to `0455109`, and pushed only through `a17043b`. (Superseded: Max pushed `1194ca1` to `9b6ec1e` on 2026-12-09; see the steps after the 22:30 sync below.)
2. Ran the model trial (the Playwright model-trial config) in a browser with WebGPU on Max's Mac, because it can't run in the sandbox.
3. Chose Llama-3.2-3B-Instruct-q4f16_1-MLC from the 4-model trial (ACCEPT-SPEC-014-20261209, from `eval/results/model-trial-2026-12-09T13-01-05Z.json`), and accepted SPEC-015 (CSP `script-src` allows `'wasm-unsafe-eval'` for the answer model) and SPEC-016 (the "Not enough evidence in these abstracts to answer." message).
4. Ran the live answer eval five times on Max's Mac (see M2). `npm run eval:answers` exists, but the exact commands aren't recorded.
5. Recorded DECISION-ISSUE019-FIX-20261209 (the M2 gate's 7 of 10 must hold on two live runs), DECISION-LANGSMITH-UPLOADS-20261209 (LangSmith uploads approved) and DECISION-PROVE-IT-FIRST-20261209 (SPEC-017 D1, D2 and D4 held until the missing-word evidence is in; D3 built on its own).

After the 2026-12-09 22:30 sync, Max ran these steps on 2026-12-09 and 2026-12-10:

1. Committed `32ad1dd` to `09f3691`, and pushed `1194ca1` to `9b6ec1e` (10 commits) at about 22:53 EST. CI run 48467822263 passed `python`, `web` and `deploy`, and the deploy published the opt-in answer at 03:56:02 UTC (ISSUE-020).
2. Rolled the site back by re-running CI run 48209810031 (`a17043b`, search-only). `PAGES_ENABLED` had been turned off too early, so the first attempt's deploy would have skipped; Max turned it back on, the re-run deployed at 04:01:39 UTC, and then Max set `PAGES_ENABLED` to false. Afterwards none of the 9 JS chunks on the live site names the answer model. A third attempt of 48209810031 skipped its deploy, which is harmless.
3. Pushed `ac71f24` to `09f3691` (3 commits). CI run 48473857266 on `09f3691`: `python` passed, `web` failed at "Browser tests" and `deploy` was skipped. 1 of 52 browser tests failed, `e2e/metrics-off.spec.ts:141` (SPEC-019 AC3): the privacy notice still shows "Built with Llama".
4. Ran the live answer eval four more times on Max's Mac with the answers-eval build, at 03:37, 03:39, 03:45 and 03:58 UTC on 2026-12-10 (see M2). The LangSmith upload was skipped because the key wasn't exported.
5. Recorded DECISION-DIAGNOSE-FIRST-20261209 (SPEC-017 D1 held; diagnose first, relayed from the M0/M1 session at about 22:50 EST), and accepted SPEC-018 (ACCEPT-SPEC-018-20261209, about 22:51 EST), SPEC-019 (ACCEPT-SPEC-019-20261209, about 23:00 EST) and SPEC-020 (ACCEPT-SPEC-020-20261209). SPEC-017 stays proposed.
6. Set T-023 to in progress (evidence `0290582`, `440618a`, `0455109`; actual start 2026-12-09), with T-022's `next_action` refreshed. Both edits are uncommitted in `tasks.yaml` until this sync is committed. (Resolved: committed in `3999d92`.)

After the 2026-12-09 23:42 sync, Max ran these steps on 2026-12-09 and 2026-12-10:

1. Committed `c17830e`, the M2 session's privacy-notice fix, and pushed it.
2. CI run 48475236216 on `c17830e` passed `python` and `web`, including the browser tests with the SPEC-019 AC3 guard. `deploy` was skipped because `PAGES_ENABLED` was false.
3. Set `PAGES_ENABLED` back to true and re-ran CI run 48475236216. It deployed `c17830e` at 04:59:18 UTC and again at 05:07:33 UTC (run attempt 3, success).
4. Ran the commit script for the 23:42 sync, which made `3999d92`. The first push didn't land, and `origin/main` stayed at `c17830e`; the second push landed `3999d92` and `7c8d910`.
5. CI run 48477217531 on `7c8d910` passed `python`, `web` and `deploy`, and deployed at 05:10:42 UTC.
6. Ran two live M2 gate runs, at 05:09 and 05:18 UTC, on `out-answers-eval/` rebuilt from main after `c17830e`, with SPEC-018 and SPEC-020 in place (see M2). Their summaries are committed in `5acc0f6`, not pushed.
7. Committed and pushed `062bb01`, `e1fac90`, `5526454` and `034c5ab`. CI run 48479832543 on `5526454` passed every job and deployed at 05:31:23 UTC. CI run 48479939431 on `034c5ab` passed `python`, `web` and `deploy`, and deployed at 05:32:03 UTC, the latest deploy.
8. Accepted SPEC-021 at about 00:27 EST ("Accept, build it.", ACCEPT-SPEC-021-20261210). The decision row in `decisions.md` is committed in `5acc0f6`, not pushed.
9. Committed `5acc0f6` (SPEC-021) at 00:34 EST and chose to move this sync to it ("Move the sync to 5acc0f6"). It isn't pushed, so `origin/main` is at `034c5ab`, and CI hasn't run on it.

**Data loaded.** None into a database. The gold set counts are under [Project Data Requirements](#project-data-requirements).

**Gate status and evidence.** The search threshold **passed**, 9 of 10 (target at least 8 of 10). The metric gate **failed** on the frozen SPEC-010 test set, and SPEC-011 moved metrics to the M1-metrics gate (T-019). **Max signed off M1.G on 2026-12-04 at 09:41 EST** ("Sign off after the push"), on the gate in SPEC-011 D1: the search threshold plus AC3 to AC6 and AC8 to AC10, with metrics off. Max accepted T-013 "Done as built" in the same round.

The tracker (refresh 2026-12-04 09:08 EST) reports GREEN, 25.9% (14 of 54 points), 8 of 29 tasks done, 7 in progress or review, 0 blocked, 1 of 6 gates (M0) and 0 DRIFT. It lists 4 tasks as READY (T-010, T-014, T-015, T-016). After it, the tracker agent recorded T-018, T-014, T-010, T-015 and T-016 done on Max's word, which brings the tracker to 42.6% (23 of 54 points), 13 of 29 tasks done and 2 in progress or review, with no task READY. The forecast is unreliable, because baseline v1 is only proposed and has no finish date.

Re-checked in this sync (2026-12-01 21:06, Claude Code, sandbox): `npm --prefix web test` 292 of 294 passed, typecheck and lint clean, and `.venv` pytest 88 passed. The 2 failures come from the uncommitted `web/tests/check-css.test.ts`, a deliberate red step for the M0 `check:css` item.

The evidence from the 2026-12-02 sync:

- A count-only check (DECISION-COUNT-CHECK-20261202) found that 4 of 10 questions returned 0 papers under the old query rule. Under SPEC-007's cap of 6 terms, all 10 return results (min 3, max 1,262).
- CI was red at `757b9bf`, `12354ca` and `dc8d676` because of missing files: runs 46792967447 and 46966690559 failed the unit tests, and run 47016978802 failed the type check.
- (2026-12-02, superseded by the 2026-12-03 sync below) `make check-committed` passes on `8b74647`. CI run 47019000086 for `8b74647` failed at the browser tests; its other steps passed. The likely cause is the uncommitted home page, which the committed `e2e/results.spec.ts` expects.
- Local checks at 21:22: unit tests 446 of 448 passed, typecheck and lint clean, and pytest 92 passed. The 2 failures are the uncommitted `web/tests/check-css.test.ts`.

The evidence from the 2026-12-03 sync:

- (Superseded by the 2026-12-04 sync below) CI runs 47212136732 (`7fc5db7`) and 47214345590 (`6208fdb`): the `python` job passed. The `web` job passed install, lint, typecheck, unit tests, build and `check:css`, then failed at "Browser tests", and `deploy` was skipped.
- All 98 tracked `web/` and `.github/` files match the reviewed tree, so missing files are ruled out.
- (Superseded: the test was found and fixed in `15f478c`, ISSUE-013) The failing test isn't known yet, because reading the log needs a GitHub sign-in and Playwright can't run in the sandbox.
- Fast checks on the working tree at 17:12: vitest 448 of 448 (17 files), tsc and lint clean, and pytest 93 passed.

The evidence from the 2026-12-04 sync:

- Search threshold passed: 9 of 10 questions hit at 5 (target at least 8 of 10), after Max's 48 relevance ratings.
- Metrics on the development set: precision 0.897 and recall 0.530.
- The metric gate failed on the frozen SPEC-010 test set: precision 0.943 (82 of 87, target 0.95) and recall 0.651 (82 of 126, target 0.70). The 10:39Z run and the official 11:22Z run agree. The result is recorded as GATE-M1-METRICS-FAIL-20261204, with the PMID and label hashes.
- SPEC-011 was accepted (ACCEPT-SPEC-011-20261204), which split the gate as described under the goal above.
- CI run 47307774524 on `2909678` was green.
- CI run 47349618202 on `e7047ac`, pushed alone, failed at "Unit tests", and `deploy` was skipped (ISSUE-015).
- CI run 47350059692 on `c3fc2b7` is green. The `python` and `web` jobs pass, including both builds and the browser tests on the metrics-off and metrics-on projects. `deploy` was skipped because `PAGES_ENABLED` is off.
- Fast checks on the working tree at 09:09: vitest 653 of 653 (22 files), tsc and eslint clean, and pytest 101 passed.
- The issue log has 15 entries: 5 resolved and 10 at workaround. ISSUE-013 is resolved (`15f478c`), ISSUE-014 is open at workaround, and ISSUE-015 was opened and resolved (`c3fc2b7`). The ISSUE-014 and ISSUE-015 status edits are uncommitted working-tree changes by the build session.

The evidence from the 2026-12-05 sync:

- GATE-M1 is signed off. Its evidence is `eval/results/score-search-2026-12-04T09-29-28Z-rescore.json` (hit@5 9 of 10 against a threshold of 8) and CI runs 47350059692 and 47355693788.
- CI run 47355693788 on `8218429` and CI run 47357031352 on `d82f3ee` are green in the `web` and `python` jobs. `deploy` was skipped because `PAGES_ENABLED` is off.
- The tracker (refresh 2026-12-05) reports GREEN, 50.0% (27 of 54 points), 15 of 29 tasks done, 2 of 6 gates passed (M0 and M1), 0 DRIFT and 0 READY.
- Fast checks at 23:04: unit tests 664 of 664 (22 files), typecheck and lint clean, and pytest 101 passed.
- A read-only pattern secret scan of all 44 commits, run by Claude Code on 2026-12-05, found no keys, tokens, private keys, `.env` files or private email addresses.
- The issue log has 16 entries: 5 resolved and 11 at workaround. ISSUE-016, opened 2026-12-04 at 09:37, is at workaround, and `09ff000` committed the ISSUE-014 and ISSUE-015 status edits.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12052026.md`.

The evidence from the 2026-12-06 sync:

- CI run 47683058411 on `940939a`: `python` and `web` passed. `deploy` was skipped on attempt 1 because `PAGES_ENABLED` was off, and passed on attempt 2, deploying at 2026-12-07 01:56 UTC.
- CI run 47695306965 on `6429b73`: `python` and `web` passed, and `deploy` passed on attempt 2 at 02:00:51 UTC.
- The live site, https://datagodzilla.github.io/papergraph-lite/, returns HTTP 200. Claude Code checked the page title, the privacy notice, the content security policy (connections allowed only to the site, `eutils.ncbi.nlm.nih.gov` and `icite.od.nih.gov`) and that no metrics show. No live search was run from the sandbox.
- The gates are unchanged: M0 signed off 2026-12-01, M1 signed off 2026-12-04 at 09:41 EST, and the M1-metrics gate (T-019) not run.
- The tracker reports GREEN, 50.0% (27 of 54 points), 15 of 29 tasks and 2 of 6 gates. M1 is 18 of 22 points (82%), with T-017 in progress and T-019 to do.
- Fast checks re-run at 21:00 EST: unit tests 672 of 672 (22 files), typecheck and lint clean, and pytest 101 passed.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12062026.md`.

The evidence from the 2026-12-08 sync:

- The M1-metrics gate (T-019) **failed** on the third fresh set: precision 0.897 (70 of 78) and recall 0.603 (70 of 116), against 0.95 and 0.70 (GATE-M1-METRICS-FAIL-20261208, `eval/results/score-metrics-2026-12-08T13-09-24Z.json`). The earlier sets failed at 0.897 and 0.530, and at 0.943 and 0.651.
- Max parked T-019 (DECISION-PARK-T019-20261208). Metrics return only through a new decision on the extraction approach, `SHOW_METRICS` stays `false`, and the thresholds are unchanged. A future idea is diagnostic-accuracy kinds: sensitivity, specificity, PPV and NPV, likelihood ratios and SROC.
- T-017 is done (evidence `6429b73`, `8e46e89`), and T-024 is done (`d22dfbb`).
- The tracker reports AMBER (was GREEN), 55.4% (31 of 56 points), 17 of 30 tasks done, 1 blocked (T-019) and 2 of 6 gates (M0, M1). T-024 added 2 points to M1.
- Fast checks at 08:40 EST: unit tests 752 of 752 (22 files), typecheck and lint clean, and pytest 101 passed.
- The issue log has 16 entries: 5 resolved and 11 at workaround.
- The local `origin/main` ref is at `d22dfbb`, so `2e1adef`, `8e46e89` and `0c89710` look unpushed. CI and the deploy weren't checkable from the sandbox.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12082026.md`.

The evidence from the 2026-12-08 09:14 sync:

- SPEC-013 (accepted by Max, ACCEPT-SPEC-013-20261208, committed in `3e8bfb5`) closes the M1-metrics gate as not passed, with the thresholds unchanged (D1). M1 is complete with search only (D2), T-019 (2 points) moves to the new M5 phase and stays blocked (D3), `SHOW_METRICS` stays `false` (D4), metrics resume only through a new approach spec in M5 on a fresh set (D5), the 13:57Z score file is a diagnostic (D6), and the third set becomes a development set (D7).
- The diagnostic score file `eval/results/score-metrics-2026-12-08T13-57-00Z.json` reads precision 0.897 and recall 0.603, the same as the 13:09Z gate run. It isn't a gate run.
- The tracker (refresh 09:13 EST, after this sync's tracker edits) reports AMBER, 55.4% (31 of 56 points), 17 of 30 tasks done, 2 in progress or review (T-020 in progress, T-021 in review), 1 blocked (T-019), 2 of 6 gates (M0, M1) and 0 DRIFT.
- Phases: M0 9 of 9, M1 22 of 22 (100%), M2 0 of 11, M3 0 of 7, M4 0 of 5, and M5 "Metrics (new approach)" 0 of 2 (gate "M5 exit gate").
- The tracker lists T-021 (in review, waiting for Max) and T-020 as READY. T-020's READY is false: its only evidence is the commit, and it can't be done before Max's model choice in SPEC-014. T-019 is pending, no longer a false READY.
- Fast checks on exactly `7d40199` (`scripts/check_committed.sh`): unit tests 839 of 839 (27 files), typecheck and lint clean, pytest 98 passed and 3 skipped. `make check-committed`: OK (`7d40199`).
- CI run 48077726101 passed. CI for `2a677e6` and `7d40199`, and the live site, weren't checked.
- All five commits since the marker (`29978ae`, `cac568a`, `3e8bfb5`, `2a677e6`, `7d40199`) were committed and pushed by Max.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12082026_0914.md`, and its milestone image is `00_ETL/00_IMAGES/milestones_12082026_0914.png`.

The evidence from the 2026-12-09 sync:

- T-020 is done (`64b39ef`): Max chose Llama-3.2-3B-Instruct-q4f16_1-MLC from the 4-model trial (ACCEPT-SPEC-014-20261209), pinned in `5b044b2`.
- The tracker (refresh 2026-12-09 22:29 EST; `0455109` didn't change `tasks.yaml`) reports AMBER, 58.9% (33 of 56 points), 18 of 30 tasks done, 2 in review (T-021, T-022), 1 blocked (T-019) and 2 of 6 gates (M0, M1).
- Phases: M0 9 of 9, M1 22 of 22, M2 2 of 11 (18%; T-020 done, T-021 and T-022 in review, T-023 and M2.G to do), M3 0 of 7, M4 0 of 5 and M5 0 of 2.
- (Updated in the 2026-12-09 23:42 sync: Max set T-023 to in progress with this evidence, uncommitted until that sync is committed) The tracker still shows T-023 as to do with no evidence, though `0290582`, `440618a` and `0455109` build it, so that row is stale.
- Fast checks on exactly `0455109` (`scripts/check_committed.sh`): lint and typecheck clean, unit tests 1,048 of 1,049 (37 files), pytest 98 passed and 3 skipped. The same holds on `440618a`.
- (Resolved in `32ad1dd`: the test works without `.git`, so `scripts/check_committed.sh` passes again) The one failure, "ignores a full answers file" in `tests/evals/answers-guards.test.ts`, is false. It calls `git check-ignore`, and the script's `git archive` copy has no `.git`, so git exits 128. In the repository it passes (11 of 11). It was reported to the M2 session, which owns the test.
- The issue log has 19 entries: 6 resolved, 12 at workaround and 1 open (ISSUE-019). ISSUE-017 (workaround), ISSUE-018 (resolved) and ISSUE-019 (open) are new.
- (Superseded by the 2026-12-09 23:42 sync below: Max pushed `1194ca1` to `9b6ec1e`, and CI run 48467822263 passed) Only `a17043b` and earlier are pushed, and `main` is 8 commits ahead of `origin/main`. CI hasn't run on the unpushed `1194ca1` to `0455109`. CI run 48209810031 on `a17043b` (the pushed head, which covers `22f1b7c` to `a17043b`) passed.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12092026.md`, and its milestone image is `00_ETL/00_IMAGES/milestones_12092026.png`.

The evidence from the 2026-12-09 23:42 sync:

- CI run 48467822263 on `9b6ec1e` (the push of `1194ca1` to `9b6ec1e`): `python`, `web` and `deploy` passed, and the deploy published the opt-in answer at 03:56:02 UTC on 2026-12-10, before the M2 gate (ISSUE-020).
- (Superseded in part by the 2026-12-10 00:32 sync: `PAGES_ENABLED` is true again, and `c17830e` deployed at 04:59:18 UTC) The rollback re-ran CI run 48209810031 on `a17043b` (search-only), which deployed at 04:01:39 UTC. Max then set `PAGES_ENABLED` to false at about 04:02 UTC. A live check afterwards found that none of the 9 JS chunks names the answer model.
- (Resolved in `c17830e`: CI run 48475236216 passed; see the 2026-12-10 00:32 sync) CI run 48473857266 on `09f3691` (the push of `ac71f24` to `09f3691`): `python` passed, `web` failed at "Browser tests" and `deploy` was skipped. It's the first CI run of the browser guard in `add75fa`. 1 of 52 browser tests failed: `e2e/metrics-off.spec.ts:141` (SPEC-019 AC3) expected 0 matches for `getByText('Built with Llama')` and found 1. The answer panel and button were absent, as expected. The text comes from the privacy notice (`web/components/privacy-notice.tsx:21`), which ignores `SHOW_ANSWER`. Under SPEC-019 D3 the code is wrong, not the test.
- `scripts/check_committed.sh` passes on `add75fa` (unit tests 1,068) and on `09f3691` (unit tests 1,073 in 38 files; pytest 98 passed and 3 skipped).
- The tracker (refresh 2026-12-09 23:43 EST) reports AMBER, 58.9% (33 of 56 points), 18 of 30 tasks done, 3 in progress or review (T-021 and T-022 in review, T-023 in progress), 1 blocked (T-019) and 2 of 6 gates (M0, M1). The phase points are unchanged.
- (Superseded by the 2026-12-10 00:32 sync: 7 resolved and 12 at workaround; ISSUE-020 resolved in `7c8d910`) The issue log has 20 entries: 6 resolved, 13 at workaround and 1 open (ISSUE-019). ISSUE-020 ("The cited answer went live on the public site before the M2 gate") is new and at workaround: the rollback is done and `SHOW_ANSWER` is built, but the CI guard isn't green yet.
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12092026_2342.md`. Its milestone image is still `00_ETL/00_IMAGES/milestones_12092026.png`, because the numbers haven't changed.

The evidence from the 2026-12-10 00:32 sync:

- CI run 48475236216 on `c17830e`: `python` and `web` passed, including the browser tests and the SPEC-019 AC3 guard, so the failure from run 48473857266 is fixed. `deploy` was skipped while `PAGES_ENABLED` was false. After Max turned it on, the re-run deployed at 04:59:18 UTC and again at 05:07:33 UTC (attempt 3, success).
- CI run 48477217531 on `7c8d910`: `python`, `web` and `deploy` passed, and the deploy finished at 05:10:42 UTC.
- A live check after that deploy (page last modified 05:10:50 GMT) found 0 matches for "Built with Llama", "Short answer", "Write a short answer" and "Hugging Face", and 2 for "sent to PubMed". The model ID appears once across the 10 JS chunks, as inert answer code, which SPEC-019 expects (parked as Minor 4).
- CI run 48479832543 on `5526454` passed every job and deployed at 05:31:23 UTC. CI run 48479939431 on `034c5ab` passed `python`, `web` and `deploy`, and deployed at 05:32:03 UTC, the latest deploy.
- `5acc0f6` isn't pushed (`origin/main` is at `034c5ab`), so CI hasn't run on it.
- `scripts/check_committed.sh` wasn't run on `034c5ab` or `5acc0f6` in this sync.
- The tracker (refresh 2026-12-10 00:30 EST) reports AMBER, 58.9% (33 of 56 points), 18 of 30 tasks done, 3 in progress or review (T-021 and T-022 in review, T-023 in progress), 1 blocked (T-019), 2 of 6 gates (M0, M1) and 0 DRIFT. It lists T-021, T-022 and T-023 as READY, and T-023's READY is false. The points are unchanged since 2026-12-09, and the forecast (2026-12-09) isn't meaningful, because baseline v1 is only proposed.
- The issue log has 20 entries: 7 resolved, 12 at workaround and 1 open (ISSUE-019). ISSUE-020 is resolved (`7c8d910`).
- This sync's status file is `00_PROJECT_STATUS/PROJECT_STATUS_12102026.md`, which describes `5acc0f6`. It reuses the milestone image `00_PROJECT_STATUS/00_IMAGES/milestones_12092026.png`, because the numbers haven't changed.

M1 sign-off is done, and the first public release decision is now recorded (DECISION-RELEASE-1-20261206).

**Open items.** These remain after the M1 gate:

- [ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md) stays at workaround after the fixes in `6429b73` and `8e46e89`. The parked case "120 patients with 2 prior admissions were included." still reads `n` 2, and nits 2 to 8 and shapes G to I are logged known limits.
- The M1-metrics gate (T-019) was closed as not passed (SPEC-013 D1) and moved to M5, still blocked (D3). Metrics come back only through a new approach spec in M5 on a fresh set (D5). `SHOW_METRICS` stays `false` and the thresholds are unchanged.
- Resolved in `a17043b`: the stale `next_action` notes on T-017 and T-024 in `tasks.yaml` were refreshed (with T-021's).
- Resolved in `3608830`: the 09:14 sync's records (the status file, the milestone images, the tracker refresh and this log) are committed.
- (Resolved: CI run 48209810031 on `a17043b`, which includes both commits, passed; see the 2026-12-09 sync) CI for `2a677e6` and `7d40199` isn't checked.
- The component diagram needs a refresh for the `SHOW_METRICS` switch (`/archify`).
- [ISSUE-009](../00_LOGS/ISSUE-009_bake-test-cannot-write-replay-file_12012026.md), [ISSUE-011](../00_LOGS/ISSUE-011_score-scripts-cannot-start-under-npm-run_12022026.md) and [ISSUE-016](../00_LOGS/ISSUE-016_picker-cannot-reach-pubmed-from-the-sandbox_12042026.md) are at workaround status.

Added on 2026-12-19, at `2384e77`:

- *2026-12-19:* the search page takes the classic theme design, in light and dark (`f8d88c3`, SPEC-036, ACCEPT-SPEC-036-20261218). It brings a labelled Light/Dark switch, a new header and hero, a "How it works" strip, three columns from the `xl` breakpoint, and restyled cards, table and filters. The answer panel is dark in both themes, and a "Why trust it" card is new. Search, ranking, the graph, the checks, the allowlist and the CSP are unchanged. 32 files, +1,285/−423.
- SPEC-036 has no tracker task, so it adds no points to M1 or any other phase. This is reported as a tracker problem; no task is invented here.
- *Update 2026-12-19 10:15:* `dfa2e12` records SPEC-036 as done task T-070 in M1 (3 points, evidence `f8d88c3`, the SPEC-036 file and ACCEPT-SPEC-036-20261218), so M1 is now 25 of 25 points. T-070 is work done after M1's gate (signed off 2026-12-04) and doesn't re-run it.
- *Update 2026-12-19 11:16:* Max moved T-070 out of M1 into a new phase, "Site design (after the gates)" (DECISION-POST-GATE-SITE-PHASE-20261219), so M1 is back to the 22 points its gate covered.

## M2 Cited Answer

**Goal and gate criteria.** WebLLM model test, graph, checks and LangSmith evals; the gate requires the M2 thresholds and AC11 to AC14.

**Tasks.** 5 of 5 items including the gate, 11 of 11 points, 100% (was 1 of 5 and 2 of 11, 18%, at the 2026-12-10 00:32 sync). Max approved the build plan on 2026-12-08 (APPROVAL-M2-PLAN-20261208). T-020 is done (`64b39ef`): Max chose Llama-3.2-3B-Instruct-q4f16_1-MLC (ACCEPT-SPEC-014-20261209). T-021 (evidence `cac568a`, `7d40199`, `22f1b7c`) and T-022 (`2338c8f`, `bc2ecfd`, `6d94fcc`) are in review. T-023 is in progress by Max's choice (evidence `0290582`, `440618a`, `0455109`; actual start 2026-12-09), and T-022's `next_action` is refreshed; both edits are uncommitted in `tasks.yaml` until this sync is committed (resolved: committed in `3999d92`). M2.G is to do. Since the 22:30 sync, `ac71f24` and `add75fa` add to T-022, `09f3691` to T-021, and `32ad1dd` to T-023. Since the 23:42 sync, `c17830e` fixes the privacy notice under SPEC-019 D3, and the points are unchanged.

Since the 2026-12-10 00:32 sync, every M2 item is done. These are the tracker rows now:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-020 | Browser model test; Max chooses the model (R12) | Claude | 2 | done (`64b39ef`) |
| T-021 | Citation, grounding, number and output checks (R14, AC11) | Claude | 3 | done (`d0bb3ae`) |
| T-022 | Graph, limits and answer screen (R12 to R15, AC12, AC13) | Claude | 3 | done (`d0bb3ae`) |
| T-023 | LangSmith answer evals (R24, AC14) | Claude | 2 | done 2026-12-11 (`cd075ab`) |
| M2.G | M2 gate | Max | 1 | done 2026-12-11 |

T-023 and M2.G were set to done with Max's sign-off in `7b3eb4e`. T-021 and T-022 followed in `d0bb3ae` on 2026-12-12, after the final M2 review, recorded by the project-tracker agent on Max's instruction ("record them now"), which brought the tracker to 75.0% (42 of 56 points).

**Tools installed or used.** These are the M2 tools:

- `@mlc-ai/web-llm` 0.2.89, added with its lock file in `2a677e6` (M2 Task 2). The answer model is Llama-3.2-3B-Instruct-q4f16_1-MLC, pinned in `5b044b2` (SPEC-014).
- The CSP `script-src` allows `'wasm-unsafe-eval'` for the answer model (`5b044b2`, ACCEPT-SPEC-015-20261209).
- `langsmith` 0.14.1, a devDependency added in `0290582`, used by `web/scripts/eval-upload.ts` for the answer evals (DECISION-LANGSMITH-UPLOADS-20261209).
- The npm scripts `build:fake-model`, `build:answers-eval` and `eval:answers`, and the Playwright configs `web/playwright.model-trial.config.ts` and `web/playwright.answers-live.config.ts` (see [Environment and Tools](#environment-and-tools)).
- The `SHOW_ANSWER` switch, false on the public site, and the test-only build flag `NEXT_PUBLIC_TEST_SHOW_ANSWER`, which only the fake-model and answers-eval builds set (`add75fa`, SPEC-019 D2, D4).
- Since the 2026-12-10 00:32 sync: `MAX_QUOTED_SENTENCES = 4` (SPEC-023 D3, `75a6885`) and `MIN_RESULTS` from 10 to 1 (SPEC-024 A1, `8f5b3cc`) in `web/lib/config.ts`. No package, CI step or Makefile target changed for M2.

**Build steps by Claude Code.** `0c89710` commits the [M2 build plan](../docs/superpowers/plans/M2_BUILD_PLAN_12082026.md), which runs subagent-driven. Tasks 1 to 6 are committed, and Task 7, the gate, is under way:

1. Task 1: `checks.ts` and the output guard (T-021). Done in `cac568a` (AC11): the citation, grounding, number and output checks in `web/lib/answer/checks.ts`, answer types, the output guard `web/lib/guards/output.ts`, small input-guard and `query.ts` changes, and tests in `web/tests/answer/checks.test.ts` and `web/tests/guards/output.test.ts`. `7d40199` then fixes the number check so "50%–60%" no longer reads as a negative 60, and `22f1b7c` keeps the minus in "5%−0.3" as a sign, both with tests. T-021 is in review, waiting for Max.
2. Task 2: select, prompt and `model.ts`, adding `@mlc-ai/web-llm` 0.2.89. Done in `2a677e6` (T-020): evidence selection (`select.ts`), the prompt builder (`prompt.ts`) and the model interface (`model.ts`), with tests. The same commit sets T-021 to review.
3. Task 3: the model trial, then a stop for Max's model choice (T-020, SPEC-014). Done: `48b7554` runs the trial through `runAnswer` with a synthetic fixture, `1194ca1` makes it survive a lost page and commits the 4-model results (ISSUE-017 workaround), and `5b044b2` pins the chosen model. `64b39ef` sets T-020 to done.
4. Task 4: `runAnswer` (T-022). Done in `2338c8f`, the answer half of the graph.
5. Task 5: the answer panel and browser tests (T-022). Done in `bc2ecfd` (SPEC-014 AC3, SPEC-015 AC2, SPEC-016) and `6d94fcc` (ISSUE-018, resolved). T-022 is in review.
6. Task 6: the LangSmith payload and evals (T-023). Built in `0290582`, with fixes in `440618a` (the ISSUE-019 fix, DECISION-ISSUE019-FIX-20261209) and `0455109` (the words grounding held back on, SPEC-017 D3). (Superseded: T-023 is in progress with this evidence, committed in `3999d92`) The tracker still shows T-023 as to do with no evidence.
7. Task 7: the M2 gate, then a stop. Step 1, the live runs, is under way: ten completed runs so far, including the two gate runs at 3 and 2 of 10, and the best at 4 of 10. It stops for Max.

Since the 22:30 sync, the M2 session built three specs Max accepted, after Max chose to diagnose first (DECISION-DIAGNOSE-FIRST-20261209):

1. `32ad1dd`: proposes SPEC-018 from the ISSUE-019 evidence diagnosis, and fixes the answers-guards test so it works without `.git` (T-023).
2. `ac71f24`: SPEC-018, evidence selection first covers the question's content words (ISSUE-019, T-022).
3. `add75fa`: SPEC-019, the `SHOW_ANSWER` switch keeps the answer off the public site until M2, with a browser guard in `e2e/metrics-off.spec.ts` (ISSUE-020, T-022).
4. `09f3691`: SPEC-020, a grounding retry names the sentence IDs that hold each missing word (ISSUE-019, T-021).

Since the 23:42 sync, the M2 session built these:

1. `c17830e`: the privacy notice leaves out the model paragraph when the answer is off (SPEC-019 D3, ISSUE-020).
2. `7c8d910`: closes ISSUE-020, with the live site verified search-only at `c17830e`.
3. `5acc0f6`: SPEC-021, built test-first after Max accepted it (ACCEPT-SPEC-021-20261210). It changes the verify node in `web/lib/graph.ts`, `web/lib/answer/checks.ts`, the answer panel, the live-eval spec, its recorder and `web/scripts/eval-answers.ts`, with tests. ISSUE-019 row 22 records vitest 1,090 of 1,090 and clean tsc and eslint. The review found one Important defect: number problems were numbered by position among the kept claims. A `skip` set in `checkNumbers` fixes it, with a regression test, and the re-review approved. `5acc0f6` isn't pushed, and SPEC-021 has no live run yet.

Under SPEC-021, each claim that fails grounding is dropped, and the rest are shown with a note of how many were left out. The grounding rule, the retry text, `MAX_SYNTH_ATTEMPTS` = 2 and the gate thresholds are unchanged, but "answered" now includes partial answers, which Max's review judges.

Two more commits touch M2, and who wrote them isn't recorded: `5526454` makes the answer-trial comment name what `selectEvidence` reads (SPEC-018), and `034c5ab` commits the model-trial results and the 03:37Z answers summary.

Since the 2026-12-10 00:32 sync, the M2 session built these, each committed by Max:

1. SPEC-017 D1 (grounding ignores framing and function words, RELEASE-SPEC-017-D1-20261210) and SPEC-022 (topic words grounded in the cited paper, ACCEPT-SPEC-022-20261210, AMEND-SPEC-022-D1-20261210) were built test-first in the working tree and measured live. SPEC-022 was then reverted (REVERT-SPEC-022-D2-20261210), keeping its D7 citation problem lines.
2. `75a6885`: SPEC-023, the answer quotes the sentences the model picks (ACCEPT-SPEC-023-20261210). It carries the SPEC-022 revert, records the steps of a failed search, and adds per-pick citation and relevance checks, a per-quote output guard, a cap of 4 quotes and ID-only eval records. The review's one Important finding (an unknown ID echoed as written) was fixed with a regression test.
3. `b871c3a`: one quote holds one sentence ([ISSUE-021](../00_LOGS/ISSUE-021_one-quote-holds-four-sentences_12102026.md), resolved). The splitter in `web/lib/evidence/sentences.ts` needed whitespace right after the stop, so abstracts with flattened reference numbers never split.
4. `8f5b3cc`: SPEC-024 D1 to D3, D6 and A1, the search keeps the question's topic phrases (`queryPhrases`, `FRAMING_WORDS` and the phrase cap with ruling R1 in `query.ts`; `MIN_RESULTS` = 1).
5. `204398c`: SPEC-024 D4, background sentences stay out of the answer evidence (`isBackground` in `select.ts`).
6. `b1663a4`: the SPEC-024 spec, its build plan, amendment A1, ISSUE-019 rows and the SPEC-023 gate-run results. A record.
7. `057b4f6`: the final M2 review's Important findings I1 and I3. Answer citations open their sentence on its card, and superscripts and subscripts are kept as `^` and `_` (ACCEPT-SPEC-025-20261211 records Max's choices). The review is recorded in `25eee4f`.

The records for the gate are `7b3eb4e` (SIGNOFF-M2-20261211, ISSUE-019 resolved, T-023 and M2.G done), `0bd4b8a` (the ISSUE-019 commit hash and the `### GATE-M2 signed off` heading) and `d0bb3ae` (T-021 and T-022 done).

**Steps run in Max's terminal.** Max ran the model trial and the live answer eval runs in a browser with WebGPU on Max's Mac, because WebGPU isn't available in the sandbox. `npm run eval:answers` exists, but the exact commands aren't recorded. Max committed every M2 commit and pushed only through `a17043b`. (Superseded: Max has since pushed through `09f3691`, and then through `034c5ab`.) The dated steps are under M1.

Since the 22:30 sync, Max ran these M2 steps:

1. Pushed `1194ca1` to `9b6ec1e`. CI run 48467822263 passed and deployed the opt-in answer at 03:56:02 UTC on 2026-12-10 (ISSUE-020).
2. Rolled back to the search-only `a17043b` by re-running CI run 48209810031 (deployed at 04:01:39 UTC), then set `PAGES_ENABLED` to false.
3. Pushed `ac71f24` to `09f3691`. CI run 48473857266 failed at "Browser tests" in the `web` job: 1 of 52, `e2e/metrics-off.spec.ts:141`, because the privacy notice still says "Built with Llama" (SPEC-019 AC3). (Resolved in `c17830e`: CI run 48475236216 passed.)
4. Ran the live answer eval at 03:37, 03:39, 03:45 and 03:58 UTC with the answers-eval build. The LangSmith upload was skipped because the key wasn't exported.

Since the 23:42 sync, Max ran these M2 steps:

1. Committed and pushed `c17830e`. After CI run 48475236216 passed, Max set `PAGES_ENABLED` back to true, and the re-run deployed `c17830e` at 04:59:18 UTC.
2. Ran two live M2 gate runs at 05:09 and 05:18 UTC, on `out-answers-eval/` rebuilt from main after `c17830e` (SPEC-018 and SPEC-020 in place).
3. Accepted SPEC-021 ("Accept, build it.", ACCEPT-SPEC-021-20261210), choosing it over an extractive answer and a larger browser model.
4. Committed `5acc0f6`, with SPEC-021, its decision row, ISSUE-019 rows 21 and 22 and both gate-run summaries. It isn't pushed. (Superseded: pushed, see below.)

Since the 2026-12-10 00:32 sync, Max ran these M2 steps:

1. Committed and pushed every commit from `8e47955` to `d0bb3ae`. The exact push times aren't recorded; `origin/main` was at `ed43d64` at the 2026-12-11 20:58 status, and is at `c6bc439` now.
2. Reviewed the 38 distinct quotes from the SPEC-023 gate runs: 24 unsupported, so the review half of the gate failed (REVIEW-M2-ANSWERS-SPEC023-20261210). Max also flagged the four-sentence quote that became ISSUE-021.
3. Rated the 33 new top-5 papers from the SPEC-024 search run for the M1 re-check (`c58586d`): 10 of 10 return results and 10 of 10 have a relevant paper in the top 5 (AC8).
4. Ran the 2026-12-11 answer gate runs on the SPEC-024 build (`answers-2026-12-12T01-18-17Z`, 10 of 10, and `01-26-00Z`, 9 of 10), plus a third run on the same build (`01-22-23Z`, 10 of 10) included at Max's choice (`cd075ab`).
5. Reviewed the 35 distinct quotes from those three runs: 0 unsupported (`eval/answer_review_spec024.json`).
6. Made these decisions: RELEASE-SPEC-017-D1, ACCEPT-SPEC-022, AMEND-SPEC-022-D1, REVERT-SPEC-022-D2, CHOOSE-EXTRACTIVE-ANSWER, ACCEPT-SPEC-023, CHOOSE-QUERY-FIX, ACCEPT-SPEC-024, APPROVE-SPEC024-PLAN and AMEND-SPEC-024-MIN-RESULTS (all 2026-12-10), then signed off M2 ("Sign off M2", 2026-12-11 about 20:52 EST).

**Data loaded.** None. The eval outputs are aggregate summaries in `eval/results/`, and the questions are the 10 public questions, with no patient data. Three model trial results are committed: `model-trial-2026-12-08T14-24-15Z.json`, `model-trial-2026-12-09T12-49-36Z.json` and `model-trial-2026-12-09T13-01-05Z.json`. Other local `model-trial-2026-12-09T0*.json` files belong to another session and are uncommitted. (Superseded: `034c5ab` commits 7 model-trial result files from 2026-12-09.) The 03:39Z answer summary is committed in `32ad1dd`, and the 03:45Z and 03:58Z summaries in `09f3691`; the 03:37Z summary is committed in `034c5ab`. Both gate-run summaries, `answers-summary-2026-12-10T05-09-43Z.json` and `answers-summary-2026-12-10T05-18-52Z.json`, are committed in `5acc0f6`, not pushed. The per-question `answers-*.json` files are gitignored by design, so only summaries are committed.

Here are the ten completed live answer eval runs, as counts only:

| Run (UTC) | Answered | Held back by grounding | Other |
| -- | -- | -- | -- |
| 12-09 19:30 | 3 of 10 | 3 | 2 no answer, 1 not enough evidence |
| 12-09 21:54 | 2 of 10 | 4 | 3 no answer, 1 not enough evidence |
| 12-09 22:49 | 2 of 10 | 7 | 1 held back by citation |
| 12-09 23:18 | 4 of 10 | 6 | none |
| 12-10 01:37 | 4 of 10 | 6 | none |
| 12-10 03:39 | 3 of 10 | 4 | 2 held back by citation, 1 search failed |
| 12-10 03:45 | 3 of 10 | 6 | 1 held back by citation |
| 12-10 03:58 | 1 of 10 | 7 | 1 held back by citation, 1 search failed |
| 12-10 05:09, gate run 1 | 3 of 10 | 5 | 2 search failed |
| 12-10 05:18, gate run 2 | 2 of 10 | 8 | none |

The first five used `Llama-3.2-3B-Instruct-q4f16_1-MLC`, and `everyAnswerCitesOwnResults` is true in each of them; for the last three, neither is recorded in this sync's evidence. The 03:39 run recorded the missing words, and the 03:58 run used the SPEC-018 code. A further run, at 03:37 UTC, stopped after 1 question (`failed:page_lost`), and its summary is committed in `034c5ab`. **No run has reached the gate's 7 of 10.**

The 05:09 and 05:18 runs are the two M2 gate runs. Both used Llama-3.2-3B-Instruct-q4f16_1-MLC on `out-answers-eval/` rebuilt from main after `c17830e`, with SPEC-018 and SPEC-020 in place. Their counts come from ISSUE-019 row 21 and the two summaries in `eval/results/`, all **committed in `5acc0f6`, not pushed**. The 05:09 summary records 0 answers with dropped claims (`answeredWithDrops`).

SPEC-020's retry rescued 2 answers in gate run 1 and 1 in gate run 2. Of the 75 words grounding held back, 72 were in at least one evidence sentence.

The diagnosis in ISSUE-019 (rows 17 to 20) uses these runs. SPEC-018's one run answered 1 of 10, so it was ruled out as the fix on one noisy run. Rebuilding the evidence for the 7 grounding hold-backs of that run found 33 of the 35 held-back words in at least one evidence sentence. That rules out selection and rules in the claim-to-citation step, which SPEC-020 targets.

Since the 2026-12-10 00:32 sync, 13 more answer summaries are committed. All used Llama-3.2-3B-Instruct-q4f16_1-MLC, and `everyAnswerCitesOwnResults` is true in each. Here are their counts, from the summaries:

| Run (UTC) | Build | Answered | Other |
| -- | -- | -- | -- |
| 12-10 05:40 | SPEC-021 | 6 of 10 | 3 held back by grounding, 1 by citation |
| 12-10 05:42 | SPEC-021 | 6 of 10 | 3 held back by grounding, 1 search failed |
| 12-10 08:59 | SPEC-021 | 5 of 10 | 5 held back by grounding |
| 12-10 09:02 | SPEC-021 | 5 of 10 | 4 held back by grounding, 1 search failed |
| 12-10 12:07 | SPEC-017 D1 | 6 of 10 | 3 held back by grounding, 1 by citation |
| 12-10 12:10 | SPEC-017 D1 | 6 of 10 | 2 held back by grounding, 1 by citation, 1 search failed |
| 12-10 12:40 | SPEC-022 (reverted; doesn't count) | 10 of 10 | none |
| 12-10 13:15 | SPEC-022 (reverted; doesn't count) | 7 of 10 | 2 held back by grounding, 1 search failed |
| 12-10 13:54, SPEC-023 gate run | SPEC-023 | 10 of 10 | none |
| 12-10 14:06, SPEC-023 gate run | SPEC-023 | 10 of 10 | none |
| 12-12 01:18, gate run 1 | SPEC-024 | 10 of 10 | none |
| 12-12 01:22, extra run | SPEC-024 | 10 of 10 | none |
| 12-12 01:26, gate run 2 | SPEC-024 | 9 of 10 | 1 search failed (Q10) |

The SPEC-022 runs don't count toward the gate, because Claude's pre-screen found at least 6 unsupported claims that only the paper-level rule let through (REVERT-SPEC-022-D2-20261210). The SPEC-023 runs met the count, but Max's review found 24 of 38 quotes unsupported. The SPEC-024 runs met both halves.

**Gate status and evidence.** **Signed off by Max on 2026-12-11 at about 20:52 EST** ("Sign off M2", SIGNOFF-M2-20261211, with the `### GATE-M2 signed off` heading added in `0bd4b8a`). The paragraph below is the state at the 2026-12-10 00:32 sync, superseded by the sign-off.

**Gate status at the 2026-12-10 00:32 sync.** Two M2 gate runs, at 05:09 and 05:18 UTC on 2026-12-10, answered 3 and 2 of 10. They fell short of the threshold, and no gate decision is recorded. The gate's threshold (SPEC-001 §6) is that every shown answer passes all checks, at least 7 of 10 questions are answered on two runs (DECISION-ISSUE019-FIX-20261209), and Max finds no unsupported claims. The evidence so far:

- Fast checks on exactly `0455109` (`scripts/check_committed.sh`): lint and typecheck clean, unit tests 1,048 of 1,049 (37 files), pytest 98 passed and 3 skipped. The same holds on `440618a`.
- (Resolved in `32ad1dd`: the test works without `.git`) The one failure, "ignores a full answers file" in `tests/evals/answers-guards.test.ts`, is false: the `git archive` copy has no `.git`, so `git check-ignore` exits 128. It passes in the repository (11 of 11).
- (Superseded: 20 entries, below) The issue log has 19 entries: 6 resolved, 12 at workaround and 1 open (ISSUE-019).
- (Superseded: pushed, CI run 48467822263 passed, below) CI hasn't run on the unpushed `1194ca1` to `0455109`; run 48209810031 on `a17043b` passed.

The evidence added in the 2026-12-09 23:42 sync:

- `scripts/check_committed.sh` passes on `add75fa` (unit tests 1,068) and on `09f3691` (unit tests 1,073 in 38 files; pytest 98 passed and 3 skipped).
- (Superseded in part: `PAGES_ENABLED` is true again since the `c17830e` re-run) CI run 48467822263 on `9b6ec1e` passed and deployed the opt-in answer before the gate (ISSUE-020). The rollback deployed the search-only `a17043b`, and `PAGES_ENABLED` is now false.
- (Resolved in `c17830e`: CI run 48475236216 passed) CI run 48473857266 on `09f3691` failed at "Browser tests": 1 of 52 failed, `e2e/metrics-off.spec.ts:141` (SPEC-019 AC3), because the privacy notice (`web/components/privacy-notice.tsx:21`) still says "Built with Llama" and ignores `SHOW_ANSWER`. The answer panel and button were absent, as expected. Under SPEC-019 D3 the code is wrong, not the test.
- (Superseded: the two gate runs measured SPEC-020, at 3 and 2 of 10, below) Eight completed live runs answered 1 to 4 of 10, and the gate needs 7 of 10 on two runs. SPEC-020 hasn't been measured yet.
- (Superseded: 7 resolved and 12 at workaround, below) The issue log has 20 entries: 6 resolved, 13 at workaround and 1 open (ISSUE-019). ISSUE-020 is at workaround.

The evidence added in the 2026-12-10 00:32 sync:

- CI run 48475236216 on `c17830e` passed `python` and `web`, including the SPEC-019 AC3 browser guard, and its re-run deployed `c17830e` at 04:59:18 UTC. The live check after the 05:10:42 UTC deploy found no answer text, and the model ID once across the 10 JS chunks, as inert answer code (Minor 4, parked).
- Gate run 1 (05:09 UTC) answered 3 of 10, with 5 held back by grounding and 2 search failures. Gate run 2 (05:18 UTC) answered 2 of 10, with 8 held back by grounding. Both are below the gate's 7 of 10, their summaries are committed in `5acc0f6` (not pushed), and no gate decision is recorded.
- SPEC-020's retry rescued 2 answers in run 1 and 1 in run 2, and 72 of the 75 held-back words were in at least one evidence sentence.
- SPEC-021 is accepted (ACCEPT-SPEC-021-20261210) and built test-first, with vitest 1,090 of 1,090, clean tsc and eslint, and an approved re-review after one Important fix (ISSUE-019 row 22). It's committed in `5acc0f6`, not pushed, and it has no live run yet.
- CI hasn't run on `5acc0f6`, and `scripts/check_committed.sh` wasn't run on `034c5ab` or `5acc0f6` in this sync.
- The issue log has 20 entries: 7 resolved, 12 at workaround and 1 open (ISSUE-019). ISSUE-020 is resolved (`7c8d910`).

The evidence added in the 2026-12-12 sync, from SIGNOFF-M2-20261211, all on the SPEC-024 code (`8f5b3cc`, `204398c`, with the ISSUE-021 fix `b871c3a`):

- **Answers:** gate runs `answers-2026-12-12T01-18-17Z` (10 of 10) and `answers-2026-12-12T01-26-00Z` (9 of 10), against at least 7 of 10 on two runs. The extra run `01-22-23Z` answered 10 of 10. Summaries committed in `cd075ab`.
- **Max's review:** 0 of 35 distinct quotes unsupported (`eval/answer_review_spec024.json`, `cd075ab`). The SPEC-023 review (24 of 38) is unchanged.
- **AC11 to AC14:** `tests/answer/checks.test.ts`, `tests/graph.test.ts` and `tests/evals/payload.test.ts` 129 of 129; `e2e/answer.spec.ts` passed on builds dated 2026-12-11 20:50; full unit suite 1,135 of 1,135.
- **M1 still holds after the search change (AC8):** 10 of 10 return results and 10 of 10 have a relevant paper in the top 5 (`c58586d`).
- **Final M2 review:** Important findings I1 and I3 fixed in `057b4f6`, recorded in `25eee4f`. T-021 and T-022 done in `d0bb3ae`.
- **Public answer:** not decided by the sign-off. `SHOW_ANSWER` stays `false` (SPEC-019 D1), and turning it on is its own step, with a decision row, the switch changed test-first and SPEC-019 D5's guard updated.
- **Issue log:** ISSUE-019 is resolved (`7b3eb4e`, hash added in `0bd4b8a`), and ISSUE-021 is resolved (`b871c3a`).

**Open items.** These earlier items are settled:

- Resolved in `64b39ef`: Max chose the browser model (Llama-3.2-3B-Instruct-q4f16_1-MLC, ACCEPT-SPEC-014-20261209), and T-020 is done, so its false READY is gone.
- Resolved in `22f1b7c`: the number-check fix ("5%−0.3" stays negative). Tasks 4 to 6 followed (see above).
- DECISION-MAX-ANSWER-TOKENS-20261208 is recorded with the plan approval.
- Resolved in `32ad1dd`: the answers-guards false failure. The test works without `.git`, so `scripts/check_committed.sh` passes again.
- Resolved by Max's pushes: the 8 unpushed commits, and then `32ad1dd` to `09f3691`, are on `origin/main`, and CI has run on both pushes.
- Resolved by DECISION-DIAGNOSE-FIRST-20261209: Max ran the live eval and read the words grounding held back on (the 03:39 and 03:45 runs). SPEC-017 D1 is held, and the diagnosis led to SPEC-018 and SPEC-020 (`ac71f24`, `09f3691`).
- (Resolved: committed in `3999d92`) Updated in this sync's tracker edits, uncommitted until this sync is committed: T-023 is in progress with evidence, and T-022's `next_action` is refreshed.
- Resolved in `c17830e`: Fix the failing browser test from CI run 48473857266, test-first in the M2 session: the privacy notice must follow `SHOW_ANSWER` (SPEC-019 AC3, D3). Deploys stay off until CI is green, then Max turns `PAGES_ENABLED` back on. (Done: CI run 48475236216 passed, and Max turned `PAGES_ENABLED` back on.)
- Done in the 05:09 and 05:18 gate runs, on main after `c17830e` (3 and 2 of 10): A live run on `09f3691` to measure SPEC-020.

These items from the 2026-12-10 00:32 sync are now settled:

- Resolved in `d0bb3ae`: T-021 and T-022 are done after the final M2 review, and T-023 is done (`7b3eb4e`).
- Resolved in `7b3eb4e`: ISSUE-019 is resolved. ISSUE-020 was already resolved in `7c8d910`.
- Resolved by Max's pushes: `5acc0f6` and every later commit are on `origin/main`.
- Resolved: SPEC-021 had four live runs (6, 6, 5 and 5 of 10, ISSUE-019 row 23), and SPEC-023 and SPEC-024 later replaced the generated answer with quotes.
- Resolved by SIGNOFF-M2-20261211: the 05:09 and 05:18 runs are superseded by the SPEC-024 gate runs (10 and 9 of 10), and M2 is signed off.

These remain:

- Max decides SPEC-017's status. Its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1, so the note is stale.
- Inert answer code still ships in the public bundle (SPEC-019 review Minor 4, parked). *Update 2026-12-17:* no longer inert; the answer is on for the public site since `608526a`.
- Resolved in `608526a` (2026-12-17): Turning the answer on for the public site is its own decision (SPEC-019 D1). Max accepted DECISION-SHOW-ANSWER-ON-20261217 at about 20:10 EST, and the answer is on.
- Carried over, not re-checked in this sync: the SPEC-024 minors and removing the retired checks.

Added on 2026-12-17, at `ce3505f`:

- *2026-12-17:* the public answer is on. `608526a` (20:12 EST, DECISION-SHOW-ANSWER-ON-20261217) sets `SHOW_ANSWER = true` in `web/lib/config.ts`, test-first: `tests/config.test.ts`, `tests/answer-slot.test.ts`, `tests/privacy-notice.test.ts`, `tests/answer-panel.test.ts`, `e2e/metrics-off.spec.ts` (AC3: the deployed build shows the panel, the button and the model notice) and `e2e/privacy-requests.spec.ts` (no model host contacted before the click); 9 files, unit suite 1,733 of 1,733. CI run 50199496781 on `608526a` failed at "Browser tests": `e2e/admin.spec.ts:50` "switched-off kinds carry Off on the site" failed in both projects (2 failed, 85 passed), and the deploy was skipped. `b1e59b8` (20:24 EST) fixed the test (ISSUE-033), and CI run 50200844917 passed and deployed at 20:27 EST, the first deploy with the answer on.

## M3 Better Ranking and Concepts

**Goal and gate criteria.** MedCPT experiment and the OMOP file; the gate requires AC15 and AC16, the MedCPT switch decided from results, and the OMOP file published only after the licence decision.

**Tasks.** 15 of 15 items including the gate, 24 of 24 points, 100%. The gate's own 4 items (7 points) are all done; the other 11 items are SPEC-027's tasks, added after the gate and now all done (see below). Max approved the 9-task [M3 build plan](../docs/superpowers/plans/M3_BUILD_PLAN_12112026.md) on 2026-12-11 (APPROVE-M3-PLAN-20261211), and Task 8 (OMOP IDs on cards) was skipped because the file stays local.

Here are the M3 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-030 | MedCPT experiment (R10, AC15) | Claude | 3 | done (`ce9a3c4`, `240c4e1`) |
| T-031 | Choose whether the OMOP file can be published | Max | 1 | done (`240c4e1`) |
| T-032 | MeSH-to-OMOP file builder; Max runs it on live data (R11, AC16) | Claude | 2 | done (`fe0f551`, `b98a2a2`) |
| M3.G | M3 gate | Max | 1 | done 2026-12-12 |

`33df61c` set T-030 to T-032 done (85.7%), and `c6bc439` set M3.G done (87.5%, 49 of 56 points). After the gate, `2cea08c` added T-042 to T-052 (78.1%), `49fdc11` set T-047 done (80.8%), the tracker refreshed at 19:01 EST on 2026-12-12 read 82.2% (60 of 73 points), and `b2dd1cf` set T-049 to T-052 done (90.4%, 66 of 73 points).

**Tools installed or used.** These are the M3 tools (versions in [Environment and Tools](#environment-and-tools)):

- `@huggingface/transformers` 4.3.2 (`e92a468`, SPEC-025 D2), imported only inside the MedCPT Web Worker (SPEC-025 A2).
- Our ONNX copy of NCBI's MedCPT cross-encoder, `datagodzilla/MedCPT-Cross-Encoder-ONNX` at revision `cfc791bc52e286d79a52d4656788fb792e29222b`, hosted under Max's Hugging Face account and pinned in `web/lib/config.ts` (SPEC-025 D1, `106f1ab`). The 8-bit model is used first.
- The ONNX runtime files, served from the site's own `/ort/` folder in the MedCPT eval build only, so no host is added (SPEC-025 A1).
- `SHOW_MEDCPT = false`, `RANK_TIMEOUT_S = 60` and `EVAL_RANK_TIMEOUT_S = 180` (eval build only, behind `NEXT_PUBLIC_TEST_MEDCPT=1`) in `web/lib/config.ts`.
- The npm scripts `build:medcpt-eval`, `rank:sheet` and `score:rank`, and the Playwright config `web/playwright.medcpt-live.config.ts`.
- The development-only conversion tools in `tools/medcpt/` (SPEC-025 D6).
- `requirements-omop.txt` (`psycopg[binary]` 3.3.10, `click` 8.5.1) and the Makefile target `omop-file`, on Max's Mac only (SPEC-025 D10).

**Build steps by Claude Code.** Each task was built test-first in the M3 session, and Max committed each step:

1. `25eee4f`: the M3 build plan and SPEC-025, proposed by Claude and accepted by Max (ACCEPT-SPEC-025-20261211). It also records the final M2 review.
2. `e92a468` (Tasks 2 and 3): the MedCPT ranking core, nDCG@10 and the off-by-default switch, with tests; proposes SPEC-025 A1.
3. `0fca269` (Task 4 part 1): 20 synthetic copy-check pairs, the conversion tools and the live spec; SPEC-025 A1 accepted.
4. `106f1ab`: MedCPT scores in a Web Worker (SPEC-025 A2), with a fetch guard that enforces `ALLOWED_ORIGINS` inside the worker; the model pinned; the first live ranking run. It opened [ISSUE-022](../00_LOGS/ISSUE-022_medcpt-ranks-past-the-60-second-budget-and-still-shows-its-order_12122026.md): 50 papers took about 118 s and the 60 s timeout never fired, because WebAssembly blocked the main thread.
5. `8055237`: the eval-only ranking budget (SPEC-025 A3). ISSUE-022 is resolved, verified by two live runs with the worker, where the 60 s timeout worked.
6. `e690292` (Task 5 part 1): the blind rating sheet and the score scripts, and the final live run. ISSUE-023 opened (workaround).
7. `240c4e1`: SPEC-026, the OMOP publishing decision (T-031), and the MedCPT outcome row. A record.
8. `fe0f551`: the MeSH-to-OMOP builder, `scripts/build_mesh_omop.py`, writing integer concept IDs only and no names, with 23 tests on a synthetic SQLite vocabulary and a `live_db` test (AC16).
9. `b98a2a2`: the live MeSH-to-OMOP counts re-check the licence brief (SPEC-026 D3). A record.
10. `178a232`: the M3 final review fixes. I2 was fixed test-first: the builder refuses any path inside the repository other than `data/local/`, before any query or write, with 6 new tests. I1 was recorded as known limit K1 at Max's choice. 14 Minor findings were deferred.
11. `33df61c` and `c6bc439`: the tracker records for T-030 to T-032 and for the M3 gate.

**Steps run in Max's terminal.** These M3 steps ran on Max's Mac:

1. The live MedCPT ranking runs in a browser (`rank-run-2026-12-12T13-07-03Z`, `T13-58-05Z`, `T16-24-04Z` and the scored `T16-50-16Z`).
2. The blind ratings: Max rated all 127 papers in either order's top 10 ("scored", RESULT-T030-MEDCPT-20261212).
3. `make omop-file` at 15:41 EST on 2026-12-12, as `omop_agent_ro`, and its `live_db` test (1 passed).
4. Every git commit and push from `37cc51b` to `c6bc439`.

Max also made these M3 decisions: ACCEPT-SPEC-025-20261211 (with "Re-rate everything" for D8), A1, A2 and A3 (2026-12-12), DECISION-OMOP-FILE-20261212 ("A: keep it local"), KNOWN-LIMIT-SPEC-025-K1-20261212 and the sign-off.

**Data loaded.** None into a database. M3 reads the local `ohdsi_learning` vocabulary as `omop_agent_ro` on Max's machine only, and records aggregate counts: 31,110 descriptor codes, 8,072 with a valid "Maps to" and 7,978 distinct target IDs, from MeSH "2026 Release" and vocabulary "v5.0 29-AUG-26" (RESULT-T032-OMOP-COUNTS-20261212). The output file stays in the gitignored `data/local/` and is never committed or deployed. Max's blind ratings are in `eval/rank_relevance.json` (`ce9a3c4`). The SPEC-027 round loaded no data: it merged 11 new ratings, so the file holds 138 (question id, PMID, rating) entries (`d1101fe`), with no abstracts in the repository. See [Project Data Requirements](#project-data-requirements).

**Gate status and evidence.** **Signed off by Max on 2026-12-12 at about 16:03 EST:** "sign off M3 first, then MedCPT on WebGPU" (SIGNOFF-M3-20261212, with the `### GATE-M3 signed off` heading). The evidence:

- **MedCPT ranking quality:** `score-rank-2026-12-12T18-41-07Z` gives nDCG@10 0.900 for MedCPT against 0.820 for PubMed's order, +0.080 against a margin of 0.05 (better on 7 of 10 questions, tied on 2, worse on 1). Copy check: same order on 4 of 4.
- **MedCPT speed:** a median of 119,158.5 ms to rank 50 papers, against a limit of 15,000 ms, so the result is FAIL on speed and the **switch isn't shipped** (RESULT-T030-MEDCPT-20261212).
- **OMOP publishing:** the file stays local (SPEC-026, DECISION-OMOP-FILE-20261212), with no written OK from OHDSI or SNOMED International.
- **AC15** (`web/tests/rank/medcpt.test.ts`): 17 of 17. **AC16** (`tests/test_mesh_omop.py`): 23 passed at `fe0f551` and 29 after `178a232`, plus Max's `live_db` run.
- **Full suites after `178a232`:** vitest 1,256 of 1,256, tsc and eslint clean, pytest 147 passed and 1 skipped.
- **Final whole-branch review** (`057b4f6..fe0f551`): 0 Critical. I2 fixed in `178a232`. I1 recorded as known limit K1: a stalled model download never shows the fallback label, which blocks shipping the switch. 14 Minor findings deferred.
- **Issue log:** 23 entries, 10 resolved, 13 at workaround and 0 open. New since `5acc0f6`: ISSUE-021 (resolved, `b871c3a`), ISSUE-022 (resolved in `8055237`; its `commit:` field stays empty until Max gives the hash) and ISSUE-023 (workaround: the score scripts can't reach PubMed in the sandbox).
- **Public site:** deployed with the SPEC-024 search at 15:52 EST on 2026-12-12, after the `75457aa` push. The later pushes change only docs and tracker files, and their deploy runs weren't checked.
- **SPEC-027 D6, PASS** on run `rank-run-2026-12-13T00-42-31Z` (RESULT-SPEC027-MEDCPT-20261213): nDCG@10 MedCPT 0.896 against PubMed 0.806, +0.090 (needs at least +0.05, 10 questions). Median 10,665 ms for 50 papers (needs at most 15,000 ms; 4 questions had 50 papers). Copy check: same order. 0 unrated pairs. Score file: `score-rank-2026-12-13T12-21-49Z.json`.
- **Checks on HEAD:** `make check-committed: OK (b2dd1cf)`: vitest 1,336 of 1,336 in 55 files, tsc and eslint clean, pytest 152 passed and 4 skipped.
- **Tracker:** AMBER (T-019 blocked), 90.4% (66 of 73 points), 37 of 41 tasks, 4 of 6 gates, 0 DRIFT and 0 READY.

**SPEC-027: MedCPT on WebGPU (after the gate).** Max accepted [SPEC-027](../docs/specs/SPEC-027-medcpt-on-webgpu.md) right after the M3 sign-off ("approve SPEC-027, write the plan", ACCEPT-SPEC-027-20261212). It retries MedCPT on WebGPU in half precision, with a load limit, and its 11 tasks sit under M3 in the tracker.

Here are the SPEC-027 tasks, built test-first in the M3 session:

| ID | Task | Owner | Points | Status and evidence |
| -- | -- | -- | --: | -- |
| T-042 | fp16 export with a local copy check before upload (D1) | Claude | 2 | done (`1f344ca`; Max's local convert run passed all 4 copy-check queries at 16:42 EST) |
| T-043 | Load budget, timeout retry and crash recovery (D3, M7) | Claude | 2 | done (`e5e425c`) |
| T-044 | Show the switch only with a `shader-f16` WebGPU adapter (D2) | Claude | 1 | done (`8c676cb`) |
| T-045 | Scorer on WebGPU with a warm-up call; closed runtime path | Claude | 2 | done (`a5d229a`) |
| T-046 | Worker guard checks the Request and `importScripts` (M4) | Claude | 1 | done (`5d80c0d`) |
| T-047 | Summary names the order; switch survives empty filters and new questions; eval-only hooks | Claude | 2 | done (`3f857bd`) |
| T-048 | Build-output check, with amendment A1 | Claude | 1 | done (`77cfa21`; A1 in `49fdc11`; Max's public and eval builds pass the check) |
| T-049 | Live run records the GPU adapter and cold load, and asserts allowlisted origins (D5, M5) | Claude | 1 | done (code in `87fe001`; `b2dd1cf`) |
| T-050 | Rating sheet of new pairs only, and merging new ratings (D5) | Claude | 2 | done (`50d7469`) |
| T-051 | Pin the fp16 file, measure the cold load, set the budget (D1, D3) | Max | 1 | done (`b7fd7e3`, `7e69288`) |
| T-052 | Rate, score and gate (D5, D6) | Max | 2 | done (`d1101fe`; RESULT-SPEC027-MEDCPT-20261213) |

All 11 tasks are done, worth 17 of SPEC-027's 17 points. The gate in T-052 keeps the thresholds unchanged: nDCG@10 at least 0.05 above PubMed's order, and a median of at most 15 s for 50 papers after loading (SPEC-027 D6). The decision row names the passing `score-rank` result (RESULT-SPEC027-MEDCPT-20261213), and `SHOW_MEDCPT` stays `false`.

Claude Code's SPEC-027 commits after `3fa9874` are `50d7469` (T-050), `b7fd7e3` and `7e69288` (T-051) and `d1101fe` (T-052), listed in Build Steps by Date. The final whole-branch review on opus found the code ready to ship with `SHOW_MEDCPT` off: 0 Critical, 0 Important and 8 Minor.

These SPEC-027 steps ran in Max's terminal since `c6bc439`:

1. The local fp16 convert and copy check (16:42 EST), and the Hugging Face upload of `onnx/model_fp16.onnx` (commit `df98c9787f19058d557407b362beff54e608c0b0`).
2. The public and eval builds for the T-048 check. Turbopack can't bind a port in the sandbox, the ISSUE-001 cause.
3. Every git commit from `9261e82` to `b2dd1cf`.
4. The push that put `origin/main` at `1f344ca`, at about 16:44 EST.
5. Uploaded the fp16 file to the Hugging Face repo `datagodzilla/MedCPT-Cross-Encoder-ONNX`; its LFS sha256 matched the local copy-check report, and Max gave the revision pinned in `b7fd7e3`.
6. Two cold live MedCPT runs in persistent headed Chrome (Apple, metal-3 adapter): `rank-run-2026-12-13T00-20-54Z` (cold load 63,796 ms, median rank about 9.3 s) and `rank-run-2026-12-13T00-42-31Z` (cold load 70,328 ms, median rank about 8.4 s over all ranked questions). Each run had 10 of 10 questions ok, a model of 219,345,728 bytes, a passing copy check and only 4 origins reached (`eutils.ncbi.nlm.nih.gov`, `huggingface.co`, `icite.od.nih.gov`, `us.aws.cdn.hf.co`), all on `ALLOWED_ORIGINS`.
7. `npm run rank:sheet` failed in Max's terminal ("PubMed is unreachable; nothing was written") although curl reached PubMed, and the cause is still open (ISSUE-023). The sheet, 11 pairs on 4 questions, was made in the sandbox with the preload, outside the repository.
8. Rated the 11 new pairs blind.
9. `npm run build` passed, with the build-output check (M8).

Max made these decisions after the gate:

- ACCEPT-SPEC-027-20261212: "approve SPEC-027, write the plan".
- ACCEPT-SPEC-028-20261212 (about 18:11 EST): "accept SPEC-028 and write the hook test script".
- AMEND-SPEC-027-A1-20261212 (18:33 EST): "Amend D4 to asyncify". The switch build holds only `ort-wasm-simd-threaded.asyncify.*` files, and the public build carries no MedCPT worker, no `ort-wasm` file and no `/ort/`.

Max also recorded RESULT-SPEC027-MEDCPT-20261213 on 2026-12-13 at 07:39 EST: the gate passed, `SHOW_MEDCPT` stays `false`, and Max signed off SPEC-027.

The issue log gained [ISSUE-024](../00_LOGS/ISSUE-024_switch-build-check-expects-runtime-files-webgpu-never-loads_12122026.md), opened at 18:27 and closed in `49fdc11`. **It now has 24 entries: 11 resolved, 13 at workaround and 0 open.**

**Open items.** A draft OHDSI forum question on publishing the OMOP file (T-031 prep) is committed as `0f03166`. These remain:

- Shipping MedCPT needs its own decision spec, because the model import, the build-output check and the runtime copy key off the eval-build flag, not `SHOW_MEDCPT` (final-review m1). *Update 2026-12-19:* that spec is drafted as [SPEC-035](../docs/specs/SPEC-035-medcpt-ranking-ships-on-the-public-site.md), status proposed, and parked as T-069 in the new "Later" phase (`a5f857c`: `todo`, owner Max, 5 points, not started). *Update 2026-12-19 (closure):* T-069 stays parked as an accepted residual (DECISION-CLOSE-RELEASE-1-20261219).
- A non-crash scoring failure leaves the broken scorer cached until reload (m2).
- There is no download size or progress for the load of up to 300 s (m4).
- Amendment A2 has no ACCEPT row (m7).
- The deferred Minor findings: the M3 ledger lists 13 deferred, plus M14, which was already resolved, so the "14" above counts M14 too. SPEC-027 D4 took in M1 to M8 and M12. The M3 and SPEC-027 ledgers were deleted after Max signed off SPEC-027 on 2026-12-13, so M9, M10, M11 and M13, with m1 to m7, are now recorded only in `00_PROJECT_STATUS/PROJECT_STATUS_12132026.md` and need a tracked home. (Since `b907a46`, the deferred minor findings are in one list, `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`, with 30 rows and 28 open, and T-053 triages them; see [M4 Admin](#m4-admin).)
- ISSUE-022's `commit:` field is empty until Max gives the hash.
- SPEC-028's open questions: whether `git stash push` is over-blocked; whether to block `create_branch`, `create_pull_request` and `create_repository`; and whether the hook test runs in CI.
- A written OK from OHDSI or SNOMED International would reopen the OMOP file with a new decision spec.

## M4 Admin

**Goal and gate criteria.** The `/admin` page, live search evals and deploy history; the gate requires AC17 and AC18, and the privacy notice checked against the site's real requests.

**Tasks.** All 5 items including the gate are done, 9 of 9 points, 100%. T-040, T-041 and M4.G are done (recorded in `cbb7543` with evidence), T-054 (SPEC-030, 3 points) was added as done in `cbb7543`, and T-053 (1 point) was recorded done on Max's word in `e1effa9`:

- SPEC-029, the admin page from committed results, is accepted (decisions.md row ACCEPT-SPEC-029-20261213), with the M4 build plan `docs/superpowers/plans/M4_BUILD_PLAN_12132026.md` and its 7 tasks (`f9c6bd1`).
- Task 5, the `/admin` page and its footer link, is committed (`322dc14`).
- Task 6 (privacy notice host test, `c71b60e`) and the final whole-branch review (fixes `c357e21`) are done; Max ran the gate (Task 7) and signed off.
- T-053, the triage of the deferred minor findings, was added in `b907a46`, which raised M4 from 5 to 6 points.

**Tools installed or used.** These are the M4 tools so far:

- tsx scripts for the weekly search run and the LangSmith upload (`eval:search:weekly`, `eval:search:upload`).
- A GitHub Actions weekly workflow, `.github/workflows/search-eval.yml`, the only workflow that reads the repository secret `LANGSMITH_API_KEY`, in its one upload step.
- The LangSmith upload of the search score.
- Playwright browser test `web/e2e/privacy-requests.spec.ts` that records every host the page contacts (SPEC-029 D17).

**Build steps by Claude Code.** Max committed each of these:

- **Task 1 (`5d4fbfb`, T-040):** the weekly search run and the LangSmith search upload, in `web/scripts/search-weekly.ts` and `search-upload.ts` with tests, plus the package.json scripts `eval:search:weekly` and `eval:search:upload`.
- **Task 2 (`d3f1336`, T-040):** the weekly live search workflow `.github/workflows/search-eval.yml` (new, 44 lines) with one keyed upload step (SPEC-029 D1, D3, D5, D8); `ci.yml` gains `fetch-depth: 0`.
- **Task 3 (`647744e`, T-041):** the eval results loader with public fields only, in `web/lib/admin/results.ts`, `git.ts` and `types.ts`, with synthetic fixtures and tests (SPEC-029 D9 to D13).
- **Task 4 (`56985d5`, T-041):** build info, the CI run link and the deploy history, in `web/lib/admin/build-info.ts`, `deploys.ts` and `eval/deploys.json`, with tests (SPEC-029 D14, D15).
- **Task 5 (`322dc14`, 2026-12-13 10:32, T-041 part 3):** the static `/admin` page (`web/app/admin/page.tsx`, a server component), the components `web/components/admin/section-card.tsx` and `info-cards.tsx`, the pure view model `web/lib/admin/view.ts` (all copy and verdict rules), the footer link "Eval scores and deploys" in `web/app/page.tsx`, 19 unit tests in `web/tests/admin/view.test.ts` plus 1 regression test (an off tag keeps "MedCPT" as written), browser tests in `web/e2e/admin.spec.ts`, and `/admin` added to `web/e2e/notice.spec.ts`. 8 files, 640 insertions. Task review: spec compliant, 0 Critical, 0 Important, 7 Minor; 2 fixed before the commit (the off-tag product name, and the checks browser test made able to fail) and 5 logged for T-053. Vitest 1,422 of 1,422 in 62 files; type check and lint clean.
- **ISSUE-025 fix (`fc84cb8`, 11:04):** `scripts/check_committed.sh` makes its clean copy as a shared clone at HEAD instead of an archive, so the two admin tests that read git history run; regression test in `tests/test_check_committed.py`; ISSUE-025 entry and index row. 4 files, 170 insertions.
- **Task 6 (`c71b60e`, 11:15):** `web/e2e/privacy-requests.spec.ts`, the privacy notice names every host the page contacts (SPEC-029 D17); `web/playwright.config.ts` adjusted. 2 files, 74 insertions.
- **M4 final-review fixes (`c357e21`, 11:32):** one batched git lookup for the adding commit (2.7 s to 0.16 s), a failed weekly run keeps its file, wider workflow guards in `search-eval.yml` and `web/tests/workflows.test.ts`, the upload prints its count. 9 files, 247 insertions.
- **Deferred minors (`a0eb63f`, 11:51):** M4's minors moved from the build ledger into `DEFERRED_MINORS_12132026.md`; final-review fixes closed.
- **SPEC-030 spec and plan (`ee51f03`, 12:53):** SPEC-030 and `docs/superpowers/plans/SPEC030_BUILD_PLAN_12132026.md`, accepted by Max (ACCEPT-SPEC-030-20261213). 3 files, 321 insertions.
- **SPEC-030 code (`c6ac5ba`, 14:24, T-054):** 30 files, 1,621 insertions. `SHOW_ANSWER_METRICS` and `answerMetricsShown()`; findings read per quote; a summary written by code from fixed templates; score chips and a score table; `PAGE_SIZE = 10` with a pager top and bottom (the bottom pager returns focus to the top); floating scroll buttons; three example questions (`EXAMPLE_QUESTIONS`) below the submit button. The live harnesses count PMIDs across every results page. Six tasks, each passing spec and quality review (Tasks 3 to 5 after fix rounds); the whole-branch review found 1 Critical, 2 Important and 5 Minor, all fixed in one wave and confirmed by a re-review. vitest 1,497 in 67 files, tsc 0.

**Steps run in Max's terminal.** Max accepted SPEC-029 and committed all nine commits from `e7b7a2d` to `b907a46`.

- Max committed `322dc14` and pushed `b907a46` and `322dc14`. The first push attempt of `b907a46` did not reach GitHub; the second did.
- Max ran `build:e2e`, `e2e` and `check_committed.sh` before committing `c6ac5ba`, and all passed.
- Max committed `c6ac5ba`, `116f602` and `cbb7543` from hash-checked commit scripts. The first attempts at the `116f602` and `cbb7543` commits didn't land; the re-runs did.
- Max pushed `116f602`. The first push attempt didn't reach GitHub; the second did.
- Max reviewed AC14 on the answers-eval build (0 wrong values).
- The weekly workflow was started by hand once (run 49144866757, 13:08 EST). Its score file listed 6 unrated top-5 papers; Max rated them and the re-score passed (`58e633f`). Whether `LANGSMITH_API_KEY` is set and that run uploaded isn't recorded here.

**Data loaded.** None. The fixtures are synthetic, dated 2030.

**Gate status and evidence.** Signed off by Max, SIGNOFF-M4-20261213 (12:58 EST). Here is the record:

- AC18 and the privacy-notice tests re-run at `c6ac5ba`: 2 files, 77 tests passed (14:24 EST).
- AC17 (`web/e2e/admin.spec.ts`) run on Max's machine.
- CI run 49127819282 on `b907a46` passed python, web and deploy.
- CI run 49129556076 on `322dc14` passed python, web (lint, type check, unit tests, three site builds, browser tests including the new `/admin` tests) and deploy, which finished 2026-12-13 15:47 UTC.
- The weekly workflow "Search eval (weekly)" is registered and active on GitHub and did not run on push, by design (SPEC-029 D1).
- First weekly run 49144866757 (started by hand, 2026-12-13 18:08 UTC): 10 of 10 questions returned, 0 failed; 6 top-5 papers unrated, so the score was incomplete. Re-score at 21:37 UTC after Max's ratings: 10 of 10 with a relevant paper in the top 5 (target at least 8 of 10), complete and passing (`eval/results/score-search-2026-12-13T21-37-51Z-rescore.json`, `58e633f`).
- SPEC-030: signed off (SIGNOFF-SPEC-030-20261213); the deploy of `116f602` passed (Max's report).

**Open items.** Updated at `d83ba10` (T-053 is done; ISSUE-027 is open again, see below):

- The first scheduled Monday run (cron `0 6 * * 1`, 2026-12-14 06:00 UTC) is still open. Done: the ISSUE-027 missing-key warning, now a `::warning` and a job-summary line on the run (AMEND-SPEC-029-A1-20261213, `57bba6d`). ISSUE-027 was reopened (`a665440`), because the key was a repository variable, which `secrets.LANGSMITH_API_KEY` can't read, and closed again (`63c855e`): Max added the secret, and run 49443660058's upload step logged "Uploaded 10 examples". Still to do: delete the repository variable and consider rotating the key.
- Done: weekly run 2's score artifact. Max rated 5 top-5 papers (4 rated 0, 1 rated 2), and the re-score returned 10 of 10 with 10 of 10 hit at 5, complete and passing (SPEC-029 D5, `79ccb77`).
- SPEC-030 follow-ups: done, SPEC-030's "What I learned", Max's chosen paragraphs (`4e8366f`). The answer-flow diagram and the user manual are done (`aadde64`); S30-T4d, the MedCPT reorder jumps to page 1, stays on the deferred list.
- The deploy history in `eval/deploys.json` lists releases only (14 lines), although every push to main deploys (SPEC-029 D15, by design). Which later deploys to list stays Max's call.
- Done: the `commit:` field in ISSUE-022 and ISSUE-025 (`57bba6d`).
- Done: SPEC-017 closed (CLOSE-SPEC-017-20261213) and SPEC-028's questions settled, today's hook behaviour stands (SETTLE-SPEC-028-QUESTIONS-20261213), both in `57bba6d`.

## M5 Metrics (New Approach)

**Goal and gate criteria.** The tracker phase "Metrics (new approach)", with the gate "M5 exit gate". SPEC-013 D3 moved T-019, the metrics gate, here from M1. The thresholds are unchanged (precision ≥ 0.95, recall ≥ 0.70), and metrics resume only through a new approach spec on a fresh set (D5). That approach spec is SPEC-031, accepted on 2026-12-14 (ACCEPT-SPEC-031-20261214): code lists every number, the pinned browser model only labels candidate IDs with one of six kinds, and code checks each label and takes the value from the text. The gate runs on the fourth test set (`eval/metric_test4_pmids.json`, SPEC-031 D6), with the thresholds unchanged. On 2026-12-15, SPEC-031's development runs missed its D5 bar after two prompt changes, and Max stopped them (DEV-STOP-SPEC-031-20261215). SPEC-033 replaced it the same day (ACCEPT-SPEC-033-20261215): code still lists every number, and one L2-regularised logistic regression per kind, trained in Max's terminal, picks which to keep. The gate thresholds and test4 are unchanged. The development bar keeps its numbers (precision ≥ 0.97, recall ≥ 0.75) but is now held out: each development set is scored by a scorer trained on the other two. On 2026-12-16, SPEC-033's first held-out run missed that bar, Max stopped it (DEV-STOP-SPEC-033-20261216), and SPEC-034 (ACCEPT-SPEC-034-20261216) closed the gate as not passed, with two ways to reopen parked.

**Tasks.** 7 of 9 points, 78%. T-055 to T-060 were added as todo in `687102b`. `d8323ff` recorded T-055, T-056 and T-057 done, `656ab8e` added T-061 to T-067, and `50bbe2e` recorded T-059 done and removed T-058 and T-060 as superseded by T-066 and T-067 (DECISION-SPEC-031-TRACKER-TASKS-20261215). T-061 was recorded done at 02:36 EST on 2026-12-16 with Max's approval, and `bd39b6d` committed it at 05:36. `565eeba` recorded T-062 done with `7f7f68d` (Max approved at about 08:00 EST). `fa0cbe5` removed T-063 to T-067 as superseded (SPEC-034 D2) and added T-068, the test-hook fix (SPEC-034 D4), and `880d7ee` recorded T-068 done with `b43247c`. T-019 is closed as not passed (SPEC-034 D1) and stays `blocked`. `f707320` (another session) changed T-019's evidence to name ACCEPT-SPEC-034-20261216, which made the closed gate show READY; `ae405aa` removed T-019's evidence, with a history entry, so it stays `blocked` and the tracker shows 0 READY.

Here are the M5 tasks from the tracker at `ae405aa`, as refreshed for the 09:21 EST status on 2026-12-16 (no row changed since `880d7ee`):

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-019 | M1-metrics gate on the fourth test set (`eval/metric_test4_pmids.json`), labelled blind by Max; closed as not passed (SPEC-034 D1) | Max | 2 | blocked (closed as not passed) |
| T-055 | SPEC-031 build: plan Tasks 2 to 4 (model labels, code-checked values) | Claude | 1 | done |
| T-056 | SPEC-031 build: plan Task 5 | Claude | 1 | done |
| T-057 | SPEC-031 build: plan Task 6 | Claude | 1 | done |
| T-059 | SPEC-031 development runs | Max and Claude | 1 | done |
| T-061 | SPEC-033 build: plan Tasks 1 to 4 (number forms, features, scorer rules, scorer bundle) | Claude | 1 | done: evidence `656ab8e`, `6fed14e`, `c2cf8fa`, `8e913bb` (committed in `bd39b6d`) |
| T-062 | SPEC-033 training script | Claude | 1 | done: evidence `7f7f68d` (recorded in `565eeba`) |
| T-068 | Test-model hooks stay out of the public bundle (SPEC-034 D4; was M5 plan Task 8 Step 6) | Claude | 1 | done: evidence `b43247c` (recorded in `880d7ee`) |

T-058 (SPEC-031 D6 test4 labels) and T-060 (SPEC-031 D7 gate) are no longer in the tracker. Nor are T-063 to T-067 (SPEC-033's `score:metrics` scorer, development runs, metrics on the page, test4 blind labels and the gate run): SPEC-034 D2 removed them as superseded in `fa0cbe5`, and they can be re-added from git history if metrics reopen. At the 04:33 sync, two notes in the tracker were stale:

- T-062 ("SPEC-033 training script") was todo, though plan Task 5, the training script, was committed (`7f7f68d`) and its review had passed. `565eeba` recorded it done with that evidence.
- The T-061 edit was in the working tree only, one point ahead of `16a23bd`. `bd39b6d` committed it.

No tracker note is stale at `6eb9c8a`. At `880d7ee`, T-019's next action reads "None in this release. Parked (ISSUE-032)", which settles the 08:19 notes on T-063 to T-067 and T-019. At `ae405aa`, T-019 carries no evidence, so the tracker no longer lists it as READY.

The 21:15 note (T-061 still todo) is fixed by that edit. The earlier stale notes (T-055, T-056 and T-057 evidence, T-019's title, and where Task 7W is recorded) were fixed in `d8323ff`. Task 7W is recorded under T-056.

**Tools installed or used.** No new packages. The pinned browser model (WebLLM) is reused for labelling, called once per paper with a closed-choice schema (`generate()` takes an optional schema, `4c2e266`). Since `820da3f`, no packages, tools, environment keys or Makefile targets were added or changed. SPEC-033's scorer needs no model; its training command, `npm run train:metric-scorer` (Max's terminal), comes in plan Task 5, which isn't built yet. Since `c2cf8fa`, one change: `web/package.json` gains the `train:metric-scorer` script (`tsx scripts/train-metric-scorer.ts`) in `7f7f68d`, so plan Task 5 is now built. No packages, environment keys or Makefile targets were added or changed. Since `16a23bd`, nothing changed: no packages, tools, environment keys, data sources, Makefile targets, `package.json` scripts, `.env.example` entries or workflows. `npm run train:metric-scorer` was run, not changed. Since `6eb9c8a`, no packages, environment keys, data sources, Makefile targets or workflows were added. `b43247c` changes the build only: `web/package.json`'s `build` script gains a fourth post-build step and is now `next build && node scripts/csp-first.mjs && node scripts/check-medcpt-output.mjs out && node scripts/check-no-test-hooks.mjs out`, the check itself is the new `web/scripts/check-no-test-hooks.mjs`, and `web/next.config.ts` always defines five test flags as an empty string unless a test build sets them: `NEXT_PUBLIC_TEST_FAKE_MODEL`, `NEXT_PUBLIC_TEST_SHOW_ANSWER`, `NEXT_PUBLIC_TEST_SHOW_METRICS`, `NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S` and `NEXT_PUBLIC_ANSWER_EVAL_HOOK`. Since `880d7ee`, no packages, environment keys, data sources, Makefile targets, `package.json` scripts or workflows were added. `8f6a959` changes the matrix generator `scripts/traceability_matrix.py` and its tests, and `.gitignore` gains two rules: LinkedIn post drafts (`d8cac88`) and the 2026-12-13 weekly search raw result (`695c82b`).

**Build steps by Claude Code.** Max committed each of these:

- **Plan (`e953205`, 19:39):** SPEC-031 accepted and the M5 build plan `docs/superpowers/plans/M5_BUILD_PLAN_12142026.md`, 8 tasks.
- **Task 1 (`687102b`, 19:59):** a test that the test-set picker keeps out all development PMIDs (AC6); T-055 to T-060 added to the tracker as todo, and T-019 resumes at T-060.
- **Task 2 (`6cade92`, 19:59, T-055):** `listCandidates` in `web/lib/evidence/candidates.ts`. Every number in a sentence becomes a candidate with an ID, its exact text, value, interval and duration word; percentages, p-values, years and citation brackets are skipped (SPEC-031 D1).
- **Task 3 (`4c2e266`, 20:26, T-055):** the closed-choice label request and its parser in `web/lib/evidence/label-prompt.ts`. `LABEL_SCHEMA` sets the choices, and `parseLabels` keeps only `{id, kind}` (SPEC-031 D2).
- **Task 4 (`d83ba10`, 20:34, T-055):** `labelMetrics`, one label call per paper with every label checked: `auc` in [0, 1]; `or`, `hr` and `rr` above 0 and inside any interval; `n` a whole number ≥ 1; `follow_up` only with a duration word. The value and interval always come from the candidate, and dropped labels are listed with reasons. `METRIC_LABEL_TIMEOUT_S` is `null` until set (SPEC-031 D3, D9).
- **Task 5 (`3280e10`, 20:51, T-056):** the cards and comparison table take metrics only from `labelMetrics`, for the visible page, after the visitor loads the model, and only while a label timeout exists (none in the public build) (SPEC-031 D4, D10). One shared model serves the answer panel and the cards (`web/lib/answer/shared-model.ts`), and its calls run one at a time. `use-page-metrics.ts` labels one paper at a time, and a page change aborts the old run. `generate()` gains `onStart`, so the label timeout counts run time only (review fix, ruling T5-R8). 22 files; the review passed after one fix round, Max ran the browser tests (passed), and the built site has no `__loadSharedModel`.
- **Task 6 (`680ca42`, 21:04 EST):** the live metric run and `score:metrics --found` (1,620 tests). The first review found 2 Important issues: the eval hook could ship in the public build, and the test-4 guard was untested. Fix round 1 (1,630 tests) passed re-review. Max built the site and checked that the public `out/` has no `__papergraphMetricsEval` (ledger). 20 files.
- **Task 7W (`45c7106`, 2026-12-15 08:03, M5 session):** inserted before Task 8 (DECISION-METRICS-WAITING-TEXT-20261214). The cards and comparison table say which state each paper's metrics are in: "Metrics need a browser with WebGPU", "Load the model to see metrics", "Reading the numbers…", "Couldn't read the numbers", or "Not stated in the abstract" only when the paper was labelled and nothing passed the checks. Display only: labelling, checks, scoring and the gate are unchanged, and `SHOW_METRICS` stays `false`. Two reviews approved it with 0 Critical or Important findings; 1,650 tests. CI run 49546688660 passed.
- **ISSUE-029 (`820da3f`, 2026-12-15 08:05, M5 session):** owner commands run from the wrong folder made three commits need a rerun on 2026-12-14. Logged at `workaround`: run owner commands with the project-root prefix in a second terminal tab.
- **SPEC-032 record (`2b91d24`, 20:29):** the summary-check and replay code is kept as the record of the failed offline replay and isn't wired into the site.
- **Tracker record (`d8323ff`, 2026-12-15 20:23, project-tracker agent):** T-055 (`6cade92`, `4c2e266`, `d83ba10`), T-056 (`3280e10`, `45c7106`) and T-057 (`680ca42`) recorded done, and T-019's title names the fourth test set. Task 7W is recorded under T-056.
- **ISSUE-030 fix (`5b3ee84`, 20:54, M5 session):** ISSUE-030 set to `workaround`, because the failure was transient: the model loaded on the next three runs. `ModelError` now keeps WebLLM's error (`web/lib/answer/model.ts`, `metrics-eval-hook.tsx` and their tests), and the page never shows it.
- **SPEC-031 prompt changes (`f7ff0e7`, 20:54, M5 session):** change 1 marks candidates with short IDs, c1, c2 and so on (DECISION-METRICS-PROMPT-CHANGE-1-20261215), and change 2 adds stricter labelling rules (DECISION-METRICS-PROMPT-CHANGE-2-20261215). `label-prompt.ts`, `label-metrics.ts` and their tests.
- **Development results and DEV-STOP (`5299076`, 20:55, M5 session):** the development runs for the original prompt, change 1 and change 2, with their scores. The `metrics-found-*` files hold only PMID, kind, value and unit, beside the `score-metrics-*` files. The commit also records DEV-STOP-SPEC-031-20261215 and ACCEPT-SPEC-033-20261215. 23 files.
- **SPEC-033 plan Task 1 (`656ab8e`, 20:55, T-061):** `listCandidates` reads space-grouped numbers and `million`/`billion` (SPEC-033 D1). The same commit adds the SPEC-033 spec, the build plan `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (9 tasks) and T-061 to T-067 in `tasks.yaml`. Review Approved, 0 Critical or Important; 1,663 tests.
- **Task 2 (`6fed14e`, 21:06, T-061):** `web/lib/evidence/metric-features.ts`, 44 binary features per candidate: cue distance per kind, the word after, shape and pattern families (SPEC-033 D2). Review Approved, 0 Critical or Important; 1,674 tests.
- **Tracker decision (`50bbe2e`, 21:06):** DECISION-SPEC-031-TRACKER-TASKS-20261215, approved by Max at 21:04 EST. T-059 done (`f7ff0e7`, `5299076`), and T-058 and T-060 removed as superseded by T-066 and T-067. Plan Task 8 gains Step 6, the hook-leak fix: `__loadSharedModel` and `createScriptedModel` ship inert in the public bundle, and Step 6 adds a post-build check on `out/` and a literal-guarded dynamic import. Tracker 45 of 56 tasks → 46 of 54.
- **Task 3 (`c2cf8fa`, 21:13, T-061):** `web/lib/evidence/train-metric-scorer.ts`, a deterministic L2-regularised logistic regression per kind, fitted by batch gradient descent, with each threshold set from out-of-fold scores (SPEC-033 D3, D4). Review Approved on Opus, because its threshold logic decides the gate; 0 Critical or Important; 1,682 tests.
- **Task 4 (`8e913bb`, 21:21, T-061):** `pickMetrics` in a browser-safe `web/lib/evidence/metric-scorer.ts`, with a test that pins it to import no Node module. The SPEC-031 checks moved into `metric-checks.ts`, a Node-only weights hash went into `metric-scorer-hash.ts`, and placeholder weights into `metric-scorer-weights.json` (SPEC-033 D4). A picked kind that fails its check drops the candidate, with no fallback to the next kind. Review Approved, 0 Critical or Important; 1,698 tests in 82 files. 8 files.
- **Progress sync (`4a9f17b`, 2026-12-16 00:44):** the 21:15 sync record at `c2cf8fa`: status file, milestone images, documentation, this log (marker `c2cf8fa`), architecture spec, matrix, hub and dashboard. 15 files. Its CI run, 49728997556, failed at the unit tests (ISSUE-031).
- **ISSUE-031 opened (`27f1a0b`, 00:50):** the CI web job failed at step 7, "Unit tests": `train-metric-scorer.test.ts:101`, "sets each threshold from out-of-fold scores", timed out at 5,000 ms. The test trained the scorer 22 times and took 2,389 ms locally; this push was the first time CI ran it.
- **ISSUE-031 fix (`5b06c3d`, 00:55):** the test trains once per fold (`foldModels`), making 6 `trainScorer` calls instead of 22, and the lone-paper check reuses its fold's model. Every assertion, the `PRECISION_FLOOR` rule and the `toBeCloseTo(…, 5)` tolerance are unchanged, and `testTimeout` isn't touched. Locally the test dropped from 2,389 ms to 662 ms.
- **Task 5 (`7f7f68d`, 00:55):** `web/scripts/train-metric-scorer.ts` and `web/lib/train-run.ts`. `npm run train:metric-scorer` trains on the 90 development abstracts, writes the weights, and scores each development set with a scorer trained on the other two, writing `train-metrics-heldout-<set>-<stamp>.json` (SPEC-033 D3, D5). The Opus review found 1 Important issue: the plan's name, `score-metrics-heldout-*`, matched the `/admin` loader's prefix, and a null precision or recall would have broken the site build. The files were renamed, a test that calls the real loader pins it, and the re-review passed; 1,712 tests in 83 files. 5 files.
- **ISSUE-031 resolved (`6f0f127`, 00:57):** status `resolved`, commit `5b06c3d`. Its CI line cited a pass that hadn't run yet.
- **ISSUE-031 correction (`16a23bd`, 02:29):** the first push of `5b06c3d` didn't reach GitHub. The real pass is CI run 49731534477 on `6f0f127` (deploy 06:07:09 UTC).
- **Tracker record (`bd39b6d`, 05:36):** T-061 recorded done with `656ab8e`, `6fed14e`, `c2cf8fa` and `8e913bb`, the edit Max approved at 02:36.
- **Progress sync (`35bb064`, 05:40):** the 04:33 sync record at `16a23bd`: status, images, documentation, this log (marker `16a23bd`), architecture spec, matrix and hub. CI run 49777373686 passed (python, web and deploy).
- **Tracker record (`565eeba`, 08:01, project-tracker agent):** T-062 recorded done with `7f7f68d` (plan Task 5, the training script), after Max approved at about 08:00 EST. Tracker 81 of 88 points.
- **DEV-STOP record (`fa3bae0`, 08:10):** DEV-STOP-SPEC-033-20261216 in `00_PROJECT_TRACKER/decisions.md`, and the six held-out result files from Max's two runs, `eval/results/train-metrics-heldout-<dev1|dev2|dev3>-2026-12-16T12-58-21Z.json` and `…T13-02-12Z.json`. The two runs match apart from the date, because training is deterministic.
- **Weights record (`6eb9c8a`, 08:11, M5 session):** the trained weights are kept as a record in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (sha256 `33612f71…`). `web/lib/evidence/metric-scorer-weights.json` stays the placeholder (all thresholds null), so the two placeholder tests still pass. `check_committed.sh` at `6eb9c8a`: vitest 1,712 of 1,712 in 83 files, tsc and eslint clean, pytest 152 passed, 5 skipped, 1 deselected.

On 2026-12-16, Claude Code committed these three in the session that wrote them, and Max pushed them:

- **SPEC-034 record (`fa0cbe5`, 08:42):** SPEC-034 accepted (ACCEPT-SPEC-034-20261216) in `docs/specs/` and `00_PROJECT_TRACKER/decisions.md`. ISSUE-032 opened at `workaround`, with its row in `00_LOGS/README.md`. The lessons pages gain it under "Parked for a Later Date", and the coach project map is updated. In `tasks.yaml`, T-019 gets its closed-as-not-passed note, T-063 to T-067 are removed (SPEC-034 D2), and T-068 is added. 8 files.
- **T-068 fix (`b43247c`, 08:42):** SPEC-034 D4, formerly M5 plan Task 8 Step 6. `web/next.config.ts` always defines the five test flags as an empty string unless a test build sets them, so every guard on them folds away in the public build. `web/lib/answer/shared-model.ts` loads the scripted test model only through a dynamic import inside the literal `NEXT_PUBLIC_TEST_FAKE_MODEL` check. The new post-build step `web/scripts/check-no-test-hooks.mjs` is appended to the `build` script in `web/package.json`. 17 new tests in `web/tests/answer/shared-model-hooks.test.ts`; vitest 1,729 of 1,729, tsc and eslint clean. The four pre-fix test-build folders failed the new check, as expected. 7 files.
- **Tracker record (`880d7ee`, 08:47):** T-068 recorded done with `b43247c`, after Max's `npm run build:e2e` passed. 1 file.

Later on 2026-12-16, Claude Code committed these eight, three of them in other sessions, and Max pushed them:

- **T-019 evidence (`f707320`, 08:52, another session):** T-019's evidence names ACCEPT-SPEC-034-20261216 instead of `GATE-M5-METRICS-PASS`, a pass row that never existed. 1 line in `tasks.yaml`. With passing evidence on a closed gate, the tracker showed T-019 as READY, which `ae405aa` fixed.
- **Progress sync (`63b6659`, 09:00):** the 08:19 and 08:48 sync records: status files, milestone images, documentation, this log (marker `880d7ee`), README, architecture spec, matrix, hub, dashboard and tracker. The 08:19 files are kept as the dated record. 21 files.
- **Log note (`0e9076d`, 09:04):** this log records that `f707320` is on GitHub `main`, and the hub is regenerated. 2 files.
- **Matrix fix (`8f6a959`, 09:07):** the traceability matrix shows a gate closed as not passed (or "Gate failed") in red, not "In progress", and `status_from_state` ignores bold marks. `scripts/traceability_matrix.py`, 6 new tests, and the matrix and hub regenerated; pytest 162 passed, 1 skipped.
- **Marketing ignore rule (`d8cac88`, 09:09, marketing session):** LinkedIn post drafts stay out of the repository: `.gitignore` ignores `/marketing/blog/LINKEDIN_POST_*.md`, and `marketing/blog/README.md` lists the draft as gitignored.
- **Live check record (`c891c87`, 09:09):** the 09:07 live bundle check, recorded in this log and the hub.
- **Eval ignore rule (`695c82b`, 09:12, another session):** `.gitignore` keeps weekly run 49176218032's raw search result, `eval/results/score-search-2026-12-13T23-03-38Z.json`, local on purpose, as decided in `79ccb77`. Its rated re-score is committed.
- **Tracker correction (`ae405aa`, 09:18):** T-019's evidence is removed, so the closed gate no longer shows READY; its status stays `blocked`, and a history entry in `tasks.yaml` says why. A dated correction under DEV-STOP-SPEC-033-20261216 in `decisions.md` fixes the run order: `12-58-21Z` is the first run and `13-02-12Z` the second, and the numbers are unchanged. Dashboard, matrix and hub regenerated; pytest 162 passed, 1 skipped.

**Steps run in Max's terminal.** Max accepted SPEC-013 (ACCEPT-SPEC-013-20261208), chose to add the evidence entry `decision:GATE-M5-METRICS-PASS` to T-019, and parked the M5 approach spec until after M4. On 2026-12-14 and 2026-12-15, Max did these:

- Accepted SPEC-031 (ACCEPT-SPEC-031-20261214, 19:29) and SPEC-032 for an offline replay (ACCEPT-SPEC-032-20261214, 19:32).
- Ran the picker and froze test set 4's PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214, 20:03).
- Chose Option D for SPEC-032 after the replay failed (CLOSE-SPEC-032-20261214): 5 of 27 unsupported sentences passed against a bar of 0, and 22 of 30 supported sentences passed against a bar of at least 15. The summary written by code stays.
- Chose, on 2026-12-14 at 21:14 EST, to "add the waiting text before Task 8" (DECISION-METRICS-WAITING-TEXT-20261214), and asked for the WebGPU state.
- Committed Task 7W (`45c7106`) and ISSUE-029 (`820da3f`) on 2026-12-15, and pushed `45c7106`. `820da3f` wasn't pushed at 08:07 EST.
- Approved SPEC-031 prompt change 1 at 08:36 EST ("yes, run dev2 and dev3 first, then short IDs") and change 2 ("write prompt change 2"), and ran the live development runs and their scoring for the original prompt and both changes (`5299076`).
- Stopped under SPEC-031 D5 ("Stop per D5") rather than spend change 3 (DEV-STOP-SPEC-031-20261215), then accepted SPEC-033 ("accept SPEC-033, write the M5 build plan", ACCEPT-SPEC-033-20261215).
- Approved DECISION-SPEC-031-TRACKER-TASKS-20261215 at 21:04 EST ("Yes, apply it" and "Yes, in Task 8").
- Deleted the `LANGSMITH_API_KEY` repository variable and re-added the Actions secret; search eval run 49693783356 then passed.
- Committed `8a9ae33` to `c2cf8fa`, and pushed up to `656ab8e`. `6fed14e`, `50bbe2e` and `c2cf8fa` weren't pushed at 21:15 EST.

Task 7's Step 1, the three live metric runs and their scoring, is Max's terminal step and is stalled: the first live run (dev1, 2026-12-14) stopped at 21:29 EST with `ModelError: load_failed` and wrote no results file (ISSUE-030, open, not committed). No `eval/results/metrics-found-*` file exists.

That stall cleared on 2026-12-15: ISSUE-030 proved transient (the model loaded on the next three runs), and the development runs wrote their `metrics-found-*` and `score-metrics-*` files, committed in `5299076`.

On 2026-12-16, Max did these:

- Committed `4a9f17b` to `16a23bd` (and `8e913bb` at 21:21 on 2026-12-15), and pushed three times. Each push needed a second try (ISSUE-029); GitHub `main` was then at `16a23bd`.
- Approved fix option 1 for ISSUE-031, training once per fold, over a per-test timeout and a raised global `testTimeout`.
- Approved recording T-061 done (02:36 EST). `bd39b6d` committed the edit at 05:36.
- Started `npm run train:metric-scorer`, the first scored held-out run. It had produced no held-out output by 04:33; the scored results come from the two runs below.
- Committed `bd39b6d` to `6eb9c8a` (05:36 to 08:11). The first pushes of `565eeba` and `fa3bae0` missed (ISSUE-029), and the second tries landed; GitHub `main` was then at `6eb9c8a`.
- Ran `npm run train:metric-scorer` at 07:58 EST (12:58Z) and again at 08:02 EST (13:02Z). Both exited 1 because the bar was missed, and their results are identical apart from the date.
- Approved recording T-062 done at about 08:00 EST.
- Stopped M5 under SPEC-033 D5 at 08:05 EST ("Stop now under D5"), DEV-STOP-SPEC-033-20261216, without spending a change.
- Accepted SPEC-034 (ACCEPT-SPEC-034-20261216), which closes the metrics gate as not passed and parks two ways to reopen.
- Ran `npm run build:e2e` after `b43247c`. It passed with the new `check-no-test-hooks` step ("build passed").
- Pushed `fa0cbe5`, `b43247c` and `880d7ee`. The first attempt didn't reach GitHub and the second did (ISSUE-029). GitHub `main` is at `880d7ee`, verified on 2026-12-16 through the GitHub connector.
- Pushed `f707320` to `ae405aa` from the terminal after each commit group, and checked GitHub `main` after each. Every push landed, and `main` is at `ae405aa`, verified through the GitHub connector. CI for these commits isn't recorded.

**Data loaded.** SPEC-013 D7 made the third set a development set, so the new approach needed a fresh set (D5). The fourth set's list, `eval/metric_test4_pmids.json`, is frozen: 30 PMIDs, none of the 90 development PMIDs, sha256 `cab64f47784f3d4e5602f00bce94db59e4e53a9766f4d8a7dce85f37b3978c8c` (`a6ae418`). Its labels aren't written yet; `eval/metric_labels_test4.json` doesn't exist. Under SPEC-033 the blind labels were T-066 (replacing T-058), and the freeze of the PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214) still stands. SPEC-033's scorer is trained in Max's terminal on the 90 development abstracts, in three sets of 30; the weights are committed, but no abstract text is saved. At `16a23bd`, no weights were trained yet, no `train-metrics-heldout-*` file exists yet, and the committed `web/lib/evidence/metric-scorer-weights.json` holds the placeholder weights from `8e913bb`. The training run writes the trained weights and the three held-out files.

At `6eb9c8a`, the six held-out files from Max's two runs are committed (`fa3bae0`), and the trained weights are kept as a record in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (sha256 `33612f71…`, `6eb9c8a`). The app's `web/lib/evidence/metric-scorer-weights.json` stays the placeholder, with all thresholds null. Test4's labels still aren't written, and its PMID list hasn't been seen.

At `880d7ee`, no data was loaded. Under SPEC-034 D1, test4 isn't labelled in this release (T-066 was removed by D2), and its PMID list stays frozen and unseen, so a later gate can still use it.

**Gate status and evidence.** The M5 exit gate never ran. Under SPEC-033 it was to run once in plan Task 9 (T-067, then T-019), with the thresholds unchanged: precision ≥ 0.95 and recall ≥ 0.70 on test4 (sha256 `cab64f47…`, frozen in `a6ae418`). It was to run only after every development set reached precision ≥ 0.97 and recall ≥ 0.75, held out: each set scored by a scorer trained on the other two, with at most three changes after the first scored held-out run. SPEC-031's gate (T-060) never ran, because its development runs missed the same bar. At `16a23bd` this was unchanged, and no gate run was pending: the gate still needed Task 6, Task 7's development runs passing their bar, Task 8 and Max's blind labels (T-066).

Here are SPEC-031's scored development runs (precision / recall), from DEV-STOP-SPEC-031-20261215:

| Prompt | dev1 | dev2 | dev3 |
| -- | -- | -- | -- |
| Original | 0.667 / 0.017 | 0.409 / 0.071 | 0.273 / 0.078 |
| Change 1 | 0.259 / 0.500 | 0.210 / 0.437 | 0.341 / 0.483 |
| Change 2 | 0.280 / 0.647 | 0.215 / 0.492 | 0.352 / 0.543 |

Change 2 scored best, and even its best set, dev3 at 0.352 / 0.543, sits far below the bar of 0.97 / 0.75. Code listed 317 of the 358 labelled values as candidates, so the recall ceiling is above 0.75 and the model's labelling was the limit.

At `6eb9c8a`, the gate (D7) hasn't run and won't under DEV-STOP-SPEC-033-20261216, which Max approved at 08:05 EST. The first scored held-out run missed the D5 bar (precision ≥ 0.97 and recall ≥ 0.75 on every rotation, at most three changes) in every rotation, and no change was spent. Plan Tasks 6 to 9 aren't built or run, `eval/metric_test4_pmids.json` is unseen, `SHOW_METRICS` stays `false`, and R4 and T-019 are undelivered. The thresholds are unchanged.

Here are SPEC-033's held-out results, identical in the 12:58Z and 13:02Z runs:

| Held out | Trained on | Precision | Recall | Correct / found / labelled | Kinds fired |
| -- | -- | --: | --: | -- | -- |
| dev1 | dev2 + dev3 | 1.000 | 0.345 | 40 / 40 / 116 | `auc`, `hr`, `n` |
| dev2 | dev1 + dev3 | 1.000 | 0.500 | 63 / 63 / 126 | `auc`, `or`, `hr`, `rr`, `n` |
| dev3 | dev1 + dev2 | 0.933 | 0.483 | 56 / 60 / 116 | all six |

Precision held up, but recall fell short in every rotation. The candidate finder lists 116 of 116, 125 of 126 and 112 of 116 labelled values, so the scorer, with thresholds set for a 0.98 precision floor per kind, is the limit. dev1 can't pass: dev2 and dev3 hold 3 `or` and 5 `rr` labels, below `MIN_POSITIVES` (10), and `follow_up` didn't fire, which caps dev1's recall at 86 of 116 (0.741). A possible label typo is noted and not changed: dev3 PMID 40924423 has `follow_up` 112.9 years. *Update 2026-12-16 09:21 EST:* checked against the abstract and fixed in `d01819f` (DECISION-DEV3-LABEL-FIX-20261216): the unit is months, and two group sizes were removed under the totals rule.

The last attempt, the M1-metrics gate, closed as not passed under SPEC-013 D1: precision 0.897 (70 of 78) and recall 0.603 (70 of 116) (GATE-M1-METRICS-FAIL-20261208). The 13:57Z score file reads the same and is a diagnostic, not a gate run (D6). `SHOW_METRICS` stays `false` (D4), and `METRIC_LABEL_TIMEOUT_S` stays `null` (SPEC-031 Amendment A1 isn't written). SPEC-031's labelling code stays in the repository, unwired.

At `880d7ee`, the gate is closed as not passed under SPEC-034 D1 (ACCEPT-SPEC-034-20261216). It never ran. T-019 stays `blocked`, because the tracker counts a gate as passed only when it is `done`, and T-067, the gate run, was removed (D2). R4 isn't delivered in this release, `SHOW_METRICS` stays `false`, the thresholds are unchanged, and test4 stays frozen (sha256 `cab64f47…`, `a6ae418`) and unseen.

ISSUE-032 records two stacked causes: the by-set rotation caps dev1's recall at 0.741, and across the rotations the scorer found 159 of the 358 labelled values (0.444). The SPEC-033 code stays in the repository, unwired, and the app keeps the placeholder weights (D3).

At `ae405aa`, the gate's state is unchanged: closed as not passed and never run. T-019's evidence is removed, so the tracker no longer shows it as READY, and `decisions.md` carries a dated correction under DEV-STOP-SPEC-033-20261216: the `…12-58-21Z` files are the first run and the `…13-02-12Z` files the second.

At `d01819f`, the gate's state is still unchanged. dev3's labels for PMID 40924423 are corrected (DECISION-DEV3-LABEL-FIX-20261216), and no recorded result changes: the SPEC-031 and SPEC-033 runs and the `eval/results` files keep the old file's sha256, `follow_up` fired in no rotation, and SPEC-034 had already closed the gate. The corrected labels apply to any reopening.

At `86f2024`, the gate's state is unchanged. The two commits since `d01819f` (`45112c9` and `86f2024`) are records only, with no build or data change.

At `ce3505f`, M5 stays closed. At 19:58 EST on 2026-12-17 Max decided to "leave M5 closed" (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`, 1 file, `decisions.md`): no reopening spec under SPEC-034 D7, D5 and D6 stay parked (ISSUE-032), T-019 stays `blocked`, `SHOW_METRICS` stays `false`, and the thresholds and the test4 freeze are unchanged. The tracker is unchanged at 49 of 50 tasks. The score chips and table in the answer panel, turned on with the answer (`608526a`, SPEC-030 D1), aren't the card metrics SPEC-034 closed.

At `2384e77`, the gate's state is unchanged: closed as not passed, never run, and T-019 still `blocked`. M5 is still 7 of 9 points. The three commits since `438c323` don't touch metrics: `f8d88c3` restyles the site (SPEC-036), `a5f857c` parks MedCPT as T-069, and `2384e77` changes one skill line. `SHOW_METRICS` stays `false`, and the thresholds and the test4 freeze are unchanged.

Two ways to reopen are parked, and either needs a new decision spec that keeps the thresholds and the test4 freeze (D7):

- **D5, balanced 5-fold by paper:** every fold trains on at least 10 labels of each kind.
- **D6, more labelled development abstracts:** label until `or`, `rr` and `follow_up` each have at least 30 labels across at least 15 papers.

**Open items.** These remain at `3e26b16` (first listed at `880d7ee`):

- At closure (2026-12-19), T-019 stays `blocked` as an accepted residual (DECISION-CLOSE-RELEASE-1-20261219).
- Metrics (R4) reopen only by a new decision spec under SPEC-034 D7, choosing D5, D6 or both. Until then T-019 stays `blocked` (closed as not passed) and `SHOW_METRICS` stays `false`. No M5 build task is pending: plan Tasks 6 to 9 aren't built, and T-063 to T-067 were removed (D2).
- CI passed and deployed `b43247c` (run 49811466495, 13:50:18 UTC) and `880d7ee` (run 49811813832, 13:52:07 UTC). Done: live check on 2026-12-16 09:07 EST: none of the 13 JS chunks served by the home page and `/admin/` contains `__loadSharedModel`, `createScriptedModel`, the scripted labels or any test flag name (controls `eutils.ncbi.nlm.nih.gov` and `Llama-3.2` found; recorded in `c891c87`).
- Optional: CI for `f707320` to `ae405aa` isn't recorded, because the sandbox can't reach GitHub Actions. Max can paste `gh run list --limit 8` to record it. *Update 2026-12-17:* done: all six runs passed, recorded through the GitHub Actions API (Build Steps by Date).
- Done 2026-12-17: CI run 50190864308 on `d01819f` passed and deployed (deploy 00:20:52 UTC = 19:20 EST), and the live check at 19:24 EST passed.
- Done 2026-12-17: CI runs 50192907245 (`45112c9`, deploy 19:34 EST) and 50194124690 (`86f2024`, deploy 19:41 EST) passed and deployed, and the live check at 19:36 EST found all 13 JavaScript chunks clean.
- ISSUE-029 stays `workaround`. On 2026-12-17 a multi-line commit command twice never reached git; the same command on one line with `git commit -F` landed `45112c9` first try (Approach steps 4 and 5, `86f2024`).
- Fixed in `ae405aa`: T-019 no longer shows as READY. `f707320` had named ACCEPT-SPEC-034-20261216 as its evidence; the evidence is removed, with a history entry in `tasks.yaml`, and T-019 stays `blocked`.
- Fixed in `ae405aa`: the run-order wording in DEV-STOP-SPEC-033-20261216. A dated correction in `decisions.md` says the `…12-58-21Z` files are the first run and the `…13-02-12Z` files the second; the numbers are unchanged.
- Settled in `63b6659`: the 08:19 sync's files (`PROJECT_STATUS_12162026_0819.md` and its `milestones_12162026_0819` images), superseded by the 08:48 status, are kept as the dated record.
- Shipping MedCPT or the public answer is each its own decision, at Max's choice. *Update 2026-12-17:* the public answer is on (`608526a`); shipping MedCPT is still Max's decision. *Update 2026-12-19:* MedCPT is parked as T-069 (SPEC-035, `a5f857c`), for Max to pick up. *Update 2026-12-19 (closure):* T-069 stays parked as an accepted residual (DECISION-CLOSE-RELEASE-1-20261219).
- Optional: re-draw architecture Figure 3, whose CI card doesn't show the post-build test-hook check. It also still shows the answer off. *Update 2026-12-19:* the architecture figures may also need a re-draw for the SPEC-036 layout (`f8d88c3`).
- Resolved: the possible label typo (dev3 PMID 40924423, `follow_up` 112.9 years) is noted, not changed. *Update 2026-12-16 09:21 EST:* checked against the abstract and fixed in `d01819f` (DECISION-DEV3-LABEL-FIX-20261216): the unit is months, and two group sizes were removed under the totals rule.
- Max's blind labels for test4 are needed only if a reopening spec reaches the gate; T-066 was removed by SPEC-034 D2.
- Time any new training tests on real data before they're pushed: CI is slower than the owner's Mac, and a test that passed locally in 2.4 s timed out at 5 s in CI (ISSUE-031).
- The earlier idea of adding diagnostic-accuracy kinds (sensitivity, specificity, PPV and NPV, likelihood ratios and SROC) was left for the approach spec.

## Site Design (After the Gates)

**Goal and gate criteria.** The tracker phase "Site design (after the gates)" holds site work shipped after M0 to M4 were signed off. It has no gate: each task's evidence is its spec, Max's accept decision, its tests and CI. Max created the phase on 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219) and moved T-070 into it from M1, so M1 keeps the 22 points its gate covered.

**Tasks.** 2 of 2 done, 6 of 6 points, 100%.

Here are the phase's tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-070 | SPEC-036: the site takes the classic theme design, in light and dark (D1 to D11, AC1 to AC9); evidence `f8d88c3` | Claude | 3 | done |
| T-071 | SPEC-037: paper details, Cite, MeSH terms and narrow-down filters; evidence `d9656c2` | Claude | 3 | done |

Both tasks are done, so the phase adds 6 points to the total and nothing to the open work.

**Build steps by Claude Code.** Claude Code wrote the code for both commits:

- **SPEC-036 (`f8d88c3`, 2026-12-19 08:54, T-070), committed by Max:** the classic theme design in light and dark, with a new palette, Geist and Geist Mono from `geist` 1.10.0 (bundled, CSP unchanged), a labelled Light/Dark switch, a new header and hero, a "How it works" strip, three columns from `xl`, and restyled cards, table and filters. 32 files, +1,285/−423.
- **SPEC-037 (`d9656c2`, 2026-12-19 11:10, T-071), committed under Max's git identity (who ran it is not recorded):** paper details from the efetch response already fetched (authors, volume, issue, pages, DOI, MeSH major topics), a Cite panel (AMA, APA and NLM, built in `web/lib/cite.ts`), Copy PMID, a "Results by year" chart, study-type checkboxes with counts, "Hide retracted papers" and Clear filters, all display only (SPEC-037 D2). 21 files, +1,293/−78; unit tests 1,890 passed in 89 files.
- **Matrix colour for gateless phases (`87c2ac0`, 2026-12-19 12:21), written by Claude Code in another session and committed under Max's git identity (who ran it is not recorded):** a phase with `gates: []` and no gate task now takes its colour from its own tasks (all done = green, none started = red, else yellow), so the Site design phase shows green; gated milestones still follow the status file, so M5 stays red. `scripts/traceability_matrix.py`, 6 new cases in `tests/test_traceability_matrix.py` (the finished case failed first), and the regenerated matrix and summary hub; 74 matrix tests passed, pytest 168 passed. 4 files, +73/−8.

**Gate status and evidence.** The phase has no gate. Its evidence is ACCEPT-SPEC-036-20261218 and ACCEPT-SPEC-037-20261219 in `decisions.md`, DECISION-POST-GATE-SITE-PHASE-20261219 (committed in `aaa13e8`), each task's tests, CI run 50509366893 on `3e26b16`, which built and deployed SPEC-037 (deploy 16:15:07Z = 11:15 EST), and the live deploy check with curl at about 11:15 EST on 2026-12-19, which found "Copy PMID", "AMA", "MeSH" and "Colour theme" in the served JavaScript.

**Open items.** SPEC-037's Out of scope section lists the remaining board extras, and each needs its own decision:

- a free full text badge and filter
- more sort orders
- a Cards/Table toggle
- a show/hide toggle
- clicking a year bar to filter
- hover-linking quote chips to cards

## Build Steps by Date

Max runs every git command (`CLAUDE.md`), so each commit is listed as Claude Code's work, committed by Max. Docs commits are records, listed as committed by Max.

Here is every commit and sign-off so far, oldest first:

| Date and time | Commit | Who | Step | Module |
| -- | -- | -- | -- | -- |
| 2026-12-01 18:55 | `7d98631` | Claude Code, committed by Max | Static site shell with network limits | M0 |
| 2026-12-01 18:55 | `ee8b651` | Claude Code, committed by Max | CI checks and a main-only deploy that starts off | M0 |
| 2026-12-01 19:34 | `7e52d5d` | Claude Code, committed by Max | Replace the template app with the browser stack | M0 |
| 2026-12-01 19:53 | none | Max | Signs off the M0 gate | M0.G |
| 2026-12-01 20:13 | `151b94f` | Claude Code, committed by Max | Licence briefs (OMOP file licence for T-031, repository licence) and SPEC-004 | M1 (spec) |
| 2026-12-01 20:17 | `0f03166` | Record, committed by Max | Draft OHDSI forum question on publishing the OMOP file | M3 (T-031 prep) |
| 2026-12-01 20:27 | `6fbe7f5` | Claude Code, committed by Max | Apache-2.0 licence and NOTICE (DECISION-LICENCE-20261201) | Repository |
| 2026-12-01 20:28 | `75b751d` | Claude Code, committed by Max | `npm audit fix` in `web/`, lockfile only (DECISION-AUDIT-20261201) | M0 (close-out) |
| 2026-12-01 20:29 | `f879131` | Claude Code, committed by Max | Summary hub and traceability matrix from `_TEMPLATE` (SPEC-003) | M0 (close-out) |
| 2026-12-01 20:30 | `f65e524` | Record, committed by Max | M0 sign-off and progress sync | M0 (close-out) |
| 2026-12-01 20:30 | `d1958c6` | Claude Code, committed by Max | Input and scope guards, plan Task 4 | M1 (T-011) |
| 2026-12-01 20:40 | `67ca803` | Record, committed by Max | Licence decision, lessons pairs and issue-log updates | Repository |
| 2026-12-01 20:40 | `b004c08` | Claude Code, committed by Max | Keep the private status archive out of the repository | Repository |
| 2026-12-01 21:01 | `15b1c81` | Record, committed by Max | SPEC-005 request time limit and retry backoff | M1 (spec) |
| 2026-12-01 21:02 | `22a11bc` | Claude Code, committed by Max | Fixed PubMed query rules, plan Task 5 | M1 (T-012) |
| 2026-12-01 21:02 | `58ac128` | Claude Code, committed by Max | Live PubMed client and parser, plan Task 6 | M1 (T-012) |
| 2026-12-01 21:02 | `8ddf90e` | Claude Code, committed by Max | Evidence sentences and safe highlights, plan Task 7 | M1 (T-013) |
| 2026-12-01 21:03 | `62d337c` | Claude Code, committed by Max | Metrics and study type from abstracts, plan Task 8 | M1 (T-013) |
| 2026-12-01 21:09 | `757b9bf` | Max (questions, written in a guided interview), formatted by Claude Code, committed by Max | Freeze the M1 question set | M1 (T-010 part 1) |
| 2026-12-02 15:44 | `12354ca` | Max (labels, from PubMed directly), converted by Claude Code, committed by Max | Metric labels batch 1 of 3 | M1 (T-010 part 2) |
| 2026-12-02 21:04 | `e069d7d` | Claude Code, committed by Max | Local diagnostics and privacy notice, plan Task 10. Also carried `web/lib/graph.ts` and `results-screen.tsx` from Task 9 | M1 (T-015, T-014) |
| 2026-12-02 21:04 | `f6794f4` | Claude Code, committed by Max | M1 scoring scripts, plan Task 11 | M1 (T-016) |
| 2026-12-02 21:04 | `ba2b0be` | Claude Code, committed by Max | M1 final-review fixes (e2e race, scoring errors, unit guard, duplicate n) | M1 |
| 2026-12-02 21:05 | `dc8d676` | Max (labels), converted by Claude Code, committed by Max | Metric labels batches 2 and 3 (T-010 part 2 complete) | M1 (T-010) |
| 2026-12-02 21:17 | `d690d7d` | Claude Code, committed by Max | Add the 7 files missing from the SPEC-005 and Task 9 commits | M1 (T-012, T-014) |
| 2026-12-02 21:17 | `2494ef0` | Claude Code, committed by Max | Cap the first PubMed query at 6 terms (SPEC-007) | M1 (T-012) |
| 2026-12-02 21:17 | `9229655` | Claude Code, committed by Max | More personal words in the scope guard (SPEC-008) | M1 (T-011) |
| 2026-12-02 21:21 | `8b74647` | Claude Code, committed by Max | `make check-committed`: CI's fast checks on the committed tree | Repository |
| 2026-12-03 08:50 | `a3d245c` | Claude Code, committed by Max | `check:css` no longer passes on its own text (DECISION-CHECKCSS-FIX-20261203, ISSUE-012) | M0 (close-out) |
| 2026-12-03 16:56 | `7fc5db7` | Max | Commit the reviewed home page, network test, SPEC-006 and ISSUE-011 | M1 |
| 2026-12-03 17:08 | `cf2e90e` | Claude Code, committed by Max | `check-committed` also runs pytest and lists every uncommitted file | Repository |
| 2026-12-03 17:08 | `6208fdb` | Record, committed by Max | Progress sync 2026-12-02: status, docs, ETL log, matrix, hub, tracker refresh | Repository |
| 2026-12-03 18:51 | `96dca34` | Claude Code, committed by Max | Hub shows points per milestone, including tasks in review (SPEC-009) | Repository |
| 2026-12-03 19:09 | `15f478c` | Claude Code, committed by Max | Browser tests look for the app's alert inside `<main>` (ISSUE-013) | M1 |
| 2026-12-04 04:34 | `2909678` | Max (ratings and scoring runs), committed by Max | T-010 relevance ratings; search passes (9/10), metrics fail (P 0.897, R 0.530) | M1 (T-010) |
| 2026-12-04 06:24 | `e206755` | Max (scoring run), committed by Max | M1 metric gate on the frozen test set fails (P 0.943, R 0.651; SPEC-010) | M1 (T-017) |
| 2026-12-04 06:52 | `a264d38` | Claude Code, committed by Max | SPEC-010 round-2 metric rules (extractor of record), test-PMID picker, SPEC-011 accepted | M1 (T-017, T-018) |
| 2026-12-04 06:53 | `ccf2db1` | Record, committed by Max | Progress sync 2026-12-03: status, milestone images, ETL log, README, documentation | Repository |
| 2026-12-04 06:56 | `8a615f1` | Committed by Max | Ignore `web/next-env.d.ts` (DECISION-NEXTENV-20261201) | M0 (close-out) |
| 2026-12-04 07:30 | `e7047ac` | Claude Code, committed by Max | SPEC-011 `SHOW_METRICS` switch; search published with metrics off | M1 (T-018) |
| 2026-12-04 09:03 | `c3fc2b7` | Claude Code, committed by Max | Allow the metrics-on test build in the CI command list (ISSUE-015) | M1 (T-018) |
| 2026-12-04 09:35 | `09ff000` | Record, committed by Max | M1 task sign-offs (T-010, T-014, T-015, T-016, T-018), ISSUE-015 closed, build workflow page | M1 |
| 2026-12-04 09:35 | `8218429` | Record, committed by Max | Progress sync 2026-12-04: status, README, documentation, ETL log, summary hub, matrix | Repository |
| 2026-12-04 09:41 | none | Max | Signs off the M1 gate (SPEC-011 D1, metrics off) and accepts T-013 "Done as built" | M1.G |
| 2026-12-04 09:43 | `83d210d` | Claude Code (picker option), Max (picker run at 09:38), committed by Max | Picker skips earlier frozen sets; third metric test set frozen (SPEC-011 D6, D7) | M1-metrics (T-019) |
| 2026-12-04 09:43 | `d82f3ee` | Record, committed by Max | M1 gate and T-013 sign-offs, third-set freeze, ISSUE-016 | M1.G |
| 2026-12-06 13:05 | `940939a` | Record, committed and pushed by Max (script by Claude Code, `make check-committed` between commit and push) | Progress sync 2026-12-05: M1 signed off, 50%, status, README, documentation, ETL log, hub, matrix | Repository |
| 2026-12-06 14:51 | none | Max | Decides "Release now", the first public release, in a fix-it round with Claude Code | Release |
| 2026-12-06 15:04 | `6429b73` | Claude Code at Max's request; committer not recorded | Sample size around disease names in the metrics rules: 3 fixes, 8 regression rows (ISSUE-014, DECISION-M1METRICS-ROUND-20261206) | M1-metrics (T-019) |
| 2026-12-06, before 20:56 | none | Max (GitHub web settings) | Sets the Pages source to GitHub Actions and `PAGES_ENABLED=true` | Release |
| 2026-12-06 20:56 | `940939a` | Max (re-ran CI run 47683058411, attempt 2) | `deploy` passes; `940939a` deployed to github-pages | Release |
| 2026-12-06 21:00 | `6429b73` | Max (re-ran CI run 47695306965, attempt 2) | `deploy` passes; `6429b73` deployed to github-pages, site returns HTTP 200 | Release |
| 2026-12-06 21:12 | `225a1f4` | Record, committed by Max | Progress sync 2026-12-06: site live on `6429b73`, status, README, documentation, ETL log, hub, matrix | Repository |
| 2026-12-06 23:51 | `7d18a51` | Record, committed by Max | First public release decision recorded (DECISION-RELEASE-1-20261206); tracker evidence for T-017 and T-019 | Release |
| 2026-12-07 06:09–06:24 (11:09Z–11:24Z) | none | not recorded | Development-set metric re-scores during the set-2 fix rounds (`eval/results/score-metrics-2026-12-07T11-09-25Z`, `T11-09-42Z`, `T11-24-21Z`) | M1-metrics (T-017) |
| 2026-12-08 08:09 (13:09Z) | none | Max | The one M1-metrics gate run on the third set: precision 0.897 (70/78), recall 0.603 (70/116) vs 0.95/0.70, FAIL (GATE-M1-METRICS-FAIL-20261208; `eval/results/score-metrics-2026-12-08T13-09-24Z.json`). Rules as before `8e46e89` (uncommitted set-2 rounds, 733 tests) | M1-metrics (T-019) |
| 2026-12-08, same round | none | Max | Parks T-019 and chooses "go to M2" (DECISION-PARK-T019-20261208); approves T-024 done (DECISION-T024-DONE-20261208); approves the M2 plan, subagent-driven (APPROVAL-M2-PLAN-20261208, DECISION-MAX-ANSWER-TOKENS-20261208) | M1-metrics, M1, M2 |
| 2026-12-08 08:23 | `d22dfbb` | Claude Code, committed by Max | SPEC-012: observational studies, guidelines and commentary labelled; readable missing English titles; tests | M1 (T-024) |
| 2026-12-08 08:34 (13:34Z) | none | not recorded | Development sets re-scored after the T-017 review fixes: set 1 0.968/0.784, set 2 1.000/0.786 (`eval/results/score-metrics-2026-12-08T13-34-17Z`, `T13-34-24Z`) | M1-metrics (T-017) |
| 2026-12-08 08:36 | `2e1adef` | Record, committed by Max | Third-set labels frozen (FREEZE-METRIC-LABELS-TEST3-20261208, 116 values, labels sha256 `0368c1f6…`, PMIDs sha256 `724a275f…` unchanged); gate fail and park recorded; IRR-as-`rr` and sample-size label rules (DECISION-TEST3-LABEL-RULES-20261208, DECISION-SET1-IRR-LABEL-20261207) | M1-metrics (T-019) |
| 2026-12-08 08:36 | `8e46e89` | Claude Code, committed by Max | T-017 metric rule fixes after two independent reviews (six fixes plus nit 1, ISSUE-014 rows 17–23); unit tests 752 | M1-metrics (T-017) |
| 2026-12-08 08:36 | `0c89710` | Claude Code (plan), committed by Max | M2 build plan, 7 tasks (`docs/superpowers/plans/M2_BUILD_PLAN_12082026.md`), approved | M2 |
| 2026-12-08 (Max's tracker commands) | committed in `29978ae` | Max | T-024 and T-017 set to done in `tasks.yaml` | M1 |
| 2026-12-08 08:48 | `29978ae` | Record, committed by Max | Progress sync of 2026-12-08 08:40: status, README, documentation, ETL log (marker `0c89710`), summary hub, matrix, tracker refresh | Repository |
| 2026-12-08, after 08:40 | none | Max | Accepts SPEC-013 ("accept SPEC-013 as written", ACCEPT-SPEC-013-20261208), confirmed "Yes, accepted; do it" | M1-metrics, M5 |
| 2026-12-08 09:00 | `cac568a` | Claude Code (M2 session), committed by Max | Answer checks, answer types and output guard (T-021, AC11), plan Task 1 | M2 (T-021) |
| 2026-12-08 09:07 | `3e8bfb5` | Claude Code, committed by Max | SPEC-013 closes the M1-metrics gate as not passed; two decision rows; diagnostic score file `eval/results/score-metrics-2026-12-08T13-57-00Z.json` (0.897/0.603); T-019 moved from M1 to M5, still blocked; CI run 48077726101 passed | M1, M5 (T-019) |
| 2026-12-08 09:11 | `2a677e6` | Claude Code (M2 session), committed by Max | Evidence selection, prompt builder and model interface (T-020), plan Task 2; adds `@mlc-ai/web-llm` 0.2.89; T-021 set to review | M2 (T-020) |
| 2026-12-08 09:13 | `7d40199` | Claude Code (M2 session), committed by Max | Percent-range fix in the number check ("50%–60%" no longer reads as a negative 60), with tests | M2 (T-021) |
| 2026-12-08, this sync | none | Max | Folds T-020 (in progress, evidence `2a677e6`, actual start 2026-12-08) and T-021 (evidence `7d40199`) into the sync; adds the evidence entry `decision:GATE-M5-METRICS-PASS` to T-019; parks the M5 approach spec until after M4 | M2, M5 |
| 2026-12-08 09:19 | `22f1b7c` | Claude Code (M2 session), committed by Max | A minus glued to a percent stays a sign ("5%−0.3") in the number check | M2 (T-021) |
| 2026-12-08 19:40 | `2338c8f` | Claude Code (M2 session), committed by Max | Answer half of the graph, `runAnswer`, plan Task 4 | M2 (T-022) |
| 2026-12-08 19:41 | `48b7554` | Claude Code (M2 session), committed by Max | Model trial through `runAnswer` with a synthetic fixture, plan Task 3 Steps 1 and 2 | M2 (T-020) |
| 2026-12-08 20:33 | `3608830` | Record, committed by Max | Progress sync 2026-12-08 09:14: status, README, docs, ETL log (marker `7d40199`), hub, matrix | Repository |
| 2026-12-08 21:02 | `a17043b` | Record, committed and pushed by Max | ISSUE-017 opened (model trial bare Error and load hang); stale tracker notes refreshed (T-017, T-021, T-024) | M2 |
| 2026-12-09 08:32 | `1194ca1` | Claude Code (M2 session), committed by Max | Model trial survives a lost page; 4-model trial results (ISSUE-017 workaround) | M2 (T-020) |
| 2026-12-09 08:33 | `5b044b2` | Claude Code (M2 session), committed by Max | Pin Llama-3.2-3B-Instruct-q4f16_1-MLC as the answer model; CSP `script-src` allows WebAssembly (SPEC-014, SPEC-015) | M2 (T-020) |
| 2026-12-09 08:37 | `64b39ef` | Record, committed by Max | Tracker: T-020 done (Llama-3.2-3B chosen, SPEC-014) | M2 (T-020) |
| 2026-12-09 08:49 | `bc2ecfd` | Claude Code (M2 session), committed by Max | Answer panel with cited answer, one shared model, fixed messages (SPEC-014 AC3, SPEC-015 AC2, SPEC-016), plan Task 5 | M2 (T-022) |
| 2026-12-09 09:08 | `6d94fcc` | Claude Code (M2 session), committed by Max | Answer button wraps at 375 px, scoped Download locator, privacy notice lists every model host, fake-model guard (ISSUE-018, resolved) | M2 (T-022) |
| 2026-12-09 19:29 | `0290582` | Claude Code (M2 session), committed by Max | Live answer eval with per-question results and a committed summary; LangSmith payload, plan Task 6 | M2 (T-023) |
| 2026-12-09 19:30 | `440618a` | Claude Code (M2 session), committed by Max | ISSUE-019 fix: JSON-schema decoding (`response_format`), grounded wording and previous claims on retry, retry reasons in diagnostics (DECISION-ISSUE019-FIX-20261209) | M2 (T-022, T-023) |
| 2026-12-09 22:32 | `0455109` | Claude Code (M2 session), committed by Max | Live eval records the words grounding held back on (SPEC-017 D3, proposed spec); 3 more answer summaries; DECISION-LANGSMITH-UPLOADS-20261209 and DECISION-PROVE-IT-FIRST-20261209 | M2 (T-023) |
| 2026-12-09, recorded in decisions.md by `0455109` | none | Max | Accepts SPEC-014 (Llama-3.2-3B-Instruct-q4f16_1-MLC), SPEC-015 (`'wasm-unsafe-eval'`) and SPEC-016 (the not-enough-evidence message); records DECISION-ISSUE019-FIX-20261209 (7 of 10 on two live runs), DECISION-LANGSMITH-UPLOADS-20261209 and DECISION-PROVE-IT-FIRST-20261209 (SPEC-017 D1, D2, D4 held; D3 built) | M2 |
| 2026-12-09 22:51 | `32ad1dd` | Claude Code (M2 session), committed by Max | SPEC-018 proposed from the ISSUE-019 evidence diagnosis; `tests/evals/answers-guards.test.ts` works without `.git`, so `scripts/check_committed.sh` passes again; 03:39Z answer summary | M2 (T-023) |
| 2026-12-09 22:52 | `9b6ec1e` | Record, committed by Max | Progress sync 2026-12-09 22:30: status, README, docs, ETL log (marker `0455109`), hub, matrix, tracker refresh | Repository |
| 2026-12-09, about 22:53 | `1194ca1` to `9b6ec1e` | Max | Pushes 10 commits. CI run 48467822263: `python`, `web` and `deploy` pass; the deploy publishes the opt-in answer at 22:56 EST (2026-12-10 03:56:02Z), before the M2 gate (ISSUE-020) | Release, M2 |
| 2026-12-09 22:58 | `ac71f24` | Claude Code (M2 session), committed by Max | SPEC-018: evidence selection first covers the question's content words (ISSUE-019) | M2 (T-022) |
| 2026-12-09 23:01 (2026-12-10 04:01:39Z) | `a17043b` | Max (re-ran CI run 48209810031) | Rollback to the search-only site. `PAGES_ENABLED` had been turned off too early, so Max turned it back on and the re-run deployed `a17043b`. None of the 9 JS chunks names the answer model afterwards. A third attempt skipped its deploy (harmless) | Release |
| 2026-12-09, about 23:02 (about 04:02Z) | none | Max (GitHub repository settings) | Sets `PAGES_ENABLED` to false: deploys off | Release |
| 2026-12-09 23:05 | `add75fa` | Claude Code (M2 session), committed by Max | SPEC-019: `SHOW_ANSWER` switch (false) keeps the answer off the public site until M2; test builds turn it on; browser guard in `e2e/metrics-off.spec.ts` (ISSUE-020) | M2 (T-022) |
| 2026-12-09 23:40 | `09f3691` | Claude Code (M2 session), committed by Max | SPEC-020: a grounding retry names the sentence IDs that hold each missing word (ISSUE-019); 03:45Z and 03:58Z answer summaries | M2 (T-021) |
| 2026-12-09, after 23:40 | `ac71f24` to `09f3691` | Max | Pushes 3 commits | M2 |
| 2026-12-09, after the push | `09f3691` | CI run 48473857266 | `python` passes; `web` fails at "Browser tests", 1 of 52: `e2e/metrics-off.spec.ts:141` (SPEC-019 AC3) finds "Built with Llama" in the privacy notice, which ignores `SHOW_ANSWER`; `deploy` skipped. Resolved by `c17830e` (CI run 48475236216) | M2 (T-022) |
| 2026-12-09, recorded in decisions.md at `09f3691` | none | Max | DECISION-DIAGNOSE-FIRST-20261209 (SPEC-017 D1 held; diagnose first), ACCEPT-SPEC-018-20261209, ACCEPT-SPEC-019-20261209 and ACCEPT-SPEC-020-20261209; SPEC-017 stays proposed | M2 |
| 2026-12-09, this sync | none | Max | Sets T-023 to in progress (evidence `0290582`, `440618a`, `0455109`; actual start 2026-12-09) and refreshes T-022's `next_action`; uncommitted until this sync is committed (committed in `3999d92`) | M2 |
| 2026-12-09 23:52 | `c17830e` | Claude Code (M2 session), committed by Max | Privacy notice leaves out the model paragraph when the answer is off (SPEC-019 D3, ISSUE-020) | M2 |
| 2026-12-09, after 23:52 | `c17830e` | Max | Pushes `c17830e` | M2 |
| 2026-12-09, after the push | `c17830e` | CI run 48475236216 | `python` and `web` pass, including the browser tests and the SPEC-019 AC3 guard; `deploy` skipped (`PAGES_ENABLED` false) | M2 |
| 2026-12-09, after the CI run | none | Max (GitHub repository settings) | Sets `PAGES_ENABLED` back to true: deploys on | Release |
| 2026-12-09 23:55 | `3999d92` | Claude Code (sync session), committed by Max | Progress sync 2026-12-09 23:42: tracker, status `PROJECT_STATUS_12092026_2342.md`, README, docs, ETL log (marker `09f3691`), matrix, hub | Repository |
| 2026-12-09, after 23:55 | `3999d92` | Max (commit script) | First push doesn't land; `origin/main` stays at `c17830e` | Repository |
| 2026-12-09 23:59 and 2026-12-10 00:07 (04:59:18Z, 05:07:33Z) | `c17830e` | Max (re-ran CI run 48475236216) | `deploy` publishes `c17830e` twice; run attempt 3 succeeds | Release |
| 2026-12-10 00:07 | `7c8d910` | Claude Code (M2 session), committed by Max | Close ISSUE-020; live site verified search-only at `c17830e` | M2 |
| 2026-12-10, after 00:07 | `3999d92` to `7c8d910` | Max | Second push lands 2 commits | Repository |
| 2026-12-10 00:09 (05:09Z) | none | Max | M2 gate run 1 on `out-answers-eval/` rebuilt from main after `c17830e` (SPEC-018, SPEC-020): 3 of 10 answered, 5 held back by grounding, 2 search failed. Summary committed in `5acc0f6`, not pushed | M2 (M2.G) |
| 2026-12-10 00:10 (05:10:42Z) | `7c8d910` | CI run 48477217531 | `python`, `web` and `deploy` pass | Release |
| 2026-12-10 00:18 | `062bb01` | Not recorded, committed by Max | `papergraph-lite-coach` skill for studying the project (Pass 2): `SKILL.md` and 5 reference files | Repository |
| 2026-12-10 00:18 | `e1fac90` | Not recorded, committed by Max | SPEC-018 plain-language study note (`00_DOCUMENTS/SPEC018_EVIDENCE_SELECTION_EXPLAINED_12102026.md`) | M2 |
| 2026-12-10 00:18 | `5526454` | Not recorded, committed by Max | Answer-trial comment names what `selectEvidence` reads (SPEC-018) | M2 |
| 2026-12-10 00:18 (05:18Z) | none | Max | M2 gate run 2, same build: 2 of 10 answered, 8 held back by grounding. Summary committed in `5acc0f6`, not pushed | M2 (M2.G) |
| 2026-12-10, about 00:27 | none | Max | Accepts SPEC-021 ("Accept, build it.", ACCEPT-SPEC-021-20261210): drop ungrounded claims, chosen over an extractive answer and a larger browser model. Decision row committed in `5acc0f6`, not pushed | M2 |
| 2026-12-10 00:29 | `034c5ab` | Not recorded, committed by Max | 7 model-trial result files from 2026-12-09 and the partial 03:37Z answers summary (`eval/results/`) | M2 |
| 2026-12-10, after 00:18 | `062bb01` to `034c5ab` | Max | Pushes the four commits; `origin/main` is at `034c5ab` | Repository |
| 2026-12-10 00:31 (05:31:23Z) | `5526454` | CI run 48479832543 | `python`, `web` and `deploy` pass | Release |
| 2026-12-10 00:32 (05:32:03Z) | `034c5ab` | CI run 48479939431 | `python`, `web` and `deploy` pass; the latest deploy | Release |
| 2026-12-10 00:34 | `5acc0f6` | Claude Code (M2 session), committed by Max | SPEC-021: drop ungrounded claims instead of holding back the whole answer (ISSUE-019); spec, decision row, ISSUE-019 rows 21 and 22, both gate-run summaries; vitest 1,090 of 1,090; not pushed | M2 |
| 2026-12-10, after 00:34 | none | Max | Chooses to move this sync to `5acc0f6`; not pushed, so CI hasn't run on it | Repository |
| 2026-12-10 00:47 | `8e47955` | Claude Code (sync session), committed by Max | Progress sync 2026-12-10 00:32: tracker refresh, status `PROJECT_STATUS_12102026.md`, README, docs, ETL log (marker `5acc0f6`), matrix, hub | Repository |
| 2026-12-10, about 05:30 to 08:32 | none | Max | Releases SPEC-017 D1 (05:30); accepts SPEC-022 (07:21) and amends its D1 (07:28); chooses the extractive answer (08:28), reverts SPEC-022 D2 (08:30) and accepts SPEC-023 (08:32). The SPEC-021, SPEC-017 D1 and SPEC-022 live runs are in ISSUE-019 rows 23, 25 and 28 | M2 |
| 2026-12-10 07:34 | `f2bd497` | Claude Code, committed by Max | `papergraph-lite-coach` skill: kit figures, bar charts and per-turn session records | Repository |
| 2026-12-10 08:53 | `75a6885` | Claude Code (M2 session), committed by Max | SPEC-023: the answer quotes the sentences the model picks (cap of 4, per-pick checks, per-quote output guard, ID-only eval records); reverts SPEC-022 paper-level grounding, keeping D7; decision rows RELEASE-SPEC-017-D1 to ACCEPT-SPEC-023 | M2 |
| 2026-12-10, after the SPEC-023 gate runs (13:54Z, 14:06Z) | none | Max | Reviews the 38 distinct quotes of the two SPEC-023 gate runs (10 of 10 each): 24 unsupported, so the gate stays open (REVIEW-M2-ANSWERS-SPEC023-20261210) | M2 (M2.G) |
| 2026-12-10, about 20:37 to 20:51 | none | Max | Chooses the query fix (CHOOSE-QUERY-FIX-20261210); accepts SPEC-024 (20:37), approves its build plan with ruling R1 (20:40) and sets `MIN_RESULTS` to 1 (20:51) | M2 |
| 2026-12-11 00:15 to 02:08 | `c798231`, `aa48f73`, `91c8be0`, `6130ab2`, `ed43d64` | Claude Code (marketing session), committed by Max | Marketing kit and user manual with live-site screenshots; the selling brand for marketing documents only; "the developer", not a name; free demo as the only offer, GitHub Issues as contact, white paper marked draft; real screenshots in the brochure | Docs |
| 2026-12-11 04:53 | `b871c3a` | Claude Code (M2 session), committed by Max | One quote holds one sentence (ISSUE-021, resolved) | M2 |
| 2026-12-11 04:53 | `8f5b3cc` | Claude Code (M2 session), committed by Max | SPEC-024 D1 to D3, D6 and A1: the search keeps the question's topic phrases; `MIN_RESULTS` = 1 | M2 |
| 2026-12-11 04:53 | `204398c` | Claude Code (M2 session), committed by Max | SPEC-024 D4: background sentences stay out of the answer evidence | M2 |
| 2026-12-11 04:53 | `b1663a4` | Record, committed by Max | SPEC-024 spec, build plan and amendment A1; ISSUE-019 rows; SPEC-023 gate-run summaries and `eval/answer_review.json`; decision rows REVIEW-M2-ANSWERS-SPEC023 to AMEND-SPEC-024-MIN-RESULTS | M2 |
| 2026-12-11 20:16 | `c58586d` | Max (ratings of 33 new top-5 papers), committed by Max | M1 search re-check on the SPEC-024 search: 10 of 10 (AC8) | M1, M2 |
| 2026-12-11 20:18, 20:22 and 20:26 (01:18Z, 01:22Z, 01:26Z) | none | Max | Answer gate runs on the SPEC-024 build: 10 of 10, 10 of 10 (extra run) and 9 of 10 | M2 (M2.G) |
| 2026-12-11 20:50 | `cd075ab` | Max (runs and review), committed by Max | SPEC-024 answer run summaries and Max's review: 0 of 35 quotes unsupported (AC9) | M2 (M2.G) |
| 2026-12-11, about 20:52 | none | Max | Signs off the M2 gate ("Sign off M2", SIGNOFF-M2-20261211) | M2.G |
| 2026-12-11 20:55 | `7b3eb4e` | Record, committed by Max | M2 gate signed off (SIGNOFF-M2-20261211); ISSUE-019 resolved; T-023 and M2.G done | M2.G |
| 2026-12-11 21:00 | `37cc51b` | Record, committed by Max | Progress sync 2026-12-11 20:58: status `PROJECT_STATUS_12112026.md`, milestone image, README, docs, tracker refresh (64.3%). This log wasn't updated in that sync | Repository |
| 2026-12-11 21:04 | `0bd4b8a` | Record, committed by Max | ISSUE-019 commit hash and the `### GATE-M2 signed off` heading | M2.G |
| 2026-12-11, about 21:10 to 21:14 | none | Max | Approves the M3 build plan ("Native, start Task 1", APPROVE-M3-PLAN-20261211) and accepts SPEC-025 ("Accept as written", with "Re-rate everything" for D8) | M3 |
| 2026-12-11 22:59 | `057b4f6` | Claude Code, committed by Max | Final M2 review I1 and I3: answer citations open their sentence; superscripts kept as `^` and `_` | M2 |
| 2026-12-11 22:59 | `25eee4f` | Claude Code (plan and spec), committed by Max | M3 build plan and SPEC-025 (accepted); final M2 review recorded | M3 |
| 2026-12-12 00:00 | `e92a468` | Claude Code (M3 session), committed by Max | MedCPT ranking core and off-by-default switch (Tasks 2 and 3); adds `@huggingface/transformers` 4.3.2; SPEC-025 A1 proposed | M3 (T-030) |
| 2026-12-12, about 00:02 | none | Max | Accepts SPEC-025 A1 (ONNX runtime served from the site itself) | M3 |
| 2026-12-12 07:37 | `0fca269` | Claude Code (M3 session), committed by Max | MedCPT copy-check pairs, conversion tools and live spec (Task 4 part 1); A1 accepted | M3 (T-030) |
| 2026-12-12 08:07 (13:07Z) | none | Max | First live MedCPT ranking run: copy check 4 of 4, 9 of 10 questions ranked, about 118 s for 50 papers, and the 60 s timeout never fired (ISSUE-022) | M3 (T-030) |
| 2026-12-12, about 08:47 | none | Max | Accepts SPEC-025 A2 (scores in a Web Worker) | M3 |
| 2026-12-12 08:57 | `106f1ab` | Claude Code (M3 session), committed by Max | MedCPT scores in a Web Worker (A2); model pinned; first live run recorded; ISSUE-022 opened | M3 (T-030) |
| 2026-12-12 08:58 and 11:24 (13:58Z, 16:24Z) | none | Max | Two live runs with the worker: the timeout works, about 2.4 s per paper, so 5 of 10 questions fell back at 60 s | M3 (T-030) |
| 2026-12-12 11:43 | `d0bb3ae` | Project-tracker agent on Max's instruction, committed by Max | T-021 and T-022 done after the M2 sign-off (75.0%, 42 of 56 points) | M2 |
| 2026-12-12, about 11:46 | none | Max | Accepts SPEC-025 A3 (a longer ranking budget in the eval build only) | M3 |
| 2026-12-12 11:49 | `8055237` | Claude Code (M3 session), committed by Max | Eval-only ranking budget, `EVAL_RANK_TIMEOUT_S` = 180 (A3); ISSUE-022 resolved | M3 (T-030) |
| 2026-12-12 11:50 (16:50Z) | none | Max | Final live ranking run on the A3 budget: copy check 4 of 4, all 10 questions ranked, 50 papers in 116 to 120 s | M3 (T-030) |
| 2026-12-12 11:56 | `beceaff` | Claude Code (marketing session), committed by Max | User manual: SPEC-024 search rules, counts and screenshots of 2026-12-12 | Docs |
| 2026-12-12 12:46 | `e690292` | Claude Code (M3 session), committed by Max | Blind rating sheet and score scripts (Task 5 part 1); final live run recorded; ISSUE-023 (workaround) | M3 (T-030) |
| 2026-12-12 12:50 | `9068b3d` | Claude Code (marketing session), committed by Max | Marketing: the answer passed its test (M2 signed off), MedCPT in testing | Docs |
| 2026-12-12 13:41 | none | Max | Rates all 127 papers blind; the score gives FAIL on speed only: nDCG@10 +0.080, median 119,158.5 ms against 15,000 (RESULT-T030-MEDCPT-20261212) | M3 (T-030) |
| 2026-12-12, about 13:43 | none | Max | Decides "A: keep it local" for the OMOP file (DECISION-OMOP-FILE-20261212) | M3 (T-031) |
| 2026-12-12 13:45 | `ce9a3c4` | Max (ratings), Claude Code (score scripts), committed by Max | Blind ratings in `eval/rank_relevance.json` and the nDCG@10 score: FAIL on speed, switch not shipped | M3 (T-030) |
| 2026-12-12 13:45 | `240c4e1` | Record, committed by Max | SPEC-026, the OMOP publishing decision; the MedCPT outcome row | M3 (T-031) |
| 2026-12-12 15:41 | `fe0f551` | Claude Code (M3 session), committed by Max | MeSH-to-OMOP builder with integer IDs only (AC16); `make omop-file`; `requirements-omop.txt` | M3 (T-032) |
| 2026-12-12 15:41 | none | Max | Runs `make omop-file` as `omop_agent_ro`: 31,110 descriptor codes, 8,072 mapped, 7,978 distinct target IDs; `live_db` test passed | M3 (T-032) |
| 2026-12-12 15:48 | `75457aa` | Claude Code (marketing session), committed by Max | Manual and marketing: MedCPT "Tested, not shipped"; concept-links row removed | Docs |
| 2026-12-12 15:50 | `b98a2a2` | Record, committed by Max | Live MeSH-to-OMOP counts re-check the licence brief (SPEC-026 D3) | M3 (T-032) |
| 2026-12-12 15:52 (20:52Z) | `75457aa` | GitHub Pages deploy, after Max's push | The live site is rebuilt with the SPEC-024 search; the answer, MedCPT and metrics stay off | Release |
| 2026-12-12 15:54 | `33df61c` | Claude Code, committed by Max | Tracker: T-030 to T-032 done with evidence (85.7%); M3 gate open | M3 |
| 2026-12-12, about 15:57 | none | Max | Records M3 final review I1 as SPEC-025 known limit K1 (KNOWN-LIMIT-SPEC-025-K1-20261212) | M3 |
| 2026-12-12 16:01 | `178a232` | Claude Code (M3 session), committed by Max | M3 final review: I2 fixed test-first (builder refuses any repository path other than `data/local/`); I1 recorded as K1; 14 Minor deferred | M3 |
| 2026-12-12, about 16:03 | none | Max | Signs off the M3 gate ("sign off M3 first, then MedCPT on WebGPU", SIGNOFF-M3-20261212) | M3.G |
| 2026-12-12 16:06 | `c6bc439` | Record, committed by Max | M3 gate run results; `### GATE-M3 signed off`; tracker M3.G done (87.5%, 49 of 56 points) | M3.G |
| 2026-12-10 to 2026-12-12 | `8e47955` to `c6bc439` | Max | Pushes every commit; `origin/main` is at `c6bc439`. Push times aren't recorded, and the deploy runs after the `75457aa` push weren't checked, because the GitHub API can't be reached from the sandbox | Repository |
| 2026-12-12 16:09 | `9261e82` | Record, committed by Max | Re-renders the tracker dashboard only (`00_PROJECT_TRACKER/dashboard.html`), after this sync started; the marker stays at `c6bc439` | Repository |
| 2026-12-12 16:34 | `9fd4411` | Claude Code (marketing session), committed by Max | Progress sync 2026-12-12 16:08: status, milestone images, README, documentation, ETL log (marker `c6bc439`), hub, matrix (HEAD `c6bc439`, M3 signed off, 87.5%) | Repository |
| 2026-12-12 16:42 | none | Max | Runs the local fp16 convert: the copy check passes all 4 queries. The upload of `onnx/model_fp16.onnx` to Hugging Face followed (commit `df98c9787f19058d557407b362beff54e608c0b0`); its time isn't recorded | M3 (T-042) |
| 2026-12-12 16:44 | `f3944d7` | Record, committed by Max | SPEC-027 MedCPT on WebGPU (accepted, ACCEPT-SPEC-027-20261212: "approve SPEC-027, write the plan") and its build plan | M3 (SPEC-027) |
| 2026-12-12 16:44 | `1f344ca` | Claude Code (M3 session), committed by Max | fp16 export with a local copy check before upload (SPEC-027 D1) | M3 (T-042) |
| 2026-12-12, about 16:44 | `9261e82` to `1f344ca` | Max | Pushes 4 commits; `origin/main` is at `1f344ca` | Repository |
| 2026-12-12 16:54 | `e5e425c` | Claude Code (M3 session), committed by Max | MedCPT load budget, timeout retry and crash recovery (SPEC-027 D3, M7) | M3 (T-043) |
| 2026-12-12 16:57 | `8c676cb` | Claude Code (M3 session), committed by Max | Show the MedCPT switch only with a `shader-f16` WebGPU adapter (SPEC-027 D2) | M3 (T-044) |
| 2026-12-12 17:07 | `a5d229a` | Claude Code (M3 session), committed by Max | MedCPT on WebGPU with a warm-up call; fail closed without the runtime path (SPEC-027 D1 to D4) | M3 (T-045) |
| 2026-12-12 18:11 | `5d80c0d` | Claude Code (M3 session), committed by Max | Worker guard checks the Request it sends and covers `importScripts` (SPEC-027 D4 M4) | M3 (T-046) |
| 2026-12-12, about 18:11 | none | Max | Accepts SPEC-028 ("accept SPEC-028 and write the hook test script", ACCEPT-SPEC-028-20261212) | Repository |
| 2026-12-12 18:14 | `308fab3` | Claude Code, committed by Max | Claude Code hooks block agent pushes and merges, with `scripts/test_agent_hooks.sh` (SPEC-028) | Repository |
| 2026-12-12 18:20 | `3f857bd` | Claude Code (M3 session), committed by Max | Results summary names the order; the switch survives empty filters and new questions; eval-only hooks (SPEC-027 D4) | M3 (T-047) |
| 2026-12-12 18:20 | `2cea08c` | Claude Code (M3 session), committed by Max | Tracker: adds SPEC-027 tasks T-042 to T-052 (T-042 to T-046 done, T-047 in progress; 78.1%) | M3 |
| 2026-12-12 18:33 | none | Max | Accepts amendment A1 ("Amend D4 to asyncify", AMEND-SPEC-027-A1-20261212): the switch build holds only `ort-wasm-simd-threaded.asyncify.*` files, and the public build carries no MedCPT worker, no `ort-wasm` file and no `/ort/` | M3 (SPEC-027) |
| 2026-12-12 18:51 | `77cfa21` | Claude Code (M3 session), committed by Max | Build-output check: the public site carries no MedCPT worker or ONNX runtime, and the switch build only the asyncify files (SPEC-027 D4 M8, A1) | M3 (T-048) |
| 2026-12-12 18:51 | `49fdc11` | Claude Code (M3 session), committed by Max | SPEC-027 amendment A1; ISSUE-024 (opened 18:27) closed; tracker T-047 done (80.8%) | M3 (T-047, T-048) |
| 2026-12-12 18:54 | `23c127b` | Claude Code (architecture session), committed by Max | Architecture design spec with figures 1 to 3; `.gitignore` ignores `/.archify/` | Repository |
| 2026-12-12 18:54 | `a7c64d5` | Claude Code (architecture session), committed by Max | Architecture tab in the summary hub; SPEC-001 links the architecture spec | Repository |
| 2026-12-12 18:55 | `276cf1b` | Claude Code (coach session), committed by Max | Coach session record 2026-12-12 (MedCPT on WebGPU, WebLLM, architecture inventory, guardrails and hooks) | Repository |
| 2026-12-12 19:00 | `87fe001` | Claude Code (M3 session), committed by Max | MedCPT live run records the GPU adapter and cold load, and asserts allowlisted origins (SPEC-027 D5, M5); T-049 not marked done | M3 (T-049) |
| 2026-12-12 19:00 | `3fa9874` | Claude Code (M3 session), committed by Max | Tracker: T-048 evidence points at `77cfa21` after the history rewrite. The M3 session rewrote unpushed commits only, and `origin/main` remains an ancestor of HEAD | M3 (T-048) |
| 2026-12-12 19:13 | `50d7469` | Claude Code (SPEC-027 session), committed by Max | Rating sheet lists only unrated pairs; `rank:merge` adds new ratings without overwriting real ones (SPEC-027 D5) | M3 (T-050) |
| 2026-12-12 19:20 | `b7fd7e3` | Claude Code (SPEC-027 session), committed by Max | Pin the MedCPT fp16 model revision `df98c97` in `web/lib/config.ts` (SPEC-027 D1) | M3 (T-051) |
| 2026-12-13 00:03 | `7e69288` | Claude Code (SPEC-027 session), committed by Max | `MEDCPT_LOAD_TIMEOUT_S = 300` from the measured cold load (70,328 ms, ceil(4 × 70.3 / 30) × 30), SPEC-027 amendment A2; both live run files committed | M3 (T-051) |
| 2026-12-13 07:32 | `d1101fe` | Claude Code (SPEC-027 session), committed by Max | 11 new ratings merged (`eval/rank_relevance.json` 127 to 138); `score-rank-2026-12-13T12-21-49Z.json` PASS; ISSUE-023 update | M3 (T-052) |
| 2026-12-13 07:39 | none | Max (row written by Claude Code at Max's instruction, "add your draft as my RESULT row") | RESULT-SPEC027-MEDCPT-20261213: gate PASS, `SHOW_MEDCPT` stays `false`; Max signed off SPEC-027 | M3 |
| 2026-12-13 07:40 | `b2dd1cf` | Claude Code (SPEC-027 session), committed by Max | Tracker: RESULT row; T-049 to T-052 done (90.4%) | M3 (T-049 to T-052) |
| 2026-12-13 07:45 | `e7b7a2d` | Record, committed by Max | MedCPT passed its test, not on the public site; 19:02 status record | Repository |
| 2026-12-13 07:48 | `0bf495a` | Record, committed by Max | Progress sync after the SPEC-027 sign-off (90.4%) | Repository |
| 2026-12-13 09:10 | `935a72e` | Record, committed by Max | 07:49 status record after the push of `0bf495a` (90.4%) | Repository |
| 2026-12-13 09:32 | `f9c6bd1` | Record, committed by Max | SPEC-029 (admin page from committed results) accepted (decisions.md row ACCEPT-SPEC-029-20261213); M4 build plan `docs/superpowers/plans/M4_BUILD_PLAN_12132026.md` with 7 tasks | M4 |
| 2026-12-13 09:32 | `5d4fbfb` | Claude Code, committed by Max | M4 Task 1: weekly search run and LangSmith search upload (`web/scripts/search-weekly.ts`, `search-upload.ts`, tests; scripts `eval:search:weekly` and `eval:search:upload`) | M4 (T-040) |
| 2026-12-13 09:37 | `d3f1336` | Claude Code, committed by Max | M4 Task 2: weekly live search workflow `.github/workflows/search-eval.yml` (new, 44 lines) with one keyed upload step (SPEC-029 D1, D3, D5, D8); `ci.yml` gains `fetch-depth: 0` | M4 (T-040) |
| 2026-12-13 10:01 | `647744e` | Claude Code, committed by Max | M4 Task 3: eval results loader with public fields only (`web/lib/admin/results.ts`, `git.ts`, `types.ts`, synthetic fixtures, tests; SPEC-029 D9 to D13) | M4 (T-041) |
| 2026-12-13 10:01 | `56985d5` | Claude Code, committed by Max | M4 Task 4: build info, CI run link and deploy history (`web/lib/admin/build-info.ts`, `deploys.ts`, `eval/deploys.json`, tests; SPEC-029 D14, D15) | M4 (T-041) |
| 2026-12-13 10:08 | `b907a46` | Record, committed by Max | Tracker: the deferred minor findings in one list (`00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`, 30 rows, 28 open) and task T-053 to triage them (89.2%, 66 of 74 points) | Repository / M4 |
| 2026-12-13 10:27 | none | GitHub Actions | CI run 49127819282 on `b907a46` (started 10:27 EST): success, including python, web and deploy | M4 |
| 2026-12-13 10:32 | `322dc14` | Claude Code wrote, committed by Max | M4 Task 5 (T-041 part 3): static `/admin` page (`web/app/admin/page.tsx`), components, view model `web/lib/admin/view.ts`, footer link, 19 unit tests plus 1 regression test, browser tests; 8 files, 640 insertions; 0 Critical, 0 Important, 7 Minor (2 fixed, 5 for T-053); vitest 1,422 of 1,422 | M4 (T-041) |
| 2026-12-13 10:44 | none | GitHub Actions | CI run 49129556076 on `322dc14` (started 10:44 EST): success, including python, web (browser tests with the new `/admin` tests) and deploy | M4 |
| 2026-12-13 11:04 | `98229c6` | Record, committed by Max | Progress sync at `322dc14` (status 10:47, docs, ETL log, tracker, hub) | Repository / M4 |
| 2026-12-13 11:04 | `fc84cb8` | Claude Code, committed by Max | ISSUE-025 fix: `check_committed.sh` clean copy is a shared clone so tests that read git history run; regression test | Repository / M4 |
| 2026-12-13 11:15 | `c71b60e` | Claude Code, committed by Max | M4 Task 6: `web/e2e/privacy-requests.spec.ts`, the notice names every host the page contacts (SPEC-029 D17) | M4 (M4.G) |
| 2026-12-13 11:32 | `c357e21` | Claude Code, committed by Max | M4 final-review fixes: batched adding-commit lookup, failed weekly run keeps its file, wider workflow guards, upload prints its count; 9 files | M4 (T-040, T-041) |
| 2026-12-13 11:51 | `a0eb63f` | Record, committed by Max | M4 deferred minors moved from the build ledger; final-review fixes closed | M4 (T-053) |
| 2026-12-13 12:53 | `ee51f03` | Record, committed by Max | SPEC-030 accepted (ACCEPT-SPEC-030-20261213) and its build plan | M4 (T-054) |
| 2026-12-13 12:58 | none | Max | M4 gate signed off (SIGNOFF-M4-20261213) | M4 (M4.G) |
| 2026-12-13 14:24 | `c6ac5ba` | Claude Code, committed by Max | SPEC-030 code: answer scores, summary written by code, pages of 10, scroll buttons, example questions; 30 files, 1,621 insertions; vitest 1,497 of 1,497 | M4 (T-054) |
| 2026-12-13 14:34 | `116f602` | Record, committed by Max | M4 sign-off records in `decisions.md` (GATE-M4, SIGNOFF-M4-20261213); pushed, CI deploy passed (Max's report) | M4 (M4.G) |
| 2026-12-13 about 15:07 | none | Max | SPEC-030 signed off after the AC14 review, 0 wrong values (SIGNOFF-SPEC-030-20261213) | M4 (T-054) |
| 2026-12-13 16:20 | `cbb7543` | Record, committed by Max | SIGNOFF-SPEC-030 row, 25 `S30-*` deferred minors (21 open), tracker: T-040, T-041, M4.G done, T-054 added (96.1%, 74 of 77 points) | M4 |
| 2026-12-13 13:08 | none | GitHub Actions | Weekly search eval run 49144866757, started by hand: 10 of 10 returned, 6 top-5 papers unrated (`eval/results/score-search-2026-12-13T18-08-51Z.json`) | M4 (T-040) |
| 2026-12-13 16:38 | `58e633f` | Record, committed by Max | Weekly run 49144866757 rated and re-scored, 10 of 10 (SPEC-029 D5); Max's ratings added to `eval/relevance.json` | M4 (T-040) |
| 2026-12-13 16:45 | `09eff64` | Record, committed by Max | Progress sync at `cbb7543` (status 16:23, docs, README, build log, architecture guide, matrix, hub); pushed with `cbb7543` and `58e633f` | Repository / M4 |
| 2026-12-13 17:06 | `8754319` | Record, committed by Max | Follow-up sync at `09eff64` (status 16:48, docs, build log, architecture guide, matrix, hub); the first push missed, the second landed | Repository / M4 |
| 2026-12-13 17:13 | `e12d049` | Claude Code (another session), committed by Max | ISSUE-026 resolved: the ISSUE-025 regression test in `tests/test_check_committed.py` now replays `c357e21`, whose admin lookup is batched, so it no longer passes vitest's 5-second limit | M4 (T-041) |
| 2026-12-13 17:14 | `aadde64` | Claude Code, committed by Max | SPEC-030 docs: Figure 4 `docs/architecture/figures/fig-4-answer-flow.html` (new, /archify; automated checks pass, browser check blocked by the sandbox), `MULTI_AGENT_WORKFLOW.md` (findings and summary by code, Figure 4 link, failure-mode row names `checkPicks`), user manual 0.5 (pages of 10, scroll buttons, example questions); both pushed on the second try | M4 (T-054) |
| 2026-12-13 17:24 | `b468b73` | Record (another session), committed by Max | ISSUE-026's `commit:` field set to `e12d049`, index row updated | M4 (T-041) |
| 2026-12-13 17:25 | `ecd1e48` | Record, committed by Max | Progress sync at `b468b73` (status 17:19, docs, build log, architecture guide, matrix, hub); CI run 67 passed | Repository / M4 |
| 2026-12-13 17:52 | none | Max | SPEC-027 amendment A2 accepted, `MEDCPT_LOAD_TIMEOUT_S` 300 (AMEND-SPEC-027-A2-20261213) | M3 (SPEC-027) |
| 2026-12-13 17:55 | `73d2f07` | Claude Code (another session), committed by Max | T-053 fix wave: 10 deferred minors fixed (pager focus, "none shown" summary, admin headline, build-info run link, sr-only text and table caption, `timeout-minutes: 15` on the search job, two tests, config comments); deferred list triaged; 19 files; CI run 68 passed | M4 (T-053) |
| 2026-12-13 18:01 | `de64c79` | Record (another session), committed by Max | Deferred-list rows marked fixed in `73d2f07`; CI run 69 passed | M4 (T-053) |
| 2026-12-13 18:02 | none | GitHub Actions | Search eval run 49176218032 (run 2), started by hand on `73d2f07` after Max added the `LANGSMITH_API_KEY` secret: uploaded 10 examples to `papergraph-lite-search` (Max read the log); `hitAt5` 10, `complete` false. Run 1's score was uploaded from Max's terminal before it | M4 (T-040) |
| 2026-12-13 18:13 | `3cd1611` | Claude Code, committed by Max | ISSUE-027 (weekly search run missing from LangSmith), `workaround`: no secret, so the upload skipped and stayed green; CI run 70 passed | M4 (T-040) |
| 2026-12-13 18:23 | `8a40632` | Claude Code, committed by Max | Build log and architecture guide synced to `3cd1611` | Repository / M4 |
| 2026-12-13 18:29 | `5939dba` | Record (another session's 18:18 sync), committed by Max | Status 18:18, README and docs links, matrix, hub and dashboard | Repository / M4 |
| 2026-12-13 18:33 | none | Max | T-053 confirmed done: "T-053 is done, record it" | M4 (T-053) |
| 2026-12-13 18:35 | `512e402` | Record (another session), committed by Max | Tracker dashboard re-drawn after T-053 was recorded | M4 (T-053) |
| 2026-12-13 18:37 | `e1effa9` | Project-tracker agent, committed by Max | T-053 done with 4 evidence checks (`73d2f07`, `de64c79`, the deferred list, AMEND-SPEC-027-A2); tracker 97.4% (75 of 77 points), 42 of 43 tasks | M4 (T-053) |
| 2026-12-13 18:52 | `74c2ec3` | Record (progress sync), committed by Max | 18:41 progress sync at `e1effa9`: status, README and docs at 97.4%, build log marker `e1effa9`, matrix, hub | Repository / M4 |
| 2026-12-13 18:53 | none | Max | AMEND-SPEC-029-A1, CLOSE-SPEC-017, SETTLE-SPEC-028-QUESTIONS (fix-it round) | M4 |
| 2026-12-13 19:00 | `57bba6d` | Claude Code, committed by Max | SPEC-029 A1: a skipped LangSmith upload warns on the run (`search-upload.ts` and its test); ISSUE-027 resolved; SPEC-017 closed; SPEC-028 questions settled; ISSUE-022 and ISSUE-025 hashes | M4 (T-040) |
| 2026-12-14 08:38 | `79ccb77` | Claude Code, committed by Max | Weekly run 49176218032 rated by Max (5 papers) and re-scored: 10 of 10 returned, 10 of 10 hit, PASS (SPEC-029 D5); the run file itself stays local | M4 (T-040) |
| 2026-12-14 08:38 | `4e8366f` | Claude Code, committed by Max | SPEC-030 "What I learned", Max's chosen paragraphs | M4 (T-054) |
| 2026-12-14 18:29 | `710f414` | Max (no co-author line) | Marketing blog drafts and links to the two live posts, 8 files | Repository |
| 2026-12-14 19:29 | none | Max | SPEC-031 accepted | M5 |
| 2026-12-14 19:32 | none | Max | SPEC-032 accepted for an offline replay (later closed, Option D) | M5 |
| 2026-12-14 19:39 | `e953205` | Claude Code, committed by Max | SPEC-031 accepted (ACCEPT-SPEC-031-20261214); M5 build plan `docs/superpowers/plans/M5_BUILD_PLAN_12142026.md` (8 tasks) | M5 |
| 2026-12-14 19:59 | `687102b` | Claude Code, committed by Max | Test that the test-set picker keeps out all development PMIDs (AC6); T-055 to T-060 added to the tracker as todo; T-019 resumes at T-060 | M5 (plan Task 1) |
| 2026-12-14 19:59 | `6cade92` | Claude Code, committed by Max | `listCandidates` (`web/lib/evidence/candidates.ts`): every number in a sentence becomes a candidate with an ID, exact text, value, interval and duration word; percentages, p-values, years, citation brackets skipped (SPEC-031 D1) | M5 (plan Task 2, T-055) |
| 2026-12-14 20:03 | none | Max | Ran the picker and froze test set 4's PMID list | M5 (T-058) |
| 2026-12-14 20:25 | `061e0fb` | Claude Code, committed by Max | CI: queue Pages deploys in concurrency group `pages` (ISSUE-028 opened and closed) | Repository |
| 2026-12-14 20:25 | `a6ae418` | Claude Code, committed by Max | Fourth metric test set's PMID list frozen: 30 PMIDs, sha256 recorded (FREEZE-METRIC-PMIDS-TEST4-20261214) | M5 (T-058) |
| 2026-12-14 20:26 | `4c2e266` | Claude Code, committed by Max | Closed-choice label request and parser (`web/lib/evidence/label-prompt.ts`, `LABEL_SCHEMA`, `parseLabels` keeps only `{id, kind}`); `generate()` takes an optional schema (SPEC-031 D2) | M5 (plan Task 3, T-055) |
| 2026-12-14 20:29 | `2b91d24` | Claude Code, committed by Max | SPEC-032 closed after its offline replay failed (Option D); summary-check and replay code kept as the record, not wired into the site | M5 (side spec) |
| 2026-12-14 20:34 | `d83ba10` | Claude Code, committed by Max | `labelMetrics`: one label call per paper, every label checked (`auc` in [0, 1]; `or`/`hr`/`rr` > 0 and inside any interval; `n` whole ≥ 1; `follow_up` only with a duration word); value and interval always from the candidate; drops listed with reasons; `METRIC_LABEL_TIMEOUT_S` `null` until set (SPEC-031 D3, D9) | M5 (plan Task 4, T-055) |
| 2026-12-14 20:44 | `d7c5ccb` | Committed by Max | Marketing: blog posts without the persona and audience line; the blog guide says pushing `master` publishes the site | Repository |
| 2026-12-14 20:45 | `a665440` | Another session, committed by Max | ISSUE-027 reopened: runs 49426721620 and 49429377922, and run 49176218032 too, skipped the upload; the key is an Actions variable, not a secret. The 2026-12-13 18:02 row's "uploaded 10 examples" is wrong | M4 (T-040) |
| 2026-12-14 20:51 | `3280e10` | Claude Code (M5 session), committed by Max | Plan Task 5 (SPEC-031 D4, D10): the cards and comparison table take metrics only from labelMetrics, for the visible page, after the visitor loads the model, and only while a label timeout exists (none in the public build). One shared model for the answer panel and the cards (`web/lib/answer/shared-model.ts`), calls run one at a time; `use-page-metrics.ts` labels one paper at a time and a page change aborts the old run; `generate()` gains `onStart` so the label timeout counts run time only (review fix, ruling T5-R8). 22 files. Review passed after one fix round; Max ran the browser tests (passed) and the built site has no `__loadSharedModel` | M5 (plan Task 5, T-056) |
| 2026-12-14 20:53 | `57e07cf` | Record (progress sync), committed by Max | 20:40 progress sync at d83ba10 (status, README and docs at 90.4%, build log marker a665440, architecture spec with iCite live and Figure 3, matrix, hub); message fixed by amend before the push | Repository / M5 |
| 2026-12-14 20:57 | none | GitHub Actions | CI run 49442216910 on `57e07cf`: python, web and deploy jobs passed (deploy 01:57:28 UTC); runs on `2b91d24` and `d7c5ccb` passed too. GitHub `main` = `57e07cf` | Repository |
| 2026-12-14 20:58 | none | Max | Blog repo `8f51e07` pushed: both PubIntelligence posts live without the persona (Pages run 49442570794 passed) | Repository |
| 2026-12-14 21:04 | `680ca42` | Claude Code (M5 session), committed by Max | Plan Task 6 (SPEC-031 D7): live metric run on the browser model through an eval-only hook loaded by a literal-guarded dynamic import, `score:metrics --found`, and a test-4 guard (`METRICS_SET=test4` needs `METRICS_GATE_RUN=1`); 20 files; review passed after one fix round | M5 (plan Task 6, T-057) |
| 2026-12-14 21:04 | none | GitHub Actions | Search eval run 49443660058 on `57e07cf`, dispatched through the API with Max's approval after Max added the `LANGSMITH_API_KEY` secret: upload step logged "Uploaded 10 examples to LangSmith dataset papergraph-lite-search"; 10 of 10 returned, 10 of 10 hit at 5 | M4 (T-040) |
| 2026-12-14 21:09 | `63c855e` | Another session, committed by Max | ISSUE-027 closed again with run 49443660058 as its verification; the repository variable still exists | M4 (T-040) |
| 2026-12-14 21:13 | `cbb8be6` | Claude Code (sync), committed by Max | 21:01 progress sync at `57e07cf`: status file, README and documentation, build log to `63c855e`, architecture spec, traceability matrix, summary hub, dashboard | Repository / M5 |
| 2026-12-15 08:02 | `9e7dd63` | Claude Code, committed and pushed by Max | README: About the Name listed in the table of contents | Repository |
| 2026-12-15 08:03 | `45c7106` | Claude Code (M5 session), committed by Max | Plan Task 7W (DECISION-METRICS-WAITING-TEXT-20261214): the cards and comparison table say when metrics are waiting, unreadable or need WebGPU, and "Not stated in the abstract" only when the paper was labelled and nothing passed the checks; display only, `SHOW_METRICS` stays `false`; two reviews approved, 1,650 tests; CI run 49546688660 passed (python, web and deploy; deploy 13:08:10 UTC) | M5 (plan Task 7W) |
| 2026-12-15 08:05 | `820da3f` | Claude Code (M5 session), committed by Max | ISSUE-029 (owner commands run from the wrong folder), `workaround`: run owner commands with the project-root prefix in a second terminal tab; not pushed at 08:07 | Repository |
| 2026-12-15 08:29 | `8a9ae33` | Record (progress sync), committed by Max | 08:07 progress sync at `820da3f`: status 08:07 with its milestone figure, README and docs, build log marker `820da3f`, architecture spec, matrix, hub and dashboard | Repository / M5 |
| 2026-12-15 (time not recorded) | none | GitHub Actions | CI run 49551659115 on `8a9ae33` passed | Repository |
| 2026-12-15 20:23 | `d8323ff` | Project-tracker agent, committed by Max | T-055 (`6cade92`, `4c2e266`, `d83ba10`), T-056 (`3280e10`, `45c7106`) and T-057 (`680ca42`) recorded done; T-019's title names the fourth test set; Task 7W recorded under T-056 | M5 (T-055 to T-057) |
| 2026-12-15 (time not recorded) | none | GitHub Actions | CI run 49693396580 on `d8323ff` passed | Repository |
| 2026-12-15 (time not recorded) | none | GitHub Actions | Search eval run 49693783356 passed, after Max deleted the `LANGSMITH_API_KEY` repository variable and re-added the Actions secret | M4 (T-040) |
| 2026-12-15 20:54 | `5b3ee84` | Claude Code (M5 session), committed by Max | ISSUE-030 at `workaround` (transient: the model loaded on the next three runs); `ModelError` keeps WebLLM's error (`web/lib/answer/model.ts`, `metrics-eval-hook.tsx`, tests) | M5 |
| 2026-12-15 20:54 | `f7ff0e7` | Claude Code (M5 session), committed by Max | SPEC-031 prompt change 1, short IDs c1, c2… (DECISION-METRICS-PROMPT-CHANGE-1-20261215), and change 2, stricter labelling rules (DECISION-METRICS-PROMPT-CHANGE-2-20261215); `label-prompt.ts`, `label-metrics.ts` and tests | M5 (T-059) |
| 2026-12-15 20:55 | `5299076` | Claude Code (M5 session), committed by Max | Development runs and scores for the original prompt, change 1 and change 2 (`metrics-found-*` files hold PMID, kind, value and unit only); DEV-STOP-SPEC-031-20261215; SPEC-033 accepted (ACCEPT-SPEC-033-20261215); 23 files | M5 (T-059) |
| 2026-12-15 20:55 | `656ab8e` | Claude Code (M5 session), committed by Max | Plan Task 1 (SPEC-033 D1): `listCandidates` reads space-grouped numbers and `million`/`billion`; SPEC-033 spec and `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (9 tasks); T-061 to T-067 added; review Approved, 0 Critical or Important; 1,663 tests | M5 (plan Task 1, T-061) |
| 2026-12-15 (time not recorded) | none | GitHub Actions | CI run 49698119065 on `656ab8e` passed with its deploy. GitHub `main` = `656ab8e` | Repository |
| 2026-12-15 21:06 | `6fed14e` | Claude Code (M5 session), committed by Max | Plan Task 2 (SPEC-033 D2): `web/lib/evidence/metric-features.ts`, 44 binary features per candidate (cue distance per kind, the word after, shape, pattern families); review Approved, 0 Critical or Important; 1,674 tests | M5 (plan Task 2, T-061) |
| 2026-12-15 21:06 | `50bbe2e` | Claude Code, committed by Max | DECISION-SPEC-031-TRACKER-TASKS-20261215 (Max approved 21:04 EST): T-059 done (`f7ff0e7`, `5299076`); T-058 and T-060 removed as superseded by T-066 and T-067; plan Task 8 gains Step 6, the hook-leak fix (post-build check on `out/`, literal-guarded dynamic import); tracker 45 of 56 → 46 of 54 tasks | M5 (T-058 to T-060) |
| 2026-12-15 21:13 | `c2cf8fa` | Claude Code (M5 session), committed by Max | Plan Task 3 (SPEC-033 D3, D4): `web/lib/evidence/train-metric-scorer.ts`, deterministic L2-regularised logistic regression per kind by batch gradient descent, thresholds from out-of-fold scores; review Approved on Opus, 0 Critical or Important; 1,682 tests. Not pushed at 21:15, with `6fed14e` and `50bbe2e` | M5 (plan Task 3, T-061) |
| 2026-12-15 21:21 | `8e913bb` | Claude Code (M5 session), committed by Max | Plan Task 4 (SPEC-033 D4): `pickMetrics` in a browser-safe `web/lib/evidence/metric-scorer.ts`, the SPEC-031 checks moved to `metric-checks.ts`, a Node-only weights hash and placeholder weights; review Approved, 0 Critical or Important; 1,698 tests | M5 (plan Task 4, T-061) |
| 2026-12-16 00:44 | `4a9f17b` | Record (progress sync), committed by Max | 21:15 progress sync at `c2cf8fa`: status, milestone images, docs, build log marker `c2cf8fa`, architecture spec, matrix, hub and dashboard | Repository / M5 |
| 2026-12-16 00:45 (05:45Z) | none | GitHub Actions | CI run 49728997556 on `4a9f17b`: python passed; web failed at the unit tests (`train-metric-scorer.test.ts:101` timed out at 5,000 ms); deploy skipped (ISSUE-031) | Repository / M5 |
| 2026-12-16 00:50 | `27f1a0b` | Record, committed by Max | ISSUE-031 opened: CI unit tests time out on the trainer's out-of-fold test, so the deploy is skipped | M5 (T-061) |
| 2026-12-16 00:55 | `5b06c3d` | Claude Code (M5 session), committed by Max | ISSUE-031 fix, option 1 chosen by Max: the out-of-fold test trains once per fold, 6 `trainScorer` calls instead of 22; assertions and tolerance unchanged; locally 2,389 ms → 662 ms | M5 (T-061) |
| 2026-12-16 00:55 | `7f7f68d` | Claude Code (M5 session), committed by Max | Plan Task 5 (SPEC-033 D3, D5): `npm run train:metric-scorer` trains on the 90 development abstracts and writes one `train-metrics-heldout-<set>-<stamp>.json` per held-out set (renamed from the plan's `score-metrics-heldout-*` after the Opus review's 1 Important finding); re-review passed; 1,712 tests | M5 (plan Task 5) |
| 2026-12-16 00:57 | `6f0f127` | Record, committed by Max | ISSUE-031 resolved (fix `5b06c3d`) | M5 (T-061) |
| 2026-12-16 01:07 (06:07:09Z) | none | GitHub Actions | CI run 49731534477 on `6f0f127`: python, web and deploy passed (deploy 06:07:09 UTC). The first push of `5b06c3d` had missed, so this is the fix's real CI pass | Repository / M5 |
| 2026-12-16 02:29 | `16a23bd` | Record, committed by Max | ISSUE-031 correction: CI run 49731534477 on `6f0f127` is the real pass | M5 (T-061) |
| 2026-12-16 02:34 (07:34:09Z) | none | GitHub Actions | CI run 49744288815 on `16a23bd` passed and deployed (deploy 07:34:09 UTC). GitHub `main` = `16a23bd` | Repository |
| 2026-12-16 02:36 | none | Max | Approves recording T-061 done (evidence `656ab8e`, `6fed14e`, `c2cf8fa`, `8e913bb`); the `tasks.yaml` edit isn't committed at 04:33 | M5 (T-061) |
| 2026-12-16 05:36 | `bd39b6d` | Committed by Max | T-061 recorded done with `656ab8e`, `6fed14e`, `c2cf8fa` and `8e913bb` (the 02:36 approval) | M5 (T-061) |
| 2026-12-16 05:40 | `35bb064` | Record (progress sync), committed by Max | 04:33 progress sync at `16a23bd`: status, images, docs, build log marker `16a23bd`, architecture spec, matrix, hub | Repository / M5 |
| 2026-12-16 05:44 (10:44:28Z) | none | GitHub Actions | CI run 49777373686 on `35bb064`: python, web and deploy passed (deploy 10:44:28 UTC) | Repository |
| 2026-12-16 07:58 (12:58Z) | none | Max | `npm run train:metric-scorer`, the first scored held-out run: exit 1, the D5 bar missed in every rotation (precision / recall: dev1 1.000 / 0.345, dev2 1.000 / 0.500, dev3 0.933 / 0.483) | M5 (held-out run) |
| 2026-12-16 about 08:00 | none | Max | Approves recording T-062 done (evidence `7f7f68d`) | M5 (T-062) |
| 2026-12-16 08:01 | `565eeba` | Project-tracker agent, committed by Max | T-062 recorded done with `7f7f68d` (plan Task 5, the training script); tracker 81 of 88 points. The first push missed (ISSUE-029); the second landed | M5 (T-062) |
| 2026-12-16 08:02 (13:02Z) | none | Max | `npm run train:metric-scorer` again: exit 1, results identical apart from the date (training is deterministic) | M5 (held-out run) |
| 2026-12-16 08:05 | none | Max | Stops M5 under SPEC-033 D5 ("Stop now under D5"): DEV-STOP-SPEC-033-20261216. No change spent; plan Tasks 6 to 9 not built or run; gate not run; test4 unseen | M5 |
| 2026-12-16 08:05 (13:05:31Z) | none | GitHub Actions | CI run 49802710071 on `565eeba` passed (deploy 13:05:31 UTC) | Repository |
| 2026-12-16 08:10 | `fa3bae0` | Record, committed by Max | DEV-STOP-SPEC-033-20261216 in `00_PROJECT_TRACKER/decisions.md`, and six held-out result files, `eval/results/train-metrics-heldout-<dev1\|dev2\|dev3>-2026-12-16T12-58-21Z.json` and `…T13-02-12Z.json`. The first push missed (ISSUE-029); the second landed with `6eb9c8a` | M5 |
| 2026-12-16 08:11 | `6eb9c8a` | Claude Code (M5 session), committed by Max | Trained weights kept as a record in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (sha256 `33612f71…`); `web/lib/evidence/metric-scorer-weights.json` stays the placeholder (all thresholds null), so the two placeholder tests still pass | M5 |
| 2026-12-16 08:14 (13:14:56Z) | none | GitHub Actions | CI run 49804671967 on `6eb9c8a` passed (deploy 13:14:56 UTC). GitHub `main` = `6eb9c8a`. Live site: 200, CSP `connect-src` unchanged, no `__papergraphMetricsEval` or `pickMetrics` in the bundle; `__loadSharedModel` still present, inert | Repository |
| 2026-12-16 (time not recorded) | none | Max | Accepts SPEC-034 (ACCEPT-SPEC-034-20261216): T-019 closed as not passed, T-063 to T-067 removed, the test-hook fix split out as T-068, two ways to reopen parked (D5, D6) | M5 (T-019) |
| 2026-12-16 08:42 | `fa0cbe5` | Claude Code, committed by Claude Code, pushed by Max | SPEC-034 accepted (ACCEPT-SPEC-034-20261216); ISSUE-032 opened (`workaround`); lessons pages "Parked for a Later Date"; coach project map; tracker: T-019 closed-not-passed note, T-063 to T-067 removed, T-068 added; 8 files | M5 (T-019) |
| 2026-12-16 08:42 | `b43247c` | Claude Code, committed by Claude Code, pushed by Max | T-068 (SPEC-034 D4): `web/next.config.ts` always defines the five test flags as "" unless a test build sets them; `shared-model.ts` loads the scripted test model only through a dynamic import inside the literal flag check; new `web/scripts/check-no-test-hooks.mjs` appended to `build`; 17 new tests; vitest 1,729 of 1,729, tsc and eslint clean; the four pre-fix test-build folders fail the new check, as expected | M5 (T-068) |
| 2026-12-16 08:42 to 08:47 | none | Max | `npm run build:e2e` passed with the new `check-no-test-hooks` step | M5 (T-068) |
| 2026-12-16 08:47 | `880d7ee` | Claude Code, committed by Claude Code, pushed by Max | T-068 recorded done with `b43247c`; tracker 82 of 84 points, 49 of 50 tasks | M5 (T-068) |
| 2026-12-16 (time not recorded) | none | Max | Pushes `fa0cbe5`, `b43247c` and `880d7ee`: the first attempt missed (ISSUE-029), the second landed. GitHub `main` = `880d7ee`, verified on 2026-12-16 through the GitHub connector. CI results in the next two rows | Repository |
| 2026-12-16 08:50 (13:50:18Z) | none | GitHub Actions | CI run 49811466495 on `b43247c` passed and deployed (deploy 13:50:18 UTC): the T-068 fix is live | Repository / M5 (T-068) |
| 2026-12-16 08:52 (13:52:07Z) | none | GitHub Actions | CI run 49811813832 on `880d7ee` passed and deployed (deploy 13:52:07 UTC). GitHub `main` = `880d7ee` | Repository |
| 2026-12-16 08:52 | `f707320` | Claude Code (another session), committed by Claude Code, pushed by Max | T-019's evidence names ACCEPT-SPEC-034-20261216 instead of `GATE-M5-METRICS-PASS`, a pass row that never existed; 1 line in `tasks.yaml`. With passing evidence, the tracker showed the closed gate as READY (fixed in `ae405aa`) | M5 (T-019) |
| 2026-12-16 09:00 | `63b6659` | Record (progress sync), committed by Claude Code, pushed by Max | The 08:19 and 08:48 progress syncs: status files, milestone images, documentation, this log (marker `880d7ee`), README, architecture spec, matrix, hub, dashboard and tracker; the 08:19 files kept as the dated record; 21 files | Repository / M5 |
| 2026-12-16 09:04 | `0e9076d` | Record, committed by Claude Code, pushed by Max | This log notes that `f707320` is on GitHub `main`; hub regenerated; 2 files | Repository |
| 2026-12-16 09:07 | none | Claude Code | Live bundle check: 13 JS chunks from the home page and `/admin/`, all HTTP 200; no `__loadSharedModel`, `createScriptedModel`, scripted labels or test flag names; controls found. T-068 confirmed live. Recorded in this log and the hub in `c891c87` (09:09), committed by Claude Code, pushed by Max | Repository / M5 (T-068) |
| 2026-12-16 09:07 | `8f6a959` | Claude Code, committed by Claude Code, pushed by Max | The traceability matrix shows a gate closed as not passed (or "Gate failed") in red, not "In progress"; `status_from_state` ignores bold marks; `scripts/traceability_matrix.py`, 6 new tests, matrix and hub regenerated; pytest 162 passed, 1 skipped | Repository / M5 (T-019) |
| 2026-12-16 09:09 | `d8cac88` | Claude Code (marketing session), committed by Claude Code, pushed by Max | LinkedIn post drafts kept out of the repository: `.gitignore` ignores `/marketing/blog/LINKEDIN_POST_*.md`, and `marketing/blog/README.md` lists the draft as gitignored | Repository |
| 2026-12-16 09:12 | `695c82b` | Claude Code (another session), committed by Claude Code, pushed by Max | `.gitignore` keeps weekly run 49176218032's raw search result (`score-search-2026-12-13T23-03-38Z.json`) local on purpose, as decided in `79ccb77`; its rated re-score is committed | Repository |
| 2026-12-16 09:12 to 09:18 | none | Claude Code | Checks for the 09:21 sync: vitest 1,729 of 1,729 in 84 files, tsc and eslint clean (at `695c82b`); pytest 162 passed, 1 skipped, 1 deselected (at `ae405aa`) | Repository |
| 2026-12-16 09:18 | `ae405aa` | Claude Code, committed by Claude Code, pushed by Max | T-019's evidence removed, so the closed gate no longer shows READY (status stays `blocked`; history entry added; tracker ready and drift lists empty); dated correction under DEV-STOP-SPEC-033-20261216 in `decisions.md` (`12-58-21Z` is the first run, `13-02-12Z` the second); dashboard, matrix and hub regenerated; pytest 162 passed, 1 skipped | M5 (T-019) |
| 2026-12-16 (times not recorded) | none | Max | Pushes each commit group from `f707320` to `ae405aa` from the terminal and checks GitHub `main` after each: every push landed. GitHub `main` = `ae405aa`, verified through the GitHub connector. CI for these commits not recorded (the sandbox can't reach GitHub Actions). *Update 2026-12-17:* now recorded as passed, through the GitHub Actions API (see the 2026-12-17 GitHub Actions row) | Repository |
| 2026-12-16 09:21 | none | Claude Code | Label fix for dev3 PMID 40924423 written in `eval/metric_labels_test3.json`, and DECISION-DEV3-LABEL-FIX-20261216 recorded, after Max approved it at 09:21 EST; uncommitted until `d01819f` | M5 (T-019) |
| 2026-12-16 12:41 | `6456d2a` | Record (progress sync), committed by Max (Claude Code co-author), pushed by Max on 2026-12-17 with `d01819f` | The 09:21 progress sync at `ae405aa`: status file `PROJECT_STATUS_12162026_0921`, milestone images, README, project documentation, this log (marker `ae405aa`, 9 new rows) and the architecture design spec header; matrix, hub and dashboard regenerated; 13 files. GitHub `main` stayed at `ae405aa` until the 2026-12-17 push | Repository |
| 2026-12-17 (time not recorded) | none | GitHub Actions (read through its API) | CI for `f707320` to `ae405aa` recorded as passed: 49813565175 (`f707320`), 49814966135 (`0e9076d`), 49815537073 (`8f6a959`), 49816085803 (`c891c87`), 49816870306 (`695c82b`) and 49817953423 (`ae405aa`; deploy 14:22:46 UTC = 09:22 EST on 2026-12-16). Live check after the `ae405aa` deploy (2026-12-16): home and `/admin/` HTTP 200, last-modified 14:22:41 GMT, CSP `connect-src` unchanged; no `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel` or `pickMetrics` in the bundle | Repository |
| 2026-12-17 19:16 | `d01819f` | Claude Code (written 2026-12-16 09:21), committed and pushed by Max | DECISION-DEV3-LABEL-FIX-20261216 (approved by Max 2026-12-16 09:21 EST): in `eval/metric_labels_test3.json` (dev3), PMID 40924423's `follow_up` 112.9 changes from "years" to "months" (the abstract says months), and `n` 263657 and 5813 are removed (the two exposure groups of the 269 470 cohort, which the totals rule in `eval/schema.md` leaves out; 269470 stays). dev3 now has 30 papers and 114 values (`auc` 34, `hr` 42, `n` 35, `or` 2, `follow_up` 1; was 116, with `n` 37); sha256 `d0cbb9f5…` (was `0368c1f6…`). ISSUE-032's "what remains" note updated. No recorded result changes: SPEC-031 and SPEC-033 runs and `eval/results` files keep the old file's sha256, `follow_up` fired in no rotation, and SPEC-034 had already closed the M5 gate. Thresholds, the test4 freeze and `SHOW_METRICS=false` unchanged; 3 files | M5 (T-019) |
| 2026-12-17 19:17 | none | Max | Pushes `6456d2a` and `d01819f` together; the first push landed. GitHub `main` = `d01819f`, checked with `git ls-remote` at 19:17 EST; local and remote match | Repository |
| 2026-12-17 19:18 to 19:22 | none | Claude Code | Checks for this sync at `d01819f`: vitest 1,729 of 1,729 in 84 files; pytest 162 passed, 1 skipped, 1 deselected. Earlier, at 19:14 before the commit, `web/tests/evals/metrics-live-set.test.ts` (reads the labels file) passed 6 of 6 on the same labels file | Repository |
| 2026-12-17 19:20 (00:20:52Z) | none | GitHub Actions | CI run 50190864308 on `d01819f` passed and deployed (deploy 00:20:52 UTC): jobs python (00:17:17Z), web (00:20:33Z) and deploy (00:20:52Z). GitHub `main` = `d01819f` | Repository |
| 2026-12-17 19:24 | none | Claude Code | Live check after the `d01819f` deploy: home and `/admin/` return 200, last-modified Fri, 18 Dec 2026 00:20:46 GMT, CSP `connect-src` unchanged; across the 12 JS chunks from home and `/admin/` (1.8 MB), `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel`, `pickMetrics` and `runAnswer` each appear 0 times | Repository |
| 2026-12-17 19:30 | `45112c9` | Record (progress sync), committed by Max (Claude Code co-author), pushed by Max | The 19:17 progress sync at `d01819f`: status file `PROJECT_STATUS_12172026`, milestone images, README, project documentation, this log, the architecture design spec, traceability matrix, summary hub, dashboard, `tracker.md` and snapshots. Committed with a one-line `git commit -F` after the multi-line command twice failed to reach git; on GitHub `main` after the first push | Repository |
| 2026-12-17 19:38 | `86f2024` | Record (issue log), committed and pushed by Max | ISSUE-029 gains Approach steps 4 and 5: on 2026-12-17 a multi-line commit command twice never reached git (HEAD stayed at `d01819f`, `.git/index` untouched); the same command on one line with `git commit -F` landed `45112c9` first try. ISSUE-029 stays `workaround` | Repository |
| 2026-12-17 19:39 | none | Max | Max pushed `45112c9` and `86f2024`; GitHub `main` at `86f2024` (connector, 19:39 EST) | Repository |
| 2026-12-17 19:34 to 19:42 | none | GitHub Actions (CI); Claude Code (live check and checks) | CI run 50192907245 on `45112c9`: python, web and deploy passed (deploy 00:34:10 UTC = 19:34 EST). Live check at 19:36 EST after that deploy (last-modified 00:34:04 GMT): home, `/admin/` and 404 pages and all 13 JS chunks they load; `web/scripts/check-no-test-hooks.mjs` clean (0 of 13 chunks contain `__loadSharedModel`, `0.71 (95% CI` or `NEXT_PUBLIC_TEST`; controls `eutils.ncbi.nlm.nih.gov` in 1 chunk and `Llama-3.2` in 2). CI run 50194124690 on `86f2024`: python, web and deploy passed (deploy 00:41:58 UTC = 19:41 EST). Checks at `86f2024` (19:40 to 19:42 EST): vitest 1,729 of 1,729 in 84 files; tsc and eslint clean; pytest 162 passed, 1 skipped, 1 deselected; tracker refresh at 19:40 EST, ready and drift lists empty | Repository |
| 2026-12-17 19:49 | `4456cbc` | Record (progress sync), committed and pushed by Max | The 19:42 progress sync at `86f2024`: status file `PROJECT_STATUS_12172026_1942`, milestone images, README, project documentation, this log (marker `86f2024`), the architecture design spec header, traceability matrix, summary hub and dashboard; 13 files. The first pushes went to the wrong folder (a bare `git push` in a tab sitting in `CLAUDE_PLUGINS`); it landed with the `cd`-prefixed push (ISSUE-029, wrong-folder case) | Repository |
| 2026-12-17 19:58 | `31f7eae` | Max (decision); Claude Code, committed and pushed by Max | DECISION-M5-STAYS-CLOSED-20261217 (decided by Max at 19:58 EST, "leave M5 closed"): no reopening spec under SPEC-034 D7; D5 and D6 stay parked (ISSUE-032); T-019 stays blocked; `SHOW_METRICS` false; thresholds and the test4 freeze unchanged; tracker unchanged at 49 of 50; 1 file (`decisions.md`) | M5 (T-019) |
| 2026-12-17 about 20:10 | none | Max | Accepts DECISION-SHOW-ANSWER-ON-20261217: turn the cited answer on for the public site | M2 |
| 2026-12-17 20:12 | `608526a` | Claude Code, committed and pushed by Max | feat(answer): DECISION-SHOW-ANSWER-ON-20261217. `SHOW_ANSWER = true` in `web/lib/config.ts`, with the decision row SPEC-019 D1 requires, naming both M2 gate runs (`answers-2026-12-12T01-18-17Z` 10 of 10, `answers-2026-12-12T01-26-00Z` 9 of 10) and Max's review, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211). Opt-in (SPEC-002 D4): the "Short answer" panel and button show on the results page, and the model (about 1.8 GB, Llama-3.2-3B-Instruct-q4f16_1-MLC via WebLLM 0.2.89) downloads only after the click; the privacy notice names the model hosts. `SHOW_ANSWER_METRICS` (true) follows `answerShown()` (SPEC-030 D1); `SHOW_METRICS` stays false. Rollback: `SHOW_ANSWER = false` with its own decision row. Tests changed test-first, none skipped: `tests/config.test.ts`, `tests/answer-slot.test.ts`, `tests/privacy-notice.test.ts`, `tests/answer-panel.test.ts`, `e2e/metrics-off.spec.ts`, `e2e/privacy-requests.spec.ts`; README: seven lines that said the answer is off; 9 files; unit suite 1,733 of 1,733 | M2 |
| 2026-12-17 (time not recorded) | none | GitHub Actions | CI run 50199496781 on `608526a` failed at "Browser tests" (`npm run e2e`): `e2e/admin.spec.ts:50` "switched-off kinds carry Off on the site" failed in both the metrics-off and metrics-on projects (2 failed, 85 passed); deploy skipped, so the live site kept the answer off | Repository / M2 |
| 2026-12-17 20:19 | none | Claude Code (another session) | ISSUE-033 opened: the browser test still listed the answer as switched off; the `/admin` page was right to drop the tag | Repository |
| 2026-12-17 20:24 | `b1e59b8` | Claude Code, committed and pushed by Max | test(e2e): the admin page expects no off tag on the answer section (ISSUE-033) | Repository / M2 |
| 2026-12-17 20:27 (01:27:15Z) | none | GitHub Actions | CI run 50200844917 on `b1e59b8` passed and deployed: python 01:24:38Z, web 01:27:01Z, deploy 01:27:15Z. First deploy with the answer on | M2 |
| 2026-12-17 20:27 | none | Claude Code | Live check after the `b1e59b8` deploy (curl, sandbox, no real browser): home and `/admin/` 200; CSP `connect-src` unchanged; 12 JS chunks, 1,834,849 bytes (1,814,098 with the answer off); "Write a short answer" 1, "Built with Llama" 2, "Short answer" 1, the model ID 1, "Hugging Face" in the home page notice; `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel` and `pickMetrics` 0; `/admin` off tags only on rank (MedCPT) and metrics | Repository / M2 |
| 2026-12-17 20:28 | `366e520` | Record (issue log), committed and pushed by Max | docs(issue-log): close ISSUE-033 (resolved; pinned by `web/e2e/admin.spec.ts` "switched-off kinds carry Off on the site, and the answer and search carry none"). A push at 20:24 ran before this commit and had nothing to send; it landed later | Repository |
| 2026-12-17 20:29 | `ce3505f` | Record (issue log), committed and pushed by Max | docs(issue-log): ISSUE-033 gains an "Evidence Added" section quoting CI 50200844917. GitHub `main` = `ce3505f`, checked with `git ls-remote` at 20:31 EST; local and remote match | Repository |
| 2026-12-17 20:34 (01:34:52Z) | none | GitHub Actions | CI run 50201745657 on `ce3505f` passed and deployed: python 01:31:21Z, web 01:34:33Z, deploy 01:34:52Z | Repository |
| 2026-12-17 20:32 to 20:38 | none | Claude Code | Checks for this sync at `ce3505f`: vitest 1,733 of 1,733 in 84 files; `tsc --noEmit` clean; eslint clean; pytest 162 passed, 1 skipped, 1 deselected; tracker refresh at 20:32 EST, numbers unchanged | Repository |
| 2026-12-17 20:35 | none | Claude Code | Live check after the `ce3505f` deploy: the same results as at 20:27, with last-modified 01:34:46 GMT. Not checked: that no model host is contacted before the click (needs a browser; CI's `e2e/privacy-requests.spec.ts` passed it) and a real answer (needs WebGPU and a 1.8 GB download) | Repository / M2 |
| 2026-12-17 20:48 | `438c323` | Record (progress sync), committed by Max | docs(status): the 20:32 progress sync at `ce3505f`: status file `PROJECT_STATUS_12172026_2032`, milestone images `milestones_12172026_2032`, README, project documentation, this log (marker `ce3505f`), the architecture design spec, traceability matrix, summary hub and dashboard; 13 files, +566/−156 | Repository |
| 2026-12-18 (time not recorded) | none | Max | Accepts SPEC-036, the classic theme design ("Approve SPEC-036"), recorded as ACCEPT-SPEC-036-20261218 in `decisions.md` | Site design (no tracker task) |
| 2026-12-19 08:54 | `f8d88c3` | Claude Code, committed by Max | feat(web): the site takes the classic theme design, in light and dark (SPEC-036). New palette in both themes; Geist and Geist Mono from `geist` 1.10.0 (exact pin, OFL-1.1, bundled, no outside font request, CSP unchanged); labelled Light/Dark switch; new header and hero; "How it works" strip; three columns from `xl`; restyled cards, table and filters; answer panel dark in both themes; "Why trust it" card. Graph, checks, allowlist, CSP, budgets and thresholds unchanged; 32 files, +1,285/−423 | Site design (no tracker task) |
| 2026-12-19 08:54 | `a5f857c` | Record (spec and tracker) from another Claude Code session, committed by Claude Code at Max's request | docs(spec): SPEC-035 (MedCPT ranking on the public site), status proposed, parked as T-069 in a new "Later" backlog phase ("Parked for a later date (backlog)", no gate): `todo`, owner Max, 5 points, not started; `tasks.yaml` formatting normalised by the tracker tool; 2 files, +118/−7 | Later (T-069) |
| 2026-12-19 08:54 | `2384e77` | Record (skill) from another Claude Code session, committed by Claude Code at Max's request | chore(skill): the coach skill points at the plugin's diagram kit path; 1 file, one line | Repository |
| 2026-12-19 (time not recorded) | none | Max (push); GitHub Actions (CI) | GitHub `main` = `2384e77`, checked through the GitHub API on 2026-12-19. Max reported "CI passed" on `2384e77`; run ID not recorded | Repository |
| 2026-12-19 (time not recorded) | none | Claude Code | Checks for this sync at `2384e77`: vitest 1,833 of 1,833 in 86 files; `tsc --noEmit` and eslint clean; pytest 162 passed, 1 skipped, 1 deselected. Sandbox builds used `next build --webpack` (Turbopack's CSS step binds a local port, ISSUE-001); CI uses the normal build | Repository |
| 2026-12-19 about 09:05 | none | Claude Code | Live check in the in-app browser: new header "PaperGraph Lite"; nav How it works, Privacy, Eval scores; the "Colour theme" switch; the "How it works" strip; GeistSans loaded; `connect-src` unchanged (`eutils.ncbi.nlm.nih.gov`, `icite.od.nih.gov`, `huggingface.co`, `raw.githubusercontent.com`, `us.aws.cdn.hf.co`) | Site design |
| 2026-12-19 09:05 | none | Claude Code | Tracker refresh: AMBER; 82 of 89 points (92.1%); 49 of 51 tasks; 5 of 6 gates (M0 to M4); T-019 `blocked`, T-069 `todo` (parked); 0 DRIFT, 0 READY; forecast 2026-12-16 not meaningful (baseline v1 proposed, no finish date); milestone images `milestones_12192026_0905` | Repository |
| 2026-12-19 09:42 | `fe981aa` | Records, committed under Max's git identity | docs(status): sync records to 2384e77; 15 files | Records |
| 2026-12-19 10:15 | `dfa2e12` | Tracker record from another Claude Code session, committed under Max's git identity | chore(tracker): records SPEC-036 as done task T-070 in M1 (3 points; evidence `f8d88c3`, SPEC-036 file, ACCEPT-SPEC-036-20261218); tracker 92.4% (85 of 92), 50 of 52 tasks; dashboard, matrix and hub regenerated; 6 files | M1 (T-070) |
| 2026-12-19 about 10:20 | none | Claude Code | GitHub `main` = `fe981aa` (GitHub API); `dfa2e12` not pushed; no CI run read | Repository |
| 2026-12-19 10:22 | none | Claude Code | Tracker refresh: AMBER; 85 of 92 points (92.4%); 50 of 52 tasks; 5 of 6 gates (M0 to M4); T-019 `blocked`, T-069 `todo` (parked); 0 DRIFT, 0 READY; forecast 2026-12-19 not meaningful | Tracker |
| 2026-12-19 10:22 | none | Claude Code | Checks at `dfa2e12`: vitest 1,833 of 1,833 in 86 files; `tsc --noEmit` and eslint clean; pytest 162 passed, 1 skipped, 1 deselected | Checks |
| 2026-12-19 about 10:56 | none | Max | Accepts SPEC-037 ("Approve SPEC-037"), ACCEPT-SPEC-037-20261219 | Site design (T-071) |
| 2026-12-19 11:10 | `d9656c2` | Claude Code (code), committed under Max's git identity | feat(web): paper details, Cite, MeSH terms and narrow-down filters (SPEC-037); 21 files, +1,293/−78; vitest 1,890 in 89 files | Site design (T-071) |
| 2026-12-19 11:10 | `3e26b16` | Records, committed under Max's git identity | docs(status): sync records to dfa2e12; 13 files | Records |
| 2026-12-19 about 11:15 | none | Claude Code | Live check (curl): last-modified 16:15:01 GMT; "Copy PMID", "AMA", "MeSH", "Colour theme" served; test hooks 0; GitHub `main` = `3e26b16` | Repository |
| 2026-12-19 about 11:16 | none | Max | DECISION-POST-GATE-SITE-PHASE-20261219: Site design phase, T-070 moved from M1, T-071 added, parked work keeps counting, T-019 stays blocked, `.claude/launch.json` gitignored (uncommitted) | Tracker |
| 2026-12-19 11:18 | none | Claude Code | Tracker refresh: AMBER; 88 of 95 points (92.6%); 51 of 53 tasks; 5 of 6 gates; 0 DRIFT, 0 READY | Tracker |
| 2026-12-19 11:18 | none | Claude Code | Checks at `3e26b16`: vitest 1,890 of 1,890 in 89 files; tsc and eslint clean; pytest 162 passed, 1 skipped, 1 deselected | Checks |
| 2026-12-19 12:15 | `aaa13e8` | Records, committed under Max's git identity | docs(status): sync records to 3e26b16, SPEC-037 tracked in a Site design phase; tracker change (Site design phase, T-070 moved, T-071), DECISION-POST-GATE-SITE-PHASE-20261219, `.gitignore`; 18 files | Records |
| 2026-12-19 12:21 | `87c2ac0` | Claude Code (another session), committed under Max's git identity | fix(matrix): a finished phase with no gate shows green; 6 new tests; 74 matrix tests, pytest 168; matrix and hub regenerated; 4 files | Site design |
| 2026-12-19 12:27 | none | Claude Code | GitHub `main` = `87c2ac0` (GitHub connector) | Repository |
| 2026-12-19 12:29 | none | Claude Code | Tracker refresh: AMBER; 88 of 95 points (92.6%); 51 of 53 tasks; 5 of 6 gates; 0 DRIFT, 0 READY (unchanged) | Tracker |
| 2026-12-19 12:30 | none | Claude Code | Checks at `87c2ac0`: vitest 1,890 of 1,890 in 89 files; tsc and eslint clean; pytest 168 passed, 1 skipped, 1 deselected | Checks |
| 2026-12-19 11:15, 12:19 and 12:25 (read in this sync) | none | GitHub Actions (CI); Claude Code (read through the API) | All passed and deployed: run 50509366893 on `3e26b16` (deploy 16:15:07Z = 11:15 EST), run 50516033575 on `aaa13e8` (deploy 17:19:05Z = 12:19 EST), run 50516715532 on `87c2ac0` (deploy 17:25:04Z = 12:25 EST). `d9656c2` has no run of its own (total_count 0); the `3e26b16` run built it | Repository |
| 2026-12-19 12:36 | none | Claude Code | Live check (curl): last-modified 17:25:01 GMT; 13 chunks; check-no-test-hooks clean; Copy PMID and MeSH served | Repository |
| 2026-12-19 13:02 | `3446abe` | Claude Code, at Max's request | docs(status): sync records to 87c2ac0, CI runs and live check recorded; 13 files | Records |
| 2026-12-19 about 13:05 | none | Max | Chooses to close release 1 as final and keep T-019 and T-069 as accepted residuals (final 92.6%) | Project |
| 2026-12-19 about 13:08 | none | Max | DECISION-CLOSE-RELEASE-1-20261219 approved as written: release 1 final, project concluded, any later change needs a new decision (uncommitted) | Project |
| 2026-12-19 about 13:09 | none | Claude Code | GitHub `main` = `87c2ac0` (GitHub connector); `3446abe` not pushed | Repository |
| 2026-12-19 13:09 | none | Claude Code | Tracker refresh: AMBER; 88 of 95 points (92.6%); 51 of 53 tasks; 5 of 6 gates; 0 DRIFT, 0 READY (unchanged); final status file `PROJECT_STATUS_12192026_1309.md` | Tracker |

The 2026-12-16 GitHub Actions rows give local EST times, converted from UTC (UTC−5): the run's creation time for 49728997556, and the deploy time for the others (49731534477, 49744288815, 49777373686, 49802710071 and 49804671967). Max's two training runs give EST with the UTC stamp from their result file names. The three commits from `fa0cbe5` to `880d7ee` were committed by Claude Code in the session that wrote them and pushed by Max, so their Who column says so. The eight commits from `f707320` to `ae405aa` were too; `f707320`, `d8cac88` and `695c82b` came from other Claude Code sessions. The commits from `4456cbc` to `ce3505f` on 2026-12-17 were written by Claude Code in other sessions and committed and pushed by Max, and their GitHub Actions rows give EST converted from UTC.

All four commits from `438c323` to `2384e77` were committed from Max's terminal. `f8d88c3`'s code was written by Claude Code and committed by Max. `a5f857c` and `2384e77` were committed by Claude Code at Max's request ("Commit the working tree changes"), with content from another session.

`fe981aa` and `dfa2e12` were committed under Max's git identity; who ran them is not recorded, and `dfa2e12` came from another Claude Code session. `d9656c2` (code by Claude Code) and `3e26b16` (records) were also committed under Max's git identity; who ran them is not recorded. `aaa13e8` and `87c2ac0` were committed under Max's git identity; who ran them is not recorded, and `87c2ac0`'s code came from another Claude Code session.

The next sync resumes from the commit in this marker.

<!-- etl-log:last-commit 3446abe -->

## Next Steps

These come next, in order:

1. Done 2026-12-16 09:07 EST: the live bundle no longer contains `__loadSharedModel` (CI runs 49811466495 and 49811813832 deployed the fix; recorded in `c891c87`).
2. Done in `ae405aa`: T-019 no longer shows as READY, and the run-order wording in DEV-STOP-SPEC-033-20261216 has a dated correction.
3. Done 2026-12-17: CI for `f707320` to `ae405aa` recorded through the GitHub Actions API; all six runs passed.
4. Done 2026-12-17: decide whether to reopen metrics by a new spec (SPEC-034 D7). Max left M5 closed (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`). Done 2026-12-17: the public answer is on (DECISION-SHOW-ANSWER-ON-20261217, `608526a`). Whether to ship MedCPT moves to item 10.
5. Done in `d01819f`: the possible label typo (dev3 PMID 40924423, `follow_up` 112.9) is checked against the abstract and fixed: the unit is months (DECISION-DEV3-LABEL-FIX-20261216).
6. Optional: re-draw architecture Figure 3 with the post-build test-hook check. It also still shows the answer off, and the architecture figures may need a re-draw for the SPEC-036 layout (`f8d88c3`).
7. Done 2026-12-17 19:20 EST: CI run 50190864308 on `d01819f` passed and deployed, and the live check at 19:24 EST passed.
8. Done 2026-12-17: CI runs 50192907245 (`45112c9`) and 50194124690 (`86f2024`) passed and deployed, and the live check at 19:36 EST passed.
9. Done in `4456cbc`: Max committed and pushed the 19:42 sync's records (status file `PROJECT_STATUS_12172026_1942`, milestone images, this log and the other records).
10. Max, when ready: decide whether to ship MedCPT (its own decision spec). *Update 2026-12-19:* drafted as SPEC-035 and parked as T-069 in the "Later" phase (`a5f857c`); pick it up when ready. *Update 2026-12-19 (closure):* T-069 stays parked as an accepted residual, and shipping MedCPT now needs a new decision row under SPEC-035 (DECISION-CLOSE-RELEASE-1-20261219).
11. Max, optional: try a live answer in a WebGPU browser. The model is about 1.8 GB and downloads only after the click; the sandbox can't run it.
12. Done in `438c323`: Max committed the 20:32 sync's records (status file `PROJECT_STATUS_12172026_2032`, milestone images, this log and the other records).
13. Done in `aaa13e8`: the tracker changes (tasks.yaml, decisions.md, tracker.md, snapshots.csv, dashboard, .gitignore) and the 11:18 sync's records (status file `PROJECT_STATUS_12192026_1118.md`, milestone images `milestones_12192026_1118`, this log, README, project documentation, architecture spec, traceability matrix and summary hub) are committed and pushed; CI run 50516033575 deployed.
14. Done 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219): T-070 moved out of M1 into the new "Site design (after the gates)" phase, and parked work keeps counting in the points.
15. Max, optional: try Cite, Copy PMID, the year chart and the filters on the live site in a browser.
16. Done in `3446abe`: the 12:36 sync's records (status file `PROJECT_STATUS_12192026_1236.md`, milestone images `milestones_12192026_1236`, this log, README, project documentation, architecture spec, tracker dashboard, traceability matrix and summary hub) are committed; 13 files, not pushed yet as of about 13:09 EST.
17. Max: commit and push the closure records (decisions.md with DECISION-CLOSE-RELEASE-1-20261219, status file `PROJECT_STATUS_12192026_1309.md`, milestone images `milestones_12192026_1309`, this log, README, project documentation, architecture spec, tracker dashboard, traceability matrix and summary hub), together with `3446abe`.
18. After closure: any change (reopening metrics, shipping MedCPT, a dependency or security update) starts with a new decision row (DECISION-CLOSE-RELEASE-1-20261219).
