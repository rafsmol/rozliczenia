#!/usr/bin/env bash
set -euo pipefail

# Uruchamia środowisko deweloperskie na OrbStack.
# Użycie: ./scripts/start-dev.sh
#
# Wymagania:
#   - OrbStack uruchomiony z włączonym Kubernetes
#   - Obrazy zbudowane: ./scripts/build-images.sh
#   - Uruchomiony z katalogu głównego repozytorium (rozliczenia/)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "==> Uruchamianie środowiska dev..."
kubectl apply -k "${ROOT_DIR}/k8s/overlays/dev"

echo ""
echo "==> Oczekiwanie na gotowość podów..."
kubectl -n rozliczenia rollout status deployment/backend --timeout=120s
kubectl -n rozliczenia rollout status deployment/frontend --timeout=120s
kubectl -n rozliczenia rollout status deployment/pgadmin --timeout=120s

echo ""
echo "Środowisko gotowe:"
echo "  Frontend:  http://frontend.rozliczenia.orb.local  (jeśli skonfigurowany Ingress)"
echo "  pgAdmin:   http://pgadmin.rozliczenia.orb.local   (lub ClusterIP z /etc/hosts)"
echo ""
echo "Status podów:"
kubectl -n rozliczenia get pods
