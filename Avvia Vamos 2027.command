#!/bin/zsh
cd -- "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export HOST=127.0.0.1 PORT=3027
echo "Vamos 2027 · Piano personale"
echo "Lascia aperta questa finestra. Per fermare il planner premi Ctrl+C."
node server.mjs --personal --open
