#!/bin/bash
# Legt eine gebaute APK samt version.json in den Klon des Update-Repos. Danach dort committen und pushen.
# Aufruf: ./release.sh <Klon von 75days-updates> "Neuerung 1" "Neuerung 2"
set -euo pipefail
cd "$(dirname "$0")"
out=$1; shift
apk=build/75-tage.apk
info=$(aapt dump badging "$apk" 2>/dev/null | head -1)
code=$(sed "s/.*versionCode='\([0-9]*\)'.*/\1/" <<<"$info"); name=$(sed "s/.*versionName='\([^']*\)'.*/\1/" <<<"$info")
cp "$apk" "$out/75-tage-$code.apk"
python3 - "$out" "$code" "$name" "$@" <<'P'
import hashlib, json, sys
out, code, name, *notes = sys.argv[1:]
f = f"75-tage-{code}.apk"
sha = hashlib.sha256(open(f"{out}/{f}", "rb").read()).hexdigest()
json.dump({"versionCode": int(code), "versionName": name, "file": f, "sha256": sha, "notes": notes}, open(f"{out}/version.json", "w"), ensure_ascii=False, indent=2)
P
cat "$out/version.json"
