# AI product portfolio · hicojuxy

[Interactive portfolio in Chinese](https://hicojuxy.github.io/ai-pm-portfolio/) · [Four-page PDF in Chinese](https://hicojuxy.github.io/ai-pm-portfolio/portfolio.pdf) · [Offline ZIP](https://hicojuxy.github.io/ai-pm-portfolio/offline.zip) · [中文](README.md) · [Email](mailto:hicojuxy31@gmail.com)

I build AI tools for people who need to check a source, approve a change, or tell whether a model is actually working. My background is in electronics and information technology. These three projects show how I turn a failure I can reproduce into a product decision.

## 1 · PatchLens — Should we ship two extra correct answers?

I maintain game mods. Players reading a single patch note can face two opposite instructions. The stutter fix works on existing saves, while the culture adjustment requires a new game. I built a [search tool](https://hicojuxy.github.io/patchlens/) that keeps release IDs, verbatim excerpts and context together.

A follow-up like “Which version fixed it?” sometimes pushed a correct match below the retrieval threshold. I [fixed the acceptance criteria and probes](https://github.com/hicojuxy/ai-pm-portfolio/tree/e1418b30950451bc539c23665bd44f1fa2b4624e/experiments) before collecting results, then compared three query strategies.

| Strategy | Correct passage and excerpt ↑ | Unsupported questions with a returned result ↓ | Controls unchanged |
|---|---:|---:|---:|
| A · Original question | 10/12 | 5/12 | 8/8 |
| B · Strip the follow-up | 12/12 | 11/12 | 8/8 |
| C · Also check for repair language | 12/12 | 9/12 | 8/8 |

**Keep A for now.** C corrected one false positive and introduced five. In [case N01](https://hicojuxy.github.io/ai-pm-portfolio/review.html#N01), the excerpt describes a stutter fix in the same interface where the player reported missing music. A real citation can still mislead. Next I would check missing releases and separate related evidence from a confirmed fix.

The [32 targeted probes](experiments/) include 12 positive queries drawn from six passages. They measure retrieval and excerpt selection. They cannot estimate real user accuracy or generated answer quality. A [separate 54-case comparison](https://hicojuxy.github.io/ai-pm-portfolio/examples/retrieval.html) covers development regressions.

## 2 · Atuan — Which decisions belong to the user?

A note may contain two proposed tasks while I can only commit to one. In [Atuan](https://github.com/hicojuxy/atuan), an optional model proposes a plan using read-only tools. I can inspect sources and approve a subset of changes. The app rejects stale edits, guards against duplicate confirmation and rolls back a failed batch.

[Try the approval simulation](https://hicojuxy.github.io/ai-pm-portfolio/#atuan) · [Review a simulated shift handover](https://hicojuxy.github.io/ai-pm-portfolio/examples/handover.html) · [Inspect the tests](https://github.com/hicojuxy/atuan/actions/runs/51623646437)

## 3 · Punpun AI — Has the user seen an answer?

A server can finish a request after spending the output budget on reasoning alone. In this [desktop client](https://github.com/hicojuxy/punpun-ai) I require visible answer text and measure the wait for that text separately from overall completion. On one Windows machine the first full Vulkan request took **5.79 s**, versus a median of **0.25 s** for three warm requests. That gap matters when designing the first-run experience.

[Compare five configurations](https://hicojuxy.github.io/ai-pm-portfolio/#punpun) · [Inspect raw measurements](experiments/runs/) · [Get the desktop preview](https://github.com/hicojuxy/punpun-ai/releases/tag/v0.1.0)

## How I would validate the next release

- [Four-task prototype](https://hicojuxy.github.io/ai-pm-portfolio/study.html) and [research plan](research/discovery.md) — ask players to make a save-game decision and point to the evidence.
- [SQLite exercise](analytics/) — verify a task-success metric against 42 synthetic events, including retries and incomplete sessions.
- [Pilot calculator](https://hicojuxy.github.io/ai-pm-portfolio/pilot.html) — vary rework, adoption and recoverable time before deciding whether to expand a trial.

The research and pilot are proposals. The workflow demos use fictional records. I used AI assistance to prepare the portfolio, code and tests. [Source notes and reproduction steps](REPRODUCE.md) · [GitHub profile](https://github.com/hicojuxy)
