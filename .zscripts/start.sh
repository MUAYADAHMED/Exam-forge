#!/bin/sh
echo "=== Exam Forge Starting ==="

# Find working directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
for dir in "$SCRIPT_DIR" "/home/z/my-project" "/app"; do
  if [ -d "$dir" ]; then
    cd "$dir"
    break
  fi
done

echo "Working directory: $(pwd)"

# Set environment
export NODE_ENV=production
export PORT=3000
export HOSTNAME=0.0.0.0

# Find database
for db_path in "/app/db/custom.db" "$PWD/db/custom.db" "./db/custom.db"; do
  if [ -f "$db_path" ]; then
    export DATABASE_URL="file:$db_path"
    echo "Database: $db_path"
    break
  fi
done

if [ -z "$DATABASE_URL" ]; then
  export DATABASE_URL="file:/app/db/custom.db"
fi

# Start Next.js standalone server in background
if [ -f "./next-service-dist/server.js" ]; then
  echo "Starting standalone server from next-service-dist..."
  (
    while true; do
      node next-service-dist/server.js 2>&1
      echo "Server exited, restarting in 3s..."
      sleep 3
    done
  ) &
elif [ -f "./.next/standalone/server.js" ]; then
  echo "Starting standalone server from .next/standalone..."
  (
    while true; do
      node .next/standalone/server.js 2>&1
      echo "Server exited, restarting in 3s..."
      sleep 3
    done
  ) &
elif [ -f "./.next/BUILD_ID" ]; then
  echo "Starting standard Next.js server..."
  export NODE_OPTIONS="--max-old-space-size=256"
  (
    while true; do
      node node_modules/.bin/next start -p $PORT 2>&1
      echo "Server exited, restarting in 3s..."
      sleep 3
    done
  ) &
else
  echo "ERROR: No build found!"
  exit 1
fi

# Wait for server
sleep 5

# Start Caddy
if [ -f "./Caddyfile" ]; then
  echo "Starting Caddy proxy..."
  exec caddy run --config Caddyfile --adapter caddyfile
else
  wait
fi
