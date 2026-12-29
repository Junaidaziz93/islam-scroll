# Islam Scroll

A personal Android app: an endless feed of Quran ayahs (with Urdu translation), hadith and duas, downloaded while you scroll, plus your own photos.

- `src/assets/`: the interface (`app.js`, `app.css`) and the online sources (`sources.js`)
- `src/java/`: the Android shell (photo picking, sharing, HadeethEnc relay)
- `test/`: browser tests (Playwright) and Android shell tests (Robolectric 3.8, JDK 8)

## Web version
The same app as a website, free on GitHub Pages: no account, no server, nothing about the visitor is sent to us.

    node web/build.mjs site && node web/videos.mjs site/videos

`web/web.js` does in a browser what the Android shell does on a phone, `web/index.html`, `web/after.js` and `web/web.css` give the shared interface the pages of a website (menu at the top, cards in columns, search), and `web/sw.js` keeps the user's pictures and the interface in the browser. `src/assets` is shared and has nothing of the web in it. YouTube does not answer other websites, so `web/videos.mjs` makes the lists of Shorts; `.github/workflows/web.yml` runs it every six hours and publishes the site.

To publish your own copy: make the repository public, then Settings > Pages > Source: GitHub Actions, and run the workflow "Web version" once.

Not in the web version: adding your own YouTube channels, and notifications while the site is closed.

Test: `node test/web.js SITE_PARENT_FOLDER`, explained in the file.

## Build
No Gradle. On Ubuntu:

    apt install aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk
    mkdir -p tools && curl -o tools/android-all-14-robolectric-10818077.jar https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
    KS=/path/key.p12 KSPASS=/path/password.txt ./build.sh

Raise `versionCode` in `src/AndroidManifest.xml` for each release. The signing key is not in this repository: keep it private and always use the same one.

## Checked content
`src/assets/checked.js` lists the hadith and duas that may be shown. It is made by `python3 tools/check.py DATA_FOLDER`, which explains the rules. The data repositories are pinned to a commit in `sources.js`: after changing a pin, run it again.

`src/assets/words.txt` holds only numbers: in which ayahs, checked hadith and duas each Urdu word stands, for Quran topics and the user's own topics. It is made by `python3 tools/index.py DATA_FOLDER`, after check.py.

`src/assets/worship.js` holds references only (durood, sunnah, special days, the night, occasions, stories of the prophets); the words are downloaded and pass the same checks. It also makes the plan of reminders, which `PrayerAlarm.java` shows.

`src/assets/tales.js` has the full stories of the prophets (Quran with an Urdu recording, then the hadith named in `seerah.js`), the advice of the Prophet to his companions, and the page for leaving a sin, whose entries stay in the app's own storage. `src/assets/reels.js` is the full-screen Shorts page: its topics come from a search inside each channel, and only Shorts whose title fits are kept.

Videos are YouTube Shorts only, read from the Shorts page of each channel in `topics.js` and of the channels the user adds.

Instagram (`insta.js`) is shown only in Instagram's own frames for other sites: the card of a page with its newest posts, and single posts, without a login. The app reads and keeps nothing from them. It can judge a page only by its name; the user confirms the rest after looking at it. Links shared from the Instagram app open the page for adding.

## Tests
`node test/srv.js` serves the app on port 8123 with sample answers (`LIVE=1` uses the real services, `NOYT=1` and `NOQC=1` switch YouTube and Quran.com off); then run `test/t10.js` to `test/t28.js` (t11, t17, t20, t26 and t27 need `LIVE=1`). `test/shell/` holds the Android tests; `R` and the Android 12+ calls need stubs there, because Robolectric 3.8 has an older Android.

## Credits
Content, downloaded while the app runs: fawazahmed0/quran-api, fawazahmed0/hadith-api, Quran.com API, spa5k/tafsir_api (Dr Israr Ahmed, Bayan-ul-Quran), HadeethEnc.com, anno143/Daily-Dhikr-Adhkar-JSON-Dataset, QuranicWords, EveryAyah.com (reciters, and the Urdu voice of Shamshad Ali Khan), YouTube's own player.
In the app: Tesseract.js with the Arabic model (Apache 2.0), city list from GeoNames (CC BY 4.0). Fonts: Noto Nastaliq Urdu, Gulzar, Scheherazade New, Amiri, Lateef, Noto Naskh Arabic, Grand Hotel (SIL Open Font License); Reem Kufi and Figtree on the website (same licence).

## New versions

The app looks at `latest.json` in the branch `apk` and offers a newer APK. After raising the version in the manifest and building, `./release.sh "note" "note"` puts the APK there. It must be signed with the same key, or phones refuse it.
