# Prompting module and frameworks to reuse for a modular local content engine POC (generator → governance → storage, images first)

Research date: 2026-12-10. About 17 searches and fetches. Most findings come from official docs. Blog comparisons are marked as opinion where they are used.

## 1. Prompt management: templates, variables, versioning, registries, evaluation

### Takeaway
For a POC, keep prompt templates as files in git: Jinja2- or YAML-style templates with `{{variables}}`, plus a small loader. That gives versioning (git history) and review (pull requests) for free. The registries (Langfuse, MLflow) share one idea worth copying even without them: an immutable numbered version, a movable label or alias (`production`, `latest`, `experiment-a`), and a client-side cache. Promptfoo fits as an offline evaluation and regression harness. DSPy only pays off once you have a metric and labelled examples.

### Cited Findings
- Langfuse prompt model: every save creates an immutable version (1, 2, 3). Labels point at exactly one version. `production` is the default label, `latest` always points to the newest version, and custom labels can be used for staging, tenants or A/B tests (e.g. `prod-a` / `prod-b`). — [Langfuse concepts](https://langfuse.com/docs/prompt-and-skill-management/concepts.md); [Langfuse version control](https://langfuse.com/docs/prompt-management/features/prompt-version-control)
- Langfuse deploys a prompt by moving the `production` label to a new version and rolls back by pointing it at an earlier one, with no code change. Prompts are cached client-side ("no latency, removes availability risk"), so traces just after an update may still use the old version unless the TTL is shortened. — [Langfuse concepts](https://langfuse.com/docs/prompt-and-skill-management/concepts.md)
- Langfuse prompt types are `text` (single string) and `chat` (array of role messages). The type is fixed at creation. Prompts support variables, references to other prompts, message placeholders, and an optional `config` object that influences model behaviour. — [Langfuse concepts](https://langfuse.com/docs/prompt-and-skill-management/concepts.md)
- Protected labels (locking `production`) and prompt audit logs are Enterprise Edition features when self-hosted. — [Langfuse version control](https://langfuse.com/docs/prompt-management/features/prompt-version-control); [protected labels changelog](https://langfuse.com/changelog/2025-04-02-protected-prompt-labels.md)
- Langfuse status: ClickHouse acquired Langfuse in January 2026. Core features stay MIT-licensed, self-hosting remains "first-class", and Langfuse Cloud keeps running. — [ClickHouse blog](https://clickhouse.com/blog/clickhouse-acquires-langfuse-open-source-llm-observability); [Langfuse press](https://www.langfuse.com/press); [Orrick notice, 26 Jan 2026](https://www.orrick.com/fr-FR/News/2026/01/Open-source-LLM-Observability-Langfuse-Acquired-by-ClickHouse-Inc)
- MLflow Prompt Registry uses the same git-like model: immutable numbered versions, mutable aliases, version tags, and loading by URI such as `prompts:/summarization-prompt@latest` or `@production`. `set_prompt_alias()` / `delete_prompt_alias()` manage aliases. The recommended rollback pattern keeps a `production-previous` alias. — [MLflow aliases docs](https://mlflow.org/docs/latest/genai/prompt-registry/manage-prompt-lifecycles-with-aliases/); [Databricks prompt registry](https://docs.databricks.com/aws/en/mlflow3/genai/prompt-version-mgmt/prompt-registry/)
- The docs advise apps to reference aliases, not hard-coded version numbers. The client caches templates. The Databricks-hosted flavour is marked Beta. — [Databricks prompt registry](https://docs.databricks.com/aws/en/mlflow3/genai/prompt-version-mgmt/prompt-registry/)
- Promptfoo: OpenAI announced an agreement to acquire Promptfoo on 9 March 2026 and said it would keep building the open-source offering. Coverage disagrees on whether the deal had closed at the time. — [Promptfoo blog](https://promptfoo.dev/blog/promptfoo-joining-openai); [TechCrunch](https://www.techcrunch.com/2026/03/09/openai-acquires-promptfoo-to-secure-its-ai-agents/); [OpenAI](https://openai.com/he-IL/index/openai-to-acquire-promptfoo/)
- Promptfoo can pull prompts from Langfuse, so the two combine (registry plus eval). — [Promptfoo Langfuse integration](https://promptfoo.dev/docs/integrations/langfuse)
- DSPy treats prompts as programs that are optimized against a metric, not as fixed strings. Gains vary by task, and optimization needs a measurable objective and examples. A low-authority heuristic says programmatic optimization tends to beat hand-tuning above about 100 labelled examples. — [arXiv 2507.03620 DSPy case study](https://arxiv.org/pdf/2507.03620); [Statsig perspective](https://www.statsig.com/perspectives/dspy-vs-prompt-tuning)
- Haystack 2.25 added Jinja2 templates for agents, a sign that Jinja2 is the de facto template language in Python LLM frameworks. — [Haystack release notes](https://haystack.deepset.ai/release-notes/2.23.0)

### Inferences
- POC design for the Prompting module:
  - Put each prompt in a folder `prompts/<name>/` with `template.j2` (or YAML holding `system`, `user`, `negative`, `params`), plus a frontmatter or `meta.yaml` with `version`, `model`, `params` and `variables`. This mirrors Langfuse's text/chat plus `config` split.
  - Use a `PromptRegistry.get(name, label="production")` that reads from git files now and can be backed by Langfuse or MLflow later behind the same interface.
  - Record `prompt_name + version + rendered_text + variables` with every generation run. Reproducibility and governance both depend on this.
- A/B for a POC means rendering two template versions, running both, and comparing in a Promptfoo or simple scoring sheet. Traffic-splitting infrastructure is overkill.
- Graduate to Langfuse prompt management when non-developers need to edit or promote prompts without a deploy, or once tracing is already in Langfuse. Graduate to DSPy only once there is a scored dataset (e.g. human-rated images) and a metric.
- Unverified (from general knowledge, not checked this session): Jinja2's `SandboxedEnvironment` and `StrictUndefined` are the usual way to render untrusted or user templates safely and to fail on missing variables. Check this against the Jinja2 docs.

### Gaps
- PromptLayer's current (2026) feature set and pricing were not researched. Search budget went to the open-source options.
- No source gave Langfuse's exact variable syntax or `config` schema in this session (the data-model page returned 404). Langfuse is commonly described as using `{{variable}}` mustache-style syntax, but this was not confirmed here.

## 2. Using a text LLM to expand a short idea into a detailed image prompt

### Takeaway
"Prompt expansion" is a well-established pattern. Fooocus ships a tiny GPT-2 expander. Many ComfyUI custom nodes call Ollama (Llama, Qwen, Mistral-based prompt-tuned models) or cloud LLMs with a system prompt that turns a short idea into a structured image prompt. Key practical points: request structured JSON output, make it deterministic or seeded for reproducibility, and unload the LLM (Ollama `keep_alive: 0`) before running diffusion on the same GPU.

### Cited Findings
- Fooocus "V2 style" expansion is a small GPT-2 model. Its `expansion.py` biases generation towards words in a `positive.txt` list, blocks tokens already in the input, pads to multiples of 75 tokens (the CLIP chunk size), and seeds generation (seed mod 2^32) so the same seed gives the same expansion. The model is AGPL-3.0. — [Fooocus expansion.py (HF mirror)](https://huggingface.co/spaces/ashdeveloper/Fooocus/blob/main/extras/expansion.py); [fooocus_expansion model card](https://huggingface.co/aifeifei798/fooocus_expansion); [LykosAI v2 card](https://huggingface.co/LykosAI/GPT-Prompt-Expansion-Fooocus-v2)
- Trade-off reported by the community: each run paraphrases the prompt differently, which makes an exact look hard to reproduce. — [ComfyUI Fooocus Expansion node](https://comfy.icu/node/Fooocus-Expansion)
- ComfyUI-IF_AI_tools generates prompts with a local LLM via Ollama (or cloud LLMs). Its README suggests a prompt-tuned model such as `brxce/stable-diffusion-prompt-generator`. Sources disagree on that model's base (LLaMA-7B vs Mistral). Community users also suggest `qwen2.5:3b`. — [IF_AI_tools GitHub](https://github.com/if-ai/ComfyUI-IF_AI_tools); [Jarvislabs prompt-enhancing guide](https://jarvislabs.ai/blog/prompt-enhancing); [mybyways blog](https://mybyways.com/blog/llm-prompt-generation-with-ollama-in-comfyui)
- Other nodes follow the same pattern: MetaPrompt Ollama (rewrites the assembled prompt), Easy LLM Prompt (structured scene description → one optimised SDXL positive prompt), RandomPromptBuilder (local GGUF via llama-cpp-python), Eric's Local LLM Prompt Enhancer (LM Studio or Ollama, image and video expanders). — [MetaPrompt Ollama](https://comfy.icu/node/PyCodeMax_MetaPromptOllama); [EasyLLMPrompt](https://comfy.icu/extension/akumaburn__ComfyUI-EasyLLMPrompt); [RandomPromptBuilder](https://github.com/btitkin/ComfyUI-RandomPromptBuilder); [Eric's enhancers](https://comfy.icu/extension/EricRollei__Local_LLM_Prompt_Enhancer)
- VRAM caveat: an LLM node needs VRAM on top of SD or Flux. Ollama keeps a model loaded while its instance runs. — [IF_AI_tools (RunComfy page)](https://runcomfy.com/comfyui-nodes/ComfyUI-IF_AI_tools)
- Ollama structured outputs: pass a JSON schema in the `format` field. The docs also recommend putting the schema in the prompt. Ollama Cloud did not support structured outputs at the time of the docs. — [Ollama structured outputs docs](https://docs.ollama.com/capabilities/structured-outputs)
- Ollama `keep_alive`: `0` unloads right after the response, a negative value keeps the model loaded, and the default idle window is 5 minutes. A per-request value overrides the `OLLAMA_KEEP_ALIVE` environment variable. `ollama stop <model>` unloads immediately. — [Ollama OpenAPI](https://docs.ollama.com/openapi.yaml); [llmhardware keep_alive guide](https://llmhardware.io/guides/ollama-keep-alive)
- Pydantic plus Ollama structured output is a documented practitioner pattern for type-safe JSON from local LLMs. — [DEV: Ollama structured outputs with Pydantic](https://dev.to/jangwook_kim_e31e7291ad98/ollama-structured-outputs-in-practice-getting-type-safe-json-from-local-llms-with-pydantic-m38)

### Inferences
- Recommended expansion step:
  1. Render a versioned "expander" system prompt (style guide, allowed subjects, brand rules, output schema).
  2. Call the LLM through one interface (LiteLLM or a thin client), with `format=<pydantic JSON schema>` and fields such as `subject, composition, lighting, style, camera, negative_prompt, aspect_ratio`.
  3. Validate with Pydantic.
  4. Store the idea, the expander version, the LLM model and the expanded JSON in the run log.
  5. Assemble the final diffusion prompt with a template, so the LLM fills slots and does not write free-form text. This keeps outputs governable.
- Keep a "no-expansion" path (the user's prompt passes straight through) and an A/B switch. The Fooocus experience shows that expansion helps casual prompts but hurts carefully crafted ones.
- On a single local GPU, run the LLM with `keep_alive: 0`, or batch all expansions first and then unload, before diffusion. Alternatively run a small model (3–4B) on CPU.
- The expansion step is also a natural first governance hook: the LLM output can be checked against blocked terms before any image is made.

### Gaps
- No rigorous benchmark compared which local model (Llama vs Qwen vs Gemma) writes the best image prompts for Flux or SDXL. The evidence is anecdotal.
- Prompt style differs by image model (tag-style for SDXL vs natural sentences for Flux and similar models). No authoritative source was fetched on this, so check it per target model.

## 3. Orchestration frameworks: fit and overkill for a POC

### Takeaway
For a linear generator → governance → storage pipeline, plain Python wins for a POC: Protocol interfaces, a registry, Pydantic config, and maybe a simple job queue. LangGraph earns its weight only for durable human-in-the-loop pauses or complex agent routing. Haystack is a credible middle option if you want serializable YAML pipelines of typed components. Prefect, Dagster and Temporal are for later scheduling and durability needs. ComfyUI is best used as the image backend (via its HTTP/WebSocket API), not as the whole engine.

### Cited Findings
- Practitioner consensus (opinion pieces): deterministic workflows with a static structure fit plain Python. One 2026 post calls LangGraph overkill for runs under an hour with fewer than 10 parallel branches. LangGraph is justified for pausing for human input across restarts and for multi-agent routing. — [ActiveWizards: LangGraph vs direct API](https://activewizards.com/blog/langgraph-vs-direct-api-orchestration-when-the-framework-earns-its-weight/); [Tallyfy: when not to use an agent framework](https://tallyfy.com/when-not-to-use-an-agent-framework/); [DEV: Why I stopped using LangGraph](https://dev.to/deadlocker/why-i-stopped-using-langgraph-4jo2)
- One comparison cited LangChain at 2.7x the cost of a native implementation for a basic RAG pipeline. This is about LangChain, not LangGraph, and the source is secondary. — [DEV: LangChain vs native](https://dev.to/ingit_bhatnagar/orchestrating-ai-langchain-framework-abstraction-vs-pure-native-code-4iec)
- Haystack 2.x: custom components are classes with `@component` and a `run()` method decorated with `@component.output_types(...)`. Pipelines serialize to and from YAML (`dumps()` / `loads()`) by serializing each component plus its connections, and custom init types need `to_dict` / `from_dict`. — [Haystack custom components](https://docs.haystack.deepset.ai/docs/custom-components); [Haystack serialization](https://docs.haystack.deepset.ai/docs/serialization)
- ComfyUI as a backend: export the workflow in API format (Workflow → Export (API)), edit node inputs in Python (prompt, seed), POST `{"prompt": workflow}` to `/prompt` (local port 8188), follow progress on `/ws`, then fetch outputs from `/history`. The docs recommend WebSocket plus `/history` for most cases. — [ComfyUI server API examples](https://docs.comfy.org/development/comfyui-server/api-examples.md); [Comfy Cloud API reference](https://docs.comfy.org/development/cloud/api-reference.md)
- ComfyUI runs a node once per item when it receives a list, so a list of prompts gives one image per prompt (native batching). — [ComfyUI batch generation tutorial](https://docs.comfy.org/tutorials/basic/batch-generation)
- SaladTechnologies `comfyui-api` wraps ComfyUI as a stateless API server and can forward WebSocket progress to a webhook. — [comfyui-api GitHub](https://github.com/SaladTechnologies/comfyui-api)
- Job orchestrators (mostly vendor or blog comparisons):
  - Prefect is the lowest-ceremony, plain-Python choice for small teams.
  - Dagster is asset- and lineage-centric with a steeper learning curve.
  - Temporal is for durable long-running application workflows, not scheduled data jobs.
  - Prefect agreed to acquire Dagster Labs in July 2026; the sources said the deal had not closed yet.

  — [GMI Cloud comparison](https://www.gmicloud.ai/en/blog/temporal-vs-prefect-vs-dagster); [ZenML: Dagster vs Prefect after the acquisition](https://www.zenml.io/blog/dagster-vs-prefect); [Prefect vs Dagster (vendor)](https://www.prefect.io/compare/dagster)
- n8n plus ComfyUI is a documented low-code way to automate image generation. — [DEV: Automating image generation with n8n and ComfyUI](https://dev.to/worldlinetech/automating-image-generation-with-n8n-and-comfyui-521p)

### Inferences
- Overkill for the POC: LangChain/LangGraph (no agent loop or HITL persistence needed yet), LlamaIndex (retrieval-focused, little relevance to image generation), Temporal, Dagster, and full Prefect deployments.
- Reasonable for the POC: plain Python with a `Pipeline` that runs `Step` Protocol objects in order (expand → generate → govern → store), and FastAPI `BackgroundTasks` or a simple SQLite-backed queue for batches.
- Low-code (n8n, Flowise) is good for a demo but fights the "modular, swappable, testable code" goal. Flowise is LLM-chat oriented.
- ComfyUI as the whole engine would put governance and storage inside custom nodes, which are hard to test and version. Better to call ComfyUI as one `ImageGenerator` provider.
- Graduate when:
  - Prefect: scheduled or recurring batches, retries and a UI for runs are needed.
  - LangGraph: multi-step agentic review loops with human approval that must survive restarts.
  - Temporal: guaranteed long-running workflows at production scale.
  - Haystack: if the team wants YAML-defined pipelines editable without code. Its component contract (typed inputs and outputs, `to_dict` / `from_dict`) is worth copying even without the dependency.

### Gaps
- LlamaIndex Workflows and Flowise were not researched in depth. They were deprioritized as off-target for image generation.
- No first-hand benchmarks of orchestration overhead for image pipelines. The overkill guidance is practitioner opinion.

## 4. Plugin and provider-swapping patterns

### Takeaway
The standard pattern is Strategy (one Protocol per module role) plus a registry or factory keyed by a string id, with the choice made in config (YAML plus pydantic-settings). LiteLLM (`provider/model`) and the Vercel AI SDK (`providerId:modelId` registry) are good examples to copy. Python entry points are the upgrade path when third-party packages should add providers without code changes.

### Cited Findings
- LiteLLM addresses models as `provider/model-name` (e.g. `anthropic/...`, `ollama/llama3.1`, `ollama_chat/...` for the chat endpoint, with `api_base` such as `http://localhost:11434`), and the same call works in the SDK and the proxy. Proxy config maps a friendly `model_name` to `litellm_params`. — [LiteLLM providers](https://docs.litellm.ai/docs/providers); [LiteLLM Ollama](https://docs.litellm.ai/docs/providers/ollama)
- Vercel AI SDK `createProviderRegistry` registers several providers so a model is reached by a string id `providerId:modelId`. The separator can be changed, and an unknown provider throws `NoSuchProviderError`. The guide still labels the feature experimental, although newer versions export it as stable `createProviderRegistry`. — [AI SDK provider registry reference](https://sdk.vercel.ai/docs/reference/ai-sdk-core/provider-registry); [AI SDK provider management](https://ai-sdk.dev/v5/docs/ai-sdk-core/provider-management)
- Python entry points: a plugin package declares an entry point under a named group in `pyproject.toml`. The host discovers it with `importlib.metadata.entry_points(group=...)`. The PyPA spec describes entry points as the way an installed distribution advertises components, and `pkg_resources` is superseded. — [PyPA: creating and discovering plugins](https://packaging.python.org/guides/creating-and-discovering-plugins/); [Entry points spec](https://packaging.python.org/specifications/entry-points/); [setuptools entry points](https://setuptools.pypa.io/en/latest/userguide/entry_point.html)
- Stevedore (OpenStack) is a mature library built on entry points for loading drivers and plugins. — [stevedore tutorial](https://docs.openstack.org/stevedore/latest/user/tutorial/creating_plugins.html)
- Haystack components are a concrete "component contract" example: a decorated class, typed outputs, and serializable init params. — [Haystack custom components](https://docs.haystack.deepset.ai/docs/custom-components)

### Inferences
- POC sketch:
  - `class ImageGenerator(Protocol): def generate(self, req: GenRequest) -> list[Asset]`
  - The same shape for `PromptExpander`, `GovernanceCheck` and `StorageBackend`.
  - `REGISTRY: dict[str, type]` filled by a `@register("comfyui")` decorator.
  - A YAML file such as `generator: {provider: comfyui, workflow: flux_dev.json}`, validated by pydantic-settings, chooses the implementations.
  - For text LLMs, use LiteLLM rather than writing a provider layer, so `ollama_chat/qwen2.5` vs `anthropic/...` is just a config string.
- Dependency injection frameworks (e.g. `dependency-injector`) are unnecessary at POC size. Constructor injection from a factory is enough. Move to entry points only when providers live in separate packages.

### Gaps
- LiteLLM's custom-provider registration steps were not confirmed (the page was not fetched).
- No source was fetched on pydantic-settings specifics. It is used here as a well-known pattern, not as a cited fact.

## 5. API layer, UI, observability and existing "content factory" projects

### Takeaway
FastAPI as the service plus Gradio for the operator UI is the common, low-effort POC pairing. Gradio sits on FastAPI and handles queuing. Streamlit fits better if the tool grows into a multi-page internal app with SSO. For tracking, a SQLite run-log table (prompt version, params, seed, model, output paths, governance verdicts) is enough at first. Langfuse (MIT, self-hostable) or MLflow are the graduation targets. A few open-source projects (illumination_pipeline, SceneQueue) already combine LLM prompt writing with batch ComfyUI generation and are worth studying.

### Cited Findings
- Gradio is the standard tool for ML model demos. Its `gr.Server` is a FastAPI server with Gradio's queuing, streaming and concurrency engine, and it can sit behind a custom frontend. This source is written by a Gradio team member, so it may be biased. — [DEV: Best AI app frameworks 2026](https://dev.to/luffy-elbaph/best-ai-app-frameworks-in-2026-5166)
- Streamlit is favoured for multi-page internal tools and offers OIDC/SSO. Gradio's basic auth is aimed at public demos, and teams outgrow Gradio when they need full dashboards. — [modern-datatools comparison](https://www.modern-datatools.com/compare/gradio-vs-streamlit); [Streamlit vs Gradio 2026](https://ai-tools-compared.pages.dev/streamlit-vs-gradio-ai-data-apps)
- Langfuse is MIT-licensed core with self-hosting and runs on ClickHouse. — [ClickHouse blog](https://clickhouse.com/blog/clickhouse-acquires-langfuse-open-source-llm-observability)
- MLflow ties prompt versions (registry and aliases) to its tracking and GenAI tooling. — [MLflow aliases docs](https://mlflow.org/docs/latest/genai/prompt-registry/manage-prompt-lifecycles-with-aliases/)
- illumination_pipeline: turns e-books into illustrated scenes. A local LLM writes the visual prompts, ComfyUI or SD Forge renders them in batches, a separate batch upscaling step follows, and runs resume by skipping existing images. — [illumination_pipeline (ecosyste.ms)](https://awesome.ecosyste.ms/projects/github.com%2Fneshani%2Fillumination_pipeline)
- SceneQueue (MIT): turns ComfyUI prompt batches into editable visual storyboards. — [Civitai article](https://civitai.com/articles/32665/scenequeue-turn-comfyui-prompt-batches-into-editable-visual-storyboards)
- ComfyUI-Agent-Toolkit (MIT) includes LLM-driven prompt enhancement and automation. — [README](https://raw.githubusercontent.com/Zambav/ComfyUI-Agent-Toolkit/main/README.md)
- Research directions: ComfyGen (prompt-adaptive workflow selection) and ComfyGPT (multi-agent workflow generation) show LLMs choosing or building ComfyUI workflows per prompt. — [ComfyGen arXiv](https://arxiv.org/html/2410.01731v1); [ComfyGPT arXiv](https://arxiv.org/html/2503.17671v2)
- A practitioner pattern for running ComfyUI workflows as batch jobs on Amazon SageMaker processing jobs exists for scale-out. — [HKU SPACE AI hub post](https://aihub.hkuspace.hku.hk/?p=6947)

### Inferences
- Recommended POC stack (synthesis):
  - Python 3.11+, FastAPI (`/generate`, `/runs/{id}`, `/assets/{id}`), Pydantic models for every contract.
  - Prompting: Jinja2 templates in git plus a `PromptRegistry` interface. Expansion through LiteLLM → Ollama (Qwen, Llama or Gemma, 3–8B) with a Claude/GPT option by config, using JSON-schema output.
  - Generator: ComfyUI via `/prompt` + `/ws` + `/history`, with API-format workflow JSON files versioned in git and parameters injected.
  - Governance: a list of `GovernanceCheck` steps (prompt blocklist, then image checks), each returning a verdict.
  - Storage: local filesystem plus SQLite (runs, assets, verdicts, prompt versions, seeds), behind a `StorageBackend` Protocol so S3 or MinIO can be swapped in.
  - UI: Gradio, mounted on the same FastAPI app or calling it.
  - Evaluation: Promptfoo or a small pytest-based golden set for the expander.
- Phased POC plan:
  - Phase 0: interfaces, config and SQLite run log. One provider each, with a fake generator for tests.
  - Phase 1: ComfyUI generator plus Jinja templates, through the CLI and FastAPI.
  - Phase 2: LLM expansion (Ollama) with structured output, A/B against no expansion.
  - Phase 3: governance checks plus Gradio review UI (approve/reject written to the run log).
  - Phase 4: batch jobs (CSV or idea list → queue) and a second provider (e.g. a cloud image API) to prove swapping works.
  - Phase 5 (graduate): Langfuse for traces and prompt labels, Prefect for scheduled batches, object storage.

### Gaps
- No primary-repo reading of illumination_pipeline or SceneQueue (snippets via aggregators only). Their code quality and maintenance status are unverified.
- No authoritative 2026 comparison specific to image-generation UIs (Gradio vs Streamlit sources are opinion blogs).
- Image-level governance tools (NSFW classifiers, watermark/C2PA) were out of scope for this note. Presumably another researcher covers them.
