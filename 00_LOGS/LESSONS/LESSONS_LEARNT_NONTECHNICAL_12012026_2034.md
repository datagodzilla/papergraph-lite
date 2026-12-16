# PaperGraph Lite: Lessons Learnt (Non-Technical)
*Created: 2026-12-01 20:34 EST*

**Bottom line:** Building PaperGraph Lite so far hit ten problems, and the team got past every one of them. **One is now resolved**: a flaw in a test, found and fixed during the M1 build. Six involve the protective sandbox that the AI coding assistant works inside, two were surprises in the build tools, and two were gaps in how a test was written. The other nine are held at "workaround": work moved on, and the underlying cause is either still unfixed or still unproved.

This page is for sponsors and clinical leaders who need to know what slowed the first build, why it matters and what is still open. It draws only on the project's issue log, and each issue number links to its full record.

<!-- toc -->
## Contents

- [The Ten Issues at a Glance](#the-ten-issues-at-a-glance)
- [Sandbox Limits on Network and Files](#sandbox-limits-on-network-and-files)
  - [Reaching outside websites](#reaching-outside-websites)
  - [Opening local connections and writing files](#opening-local-connections-and-writing-files)
- [Build Tool Surprises](#build-tool-surprises)
- [Gaps in Test-First Discipline](#gaps-in-test-first-discipline)
- [Why It Matters](#why-it-matters)
- [What Was Done About It](#what-was-done-about-it)
- [What Is Still Open](#what-is-still-open)
- [Where to Read More](#where-to-read-more)
- [Parked for a Later Date (Added 2026-12-16)](#parked-for-a-later-date-added-2026-12-16)

<!-- /toc -->

## The Ten Issues at a Glance

PaperGraph Lite is a public website that searches published research and writes a short, sourced answer inside the visitor's own browser. Its first milestone, M0 (Foundation), set up the website shell, the automatic checks and the removal of the old template app. Eight issues came up in M0, and two more came up in M1.

Here are the issues grouped by theme:

| Theme | Issues | Milestone | Status |
| -- | -- | -- | -- |
| Sandbox: reaching outside websites | [ISSUE-003](../ISSUE-003_npm-install-refused_12012026.md), [ISSUE-004](../ISSUE-004_action-hash-lookup-returns-403_12012026.md), [ISSUE-005](../ISSUE-005_python-lookup-incomplete-read_12012026.md), [ISSUE-008](../ISSUE-008_pip-install-fails-certificate-check_12012026.md) | M0 | Workaround |
| Sandbox: local connections and files | [ISSUE-001](../ISSUE-001_default-build-stops-at-globals-css_12012026.md), [ISSUE-009](../ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) | M0, M1 | Workaround |
| Build tool surprises | [ISSUE-002](../ISSUE-002_webpack-build-rejects-page-props_12012026.md), [ISSUE-007](../ISSUE-007_zsh-runs-words-as-one-argument_12012026.md) | M0 | Workaround |
| Test-first discipline | [ISSUE-006](../ISSUE-006_upload-order-check-never-fails-first_12012026.md), [ISSUE-010](../ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md) | M0, M1 | Workaround (006), resolved (010) |

Nine of the ten are at "Workaround", one (ISSUE-010) is resolved, and none is stuck without a way past it.

## Sandbox Limits on Network and Files

Claude Code, the AI coding assistant that builds the project, runs each command inside a sandbox. The sandbox is a fence: a command may reach only the websites on an approved list and write only to a few folders. **That fence is a safety feature you want**, and it also means some ordinary build steps fail until someone allows them.

Of the six sandbox issues, three causes were shown directly by a retry. The other three are strong suspicions that still need proof.

### Reaching outside websites

[ISSUE-003](../ISSUE-003_npm-install-refused_12012026.md): The first download of the website's software packages was refused, because the package library's address wasn't on the sandbox's approved list. Allowing that one address for one command let the download finish, adding 649 packages.

[ISSUE-004](../ISSUE-004_action-hash-lookup-returns-403_12012026.md): Looking up the exact versions of the automated build steps on GitHub was refused in the same way. Allowing GitHub's address for one command fixed it, and all five versions were then checked and matched. Guessing them from memory was ruled out, because a wrong one could run the wrong code.

[ISSUE-005](../ISSUE-005_python-lookup-incomplete-read_12012026.md): A short, temporary script then stopped partway through those same lookups, because a reply was cut off. Retrying with a different tool gave the same results every time. **Why the reply was cut off is not proved.**

[ISSUE-008](../ISSUE-008_pip-install-fails-certificate-check_12012026.md): Installing the testing tool failed at the security-certificate check, even though the websites were allowed. Telling the installer to use its own built-in certificate list worked, and it still checks certificates. The suspected cause, the sandbox blocking the Mac's own certificate store, is not proved, and the option used is marked as going away in a later version.

### Opening local connections and writing files

[ISSUE-001](../ISSUE-001_default-build-stops-at-globals-css_12012026.md): The standard website build stopped, because one of its steps opens a local connection and the sandbox doesn't allow that. An alternative build mode worked inside the sandbox. The standard build, the one the automatic online checks use, still has to be run outside the sandbox.

[ISSUE-009](../ISSUE-009_bake-test-cannot-write-replay-file_12012026.md): In M1, a test of the shared project template failed, because the tool it uses saves a small record file in the home folder, where the sandbox won't let commands write. Pointing that record to a temporary folder let all 3 test cases pass without changing the test. The plain test still has to be run outside the sandbox.

## Build Tool Surprises

Two issues came from tools behaving in a way the team didn't expect, not from the sandbox.

[ISSUE-002](../ISSUE-002_webpack-build-rejects-page-props_12012026.md): After switching build mode, the build rejected the home page. The page is prepared ahead of time, so it can't hand an interactive form action to the browser. The form action was removed, since the first milestone's page has no search yet, and the build then passed. It stays at workaround until the browser test that would lock the fix in has run.

[ISSUE-007](../ISSUE-007_zsh-runs-words-as-one-argument_12012026.md): Twice, a command saved as a shortcut failed, because the Mac's default command shell reads a multi-word shortcut as one word. The project's own checks never started, so they weren't failing. Writing the commands out in full fixed it, and no project file changed.

## Gaps in Test-First Discipline

The project writes each test first and watches it fail before writing the code. **A check that has never failed hasn't proved it can catch a mistake.**

[ISSUE-006](../ISSUE-006_upload-order-check-never-fails-first_12012026.md): One test held two checks. The first check failed and stopped the test, so the second never showed that it could fail. Splitting the test let each check fail on its own, and a review then found and split other checks with the same problem. What remains is that nothing checks automatically that each new check can fail.

[ISSUE-010](../ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md): Found and fixed during the M1 build. A test checks that the site spaces out its requests to the research database, at least 334 milliseconds apart. To run fast, the test uses a pretend clock, but its pretend wait didn't move the clock forward, so every request looked as if it happened at the same moment. The fault was in the test, not the site's code, which didn't change.

The test now uses a pretend clock that moves forward with each wait, and all 179 tests pass. To prove the test can catch a real mistake, the team switched the spacing off for one run: 2 tests failed, as they should, and the setting was put back. **ISSUE-010 is the first issue marked resolved.**

## Why It Matters

These issues cost time, because the log records only problems that took more than one attempt to get past. They also carry three lessons for anyone judging the project's progress:

- **A workaround proves the workaround, not the original.** The alternative build in ISSUE-001 is not the build the online checks use, and three issues (001, 008 and 009) still need one run outside the sandbox.
- **Safety held under pressure.** The team allowed one address for one command at a time, left the sandbox settings unchanged because changing them is Max's decision, and rejected switching off the certificate check as unsafe.
- **Records were written late.** All ten entries say they were logged after the workaround or fix. The issue log asks for an entry at first sighting, so its prediction questions are written before the answer is known.

## What Was Done About It

Each issue was handled in one of four ways:

| Approach | Issues |
| -- | -- |
| Allowed one website for one command | 003, 004 |
| Used a safe alternative inside the sandbox | 001, 005, 008, 009 |
| Fixed the project's own page or test | 002, 006, 010 |
| Changed how commands are written | 007 |

Only three project files changed: one page for ISSUE-002, and one test file each for ISSUE-006 and ISSUE-010. Every other workaround changed how work is done in the sandbox, not the product.

## What Is Still Open

Here is what each issue's record says would close it:

| Issue | What would close it |
| -- | -- |
| [ISSUE-001](../ISSUE-001_default-build-stops-at-globals-css_12012026.md) | Max runs the standard build outside the sandbox |
| [ISSUE-002](../ISSUE-002_webpack-build-rejects-page-props_12012026.md) | The browser test that locks in the fix is run |
| [ISSUE-003](../ISSUE-003_npm-install-refused_12012026.md) | Nothing left in the project; later downloads may need the same one-time permission |
| [ISSUE-004](../ISSUE-004_action-hash-lookup-returns-403_12012026.md) | Nothing left in the project; later lookups may need the same one-time permission |
| [ISSUE-005](../ISSUE-005_python-lookup-incomplete-read_12012026.md) | The cause is unknown; look into it if it happens again |
| [ISSUE-006](../ISSUE-006_upload-order-check-never-fails-first_12012026.md) | Nothing yet checks automatically that each new check can fail |
| [ISSUE-007](../ISSUE-007_zsh-runs-words-as-one-argument_12012026.md) | Nothing left in the project; no test can guard one-off commands |
| [ISSUE-008](../ISSUE-008_pip-install-fails-certificate-check_12012026.md) | Max runs the plain install outside the sandbox |
| [ISSUE-009](../ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) | Max runs the plain template test outside the sandbox |
| [ISSUE-010](../ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md) | Already closed: resolved on 2026-12-01, and the fixed tests stay in place to catch a repeat |

Three issues (001, 008 and 009) wait on a single run in Max's own terminal. For 003, 004 and 007, the records name no further step, so they stay at workaround. ISSUE-010 needs nothing more.

## Where to Read More

For the tools, files and error messages behind each issue, read the [semi-technical companion](LESSONS_LEARNT_SEMITECHNICAL_12012026_2034.md). The full index of issues is in the [issue log](../README.md).

## Parked for a Later Date (Added 2026-12-16)

This section is a dated addendum, recording work set aside to pick up later.

**[ISSUE-032](../ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md): the key-numbers feature is closed for now.** PaperGraph Lite was meant to pull key numbers out of each study, such as how many patients took part. The third method tried was accurate in what it showed, but it found less than half of the numbers it should have, against a pass mark of three quarters. Part of the problem was how the practice test was split, and part was that the method had too few worked examples to learn from. Rather than lower the bar, the project closed the feature for this release ([SPEC-034](../../docs/specs/SPEC-034-metrics-gate-closed-with-two-ways-to-reopen.md)). Visitors see no change, because these numbers were never switched on. The most promising way back is for the owner to label 30 to 60 more study summaries, then test the method once more.
