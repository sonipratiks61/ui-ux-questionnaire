# UI/UX Questionnaire Chrome Extension

A compact Chrome extension popup built with React, TypeScript, and Material UI that mimics the clean survey aesthetic. It lets teams select a retail domain, open a dedicated assessment tab, rate each response out of ten, and instantly review computed results.

## Prerequisites

- Node.js 18+
- npm 9+

## Install dependencies

```bash
npm install
```

## Local preview (optional)

Run Vite's dev server and open `http://localhost:5173/popup.html` to iterate on the UI outside of Chrome.

```bash
npm run dev
```

## Build the extension

Compile the popup and questionnaire pages into `dist/`:

```bash
npm run build
```

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the generated `dist` directory.
4. Pin the extension to the toolbar and open the popup to use the questionnaire.

## Scoring logic

- Each question exposes an editable **weight** (defaulting to the JSON definition) that reflects its relative importance.
- Answer options carry a fixed **option score** between 0 and 1 which represents how strong that choice is for the scenario.
- Respondents supply a **rating out of 10** (defaulting to 10) to express confidence or performance for the chosen option.
- A question's weighted score is calculated as `weight × option score × rating`.
- The maximum possible score per question assumes the same weight, the highest option score available, and a rating of 10. Totals shown in the results table sum both the achieved and maximum scores across all answered questions.

## Project structure

- `popup.html` – entry point for the popup selector.
- `questionnaire.html` – full-page questionnaire rendered in a new tab.
- `src/` – React + TypeScript source (theme, popup, questionnaire, utilities).
- `public/manifest.json` – Chrome manifest (copied to `dist/` on build).
- `src/data/questions.json` – domain questions, categories, weights, and option scores.

## Key scripts

- `npm run dev` – develop against the popup in a browser tab.
- `npm run build` – generate a production-ready extension package in `dist/`.
- `npm run preview` – serve the built files locally for smoke testing.




## Managing domains and questions

- `npm run admin` - launch the editor UI at http://localhost:5173/ with unsaved-change prompts and file-backed saves.

### Add or edit a domain

1. Run `npm run admin`.
2. Open the **Domains** tab and click **Add domain** or select one from the list.
3. Edit the ID, name, and description in the dialog, then click **Save**.
4. Press **Save changes** in the toolbar to persist `src/data/domains.json`.

### Add or edit a question

1. Run `npm run admin`.
2. Switch to the **Questions** tab. Questions are grouped by category; drag to reorder inside a group.
3. Use **Add question** (global) or a category’s **Add** button to insert a new item.
4. Open a question row, adjust prompt, weight, category, domain IDs, or options, and click **Save**.
5. Finish by hitting **Save changes** to write updates into `src/data/questions.json`.
