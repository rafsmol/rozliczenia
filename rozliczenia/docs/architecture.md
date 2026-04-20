# Architektura — Rozliczenia

> Dokument żywy. Opiekun: `architect`. Każda zmiana > trywialna = ADR w `docs/decisions/`.

## 1. Widok wysokopoziomowy (C4 — Context)

```mermaid
flowchart LR
    User([Użytkownik])
    Browser[Przeglądarka]
    Web[nginx<br/>serwuje SPA + proxy /api]
    App[Backend Spring Boot]
    DB[(PostgreSQL)]

    User --> Browser --> Web
    Web -- /api/* --> App
    App --> DB
```

## 2. Widok kontenerów (C4 — Containers)

- **frontend (nginx)** — pod w k8s, serwuje zbudowanego Angulara z `/usr/share/nginx/html`, proxy `/api/*` do `backend-service`.
- **backend (Spring Boot)** — pod w k8s, port 8080, healthchecki `/actuator/health`.
- **postgres** — pod w k8s (na dev — StatefulSet z emptyDir lub hostpath; w produkcji managed DB).

## 3. Warstwy backendu (hexagonal)

```
com.rozliczenia
├── domain         # Encje domenowe, reguły biznesowe, porty (interfejsy). Czysta Java.
├── application    # Use-case'y (services), transakcje, orkiestracja portów.
├── infrastructure # Adaptery: JPA repo, Flyway, klienci HTTP, konfiguracja Spring.
└── api            # REST controllers, DTO, mapping, exception handlers.
```

Zależności: `api` → `application` → `domain`. `infrastructure` implementuje porty zdefiniowane w `domain`.

## 4. Warstwy frontendu

```
src/app
├── core           # Singletony: http interceptors, error handler, config
├── shared         # Komponenty reusable, pipes, directives
└── features
    └── version    # Sprint 0: pokazuje numer wersji
```

## 5. Baza danych

- PostgreSQL 16+.
- Migracje: Flyway, `db/migrations/V<N>__<opis>.sql`.
- Schemat Sprint 0: tabela `app_metadata` (`key VARCHAR PK`, `value VARCHAR`, `updated_at TIMESTAMPTZ`). Seed `('version', '0.0.1-SNAPSHOT', now())`.

## 6. Kubernetes (OrbStack dev)

```
k8s/
├── base/
│   ├── namespace.yaml
│   ├── postgres-statefulset.yaml
│   ├── postgres-service.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── frontend-deployment.yaml
│   ├── frontend-service.yaml
│   └── kustomization.yaml
└── overlays/
    └── dev/
        ├── kustomization.yaml
        └── ingress.yaml    # lub port-forward w Sprincie 0
```

## 7. Konwencje API

- Wszystkie endpointy REST są pod prefiksem `/api/v1/` (URL versioning — decyzja z ADR-001).
- nginx kieruje `/api/*` do `backend-service:8080` — Angular i backend mają ten sam origin, brak problemów z CORS.
- Odpowiedzi błędów zgodne z RFC 9457 (Problem Details for HTTP APIs): `Content-Type: application/problem+json`.
- Konwencje nazw JSON: camelCase.

## 8. Decyzje architektoniczne

Zobacz `docs/decisions/`. Przegląd:

| ID | Tytuł | Status | Data |
|---|---|---|---|
| ADR-001 | Stack i struktura projektu | accepted | 2026-04-19 |
