#!/bin/bash
set -euo pipefail

# Starts a local MongoDB for development. Both paths live outside the repo
# (an iCloud-synced repo folder corrupts MongoDB data); override with
# MONGO_BIN and MONGO_DATA_DIR.
MONGO_HOME="$HOME/mongodb"
MONGO_BIN="${MONGO_BIN:-$MONGO_HOME/bin/mongod}"
DATA_DIR="${MONGO_DATA_DIR:-$MONGO_HOME/data}"

if [ ! -x "$MONGO_BIN" ]; then
  echo "MongoDB binary not found at $MONGO_BIN"
  echo "Download it into ~/mongodb with:"
  echo "  curl -fsSL https://fastdl.mongodb.org/osx/mongodb-macos-x86_64-7.0.15.tgz -o ~/mongo.tgz"
  echo "  tar -xzf ~/mongo.tgz -C ~ && mv ~/mongodb-macos-x86_64-7.0.15 ~/mongodb && rm ~/mongo.tgz"
  echo "(or set MONGO_BIN to an existing mongod)"
  exit 1
fi

mkdir -p "$DATA_DIR"
"$MONGO_BIN" \
  --dbpath "$DATA_DIR" \
  --port 27017 \
  --bind_ip 127.0.0.1 \
  --logpath "$DATA_DIR/mongod.log" \
  --fork

echo "MongoDB started on mongodb://127.0.0.1:27017/pyquiz (data in $DATA_DIR)"
