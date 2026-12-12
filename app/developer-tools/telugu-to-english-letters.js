// Telugu script → English letters, roughly as Telugish spells it (ప్రోగ్రామ్ → prograam, నొక్కు → nokku),
// so someone who cannot read Telugu script can follow what the voice is saying (voice dashboard).
// It is a reading aid, not a scholarly transliteration: long e/o are written e/o, long i/u ee/oo.

const VOWELS = { 'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo', 'ఋ': 'ru', 'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au' };
const SIGNS = { 'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au' };
const CONSONANTS = {
  'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'ng', 'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'ny',
  'ట': 't', 'ఠ': 'th', 'డ': 'd', 'ఢ': 'dh', 'ణ': 'n', 'త': 't', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
  'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm', 'య': 'y', 'ర': 'r', 'ఱ': 'r', 'ల': 'l', 'ళ': 'l',
  'వ': 'v', 'శ': 'sh', 'ష': 'sh', 'స': 's', 'హ': 'h', 'ౘ': 'ts', 'ౙ': 'dz',
};
const VIRAMA = '్';
const ANUSVARA = 'ం';
const JOINERS = new Set([String.fromCharCode(0x200c), String.fromCharCode(0x200d)]); // they only shape the script
const SPOT = '#'; // where a ం was, until we know the sound after it (Telugu text never contains #)

/** Telugu text in English letters; anything that is not Telugu passes through unchanged. */
export function teluguToLatin(text) {
  let out = '';
  let open = false; // the last consonant still carries its built-in "a"
  for (const ch of String(text).replaceAll(SPOT, ' ')) {
    if (CONSONANTS[ch]) {
      if (open) out += 'a';
      out += CONSONANTS[ch];
      open = true;
      continue;
    }
    if (ch === VIRAMA) {
      open = false;
      continue;
    }
    if (SIGNS[ch]) {
      out += SIGNS[ch];
      open = false;
      continue;
    }
    if (JOINERS.has(ch)) continue;
    if (open) out += 'a';
    open = false;
    if (ch === ANUSVARA) out += SPOT;
    else if (ch === 'ః') out += 'h';
    else if (ch === 'ఁ') out += 'n';
    else out += VOWELS[ch] || ch;
  }
  if (open) out += 'a';
  // ం sounds n before most consonants (అంటే → ante), and m before p, b, m or at a word's end (ఏం → em).
  return out.replace(/#(?=[kgcjtdnshlrvy])/g, 'n').replaceAll(SPOT, 'm');
}
