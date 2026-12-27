'use strict';
/* Reading lists for the topic posts and the moods. Only references are kept here;
   the text of every ayah and hadith is downloaded when its post is made. */
const refs = s => s.split(' ').map(x => { const [c, v] = x.split(':'), [a, b] = v.split('-').map(Number); return [+c, a, b || a]; });
const nums = o => Object.keys(o).flatMap(b => o[b].split(' ').map(n => [b, +n]));
const topic = (q, h) => ({ q: refs(q), h: nums(h) });

const TOPICS = {
  remind: topic('2:148 2:281 3:92 3:104 3:133-134 3:185 4:36 4:40 4:110 6:32 6:160 16:90 16:97 17:23-24 17:36 17:37 18:46 18:110 21:35 23:1-3 23:115-116 25:63 28:77 29:2 29:69 31:17-18 33:41-42 33:70-71 35:5 36:12 39:9 41:33 41:34 45:15 49:10 49:11 49:12 49:13 50:18 53:39-40 57:16 57:20 59:18 59:19 61:2-3 62:9-10 63:9 63:10 64:16 66:6 67:2 79:40-41 82:6-8 84:6 87:14-17 90:12-16 91:9-10 93:9-11 99:7-8 102:1-2 103:1-3 107:4-7', {
    bukhari: '6407 6412 6415 6416 6446 6462 6474 6484 6485 6487 6488 6490 6508',
    muslim: '6514 6519 6523 6526 6534 6543 6548 6552 6568 6577 6588 6592 6594 6595 6600 6601 6630 6643 6669 6682 6687 6690 7424 7428 7475 7476 7481 7500',
    tirmidhi: '1899 1918 1920 1922 1924 1928 1931 1944 1954 1965 1969 1970 1974 1975 1977 1987 1988 2002 2003 2005 2009 2013 2014 2019 2023 2025 2029 2030 2307 2313 2314 2323 2329 2344 2346 2378 2388 2390 2399 2407 2409 2466 2470 2481 2488 2493 2500 2501 2513 2515 2517',
    ibnmajah: '4108 4137 4138 4141 4143 4167 4174 4179 4184 4193 4199 4211 4213 4229 4240 4243 4246 4258',
  }),
  mercy: topic('2:186 3:31 3:135-136 4:27-28 4:110 5:39 6:54 7:156 9:104 11:3 11:90 11:114 12:87 15:49 16:119 20:82 25:70 25:71 28:16 39:53 39:54 40:7 42:25 57:28 66:8 71:10-12 110:3', {
    bukhari: '6000 6306 6307 6309 6469 7405',
    muslim: '6952 6953 6960 6964 6965 6968 6969 6970 6972 6973 6974 6977 6978 6983 6988 6990',
    tirmidhi: '3533 3537 3538 3539 3540 3541 3543',
    ibnmajah: '4247 4248 4252 4253 4254 4255 4293 4295 4296',
  }),
  jannah: topic('2:25 3:15 3:198 4:57 7:43 9:72 10:9-10 13:23-24 13:35 15:45-48 18:31 18:107-108 19:61-63 25:75-76 29:58 32:17 35:33-35 36:55-58 38:50-52 39:73 39:74 41:30-32 43:70-71 47:15 50:31-35 52:17-19 55:46-47 56:25-26 57:21 76:12-14 76:20-21 77:41-43 88:8-11 98:7-8', {
    bukhari: '3243 3244 3247 3250 3251 3257 6553 6555',
    muslim: '7130 7132 7141 7146 7156 7158 7162',
    tirmidhi: '2523 2525 2528 2529 2538 2542 2546 2551 2552 2555 2556 2559 2563 2571 2572',
    ibnmajah: '4330 4331 4334 4335 4340',
  }),
};
/* Life of the Prophet, the earlier prophets and the companions: whole chapters of the hadith books. */
const SEERAH = [
  ['bukhari', 3535, 3648, 'The Prophet ﷺ'], ['bukhari', 3649, 3775, 'The Companions'], ['bukhari', 3776, 3948, 'The Ansar and the Hijrah'],
  ['bukhari', 3326, 3488, 'Stories of the Prophets'], ['muslim', 5938, 6168, 'The Prophet ﷺ'], ['muslim', 6169, 6499, 'The Companions'],
  ['tirmidhi', 3605, 3660, 'The Prophet ﷺ'], ['tirmidhi', 3661, 3956, 'The Companions'],
];

/* Moods: ayahs, hadith, duas of the Quran and duas of the hadith that help in that state. */
const mood = (name, face, c, q, h, qd, d) => ({ name, face, c, ...topic(q, h), qd: refs(qd), d });
const MOODS = {
  sukoon: mood('Sukoon', 'moon', ['#3f5f63', '#2b4549'], '2:152 2:186 6:82 9:26 10:57 13:28 16:97 17:82 24:35 25:58 36:58 39:23 41:30 48:4 48:18 50:39 55:1-4 59:22-24 89:27-30',
    { bukhari: '5011 6407', muslim: '1823 6855', abudawud: '1455', tirmidhi: '2518 3378', ibnmajah: '3791' }, '2:201 3:8 7:126 25:74 26:83-85', [38, 53, 56, 57]),
  sad: mood('Sad', 'sad', ['#3d5a80', '#25395a'], '2:155-157 2:286 3:139 10:62-64 12:86 12:87 13:28 16:96 21:83-84 21:87-88 35:34 39:10 39:53 41:30-31 57:22-23 64:11 65:7 93:3-5 94:5-6',
    { bukhari: '1302 5645 5648 7405', muslim: '6568 7500', tirmidhi: '965 2388 2399' }, '2:250 2:286 21:83 21:87 28:24', [38, 39, 41, 42, 47]),
  worried: mood('Worried', 'worried', ['#5b4b7a', '#372c52'], '2:186 3:160 3:173-174 6:17 9:51 10:107 11:6 13:28 14:12 20:46 26:62 27:62 29:60 33:3 39:36 39:38 40:44 65:2-3 73:9 94:5-6',
    { bukhari: '6369', muslim: '6868', tirmidhi: '2344 2346 2516', ibnmajah: '3825 4164' }, '18:10 20:25-28 28:24 60:4', [38, 39, 41, 45]),
  frustrated: mood('Frustrated', 'flat', ['#8a4f2d', '#53301f'], '2:45 2:153 2:214 3:200 8:46 10:109 11:115 12:18 12:90 16:127 20:130 29:69 30:60 31:17 39:10 46:35 47:31 52:48 70:5 94:5-8',
    { bukhari: '1469 6340', muslim: '6774 7500', tirmidhi: '2399 3387', ibnmajah: '79' }, '2:250 7:126 18:10 20:25-28', [39, 41, 59]),
  angry: mood('Angry', 'angry', ['#7f3340', '#4d1f2b'], '3:134 3:159 5:8 7:199 7:200-201 15:85 16:126 16:128 23:96-98 24:22 25:63 41:34-35 42:36-37 42:40 42:43 49:10 49:12',
    { bukhari: '6114 6115 6116', muslim: '6592 6601 6643', tirmidhi: '2020 2021', abudawud: '4777 4782', ibnmajah: '3688 3689 4186' }, '7:151 23:97-98 59:10', [89]),
  bored: mood('Bored', 'sleepy', ['#2f6b5c', '#1d443c'], '3:190-191 6:32 10:67 17:44 18:7 23:115 29:20 29:64 33:41-42 41:53 50:16 57:20 59:18 62:10 63:9 67:2-4 73:8 88:17-20 94:7-8 103:1-3',
    { bukhari: '6412 6416', muslim: '6846', tirmidhi: '2329 2466 3467', ibnmajah: '3806 4108' }, '3:8 20:114 25:74', [53, 56, 57]),
};

/* One small thing to do, shown under some posts, with the ayah or hadith that teaches it. */
const ACTIONS = [
  ['آج سو بار کہیں: أستغفر الله', 'Sahih Muslim, Hadith 6858 (international no. 2702)'],
  ['ابھی ایک بار درود شریف پڑھیں', 'Sahih Muslim, Hadith 912 (international no. 408)'],
  ['ابھی اپنے والدین کے لیے دعا کریں', 'Quran 17:24'],
  ['آج کسی ایک شخص کو معاف کر دیں', 'Quran 24:22'],
  ['آج کسی سے کھلے چہرے کے ساتھ ملیں', 'Sahih Muslim, Hadith 6690 (international no. 2626)'],
  ['آج اللہ کی کسی ایک نعمت کا شکر ادا کریں', 'Quran 14:7'],
  ['آج تھوڑا سا صدقہ کریں، چاہے آدھی کھجور کے برابر ہو', 'Sahih al-Bukhari, Hadith 1417'],
  ['آج کسی رشتہ دار کی خیریت پوچھیں', 'Sahih al-Bukhari, Hadith 5986'],
  ['آج راستے سے تکلیف دینے والی کوئی چیز ہٹا دیں', 'Sahih Muslim, Hadith 6669 (international no. 1914)'],
  ['آج کسی کی غیبت نہ کریں', 'Quran 49:12'],
  ['اگلی نماز اس کے وقت پر پڑھیں', 'Sahih al-Bukhari, Hadith 527'],
  ['آج سو بار کہیں: سبحان الله وبحمده', 'Sahih al-Bukhari, Hadith 6405'],
  ['ان ایمان والوں کی مغفرت کے لیے دعا کریں جو پہلے گزر چکے', 'Quran 59:10'],
  ['آج گھر کے کسی کام میں ہاتھ بٹائیں', 'Sahih al-Bukhari, Hadith 676'],
];

/* Official channels only. w = how often a channel comes up. */
const CHANNELS = [
  { id: 'UCThbMTLFbeDGrZlb9DnTKDg', n: 'Engineer Muhammad Ali Mirza', w: 4 },
  { id: 'UCTedHfyVtctMgTWX2uZkEDQ', n: 'Youth Club', w: 4 },
  { id: 'UC_qJhakG5LqYgVDxIhM0hew', n: 'Muhammad Ali', w: 1 },
  { id: 'UCo9HPMSoI3aDsDMn_HVzvtg', n: 'Tuaha Ibn Jalil', w: 3 },
  { id: 'UCFvBmxu2ma-f06vTnbX0KiQ', n: 'Abu Saad', w: 1 },
  { id: 'UCoHBIcMmHo6X9eqCGE-dSmA', n: 'Mugheerah Luqman', w: 1 },
  { id: 'UC1yVqUgCc6NRMt-zSmA0AXg', n: 'Wajih Uddin', w: 1 },
  { id: 'UCFbPWf0TC9uby01Uq0GSuvw', n: 'Raja Zia ul Haq', w: 3 },
  { id: 'UCNB_OaI4524fASt8h0IL8dw', n: 'Mufti Menk', w: 3 },
  { id: 'UCct5L-DaVYK8UtmqGU8gJtw', n: 'Tariq Jamil', w: 3 },
  { id: 'UCdqEwn5bGGbFE0u8UqdHmGQ', n: 'Understand Al-Quran', w: 2 },
  { id: 'UCjr67rJYy3mtZgF-hx6lQhA', n: 'Yasmin Mogahed', w: 3 },
  { id: 'UCWp47pUVyVLbs1l9jnq8SCw', n: 'Dr Israr Ahmed', w: 1 },
  { id: 'UCkaogW7uMNmbyNKZ2nHlHcA', n: 'Dr Israr Ahmed', w: 1 },
];
