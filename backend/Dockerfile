
# =============================================================
# Multi-stage Dockerfile — LevelForge Spring Boot Backend
# Stage 1: Build the application using Maven and JDK 21
# Stage 2: Run the application using JRE 21
# =============================================================

# ---- Stage 1: Build with Maven ----
FROM maven:3.9-eclipse-temurin-21-alpine AS builder

WORKDIR /build

# Copy Maven configuration and download dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -q

# Copy source code and build the executable JAR
COPY src ./src
RUN mvn clean package -DskipTests -q

# ---- Stage 2: Runtime ----
FROM eclipse-temurin:21-jre-alpine AS runtime

# Create a non-root user
RUN addgroup -S levelforge && adduser -S levelforge -G levelforge

WORKDIR /app

# Copy the built JAR from the builder stage
COPY --from=builder /build/target/levelforge-backend-*.jar app.jar

RUN chown levelforge:levelforge app.jar

USER levelforge

# Render assigns PORT at runtime
ENV PORT=8080

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
