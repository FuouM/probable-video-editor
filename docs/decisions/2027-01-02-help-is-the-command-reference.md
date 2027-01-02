# The CLI help is the only reference of the commands

## Problem

`AGENTS.md` described each command in tables. These were 58 percent of a file of 32 KB, and every agent and subagent loads that file. The CLI help held the same facts. `pve help` printed all of them too (36 KB), and a wrong command name printed the same text again.

## Decision

- `pve help` prints one short line for each command (`brief`, a required field of `Command` in `packages/cli/src/main.ts`).
- `pve help <command>` prints the arguments, the options and the details.
- A wrong command name prints one line that points to the help.
- `AGENTS.md` names the commands by job and holds the rules. It does not describe options.
- `docs/budgets.json` sets the most words of the files that agents load, and `pve gate` checks it.

## Alternatives

**Keep the tables.** An agent then knows every option with no extra call. Each turn of each agent pays for all commands, and two texts must stay equal by hand.

**Remove the tables and keep the long help.** The first `pve help` of a session would load more text than the tables had.

**Generate the tables from the help.** The two texts would stay equal, but the cost for each agent would stay.

## Consequences

- An agent needs one more call to learn the options of a command.
- A new fact about a command goes into its `summary` or its option text.
- When agents guess options more often than before, put the missing rule into `AGENTS.md`, not the whole table.
