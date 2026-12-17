# Content Model

Each section reads plain arrays from `src/data/*.js` and passes them into the template components under `src/showcase/`. Adding a new entry to a data file renders it with no layout edits.

## Where entries live

| Section | Data file | Template component |
| --- | --- | --- |
| What I do (`area`) | `src/data/focusPillars.js` (`FOCUS_PILLARS`) | `Bento` |
| Projects (`project`) | `src/data/projects.js` (`PROJECTS`) | `Exhibition` + repository browser |
| Experience (`role`) | `src/data/experience.js` (`EXPERIENCE`) | `Bento` + `Sheet` |
| Education (`degree`) | `src/data/education.js` (`EDUCATION`) | `Bento` + `Sheet` |

Supporting data for Education sheets lives in `src/data/uobCoursework.js` (`UOB_COURSEWORK`) and `src/data/rebootJourney.js` (`REBOOT_JOURNEY`).

## Fields by kind

### Project (`src/data/projects.js`)

- `id`: unique slug shown in the exhibition title bar and used for `projectId` links.
- `name`: project title.
- `context`: short organisation or program label (falls back to `tagline`).
- `summary`: concise overview displayed in the exhibition caption (falls back to `description`).
- `tags`: array of technology names; the exhibition displays the first four, the modal displays all.
- `video` / `poster` / `items` / `architecture`: media sources. `thumbOf` in `src/showcase/registry.js` picks `poster`, else `items[0].src`, else `null`.
- `featured`: boolean. `FEATURED` (`featured: true`) renders in `Exhibition`; `MORE` (everything else) renders in the repository grid and file explorer under "More projects".

### Role (`src/data/experience.js`)

- `id`: unique identifier for the sheet state.
- `role`: job title.
- `org`: organisation name.
- `context`: department or unit line.
- `logo`: optional path under `public/` for an organisation mark; falls back to the `KINDS.role.icon`.
- `start`, `end`: ISO dates (`YYYY-MM-DD`). `end: null` means ongoing (`Present`) and counts up to today in `monthsBetween(start, end)`.
- `points`: bullet points; `points[0]` is the lead shown in the bento cell, and all points appear in `Sheet`.
- `tags`: technology stack; up to three appear in the stack cell and all appear in `Sheet`.
- `projectId`: optional `id` from `PROJECTS`; adds a "Built here" bento cell and a link inside `Sheet`.

### Degree (`src/data/education.js`)

- `id`: unique identifier for the sheet state.
- `school`: institution name.
- `degree`: degree or program title.
- `track`: specialization badge text.
- `period`: date range string.
- `stats`: array of `{ value, label }`, each rendered as an `s` bento cell.
- `points`: bullet points; `points[0]` appears in the degree cell, and all points appear in `Sheet`.
- `coursework` / `journey` / `github`: optional extras. `coursework` adds a "Coursework" trigger cell and `CourseworkModule` in `Sheet`; `journey` adds a "Phases" trigger cell and `ProgramJourney` in `Sheet`; `github` (`{ url, note }`) adds a full-cell link to the GitHub profile.

### Area (`src/data/focusPillars.js`)

- `id`: pillar identifier matched against `AREA_ICONS` in `src/showcase/registry.js` (`fullstack`, `cloud`, `ai`, `cs`).
- `label`: area heading.
- `blurb`: short summary.
- `proof`: array of clickable links (`{ label, project }` to open a project modal, or `{ label, href }` to scroll to a section).

## Bento sizes and grid filler

`src/showcase/registry.js` defines `COLUMNS` (`base: 2`, `sm: 4`, `lg: 6`) and `SIZES`:

- `xl`: 2 cols on phones, 4 cols from `sm`, 4 cols × 2 rows (8 units) from `lg`.
- `l`: 2 cols on phones and `sm`, 3 cols from `lg`.
- `m`: 2 cols across all breakpoints.
- `s`: 1 col across all breakpoints.

`Bento` (`src/showcase/Bento.jsx`) sums the `units` of every cell at each breakpoint and appends 1×1 hatched `<Hatch />` cells (`rem = (COLUMNS[bp] - sum % COLUMNS[bp]) % COLUMNS[bp]`) so the final row is always squared off cleanly. `xl` and `l` cells carry `data-strand="card"` by default for the background canvas strands.

## Adding a new kind

To add a kind: add it to `KINDS` in `src/showcase/registry.js` and give its section cells (mapping its entries into `<Bento cells={...} />`, plus a `<Sheet>` if entries open into detail).

## Examples

### Adding a project (`src/data/projects.js`)

```js
{
  id: 'pulse-watch',
  pillars: ['cloud'],
  name: 'Pulse Watch',
  tagline: 'health-check collector',
  context: 'Internal tooling',
  featured: true,
  summary: 'Collects service heartbeats across regional nodes and flags stalled workers.',
  description: 'Full description shown inside the project modal.',
  tags: ['Go', 'PostgreSQL', 'React', 'nginx'],
  poster: '/video/posters/pulse-watch.webp',
  video: '/video/pulse-watch.mp4',
}
```

Setting `featured: true` places it at the end of the `Exhibition` sequence; omitting `featured` (or setting `false`) places it in the "More projects" grid and explorer.

### Adding a role (`src/data/experience.js`)

```js
{
  id: 'acme-cloud',
  role: 'Platform Engineering Intern',
  org: 'Acme Systems',
  context: 'Infrastructure team',
  logo: null,
  color: '#A3A4AB',
  colorText: '#A3A4AB',
  start: '2027-01-15',
  end: '2027-05-30',
  points: [
    'Automated cluster provisioning and backup verification across staging environments.',
    'Documented runbooks for incident triage and recovery.',
  ],
  tags: ['Go', 'PostgreSQL', 'nginx'],
  projectId: 'pulse-watch',
}
```

`Experience` automatically computes the duration cell (`monthsBetween`), renders the `xl` role card, links `pulse-watch` in a "Built here" cell, and fills any trailing grid space with `<Hatch />`.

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
