# LevelForge - Proof of Concept

Proof of concept for the LevelForge project proposal (Software Design, Temple University).

LevelForge is a browser-based 2D platformer with a built-in level editor and level sharing.
This repository is **not** the game. It is the smallest program that proves the chosen tools
work together: a Phaser game client that loads its level geometry over HTTP from a Spring Boot
service backed by PostgreSQL.

## What this demonstrates

- A TypeScript + Phaser frontend, bundled by Vite, renders a tile grid and runs arcade physics
  (running, jumping, collision) against it.
- A Java + Spring Boot backend exposes `GET /api/levels`, `GET /api/levels/{slug}` and
  `POST /api/levels`, persisting level documents to PostgreSQL through Spring Data JPA.
- The frontend fetches the level from the backend at startup rather than hardcoding it, so
  the game runtime, the HTTP layer and the database are all exercised in one run.
- The level format is plain JSON (a tile size, a spawn point, and one string per row where
  `#` is solid and `.` is empty), which is the format the real editor will read and write.

## Environment

Built and tested on:

- **OS:** macOS 15 (Apple Silicon). Also expected to build on Windows 11 and Ubuntu 24.04.
- **Node.js:** 22 LTS (tested with 22.22.2), npm 10 (tested with 10.9.7)
- **JDK:** 21 (Temurin or OpenJDK)
- **Maven:** 3.9
- **PostgreSQL:** 16 (run through Docker, or installed locally)

Pinned library versions:

| Component | Version |
|---|---|
| Phaser | 3.90.0 |
| Vite | 7.3.6 |
| TypeScript | 5.9.3 |
| Spring Boot | 3.3.4 |
| PostgreSQL JDBC driver | provided by Spring Boot 3.3.4 |

## How to build and run

Three terminals, or run the first two in the background.

### 1. Start the database

```bash
docker compose up -d db
```

This starts PostgreSQL 16 on port 5432 with database `levelforge` and user `levelforge`
(password `levelforge`). If you would rather use a locally installed PostgreSQL, create a
database and user with those names and skip this step. The credentials live in
`backend/src/main/resources/application.properties`.

### 2. Build and run the backend

```bash
cd backend
mvn spring-boot:run
```

Maven downloads the dependencies on first run, compiles the sources, and starts the service on
`http://localhost:8080`. On startup it creates the `levels` table if it does not exist and seeds
one sample level.

Verify it is up:

```bash
curl http://localhost:8080/api/levels/sample
```

To produce a runnable jar instead:

```bash
mvn clean package
java -jar target/levelforge-backend-0.1.0.jar
```

### 3. Build and run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The page reports where the level came from, then renders it.
Arrow keys move, up arrow or space jumps, and falling off the bottom respawns you.

To type-check and produce a production build:

```bash
npm run build
```

## Project layout

```
backend/                        Spring Boot service
  src/main/java/edu/temple/levelforge/
    LevelForgeApplication.java  entry point
    model/LevelDocument.java    JPA entity, stores level JSON
    repo/LevelRepository.java   Spring Data repository
    web/LevelController.java    REST endpoints
    config/CorsConfig.java      allows the Vite dev server to call the API
    bootstrap/SampleLevelLoader.java  seeds the sample level
  src/main/resources/application.properties

frontend/                       Vite + TypeScript + Phaser client
  index.html
  src/main.ts                   fetches the level, boots the game
  src/PlayScene.ts              renders tiles, runs physics
  src/level.ts                  level format types and offline fallback

docker-compose.yml              PostgreSQL 16 for local development
```

## Troubleshooting

- **The page says "bundled fallback (backend unreachable)".** The frontend could not reach
  `http://localhost:8080`. Confirm the backend is running and check the browser console.
- **Backend fails with a connection refused on 5432.** The database is not up yet, or another
  PostgreSQL instance is using the port. Check with `docker compose ps`.
- **Wrong Java version.** Run `java -version` and confirm it reports 21. Maven uses `JAVA_HOME`,
  so set that if you have several JDKs installed.
- **Port already in use.** Change `server.port` in `application.properties` (backend) or the
  `server.port` value in `vite.config.ts` (frontend), and update `API_BASE` in `src/main.ts`
  if you move the backend.

## License

MIT for the code in this repository. Phaser is MIT licensed; Spring Boot is Apache 2.0.
