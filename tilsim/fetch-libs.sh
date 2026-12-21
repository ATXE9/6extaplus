#!/bin/sh
# El algılama kütüphanesini ve modelini web/lib içine indirir.
set -eu
cd "$(dirname "$0")"; V=1.5.0; D=web/lib; T=$(mktemp -d); mkdir -p "$D"
curl -fsSL "https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-$V.tgz" | tar xz -C "$T"
cp "$T/package/vision_bundle.mjs" "$T/package/LICENSE" "$T/package/wasm/vision_wasm_internal.js" "$T/package/wasm/vision_wasm_internal.wasm" "$D/"
curl -fsSL -o "$D/hand_landmarker.task" https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
echo "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1  $D/hand_landmarker.task" | sha256sum -c -
