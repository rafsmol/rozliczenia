# ADR-007: Keycloak — topologia bazy danych, eksport realm i dostęp do Admin UI

## Status

Accepted

## Kontekst

Sprint 03a wprowadza Keycloak jako Identity Provider (IdP) dla aplikacji Rozliczenia. Środowisko to K8s na OrbStack — jeden node, ograniczone zasoby, przeznaczenie dev/learning, nie produkcja.

Istniejący PostgreSQL to jeden StatefulSet (`postgres:16-alpine`) z PVC 1 Gi (subPath: `pgdata`), zasoby: 100m–500m CPU, 128–512 Mi RAM. Uruchamia bazę `rozliczenia_db`.

Keycloak wymaga własnej bazy relacyjnej. Trzy niezależne decyzje muszą być podjęte przed implementacją.

### Ograniczenia kontekstowe

- Jeden node OrbStack — każdy dodatkowy pod to realny koszt pamięci i CPU.
- Cel: nauka z agentami AI. Upraszczamy operacje, nie symulujemy produkcji.
- Sprint 03b (następny) zakłada integrację backendu Spring Boot i frontendu Angular z Keycloak — Keycloak musi być stabilny i konfigurowalny powtarzalnie.
- Brak wymagań HA, failover ani separacji danych bezpieczeństwa od danych biznesowych (to dev).

## Decyzja

### Decyzja 1: Baza Keycloak — osobna baza `keycloak_db` w istniejącym StatefulSet PG

Keycloak korzysta z istniejącego StatefulSet PostgreSQL poprzez osobną bazę `keycloak_db` i osobnego użytkownika `keycloak_user`. Nie uruchamiamy drugiej instancji PostgreSQL.

**Uzasadnienie:**

PostgreSQL jako silnik potrafi obsługiwać wiele baz danych. Dodanie `keycloak_db` nie wymaga nowego poda, nowego PVC ani dodatkowej konfiguracji StatefulSet. Oszczędza około 128–256 Mi RAM (baseline drugiego procesu postgres) i upraszcza topologię k8s o jeden StatefulSet, jeden Service i jeden PVC. Izolacja na poziomie bazy + oddzielny user jest wystarczająca dla środowiska dev. Ryzyko kolizji obciążeń między `rozliczenia_db` a `keycloak_db` w tym środowisku jest pomijalnie małe — ruch to jeden użytkownik, nie produkcja.

Gdyby projekt wchodził w fazę produkcyjną, izolacja instancji stałaby się uzasadniona (osobne backup/restore, osobne zasoby, zarządzane DB w chmurze). Na tym etapie YAGNI.

**Implementacja:** `keycloak_db` i `keycloak_user` tworzone przez Job inicjalizacyjny (lub init-container) wykonujący `CREATE DATABASE` / `CREATE USER` / `GRANT` przed startem Keycloak. Sekrety w K8s Secret.

### Decyzja 2: Eksport Realm — import JSON przy starcie Keycloak (`--import-realm`)

Konfiguracja Keycloak (realm `rozliczenia`, klient `rozliczenia-app`, role, ustawienia tokenów) jest trzymana jako plik JSON w ConfigMap i importowana automatycznie przy każdym starcie przez flagę `--import-realm`.

**Uzasadnienie:**

Konfiguracja klikana w UI jest niepowtarzalna: po usunięciu poda, resecie PVC lub odtworzeniu środowiska cała konfiguracja znika. W środowisku dev pod może być usunięty wielokrotnie. Eksport JSON wersjonowany w repozytorium (`k8s/base/keycloak/realm-rozliczenia.json`) daje:

- Powtarzalność: każde wdrożenie startuje z identyczną konfiguracją.
- Wersjonowanie: zmiany w realmie są widoczne w git diff.
- Onboarding: kolejny agent/developer wie, co jest skonfigurowane, bez wchodzenia do UI.

Tryb `--import-realm` Keycloak importuje realm tylko jeśli nie istnieje, więc nie nadpisuje zmian wprowadzonych po starcie (nie niszczy sesji). Plik JSON generowany przez eksport UI Keycloak — jedna operacja po pierwszej konfiguracji ręcznej, potem zarządzane przez git.

Alternatywa (klikanie w UI) jest dopuszczalna tylko przy lokalnym demo i jest jawnie odrzucona ze względu na brak powtarzalności.

### Decyzja 3: Dostęp do Admin UI — port-forward, bez Ingress

Keycloak Admin UI dostępny wyłącznie przez `kubectl port-forward`, nie przez Ingress.

**Uzasadnienie:**

Admin UI Keycloak jest interfejsem operacyjnym, nie aplikacyjnym. W środowisku dev/learning jedyny użytkownik to właściciel projektu, który ma dostęp do klastra. Port-forward (`kubectl port-forward svc/keycloak 8080:8080 -n rozliczenia`) jest wystarczający i nie wymaga konfiguracji Ingress, certyfikatów TLS ani reguł dostępu.

Dodanie Ingress dla Admin UI tworzy stały punkt dostępu HTTP bez TLS (Ingress HTTPS wymagałoby cert-managera lub ręcznych certyfikatów — over-engineering dla dev). Jeśli Ingress jest HTTP, Admin UI eksponuje panel administracyjny bez szyfrowania — gorsze niż port-forward.

Ingress dla endpointu OIDC (`/realms/rozliczenia/*`) — potrzebnego przez backend i frontend — jest odrębną kwestią i zostanie zaadresowany w Sprint 03b przy konfiguracji integracji.

## Konsekwencje

### Pozytywne

- Minimalne zużycie zasobów: jeden pod PostgreSQL obsługuje obie bazy.
- Konfiguracja Keycloak wersjonowana i powtarzalna od pierwszego wdrożenia.
- Brak konieczności konfiguracji Ingress i TLS dla potrzeb administracyjnych.
- Prosta topologia k8s — mniej obiektów do utrzymania.

### Negatywne / Ryzyka

- Wspólny PostgreSQL to pojedynczy punkt awarii dla obu systemów — akceptowalne w dev, nie do produkcji.
- `--import-realm` nie aktualizuje istniejącego realmu automatycznie. Przy zmianie konfiguracji realmu w JSON konieczne jest ręczne usunięcie realmu w UI lub restart z flagą `--override=true` (destructive). Wymaga dyscypliny przy modyfikowaniu realm-JSON.
- Port-forward trzeba uruchamiać ręcznie przy każdej sesji administracyjnej — drobna niedogodność, akceptowalna.
- Migracje schematu Keycloak (automatyczne przy starcie) współdzielą connection pool PG z aplikacją. Przy dużych migracjach (upgrade Keycloak) może być chwilowe obciążenie — pomijalnie małe w dev.

### Wpływ na Sprint 03b

Backend (Spring Boot): konfiguracja `spring.security.oauth2.resourceserver.jwt.issuer-uri` wskazuje na wewnętrzny Service K8s Keycloak (`http://keycloak-service.rozliczenia.svc.cluster.local:8080/realms/rozliczenia`). Frontend (Angular): OIDC flow przez Ingress lub port-forward — do decyzji w Sprint 03b (prawdopodobnie port-forward lub Ingress tylko dla `/realms/*`).

## Alternatywy rozważone

| Decyzja | Odrzucona alternatywa | Powód odrzucenia |
|---|---|---|
| Baza Keycloak | Osobna instancja PostgreSQL | +1 pod, +1 PVC, +128–256 Mi RAM baseline — over-engineering dla dev z jednym użytkownikiem |
| Eksport Realm | Ręczna konfiguracja UI | Niepowtarzalna, niewersjonowana, ginie przy resecie poda |
| Admin UI | Ingress HTTP | Eksponuje panel admina bez TLS; więcej konfiguracji bez realnego zysku w dev |
| Admin UI | Ingress HTTPS z cert-managerem | Duży over-engineering: cert-manager, ClusterIssuer, certyfikaty — poza zakresem projektu |
