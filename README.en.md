# AI product portfolio · hicojuxy

[Interactive portfolio in Chinese](https://hicojuxy.github.io/ai-pm-portfolio/) · [Six-page PDF in Chinese](https://hicojuxy.github.io/ai-pm-portfolio/portfolio.pdf) · [Offline ZIP](https://hicojuxy.github.io/ai-pm-portfolio/offline.zip) · [中文](README.md) · [Email](mailto:hicojuxy31@gmail.com)

I build AI tools for people who need to check a source, approve a change, or tell whether a model is actually working. My background is in electronics and information technology. These five projects show how I turn a failure I can reproduce into a product decision.

[Two-page e-commerce selection in Chinese](https://hicojuxy.github.io/ai-pm-portfolio/ecommerce.pdf) with links to both working prototypes and walkthroughs.

## 1 · LabelProof — When a title and the OCR result agree on the wrong count

[Try the app](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/) · [57-second walkthrough](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/demo.mp4) · [Product decisions](projects/labelproof/) · [Raw results](projects/labelproof/evaluation/) · [Workflow and tools](projects/labelproof/TOOLKIT.md)

I built a browser tool that checks capacity, pack size and color on English water-bottle packaging against a listing title in English or Chinese. Select a field to highlight its source. Verify the facts to draft bilingual copy, or export a batch of conflicts for a second reviewer.

Retrying a smaller image region raised the number of synthetic cards with all three fields correct and above the review threshold from 13 to 17 out of 24. [Card I21](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#i21) still read “1 PACK” as “4 PACK” at a line score of 0.896. A listing that repeats this mistake looks consistent. The tool keeps the original image and asks for confirmation.

I separately ran two prompts on 36 synthetic text labels each with a local Qwen3-0.6B model. Even after removing outer code fences, the better prompt filled 13 fields that should have stayed empty. The app drafts copy from checked facts using a template. The [interactive report](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#lab) shows all 72 responses and both scoring rules.

## 2 · PriceDesk — Lowest today or down the most?

A lower sticker price can hide a shipping fee. A big price cut can still leave a seller more expensive than its peers. I built a [read-only comparison tool](https://hicojuxy.github.io/ai-pm-portfolio/compare/) with 12 synthetic offers, editable assumptions and a reviewable calculation for each result.

In the first test, a local model routed all eight price-drop questions to the lowest-price tool. A revised rule-based suggestion system got 19 of 24 additional questions right, including correct requests for clarification. The user confirms the tool. A local Qwen and MCP version records suggestions and manual corrections without shop access.

[42-second demo](https://hicojuxy.github.io/ai-pm-portfolio/compare/demo.mp4) · [Product and tests](projects/compare/) · [Local MCP traces](projects/compare/eval/mcp-metric-traces.json)

## 3 · PatchLens — Should we ship two extra correct answers?

I maintain game mods. Players reading a single patch note can face two opposite instructions. The stutter fix works on existing saves, while the culture adjustment requires a new game. I built a [search tool](https://hicojuxy.github.io/patchlens/) that keeps release IDs, verbatim excerpts and context together.

A follow-up like “Which version fixed it?” sometimes pushed a correct match below the retrieval threshold. I [fixed the acceptance criteria and probes](https://github.com/hicojuxy/ai-pm-portfolio/tree/e1418b30950451bc539c23665bd44f1fa2b4624e/experiments) before collecting results, then compared three query strategies.

| Strategy | Correct passage and excerpt ↑ | Unsupported questions with a returned result ↓ | Controls unchanged |
|---|---:|---:|---:|
| A · Original question | 10/12 | 5/12 | 8/8 |
| B · Strip the follow-up | 12/12 | 11/12 | 8/8 |
| C · Also check for repair language | 12/12 | 9/12 | 8/8 |

**Keep A for now.** C corrected one false positive and introduced five. In [case N01](https://hicojuxy.github.io/ai-pm-portfolio/review.html#N01), the excerpt describes a stutter fix in the same interface where the player reported missing music. A real citation can still mislead. Next I would check missing releases and separate related evidence from a confirmed fix.

The [32 targeted probes](experiments/) include 12 positive queries drawn from six passages. They measure retrieval and excerpt selection. They cannot estimate real user accuracy or generated answer quality. A [separate 54-case comparison](https://hicojuxy.github.io/ai-pm-portfolio/examples/retrieval.html) covers development regressions.

## 4 · Atuan — Which decisions belong to the user?

A note may contain two proposed tasks while I can only commit to one. In [Atuan](https://github.com/hicojuxy/atuan), an optional model proposes a plan using read-only tools. I can inspect sources and approve a subset of changes. The app rejects stale edits, guards against duplicate confirmation and rolls back a failed batch.

[Try the approval simulation](https://hicojuxy.github.io/ai-pm-portfolio/#atuan) · [Review a simulated shift handover](https://hicojuxy.github.io/ai-pm-portfolio/examples/handover.html) · [Inspect the tests](https://github.com/hicojuxy/atuan/actions/runs/51623646437)

## 5 · Punpun AI — Has the user seen an answer?

A server can finish a request after spending the output budget on reasoning alone. In this [desktop client](https://github.com/hicojuxy/punpun-ai) I require visible answer text and measure the wait for that text separately from overall completion. On one Windows machine the first full Vulkan request took **5.79 s**, versus a median of **0.25 s** for three warm requests. That gap matters when designing the first-run experience.

[Compare five configurations](https://hicojuxy.github.io/ai-pm-portfolio/#punpun) · [Inspect raw measurements](experiments/runs/) · [Get the desktop preview](https://github.com/hicojuxy/punpun-ai/releases/tag/v0.1.0)

## How I would validate the next release

- [Four-task prototype](https://hicojuxy.github.io/ai-pm-portfolio/study.html) and [research plan](research/discovery.md) — ask players to make a save-game decision and point to the evidence.
- [SQLite exercise](analytics/) — verify a task-success metric against 42 synthetic events, including retries and incomplete sessions.
- [Pilot calculator](https://hicojuxy.github.io/ai-pm-portfolio/pilot.html) — vary rework, adoption and recoverable time before deciding whether to expand a trial.

The research and pilot are proposals. The workflow demos use fictional records. I used AI assistance to prepare the portfolio, code and tests. [Source notes and reproduction steps](REPRODUCE.md) · [GitHub profile](https://github.com/hicojuxy)
