#!/bin/bash
# Double-click this file on a Mac to start the site on your own computer.
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  Node.js is not installed yet. It is free."
  echo "  1. Go to https://nodejs.org and install the LTS version."
  echo "  2. Double-click this file again."
  echo ""
  read -n 1 -s -r -p "  Press any key to close."
  exit 1
fi
PORT="${PORT:-3000}"
( sleep 1.5; open "http://localhost:$PORT" ) &
node server.js
