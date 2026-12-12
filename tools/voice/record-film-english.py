"""Records a played film's English voice with Kokoro-82M (voice af_heart, the rover game's English
voice), one clip per beat, and writes each beat's word timings beside it for the captions.
Run it with:  npm run film-voice -- <film name> [beat numbers]
It writes app/lesson-blocks/played-film/films/<name>/voice/en/beat-N.mp3 and beat-N.words.json.
"""
import json, sys
import numpy as np, soundfile as sf
from even_out_voice import even_out
from film_beats import film_lines, voice_folder

RATE = 24000


def record_one_beat(pipeline, text):
    pieces, words, offset = [np.zeros(int(RATE * 0.25), dtype=np.float32)], [], 0.25
    for result in pipeline(text, voice="af_heart", speed=1.0):
        audio = result.audio.detach().cpu().numpy() if hasattr(result.audio, "detach") else np.asarray(result.audio)
        for token in result.tokens or []:
            if token.start_ts is None:
                continue
            words.append({"w": token.text, "s": round(offset + token.start_ts, 3), "e": round(offset + (token.end_ts or token.start_ts), 3), "space": bool(token.whitespace)})
        pieces.append(audio)
        offset += len(audio) / RATE
    return even_out(np.concatenate(pieces), RATE), words


def main():
    from kokoro import KPipeline
    name = sys.argv[1]
    out = voice_folder(name, "en")
    pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    for stem, beat in film_lines(name, "en", sys.argv[2:]):
        clip, words = record_one_beat(pipeline, beat["say"])
        sf.write(out / f"{stem}.mp3", clip, RATE, format="MP3")
        (out / f"{stem}.words.json").write_text(json.dumps({"seconds": round(len(clip) / RATE, 2), "words": words}), encoding="utf-8")
        print(f"wrote {stem}.mp3 ({len(clip) / RATE:.1f} s)", flush=True)


if __name__ == "__main__":
    main()
