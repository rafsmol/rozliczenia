# Środowisko deweloperskie — instrukcja

## Wymagania

- [OrbStack](https://orbstack.dev) z włączonym Kubernetes
- Docker CLI
- kubectl

## Pierwsze uruchomienie

### 1. Zbuduj obrazy

```bash
./scripts/build-images.sh
```

### 2. Uruchom środowisko

```bash
./scripts/start-dev.sh
```

### 3. Skonfiguruj DNS dla pgAdmin (jednorazowo)

pgAdmin działa na ClusterIP — dodaj wpis do `/etc/hosts`:

```bash
# Sprawdź aktualny ClusterIP
kubectl -n rozliczenia get svc pgadmin-service -o jsonpath='{.spec.clusterIP}'

# Dodaj do /etc/hosts
echo "<ClusterIP> pgadmin.rozliczenia.orb.local" | sudo tee -a /etc/hosts
```

## Adresy usług

| Usługa    | Adres                                      | Uwagi                        |
|-----------|--------------------------------------------|------------------------------|
| Frontend  | `http://192.168.139.2` (LoadBalancer)      | zewnętrzne IP OrbStack       |
| pgAdmin   | `http://pgadmin.rozliczenia.orb.local`     | wymaga wpisu w /etc/hosts    |
| Backend   | `http://192.168.194.163:8080` (ClusterIP)  | dostępny bezpośrednio z Maca |

> ClusterIP mogą się zmienić po restarcie środowiska. Sprawdź: `kubectl -n rozliczenia get svc`

## Codzienne użycie

```bash
# Start
./scripts/start-dev.sh

# Stop (dane bazy zostają)
./scripts/stop-dev.sh

# Rebuild obrazów po zmianach w kodzie
./scripts/build-images.sh
kubectl -n rozliczenia rollout restart deployment/backend
kubectl -n rozliczenia rollout restart deployment/frontend
```

## pgAdmin — dostęp do bazy

Otwórz `http://pgadmin.rozliczenia.orb.local`

**Login do pgAdmin:**
- Email: `admin@admin.com`
- Hasło: `admin`

**Konfiguracja serwera PostgreSQL:**
- Host: `postgres-headless`
- Port: `5432`
- User: `rozliczenia`
- Password: `rozliczenia-dev-secret`
- Database: `rozliczenia`

## Usuwanie środowiska

```bash
# Zatrzymaj bez usuwania danych bazy
./scripts/stop-dev.sh

# Usuń WSZYSTKO łącznie z danymi bazy
kubectl delete -k k8s/overlays/dev
```
