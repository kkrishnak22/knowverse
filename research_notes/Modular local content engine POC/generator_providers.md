# Image-generation providers and runtimes for a swappable "Generator" module (as of 10 Dec 2026)

Scope: open-weight image models for local use, local runtimes with a programmable API, hosted image APIs, whether Claude makes images, existing multi-provider abstraction layers, and hardware assumptions for a Windows dev machine. Research done 10 Dec 2026 with ~15 tool calls; where only third-party sources were found, that is flagged.

## Which open-weight image models are the best local choices (licence, VRAM, quality, speed)?

### Takeaway
For a commercial-safe local POC on a consumer GPU, the current front-runners are FLUX.2 [klein] 4B (Apache 2.0, ~13 GB VRAM, 4 steps, sub-second on high-end GPUs) and Z-Image Turbo (6B, Apache 2.0, under ~16 GB). FLUX.2 [dev] (32B) is the quality leader but needs a separate commercial licence and 18–24 GB+ even quantised. Qwen-Image (Apache 2.0) leads on text inside images but is heavy at full precision. HiDream (MIT) has the cleanest licence. SDXL is the low-VRAM fallback (6–8 GB). Licences attach to individual checkpoints, not families: FLUX.2 klein 4B is Apache, but klein 9B is non-commercial.

### Cited Findings
- FLUX.2 [klein] 4B: Apache 2.0, "open weights available for commercial use"; 4B-parameter rectified-flow transformer; fits in ~13 GB VRAM (RTX 3090/4070 and up); example uses 4 steps, guidance 1.0, 1024×1024; described as BFL's fastest distilled model with inference "under a second"; runs in diffusers (`Flux2KleinPipeline`, needs diffusers from GitHub), ComfyUI, the BFL API and fal — [HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- FLUX.2 [klein] 9B is under the FLUX Non-Commercial License — [HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B); [Ollama blog](https://ollama.com/blog/image-generation)
- FLUX.2 [dev] is a 32B open-weight model that requires a commercial licence for commercial use — [andrew.ooo ranking](https://andrew.ooo/answers/best-open-weight-image-generation-models-2026-ranked/); [VentureBeat on FLUX.2 launch](https://venturebeat.com/ai/black-forest-labs-launches-flux-2-ai-image-models-to-challenge-nano-banana)
- FLUX.2 [dev] VRAM: ~64 GB at FP16 and ~18–20 GB at 4-bit per one guide; another says 24 GB+ even quantised (sources disagree) — [dev.to self-host roundup](https://dev.to/moksh/best-open-source-ai-image-generators-to-self-host-in-2026-36i4); [thundercompute](https://thundercompute.com/blog/best-open-source-image-generation-models)
- Z-Image Turbo: 6B text-to-image from Alibaba Tongyi Lab, photorealistic, renders English and Chinese text, Apache 2.0 — [Ollama blog](https://ollama.com/blog/image-generation); listed as running in under 16 GB — [local-ai-zone ranking](https://local-ai-zone.github.io/blog/local-image-generation-2026.html)
- Qwen-Image: best at readable in-image text, Apache 2.0; VRAM ~48 GB+ at full quality per one review vs 12–13 GB in another chart (depends on quantisation) — [ucstrategies Qwen-Image-2512 review](https://ucstrategies.com/news/qwen-image-2512-i-tested-it-for-3-weeks-it-nails-text-rendering-but-needs-48gb-vram/); [labellerr comparison](https://www.labellerr.com/blog/best-open-source-model-comparison-requirements-2/amp/)
- The 2026 Qwen-Image 2.0 / 2.0 Pro generation is reported as API-only — [invideo licence matrix, Aug 2026](https://invideo.io/blog/open-source-image-models-licenses/); but stable-diffusion.cpp claims Day-0 support for "Qwen-Image-2.1" (2026-09-20), implying a later open-weight release — [stable-diffusion.cpp README](https://github.com/leejet/stable-diffusion.cpp/blob/master/README.md). Conflict unresolved.
- HiDream-I1: MIT licence, 16–24 GB minimum VRAM; HiDream-O1-Image listed with open weights from May 2026 — [dev.to self-host roundup](https://dev.to/moksh/best-open-source-ai-image-generators-to-self-host-in-2026-36i4); [Artificial Analysis open-weights leaderboard](https://artificialanalysis.ai/image/leaderboard/text-to-image/open-weights)
- SDXL 1.0 runs in 6–8 GB VRAM — [local-ai-zone ranking](https://local-ai-zone.github.io/blog/local-image-generation-2026.html)
- Licence advice: check each checkpoint's own licence before commercial use — [invideo licence matrix](https://invideo.io/blog/open-source-image-models-licenses/)

### Inferences
- A sensible default ladder for the POC: FLUX.2 klein 4B or Z-Image Turbo on 12–16 GB GPUs; SDXL (or quantised klein) on 8 GB; FLUX.2 dev / Qwen-Image / HiDream only on 24 GB+ or through a hosted endpoint.
- Because the owner's content needs readable labels (diagrams, UI text), Qwen-Image and Z-Image/klein (all noted for text rendering) matter more than raw aesthetic leaderboards.

### Gaps
- SD 3.5 licence terms (Stability Community License revenue threshold) and its VRAM were not verified this session; prior knowledge (2024) is a free licence under ~$1M annual revenue — verify on stability.ai.
- No benchmark numbers (seconds per image on a specific consumer GPU) from a primary source.
- Leaderboard rankings (Artificial Analysis) were not opened in full; quality order above is from secondary roundups.

## Which local runtimes expose a programmable API, and how good are they for scripting a pipeline?

### Takeaway
ComfyUI is the most capable scriptable runtime: export a workflow in "API format", edit node inputs (prompt, seed) in JSON, POST to `/prompt`, follow progress over a WebSocket and fetch results from `/history`. stable-diffusion.cpp (and LocalAI built on it) offers an OpenAI-compatible `/v1/images/generations` server, which is the easiest to put behind a common interface. diffusers is the best choice if the engine is Python. Ollama added image generation in Jan 2026 but it is experimental and was macOS-only at launch; Windows support is not confirmed.

### Cited Findings
- ComfyUI: needs the API-format workflow (exported with Dev Mode, "Save (API Format)" / "Export (API)"), stripped to inputs and connections; POST `/prompt` (also `/api/prompt`) returns a `prompt_id`; WebSocket at `ws://127.0.0.1:8188/ws?clientId=…` streams status and previews; poll `/history/{prompt_id}` to fetch results; check the response `error` field — [ComfyUI workflow API format docs](https://docs.comfy.org/ru/development/api-development/workflow-api-format.md); [ComfyUI API examples](https://docs.comfy.org/development/comfyui-server/api-examples.md)
- Comfy Cloud exposes the same pattern (JSON body with a `prompt` key, API-key header) — [Comfy Cloud API reference](https://docs.comfy.org/development/cloud/api-reference)
- Third-party wrappers turn ComfyUI into a stateless REST service (e.g. SaladTechnologies comfyui-api) — [GitHub](https://github.com/SaladTechnologies/comfyui-api)
- stable-diffusion.cpp: pure C/C++ inference; README lists FLUX.2-dev / FLUX.2-klein and Qwen-Image 2.1 among supported models; `sd-server` offers a native async API (`POST /sdcpp/v1/img_gen`) and an OpenAI-compatible layer (`POST /v1/images/generations`, `/v1/images/edits`, `GET /v1/models`) per a third-party summary; README warns the API and CLI options change frequently — [README](https://github.com/leejet/stable-diffusion.cpp/blob/master/README.md); [DeepWiki server API](https://deepwiki.com/leejet/stable-diffusion.cpp/5.2-server-api)
- LocalAI: image backend is based on stable-diffusion.cpp; offers OpenAI-style image endpoints — [LocalAI image generation docs](https://localai.io/docs/features/image-generation/)
- Ollama: experimental image generation announced 20 Jan 2026, macOS only at launch, Windows and Linux "coming"; models `x/z-image-turbo` and `x/flux2-klein` (4B Apache, 9B non-commercial); CLI `ollama run x/z-image-turbo "prompt"` saves files to the current directory; `/set width`, `/set height`, steps, seed, negative prompt; roadmap: Windows/Linux, more models, image editing — [Ollama blog](https://ollama.com/blog/image-generation)
- LangChain4j's Ollama image integration uses the standard `/api/generate` endpoint, is labelled experimental, and does not support editing or multiple images per prompt — [LangChain4j docs](https://docs.langchain4j.dev/integrations/image-models/ollama)
- No official source found confirming Ollama image generation on Windows/CUDA as of Dec 2026 — [Ollama Windows docs](https://docs.ollama.com/windows) cover text models only
- diffusers supports the newest models (e.g. `Flux2KleinPipeline`) — [HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)

### Inferences
- For a Windows POC, the lowest-friction local path is ComfyUI (Windows portable build, wide model coverage, day-0 support for new models) driven by a thin adapter that loads an API-format workflow template and swaps the prompt/seed/size nodes. Second choice: sd-server / LocalAI, because its OpenAI-compatible endpoint means the same adapter as the hosted OpenAI path.
- Ollama should be treated as "watch, don't depend on" for images on Windows.

### Gaps
- Automatic1111 / Forge, InvokeAI and LM Studio were not researched this session. Prior knowledge (2024–2025, unverified now): A1111 has `/sdapi/v1/txt2img` with `--api` but slowed in maintenance; Forge keeps the same API; InvokeAI has a REST API and node workflows; LM Studio did not do image generation. Verify before relying on these.
- Exact ComfyUI node IDs and FLUX.2 template workflows were not inspected.

## Hosted image APIs: models, API shape and price per image

### Takeaway
All major hosted APIs are simple prompt-in, image-out (base64 or URL) calls, so they fit one interface easily. Rough per-image costs at ~1 MP: Google Nano Banana 2.1 / 3 / 2-Lite $0.034 (half in batch); Stability Core $0.03, Ultra $0.08; fal FLUX.2 $0.012/MP, FLUX.2 Flash and Z-Image Turbo $0.005/MP, FLUX.1 schnell $0.003/MP. OpenAI meters GPT Image by tokens ($30 per 1M image-output tokens for gpt-image-2 and the 2.5/2.6 variants), so the per-image price depends on quality and size. Imagen 4 is shut down on the Gemini API.

### Cited Findings
- OpenAI (official pricing page): image models `gpt-image-2`, `gpt-image-2.5-sunburst`, `gpt-image-2.5-flare`, `gpt-image-2.6-sunburst`, `gpt-image-2.6-flare`, all at $5 text input, $8 image input, $30 image output per 1M tokens (cached $1.25 / $2.00); Batch: $2.50 / $4.00 / $15.00; no per-image table (points to a calculator); no DALL-E listed; regional endpoints +10% for models released on/after 5 Mar 2026 — [OpenAI pricing](https://developers.openai.com/api/docs/pricing)
- Third-party per-image estimates: gpt-image-2 medium 1024×1024 ≈ $0.053; older gpt-image-1.5 ≈ $0.009 / $0.034 / $0.133 (low/medium/high); gpt-image-1-mini from ~$0.005 — [pricepertoken](https://pricepertoken.com/gpt-image-pricing); [imagine.art](https://www.imagine.art/blogs/gpt-image-2-pricing). One aggregator says gpt-image-1 retired 2026-10-23 and gpt-image-1.5 / 1-mini 2026-12-01 (not verified on OpenAI's deprecations page) — [developersdigest](https://www.developersdigest.tech/models/image-generation/openai)
- Google Gemini API (official pricing page) per image, standard / batch: `gemini-nano-banana-3` 1K $0.0336/$0.0168, 2K $0.0504/$0.0252, 4K $0.113/$0.0567, 8K $0.3402/$0.1701; `gemini-nano-banana-2.1` same as 3 up to 4K; `gemini-3.1-flash-image` (Nano Banana 2) 0.5K $0.045, 1K $0.067, 2K $0.101, 4K $0.151; `gemini-3.1-flash-lite-image` 1K $0.0336/$0.0168; `gemini-3-pro-image` (Nano Banana Pro) 1K/2K $0.134, 4K $0.24; `gemini-2.5-flash-image` $0.039/$0.0195, deprecated, shut down 15 Mar 2027 — [Google AI Studio pricing](https://aistudio.google.com/docs/pricing)
- Imagen 4 launched at $0.04 (Ultra $0.06); Imagen 4 model IDs were shut down on the Gemini API on 17 Aug 2026 with Nano Banana 2.1 as replacement — [Google Developers Blog](https://developers.googleblog.com/imagen-4-now-available-in-the-gemini-api-and-google-ai-studio/); [invideo pricing, Aug 2026](https://invideo.io/blog/ai-image-model-pricing/) (shutdown claim is secondary)
- Stability API (third-party aggregators; 1 credit = $0.01): Stable Image Core 3 credits ($0.03), Ultra 8 ($0.08), SD 3.5 Large 6.5 ($0.065), Large Turbo $0.04, Medium $0.035, Flash $0.025; fixed per generation regardless of steps — [puter Stability pricing](https://developer.puter.com/tutorials/stability-ai-api-pricing/); [activepieces](https://www.activepieces.com/blog/stability-ai-api-pricing-in-2026-and-cost-per-image); Stability's own update page: [stability.ai/api-pricing-update-25](https://stability.ai/api-pricing-update-25)
- fal.ai (official pricing page): FLUX 2 $0.012/MP; FLUX 2 Flash $0.005/MP; FLUX.1 schnell $0.003/MP; FLUX.1 dev $0.025/MP; FLUX dev + LoRA $0.035/MP; Z-Image Turbo $0.005/MP; Nano Banana $0.0398/image; Nano Banana Pro $0.15/image; serverless GPUs e.g. H100 $4.50/h list — [fal pricing](https://fal.ai/pricing)
- Vercel AI SDK lists image providers including OpenAI, Google/Vertex, xAI (`grok-imagine-image`), Amazon Bedrock (`amazon.nova-canvas-v1:0`), Black Forest Labs (FLUX.2, Kontext/Pro), fal, DeepInfra, Replicate, Fireworks, Luma, Together.ai — [AI SDK image generation](https://ai-sdk.dev/docs/ai-sdk-core/image-generation)

### Inferences
- For a cheap hosted fallback that matches the local model, fal's FLUX.2 Flash / Z-Image Turbo (~$0.005 per 1 MP image) keeps the same model family local and hosted, so output style changes least when switching.
- Google batch mode halves cost and suits offline content generation where latency does not matter.

### Gaps
- Replicate and BFL's own API prices were not fetched.
- OpenAI's token count per image (by quality/size) for gpt-image-2.x was not found on a primary page, so a firm per-image dollar figure is missing.
- Stability prices are from aggregators, not Stability's live pricing page.

## Does Anthropic Claude generate images?

### Takeaway
No. Anthropic's current docs state that all current Claude models (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5) take text and image input and produce text output. "Switching the Generator to Claude" can therefore only mean Claude writing prompts, reviewing/critiquing generated images (vision input), orchestrating the pipeline, or producing images as code (SVG, HTML/CSS, canvas or chart code) that is then rendered.

### Cited Findings
- "All current models support text and image input, text output, multilingual capabilities, vision, and tool use." Current IDs: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`; prices $8/$40, $4/$20, $2/$10, from $0.10/$0.50 per MTok in/out; 1M context, 128K max output — [Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview)

### Inferences
- In the Generator interface, a "claude-svg" provider is plausible: it returns SVG text, which the engine saves as `.svg` or rasterises (e.g. with a headless browser). This suits diagrams, icons and labelled figures (where diffusion models struggle with exact text) and fits the project's existing 2D motion-graphics style.
- Claude fits better as a separate "Reviewer" or "Prompt writer" role than as an image Generator.

### Gaps
- None for the core question.

## Existing abstraction layers for multiple image providers

### Takeaway
Two mature options exist: LiteLLM (Python SDK `image_generation()` plus a proxy exposing OpenAI-compatible `POST /v1/images/generations`) and the Vercel AI SDK (`generateImage()` in TypeScript, with the widest provider list including fal, Replicate, BFL, Google, OpenAI). Neither covers local ComfyUI directly, but anything with an OpenAI-compatible images endpoint (sd-server, LocalAI) can be plugged in as a custom base URL.

### Cited Findings
- LiteLLM `image_generation(prompt, model, n, quality, response_format, size, style, user, timeout=600, api_key, api_base, api_version, …)`; only `prompt` required; extra params pass through to the provider; providers listed: OpenAI, Azure OpenAI, Google AI Studio, Vertex AI, AWS Bedrock (e.g. `bedrock/stability.stable-diffusion-xl-v0`), Recraft, OpenRouter, Xinference, Nscale (fal/Replicate not listed on that page); response `{created, data:[{url|b64_json, revised_prompt}], usage}`; proxy `POST /v1/images/generations`, routes by `model_name` in `config.yaml` — [LiteLLM image generation docs](https://docs.litellm.ai/docs/image_generation)
- Vercel AI SDK `generateImage({ model, prompt, n, size | aspectRatio, seed, providerOptions, abortSignal, headers, maxImagesPerCall })`; model can be a string like `"openai/gpt-image-2.5-sunburst"` or a provider instance; returns `image` / `images` (base64 and Uint8Array), `warnings`, `calls`, `usage`; throws `NoImageGeneratedError`; middleware via `wrapImageModel`; not marked experimental — [AI SDK docs](https://ai-sdk.dev/docs/ai-sdk-core/image-generation)

### Inferences
- Recommended shape for the POC's own interface (mirrors the AI SDK and LiteLLM so adapters stay thin):
  - `generate({ prompt, negativePrompt?, width, height | aspectRatio, seed?, count?, steps?, providerOptions? }) → { images: [{ bytes, mimeType, seed?, width, height }], provider, model, costEstimate?, warnings[] }`
  - Adapters: `comfyui` (workflow template + node-ID map in config), `openai-compatible` (covers OpenAI, sd-server, LocalAI, LiteLLM proxy by `baseUrl`), `google-gemini`, `fal`, `claude-svg` (text-to-SVG), `mock` (placeholder image for tests).
  - Config: `{ generator: { provider: "comfyui", model: "flux2-klein-4b", baseUrl, workflow, fallback: "fal" } }` so switching is a config change; record provider, model, seed and prompt alongside every output for reproducibility.
- If the engine is JavaScript (as the Knowverse repo is), the Vercel AI SDK is the closest off-the-shelf layer; if Python, LiteLLM. Pointing either at a LiteLLM proxy or sd-server gives one OpenAI-shaped call for most providers.

### Gaps
- LangChain and aisuite image support were not checked this session.
- Whether LiteLLM now supports fal/Replicate image models on other pages of its docs was not checked.

## Typical hardware assumptions for a Windows dev-machine POC

### Takeaway
Plan for three tiers: 8 GB GPU (SDXL, heavily quantised small models), 12–16 GB (FLUX.2 klein 4B at ~13 GB, Z-Image Turbo, quantised Qwen-Image), 24 GB+ (FLUX.2 dev quantised, HiDream, fuller Qwen-Image). No GPU, or AMD/Intel without a supported stack, should fall back to a hosted API through the same interface.

### Cited Findings
- FLUX.2 klein 4B needs ~13 GB (RTX 3090/4070 and up) — [HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- SDXL 6–8 GB; Z-Image Turbo under 16 GB — [local-ai-zone](https://local-ai-zone.github.io/blog/local-image-generation-2026.html)
- HiDream-I1 16–24 GB minimum; FLUX.2 dev ~18–20 GB at 4-bit — [dev.to roundup](https://dev.to/moksh/best-open-source-ai-image-generators-to-self-host-in-2026-36i4)
- Ollama runs natively on Windows with NVIDIA and AMD Radeon GPUs (text models; image generation not confirmed on Windows) — [Ollama Windows docs](https://docs.ollama.com/windows); [Ollama blog](https://ollama.com/blog/image-generation)
- Smaller images generate faster and use less memory — [Ollama blog](https://ollama.com/blog/image-generation)

### Inferences
- The POC should detect available VRAM at start-up (or read it from config) and pick the local model or the hosted fallback automatically; a `mock` provider lets the rest of the pipeline run on any machine.

### Gaps
- No primary-source speed benchmarks on common consumer cards (e.g. RTX 4060 8 GB, 4070 12 GB, 4090 24 GB) were found.
- AMD/Intel GPU support on Windows for ComfyUI and diffusers was not researched.
