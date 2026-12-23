# Task 011: Switch model from the dashboard (frontend half of API task 027)

## Goal
Change the AI provider and model from the header or Settings, picking from a list.

## Scope
`ModelPicker` (list, or free text if the list cannot be read), header `ModelSwitcher`,
OpenRouter in Settings, regenerated API types. No key entry in the UI.

## Architecture decisions
Settings and the switcher share `ModelPicker` and `PATCH /settings`. The saved model stays
selectable even if the provider no longer lists it.

## Checklist
- [x] Picker, switcher, Settings, tests

## Handover
Files: `src/features/settings/{api,hooks}.ts`, `components/{ModelPicker,ModelSwitcher,AiSettings}.tsx`,
`model-switch.test.tsx`, `src/layouts/Header.tsx`, `src/lib/{constants,query-keys}.ts`,
`src/mocks/{data,handlers}.ts`, `src/types/api.generated.ts`.
Tests: 64 passed with `--no-file-parallelism`; the parallel run timed out on this machine.
Not checked in a browser.
