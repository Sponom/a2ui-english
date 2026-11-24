# English trainer on A2UI — design

## Intent
A practice project to learn the A2UI protocol by hand.
The agent builds a different interface for each exercise, so the app shows several A2UI screen types instead of one chat.

## Goals
- An English trainer with two exercise types:
  - Role-play dialogue: the agent sets a scene, the user picks a reply from buttons or types their own, the agent answers and points out mistakes.
  - Story and questions: a short text, then multiple-choice questions and gap-filling.
- A feedback card after each answer: right or wrong, the correct form, a short explanation.
- The agent switches between the two types and picks the next task based on the user's mistakes in the current session.

## Non-goals
- Saving progress between runs (state lives in the session only).
- Accounts, audio, deployment, other exercise types.

## Constraints
- Agent: Python, Google ADK, `a2ui-agent-sdk`, Gemini through `GEMINI_API_KEY` (a Google AI Studio key).
- Client: React with `@a2ui/react`.
- Runs locally only.
- The official sample emits A2UI 0.8 and 0.9, not 1.0, so the project uses 0.9.
- `uv` is not installed (`brew install uv`); system Python is 3.9, so uv provides a newer one.

## Approaches
- Python agent + React client — picked: the official Gemini sample (`samples/agent/adk/restaurant_finder` + `samples/client/react/shell`) gives a working agent–client link to start from.
- TypeScript agent + React client — rejected: the Node sample is thinner and the SDK is younger.

## Decided
- Start from the two official samples, then replace the restaurant logic with the trainer.
- Session-only state: the agent keeps the mistakes list in the ADK session.

## My calls (correct if wrong)
- A start screen where the user picks a level (A2–C1) and a topic, built by the agent as an A2UI form.
- Interface text in English.

## Left to the builder
- Whether the React client can use published `@a2ui/*` npm packages or needs the sample's monorepo workspace links.
- Prompt and A2UI examples per screen, following the sample's `prompt_builder.py` and `examples/` layout.
