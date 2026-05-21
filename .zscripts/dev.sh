#!/bin/bash
cd /home/z/my-project

echo "[DEV] Starting Exam Forge..."

# Ensure Prisma client is generated
npx prisma generate 2>/dev/null || true

# Build if .next doesn't exist
if [ ! -f ".next/BUILD_ID" ]; then
  echo "[DEV] Building project..."
  npx prisma generate
  NODE_OPTIONS="--max-old-space-size=512" npx next build
fi

# Kill any existing process on port 3000
fuser -k 3000/tcp 2>/dev/null || true
sleep 1

# Set environment
export PORT=3000
export HOSTNAME=0.0.0.0
export DATABASE_URL="file:$PWD/db/custom.db"
export NODE_OPTIONS="--max-old-space-size=256"

# Use standalone server if available (much faster)
if [ -f ".next/standalone/server.js" ]; then
  echo "[DEV] Starting standalone Next.js server on port 3000..."
  # Copy static files if needed
  if [ ! -d ".next/standalone/.next/static" ]; then
    mkdir -p .next/standalone/.next/static
    cp -r .next/static/* .next/standalone/.next/static/ 2>/dev/null
  fi
  exec node .next/standalone/server.js
else
  echo "[DEV] Starting Next.js server on port 3000..."
  exec node node_modules/.bin/next start -p 3000
fi
