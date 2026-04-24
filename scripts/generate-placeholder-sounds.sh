#!/usr/bin/env bash
# 効果音ファイルが未配置の場合に1秒の無音mp3を生成してゲーム起動を確認可能にする。
# ffmpeg が無ければスキップ（sfx.ts の playBeep が合成音フォールバックを担当）。
set -e
mkdir -p public/sounds/sfx
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found. Skipping placeholder generation (playBeep fallback will be used)." >&2
  exit 0
fi
for name in dex_light pause resume correct wrong complete buzz_p1 buzz_p2 countdown result; do
  out="public/sounds/sfx/${name}.mp3"
  if [ ! -f "$out" ]; then
    ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 1 -q:a 9 -acodec libmp3lame "$out" -y -loglevel error
  fi
done
echo "✅ Placeholder SFX ensured"
