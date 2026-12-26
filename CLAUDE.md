# WORDIT

A game where you guess the hidden 6-letter word. Live at [wordit.heavygames.win](https://wordit.heavygames.win).

## Pillars

Not chosen yet. Before the next big feature, propose three to five to Jason and record his picks here. After that, an idea that serves none of them is left out.

## Rules

- Jason is the CEO: he sets direction, plays builds, and says yes or what to change. Claude does all setup and commands.
- One open pull request (PR) per builder, and one thing per PR. Merge and test it before starting the next.
- The Producer (the project's coordinator) names which files each builder owns. Never touch another builder's files.
- Finish one level or mode to final quality before making more content.
- New ideas go on the project's list, not into the open PR.
- There is no separate `live` step yet: merging to `main` puts the game live within minutes. Never merge a game change before Jason says yes.
- In the PR, say what changed, how to try it, what was checked and what was not.
- Before a big update ships, remind Jason to watch one or two new players try it without help.

## Commands

- `npm run dev`: local server on http://localhost:5173
- `npm test`: rule tests. Run them before every PR; they don't run on PRs by themselves yet.
- `npm run bump`: updates the version tags. Run it before every PR that changes the game.
- There is no build step and no preview link yet.

## Where things live

- `js/app.js`: the screen and game flow
- `js/logic.js`, `js/puzzles.js`, `js/quality.js`, `js/edit.js`: rules with no page code, so they can be tested
- `js/store.js`, `js/backup.js`: saves on the phone, and the backup link
- `js/words.js`, `js/words5.js`, `js/allowed.js`, `js/allowed5.js`: word lists
- `sw.js`, `manifest.webmanifest`: home screen install and offline play
- `tests/`: one test file per rule file

## Decisions

Add Jason's lasting design decisions and playtest feedback here, with the date.

- The 5-letter mode has its own puzzles and stats (PR 10).

## Lessons

- Phones keep saves per web address. Moving the game to a new address leaves saves behind, which is why the backup link exists (PR 20).
- Without `npm run bump`, a phone can mix old and new files after an update.
- Size the board to the real screen height, or buttons get cut off on some phones (PRs 11 and 17).
