#!/usr/bin/env bash
set -euo pipefail

# Buduje obrazy Docker i opcjonalnie restartuje pody w OrbStack k8s.
# Użycie: ./scripts/build-images.sh [--deploy-app] [--deploy-db] [--help]
#
# Flagi:
#   --deploy-app   Po buildzie: rollout restart backend + frontend, czeka na gotowość
#   --deploy-db    Rollout restart postgres (bez buildu obrazów aplikacji)
#   --help         Wyświetl tę pomoc
#   (bez flag)     Tylko build obrazów

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
NAMESPACE="rozliczenia"

DEPLOY_APP=false
DEPLOY_DB=false

usage() {
  echo "Użycie: $0 [--deploy-app] [--deploy-db] [--help]"
  echo ""
  echo "  --deploy-app   Build + rollout restart backend i frontend"
  echo "  --deploy-db    Rollout restart postgres (bez buildu)"
  echo "  --help         Wyświetl tę pomoc"
  echo ""
  echo "Przykłady:"
  echo "  $0                            # tylko build"
  echo "  $0 --deploy-app               # build + restart backend i frontend"
  echo "  $0 --deploy-app --deploy-db   # build + restart wszystkiego"
  echo "  $0 --deploy-db                # tylko restart postgres"
}

for arg in "$@"; do
  case "$arg" in
    --deploy-app) DEPLOY_APP=true ;;
    --deploy-db)  DEPLOY_DB=true ;;
    --help)       usage; exit 0 ;;
    *) echo "Nieznana flaga: $arg"; usage; exit 1 ;;
  esac
done

if [[ "$DEPLOY_APP" == true || "$DEPLOY_DB" == true ]]; then
  if ! command -v kubectl &>/dev/null; then
    echo "BŁĄD: kubectl nie jest dostępny w PATH"
    exit 1
  fi
  if ! kubectl get namespace "$NAMESPACE" &>/dev/null; then
    echo "BŁĄD: namespace '$NAMESPACE' nie istnieje"
    exit 1
  fi
fi

if [[ "$DEPLOY_DB" == false || "$DEPLOY_APP" == true ]]; then
  echo "==> Budowanie rozliczenia-backend:latest"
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
fi

if [[ "$DEPLOY_APP" == true ]]; then
  echo ""
  echo "==> Rollout restart: backend"
  kubectl rollout restart deployment/backend -n "$NAMESPACE"
  kubectl rollout status deployment/backend -n "$NAMESPACE" --timeout=120s

  echo ""
  echo "==> Rollout restart: frontend"
  kubectl rollout restart deployment/frontend -n "$NAMESPACE"
  kubectl rollout status deployment/frontend -n "$NAMESPACE" --timeout=120s
fi

if [[ "$DEPLOY_DB" == true ]]; then
  echo ""
  echo "==> Rollout restart: postgres"
  kubectl rollout restart statefulset/postgres -n "$NAMESPACE"
  kubectl rollout status statefulset/postgres -n "$NAMESPACE" --timeout=120s
fi

if [[ "$DEPLOY_APP" == true || "$DEPLOY_DB" == true ]]; then
  echo ""
  echo "==> Pody w namespace $NAMESPACE:"
  kubectl get pods -n "$NAMESPACE"
fi
