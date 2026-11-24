# English Trainer on A2UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local English trainer where a Gemini agent builds each exercise screen (start form, role-play turn, story with questions, feedback) as A2UI 0.9.

**Architecture:** A Python A2A server (`agent/`) adapted from the official `samples/agent/adk/restaurant_finder`: Google ADK runs Gemini, `a2ui-agent-sdk` validates the model's A2UI JSON against the basic catalog. A React app (`client/`) adapted from `samples/client/react/shell`: a Vite middleware proxies `/a2a` to the agent, `@a2ui/react` renders surfaces, button actions go back to the agent.

**Tech Stack:** Python ≥3.10 via uv, `google-adk`, `a2a-sdk[http-server]`, `a2ui-agent-sdk` 0.12.x, `a2ui-a2a` 0.4.x, `a2ui-adk` 0.3.x; React 19, Vite, `@a2ui/react` 0.16.1, `@a2ui/web_core` 0.16.1, `@a2ui/markdown-it` 0.2.4, `@a2a-js/sdk` ^0.3.13.

**Spec:** `docs/superpowers/specs/2026-11-24-english-trainer-design.md`

**Reference source:** the official repo `github.com/a2ui-project/a2ui`, folders `samples/agent/adk/restaurant_finder` and `samples/client/react/shell` (sparse-clone them; the full clone times out).

## Global Constraints

- A2UI protocol version: 0.9 only (`ProtocolVersion.V0_9`, `"version": "v0.9"`, catalog `https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json`).
- Components: only the 0.9 basic catalog — Text, Image, Icon, Row, Column, List, Card, Tabs, Modal, Divider, Button, TextField, CheckBox, ChoicePicker, Slider.
- API key: `GEMINI_API_KEY` in `agent/.env` (Google AI Studio key); `agent/.env` is git-ignored, `agent/.env.example` is committed.
- Model: env `MODEL_NAME`, default `gemini-3.6-flash` (same as the sample).
- Ports: agent `10002`, client `5003`.
- State lives only in the ADK in-memory session; nothing is written to disk.
- Interface text in English.
- Dependencies come from PyPI/npm, not the sample's monorepo workspace links.

## Review Focus

- A follow-up action must reach the same ADK session: the sample's middleware sends every message without a `contextId`, so each click would start a new session and the agent would forget mistakes. Pinned by Task 3's middleware `contextId` test.
- The model returns invalid A2UI JSON: the sample's one retry and the text fallback must stay; the client must show that text instead of a blank screen. Pinned by Task 3's text-part test.
- The user types a free reply in role-play instead of clicking: the typed text must travel in the action context, not be lost. Pinned by Task 2's `free_reply` test.
- A story question answered with nothing selected: the `check_answers` query must say which answers are empty so the agent marks them wrong instead of failing. Pinned by Task 2's empty-answer test.
- `GEMINI_API_KEY` missing: the agent exits with the sample's clear error. Kept from the sample's `__main__.py`, checked by hand in Task 4.

---

### Task 1: Agent server with trainer prompt and screen examples

**Files:**
- Create: `.gitignore`, `agent/pyproject.toml`, `agent/.env.example`, `agent/__init__.py`, `agent/__main__.py`, `agent/agent.py`, `agent/prompt_builder.py`
- Create: `agent/examples/0.9/start_screen.json`, `roleplay_turn.json`, `story_questions.json`, `feedback.json`
- Test: `agent/tests/test_examples.py`

**Interfaces:**
- Produces: `TrainerAgent(base_url: str)` with `.agent_card: AgentCard` and `async stream(query: str, session_id: str, ui_version: str | None, use_streaming: bool = True) -> AsyncIterable[dict]` — same contract as the sample's `RestaurantAgent.stream`.
- Produces: action names the examples emit, used by Task 2: `start_session` (context `level`, `topic`), `choose_reply` (context `reply`), `free_reply` (context `text`), `check_answers` (context `answers`: object of question id → chosen/typed value), `next_exercise` (empty context).

- [ ] **Step 1: Set up the repo and agent project**

`git init` in `~/dev/personal/a2ui-english`. `.gitignore`: `.env`, `.venv/`, `node_modules/`, `dist/`, `__pycache__/`. `agent/pyproject.toml`: the sample's file minus `litellm` and minus the `[tool.uv.sources]` workspace block; name `a2ui-english-agent`. `.env.example`: `GEMINI_API_KEY=` and `MODEL_NAME=gemini-3.6-flash`. Install uv if missing: `brew install uv`.

- [ ] **Step 2: Write the failing test**

```python
# agent/tests/test_examples.py
import os
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.processor import CatalogConfig
from a2ui.utils import load_examples

EXAMPLES = os.path.join(os.path.dirname(__file__), "..", "examples", "0.9")

def test_all_screen_examples_validate_against_basic_catalog():
    catalog = CatalogConfig(BasicCatalog(ProtocolVersion.V0_9)).transformed_catalog
    text = load_examples([catalog], EXAMPLES, validate=True)
    for name in ["START_SCREEN", "ROLEPLAY_TURN", "STORY_QUESTIONS", "FEEDBACK"]:
        assert name in text.upper()
```

- [ ] **Step 3: Run it to make sure it fails**

Run: `cd agent && uv run --with pytest pytest tests/test_examples.py -v`
Expected: FAIL (examples folder missing or names absent). If `load_examples` labels examples differently than by file name, adjust the assertion to its real labels and note it.

- [ ] **Step 4: Write the four examples in the shape of the sample's `examples/0.9/*.json`**

Each is a list of `createSurface` + `updateComponents` + `updateDataModel` messages, values with `[Placeholder]` text like the sample.
- `start_screen.json`: surface `start`; Card → Column: h2 title, ChoicePicker `level` (options A2, B1, B2, C1, bound to `/level`), TextField `topic` (`/topic`), Button → action `start_session` with context `level`, `topic` from those paths.
- `roleplay_turn.json`: surface `roleplay`; Card → Column: Text scene, Text partner line, List of 3 Buttons each with action `choose_reply` and context `reply` = its literal text, TextField `/freeText`, Button action `free_reply` with context `text` from `/freeText`.
- `story_questions.json`: surface `story`; Card → Column: h2 title, Text story, then per question a ChoicePicker (multiple choice) or a TextField (gap fill) bound to `/answers/q1`, `/answers/q2`…, Button action `check_answers` with context `answers` from `/answers`.
- `feedback.json`: surface `feedback`; Card → Column: Icon (check or close), h3 verdict, Text correct form, Text explanation, Button action `next_exercise`.

- [ ] **Step 5: Run the test to make sure it passes**

Run: `cd agent && uv run --with pytest pytest tests/test_examples.py -v`
Expected: PASS

- [ ] **Step 6: Write `prompt_builder.py` and `agent.py`**

`prompt_builder.py`: `ROLE_DESCRIPTION` — an English tutor that adapts to the user's level and the mistakes made earlier in this conversation; output MUST be A2UI. `UI_DESCRIPTION` rules:
- first message or `START_SESSION` not yet received → `START_SCREEN_EXAMPLE`;
- after `START_SESSION` and after each `NEXT_EXERCISE` → alternate between `ROLEPLAY_TURN_EXAMPLE` and `STORY_QUESTIONS_EXAMPLE`, aimed at the user's recent mistakes;
- after `CHOOSE_REPLY` / `FREE_REPLY` → `FEEDBACK_EXAMPLE` on the reply, then the next role-play turn as a second surface;
- after `CHECK_ANSWERS` → one `FEEDBACK_EXAMPLE` surface covering all answers;
- always `path` in `updateDataModel`; new surface ids per response are not required (the client clears surfaces before each send).

`agent.py`: copy of the sample's `RestaurantAgent` renamed `TrainerAgent`, with: only `ProtocolVersion.V0_9` in the version loop; no `tools`; no text runner — when `ui_version` is `None`, yield one completed text part "This app needs an A2UI client."; agent card name "English Trainer", one skill `english_practice`; keep the validation-and-retry loop unchanged. `__main__.py`: the sample's, importing `TrainerAgent`/`TrainerAgentExecutor`, without the `/static` mount.

- [ ] **Step 7: Commit**

```bash
git add .gitignore agent
git commit -m "feat: add trainer agent with A2UI screen examples"
```

### Task 2: Executor that turns UI actions into agent queries

**Files:**
- Create: `agent/agent_executor.py`
- Test: `agent/tests/test_action_query.py`

**Interfaces:**
- Consumes: `TrainerAgent` from Task 1; action names and contexts listed in Task 1.
- Produces: `action_to_query(name: str, context: dict) -> str` (module-level, pure) and `TrainerAgentExecutor(agent: TrainerAgent)`.

- [ ] **Step 1: Write the failing tests**

```python
# agent/tests/test_action_query.py
from agent_executor import action_to_query

def test_start_session_carries_level_and_topic():
    q = action_to_query("start_session", {"level": "B1", "topic": "travel"})
    assert q.startswith("START_SESSION") and "B1" in q and "travel" in q

def test_free_reply_carries_typed_text():
    q = action_to_query("free_reply", {"text": "I goes to the station"})
    assert q.startswith("FREE_REPLY") and "I goes to the station" in q

def test_choose_reply_carries_reply():
    assert "Could I get a coffee?" in action_to_query("choose_reply", {"reply": "Could I get a coffee?"})

def test_check_answers_marks_empty_answers():
    q = action_to_query("check_answers", {"answers": {"q1": "went", "q2": ""}})
    assert q.startswith("CHECK_ANSWERS") and "q1: went" in q and "q2: (no answer)" in q

def test_next_exercise():
    assert action_to_query("next_exercise", {}).startswith("NEXT_EXERCISE")

def test_unknown_action_falls_back():
    assert "unknown_thing" in action_to_query("unknown_thing", {"a": 1})
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `cd agent && uv run --with pytest pytest tests/test_action_query.py -v`
Expected: FAIL with `ModuleNotFoundError: agent_executor`

- [ ] **Step 3: Implement `agent_executor.py`**

Copy of the sample's executor renamed `TrainerAgentExecutor`; the `if action == ...` chain becomes a call to `action_to_query`; only the v0.9 `action` payload branch is kept; final state is always `TaskState.input_required` (the session never completes). `action_to_query` uppercases the action name as the query prefix, followed by its context; for `check_answers` one `id: value` line per answer with empty values written as `(no answer)`.

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `cd agent && uv run --with pytest pytest tests -v`
Expected: all PASS

- [ ] **Step 5: Commit**

```bash
git add agent/agent_executor.py agent/tests/test_action_query.py
git commit -m "feat: map trainer UI actions to agent queries"
```

### Task 3: React client that keeps one conversation

**Files:**
- Create: `client/package.json`, `client/index.html`, `client/vite.config.ts`, `client/tsconfig.json`, `client/src/main.tsx`, `client/src/App.tsx`, `client/src/App.css`, `client/src/client.ts`, `client/middleware/a2a.ts`, `client/middleware/context.ts`
- Test: `client/middleware/context.test.ts`, `client/src/client.test.ts`

**Interfaces:**
- Consumes: agent card at `http://localhost:10002/.well-known/agent-card.json`; action names from Task 1 (the client does not interpret them).
- Produces: `withContext(params: MessageSendParams, contextId: string | undefined): MessageSendParams` and `contextIdOf(event: unknown): string | undefined` in `middleware/context.ts`; `A2UIClient.send(message, onChunk, onText?)` in `src/client.ts`.

- [ ] **Step 1: Set up the client**

`package.json`: the sample's dependency list with real versions (`@a2ui/react` 0.16.1, `@a2ui/web_core` 0.16.1, `@a2ui/markdown-it` 0.2.4, `@a2a-js/sdk` ^0.3.13, react/react-dom ^19.2.7), dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/*`, `vitest`; scripts `dev: vite`, `test: vitest run`; no wireit, eslint, gts. `vite.config.ts` and `tsconfig.json` as in the sample. `pnpm install`.

- [ ] **Step 2: Write the failing tests**

```ts
// client/middleware/context.test.ts
import {expect, test} from 'vitest';
import {withContext, contextIdOf} from './context';

const params = {message: {messageId: 'm', role: 'user', parts: [], kind: 'message'}} as any;

test('first message has no contextId', () => {
  expect(withContext(params, undefined).message.contextId).toBeUndefined();
});
test('later messages reuse the stored contextId', () => {
  expect(withContext(params, 'ctx-1').message.contextId).toBe('ctx-1');
});
test('contextId is read from task and status-update events', () => {
  expect(contextIdOf({kind: 'task', contextId: 'ctx-1'})).toBe('ctx-1');
  expect(contextIdOf({kind: 'status-update', contextId: 'ctx-2'})).toBe('ctx-2');
  expect(contextIdOf({kind: 'other'})).toBeUndefined();
});
```

```ts
// client/src/client.test.ts — text parts reach the UI
// Mock global fetch to return an SSE body with
// `data: [{"kind":"text","text":"I'm sorry, I'm having trouble"}]\n\n`;
// assert send(..., onChunk, onText) calls onText with that text and onChunk is not called.
```

- [ ] **Step 3: Run them to make sure they fail**

Run: `cd client && pnpm test`
Expected: FAIL (modules missing)

- [ ] **Step 4: Implement**

- `middleware/context.ts`: the two pure functions from Interfaces.
- `middleware/a2a.ts`: the sample's middleware with one module-level `let contextId: string | undefined`; before sending, `sendParams = withContext(sendParams, contextId)`; on each streamed chunk (and the non-streaming result) set `contextId = contextIdOf(chunk) ?? contextId`; also forward text parts unchanged (the sample already writes all parts).
- `src/client.ts`: the sample's, plus `onText?: (text: string) => void` called for `kind: 'text'` parts.
- `src/App.tsx`: the sample's shell reduced to: title "English Trainer", no mock mode, no configs, no hero image; on mount sends `"Start"` so the agent shows the start screen (no text form); shows the spinner, the error, the latest agent text (from `onText`) and the surfaces. Keep the clear-surfaces-before-send and the action → `{version: 'v0.9', action}` wiring.

- [ ] **Step 5: Run the tests to make sure they pass**

Run: `cd client && pnpm test`
Expected: all PASS

- [ ] **Step 6: Commit**

```bash
git add client
git commit -m "feat: add React client that keeps one A2A conversation"
```

### Task 4: Run end to end and write the README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Check the missing-key error**

Run: `cd agent && GEMINI_API_KEY= uv run .`
Expected: exits with "GEMINI_API_KEY environment variable not set".

- [ ] **Step 2: Start both sides with the user's key**

Ask the user to put their key in `agent/.env` (never read or print it). Run `cd agent && uv run .` and `cd client && pnpm dev`.
Expected: `curl http://localhost:10002/.well-known/agent-card.json` returns the "English Trainer" card; `http://localhost:5003` shows the start screen.

- [ ] **Step 3: Walk the loop in the browser**

Pick B1 + a topic → a role-play or story screen appears; answer → feedback card; "Next" → the other exercise type. Make one deliberate mistake and check that the next exercise targets it (proves the session is kept).
Expected: every screen renders; the agent log shows one session id across all requests.

- [ ] **Step 4: Write `README.md`**

What it is (one line), prerequisites (uv, pnpm, a Google AI Studio key), the two run commands, the ports.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: add run instructions"
```
