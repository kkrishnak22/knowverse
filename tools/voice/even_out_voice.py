"""Evens out a voice clip, shared by record-beats.py (English) and record-telugu.py (Telugu).
Quiet words (often the last word of a sentence) become as easy to hear as loud ones, then the whole
clip comes up to a comfortable level (about -18 dB): a gentle compressor plus a soft limiter."""
import numpy as np


def even_out(audio, rate):
    window = np.ones(int(rate * .03)) / int(rate * .03)
    level = np.sqrt(np.convolve(audio ** 2, window, "same")) + 1e-6
    level = np.convolve(level, np.ones(int(rate * .06)) / int(rate * .06), "same") + 1e-6
    floor = 10 ** (-42 / 20)   # quieter than this is silence: leave it alone
    gain = np.where(level > floor, (level / floor) ** (1 / 3 - 1), 1.0)
    out = audio * gain
    speech = out[level > floor]
    out *= 10 ** (-18 / 20) / (np.sqrt(np.mean(speech ** 2)) + 1e-9)
    return (.95 * np.tanh(out / .95)).astype(np.float32)
