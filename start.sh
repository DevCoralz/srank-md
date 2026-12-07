#!/usr/bin/env bash
# Run the bot with auto-restart. Usage: ./start.sh
cd "$(dirname "$0")"
while true; do
  echo "[$(date)] Starting bot..."
  node index.js
  echo "[$(date)] Bot exited (code $?), restarting in 5s..."
  sleep 5
done
