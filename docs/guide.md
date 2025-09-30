# UI/UX Questionnaire — Documentation

This guide covers the Chrome extension, the questionnaire page, and the admin tool for managing domains, categories, and questions.

## Overview

- Popup opens the questionnaire page in a new tab.
- Questionnaire supports editable Domain and Site URL and computes a weighted score based on your answers.
- Admin tool (not part of the extension bundle) edits `src/data/*.json` with grouped lists and drag-and-drop ordering.

## Prerequisites

- Node.js 18+
- npm 9+

## Install

```bash
npm install
```

## Build the extension

```bash
npm run build
```
Outputs `dist/` with:
- `popup.html` — extension popup
- `questionnaire.html` — questionnaire page

Load via Chrome: `chrome://extensions` → Enable Developer Mode → Load unpacked → select `dist/`.

## Popup

- Select a Domain
- Optionally enter a **Site URL** (stored in the questionnaire URL as `?site=`)
- Click “Open questionnaire”

Query params used:
- `domain`: current domain id
- `site`: optional site URL string

## Questionnaire page

- Editable controls at top:
  - **Site URL** (compact text field)
  - **Domain** (compact select)
- Edits sync into the page URL so refresh preserves context.
- Form allows per-question answer and a rating (0–10). Weight is editable.
- Results show per-question weighted scores and a total with an interactive summary card.

### Compact UI

All inputs are compact (size="small" where applicable) for a dense layout.

## Admin tool (local editor)

Run the admin editor (served at `http://localhost:5173/`):

```bash
npm run admin
```

Features:
- Domains: add/edit/delete
- Categories: add/edit/delete
- Questions: grouped by category; add, edit dialog, and drag-and-drop reorder within a category
- Unsaved change prompts on tab change/reload
- Persists changes to JSON files on “Save changes”

API routes (dev-only via Vite middleware):
- GET `/api/questions` → reads `src/data/questions.json`
- POST `/api/questions` → writes formatted JSON
- GET `/api/domains` → reads `src/data/domains.json`
- POST `/api/domains` → writes formatted JSON
- GET `/api/categories` → reads `src/data/categories.json`
- POST `/api/categories` → writes formatted JSON

## Data model

### Domain (src/data/domains.json)
```json
[
  { "id": "fashion", "name": "Fashion", "description": "..." },
  { "id": "electronics", "name": "Electronics", "description": "..." }
]
```

### Category (src/data/categories.json)
```json
[
  { "id": "homepage-guidelines", "name": "Homepage Guidelines" }
]
```

### Question (src/data/questions.json)
```json
[
  {
    "id": "guideline-001",
    "prompt": "...",
    "inputType": "radio",
    "weight": 1,
    "options": [ { "value": "implemented", "label": "Implemented", "score": 1 } ],
    "domainIds": [],
    "categoryId": "homepage-guidelines"
  }
]
```

- `domainIds: []` means the question appears for all domains.
- `categoryId` references `categories.json`; null/empty groups under “Uncategorised”.

## Scoring logic

- Weighted score = `weight × option score × rating`
- Max per question uses the highest option score and rating 10: `weight × max(option scores) × 10`

## Troubleshooting

- “resolveInitialDomain is not defined”
  - Ensure src/QuestionnaireApp.tsx includes the helper and imports `domains` before it.
- Page doesn’t show edits
  - For admin edits, click “Save changes” to persist JSON; reload questionnaire page.
- Compact inputs
  - All Selects/TextFields/Radio/Slider are size="small"; check recent changes if a control looks large.

## Scripts

- `npm run dev` — develop popup locally
- `npm run build` — build extension bundle
- `npm run preview` — preview built bundle
- `npm run admin` — run admin editor (dev-only)

## File map

- `src/App.tsx` — popup UI
- `src/QuestionnaireApp.tsx` — questionnaire page
- `src/admin/` — admin app
- `src/utils/questionnaire.ts` — domain lookup helpers
- `src/data/domains.json` — domains list
- `src/data/categories.json` — categories list
- `src/data/questions.json` — question bank

