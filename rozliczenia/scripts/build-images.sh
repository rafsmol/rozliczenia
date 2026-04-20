#!/usr/bin/env bash
set -euo pipefail

# Buduje obrazy Docker dla OrbStack (lokalny registry).
# Użycie: ./scripts/build-images.sh
#
# Wymagania:
#   - Docker CLI dostępny w PATH
#   - Uruchomiony z katalogu głównego repozytorium (rozliczenia/)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "==> Budowanie rozliczenia-backend:latest"
# Kontekst to root repo — Dockerfile odwołuje się do backend/ i gradle/ jednocześnie
docker build \
  --file "${ROOT_DIR}/backend/Dockerfile" \
  --tag rozliczenia-backend:latest \
  "${ROOT_DIR}"

if [[ ! -f "${ROOT_DIR}/frontend/package-lock.json" ]]; then
  echo "BŁĄD: brak frontend/package-lock.json — uruchom najpierw: cd frontend && npm install"
  exit 1
fi

echo "==> Budowanie rozliczenia-frontend:latest"
docker build \
  --tag rozliczenia-frontend:latest \
  "${ROOT_DIR}/frontend"

echo ""
echo "Obrazy gotowe:"
docker images --filter "reference=rozliczenia-*" --format "  {{.Repository}}:{{.Tag}}  ({{.Size}})"
