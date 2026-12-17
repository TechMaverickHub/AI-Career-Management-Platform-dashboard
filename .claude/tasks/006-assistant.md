# Task 006 — AI career assistant (Phase 6)

Status: ✅ done (built in the same autonomous run as 001).

## Goal
Chat with the assistant about your own data, see which sources an answer used and how the run
went, and manage career memory — with proposed memories shown as pending until approved.

## Approach
- `AssistantPage`: conversation list (conversation id in the URL `?c=`), `ChatPanel`, career
  memory tab, `RunDetails` drawer.
- Chat: Enter sends, Shift+Enter new line, 4000-char limit, optimistic user bubble and a
  "working" status; answers show source badges, intent and a link to run details. When a run
  creates approval drafts the bubble says "awaiting your approval — nothing was saved yet" and
  links to the optimizer. Failed runs show the run id; the question text is kept.
- Run details show workflow, agent, provider/model, prompt version and audit steps (references
  and sources only — no prompts or chain-of-thought).
- Memory: filter by status/kind, archive/restore directly; content or kind edits return 409
  `APPROVAL_REQUIRED` and the dialog links to the draft.
- The chat panel remounts only when the user switches conversation, so the first answer of a
  new conversation keeps its sources/approval notes (they exist only in the chat response).

## Handover
- **Files:** `src/features/assistant/**`.
- **Client state:** `assistant.*` keys; run polled every 2 s while `running`. Response metadata
  per message kept in component state (not persisted).
- **API usage:** `POST assistant/chat`, `GET assistant/conversations`, `GET assistant/conversations/{id}`,
  `GET assistant/runs/{id}`, `GET assistant/memory`, `PATCH assistant/memory/{id}`.
- **Backend changes needed:** stored per-message sources would let older answers show them
  after reload.
- **Tests:** route render test for `/assistant` (conversation list).
