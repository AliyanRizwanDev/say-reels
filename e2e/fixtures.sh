#!/bin/sh
# Test media for the end-to-end run: a spoken voice (macOS `say`), a wide test clip and a tall picture (ffmpeg).
set -e
cd "$(dirname "$0")" && mkdir -p .fixtures && cd .fixtures
[ -f voice.wav ] || {
  say -v Samantha -o voice.aiff "Octopuses have three hearts. Two of them pump blood through the gills. The third one stops beating when they swim. That is why they would rather crawl than swim. So next time you see one walking along the sea floor, it is just saving its heart. Follow for more."
  afconvert -f WAVE -d LEI16@22050 voice.aiff voice.wav && rm voice.aiff
}
[ -f clip.mp4 ] || ffmpeg -loglevel error -y -f lavfi -i "testsrc2=size=1280x720:rate=30" -t 4 -c:v libx264 -pix_fmt yuv420p clip.mp4
[ -f tall.png ] || ffmpeg -loglevel error -y -f lavfi -i "mandelbrot=size=720x1280" -frames:v 1 tall.png
echo "fixtures ready in e2e/.fixtures"
