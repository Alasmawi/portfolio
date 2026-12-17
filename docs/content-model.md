# Content model

Each section reads plain arrays from `src/data/*.js`. Adding an entry to a data
file renders it with no layout edits.

## Where entries live

| Section | Data file | How it renders |
| --- | --- | --- |
| Projects | `src/data/projects.js` (`PROJECTS`) | `Exhibition` for featured projects, the repository browser for the rest |
| Experience | `src/data/experience.js` (`EXPERIENCE`) | one card per role, details in `Sheet` |
| Education | `src/data/education.js` (`EDUCATION`) | one card per degree, details in `Sheet` |

Education's details sheet also reads `src/data/uobCoursework.js` and `src/data/rebootJourney.js`.

## Fields

### Project (`src/data/projects.js`)

- `id`: unique slug, used for its cover file and for `projectId` links.
- `name`, `context` (short organisation or program line), `summary` (one sentence for the exhibition), `description` (the dialog).
- `tags`: the stack. The exhibition shows the first four; the dialog shows all.
- `pillars`: which folders it sits in under More projects (`fullstack`, `cloud`, `ai`, `cs`).
- `video` / `poster` / `items` / `architecture`: the dialog's demo, stills and diagram. `poster` is only the demo player's placeholder.
- `featured`: `true` puts it in the exhibition; everything else goes under More projects.

### Role (`src/data/experience.js`)

- `role`, `org`, `context`, `logo` (optional), `color`, `colorText`.
- `start`, `end`: ISO dates. `end: null` means current: the card gets the carmine bar and the live dot, and the months count up to today.
- `points`: `points[0]` is the card's lead; the sheet shows all of them.
- `tags`: the first three join the card's mono line; the sheet shows all.
- `projectId`: optional `id` from `PROJECTS`; that project's cover becomes the card's picture and opens it.

### Degree (`src/data/education.js`)

- `school`, `degree`, `track`, `period`, `color`, `current`.
- `stats`: `{ value, label }` pairs shown as numbers on the card.
- `points`: `points[0]` is the card's lead; the sheet shows all of them.
- `coursework` / `journey`: add the coursework list and the program phases to the sheet. `github` (`{ url, note }`) adds a GitHub link to the card.

## Project covers

Every project's picture in the exhibition and the repo grid is its cover:
`src/assets/covers/<id>.webp`, 1600×1000. Projects pick it up by id, so nothing
in `projects.js` names it. Covers are rendered, not hand-made:

1. For a capture, put a real capture of the working app in `covers/src/`: a screenshot at 2x,
   a render, or hardware photos. Never a video's first frame.
2. Add an entry to `covers/covers.json`: `shot` (one capture, with an optional
   `crop` in the capture's pixels), `svg` (a drawing centred on ink, with an
   optional `viewBox`), `grid` (several photos in a row) or `title`.
   Only use a capture that's worth showing. Otherwise use `title`: a designed
   cover with the name, one line, a label, the language and the stack.
3. Run `node scripts/make-covers.mjs <id>`. If Playwright's own browser isn't
   installed, set `CHROME` to a Chrome binary.

A project without a cover falls back to its first still, never to a video frame.
