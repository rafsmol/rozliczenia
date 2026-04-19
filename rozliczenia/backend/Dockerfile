### Stage 1 — Builder
FROM eclipse-temurin:25-jdk AS builder

WORKDIR /app

# Kopiuj pliki Gradle przed kodem — warstwa cache dla zależności
COPY gradlew .
COPY gradle/ gradle/
COPY build.gradle.kts .
COPY settings.gradle.kts .

# Pobierz zależności (bez kodu źródłowego — cache hit przy kolejnych buildach)
RUN ./gradlew dependencies --no-daemon --quiet || true

# Kopiuj kod źródłowy i migracje DB
COPY src/ src/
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
