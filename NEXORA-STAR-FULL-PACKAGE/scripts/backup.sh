#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_FILE="${DB_FILE:-$ROOT/server/data/nexora.sqlite}"
DEST="${1:-$ROOT/backups}"
mkdir -p "$DEST"
if [[ ! -f "$DB_FILE" ]]; then echo "Database belum ada: $DB_FILE" >&2; exit 1; fi
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
sqlite3 "$DB_FILE" ".backup '$DEST/nexora-$STAMP.sqlite'"
chmod 600 "$DEST/nexora-$STAMP.sqlite"
echo "Backup dibuat: $DEST/nexora-$STAMP.sqlite"
