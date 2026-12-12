"""Telugu text to speech with AI4Bharat Indic Parler-TTS (Apache-2.0), run by tools/record-voices.mjs --te.
Never part of the site.

Usage: python parler_tts_te.py jobs.json
jobs.json: {"voice": "Lalitha", "jobs": [{"text": "...", "out": "path/to/clip.mp3", "file": "site/path.mp3"}],
            "progress": "path/to/voice-progress.json", "startedAt": <ms>, "model": "Indic-Parler-TTS"}
Writes jobs.json.out.json: {out path: seconds}. While it runs it keeps the progress file up to date
(which clip and sentence it is on, and every clip finished so far) for the voice dashboard (?voice).

The text is Telugu script, one paragraph per line. Each sentence is generated on its own (the
model drifts on long inputs), with a short pause between sentences and a longer one between
paragraphs. The speaker is named in the description so every sentence keeps the same voice, and
the seed is fixed so re-running the same text gives the same recording. Output is mono MP3.
"""
import json
import os
import re
import sys
import time
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer

MODEL = "ai4bharat/indic-parler-tts"
TARGET_RMS = 0.05  # measured loudness of the English lesson clips
DESCRIPTION = (
    "{voice} speaks Telugu at a moderate pace with a clear, warm and friendly tone, like a patient teacher. "
    "The recording is of very high quality, with very clear audio, the speaker's voice sounding clear and very close up, "
    "and no background noise."
)


def tighten(clip: np.ndarray, rate: int, longest: float = 0.5) -> np.ndarray:
    """Shorten every silence longer than `longest` seconds to that length. The model often leaves a
    second or two of silence after a sentence, which sounds like the narrator lost their place."""
    hop = int(rate * 0.02)
    frames = len(clip) // hop
    if not frames:
        return clip
    loud = np.sqrt(np.mean(clip[: frames * hop].reshape(frames, hop) ** 2, axis=1)) > 0.006
    keep = np.ones(len(clip), dtype=bool)
    limit = int(longest / 0.02)
    run = 0
    for i, voiced in enumerate(loud):
        run = 0 if voiced else run + 1
        if run > limit:
            keep[i * hop : (i + 1) * hop] = False
    return clip[keep]


def sentences(paragraph: str) -> list[str]:
    """Split a paragraph after . ? ! so each piece is one sentence (kept with its stop)."""
    return [s.strip() for s in re.split(r"(?<=[.?!])\s+", paragraph) if s.strip()]


class Progress:
    """The live state of this run, written to a small JSON file the voice dashboard reads."""

    def __init__(self, spec: dict) -> None:
        self.path = spec.get("progress")
        self.state = {
            "phase": "loading",
            "model": spec.get("model", "Indic-Parler-TTS"),
            "voice": spec.get("voice", "Lalitha"),
            "startedAt": spec.get("startedAt", int(time.time() * 1000)),
            "total": len(spec["jobs"]),
            "done": 0,
            "queue": [job.get("file", job["out"]) for job in spec["jobs"]],
            # How many sentences each clip has, so the dashboard can estimate time left by sentence.
            "plan": {job.get("file", job["out"]): sum(len(sentences(p)) for p in job["text"].split("\n") if p.strip()) for job in spec["jobs"]},
            "current": None,
            "finished": [],
        }
        self.write()

    def update(self, **changes) -> None:
        self.state.update(changes)
        self.write()

    def write(self) -> None:
        if not self.path:
            return
        self.state["updatedAt"] = int(time.time() * 1000)
        tmp = self.path + ".tmp"
        # Windows refuses the swap while something (the dashboard, the dev server) is reading the
        # file. Try a few times, then skip this update: progress is a nicety and must never stop
        # a recording.
        for attempt in range(5):
            try:
                Path(tmp).write_text(json.dumps(self.state, ensure_ascii=False), encoding="utf-8")
                os.replace(tmp, self.path)  # never a half-written file
                return
            except OSError:
                time.sleep(0.05 * (attempt + 1))


def main() -> None:
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    voice = spec.get("voice", "Lalitha")
    progress = Progress(spec)
    model = ParlerTTSForConditionalGeneration.from_pretrained(MODEL)
    model.eval()
    tokenizer = AutoTokenizer.from_pretrained(MODEL)
    description_tokenizer = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    rate = model.config.sampling_rate
    short_pause = np.zeros(int(rate * 0.25), dtype=np.float32)  # between sentences
    long_pause = np.zeros(int(rate * 0.5), dtype=np.float32)  # between paragraphs
    described = description_tokenizer(DESCRIPTION.format(voice=voice), return_tensors="pt")

    results = {}
    for job in spec["jobs"]:
        pieces = []
        began = time.time()
        paragraphs = [p for p in job["text"].split("\n") if p.strip()]
        total = sum(len(sentences(p)) for p in paragraphs)
        count = 0
        for paragraph in paragraphs:
            for sentence in sentences(paragraph):
                count += 1
                current = {"file": job.get("file", job["out"]), "sentence": count, "sentences": total, "text": sentence, "began": int(began * 1000)}
                progress.update(phase="recording", current=current)
                torch.manual_seed(0)
                prompt = tokenizer(sentence, return_tensors="pt")
                with torch.no_grad():
                    audio = model.generate(
                        input_ids=described.input_ids,
                        attention_mask=described.attention_mask,
                        prompt_input_ids=prompt.input_ids,
                        prompt_attention_mask=prompt.attention_mask,
                    )
                pieces += [audio.cpu().numpy().squeeze().astype(np.float32), short_pause]
            pieces.append(long_pause)
        clip = tighten(np.concatenate(pieces), rate) if pieces else long_pause
        # As loud as the English (Kokoro) clips, so switching language never jumps the volume;
        # capped so the loudest moment never clips.
        rms = float(np.sqrt(np.mean(clip**2))) or 1.0
        peak = float(np.max(np.abs(clip))) or 1.0
        clip = clip * min(TARGET_RMS / rms, 0.95 / peak)
        out = Path(job["out"])
        out.parent.mkdir(parents=True, exist_ok=True)
        sf.write(str(out), clip, rate, format="MP3")
        results[job["out"]] = round(len(clip) / rate, 2)
        finished = {"file": job.get("file", job["out"]), "seconds": results[job["out"]], "took": round(time.time() - began, 1)}
        progress.update(done=progress.state["done"] + 1, current=None, finished=progress.state["finished"] + [finished])
        print(f"wrote {out} ({len(clip) / rate:.1f} s)", flush=True)
    progress.update(phase="writing")
    Path(sys.argv[1] + ".out.json").write_text(json.dumps(results), encoding="utf-8")


def report_failure(spec_path: str, err: BaseException) -> None:
    """Put the error in the progress file, so the voice dashboard can show what went wrong."""
    try:
        spec = json.loads(Path(spec_path).read_text(encoding="utf-8"))
        path = spec.get("progress")
        if not path:
            return
        state = json.loads(Path(path).read_text(encoding="utf-8")) if Path(path).exists() else {}
        state.update(phase="failed", error=f"{type(err).__name__}: {err}", finishedAt=int(time.time() * 1000), updatedAt=int(time.time() * 1000))
        Path(path).write_text(json.dumps(state, ensure_ascii=False), encoding="utf-8")
    except Exception:  # reporting must never hide the real error
        pass


if __name__ == "__main__":
    try:
        main()
    except BaseException as error:
        report_failure(sys.argv[1], error)
        raise
