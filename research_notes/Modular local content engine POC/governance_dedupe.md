# Governance module: duplicate detection and basic safety checks for an AI image pipeline

Research date: 2026-12-10. Every number below is a **starting point to tune** on a labelled sample of your own data. None of the sources treat any threshold as universal.

## Input dedupe: a canonical "generation fingerprint" (exact match)

### Takeaway
Hash a canonical record of everything that decides the pixels: normalized prompt, negative prompt, model id and version (plus the weights hash), LoRAs and their weights, seed, sampler or scheduler, steps, CFG, size, and the library and hardware versions. Even then, the same fingerprint guarantees the same image only on the same hardware and software stack. The fingerprint therefore means "we already ran this request", and output-side checks are still needed to confirm "we already have this image".

### Cited Findings
- Diffusers says the same seed can give different results on CPU and GPU because "the GPU uses a different random number generator than the CPU". It recommends always passing a CPU `torch.Generator`. `randn_tensor()` creates the noise on the CPU and then moves it to the GPU — [Diffusers: reproducibility](https://huggingface.co/docs/diffusers/main/using-diffusers/reproducibility)
- Even with a CPU generator, Diffusers says not to expect identical results across different GPU hardware or PyTorch versions. Full reproducibility needs exactly the same hardware and PyTorch version — [Diffusers: reproducibility](https://huggingface.co/docs/diffusers/main/using-diffusers/reproducibility)
- For deterministic kernels, set `CUBLAS_WORKSPACE_CONFIG=:16:8` and call `enable_full_determinism()`. Deterministic algorithms may be slower — [Diffusers: reproducibility](https://huggingface.co/docs/diffusers/main/using-diffusers/reproducibility)
- A generator keeps state between calls. Reusing one generator object gives different results on later calls, so create a fresh generator from the seed for every run — [Diffusers: reproducibility](https://huggingface.co/docs/diffusers/main/using-diffusers/reproducibility)
- For text LLM calls, LiteLLM's exact-match caches key on "a hash of the whole request", so any change in the request is a cache miss. This is the same design as the fingerprint approach — [LiteLLM caching docs](https://docs.litellm.ai/docs/proxy/caching)

### Inferences
- Suggested fingerprint: serialize a JSON object with sorted keys (`prompt_norm`, `negative_norm`, `model_id`, `model_sha256`, `loras:[{id,sha256,weight}]`, `scheduler`, `steps`, `cfg`, `width`, `height`, `seed`, `pipeline_version`, `torch_version`, `device_class`). Take SHA-256 of the UTF-8 bytes. Store two keys: `request_key`, which includes the seed, and `intent_key`, which leaves out the seed and the hardware fields.
- Prompt normalization that keeps meaning: Unicode NFKC; trim and collapse whitespace; one consistent rule for punctuation spacing. Lowercasing is usually safe for diffusion text encoders, since CLIP tokenizers lowercase, but this is not verified for every encoder, such as T5-based ones. Do **not** reorder words or comma-separated tags for the exact key. Token order and emphasis syntax such as `(word:1.2)` change the output in many UIs. Leave order-insensitive matching to the semantic layer.
- Seed policy. A matching `request_key` with an unrandomized seed means the request is a true repeat, so return the cached image, or regenerate it if the stack changed. A matching `intent_key` with a different seed is a variation, not a duplicate. Allow it, but log it, and optionally cap the variations per intent (for example N per user per day) to stop seed-farming. If the seed is "random", resolve it to a concrete integer **before** fingerprinting, and save it.
- Record `device_class` and library versions. Without them, a "cache hit → regenerate for verification" check can fail for no real reason.

### Gaps
- I found no authoritative source on prompt normalization rules for diffusion models: whether case or punctuation changes alter outputs, per encoder. Check empirically: generate with fixed seeds and compare output hashes.

## Semantic prompt dedupe (text embeddings)

### Takeaway
Embed the normalized prompt and run a cosine nearest-neighbour search. No published threshold exists for "same prompt intent" with all-MiniLM, bge or nomic. Reported best thresholds for paraphrase or duplicate tasks run from about 0.33 to 0.87 depending on model and dataset. The one widely used default for semantic caching is RedisVL's cosine distance of 0.1, which equals a cosine similarity of 0.9. Start strict (similarity of about 0.92 to 0.95 for "warn: near-duplicate prompt") and calibrate.

### Cited Findings
- sentence-transformers `paraphrase_mining()` (example model: all-MiniLM-L6-v2) returns the highest-cosine pairs. It does not apply a threshold, and it is quadratic: it "fails to scale" beyond about 10,000 sentences, so it chunks the work — [SBERT paraphrase mining](https://sbert.net/examples/applications/paraphrase-mining)
- A study on the MRPC paraphrase benchmark found optimal cosine thresholds ranging from 0.334 to 0.867 depending on the model, showing that no single cut-off generalizes — [MDPI Computers 14(9):385](https://mdpi.com/2073-431X/14/9/385)
- A fine-tuned DistilBERT sentence-transformer model card reports a best Quora-duplicate cosine threshold of about 0.81 (that model, not MiniLM) — [HF model card tomaarsen/stsb-distilbert-base-mnrl](https://huggingface.co/tomaarsen/stsb-distilbert-base-mnrl/blob/main/README.md)
- RedisVL `SemanticCache` defaults to `distance_threshold=0.1` in Redis COSINE distance units on a 0 to 2 scale, where lower is stricter. Values outside 0 to 2 raise a ValueError — [RedisVL LLM Cache API](https://redis.io/docs/latest/develop/ai/redisvl/0.32.0/api/cache/index.html.md)
- A RedisVL GitHub issue reports that the async `check` path treats the threshold as normalized (0 to 1) while the sync path uses raw cosine distance (0 to 2). Verify which scale your version uses — [redis-vl-python issue #407](https://github.com/redis/redis-vl-python/issues/407)

### Inferences
- Use semantic matches for **soft** governance: show "a similar image already exists: reuse?" and log it. Never block silently. Two prompts that differ by one word ("red car" vs "blue car") can score above 0.9 on small embedders.
- Combine with structured fields. Treat a semantic hit as a duplicate only when model id, size and LoRAs also match; otherwise call it "related".
- Model choice for a local POC: all-MiniLM-L6-v2 (384-d, fast on CPU), or a bge or nomic model through Ollama. Pin the model version. Changing the embedder invalidates every stored vector and threshold.

### Gaps
- No source found giving tuned near-duplicate thresholds specifically for bge, nomic-embed or OpenAI text-embedding-3 on short image prompts. Diffusion prompts are tag lists, unlike the sentences in paraphrase benchmarks.

## Output dedupe (file hash, perceptual hash, PDQ, CLIP/SigLIP)

### Takeaway
Use three layers. (1) SHA-256 of the decoded pixels catches exact copies; hash the raw file bytes too. (2) A perceptual hash catches resized, recompressed or lightly edited copies: imagehash pHash or dHash at 64 bits with Hamming ≤ about 10, or PDQ at 256 bits with Hamming ≤ 31 plus quality ≥ 50. (3) CLIP or SigLIP embeddings catch "same scene, different render": cosine of about 0.92 to 0.96, and CLIP needs a high threshold to stay precise. Use layer 3 as a soft "similar" signal, not a hard duplicate.

### Cited Findings
- imagehash (BSD-2-Clause) offers average, perceptual, difference and wavelet hashes, HSV colorhash and crop-resistant hashing. Hash size is adjustable (examples use `hash_size=8`, which gives 64 bits). `hash1 - hash2` returns the Hamming distance. The README gives no numeric threshold and only suggests "hash1 - hash2 < threshold" — [imagehash GitHub](https://github.com/JohannesBuchner/imagehash)
- Practitioner guides, not formal benchmarks, put 64-bit pHash or dHash at 0 to 5 = "same image" and about 10 = a common near-duplicate starting threshold to tune. pHash holds up better against tonal or filter edits; dHash is cheaper and often just as good for plain duplicates — [MojoAuth pHash vs dHash](https://mojoauth.com/security-guides/phash-vs-dhash); [MojoAuth pHash in PHP](https://mojoauth.com/security-guides/phash-in-php.md)
- A Rust dedup library documents "Hamming distance ≤ 10 → near-duplicate" for its pHash — [oximedia-dedup phash.rs](https://docs.rs/oximedia-dedup/0.1.8/src/oximedia_dedup/phash.rs.html)
- Meta's PDQ (DCT-based, in ThreatExchange) treats a Hamming distance ≤ 31 as a match, presented as a starting point. It also outputs a quality score, and hashes with quality ≤ 49 should be discarded as low-information. Implementations exist in C++, PHP, Python, Java and WASM; `pdqhash-python` is a third-party binding — [ThreatExchange/pdq](https://github.com/facebook/ThreatExchange/tree/main/pdq)
- DataComp: for near-duplicate detection against evaluation sets, a dedicated copy-detection model (Yokoo's ISC) used cosine 0.604. Plain CLIP reached the same precision of 0.9 only at cosine 0.96, with a recall of just 0.02. CLIP is a poor tool for near-duplicate *copies* — [DataComp paper](https://arxiv.org/pdf/2304.14108)
- SemDeDup clustered CLIP embeddings to find semantic duplicates in LAION. Removing 50% of a LAION subset cost little performance — [SemDeDup arXiv 2303.09540](https://arxiv.org/pdf/2303.09540v2)
- One paper treats CLIP-space distance < 0.05 (about cosine 0.95) as a "semantic duplicate", citing Abbas et al. 2023 — [Does CLIP's generalization… arXiv 2310.09562](https://arxiv.org/pdf/2310.09562)
- A Roboflow guide picks the threshold per dataset (its example is about 95% similarity). NVIDIA NeMo Curator recommends looking at the pairwise similarity distribution before choosing `eps` — [Roboflow dedup with CLIP](https://roboflow.com/blog/deduplicate-dataasets-clip-gaudi2); [NeMo Curator dedup docs](https://docs.nvidia.com/nemo/curator/v26.07/curate-video/process-data/dedup.md)
- GPTCache supports Timm image embeddings and an *experimental* multimodal adapter covering Stable Diffusion and Stability image generation — [GPTCache GitHub](https://github.com/zilliztech/GPTCache)

### Inferences
- Suggested POC policy per new image:
  1. `pixel_sha256`: an exact match means DUPLICATE, so block or reuse.
  2. pHash-64 (or PDQ-256) through a Hamming-radius lookup: distance ≤ 6 (or PDQ ≤ 31) means NEAR-DUPLICATE, so flag it. Distances of 7 to 12 mean "review". Tighter than 10 is safer for *generated* images, because outputs of the same prompt with neighbouring seeds can share composition. That last claim is unverified; calibrate it.
  3. CLIP or SigLIP cosine: ≥ 0.95 means SIMILAR, so record a link to the original. Show "similar to #123" without blocking.
- Compute pHash on a fixed decode (RGB, no alpha, EXIF orientation applied). Otherwise the same image can hash differently.
- A 64-bit hash fits in one SQLite INTEGER. At POC scale (under about 1M images), a full scan with popcount(XOR) in Python or numpy is fast enough. A BK-tree or multi-index hashing is optional.

### Gaps
- I found no peer-reviewed benchmark of imagehash thresholds (precision and recall against Hamming distance) for AI-generated images specifically.
- I found no published SigLIP-specific near-duplicate threshold. Its similarity scale differs from CLIP's, so calibrate it separately.

## Vector stores: POC scale vs later

### Takeaway
For a local POC, SQLite with sqlite-vec holds metadata, hashes, the audit log and the vectors in one file. Move to pgvector (Postgres) or Qdrant when you need concurrent writers or more than a few million vectors. pgvector also supports binary vectors with Hamming distance, which fits perceptual hashes.

### Cited Findings
- sqlite-vec: pure C with no dependencies; runs on Linux, macOS, Windows, WASM and Raspberry Pi; `pip install sqlite-vec`; stores float, int8 and binary vectors in `vec0` virtual tables; KNN through `MATCH … ORDER BY distance`. The README warns it is "pre-v1, so expect breaking changes" and calls itself "fast enough" — [sqlite-vec GitHub](https://github.com/asg017/sqlite-vec)
- pgvector (since 0.7.0) has `halfvec` and `bit` types. HNSW indexes support up to 2,000 dimensions for `vector`, 4,000 for `halfvec` and 64,000 for `bit`. Hamming distance uses operator `<~>` with `bit_hamming_ops` — [pgvector (Crunchy docs PDF)](https://access.crunchydata.com/documentation/pgvector/0.8.0/pdf/pgvector.pdf); [Neon pgvector docs](https://neon.com/docs/extensions/pgvector.md)
- LiteLLM semantic caching backends include `redis-semantic`, `valkey-semantic` and `qdrant-semantic` — [LiteLLM caching](https://docs.litellm.ai/docs/proxy/caching)
- GPTCache's supported stores include Milvus, FAISS, Hnswlib, PGVector, Chroma, DocArray, Qdrant and Weaviate — [GPTCache GitHub](https://github.com/zilliztech/GPTCache)

### Inferences
- Keep vectors behind a small interface (`add(id, vec)`, `nearest(vec, k)`), so swapping sqlite-vec for pgvector or Qdrant later changes no governance logic.
- pgvector's `bit(64)` or `bit(256)` with `<~>` can hold pHash and PDQ hashes directly when you scale up. In the POC, a plain integer column with a numpy scan is enough.

### Gaps
- I did not fetch current docs for FAISS, Chroma, LanceDB or Firestore vector search in this pass. Their limits (for example Firestore's maximum embedding dimension and its distance measures) need confirming before choosing one. No reliable benchmark comparing them at POC scale was gathered.

## Reusable semantic-caching tools

### Takeaway
GPTCache, LiteLLM and RedisVL are built for text LLM responses. Their *patterns* carry over (exact hash key plus semantic threshold), but none is a ready-made image-generation governance layer. GPTCache's image support is experimental and its development has slowed. LiteLLM does not list image generation among its cached call types. Build a small custom module and borrow their design.

### Cited Findings
- GPTCache (MIT; about 8.2k stars) says its API "may be subject to change" and that the team no longer adds support for new LLM APIs or models. Its multimodal adapter, covering OpenAI image creation, Stability and HF Stable Diffusion, is marked experimental — [GPTCache GitHub](https://github.com/zilliztech/GPTCache)
- LiteLLM's default cached call types are chat/completions, completions, embeddings, audio transcriptions, rerank, responses and messages. Image generation is not listed — [LiteLLM caching](https://docs.litellm.ai/docs/proxy/caching)
- RedisVL SemanticCache: cosine distance threshold, default 0.1 — [RedisVL API](https://redis.io/docs/latest/develop/ai/redisvl/0.32.0/api/cache/index.html.md)

### Inferences
- Copy the two-tier lookup from these tools (exact key first, then semantic), plus their TTL and eviction ideas. Avoid taking on GPTCache as a dependency for the core path.

### Gaps
- Not confirmed whether LiteLLM's image-generation endpoint can be cached through a custom setting.

## Other governance for a POC: safety, provenance, audit, licensing

### Takeaway
At minimum: (1) moderate the prompt before generating, with OpenAI's free omni-moderation (text and image, cloud) or locally with Llama Guard 4 (12B, text and image). (2) Classify the output image, locally with ShieldGemma 2 (4B; sexual, dangerous and violence policies) or the lightweight Falconsai ViT NSFW model (Apache-2.0). (3) Sign outputs with C2PA, marking `digitalSourceType = trainedAlgorithmicMedia`. (4) Keep an append-only audit log of who generated what, with all fingerprints and verdicts.

### Cited Findings
- OpenAI `omni-moderation-latest` accepts text and image input (URL or base64, images up to 20 MB) and is free, with rate limits. Some categories are text-only and return 0 for image-only requests. An early announcement listed image support for violence, self-harm and sexual (not sexual/minors); check the live table. OpenAI says not to send suspected CSAM to it — [OpenAI moderation guide](https://developers.openai.com/api/docs/guides/moderation); [OpenAI announcement](https://openai.com/index/upgrading-the-moderation-api-with-our-new-multimodal-moderation-model/); [community post](https://community.openai.com/t/upgrading-the-moderation-api-with-a-new-multimodal-moderation-model/958187)
- Llama Guard 4 12B: a dense multimodal (text and image) safety classifier pruned from Llama 4 Scout. It classifies prompts and responses, outputs safe or unsafe plus the violated categories, and uses the MLCommons hazard taxonomy (S1 Violent Crimes … S10 Hate …). Sources disagree on whether S14 (Code Interpreter Abuse) applies — [NVIDIA model card](https://build.nvidia.com/meta/llama-guard-4-12b/modelcard); [DeepInfra](https://deepinfra.com/meta-llama/Llama-Guard-4-12B); [Meta Llama Guard 4 docs](https://developer.meta.com/ai/docs/model-cards-and-prompt-formats/llama-guard-4/)
- ShieldGemma 2: 4B, built on Gemma 3, checks real and synthetic images against sexually explicit, dangerous-content and violence policies. The P(Yes) token score is the violation confidence. Google recommends it as an output filter for image-generation systems. It is sensitive to how the policy text is worded — [ShieldGemma 2 model card](https://ai.google.dev/gemma/docs/shieldgemma/model_card_2.md.txt); [ShieldGemma 2 paper](https://arxiv.org/html/2504.01081v1)
- Falconsai/nsfw_image_detection: a fine-tuned ViT with labels normal and nsfw, Apache-2.0. A third-party catalog notes no published audit of its training data — [HF model card](https://huggingface.co/falconsai/nsfw_image_detection); [Mixpeek](https://mixpeek.com/models/nsfw-image-detection.md)
- C2PA: `pip install c2pa-python` (Python 3.10+). A `c2pa.created` action with `digitalSourceType` set to the IPTC URI `http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia` marks AI-generated media. Newer docs offer a Builder intent `{"Create": "trainedAlgorithmicMedia"}`. `c2patool --create` is the CLI equivalent — [c2pa-python intents](https://opensource.contentauthenticity.org/docs/c2pa-python/docs/intents/); [c2pa-python GitHub](https://github.com/contentauth/c2pa-python); [IPTC Digital Source Type](https://metawatch.iptc.org/dst/); [C2PA guidance 2.2](https://c2pa.org/specifications/specifications/2.2/guidance/Guidance.html)

### Inferences
- POC pipeline order: normalize → prompt moderation → fingerprint lookup (exact, then semantic) → generate → pixel hash, pHash and CLIP lookup → image safety classifier → C2PA sign → write audit row → store vectors.
- Audit row fields: `id, user_id, timestamp, request_key, intent_key, full params JSON, model sha256, prompt_moderation verdict+scores, image sha256, phash, nearest-match ids+distances, safety verdict+scores, c2pa manifest id, decision (allowed/reused/blocked/flagged), policy_version`. Make it append-only, and store threshold values so every decision can be explained later.
- A local-first POC can skip cloud moderation (Llama Guard 4 and ShieldGemma 2 run locally on a GPU). Falconsai's ViT is the lightest option on CPU, but it is binary nudity-focused only.
- C2PA metadata is stripped by many re-encoders and platforms. Keep your own pHash index as a fallback provenance check.

### Gaps
- Model-output licensing: I gathered no sources in this pass on licence terms for generated images (for example SDXL's CreativeML OpenRAIL++-M, FLUX.1-dev's non-commercial licence, or copyrightability of AI outputs). Research this separately and store `model_license` in each audit row.
- No sourced recommended score thresholds for ShieldGemma 2, Falconsai or Llama Guard. Calibrate them (for example block at P(unsafe) ≥ 0.5, review between 0.3 and 0.5, as untested starting points).
- NudeNet's licence could not be confirmed from the sources found.
