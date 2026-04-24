#!/usr/bin/env bash
set -e
cd public/sounds/cries
converted=0
for f in *.ogg; do
  [ -e "$f" ] || continue
  name="${f%.ogg}"
  if [ ! -f "${name}.mp3" ]; then
    if command -v ffmpeg >/dev/null 2>&1; then
      ffmpeg -i "$f" -codec:a libmp3lame -qscale:a 5 "${name}.mp3" -y -loglevel error
      converted=$((converted + 1))
    else
      echo "ffmpeg not found. Skipping mp3 conversion." >&2
      exit 0
    fi
  fi
done
echo "✅ Converted $converted ogg files to mp3"
