"""Records a played film's Telugish beats with Indic Tiny TTS Telugu (sulabhkatiyar/indic-tiny-tts-telugu,
female voice; the owner chose it on 2026-12-09), picks the best take of every sentence, and writes word
timings for the captions. `--model parler` still records with the older AI4Bharat Indic Parler-TTS (Lalitha).
The voice's settings (20 steps, temperature 0.5, speed 0.95) are the owner's pick by ear, not the model's
defaults (4, 0.667, 1.0): keep them.
Run from the project folder (first run downloads the checking model, about 380 MB):
  npm run film-voice -- <film name> --te [beat numbers] [--takes 3]
Why each step is here: docs/making-played-lessons.md, "Telugu voice".
  1. Each sentence is recorded on its own (the model drifts on long text), several times, with
     different seeds. Every take is kept in .voice-takes/ so a re-run only records what changed.
  2. A Telugu speech recogniser (swechatelangana/swecha-gonthuka-asr, used only here, never shipped)
     listens to every take. The take whose words come back closest to the script wins; between
     close takes, the one whose pace is nearest the voice's usual pace wins, so sentences flow.
  3. Silence the model leaves at either end is cut, and the sentences are joined with pauses of a
     set length (longer after a question), faded so no join clicks, then evened out.
  4. The same recogniser lines up the script's letters with the finished clip (forced alignment),
     which gives every word its start and end. Word n of `say` times word n of the caption.
Writes the film's voice/te/beat-N.mp3, beat-N.words.json and report.json (every take's score), in
app/lesson-blocks/played-film/films/<name>/.
"""
import argparse, hashlib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio
from even_out_voice import even_out
from film_beats import film_lines, voice_folder, TAKES

SPEAKER = "Lalitha"
DESCRIPTION = (f"{SPEAKER}'s voice is slightly expressive and animated, speaking Telugu at a moderate speed with a moderate pitch, "
               "warm and friendly, like a teacher explaining something to a friend. The recording is of very high quality, "
               "with very clear audio, the speaker's voice sounding clear and very close up, and no background noise.")
PAUSE_AFTER = {".": .32, "?": .40, ":": .22}
LISTEN_RATE = 16000


def sentences_of(text):
    """One piece per sentence, but a sentence under five words joins the next one: the model garbles
    very short text (beat 14's "Ippudu mee turn." came back 57-79% wrong on its own)."""
    pieces = []
    for sentence in [s for s in re.split(r"(?<=[.?:])\s+", text.strip()) if s]:
        if pieces and len(pieces[-1].split()) < 5:
            pieces[-1] = pieces[-1][:-1] + ", " + sentence
        else:
            pieces.append(sentence)
    return pieces


def letters_only(text):
    return re.sub(r"[^ఀ-౿ ]", "", text.replace("‌", "")).split()


class Voice:
    def __init__(self, speaker=SPEAKER):
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model = ParlerTTSForConditionalGeneration.from_pretrained("ai4bharat/indic-parler-tts").to(self.device).eval()
        self.read_text = AutoTokenizer.from_pretrained("ai4bharat/indic-parler-tts")
        desc = DESCRIPTION.replace(SPEAKER, speaker, 1) if speaker != SPEAKER else DESCRIPTION
        self.described = AutoTokenizer.from_pretrained(self.model.config.text_encoder._name_or_path)(desc, return_tensors="pt").to(self.device)
        self.rate = self.model.config.sampling_rate
        self.key_prefix = desc

    def say(self, sentence, seed):
        torch.manual_seed(seed)
        prompt = self.read_text(sentence, return_tensors="pt").to(self.device)
        with torch.no_grad():
            audio = self.model.generate(input_ids=self.described.input_ids, attention_mask=self.described.attention_mask,
                                        prompt_input_ids=prompt.input_ids, prompt_attention_mask=prompt.attention_mask)
        return audio.cpu().numpy().squeeze().astype(np.float32)


class TinyVoice:
    """Telugu TTS using sulabhkatiyar/indic-tiny-tts-telugu (runs on GPU when CUDA is available)."""
    REPO = "sulabhkatiyar/indic-tiny-tts-telugu"

    def __init__(self, speaker="female"):
        from huggingface_hub import snapshot_download
        folder = snapshot_download(self.REPO, ignore_patterns=["onnx/*"])
        if folder not in sys.path:
            sys.path.insert(0, folder)
        from indic_tiny_tts.infer import TinyTTS
        self.tts = TinyTTS.from_pretrained(folder, device="auto")
        self.tts.n_timesteps = 20
        self.tts.temperature = 0.5
        self.speaker = speaker
        self.speed = 0.95
        self.rate = self.tts.sample_rate
        self.key_prefix = f"{self.REPO}|{self.speaker}|steps=20|temp=0.5|speed=0.95"
        print(f"TinyTTS loaded on {self.tts.device} (voice={self.speaker}, steps=20, temp=0.5, speed=0.95)", flush=True)

    def say(self, sentence, seed):
        return self.tts.synthesize(sentence, voice=self.speaker, speed=self.speed, seed=seed)


class Listener:
    """Telugu speech recognition: what a take really says, and where each letter is spoken."""
    def __init__(self):
        from transformers import AutoModelForCTC, AutoProcessor
        name = "swechatelangana/swecha-gonthuka-asr"
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.processor = AutoProcessor.from_pretrained(name)
        self.model = AutoModelForCTC.from_pretrained(name).to(self.device).eval()
        self.letters = self.processor.tokenizer.get_vocab()
        self.space = self.letters.get("|", self.letters.get(" "))

    def scores(self, audio, rate):
        sound = torchaudio.functional.resample(torch.from_numpy(audio), rate, LISTEN_RATE)
        inputs = self.processor(sound.numpy(), sampling_rate=LISTEN_RATE, return_tensors="pt")
        with torch.no_grad():
            return torch.log_softmax(self.model(inputs.input_values.to(self.device)).logits, -1)[0].cpu()

    def heard(self, audio, rate):
        return self.processor.batch_decode(self.scores(audio, rate).argmax(-1)[None])[0]

    def word_times(self, audio, rate, words):
        """Start and end (seconds) of every word, by lining the script's letters up with the sound."""
        scores = self.scores(audio, rate)
        seconds_per_step = len(audio) / rate / scores.shape[0]
        blank = self.processor.tokenizer.pad_token_id
        tokens, owner = [], []
        for n, word in enumerate(words):
            if tokens and self.space is not None:
                tokens.append(self.space); owner.append(None)
            for letter in word:
                if letter in self.letters:
                    tokens.append(self.letters[letter]); owner.append(n)
        path, chances = torchaudio.functional.forced_align(scores[None], torch.tensor([tokens], dtype=torch.int32), blank=blank)
        spans = torchaudio.functional.merge_tokens(path[0], chances[0].exp(), blank=blank)
        times = [[None, None] for _ in words]
        for span, n in zip(spans, owner):
            if n is None:
                continue
            times[n][0] = span.start * seconds_per_step if times[n][0] is None else times[n][0]
            times[n][1] = span.end * seconds_per_step
        return times


def letters_wrong(heard, wanted):
    """How many letters differ (edit distance), as a share of the script's letters."""
    a, b = "".join(letters_only(heard)), "".join(letters_only(wanted))
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return row[-1] / max(1, len(b))


def without_edge_silence(audio, rate):
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    if not len(loud):
        return audio
    margin = int(rate * .04)
    return audio[max(0, loud[0] - margin): loud[-1] + margin]


def faded(audio, rate):
    edge = int(rate * .008)
    ramp = np.linspace(0, 1, edge, dtype=np.float32)
    audio = audio.copy(); audio[:edge] *= ramp; audio[-edge:] *= ramp[::-1]
    return audio


def best_take(voice, listener, sentence, takes, report):
    """Records (or reuses) every take of one sentence and returns the scored list."""
    scored = []
    for seed in range(takes):
        key = hashlib.sha1(f"{voice.key_prefix}|{sentence}|{seed}".encode()).hexdigest()[:16]
        path = TAKES / f"{key}.wav"
        if not path.exists():
            TAKES.mkdir(exist_ok=True)
            sf.write(path, without_edge_silence(voice.say(sentence, seed), voice.rate), voice.rate)
        audio, rate = sf.read(path, dtype="float32")
        heard = listener.heard(audio, rate)
        scored.append({"seed": seed, "file": path.name, "wrong": round(letters_wrong(heard, sentence), 3),
                       "letters_per_second": round(len("".join(letters_only(sentence))) / (len(audio) / rate), 2), "heard": heard})
        print(f"   take {seed}: {scored[-1]['wrong']:.0%} letters wrong, {scored[-1]['letters_per_second']} letters/s", flush=True)
    report.append({"sentence": sentence, "takes": scored})
    return scored


def pick(scored, usual_pace):
    """Fewest letters wrong wins; within 3 points of the best, the pace nearest the usual one wins."""
    best = min(t["wrong"] for t in scored)
    close = [t for t in scored if t["wrong"] <= best + .03]
    return min(close, key=lambda t: abs(np.log(t["letters_per_second"] / usual_pace)))


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("name")
    parser.add_argument("beats", nargs="*")
    parser.add_argument("--takes", type=int, default=3)
    parser.add_argument("--model", choices=["parler", "tiny", "sulabhkatiyar"], default="tiny")
    parser.add_argument("--voice", default=None)
    return parser.parse_args()


def main():
    args = parse_args()
    name, takes = args.name, args.takes
    lines_to_record = film_lines(name, "te", args.beats)
    if args.model in ("tiny", "sulabhkatiyar"):
        voice = TinyVoice(args.voice or "female")
    else:
        voice = Voice(args.voice or SPEAKER)
    listener = Listener()
    OUT = voice_folder(name, "te")
    report_path = OUT / "report.json"
    report = json.loads(report_path.read_text(encoding="utf-8")) if report_path.exists() else {}
    for stem, beat in lines_to_record:
        print(stem, flush=True)
        lines, chosen = [], []
        for sentence in sentences_of(beat["say"]):
            scored = best_take(voice, listener, sentence, takes, lines)
            chosen.append((sentence, scored))
        paces = [t["letters_per_second"] for _, s in chosen for t in s if t["wrong"] < .2] or [12.0]
        usual_pace = float(np.median(paces))
        pieces = [np.zeros(int(voice.rate * .2), dtype=np.float32)]
        for (sentence, scored), line in zip(chosen, lines):
            take = pick(scored, usual_pace)
            line["picked"] = take["seed"]
            audio, _ = sf.read(TAKES / take["file"], dtype="float32")
            pieces += [faded(audio, voice.rate), np.zeros(int(voice.rate * PAUSE_AFTER.get(sentence[-1], .28)), dtype=np.float32)]
        clip = even_out(np.concatenate(pieces), voice.rate)
        sf.write(OUT / f"{stem}.mp3", clip, voice.rate, format="MP3")
        say_words, caption_words = beat["say"].split(" "), beat["te"].split(" ")
        assert len(say_words) == len(caption_words), f"{stem}: say and te need the same stem of words"
        times = listener.word_times(clip, voice.rate, ["".join(letters_only(w)) for w in say_words])
        words = [{"w": caption, "s": round(s or 0, 3), "e": round(e or s or 0, 3), "space": True} for caption, (s, e) in zip(caption_words, times)]
        (OUT / f"{stem}.words.json").write_text(json.dumps({"seconds": round(len(clip) / voice.rate, 2), "words": words}, ensure_ascii=False), encoding="utf-8")
        report[stem] = lines
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"wrote {stem}.mp3 ({len(clip) / voice.rate:.1f} s)", flush=True)


if __name__ == "__main__":
    main()
