#!/usr/bin/env bash
set -euo pipefail

# Zatrzymuje środowisko deweloperskie, zachowując dane bazy (PVC).
# Użycie: ./scripts/stop-dev.sh
#
# Żeby usunąć WSZYSTKO łącznie z danymi bazy:
#   kubectl delete -k k8s/overlays/dev
#
# Uruchomiony z katalogu głównego repozytorium (rozliczenia/)

NAMESPACE="rozliczenia"

echo "==> Zatrzymywanie środowiska dev (dane bazy zostają)..."

kubectl -n "${NAMESPACE}" delete deployment --all --ignore-not-found
kubectl -n "${NAMESPACE}" delete statefulset --all --ignore-not-found
kubectl -n "${NAMESPACE}" delete service --all --ignore-not-found
kubectl -n "${NAMESPACE}" delete ingress --all --ignore-not-found
kubectl -n "${NAMESPACE}" delete configmap --all --ignore-not-found

echo ""
echo "Zachowane PVC (dane bazy):"
kubectl -n "${NAMESPACE}" get pvc

echo ""
echo "Środowisko zatrzymane. Uruchom ponownie: ./scripts/start-dev.sh"
