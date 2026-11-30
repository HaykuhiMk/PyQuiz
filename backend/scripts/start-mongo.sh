#!/bin/bash
set -euo pipefail

# Starts a local MongoDB for development. All paths live outside the repo
# (an iCloud-synced repo folder corrupts MongoDB data); override with
# MONGO_BIN, MONGO_DATA_DIR and MONGO_LOG_PATH.
MONGO_HOME="$HOME/mongodb"
MONGO_BIN="${MONGO_BIN:-$MONGO_HOME/bin/mongod}"
DATA_DIR="${MONGO_DATA_DIR:-$MONGO_HOME/data}"
LOG_PATH="${MONGO_LOG_PATH:-$MONGO_HOME/logs/mongod.log}"

if [ ! -x "$MONGO_BIN" ]; then
  echo "MongoDB binary not found at $MONGO_BIN"
  echo "Download it into ~/mongodb with:"
  echo "  mkdir -p ~/mongodb && curl -fsSL https://fastdl.mongodb.org/osx/mongodb-macos-x86_64-7.0.15.tgz -o ~/mongo.tgz && tar -xzf ~/mongo.tgz -C ~/mongodb --strip-components=1 && rm ~/mongo.tgz"
  echo "(or set MONGO_BIN to an existing mongod)"
  exit 1
fi

mkdir -p "$DATA_DIR" "$(dirname "$LOG_PATH")"
"$MONGO_BIN" \
  --dbpath "$DATA_DIR" \
  --port 27017 \
  --bind_ip 127.0.0.1 \
  --logpath "$LOG_PATH" \
  --fork

echo "MongoDB started on mongodb://127.0.0.1:27017/pyquiz (data in $DATA_DIR, log in $LOG_PATH)"
