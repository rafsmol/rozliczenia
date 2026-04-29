# Sprint 03a — Keycloak: instalacja i konfiguracja na K8s

> **Status:** zakończony
> **Data otwarcia:** 2026-04-29
> **Data zamknięcia:** 2026-04-29
> **Zależności:** brak (sprint infrastrukturalny, niezależny od backendu/frontendu)

---

## Cel sprintu

Postawić Keycloak na K8s jako IdP dla aplikacji: działający serwer z Realm `rozliczenia`, skonfigurowanymi klientami OIDC, rolami i użytkownikami testowymi. Po zakończeniu tego sprintu można zalogować się przez Keycloak — integracja z aplikacją następuje w Sprint 03b.

---

## Zakres

### Do zrobienia

- [ ] K8s: StatefulSet Keycloak (obraz `quay.io/keycloak/keycloak`)
- [ ] K8s: Service + Ingress / port-forward dla Keycloak Admin UI
- [ ] K8s: PostgreSQL dla Keycloak (osobna baza lub osobny schemat w istniejącym PG — do decyzji architekta, ADR)
- [ ] K8s: ConfigMap / Secret z konfiguracją Keycloak (admin credentials, DB URL)
- [ ] Realm `rozliczenia` — skonfigurowany przez Keycloak CLI lub import JSON (powtarzalny, nie klikanie w UI)
- [ ] Klient OIDC `rozliczenia-backend` (confidential, client credentials)
- [ ] Klient OIDC `rozliczenia-frontend` (public, Authorization Code + PKCE)
- [ ] Role w Realm:
  - `Mlodszy_ksiegowy`
  - `Ksiegowy`
  - `Glowny_ksiegowy`
  - `Admin`
- [ ] Użytkownicy testowi (po jednym na każdą rolę)
- [ ] Weryfikacja: token JWT z poprawnym claim `realm_access.roles`

### ADR

Przed implementacją: ADR-007 dla decyzji o topologii bazy Keycloak (shared PG vs. osobna instancja).

---

## Kluczowe decyzje do podjęcia przed startem

1. **Baza dla Keycloak:** osobna instancja PostgreSQL w K8s czy osobna baza (`keycloak_db`) w istniejącym StatefulSet?
   - Osobna instancja: izolacja, ale więcej zasobów
   - Shared PG: mniej zasobów, wystarczające dla dev/staging
2. **Eksport konfiguracji Realm:** Keycloak można skonfigurować przez import JSON przy starcie (`--import-realm`) — preferowane nad ręcznym klikaniem, powtarzalne i wersjonowalne.
3. **Dostęp do Admin UI w K8s:** port-forward dla dev, czy Ingress?

---

## DoD (Definition of Done)

- [x] Keycloak działa na K8s i jest dostępny przez przeglądarkę
- [x] Realm `rozliczenia` istnieje z 4 rolami i 4 użytkownikami testowymi
- [x] Token JWT dla każdego użytkownika zawiera poprawny claim ról
- [x] Konfiguracja Realm wersjonowana jako JSON w repozytorium (`k8s/base/keycloak/realm-configmap.yaml`)
- [x] ADR-007 napisany i zaakceptowany

---

## Co następuje po tym sprincie

Sprint 03b: integracja backendu i frontendu z Keycloak (OAuth2 Resource Server, login/logout, guard).

---

## Retrospektywa

### Co poszło dobrze

- Podjęcie decyzji architektonicznej (ADR-007) przed implementacją — wybór shared PG oszczędził zasoby i uprościł topologię.
- Import Realm przez JSON (`--import-realm`) zapewnił w pełni powtarzalną, wersjonowaną konfigurację zamiast ręcznego klikania w UI.
- Wszystkie punkty DoD zostały zrealizowane w jednym dniu.
- Realm z 2 klientami OIDC, 4 rolami i 4 użytkownikami testowymi gotowy do integracji w Sprint 03b.

### Co poszło nie tak / wnioski techniczne

- **`command` vs `args` w K8s dla Keycloak:** entrypoint obrazu to `/opt/keycloak/bin/kc.sh` — nadpisanie przez `command` blokuje start. Należy używać wyłącznie `args`.
- **Port health check w `start-dev`:** Keycloak w trybie deweloperskim wystawia healthcheck na porcie `8080`, nie `9000`. Port `9000` (management) jest aktywny tylko w trybie `start` (produkcyjnym). Błędne założenie kosztowało czas debugowania.
- PKCE (`pkceCodeChallengeMethod: "S256"`) dla klienta `rozliczenia-frontend` nie zostało skonfigurowane — odłożone do Sprint 03b.

### Techdebt na następny sprint

- `[TECHDEBT — Sprint 03b]` Dodać `pkceCodeChallengeMethod: "S256"` w kliencie `rozliczenia-frontend` w realm JSON.
- `[TECHDEBT]` Keycloak image tag `24.0` jest tagiem rolling — przypiąć do konkretnej patch version (np. `24.0.5`) lub digest dla reprodukowalnych deploymentów.
