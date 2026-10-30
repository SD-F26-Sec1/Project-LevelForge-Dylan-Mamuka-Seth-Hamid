# =============================================================
# Multi-stage Dockerfile — LevelForge Spring Boot Backend
# Author: Hamid Damala (Deployment + Release Lead)
#
# Stage 1 (builder): compiles the Maven project and produces
#   the executable jar using JDK 21.
# Stage 2 (runtime): runs the jar with JRE 21 slim for a
#   minimal, secure production image.
# =============================================================

# ---- Stage 1: Build with Maven ----
FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /build

# Cache Maven dependency layer separately from source code
COPY pom.xml .
RUN mvn dependency:go-offline -q 2>/dev/null || true

COPY src ./src
RUN mvn clean package -DskipTests -q

# ---- Stage 2: Minimal Runtime Image ----
FROM eclipse-temurin:21-jre-alpine AS runtime

# Non-root user for container security
RUN addgroup -S levelforge && adduser -S levelforge -G levelforge

WORKDIR /app

COPY --from=builder /build/target/levelforge-backend-*.jar app.jar

RUN chown levelforge:levelforge app.jar

USER levelforge

# Render assigns PORT at runtime; default to 8080 for local testing
ENV PORT=8080

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
