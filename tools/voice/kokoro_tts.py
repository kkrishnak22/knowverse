"""Text to speech with Kokoro-82M (Apache-2.0), run by tools/record-voices.mjs. Never part of the site.

Usage: python kokoro_tts.py jobs.json
jobs.json: {"voice": "af_heart", "speed": 1.0, "jobs": [{"text": "...", "out": "path/to/clip.mp3"}]}
Writes jobs.json.out.json: {out path: seconds}.

Each line of a job's text is a paragraph; a short pause separates paragraphs. Output is mono
24 kHz MP3 (plays in every browser).
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

RATE = 24000
PAUSE = np.zeros(int(RATE * 0.35), dtype=np.float32)  # between paragraphs


def main() -> None:
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    voice = spec.get("voice", "af_heart")
    speed = float(spec.get("speed", 1.0))
    pipeline = KPipeline(lang_code=voice[0], repo_id="hexgrad/Kokoro-82M")
    results = {}
    for job in spec["jobs"]:
        pieces = []
        for paragraph in [p for p in job["text"].split("\n") if p.strip()]:
            for result in pipeline(paragraph, voice=voice, speed=speed):
                audio = result.audio
                if audio is not None:
                    pieces.append(audio.detach().cpu().numpy() if hasattr(audio, "detach") else np.asarray(audio))
            pieces.append(PAUSE)
        clip = np.concatenate(pieces) if pieces else PAUSE
        out = Path(job["out"])
        out.parent.mkdir(parents=True, exist_ok=True)
        sf.write(str(out), clip, RATE, format="MP3")
        results[job["out"]] = round(len(clip) / RATE, 2)
        print(f"wrote {out} ({len(clip) / RATE:.1f} s)", flush=True)
    # Clip lengths, for players that time things to the voice (the rover game's Explain).
    Path(sys.argv[1] + ".out.json").write_text(json.dumps(results), encoding="utf-8")


if __name__ == "__main__":
    main()
