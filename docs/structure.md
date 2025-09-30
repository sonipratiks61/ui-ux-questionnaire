# Project Structure and Responsibilities

This document outlines the folder structure, key files, and their primary responsibilities/functions.

## Top-level

- `package.json` — scripts and dependencies
  - Scripts:
    - `dev`: Vite dev server for extension pages
    - `build`: Build extension bundle into `dist/`
    - `preview`: Serve built bundle for smoke testing
    - `admin`: Run admin editor at `http://localhost:5173/`
- `tsconfig.json` — TypeScript compiler settings
- `vite.config.ts` — Vite config for popup + questionnaire multi-page build
- `vite.admin.config.ts` — Vite config for admin editor with JSON file read/write middleware
  - Functions:
    - `createApiPlugin()`: Attaches `/api/questions`, `/api/domains`, `/api/categories` routes to dev server
    - `writeJsonSafely()`: Validates and pretty-prints incoming JSON before persisting
- `popup.html` — entry for popup page
- `questionnaire.html` — entry for questionnaire page

## `src/` — Application code

### Popup — `src/App.tsx`

Compact launcher that lets users:
- Enter optional `Site URL`
- Select a `Domain`
- Open the questionnaire in a new tab with `?domain` and `?site` query params

Key functions:
- `handleOpenQuestionnaire`: Builds URL with domain/site params and opens `questionnaire.html`

### Questionnaire — `src/QuestionnaireApp.tsx`

Full-page experience to fill answers, assign ratings/weights, and view results.

Key state/helpers:
- `resolveInitialDomain()`: Reads `?domain` and validates it against known domains
- `resolveInitialSiteUrl()`: Reads `?site` string from URL
- `selectedDomainId`, `siteUrl`: Editable controls at the top (Select + TextField)
- `groupQuestionsByCategory()`: Groups questions by `categoryId` for sectioned UI
- `toResultRow()`: Computes per-question derived fields and weighted scores

Key UI helpers:
- `SummaryCard`: Circular + linear progress summary for overall results
- `QuestionCard`: Renders each question with compact inputs, weight field, and rating slider
- `ResultsTable`: Shows compact results with category, question, scores and totals

### Admin — `src/admin/`

CRUD editor for local JSON data (not part of the extension bundle).
- `src/admin/main.tsx` — admin bootstrap with theme
- `src/admin/App.tsx` — admin list views + dialogs for domains, categories, questions

Key functions:
- `loadData`: GET `/api/*` to load JSON into state
- `saveData`: POST `/api/*` to persist changes
- `groupedQuestions`: Group by category for list view
- `handleDragEnd`: Reorders questions within a category (drag-and-drop)
- Dialog handlers: `open*/save*/delete*` for questions/domains/categories

### Theme — `src/theme.ts`

Shared Material UI theme object.
- Lowered `shape.borderRadius` for an overall sharper look
- Palette/typography defaults for a clean compact style

### Utilities — `src/utils/questionnaire.ts`

Domain → questions mapping and weight helpers.
- `buildDomainLookups(questions, domains)` → `{ map, counts }` per-domain question mapping and counts
- `getQuestionsForDomain(domainId, map)` → array of questions filtered by domain
- `getInitialWeights(questions)` → `{ [questionId]: weight }` snapshot used for default state

## `src/data/` — JSON datasets

- `domains.json`
  - Example:
    ```json
    [
      { "id": "fashion", "name": "Fashion", "description": "..." }
    ]
    ```
- `categories.json`
  - Example:
    ```json
    [
      { "id": "homepage-guidelines", "name": "Homepage Guidelines" }
    ]
    ```
- `questions.json`
  - Example:
    ```json
    [
      {
        "id": "guideline-001",
        "prompt": "…",
        "inputType": "radio",
        "weight": 1,
        "options": [ { "value": "implemented", "label": "Implemented", "score": 1 } ],
        "domainIds": [],
        "categoryId": "homepage-guidelines"
      }
    ]
    ```
  - Notes:
    - `domainIds: []` → appears for all domains
    - `categoryId` links to `categories.json`; unset/null shows as “Uncategorised”

## Dist — `dist/`

- Output bundle for the extension
- `popup.html`, `questionnaire.html`, and assets (JS/CSS maps) after `npm run build`

## Flows at a glance

- Popup → Questionnaire: passes `?domain` and optional `?site`, both editable in-page; URL stays in sync
- Admin → JSON: Edit in `http://localhost:5173/`, then click **Save changes** to persist datasets
- Questionnaire → Results: Computes weighted scores and totals with compact presentation

