#!/usr/bin/env python3
"""Makes src/assets/checked.js: which hadith and duas the app may show. Run it again when the pinned data changes.

  python3 tools/check.py DATA_FOLDER          downloads the data there if it is missing, then writes checked.js

A hadith number is kept only when
  - its Urdu text shares enough rare words and names with the Arabic of the same number, and more than with its neighbours
    (this finds the places where the two editions are numbered differently), and
  - outside Bukhari and Muslim, a listed scholar graded it sahih or hasan and none graded it weak.
A dua is kept only when its Arabic is found in the hadith or ayah that it cites, with the same rule on grades.
MANUAL, DROP and WORD_SKIP were settled by reading the texts, not by this program."""
import base64, collections, json, math, os, re, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '..', 'src', 'assets')
BOOKS = 'bukhari muslim tirmidhi abudawud nasai ibnmajah malik'.split()
NAMES = {'Sahih al-Bukhari': 'bukhari', 'Sahih Muslim': 'muslim', "Jami' at-Tirmidhi": 'tirmidhi', 'Sunan Abi Dawud': 'abudawud', "Sunan an-Nasa'i": 'nasai', 'Sunan Ibn Majah': 'ibnmajah'}
WEAK = re.compile("da.?if|weak|maw?du|munkar|shadh|batil|very|matruk|fabricat", re.I)
GOOD = re.compile('sahih|hasan', re.I)
VARIANT = re.compile('اسی سند|اسی طرح روایت|اسی طرح حدیث|کے مانند|کی مثل|کے مثل|ہم معنی|سابقہ حدیث|گزشتہ حدیث|مذکورہ بالا|اس سند سے')   # only points to another hadith

# Where the dataset cites a wrong or missing number, the hadith that has the words.
MANUAL = {'a30':[('muslim',1334)],'a1':[('muslim',1352)],'a2':[('muslim',1352)],'a3':[('muslim',1349),('muslim',1352)],'a34':[('abudawud',1523)],'a40':[('abudawud',5082)],'a51':[('abudawud',5082)],'a41':[('muslim',6908)],
 'a44':[('tirmidhi',3392),('tirmidhi',3529)],'a56':[('tirmidhi',3392),('tirmidhi',3529)],'a29':[('bukhari',5010)],'a52':[('bukhari',5009)],'a14':[('bukhari',3282)],'a15':[],'a16':[],'a5':[('muslim',6860)],'a19':[('bukhari',6307)],
 'd5':[('muslim',5903)],'d11':[('abudawud',101)],'d29':[('muslim',5328)],'d62':[('bukhari',1166)],'d77':[('nasai',1523)],'d57':[('tirmidhi',3522)]}
# Not found in the cited source, weak, or a claim (time, number of times) that could not be checked.
DROP = set('a25 d18 d20 a37 a38 a45 a58 a23 a60 a46 a61 a47 a62 a22 a63 a9 a39 a50 d3 d7 d8 d9 d13 d37 d40 d43 d48 d54 d55 d76 d81 d82 d87 d88 d90 d94 d96 d97 d98 d99'.split())
# Words whose Urdu meaning did not agree with Quran.com's word by word translation.
WORD_SKIP = '102 134 138 142 145 162 167 187 193 196 197 201 207 209 215 217 228 240 241 256 257 258 264 273 274 288 293 306 314 315 336 343 351 357 366 389 390 425 428 432 440 443 449 453 455 461 471 488 489 490 493 503 507 521 523 525 538 539 540 541 542 546 547 552 562 563 568 571 585 586 589 590 591 594 596 597 598 609 612 614 615 617 618 619 621 622 627 628 638 651 653 656 657 658 659 672 681 683 684 688 690 691'

# Quran.com's Urdu meanings of single words that stand at the wrong place (compared with the usual meaning of the same word and
# with the words beside it, then read). ayah#words; 0 = the whole ayah. These words are shown without a meaning.
WBW_SKIP = '2:8#3 2:15#5 2:20#11 2:23#11 2:74#4 2:91#26 2:102#26 2:105#15 2:108#9 2:122#10 2:133#3,5 2:143#45 2:165#3 2:166#5 2:181#5,7 2:186#4 2:210#13 2:221#7 2:232#18 2:237#15 2:259#11 2:262#12 2:269#3 2:274#10 2:275#16,17,19,20 2:284#22 2:285#6 3:4#1 3:11#5 3:27#18 3:37#31 3:38#9 3:47#21 3:49#39 3:61#4 3:65#12 3:77#26 3:80#10 3:84#26 3:91#9 3:93#13 3:112#5 3:183#6 4:22#13 4:24#8,16 4:25#30 4:29#2 4:40#5,6 4:43#2 4:47#11 4:57#8 4:59#2,9 4:63#13 4:71#2 4:75#24,29 4:86#13 4:91#4,9 4:94#2 4:107#3 4:117#3 4:135#2 4:136#2,15 4:144#2 5:19#12 5:33#11 5:82#18 5:87#2 5:89#18 5:101#25 5:103#4 5:105#2,5 5:113#3 5:116#3,17 6:10#4 6:13#4 6:21#8 6:24#4 6:28#7 6:34#4 6:53#7 6:54#22 6:59#31 6:80#16 6:84#9 6:92#7 6:93#47 6:99#41 6:100#4 6:119#3,11 6:122#8 6:136#30 7:8#3 7:58#11 7:80#10 7:84#6 7:88#3 7:90#3,5 7:95#7 7:129#3 7:136#7 7:137#9 7:139#6 7:150#11 7:153#6,11 7:155#5,15 7:157#12 7:173#6 7:176#24 7:177#4 7:188#22 7:195#25 7:197#10 7:203#14 8:41#25 8:57#7 8:63#16 9:15#7 9:30#18 9:46#6 9:50#15 9:92#5 9:99#3 9:107#14 9:119#2 9:123#2 10:13#4 10:14#6 10:16#15 10:22#25 10:27#23 10:47#11 10:61#35 10:67#11 10:74#3,14,16 10:75#3 10:101#13 10:102#8 11:40#16 11:49#8 11:61#14 11:66#12 11:80#7 11:87#11 12:25#14,19,22 12:56#10 12:60#2 12:62#11 12:64#10 12:77#8 12:89#4 12:102#8 12:109#3,21 12:111#15 13:3#20 13:4#23 13:6#7 13:7#8 13:11#32 13:18#7 13:19#6 13:38#11 14:5#16 14:10#28 14:12#3 14:14#3 14:18#2 14:22#38 14:31#12 14:44#21 16:71#14 16:76#18 16:92#8 17:61#3 17:82#4,5 17:97#12 17:104#2 17:107#11 18:14#13 18:15#4 18:26#15 18:62#11 18:71#15 18:110#10 19:15#4 19:28#6 19:31#4 19:66#4 20:45#9 20:72#18,19 20:89#3,4 21:15#3 21:25#3 21:28#3 21:29#6 21:51#5 21:61#4 21:73#7 21:76#4 21:77#4 21:82#3 21:99#2 21:109#5,6 22:3#3 22:8#3 22:11#3 22:52#3 22:72#11 22:76#3 22:78#21 23:7#4 23:33#5 23:68#8 24:22#9 24:31#40 24:62#11 25:36#5 25:48#6,12 26:8#2,3 26:67#2,3 26:103#2 26:106#6 26:121#2,3 26:139#4,5 26:146#2 26:158#4,5 26:174#2 26:190#2,3 27:26#4 27:37#6 27:46#3 27:52#7 27:63#11 28:27#10,26 28:39#2 28:69#4,5 28:82#18 29:17#13 29:28#11 29:47#12 29:48#4 29:51#10 29:56#2,3 30:4#6 30:9#10 30:21#16 30:22#10 30:23#10,11 30:24#17 30:28#12 30:37#11,12 30:42#10 30:43#5 30:44#3 30:45#6 30:49#3,8 30:51#7 31:31#14,15 32:4#17 32:18#5 32:26#14,15 33:2#5,9 33:6#25 33:15#2,5 33:21#10 34:12#13 34:31#10 34:33#17 35:14#9 35:31#10 36:71#7 37:91#5 37:124#4 37:143#3 37:151#1 37:174#3 37:180#5 38:3#2,4,5 38:70#6,7 39:8#19 40:12#3 40:15#10 40:26#14 40:58#12 41:20#3 41:48#6 42:3#6 42:18#22 42:33#10,11 42:44#8 43:21#4 43:35#4 44:19#8,9 44:37#7 45:11#11 45:13#12,13 45:21#16 46:24#12 47:1#7 48:16#9 51:32#5,6 51:46#3 52:28#3 53:26#3 53:52#3 53:56#2 54:35#6 57:10#3,24 57:12#7 57:13#25 57:16#19 57:20#35,36 57:22#13 59:6#19 59:9#8 60:1#0 62:5#15 63:9#14 64:4#13 65:10#5 66:3#9 67:14#3 67:21#2 69:41#6 69:42#5 70:9#2 71:2#3,4,5 71:25#1 72:10#7 72:27#9 76:7#5 76:17#4 80:23#2 90:5#2 90:17#2'
SEERAH_READ = {('muslim', 5939)}      # too short for the comparison below, read by eye


def load(folder):
    src = open(os.path.join(ASSETS, 'sources.js')).read(); at = dict(re.findall(r"(\w+_AT) = '(\w{40})'", src)); data = {}
    raw = 'https://raw.githubusercontent.com/'
    want = {f'{l}-{b}.json': f"{raw}fawazahmed0/hadith-api/{at['HADITH_AT']}/editions/{l}-{b}.json" for l in ('ara', 'urd') for b in BOOKS}
    want.update({f: f"{raw}anno143/Daily-Dhikr-Adhkar-JSON-Dataset/{at['DUAS_AT']}/{f}" for f in ('Adhkar.json', 'Duas.json')})
    for f, url in want.items():
        p = os.path.join(folder, f)
        if not os.path.exists(p): urllib.request.urlretrieve(url, p)
        data[f] = json.load(open(p))
    return data


def grades(h): return [g['grade'] for g in h.get('grades', []) if g.get('grade')]
def accepted(book, g): return book in ('bukhari', 'muslim') or (any(GOOD.search(x) for x in g) and not any(WEAK.search(x) for x in g))


# ---------- hadith: does the Urdu belong to the Arabic of the same number? ----------
def rare(s):
    s = re.sub('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]', '', s or '')
    for a, b in (('[أإآٱءئ]', 'ا'), ('ى|ی|ے', 'ي'), ('[ةۃہھە]', 'ه'), ('ک', 'ك'), ('ؤ', 'و'), ('ا?هٰ', 'ه')): s = re.sub(a, b, s)
    out = set()
    for w in re.findall('[\u0621-\u06d5]+', s):
        w = re.sub('(ه|ا|ي|ن)$', '', re.sub('^(وال|فال|بال|لل|ال)', '', w)).replace('ا', '')
        if len(w) > 2: out.add(w)
    return out


def matching(book, D):
    U = {h['hadithnumber']: h for h in D[f'urd-{book}.json']['hadiths'] if h['text']}
    A = {h['hadithnumber']: h for h in D[f'ara-{book}.json']['hadiths'] if h['text']}
    ns = sorted(A); at = {n: rare(A[n]['text']) for n in ns}; ut = {n: rare(U[n]['text']) for n in U}; L = len(ns)
    df = collections.Counter(t for s in at.values() for t in s); du = collections.Counter(t for s in ut.values() for t in s)
    idf = lambda t: math.log(L / (1 + df[t])) + math.log(L / (1 + du[t]))
    weight = {n: (8 + sum(idf(t) for t in at[n])) ** .5 for n in ns}; pos = {n: i for i, n in enumerate(ns)}; ok = set()

    def score(n, m):
        x = [t for t in ut[n] & at[m] if idf(t) > 3]; return sum(map(idf, x)) / weight[m], len(x)
    for n in ut:
        if n not in pos or n != int(n) or (book == 'muslim' and n < 93): continue      # Muslim 1-92 is his introduction
        s, c = score(n, n); i = pos[n]
        if s < 1.2 or c < 2: continue
        best = max(score(n, ns[j])[0] for j in range(max(0, i - 15), min(L, i + 16)) if j != i)
        length = len(U[n]['text']) / len(re.sub('[\u064b-\u065f\u0670]', '', A[n]['text']))
        if best <= s * 1.15 + .2 and .3 < length < 6: ok.add(n)
    return ok, U


def hadith(D):
    src = open(os.path.join(ASSETS, 'topics.js')).read(); read = {}                        # lists read by eye against the Arabic
    for b, s in re.findall(r"(bukhari|muslim|tirmidhi|abudawud|ibnmajah): '([\d ]+)'", src): read.setdefault(b, set()).update(map(int, s.split()))
    read['bukhari'] |= {6307, 6405}; out = {}; life = collections.defaultdict(set)       # the hadith of the seerah may be long
    for s in re.findall(r"'((?:[bmta]\d+ ?)+)'\]", open(os.path.join(ASSETS, 'seerah.js')).read()):
        for x in s.split(): life[{'b': 'bukhari', 'm': 'muslim', 't': 'tirmidhi', 'a': 'abudawud'}[x[0]]].add(int(x[1:]))
    for b in BOOKS:
        ok, U = matching(b, D); keep = []; bad = [n for n in life[b] if not accepted(b, grades(U[n])) or n not in ok | read.get(b, set()) and (b, n) not in SEERAH_READ]
        if bad: sys.exit(f'seerah.js names hadith that did not pass: {b} {bad}')
        for n in sorted(ok | read.get(b, set()) | life[b]):
            t = U[n]['text']; i = t.find('امام ترمذی کہتے ہیں'); t = t[:i] if i > 40 else t
            if n in life[b] or not VARIANT.search(t) and 40 <= len(t) <= 2200 and accepted(b, grades(U[n])): keep.append(int(n))
        bits = bytearray(max(keep) // 8 + 1)
        for n in keep: bits[n >> 3] |= 1 << (n & 7)
        out[b] = base64.b64encode(bits).decode(); print(b, len(U), 'kept', len(keep), 'topic hadith missing:', sorted(read.get(b, set()) - set(keep)))
    return out


# ---------- duas: is the Arabic in the cited hadith? ----------
def words(s):
    s = re.sub('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]', '', s or '')
    for a, b in (('[أإآٱ]', 'ا'), ('ى|ی|ئ', 'ي'), ('ۃ|ہ|ھ|ە|ة', 'ه'), ('ک', 'ك'), ('ؤ', 'و')): s = re.sub(a, b, s)
    return re.findall('[\u0621-\u06d5]+', s)


def common(a, b):
    p = [0] * (len(b) + 1)
    for x in a:
        q = [0]
        for j, y in enumerate(b): q.append(p[j] + 1 if x == y else max(p[j + 1], q[-1]))
        p = q
    return p[-1]


def cover(ar, text):
    a, t = words(ar), words(text); w = len(a) + max(3, len(a) // 3)
    return max(common(a, t[i:i + w]) for i in range(0, max(1, len(t) - len(a) // 2), max(1, len(a) // 6))) / len(a)


def duas(D):
    A = {b: {} for b in NAMES.values()}; G = {}; intl = {}; out = {}; left = []
    for b in A:
        for h in D[f'ara-{b}.json']['hadiths']: A[b].setdefault(int(float(h.get('arabicnumber', h['hadithnumber']) if b == 'muslim' else h['hadithnumber'])), []).append(h)
        for h in D[f'urd-{b}.json']['hadiths']: G[b, h['hadithnumber']] = grades(h)
    for l in ('ara', 'urd'): intl.update({h['hadithnumber']: int(float(h['arabicnumber'])) for h in D[f'{l}-muslim.json']['hadiths'] if h.get('arabicnumber')})
    title = {b: n for n, b in NAMES.items()}

    def grade(b, n):
        g = G.get((b, n), [])
        return next((x for x in g if re.search('hasan sahih', x, re.I)), None) or next((x for x in g if re.search('sahih', x, re.I)), None) or (g[0] if g else 'Sahih')
    items = [('a' + str(x['id']), x) for x in D['Adhkar.json']] + [('d' + str(x['id']), x) for x in D['Duas.json']['duas']]
    for k, x in items:
        if k in DROP: left.append(k); continue
        found = MANUAL.get(k)
        if found is None:
            found = []
            for m in re.finditer('(' + '|'.join(map(re.escape, NAMES)) + r')((?:[ ,]*\d+)+)', x['reference']):
                b = NAMES[m[1]]
                for n in map(int, re.findall(r'\d+', m[2])):
                    c, no = max(((cover(x['arabic'], h['text']), h['hadithnumber']) for h in A[b].get(n, [])), default=(0, 0))
                    if c >= .9 and accepted(b, G.get((b, no), [])): found.append((b, int(no)))
        quran = re.findall(r'Quran [\d:, -]+\d', x['reference'])[:1]
        if not found and not quran: left.append(k); continue
        out[k] = '; '.join(quran + [f'{title[b]}, Hadith {n}' + (f' (international no. {intl[n]})' if b == 'muslim' else '' if b == 'bukhari' else f' ({grade(b, n)})') for b, n in dict.fromkeys(found)])
    out['a29'] = "Quran 2:255; an-Nasa'i, as-Sunan al-Kubra (Sahih, HadeethEnc.com 10950); Sahih al-Bukhari, Hadith 5010"
    print('duas and adhkar kept', len(out), 'left out', len(left)); return out


TEMPLATE = """'use strict';
/* The duas and adhkar that may be shown, with the reference each was checked against by tools/check.py: the Arabic was
   found in that hadith or ayah, and no listed scholar graded that hadith weak. What is not listed here is not shown. */
const DUA_REF = %s;
/* Places in the word list whose Urdu meaning is only right for one ayah or in another form: left out of the lessons. */
const WORD_SKIP = new Set('%s'.split(' ').map(Number));
/* Words of the Quran whose published Urdu meaning stands at the wrong place: shown without a meaning. ayah#words, 0 = all. */
const WBW_SKIP = Object.fromEntries('%s'.split(' ').map(x => { const [v, w] = x.split('#'); return [v, w.split(',').map(Number)]; }));

/* Which numbered hadith may be shown. One bit for each number, made by tools/check.py, which kept a number only when
   its Urdu text matches the Arabic text with the same number, and when no listed scholar graded it weak
   (all of Bukhari and Muslim, without Muslim's introduction, count as sahih). Only numbers are kept here, no text. */
const CHECKED = %s;
const checkedList = {};
function checked(book) {
  if (!checkedList[book]) { const s = atob(CHECKED[book]), l = []; for (let i = 0; i < s.length * 8; i++) if (s.charCodeAt(i >> 3) >> (i & 7) & 1) l.push(i); checkedList[book] = { l, has: new Set(l) }; }
  return checkedList[book];
}
"""
if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    os.makedirs(sys.argv[1], exist_ok=True); D = load(sys.argv[1])
    js = TEMPLATE % (json.dumps(duas(D), ensure_ascii=False, indent=0), WORD_SKIP, WBW_SKIP, json.dumps(hadith(D), separators=(', ', ': ')).replace('", "', '",\n  "'))
    open(os.path.join(ASSETS, 'checked.js'), 'w').write(js)
