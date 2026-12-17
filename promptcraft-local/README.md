# PromptCraft 3

A local prompt editor using FastAPI, LangGraph and Ollama. Six agent roles share one local model. The editor displays an immediate template while the model works. There are no API fees or external inference services.

## Windows

Extract the ZIP and open the folder containing app.py. With Python 3.12 installed, double-click **Start PromptCraft.cmd**. The launcher creates a virtual environment if needed, installs dependencies from requirements.txt and starts the server. Open http://127.0.0.1:8765 and leave the terminal running. Stop the server with Ctrl+C before upgrading.

Equivalent PowerShell commands

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app:app --port 8765
```

## macOS and Linux

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --port 8765
```

## Enable the six agents

Install [Ollama](https://ollama.com/download) on the same computer and open it. In a second terminal run `ollama pull qwen2.5:3b` once (about 1.9 GB). Check the model appears in `ollama list`. Set PROMPTCRAFT_MODEL before starting FastAPI to use another local model supporting structured JSON.

Select **Run six AI agents** and generate. Answer any clarification or leave it blank and select **Continue**. The template remains available for copying while the agents work. **Stop** ends the stream and keeps the current draft. Processing can take several minutes on CPU. If an agent times out after 90 seconds or returns an invalid result, the editor retains the available draft and reports the interruption. Turn off AI for instant template mode.

## Master orchestrator

The compiled LangGraph state machine runs each role sequentially with a distinct system instruction, input context and validated response schema.

| Stage | Responsibility |
|---|---|
| Intent analysis | Infer objective and category, preserving an explicit category |
| Clarification | Identify missing context and optionally ask one question |
| Domain expert | Suggest concrete directions for the chosen category |
| Prompt architect | Write instructions using the expert advice and target settings |
| AI critic | Evaluate intent, specificity, deliverable, detail and consistency |
| Refinement | Revise using the critique, then return to the critic for a final check |

The browser reads newline-delimited JSON from POST /stream. The first event contains a template. If clarification is needed, the request ends. Continue starts a fresh run with the answer, repeats intent analysis and bypasses clarification. API clients can pass an empty clarification string to skip questions. POST /generate returns the last event only. See /docs for the API.

The original brief and supplied clarification stay in the prompt. The second candidate wins only if the critic finds the intent intact and it beats the eligible first draft. If both fail intent preservation, the app keeps the template. Review scores are subjective. A spelling heuristic checks uppercase name variants and can overcorrect similar acronyms. Check facts, names and constraints before use. The app generates text prompts only.

Saved prompts live in this browser's local storage. Review history lasts until editing or a new generation. Keep the server on loopback for personal use.

## Tests

Run `python -m unittest -v` inside the virtual environment. Tests use mocked model calls and require no model download. They cover 165 combinations, streaming, routing, clarification, selection and failure recovery.
