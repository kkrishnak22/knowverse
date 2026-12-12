"""Builds the Telugu word list the spelling check uses (.telugu-words/wikipedia-words.tsv, not in git):
downloads Telugu Wikipedia (wikimedia/wikipedia, 20231101.te, two files, about 215 MB, CC-BY-SA), counts its
Telugu-script words, keeps those seen 3 or more times, and deletes the download. Run once per computer:
  .venv-voice-te/Scripts/python.exe tools/telugu/build-the-telugu-word-list.py
"""
import sys, re, collections, shutil
from huggingface_hub import hf_hub_download
import pyarrow.parquet as pq
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
download, out = ROOT / ".telugu-words" / "download", ROOT / ".telugu-words" / "wikipedia-words.tsv"
out.parent.mkdir(exist_ok=True)
counts = collections.Counter()
word = re.compile(r'[\u0C00-\u0C7F\u200c]+')
for name in ['train-00000-of-00002.parquet', 'train-00001-of-00002.parquet']:
    path = hf_hub_download('wikimedia/wikipedia', f'20231101.te/{name}', repo_type='dataset', local_dir=download)
    table = pq.read_table(path, columns=['text'])
    for text in table.column('text').to_pylist():
        counts.update(w.replace('\u200c', '') for w in word.findall(text))
    print(name, 'done,', len(counts), 'different words so far', flush=True)
with open(out, 'w', encoding='utf8') as f:
    f.write('# Telugu-script words of Telugu Wikipedia (wikimedia/wikipedia 20231101.te, CC-BY-SA), seen 3+ times, with counts.\n')
    for w, n in counts.most_common():
        if n >= 3: f.write(f'{w}\t{n}\n')
shutil.rmtree(download)
print('kept', sum(1 for n in counts.values() if n >= 3), 'words; download removed')
