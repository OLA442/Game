#!/bin/sh
set -eu
cd /workspace
node scripts/preview.mjs stop || true
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
if [ ! -f public/Godot4_FPS_Environment.glb ]; then
  node scripts/export-compound-glb.mjs >>/tmp/app-startup.log 2>&1 || true
fi
npm run dev >>/tmp/app-startup.log 2>&1 &
