# Storage and Architecture for a Modular AI Content-Generation POC

Scope: a swappable "Storage" module that saves generated files (images first) plus metadata locally now, and can move to Google Drive, Firebase Storage / Firestore, S3, GCS or Azure Blob later. Researched December 2026. POC vs production recommendations are flagged as **[POC]** and **[Prod]**.

## 1. Which storage-abstraction libraries exist, which are maintained in 2026, and which handle Google Drive well?

### Takeaway
For Python, fsspec (with s3fs / gcsfs / adlfs) is the strongest, actively released abstraction for local + object stores; its Google Drive support is the weak spot (experimental, alpha, not on PyPI). smart_open is maintained but is a streaming `open()` replacement, not a full storage API. Apache libcloud still releases (3.9.x in 2026) but has publicly asked for maintainers. In Node, FlyDrive covers local/S3/R2/GCS but not Google Drive; unstorage is a key-value store, not a file store. For Google Drive specifically, rclone (as a sidecar with its `rcd` HTTP API) or the official Drive API directly are the more reliable paths.

### Cited Findings
- fsspec "other known implementations" include adlfs (`abfs://` Azure Blob, `adl://` Data Lake), gcsfs (`gs://`/`gcs://`), s3fs (`s3://` and S3-compatible), dropbox, PyDrive2 (Google Drive), and "gdrive" listed as experimental — [fsspec API docs](https://filesystem-spec.readthedocs.io/en/latest/api.html)
- fsspec built-ins include `LocalFileSystem`, `MemoryFileSystem`, `DirFileSystem`, caching filesystems (`SimpleCacheFileSystem`, `WholeFileCacheFileSystem`), HTTP, SFTP, FTP, SMB, Zip/Tar — [fsspec API docs](https://filesystem-spec.readthedocs.io/en/latest/api.html)
- gcsfs had 2026 releases on PyPI (e.g. 2026.4.0; a 2026.10.1 release was also reported in search results) — [PyPI gcsfs 2026.4.0](https://pypi.org/project/gcsfs/2026.4.0/); [CERN mirror gcsfs 2026.3.0](https://simple-repository.app.cern.ch/project/gcsfs)
- The fsspec gdrivefs project is described as alpha and not for production, is not released on PyPI under that name (the PyPI `gdrivefs` is an unrelated project), and a mirror shows its last push around January 2025; a separate `gdrive-fsspec` package exists and is labelled beta, and notes personal Drives need user OAuth while service accounts are the test default — [PyPI gdrive-fsspec](https://pypi.org/project/gdrive-fsspec/); [GitHub fork fsspec-gdrivefs](https://github.com/bil/fsspec-gdrivefs) (search-result summary; repo state not independently verified)
- PyDrive2 ships an fsspec-compatible Google Drive filesystem — [PyDrive2 fsspec docs (Debian source)](https://sources.debian.org/src/pydrive2/1.20.0-1/docs/fsspec.rst)
- smart_open: latest found is 7.5.1 (listed as released 23 Feb 2026), Python 3.10–3.14; a "drop-in replacement for Python's built-in open()" for streaming to/from S3, GCS, Azure, HDFS, SFTP; cloud backends are optional extras (`smart_open[s3,gcs,azure]`) — [PyPI smart-open](https://pypi.org/project/smart-open); [CERN mirror](https://simple-repository.app.cern.ch/project/smart-open) (date from mirror only)
- Apache libcloud released 3.9.0 (Feb 2026) and 3.9.1 (Apr 2026); 3.8.0 (2023) improved storage-driver performance and removed 18 dead drivers; the project has published a "Call for Maintainers and Contributors; The Future of Apache Libcloud" post — [Libcloud blog Feb 2026](https://libcloud.apache.org/blog/archives/2026/02/); [Libcloud blog Apr 2026](https://libcloud.apache.org/blog/archives/2026/04/); [Libcloud blog](https://libcloud.apache.org/blog/)
- FlyDrive (Node) supports local filesystem (FSDriver), AWS S3 / Cloudflare R2 / DigitalOcean Spaces (S3Driver), Google Cloud Storage (GCSDriver), and lists Supabase Storage; Google Drive and Azure are not mentioned — [FlyDrive docs](https://flydrive.dev/docs/introduction)
- AdonisJS Drive is a thin wrapper over FlyDrive — [AdonisJS Drive docs](https://docs.adonisjs.com/guides/digging-deeper/drive)
- unstorage (UnJS) is a unified key-value storage API with 20+ drivers (fs, Redis, DBs, S3-compatible); v2 is in beta — [unstorage docs](https://unstorage.unjs.io/); [unstorage drivers](https://unstorage.unjs.io/drivers); [unstorage 2.0.0-beta README](https://cdn.jsdelivr.net/npm/unstorage@2.0.0-beta.0/README.md)
- rclone: Google Drive is a Tier 1 backend (`drive:path`); `rclone rcd` runs rclone listening only for remote-control commands over HTTP; serving remote objects over the HTTP interface is off by default — [rclone Drive](https://rclone.org/drive/); [rclone rcd](https://rclone.org/commands/rclone_rcd/); [rclone rc](https://rclone.org/rc/)
- rclone's shared Google Drive client_id "is being retired and will stop working during 2026"; users must create their own client ID — [rclone Drive](https://rclone.org/drive/)
- rclone rc docs warn that even `config/create` can lead to command execution; the API must be authenticated and not exposed publicly — [rclone rc](https://rclone.org/rc/)

### Inferences
- **[POC]** Write a tiny own `StorageSink` interface and implement the local adapter with plain `pathlib` (or `fsspec.LocalFileSystem`). Using fsspec behind the adapter means S3/GCS/Azure later is mostly a URL/protocol change (`file://` → `s3://`/`gs://`/`abfs://`).
- **[Prod]** Do not depend on fsspec's gdrive implementations for production Drive uploads given their alpha/beta status; write a dedicated Drive adapter on the official `google-api-python-client`, or run rclone as a sidecar (with your own OAuth client ID, auth on the rc port).
- libcloud is viable but its maintainer call is a risk signal; fsspec has broader momentum in the Python data ecosystem.
- unstorage is a fit for metadata/kv, not for binary image blobs; in a Node stack FlyDrive is the file-side equivalent.

### Gaps
- Could not confirm the exact latest fsspec core version/date or the current commit activity of `fsspec/gdrivefs` vs `gdrive-fsspec` from primary sources.
- Did not verify whether FlyDrive has a community Azure or Google Drive driver.

## 2. Blob vs metadata split, and why images should not go into Firestore

### Takeaway
Keep bytes in object storage (local folder → Firebase Storage/GCS/S3) and keep searchable metadata plus a pointer (path/URI/hash) in a database (SQLite → Firestore or Postgres). Firestore caps a document at 1 MiB and a field at just under 1 MiB, so typical generated images (often >1 MB as PNG) cannot reliably fit, and it is not built for binary payloads. Note Firebase Storage now requires the Blaze plan.

### Cited Findings
- Firestore maximum document size is 1 MiB (1,048,576 bytes); maximum field value size is 1 MiB − 89 bytes (1,048,487 bytes) — [Firestore quotas and limits](https://docs.cloud.google.com/firestore/quotas)
- Documents in subcollections do not count towards the parent document's 1 MiB limit — [Firestore storage size](https://firebase.google.com/docs/firestore/storage-size)
- Community guidance: store images in Cloud Storage and keep the path/URL in Firestore; update a field such as `lastUpdated` after writing to Storage to notify realtime listeners — [Stack Overflow archive: firestore with data higher than 1mb](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/70085745/firestore-with-data-higher-than-1mb) (community, not official)
- Cloud Storage for Firebase stores files in a Google Cloud Storage bucket, accessible "through both Firebase and Google Cloud"; server code uses the Admin SDK / Google Cloud Storage APIs; client access is governed by Firebase Security Rules tied to Firebase Auth — [Cloud Storage for Firebase](https://firebase.google.com/docs/storage)
- Cloud Storage for Firebase, including default buckets, now requires the pay-as-you-go Blaze plan; without it you cannot provision a new default bucket and lose read/write access to existing ones; `*.appspot.com` buckets keep their no-cost usage level on Blaze; new default buckets are named `PROJECT_ID.firebasestorage.app` — [Firebase FAQ on Sept 2024 storage changes](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
- Enforcement date conflict: the FAQ (some localized versions) gives 3 Feb 2026, while a REST reference page says 1 Oct 2025 — [Firebase FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024); [projects.defaultBucket REST ref](https://firebase.google.com/docs/reference/rest/storage/rest/v1alpha/projects.defaultBucket) — either way, the requirement is in force as of December 2026.

### Inferences
- **[POC]** `outputs/` folder for bytes + a single SQLite file (`assets` table: id/sha256, path, mime, width, height, bytes, created_at, generator, model, prompt, params JSON, parent_id, status). SQLite needs no server and is easy to migrate.
- **[Prod]** Firebase Storage/GCS (or S3/Azure) for bytes; Firestore for app-facing realtime metadata, or Postgres if you need relational queries/joins/full-text. Store a backend-neutral URI (`gs://bucket/key`, `s3://…`, `file://…`) plus sha256 in metadata so the metadata store never depends on one blob backend.
- Because Firebase Storage is just a GCS bucket, a `gcsfs`/GCS adapter covers both "Firebase Storage" and "GCS" targets server-side.
- Treat metadata and blob writes as two steps: write blob first, then metadata row (status `stored`); a periodic sweep can find orphans. There is no cross-service transaction.

### Gaps
- Did not find official Firebase text explicitly stating "do not store images in Firestore"; the recommendation rests on the documented size caps and community guidance.
- Current Firestore/Storage pricing numbers were not gathered.

## 3. Content-addressed storage, folder layouts, sidecar JSON, PNG-embedded metadata, C2PA

### Takeaway
Name files by SHA-256 of their bytes with a git-style fan-out (`ab/cdef….png`) to get free deduplication, integrity checks and backend-neutral keys; keep a sidecar JSON (and DB row) as the source of truth; additionally embed prompt/params in PNG text chunks for portability (as ComfyUI and A1111 do), knowing re-encoding strips them. C2PA (c2pa-python) is the standard for signed provenance and is optional for a POC.

### Cited Findings
- Git stores each object "named with the SHA-1 checksum of the content and its header. The subdirectory is named with the first 2 characters of the SHA-1, and the filename is the remaining 38 characters" (e.g. `.git/objects/bd/9dbf5a…`) — [Pro Git: Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
- ComfyUI writes PNG text entries with keys `prompt` (execution-oriented API graph) and `workflow` (UI graph used to rebuild the canvas); metadata saving can be disabled (Desktop setting / `--disable-metadata` launch flag) — [ComfyUI workflow metadata docs](https://docs.comfy.org/development/api-development/workflow-metadata)
- A1111 stores generation info in a PNG text field named `parameters` (third-party parser sources, not the A1111 source itself) — [ComfyUI Prompt Reader node](https://www.github.com/receyuki/comfyui-prompt-reader-node); [image-evaluation-tool metadata_extractor](https://huggingface.co/spaces/VOIDER/image-evaluation-tool/blob/main/utils/metadata_extractor.py)
- Community tools write A1111-format metadata into ComfyUI outputs for compatibility with Civitai/SD Prompt Reader; ComfyUI-Image-Saver writes metadata into EXIF for JPEG/WebP — [ComfyUI Prompt Reader node](https://www.github.com/receyuki/comfyui-prompt-reader-node); [DeepWiki: ComfyUI-Image-Saver format-specific embedding](https://deepwiki.com/alexopus/ComfyUI-Image-Saver/3.3-format-specific-metadata-embedding-(png-jpeg-webp))
- c2pa-python (official CAI bindings over c2pa-rs) reads and validates C2PA manifests and adds signed manifests; Python 3.10+; API changed completely at 0.4.0; recent versions around 0.27.x; docs show adding a "Do Not Train" assertion — [c2pa-python GitHub](https://github.com/contentauth/c2pa-python); [CAI open-source docs](https://opensource.contentauthenticity.org/docs/c2pa-python/); [Socket listing 0.27.1](https://socket.dev/pypi/package/c2pa-python/overview/0.27.1)
- Google released Credentio, an open-source C++ C2PA library currently focused on validation — [Google Developers Blog](https://developers.googleblog.com/en/introducing-credentio-open-source-c-library-for-c2pa-content-credentials-from-google/)

### Inferences
- Suggested layout **[POC]**: `store/blobs/sha256/ab/cd/abcd…ef.png` + `store/blobs/sha256/ab/cd/abcd…ef.json` (sidecar) + `store/index.sqlite`. Optionally a human-browsable view `store/by-date/2026-12-10/<run_id>/<n>.png` as symlinks or DB queries instead of copies (Windows symlinks need privileges; prefer DB views).
- The same hash key works as an object key in S3/GCS/Azure (`sha256/ab/cd/<hash>.png`), so moving backends needs no renaming. Before upload, `exists(key)` makes saves idempotent and retry-safe.
- Hash the final encoded bytes (after metadata embedding), otherwise the stored file's hash will not match its name. Alternatively hash pixels and keep a separate file hash; simplest is final-bytes.
- PNG text chunks: Pillow's `PngImagePlugin.PngInfo` (`add_text`) is the usual way to write them in Python (from general knowledge; not fetched in this session). Embedded metadata is a convenience copy; the DB/sidecar is the source of truth since many apps and platforms strip chunks.
- **[Prod]** Add C2PA signing when outputs are published publicly or when AI-disclosure requirements apply; it needs a signing certificate and key management, which is overkill for a local POC.

### Gaps
- Did not fetch the PNG specification text for tEXt/iTXt/zTXt chunk rules (e.g. Latin-1 vs UTF-8 iTXt for non-English prompts).
- No authoritative source found on which major platforms preserve or strip PNG text chunks or C2PA manifests in 2026.

## 4. Google Drive API limitations for programmatic use

### Takeaway
Drive works as a "human-friendly export target" but is a poor primary blob store: standalone service accounts have no storage quota and cannot own files (so you need a Workspace shared drive or user OAuth / domain-wide delegation), personal @gmail accounts cannot create shared drives, there is a 750 GB/day upload cap, per-minute quota units, and new Standard/Scaled-tier quota rules with billing take effect 1 April 2027.

### Cited Findings
- "Service accounts don't have storage quota and can't own files"; they must upload into shared drives or use OAuth 2.0 on behalf of a user — [Drive API shared drives overview](https://developers.google.com/workspace/drive/api/guides/about-shareddrives)
- Shared-drive files belong to the organization and count against its pooled storage; "Personal Google Accounts (@gmail.com) cannot create shared drives" (they can be members if external sharing is allowed) — [Drive API shared drives overview](https://developers.google.com/workspace/drive/api/guides/about-shareddrives)
- Search summaries report that saving to a service account's My Drive returns 403 and recommend `supportsAllDrives=true` with a shared drive or domain-wide delegation — [Drive API usage limits](https://developers.google.com/workspace/drive/api/guides/limits) (search-snippet level; the fetched page did not itself mention service accounts)
- Quotas: 1,000,000 quota units per minute per project; 325,000 per minute per user per project; per-method costs: read 5, list 100, edit 50, download 200; exceeding returns 403 "User rate limit exceeded" or 429 — retry with exponential backoff — [Drive API usage limits](https://developers.google.com/workspace/drive/api/guides/limits)
- 750 GB/day upload (and copy) cap across My Drive and shared drives; max upload file size 5 TB — [Drive API usage limits](https://developers.google.com/workspace/drive/api/guides/limits)
- Timeline: updated quotas took effect 1 May 2026; from 24 Nov 2026 projects can't request more quota without Scaled Tier enrollment or an internal-use attestation; 1 Feb 2027 MCP requirement enforcement begins for external AI agents accessing Workspace data; 1 Apr 2027 Standard Tier limits and Scaled Tier billing apply to all projects, with Drive API charges beyond daily no-charge allowances — [Drive API usage limits](https://developers.google.com/workspace/drive/api/guides/limits)
- An older limits page lists 12,000 queries per 60 s per user, conflicting with the quota-unit model above — [older Drive limits page](https://developers.google.com/drive/api/v3/limits); vs [current limits](https://developers.google.com/workspace/drive/api/guides/limits)

### Inferences
- **[POC]** If the owner wants Drive, use user OAuth (installed-app flow) into their own My Drive, or rclone with their own client ID. Service accounts only make sense with a Workspace shared drive.
- **[Prod]** Use object storage as the primary store and treat Drive as an optional "sync/export" sink fed from the same event (see section 6). Wrap Drive calls with backoff on 403/429.
- Drive file IDs (not paths) are the stable handle; the Drive adapter should map content hash → Drive file ID in the metadata DB, and use Drive's `appProperties` or file description to stash the hash for dedup lookups (design suggestion, not verified against docs here).

### Gaps
- Exact shared-drive item/folder limits were linked but not listed on the fetched page.
- Did not verify Standard vs Scaled tier numeric limits for the plain Drive REST API beyond the billing-bucket allowances.

## 5. Interface design: StorageSink protocol, registry/plugins selected by config, hexagonal architecture

### Takeaway
Model storage as a driven port in a ports-and-adapters design: the generator core depends only on a small `StorageSink` (and separate `MetadataStore`) interface; adapters (local, GCS/Firebase, S3, Azure, Drive) implement it and are chosen by config via a simple name→factory registry. Use Python `importlib.metadata` entry points (or pluggy) only when third parties need to add adapters without editing your code.

### Cited Findings
- Ports and adapters: Cockburn renamed the pattern "Ports and adapters" in 2005; the application talks through ports to the outside, adapters sit between actors and the app; Cockburn and Garrido de Paz published a book on it in April 2024 — [Wikipedia: Hexagonal architecture](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software))
- For driven ports, tests don't need a real database: use faster in-memory implementations — [GHGA hexkit: Hexagonal Architecture](https://ghga-de.github.io/hexkit/arch_concepts/hexagonal_arch)
- Cockburn's code-oriented hexagonal architecture draft book — [alistaircockburn.com PDF](https://alistaircockburn.com/code%20hexarch%20book%20v0.9a.pdf)
- Plugin discovery: packages declare entry points in `pyproject.toml` under a named group; hosts discover them with `importlib.metadata.entry_points(group=...)` — [Python Packaging Guide: Creating and discovering plugins](https://packaging.python.org/guides/creating-and-discovering-plugins/); [Entry points specification](https://packaging.python.org/specifications/entry-points/)
- pluggy (extracted from pytest) provides `PluginManager`, `HookspecMarker`/`HookimplMarker`, and `load_setuptools_entrypoints` built on `importlib.metadata`; entry points are optional — [Eli Bendersky, Plugins case study: pluggy (2026)](https://eli.thegreenplace.net/2026/plugins-case-study-pluggy/)
- OpenStack's stevedore is another entry-point plugin manager with 2026 releases — [stevedore 2026.2 docs](https://docs.openstack.org/stevedore/2026.2/user/tutorial/creating_plugins.html)

### Inferences
Suggested shape (Python, `typing.Protocol`):

```python
class StorageSink(Protocol):
    def save(self, data: bytes, *, key: str, content_type: str, metadata: dict) -> StoredObject: ...
    def exists(self, key: str) -> bool: ...
    def open(self, key: str) -> BinaryIO: ...
    def get_url(self, key: str, *, expires_in: int | None = None) -> str: ...  # file://, signed https, Drive webViewLink
    def list(self, prefix: str = "") -> Iterator[StoredObject]: ...
    def delete(self, key: str) -> None: ...

class MetadataStore(Protocol):
    def record(self, asset: AssetRecord) -> None: ...
    def get(self, asset_id: str) -> AssetRecord | None: ...
    def query(self, **filters) -> list[AssetRecord]: ...
```

- Keep blob and metadata as two ports so you can mix (e.g. GCS + Postgres, local + Firestore).
- `StoredObject` returns a backend-neutral URI + size + sha256 + backend-specific id (Drive file id).
- **[POC]** A plain dict registry `SINKS = {"local": LocalSink, "gcs": GcsSink, ...}` and a config entry `storage: {backend: local, root: ./store}` is enough; add a `FanOutSink` (save to several sinks) and an `InMemorySink` for tests.
- **[Prod]** Move to entry points (group e.g. `contentengine.storage`) when adapters live in separate packages with their own heavy dependencies (google-api-python-client, boto3, azure-storage-blob), so installing the core doesn't pull every cloud SDK. pluggy is worth it only if you need hooks with multiple implementations called in order (e.g. `on_asset_saved` handlers), not just adapter selection.
- A shared contract test suite run against every adapter (local, in-memory, and cloud via emulators like the Firebase Emulator / MinIO / Azurite) keeps adapters interchangeable.

### Gaps
- Did not fetch the Cosmic Python ("Architecture Patterns with Python") book online text to cite its repository/unit-of-work patterns directly.
- No primary pluggy documentation was fetched (only a 2026 case-study blog).

## 6. Decoupling generate → store: in-process pipeline vs RQ/Celery/Huey vs Temporal/Prefect

### Takeaway
For a POC, an in-process pipeline (generate → save locally → record metadata, with an in-process event/callback list or `asyncio.Queue`) is enough. Add a Redis-backed queue (RQ/Huey, or Celery if routing/priorities are needed) when uploads to remote sinks must happen asynchronously with retries; move to a durable workflow engine (Temporal) only for long multi-step jobs that must survive crashes; Prefect suits data/orchestration-style pipelines.

### Cited Findings
- RQ: simple, Redis-only, fewer features, no built-in scheduling, fits small projects already using Redis — [Judoscale: Choosing the right Python task queue](https://judoscale.com/blog/choose-python-task-queue); [DEV: Celery vs RQ vs Dramatiq vs arq 2026](https://dev.to/datanestdigital/background-jobs-in-python-celery-vs-rq-vs-dramatiq-vs-arq-2026-decision-guide-37m6)
- Celery: more features (routing, priorities, periodic scheduler) at the cost of complexity — [Judoscale](https://judoscale.com/blog/choose-python-task-queue); [Encore: Celery alternatives (Oct 2026)](https://encore.dev/articles/celery-alternatives)
- Huey: "for small projects where you don't want the overhead of Celery"; retries, delays, locking; not designed for large distributed fleets — [index.dev: Celery vs Dramatiq vs Huey](https://www.index.dev/skill-vs-skill/celery-vs-dramatiq-vs-huey); [Markaicode: Huey alternatives](https://markaicode.com/alternatives/huey-alternatives/)
- Temporal: choose it for long multi-step work that must survive crashes / where failure order matters — [DEV: Celery vs Temporal vs native FastAPI](https://dev.to/uaslimcreate/task-queues-in-production-celery-vs-temporal-vs-native-fastapi-16hl); [Encore](https://encore.dev/articles/celery-alternatives)
- Prefect: originally an ETL platform; orchestration is first-class (community opinion) — [r/django thread via redlib](https://redlib.hbubli.cc/r/django/comments/1ivu6ep/django_background_task_library_comparison)
- Note: these comparison sources are third-party blogs of mixed quality; treat as directional.

### Inferences
- **[POC]** `Pipeline = [generate, embed_metadata, hash, save(local), record(sqlite), emit("asset_saved")]`, synchronous, with listeners for optional extra sinks. Idempotent `save` (content-hash key + `exists`) makes later retries safe without a queue.
- **[POC+]** If remote uploads slow generation, put them on a background thread pool or a SQLite-backed "outbox" table (status `pending_upload`) drained by a worker — no Redis needed, survives restarts.
- **[Prod]** Outbox → RQ/Huey/Celery workers (or a cloud queue such as Pub/Sub/SQS) per sink; Temporal when a job becomes generate → review → upscale → publish with human steps and long waits.
- Because generation (GPU) and storage (network) have very different speeds and failure modes, the outbox pattern is the key seam that lets the same `StorageSink` adapters run either inline or in workers.

### Gaps
- No official benchmarks or primary docs fetched for RQ, Huey, Temporal or Prefect in this session; Temporal/Prefect positioning rests on secondary sources.
- Did not research cloud-native queues (Pub/Sub, SQS, Cloud Tasks) or Firebase Cloud Functions storage triggers as alternatives.
