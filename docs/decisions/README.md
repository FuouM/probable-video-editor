# Decisions

A note here keeps the reason of a choice that someone could want to reverse, and what the choice beat. Code and docs say what is true now. A note says why.

Write a note only when all of these are true:

- The choice has a real alternative, and the alternative looks better at first sight.
- The reason is not clear from the code, a test or an existing doc.
- To reverse the choice costs more than an edit.

Do not write a note for a bug fix, a local edit or a choice inside one scene.

## Format

One file for each decision: `yyyy-mm-dd-topic.md`, with the date of the decision.

```markdown
# <The decision, in one line>

## Problem
## Decision
## Alternatives
## Consequences
```

- Keep a note under 300 words.
- Name the evidence: a commit, a measurement or a file.
- Write only alternatives that the record or the evidence supports. Never invent one.
- When a path or a name changes, correct the note. When the decision changes, write a new note, link it from the old one, and put "Replaced by" under the old title.
