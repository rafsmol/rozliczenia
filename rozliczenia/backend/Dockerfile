### Stage 1 — Builder
# Kontekst budowania: katalog główny repozytorium (nie backend/)
# docker build --file backend/Dockerfile --tag rozliczenia-backend:latest .
FROM eclipse-temurin:25-jdk AS builder

WORKDIR /app

# Kopiuj pliki Gradle przed kodem — warstwa cache dla zależności
# libs.versions.toml jest w gradle/ na poziomie root repo (poza backend/)
COPY backend/gradlew .
COPY backend/gradle/ gradle/
# libs.versions.toml jest poza WORKDIR /app — settings.gradle.kts wskazuje na ../gradle/
COPY gradle/libs.versions.toml /gradle/libs.versions.toml
COPY backend/build.gradle.kts .
COPY backend/settings.gradle.kts .

# Pobierz zależności (bez kodu źródłowego — cache hit przy kolejnych buildach)
RUN ./gradlew dependencies --no-daemon --quiet

# Kopiuj kod źródłowy
COPY backend/src/ src/
# Migracje SQL są kopiowane z classpath — db/migrations jest w src/main/resources
RUN ./gradlew bootJar --no-daemon

### Stage 2 — Runtime
FROM eclipse-temurin:25-jre

WORKDIR /app

# Utwórz użytkownika bez uprawnień root
RUN groupadd --system appgroup && useradd --system --gid appgroup appuser

COPY --from=builder /app/build/libs/*.jar app.jar

RUN chown appuser:appgroup app.jar

USER appuser

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
