#!/data/data/com.termux/files/usr/bin/bash
# Compilación local en Termux.
# Usa el aapt2 nativo arm64 de Termux en lugar del binario x86_64 de Maven.
set -e
cd "$(dirname "$0")"

GRADLE="${GRADLE:-$HOME/gradle-8.9/bin/gradle}"

"$GRADLE" :app:assembleDebug :app:assembleRelease :app:bundleRelease \
  --no-daemon --console=plain \
  -Pandroid.aapt2FromMavenOverride="$PREFIX/bin/aapt2"

echo
echo "APK debug:   app/build/outputs/apk/debug/app-debug.apk"
echo "APK release: app/build/outputs/apk/release/app-release.apk"
echo "AAB release: app/build/outputs/bundle/release/app-release.aab"
