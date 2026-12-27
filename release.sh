#!/bin/bash
# Offers build/islam-scroll.apk to everyone who has the app: puts it with latest.json in the branch "apk", which the app reads.
# Use: ./release.sh "what is new, one line each, in Urdu" ...   The versions are taken from the manifest. The last three APKs stay.
set -e
cd "$(dirname "$0")"; APK=$PWD/build/islam-scroll.apk; M=src/AndroidManifest.xml
CODE=$(grep -o 'versionCode="[0-9]*"' $M | grep -o '[0-9]*'); NAME=$(grep -o 'versionName="[^"]*"' $M | cut -d'"' -f2); F=islam-scroll-$NAME.apk
apksigner verify --print-certs "$APK" 2>/dev/null | grep -q 6a206390d8c8b148202cfbc296435b49745840f964a22864ce1c3078916967e1 || { echo "not signed with the key of the app"; exit 1; }
aapt dump badging "$APK" 2>/dev/null | grep -q "versionCode='$CODE' versionName='$NAME'" || { echo "the APK is not version $NAME"; exit 1; }
T=$(mktemp -d); URL=$(git remote get-url origin); git clone -q --depth 1 --branch apk "$URL" "$T" 2>/dev/null || git -C "$T" init -q
cp "$APK" "$T/$F"; (cd "$T"; ls islam-scroll-*.apk | sort -V | head -n -3 | xargs -r rm)
python3 - "$T/latest.json" "$CODE" "$NAME" "$F" "$APK" "$@" <<'P'
import hashlib, json, sys
out, code, name, file, apk, *notes = sys.argv[1:]; b = open(apk, 'rb').read()
json.dump({'code': int(code), 'name': name, 'file': file, 'sha256': hashlib.sha256(b).hexdigest(), 'size': len(b), 'notes': notes}, open(out, 'w'), ensure_ascii=False, indent=1)
P
cd "$T"; git checkout -q --orphan fresh; git add -A; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Islam Scroll $NAME"
git push -q --force "$URL" HEAD:refs/heads/apk; cat latest.json; echo; ls -l *.apk
