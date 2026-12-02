# matrix-helper

Avoid manual errors when doing matrix operations.

![Transformations panel with the current matrix and the next row operation, beside a history of each step](./images/matrix-helper-hero.png)

[Live Demo](https://d1zkbkakhnruy.cloudfront.net/)

# Project Summary
Nuxt web app for guided matrix work: find a matrix inverse, reduce to reduced row echelon form (RREF), and apply row operations with a step-by-step history (stored in the browser) so you can see how the matrix changed at each step.

# Problem Solved
Matrix work is easy to get wrong by hand. I discovered that while working with one of my children on matrix problems until 1 AM one day.

This tool runs the operations for you so you can focus on the strategy of inverting the matrix or getting it to reduced row echelon form without worrying if you dropped a negative sign or mis-added somewhere.

# Project setup
```
npm install
```

## Development server
```
npm run dev
```

## Static site
```
npm run generate
```

## Preview the static site
```
npm run preview
```

`npm run preview` serves `.output/public`, which `npm run generate` writes.

## Unit tests
```
npm run test
```

This repo includes a dev container (Node version pinned in `package.json`). Open the folder in Cursor or VS Code and use **Dev Containers: Reopen in Container**, then run the commands above inside the container.

# Technologies Used
* Nuxt
* Vue 3 (Composition API)
* TypeScript
* Vitest
* Bootstrap
* ESLint and Prettier

# Issues that remain that I don't plan to fix
This is not a production-ready app. It's intended to show my code style and architecture. I don't plan to fix these issues, mostly because it's good enough for intermittent use by high school students.

This is another lesson that I learned from working with AI: you have to assess when to just ship.  Apparently Claude Ship is better about realizing that some issues are not worth fixing, but I haven't worked with it.

## Serious

### 1. Add on a one-row matrix throws and the click handler does not catch it

The second add row defaults to `2` and nothing clamps it when the matrix has one row:

```104:106:app/components/editing-form.vue
    const addOperationRowId01 = ref(1);
    const addOperationRowId02 = ref(2);
    const addOperationRowToReplace = ref(1);
```

Row count can be 1 (`roundToGreaterThanZero`). The select has only option `1`, so it renders blank, but the model stays `2`. Duplicate-row and replace-row checks compare those model values, so Apply looks enabled. `copyMatrixRow` then throws `Matrix row 2 is missing`, the promise from the click is unhandled, and the matrix does not change. The same defaults are used after a refresh restores a one-row history entry.

### 2. The arithmetic is binary floating point, shown unrounded

Every entry and coefficient is a JS `number`. `formatMatrix` prints those values with `join`, so there is no fraction type and no rounding. `0.1 * 3` is `0.30000000000000004`. A coefficient of `0.1` plus `0.2` is stored as `0.30000000000000004`, and the history sidebar saves that as the step. Dividing a row by 3 depends on whatever decimal the user typed, not on `1/3`. That fights the reason the app exists: inverse and reduced row echelon form (RREF) are mostly fractions, and the history will record a wrong matrix that looks like an arithmetic mistake.

## Medium

- Both dialogs set `aria-modal="true"` and do not trap focus, mark the page `inert`, or lock scroll (`app/components/confirm-modal.vue`, `app/components/content-modal.vue`). The page behind “Start over?” still works.
- The disabled “Add identity matrix” wrapper uses `tabindex="-1"`, so it is not in the tab order and the tooltip never shows for keyboard users (`app/pages/index.vue`). Bootstrap’s pattern for this is `tabindex="0"` on the wrapper. The page test asserts `-1`.
- The operation radios are `<label>`s that wrap more inputs and the row `<select>`s, which also contain `<label>`s. That is invalid HTML and a messy accessible name.
- Restoring a session does `matrix.value = latestEntry.matrix` (`app/pages/index.vue`), so the live matrix and the last history entry are the same `Map`. Transformations replace the map, so this is latent: any later in-place `.set` rewrites the history entry too. Row and column counts are also left at `2` after restore.
- History keys are `length + 1` with no `storage` event. A second tab shows a stale sidebar, and “Start transformations” there calls `clearHistory()` and wipes the other tab. The storage decision says local storage is fine across tabs.
- There is no upper bound on dimensions. A large row count runs `for (let row = 1; row <= matrixRowLength; row++)` and mounts that many inputs.
- `devtools: { enabled: true }` in `nuxt.config.ts` turns Nuxt DevTools on outside development. `app.vue` is `<script setup>` without `lang="ts"`, and its `useSeoMeta` title is overwritten by the page title `"Home"`.
- ESLint only enables `curly`. `npm run lint` does not run Vue or TypeScript rules.

## Tests

Line coverage is forced to 100%. `editing-form.spec.ts` mocks `applyMatrixTransformation`. `index.spec.ts` mocks `useMatrixHistory`. Nothing asserts a non-terminating decimal.

No serious security issues: history is rendered as text, stored entries are shape-checked, and the deploy workflow assumes the AWS role only after `nuxt generate`. The reusable `run: ${{ inputs.command }}` is script injection if that input is ever wired to a pull request title or branch name; today the only caller passes a fixed command.
