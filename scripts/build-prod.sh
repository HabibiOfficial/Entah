#!/bin/bash
set -e

echo "==> Build frontend (React + Vite)..."
BASE_PATH=/ PORT=3000 NODE_ENV=production pnpm --filter @workspace/reseller-panel run build

echo "==> Build backend (API Server)..."
pnpm --filter @workspace/api-server run build

echo "==> Build selesai!"
