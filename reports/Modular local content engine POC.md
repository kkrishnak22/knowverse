# Build four small plugs before anything else

Start by writing four small interfaces (Generator, Storage, Prompting, Governance) and one config file that picks which version of each to use. Then plug in the simplest real pieces behind them: **ComfyUI running FLUX.2 [klein] 4B** as the local generator, **a local folder plus one SQLite file** as storage, **prompt templates kept as files in git** as the prompting module, and **a fingerprint check plus image hashes** as governance. Write it in Python, because the image runtimes, the hashing tools and the vector search you need all live there. This matters because the swapping you want later (GPT today, a cloud bucket tomorrow, Claude for prompts) only stays cheap if no part of the engine knows which provider sits behind a plug. One fact changes the plan: **Claude does not make images**. Every current Claude model takes text and images in and gives only text back, so Claude belongs in the prompt-writing, reviewing and diagram-as-code roles, not in the Generator slot for pictures ([Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview)). Your first week should end with a working loop on a fake generator: config in, prompt rendered, "image" made, duplicate caught, file and record saved. Swap in the real GPU model only after that loop works.

## Four plugs and one config file make every part swappable

The pattern that fits is called "ports and adapters": the core of the program talks only to small, fixed interfaces (ports), and each real provider is an adapter that fits one of them ([Wikipedia: Hexagonal architecture](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software))). A big benefit is testing: you can test the whole pipeline with fast in-memory adapters, with no GPU and no cloud account ([GHGA hexkit](https://ghga-de.github.io/hexkit/arch_concepts/hexagonal_arch)). Choosing an adapter should be a plain lookup: a dictionary from a name such as `"comfyui"` to the class that implements it, filled by a small `@register("comfyui")` decorator, with the name read from a YAML file. Python "entry points" let separately installed packages add adapters later without touching your code, but you only need them once cloud adapters carry heavy libraries of their own ([PyPA: creating and discovering plugins](https://packaging.python.org/guides/creating-and-discovering-plugins/)). LiteLLM (`provider/model`) and the Vercel AI SDK (`providerId:modelId`) already use this "string picks the provider" idea and are good models to copy ([LiteLLM providers](https://docs.litellm.ai/docs/providers); [AI SDK provider registry](https://sdk.vercel.ai/docs/reference/ai-sdk-core/provider-registry)).

Keep each interface small. The Generator shape below mirrors what the AI SDK's `generateImage()` and LiteLLM's `image_generation()` already accept and return, so adapters stay thin ([AI SDK image generation](https://ai-sdk.dev/docs/ai-sdk-core/image-generation); [LiteLLM image generation](https://docs.litellm.ai/docs/image_generation)).

```python
class Generator(Protocol):
    def generate(self, request: GenerationRequest) -> GenerationResult: ...
    # request: prompt, negative_prompt, width, height, seed, steps, count, provider_options
    # result:  images [{bytes, mime_type, seed, width, height}], provider, model, cost_estimate, warnings

class PromptSource(Protocol):
    def get(self, name: str, label: str = "production") -> PromptTemplate: ...
    def render(self, template: PromptTemplate, variables: dict) -> RenderedPrompt: ...

class GovernanceCheck(Protocol):
    def check_input(self, request: GenerationRequest) -> Verdict: ...   # before generating
    def check_output(self, image: GeneratedImage) -> Verdict: ...       # after generating
    # Verdict: decision (allow / reuse / flag / block), reason, nearest matches, scores

class FileStore(Protocol):
    def save(self, data: bytes, *, key: str, content_type: str, metadata: dict) -> StoredFile: ...
    def exists(self, key: str) -> bool: ...
    def open(self, key: str) -> BinaryIO: ...
    def get_url(self, key: str) -> str: ...

class RecordStore(Protocol):
    def record(self, asset: AssetRecord) -> None: ...
    def query(self, **filters) -> list[AssetRecord]: ...
```

Storage is deliberately two plugs, not one. Files (the image bytes) go to a file store, and searchable facts about them (prompt, model, seed, hashes, verdicts, the file's address) go to a record store. You need this split because **Firestore caps a whole document at 1 MiB**, so generated images often cannot fit, while Firebase Storage is just a Google Cloud Storage bucket that holds files of any size ([Firestore quotas](https://docs.cloud.google.com/firestore/quotas); [Cloud Storage for Firebase](https://firebase.google.com/docs/storage)). Splitting also lets you mix later, for example cloud bucket plus Postgres, or local folder plus Firestore. Name each file by the SHA-256 of its bytes in a git-style folder fan-out (`ab/cd/abcd…ef.png`), the way git names its own objects ([Pro Git: Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)). The same name then works as a key in S3, Google Cloud Storage or Azure, so moving storage never renames anything, and checking `exists(key)` before writing makes every save safe to retry.

The config file is the whole "switch":

```yaml
prompting:  { source: git-files, folder: ./prompts, expander: none }
generator:  { provider: comfyui, model: flux2-klein-4b, workflow: workflows/flux2_klein.json, fallback: mock }
governance: { checks: [fingerprint, pixel-hash, perceptual-hash], policy_version: 1 }
storage:    { files: local, root: ./store, records: sqlite, database: ./store/index.sqlite }
```

The pipeline runs in a fixed order, inside one process, with no queue yet: render the prompt, check the input fingerprint, generate, hash the image, check the output, save the file, save the record. A task queue (RQ, Huey, Celery) or a workflow engine (Temporal) only earns its cost once remote uploads must run in the background with retries, or jobs grow into long multi-step flows with human approval ([Judoscale: choosing a Python task queue](https://judoscale.com/blog/choose-python-task-queue); [Encore: Celery alternatives](https://encore.dev/articles/celery-alternatives)). When uploads to Drive or a cloud bucket start slowing generation, add an "outbox" table in SQLite (rows marked `pending_upload`) that a small worker empties. That needs no Redis and survives restarts.

## Python, ComfyUI and FLUX.2 klein make the first stack

| Part | POC choice | Why this one |
|---|---|---|
| Language | Python 3.11+ | Image runtimes, imagehash, sqlite-vec and Pillow are all Python |
| Contracts and config | Pydantic models, one YAML file | Every interface checks its own inputs |
| Local generator | ComfyUI, driven through its HTTP API | Widest model support; scriptable |
| Second generator | Any OpenAI-compatible endpoint (OpenAI, sd-server, LocalAI) | One adapter covers several providers by changing `base_url` |
| Test generator | `mock` (makes a plain placeholder image) | Pipeline runs on any machine, no GPU |
| Prompting | Jinja2 templates in `prompts/<name>/`, versioned by git | Free history and review |
| Prompt expansion (later) | LiteLLM calling Ollama (a 3 to 8B model), or GPT or Claude by config | Text-model swapping is one string |
| Storage | Local folder (hash-named files) plus SQLite | No server; easy to move |
| Governance | SHA-256, imagehash (pHash), later sqlite-vec for embeddings | All local, all in one database file |
| Service and UI | FastAPI, plus Gradio for an operator review screen | Low-effort pairing; Gradio sits on FastAPI |

ComfyUI is the runtime to start with. You build or download a workflow once, export it in "API format", then your adapter edits the prompt, seed and size fields in that JSON, POSTs it to `/prompt`, follows progress over a WebSocket and fetches the finished files from `/history` ([ComfyUI API examples](https://docs.comfy.org/development/comfyui-server/api-examples.md); [ComfyUI workflow API format](https://docs.comfy.org/ru/development/api-development/workflow-api-format.md)). Use ComfyUI only as the picture-maker behind the Generator plug. Putting governance and storage inside ComfyUI custom nodes would make them hard to test and version. stable-diffusion.cpp's `sd-server` (and LocalAI, built on it) offers an OpenAI-style `/v1/images/generations` endpoint, which means the same adapter serves both local and hosted OpenAI; its README warns that its options change often ([stable-diffusion.cpp README](https://github.com/leejet/stable-diffusion.cpp/blob/master/README.md); [LocalAI image docs](https://localai.io/docs/features/image-generation/)). Ollama added image generation in January 2026, but it launched **macOS-only**, and no official source confirms Windows support as of December 2026, so on your Windows machine treat it as "watch, don't depend on" ([Ollama blog](https://ollama.com/blog/image-generation); [Ollama Windows docs](https://docs.ollama.com/windows)).

### Pick the local model by how much GPU memory you have

| GPU memory | Start with | Licence | Notes |
|---|---|---|---|
| No GPU, or unsupported AMD/Intel | `mock` for building, a hosted API for real images | n/a | fal's FLUX.2 Flash and Z-Image Turbo cost about **$0.005 per 1-megapixel image**, the same model family as local ([fal pricing](https://fal.ai/pricing)) |
| 8 GB | SDXL 1.0 | Open | Runs in 6 to 8 GB ([local-ai-zone](https://local-ai-zone.github.io/blog/local-image-generation-2026.html)) |
| 12 to 16 GB | **FLUX.2 [klein] 4B** (default), or Z-Image Turbo | Apache 2.0, commercial use allowed | klein 4B needs about **13 GB**, uses 4 steps, and BFL calls it its fastest model ([HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)); Z-Image Turbo is 6B, Apache 2.0, renders English text ([Ollama blog](https://ollama.com/blog/image-generation)) |
| 24 GB and up | FLUX.2 [dev] (quality leader) or HiDream-I1 | FLUX.2 dev needs a **paid commercial licence**; HiDream is MIT | FLUX.2 dev needs roughly 18 to 24 GB even shrunk to 4-bit; sources disagree ([dev.to roundup](https://dev.to/moksh/best-open-source-ai-image-generators-to-self-host-in-2026-36i4); [thundercompute](https://thundercompute.com/blog/best-open-source-image-generation-models)) |

Check the licence of each exact model file, not the family name. **FLUX.2 klein 4B is Apache 2.0, but klein 9B is non-commercial** ([HF model card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B); [invideo licence matrix](https://invideo.io/blog/open-source-image-models-licenses/)). Save the licence name in every record so you can answer "can we publish this?" later. Two things stay unknown: no first-hand speed numbers exist for common cards such as an RTX 4060 or 4070, so time your own runs in week 2, and sources disagree on whether the newest Qwen-Image versions have open weights. For the hosted path, Google's Nano Banana 3 costs **$0.0336 per 1K image, half that in batch mode**, which suits offline content generation where speed does not matter ([Google AI Studio pricing](https://aistudio.google.com/docs/pricing)). OpenAI charges GPT Image by tokens ($30 per million output tokens for gpt-image-2), so the price per image depends on size and quality ([OpenAI pricing](https://developers.openai.com/api/docs/pricing)).

### What Claude can do, since it cannot make images

The current Claude models (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5) all support "text and image input, text output" ([Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview)). "Switch the Generator to Claude" therefore cannot mean Claude drawing a photo. It can mean four useful things. First, Claude can be the **prompt expander**: it turns a short idea into a detailed, structured image prompt. Second, it can be a **reviewer**: it looks at the generated image and says whether it matches the brief or has wrong text, which fits as a Governance check. Third, it can be a **code-drawing generator**: it writes SVG, HTML or chart code for diagrams, icons and labelled figures, exactly where diffusion models get text wrong, and the engine saves the `.svg` or renders it to PNG. Fourth, it can be the **orchestrator** that plans batches. Only the third belongs behind the Generator plug, as a `claude-svg` adapter; that is also the natural route when you add "other file types later", since text, Markdown, JSON and code are all Claude outputs.

## Governance checks twice: before generating and after

Dedupe needs two different questions, asked at two points. Before generating: "did we already run this exact request?" After generating: "do we already have this image?" Both are needed because a matching request does not guarantee a matching picture. Diffusers states that the same seed gives different images on CPU and GPU, and that even with care you should not expect identical results across different GPU models or PyTorch versions ([Diffusers: reproducibility](https://huggingface.co/docs/diffusers/main/using-diffusers/reproducibility)).

The input check is a **fingerprint**: a SHA-256 of a JSON record, with sorted keys, of everything that decides the pixels. That means the cleaned prompt, the negative prompt, the model name and the model file's hash, LoRAs and their weights, sampler, steps, CFG, width, height, seed, and the library and device versions. Store two keys. The `request_key` includes the seed, so a match means a true repeat: reuse the saved image. The `intent_key` leaves out the seed and hardware, so a match means "same idea, new variation": allow it, log it, and optionally cap variations per idea. If the user asks for a "random" seed, pick the actual number first, then fingerprint and save it. Clean prompts gently: apply Unicode NFKC and collapse extra spaces, but never reorder words or tags, because word order and weighting syntax such as `(word:1.2)` change the image. LiteLLM's exact-match cache keys on a hash of the whole request in the same way ([LiteLLM caching](https://docs.litellm.ai/docs/proxy/caching)).

The output check has three layers. The first, a hash of the decoded pixels, catches exact copies. The second, a **perceptual hash**, catches resized or recompressed copies; the imagehash library computes a 64-bit pHash, and subtracting two hashes gives how many bits differ (the Hamming distance) ([imagehash](https://github.com/JohannesBuchner/imagehash)). Meta's PDQ is a stronger 256-bit option whose documented match line is a distance of **31 or less**, and it tells you to throw away hashes with a quality score of 49 or below ([ThreatExchange PDQ](https://github.com/facebook/ThreatExchange/tree/main/pdq)). The third layer, CLIP or SigLIP image embeddings, catches "same scene, drawn differently", but treat it as a soft hint only. In the DataComp study, plain CLIP reached 0.9 precision on copy detection only at cosine 0.96, and then caught just 2% of copies ([DataComp paper](https://arxiv.org/pdf/2304.14108)).

| Check | Starting threshold | Action | Source for the starting number |
|---|---|---|---|
| `request_key` exact match | equal | Reuse the saved image | Same design as LiteLLM exact cache ([LiteLLM](https://docs.litellm.ai/docs/proxy/caching)) |
| `intent_key` match, different seed | equal | Allow, log as a variation | Design choice |
| Prompt meaning (text embedding, e.g. all-MiniLM-L6-v2) | cosine similarity **0.92 to 0.95** | Warn "similar prompt exists, reuse?", never block | RedisVL's semantic-cache default is cosine distance 0.1, i.e. similarity 0.9 ([RedisVL](https://redis.io/docs/latest/develop/ai/redisvl/0.32.0/api/cache/index.html.md)); studies found best values from 0.33 to 0.87 depending on model ([MDPI](https://mdpi.com/2073-431X/14/9/385)) |
| Pixel SHA-256 | equal | Duplicate: block or reuse | Exact |
| pHash 64-bit | distance **≤ 6** flag; **7 to 12** review | Near-duplicate | Common guides use ~10 as a start ([MojoAuth](https://mojoauth.com/security-guides/phash-vs-dhash); [oximedia-dedup](https://docs.rs/oximedia-dedup/0.1.8/src/oximedia_dedup/phash.rs.html)); tighter because one prompt's neighbouring seeds can share layout |
| PDQ 256-bit (optional) | distance **≤ 31**, quality ≥ 50 | Near-duplicate | [ThreatExchange PDQ](https://github.com/facebook/ThreatExchange/tree/main/pdq) |
| CLIP/SigLIP image embedding | cosine **≥ 0.95** | Link as "similar to #123", no block | [arXiv 2310.09562](https://arxiv.org/pdf/2310.09562) |

Every number in that table is a starting point, not a rule. No source gives tested thresholds for AI-generated images or short image prompts, and on a small embedder "red car" and "blue car" can score above 0.9. Tune them on a few hundred of your own images: label pairs as duplicate or not, then move the line. Compute the perceptual hash on a fixed decode (RGB, no transparency, rotation applied), or the same picture will hash differently. A 64-bit hash fits in one SQLite integer, and at POC scale a plain scan of XORs is fast enough; **sqlite-vec** adds vector search to the same SQLite file on Windows, though it warns it is "pre-v1" and may break ([sqlite-vec](https://github.com/asg017/sqlite-vec)). Move to pgvector, which stores hashes as `bit` values with a Hamming operator, when you need many writers or millions of rows ([Neon pgvector docs](https://neon.com/docs/extensions/pgvector.md)).

Keep an append-only audit row for every decision: both keys, all parameters, model hash and licence, every hash, nearest matches with distances, the verdict, and the `policy_version` with its threshold values, so every block or reuse can be explained later. Safety checks are the natural next layer and plug into the same `GovernanceCheck` interface. You can moderate the prompt with OpenAI's free omni-moderation (cloud) or locally with Llama Guard 4 ([OpenAI moderation guide](https://developers.openai.com/api/docs/guides/moderation); [NVIDIA Llama Guard 4 card](https://build.nvidia.com/meta/llama-guard-4-12b/modelcard)), and classify output images locally with ShieldGemma 2, which Google recommends as an output filter for image generators ([ShieldGemma 2 card](https://ai.google.dev/gemma/docs/shieldgemma/model_card_2.md.txt)). Signed C2PA "made by AI" labels matter once images are published, not in a local POC ([c2pa-python](https://github.com/contentauth/c2pa-python)).

## Borrow the plumbing, build the thin glue

None of the ready-made caching tools is an image governance layer. GPTCache's image support is experimental and its team no longer adds new models, and LiteLLM's cache does not list image generation among its cached calls ([GPTCache](https://github.com/zilliztech/GPTCache); [LiteLLM caching](https://docs.litellm.ai/docs/proxy/caching)). Copy their idea (exact key first, then meaning) and write the governance module yourself; it is a few hundred lines. The same goes for orchestration: practitioners agree that a fixed, step-by-step pipeline fits plain Python, and that LangGraph pays off only for human-approval pauses that survive restarts or for multi-agent routing ([ActiveWizards](https://activewizards.com/blog/langgraph-vs-direct-api-orchestration-when-the-framework-earns-its-weight/); [Tallyfy](https://tallyfy.com/when-not-to-use-an-agent-framework/)).

| Reuse as-is | Build yourself (small) | Skip for now |
|---|---|---|
| ComfyUI (picture engine), FLUX.2 klein / SDXL weights | The four interfaces, registry and YAML config | LangChain, LangGraph, LlamaIndex |
| LiteLLM for text-model calls (Ollama, GPT, Claude) | ComfyUI adapter (workflow template + which node holds the prompt and seed) | Temporal, Dagster, Prefect |
| imagehash, Pillow, sqlite-vec, sentence-transformers | Fingerprint, dedupe policy and audit log | GPTCache as a dependency |
| Jinja2, Pydantic, FastAPI, Gradio | Hash-named local file store and SQLite record store | Langfuse or MLflow prompt registry |
| fsspec (later, for S3, GCS and Azure adapters) | Google Drive adapter on the official Drive API | C2PA signing, n8n or Flowise |

For later cloud storage, **fsspec** (with s3fs, gcsfs, adlfs) turns S3, Google Cloud Storage and Azure into mostly a change of address prefix, and gcsfs had several 2026 releases ([fsspec API docs](https://filesystem-spec.readthedocs.io/en/latest/api.html); [PyPI gcsfs](https://pypi.org/project/gcsfs/2026.4.0/)). Its Google Drive support is the weak spot: the gdrive versions are alpha or beta ([PyPI gdrive-fsspec](https://pypi.org/project/gdrive-fsspec/)). Google Drive itself makes a poor main store. Service accounts have no storage quota and cannot own files, personal Gmail accounts cannot create shared drives, uploads cap at **750 GB a day**, and new paid quota tiers apply to all projects from **1 April 2027** ([Drive shared drives guide](https://developers.google.com/workspace/drive/api/guides/about-shareddrives); [Drive API limits](https://developers.google.com/workspace/drive/api/guides/limits)). Treat Drive as an extra "copy here too" target fed by the outbox, using your own OAuth login, or rclone with your own client ID, since rclone's shared Drive client ID stops working during 2026 ([rclone Drive](https://rclone.org/drive/)). For a Firebase target, note that Firebase Storage now **requires the paid Blaze plan** ([Firebase storage FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)).

For prompts, keep files in git and copy one idea from Langfuse and MLflow: every saved version is fixed and numbered, and a movable label such as `production` points at one version, so you roll back by moving the label ([Langfuse concepts](https://langfuse.com/docs/prompt-and-skill-management/concepts.md); [MLflow aliases](https://mlflow.org/docs/latest/genai/prompt-registry/manage-prompt-lifecycles-with-aliases/)). Your `PromptSource.get(name, label)` can read git files now and Langfuse later. When you add LLM expansion, ask the model for JSON that matches a schema (Ollama accepts a schema in its `format` field), fill a fixed template from those fields, and set `keep_alive: 0` so the text model leaves GPU memory before the image model needs it ([Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs); [Ollama OpenAPI](https://docs.ollama.com/openapi.yaml)). Keep a "no expansion" switch: Fooocus users report that expansion rewrites the prompt differently each run, which makes an exact look hard to repeat ([ComfyUI Fooocus Expansion node](https://comfy.icu/node/Fooocus-Expansion)).

## Week one ends with a fake image saved and its copy caught

| Phase | Goal | Done when |
|---|---|---|
| **Week 1: skeleton** | Four interfaces, registry, YAML config, `mock` generator, git-file prompts, local file store, SQLite records, fingerprint and pixel-hash checks | One command renders a template, "generates" a placeholder, saves it by hash, and the second identical run is reported as "reused" |
| Week 2: real pictures | ComfyUI adapter with FLUX.2 klein 4B (or SDXL on 8 GB); pHash check; time your own runs | Changing `provider: mock` to `provider: comfyui` in YAML is the only change needed |
| Week 3: prove swapping | OpenAI-compatible adapter (GPT Image or fal) as a second generator; FastAPI endpoints; Gradio review screen with approve or reject | Same prompt runs on local and hosted by config; reviewer decisions land in the audit log |
| Week 4: smarter prompts and checks | LLM expansion through LiteLLM (Ollama locally, Claude or GPT by config), A/B against no expansion; prompt-meaning check; optional `claude-svg` generator for diagrams; tune thresholds on your own labelled pairs | Thresholds are set from your data, not from this report |
| Later | Outbox worker; cloud adapters (Google Cloud Storage or Firebase Storage, then Drive); safety classifiers; Postgres or Firestore for records; Langfuse; other file types | Each new target is one new adapter plus a contract test |

The very first steps, in order, are these. Create the project with Pydantic and a `config.yaml`. Write the five interfaces above with a contract test for each. Write the `mock` generator, which draws a plain image with the prompt text on it using Pillow, so that same request plus same seed gives the same bytes. Write the local file store with SHA-256 names, and the SQLite `assets` and `audit` tables. Write the fingerprint and pixel-hash check. Wire the fixed pipeline and run it twice to see the duplicate caught. In parallel, install the ComfyUI Windows build, load FLUX.2 klein 4B, make one image by hand, and export that workflow in API format, so week 2 starts with a known-good template. Doing the plugs first is the point: if the mock loop works, every later provider is a small, testable file rather than a rewrite.

## Conclusion

The hard part of this POC is not the image model; good, commercially usable local models that fit on one consumer GPU already exist. The hard part is keeping the seams clean so that "swap the provider" stays a one-line config change six months from now. Two choices carry most of that weight: naming every file by its content hash, which makes storage moves, retries and exact dedupe almost free, and recording a full fingerprint plus a `policy_version` with every output, which turns governance from guesswork into something you can explain and re-tune.

The Claude question reframes the roadmap in a useful way. Because Claude writes text, code and judgments rather than pixels, its natural home is the parts around the picture-maker: the prompt expander, the reviewer and the diagram-as-code generator. That last role is also the bridge to "other file types later", since the same Generator plug can return SVG, Markdown or JSON as easily as PNG.
