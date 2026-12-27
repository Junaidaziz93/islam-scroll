#!/bin/bash
# Builds a signed APK without Gradle. Needs: aapt, dalvik-exchange, zipalign, apksigner (Ubuntu packages) and a JDK.
set -e
cd "$(dirname "$0")"; SRC=src; B=build; rm -rf $B; mkdir -p $B/cls
RES=/usr/lib/android-sdk/platforms/android-23/android.jar
API=${ANDROID_API_JAR:-tools/android-all-14-robolectric-10818077.jar}
export JAVA_TOOL_OPTIONS=
aapt package -f -m -J $B -M $SRC/AndroidManifest.xml -S $SRC/res -A $SRC/assets -I $RES -F $B/a.apk
javac -nowarn --release 8 -cp $API -encoding UTF-8 -d $B/cls $(find $SRC/java $B/app -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$B/classes.dex $B/cls
(cd $B && zip -q a.apk classes.dex)
zipalign -f 4 $B/a.apk $B/b.apk
apksigner sign --ks "$KS" --ks-pass file:"$KSPASS" --min-sdk-version 24 --out $B/islam-scroll.apk $B/b.apk
apksigner verify --verbose $B/islam-scroll.apk | head -5
ls -l $B/islam-scroll.apk
