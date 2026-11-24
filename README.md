# English Trainer on A2UI

An English trainer where a Gemini agent builds every exercise screen with the A2UI protocol (v0.9).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) (`brew install uv`)
- pnpm
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Run

```bash
cp agent/.env.example agent/.env   # put your GEMINI_API_KEY there
cd agent && uv run .               # agent on http://localhost:10002
cd client && pnpm install && pnpm dev   # app on http://localhost:5003
```

Set `MODEL_NAME` in `agent/.env` to switch the Gemini model.
Restart the client dev server to start a fresh practice session.

## Tests

```bash
cd agent && uv run --with pytest pytest tests
cd client && pnpm test
```
