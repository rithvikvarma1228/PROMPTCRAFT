# PromptCraft

A local prompt editor with a LangGraph workflow, FastAPI backend and responsive HTML/CSS/JavaScript client. No API keys, hosted services or paid subscriptions required.

## Quick start

Tested on Python 3.12. Run from the project folder.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 8765
```

On Windows use `.venv\Scripts\activate` for activation in Command Prompt. Open http://127.0.0.1:8765 and try **Build an app** with Codex and Detailed selected. Edit the result, save it, then reopen it from Library. API documentation lives at /docs.

## Optional local inference

Install [Ollama](https://ollama.com/download) on the machine running FastAPI. Start the Ollama application or run `ollama serve` if it is not already running. In another terminal run `ollama pull qwen2.5:3b`. This downloads model weights and requires local disk, RAM and compute. To use another installed model set PROMPTCRAFT_MODEL before starting FastAPI.

Enable **Review & refine with AI** and generate again. Open **AI review** to compare drafts, feedback and individual checks. The label above the result identifies the author of the selected draft. A reviewed template can win. Check that the refined version retains the original constraints. If Ollama is unavailable, times out or indicates truncation, the best reviewed draft or the original template is returned with a warning.

## Workflow

```mermaid
flowchart LR
  A[Validated brief] --> B[Classify or use manual category]
  B --> C[Compose template]
  C -->|Template| E[Editable result]
  C -->|AI enabled| D[Evaluate with Ollama]
  D -->|Checks failed and budget remains| F[Rewrite with feedback]
  F --> D
  D -->|Pass or limit| G[Select best eligible draft]
  D -->|Interrupted| G
  F -->|Interrupted| G
  G --> E
```

The classifier counts unique matching English keywords. Ties use profile order and unmatched ideas use General. Override ambiguous matches in the category menu. Target presets add formatting guidance. They never call the named platforms. Template mode is deterministic. AI mode makes three to five local model calls, or fewer if interrupted. LangGraph evaluates the template and allows up to two feedback-guided rewrites. Each review uses an Ollama JSON schema validated with Pydantic. The model judges intent retention, specificity, deliverable clarity, detail and consistency. The score counts positive checks. The stock template always fails the specificity check because its added instructions are shared across a whole category. This triggers a first rewrite even when the model is overly generous. A perfect score stops the loop. A rewrite must retain intent, preserve the original digit sequences and strictly improve the selected score to replace the current result. The app preserves the original draft verbatim and appends a validated instructions field. This protects the original wording, though added instructions can still conflict with it. The same model writes and reviews, so scores are subjective and can miss problems.

Review history belongs to the current generation. Editing hides it and saving stores only the edited text and category/engine label. The backend keeps no prompt database. Saved text stays in browser local storage, accessible to anyone using that browser profile. Keep this single-user server on loopback.

## Verification

Run `python -m unittest -v`. The suite covers input validation, routing, optional inference with mocked responses, fallback and 165 category/target/detail combinations. These checks verify structure and behavior. To evaluate quality, compare downstream responses to raw and generated prompts on the same model with the same settings, scoring task completion and constraint retention separately.
