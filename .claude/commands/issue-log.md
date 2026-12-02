---
description: Open, update, close or list entries in the project's issue log (00_LOGS/). One file per development problem, written so it can be studied later in learn mode. Never commits, ticks a task or decides anything.
argument-hint: open <what went wrong> | update ISSUE-NNN | close ISSUE-NNN | list
---

Keep the issue log of this project (root: the folder holding this `.claude/`). Read `00_LOGS/README.md`
first: it holds the rules, the lifecycle and the index. The action is the first word of **$ARGUMENTS**; with
no argument, do `list`.

You write the entry yourself, in this session, from what you have seen. Do not hand it to a subagent: the
dead ends and the reasoning are in this conversation and a fresh agent would not have them.

## open

1. Take the time once with `date "+%m%d%Y %Y-%m-%d %H:%M %Z"`. The next ID is one more than the highest
   `ISSUE-NNN` in `00_LOGS/`; IDs are never reused.
2. Copy `00_LOGS/ISSUE_TEMPLATE_*.md` to `00_LOGS/ISSUE-NNN_<short-kebab-slug>_<mmddyyyy>.md`. Name the
   symptom in the slug and title, not the cause.
3. Fill the frontmatter (`status: open`) and two sections only: **Symptom** (the exact command, what was
   expected, what happened, the part of the real output that matters) and **Predict First** (two or three
   questions that can be answered from the symptom alone). Leave the other sections with their prompts.
4. Add the row to the index in `00_LOGS/README.md`.

Open the entry before the cause is known. If the problem is already fixed when you log it, say so in the
first line of Symptom ("logged after the fix"), and still write Predict First from the symptom only.

## update

Add to **Explanation** and **Approach** as the diagnosis moves: one Approach row per check, in the order
run, with what it showed and whether it ruled the hypothesis in or out. Keep the dead ends. If work is
unblocked without fixing the root cause, set `status: workaround` and say in Resolution what remains.

## close

1. Fill **Root Cause**, **Reasoning** (the options weighed and why this one), **Resolution** and
   **Takeaways**.
2. **Verification** quotes real output from a command run after the fix, and names the regression test
   that pins it (also in `pinned_by`). No evidence, no close: leave the entry at `workaround`.
3. Set `status: resolved` and `resolved:` to today. Leave `commit:` empty until the owner gives the hash.
4. Update the index row, then run `python -m pytest -q tests/test_issue_log.py` and quote the result.

A resolved entry is history. If the problem returns, append a dated `## Reopened` section or open a new
issue that links back; never rewrite the old text.

## list

Print the index table from `00_LOGS/README.md`, then the entries still `open` or `workaround`.

## Never

Paste secrets, `.env` values, credentialed data or long raw output; write absolute paths (use paths relative
to the repo root); paraphrase output you did not see; make a decision in an issue file (decisions go in a
spec and `00_PROJECT_TRACKER/decisions.md`, and the issue links to them); mark a tracker task done; run a
git command.
