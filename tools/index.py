#!/usr/bin/env python3
"""Makes src/assets/words.txt: where each Urdu word stands, for the topics that people add themselves. Run it after check.py.

  python3 tools/index.py DATA_FOLDER

Only numbers are kept, no text. The first line gives the places in order: the ayahs, then each book's checked hadith, then the checked duas
and adhkar. Then one line for each word: the word and its places, as differences written in base 36.
  - An ayah counts when at least two of six Urdu translations have the word.
  - A hadith counts when it is on the checked list and not long, and the word is really part of it: said twice or more, or
    said once in a short text. The chain of narrators at the start is not searched."""
import collections, json, os, re, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import ASSETS, BOOKS, load, VARIANT
import base64

TRANSLATIONS = 'fatehmuhammadja muhammadtaqiusm abulaalamaududi muhammadjunagar mahmoodulhassan muhammadtahirul'.split()
CHAIN = re.compile('بیان کیا کہ|نے کہا کہ|نے خبر دی کہ|روایت ہے کہ|سے روایت ہے|کہتے ہیں کہ|کہتی ہیں کہ')
MOST, MOST_AYAHS = 500, 1500


def words(s):
    s = re.sub('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]', '', re.sub('<[^>]*>', ' ', s or ''))
    for a, b in (('[أإٱ]', 'ا'), ('[ىيے]', 'ی'), ('ك', 'ک'), ('[ةۃەه]', 'ہ')): s = re.sub(a, b, s)
    return [w for w in re.findall('[\u0621-\u06d3\u06d5]+', s) if len(w) > 1]


def base36(n):
    out = ''
    while True:
        n, r = divmod(n, 36); out = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + out
        if not n: return out


def main(folder):
    D = load(folder); src = open(os.path.join(ASSETS, 'sources.js')).read(); at = re.search(r"QURAN_AT = '(\w{40})'", src)[1]
    js = open(os.path.join(ASSETS, 'checked.js')).read(); listed = json.loads(re.search(r'const CHECKED = (\{.*?\});', js, re.S)[1]); refs = json.loads(re.search(r'const DUA_REF = (\{.*?\n\});', js, re.S)[1])
    places = []; where = collections.defaultdict(list)                 # word -> [(how much of the text it is, place)]
    votes = collections.defaultdict(collections.Counter)
    for t in TRANSLATIONS:
        p = os.path.join(folder, f'urd-{t}.json')
        if not os.path.exists(p): urllib.request.urlretrieve(f'https://raw.githubusercontent.com/fawazahmed0/quran-api/{at}/editions/urd-{t}.json', p)
        for i, v in enumerate(json.load(open(p))['quran']):
            for w in set(words(v['text'])): votes[w][i] += 1
    ayahs = 6236
    for w, c in votes.items(): where[w] += [(c[i], i) for i in c if c[i] >= 2]
    quran = {w: sorted(l, reverse=True)[:MOST_AYAHS] for w, l in where.items()}; other = collections.defaultdict(list); n = ayahs; first = [f'quran:{ayahs}']
    for b in BOOKS:
        bits = base64.b64decode(listed[b]); hs = {h['hadithnumber']: h['text'] for h in D[f'urd-{b}.json']['hadiths']}; keep = [i for i in range(len(bits) * 8) if bits[i >> 3] >> (i & 7) & 1]
        for i in keep:
            t = hs[i]; note = t.find('امام ترمذی کہتے ہیں'); t = t[:note] if note > 40 else t; cut = max([m.end() for m in CHAIN.finditer(t[:600])], default=0) if len(t) > 150 else 0; body = words(t[cut:])
            if len(t) > 1200 or VARIANT.search(t): continue
            for w, k in collections.Counter(body).items():
                if k > 1 or len(body) <= 90: other[w].append((k / (len(body) + 25), n + i))
        first.append(f'{b}:{len(bits) * 8}'); n += len(bits) * 8
    for k, l in (('d', D['Duas.json']['duas']), ('a', D['Adhkar.json'])):
        for x in l:
            if k + str(x['id']) in refs:
                for w in set(words(x['translation_urdu'] + ' ' + x.get('when_ur', ''))): other[w].append((1, n + x['id']))
        first.append(f'{k}:200'); n += 200
    out = [' '.join(first)]; total = 0
    for w in sorted(set(quran) | set(other)):
        l = sorted([p for _, p in quran.get(w, [])] + [p for _, p in sorted(other.get(w, []), reverse=True)[:MOST]])
        if len(l) < 2: continue
        total += len(l); out.append(w + ' ' + ' '.join(base36(b - a) for a, b in zip([0] + l, l)))
    open(os.path.join(ASSETS, 'words.txt'), 'w').write('\n'.join(out)); print(len(out) - 1, 'words', total, 'places')


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
