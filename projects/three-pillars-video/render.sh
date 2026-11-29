#!/bin/bash
cd /c/projects/podcaster/projects/ai-teaches-ai/tools || exit 1
echo "== record (full-frame, no hosts) $(date +%H:%M)"
node record-wide.cjs ../../three-pillars-video 2>&1 | grep -E "stage|cues|error|Error|size|durationMs" | tail -3
echo "== done $(date +%H:%M)"
ls -la ../../three-pillars-video/*.mp4
