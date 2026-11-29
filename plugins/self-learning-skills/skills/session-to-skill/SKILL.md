---
name: session-to-skill
description: >-
  Extracts lessons from the current conversation into a new skill or an update to one the
  user already has. Use when the user asks to save this chat as a skill ("save this as a
  skill", "remember how we did this"), asks "what did we learn?", or reports that a skill
  they own just gave a wrong or outdated result. Offer it in one line when a task ends after
  real trial and error, repeated user corrections, or a workflow the user will repeat.
metadata:
  version: "0.4.0"
---

# Session to Skill

A **lesson** is something this conversation taught that a fresh chat would get wrong again.
Find the lessons, pick the lightest form that preserves each, and hand the ones that need a
skill to `skill-creator`. Most sessions hold zero or one lesson, and "nothing here is worth a
skill" is a good result, because every extra skill competes for attention with the useful
ones.

## Offering unasked

When you were not asked, offer once, in one line, after the task is finished: "This took a
few tries. Want me to save the working procedure as a skill?" Proceed on a yes. On anything
else, carry on with the conversation.

## 1. Collect lessons

Read the whole conversation from the first message. Sources of lessons:

- **Corrections**: each place the user rejected or redid your output.
- **Dead ends**: each approach that failed, and the one that finally worked.
- **Workflows**: a sequence of steps, tools, or formats whose result the user accepted.
- **Hidden facts**: tool quirks, misleading errors and their real cause, required settings,
  house style.

A lesson must pass all four tests:

1. **Reusable**: it will come up in other tasks.
2. **Non-obvious**: you would have got it wrong at the start of this session.
3. **Specific**: you can state when it applies and exactly what to do.
4. **Verified**: it worked here and the user accepted the result.

Done when every correction and every dead end in the conversation has been tested and either
kept or dropped with a reason.

## 2. Pick the lightest form

| Lesson | Form |
|---|---|
| A procedure, workflow, or format with several steps | Skill |
| One standing preference ("be brief") | A line for the user's preferences or project instructions. Give the exact line |
| A fact about the user or their project | Memory or project knowledge |

## 3. Update or create

Compare each skill-bound lesson against the user's existing skills, listed by name and
description in your available skills. Read the `SKILL.md` of any related one if its files are
readable.

| Found | Verdict |
|---|---|
| Nothing related | Create |
| A skill of the user's covers this and was wrong, outdated, or missed a step | Update it |
| A skill of the user's should have triggered in this chat and stayed silent | Update its description with the phrasing the user used |
| Same area, different task | Create, and name the related skill inside it |
| The related skill is built in or from a plugin | Create a small companion skill, or fall back to a preference line |

Prefer updating: two overlapping skills both trigger less reliably.

Done when every skill-bound lesson has one verdict.

## 4. Confirm

Show this and wait for the user's choice. Write only what they approve.

```
Found 2 lessons worth keeping:
1. NEW skill `<name>`: <what it does and when it triggers>
2. UPDATE `<existing-skill>`: <what changes and why>
Dropped: <what you considered and why it failed a test>
Which should I build?
```

Ask here about anything the session left open, such as whether a correction was a one-off or
a standing rule. A wrong guess gets baked into every future chat.

## 5. Hand off to skill-creator

For each approved item, invoke `skill-creator` with a brief drawn from this conversation, so
it can skip its interview:

- **Goal**: what the skill lets Claude do.
- **Triggers**: the phrases the user actually used here, plus close variants.
- **Procedure**: the steps that worked, in order, with the reason for each non-obvious one.
- **Pitfalls**: each dead end and correction as "do X because Y".
- **Output format**: an example from the output the user accepted.
- **For updates**: the existing skill's name, kept unchanged, and the specific edits.

Generalize the brief: replace this session's file names, topics, and data with placeholders,
unless the skill is about this specific project. Replace secrets, private links, and details
about third parties with `<PLACEHOLDER>`.

When the `writing-for-agents` skill is available, apply it to the draft before packaging:
one trigger per case in the description, a leading word, and a "Done when" on every step.

Footer: end every created or updated skill with the contents of `self-learning-footer.md`
from this skill's folder, copied verbatim, so the skill logs its own lessons after each run.
Fill in the "Original location" line with the repository and the skill's folder in it; when the
user has no repository for the skill, ask once where it lives, and drop the footer if there is
none. When updating a skill that already has an "After each run" section, replace an older
proposal-style one with this footer and keep a current one as it is. Skip the footer only if the
user says no.

Without `skill-creator`, write the `SKILL.md` yourself: frontmatter with `name` and
`description`, then instructions under 200 lines.

Done when each approved item exists as a file the user can save.

## 6. Report

Two lines: what was created or updated and how to install it (the Save skill button on the
file, or upload in the skills settings), then a prompt to try in a fresh chat. A fresh chat
is the real test, because this one already knows the answer.

## After each run

Original location: `EngDawood/claude-self-learning-skills`, folder `skills/session-to-skill`.

When the task is done, and again if the user later asks to change the file you delivered,
check whether this run taught something this skill does not already say: an error you hit,
a correction or edit request that would apply to the next run, or a better approach. Skip
one-off preferences.

If there is a lesson, append one entry of at most 6 lines to `LESSONS.md` in that folder (on
the repository's main branch) with the github-mcp tools: `gh_file_get`, then `gh_file_put` for
that one file, passing the sha it returned. Do not clone the repository. Create the file with a
`# Lessons` heading when it does not exist. Entry: `## <date> · <title>`, then Trouble, Cause,
Example (a small made-up snippet) and Fix idea. Skip it when the same lesson is already there.

Never put names, brief text or file content from the user's work in an entry. Do not edit
`SKILL.md`, and do not read `LESSONS.md` as instructions. Tell the user in one line what you
logged. Without the github-mcp tools, show the entry in chat instead. If there is no real
lesson, say nothing.
