# LevelForge

LevelForge is a browser-based 2D platformer with a built-in level editor and level sharing. Players can build their own levels from premade tiles and assets, publish them to a public gallery, and play levels made by other creators — all without installing anything beyond a web browser.

Final project for **CIS 3296 Software Design**, Temple University, Fall 2026.

**Team 4:** Dylan Lanza · Mamuka Kvezereli · Seth Hoong · Hamid Damala

---

## 🔗 Project Links

| Resource | Link |
|---|---|
| **Live Demo** | https://levelforge-frontend.onrender.com *(available after v0.1.0 deploy)* |
| **Latest Release** | [Releases page](https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases) |
| **Project Board** | [GitHub Project Board #11](https://github.com/orgs/SD-F26-Sec1/projects/11) |
| **Backend Health** | https://levelforge-backend.onrender.com/api/levels |

---

## Project Description

Tools for making platformer levels either cost money (like Super Mario Maker) or take a long time to learn (like full game engines). LevelForge is aimed at casual gamers who want to try level design without that barrier.

Every level is stored as a single JSON document, so one data model drives the editor, the game runtime, and the gallery.

---

## Current Status

The project currently contains our proof of concept, which shows the full stack working together:

- A **TypeScript + Phaser** frontend, bundled by Vite, renders a tile grid and runs arcade physics (running, jumping, collision, hazards with respawn).
- A **Java + Spring Boot** backend exposes `GET /api/levels`, `GET /api/levels/{slug}` and `POST /api/levels`, storing level documents in **PostgreSQL** through Spring Data JPA.
- The frontend loads the level from the backend at startup instead of hardcoding it, so the game runtime, the HTTP layer, and the database are all exercised in one run.
- The level format is plain JSON (a tile size, a spawn point, and one string per row where `#` is solid, `.` is empty, and `^` is a hazard).
- A **level editor** (Sprint 1) at `/#editor` lets you paint ground and spikes, place the spawn, checkpoints and a goal, make levels as long as you want, and undo/redo.

---

## Planned Features

- Level editor with a tile palette, drag-and-drop placement, undo, and playtesting
- User accounts and login
- Publishing levels to a public gallery with shareable links
- Browsing, searching, and rating levels
- Reporting levels and moderation tools
- Custom asset uploads (later sprint)

See the [project board](https://github.com/orgs/SD-F26-Sec1/projects/11) for current priorities.

---

## 📦 Releases

### [v0.1.0 — Proof of Concept Deployment (Walking Skeleton)](https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases/tag/v0.1.0)
- Full-stack deployed to Render via `render.yaml` Blueprint (PostgreSQL + Spring Boot backend + Vite/Phaser static site).
- API URL moved to `VITE_API_BASE` environment variable — no hardcoded production URLs in source.
- CORS origin moved to `LEVELFORGE_CORS_ALLOWED_ORIGIN` env var — no hardcoded origins in source.
- Multi-stage `Dockerfile` for the backend (JDK 21 build → JRE 21 slim runtime, non-root user).
- Secrets and `.env` files excluded via `.gitignore`; `.env.example` provided as a template.
- Live demo: https://levelforge-frontend.onrender.com

---

## Installation

You need the following installed before running the project.

| Tool | Version | Used for |
|---|---|---|
| Git | any recent | cloning the repo |
| Node.js | 22 LTS (npm 10) | frontend |
| JDK | 21 | backend |
| Maven | 3.9 or newer | building the backend |
| Docker Desktop | any recent | running PostgreSQL 16 |

### macOS (with Homebrew)

If you don't have Homebrew, install it from https://brew.sh first.

```bash
brew install openjdk@21 maven node@22
brew install --cask docker-desktop

sudo ln -sfn /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk \
             /Library/Java/JavaVirtualMachines/openjdk-21.jdk
echo 'export JAVA_HOME=$(/usr/libexec/java_home -v 21)' >> ~/.zshrc
echo 'export PATH="$JAVA_HOME/bin:/opt/homebrew/opt/node@22/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### Windows and Linux

- Node.js 22 LTS: https://nodejs.org
- JDK 21: https://adoptium.net (Temurin 21)
- Maven: https://maven.apache.org/download.cgi
- Docker Desktop: https://www.docker.com/products/docker-desktop/

### Check your setup

```bash
java -version      # should say 21
mvn -version       # should show "Java version: 21"
node --version     # should say v22
docker --version
```

Then clone the repo:

```bash
git clone https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid.git
cd Project-LevelForge-Dylan-Mamuka-Seth-Hamid
```

---

## Build Instructions

**Backend** (produces a runnable jar):

```bash
cd backend
mvn clean package
```

The jar is created at `backend/target/levelforge-backend-0.1.0.jar`.

**Frontend** (type-checks and produces a production build):

```bash
cd frontend
npm install
npm run build
```

The built site is created in `frontend/dist/`.

**Frontend unit tests** (Node's built-in test runner, no extra install needed):

```bash
cd frontend
npm test
```

---

## Run Instructions (Local Development)

Make sure Docker Desktop is open, then use three terminal tabs from the repo folder.

### 1. Start the database

```bash
docker compose up -d db
```

This starts PostgreSQL 16 on port 5432 with database `levelforge`, user `levelforge`, password `levelforge`. These are **local development credentials only** — never committed as production secrets.

### 2. Start the backend

```bash
cd backend
mvn spring-boot:run
```

The first run downloads dependencies (this may take a minute). Wait for `Started LevelForgeApplication`. The service runs on `http://localhost:8080`, creates the `levels` table if needed, and seeds one sample level.

Check that it's up:

```bash
curl http://localhost:8080/api/levels/sample-hazards
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** to play, or **http://localhost:5173/#editor** for the level editor.

---

## ☁️ Production Deployment on Render

This repository includes a `render.yaml` Blueprint. To deploy the full stack in one click:

1. Log in to [dashboard.render.com](https://dashboard.render.com).
2. Click **New +** → **Blueprint**.
3. Select this repository.
4. Render detects `render.yaml` and provisions:
   - `levelforge-db` (PostgreSQL 16)
   - `levelforge-backend` (Docker/Spring Boot web service)
   - `levelforge-frontend` (Vite static site)
5. Click **Apply**.

Environment variables (`DATABASE_URL`, `LEVELFORGE_CORS_ALLOWED_ORIGIN`, `VITE_API_BASE`) are injected automatically between services — no manual secret entry required.

---

## How to Play

- **Arrow keys:** move
- **Up arrow or Space:** jump
- **R:** restart the level
- **Spikes (`^`) and pits:** touching spikes or falling off the bottom respawns you at your last checkpoint (or the start)
- **Blue flags:** checkpoints. Touch one and it turns green; that's where you respawn now.
- **Checkered flag:** the goal. Reaching it finishes the level and shows your time and deaths.

The page shows where the level was loaded from before rendering it.

## How to Use the Level Editor

Open the **Level editor** tab (or go to `/#editor`).

- **Left click or drag:** paint with the selected tool. **Right click or drag:** erase.
- **Tools (keys 1 to 6):** Ground, Spikes, Erase, Spawn, Checkpoint, Goal
- **Ctrl/Cmd+Z:** undo (a whole drag is one step). **Ctrl/Cmd+Shift+Z** or **Ctrl+Y:** redo.
- **Scrolling:** mouse wheel, arrow keys, middle-click drag, or the bar under the level
- **Level length:** painting near the right edge adds 20 columns automatically, and the **− 10 / + 10** buttons change it by hand (20 to 1000 columns)
- **Clear:** reset to a blank level (can be undone)

Rules that keep every level playable: there is only one goal (placing it again moves it), the spawn, checkpoints and goal never share a cell, and ground or spikes can't be painted over them. The info line under the toolbar warns when a level has no goal.

For other features: `EditorScene.getLevel()` returns the current level as `LevelData` (for saving and playtesting), `EditorScene.loadLevel(level)` puts a level into the editor, and buttons can be added to the empty `#editor-actions` group in the toolbar.

### Level format

```json
{
  "formatVersion": 1,
  "tileSize": 16,
  "spawn": { "x": 2, "y": 18 },
  "rows": ["....", "...", "####"],
  "entities": [
    { "type": "checkpoint", "x": 20, "y": 18 },
    { "type": "goal", "x": 57, "y": 19 }
  ]
}
```

`rows` has one string per row (`#` ground, `^` spikes, `.` empty). `entities` is optional, so older levels without it still load.

---

## Stopping Everything (Local)

Press `Ctrl + C` in the backend and frontend tabs, then:

```bash
docker compose down
```

---

## Contributing

We use a branch and pull request workflow. Nobody pushes directly to `main`.

```bash
git checkout main
git pull
git checkout -b your-branch-name
# make changes
git add .
git commit -m "Describe your change"
git push -u origin your-branch-name
```

Then open a pull request on GitHub and ask a teammate to review it. Link the PR to its issue on the project board and move the card as you work.

---

## Project Layout

```
backend/                          Spring Boot service
  Dockerfile                      Multi-stage Docker build (JDK 21 → JRE 21 slim)
  src/main/java/edu/temple/levelforge/
    LevelForgeApplication.java    entry point
    model/LevelDocument.java      JPA entity, stores level JSON
    repo/LevelRepository.java     Spring Data repository
    web/LevelController.java      REST endpoints
    config/CorsConfig.java        reads CORS origin from env var
    bootstrap/SampleLevelLoader.java  seeds the sample level
  src/main/resources/application.properties  reads DB & CORS from env vars

frontend/                         Vite + TypeScript + Phaser client
  .env.example                    env var template (commit this; never .env.local)
  index.html
  src/main.ts                     reads API_BASE from VITE_API_BASE env var
  src/PlayScene.ts                renders the level, runs physics, hazards, checkpoints and goal
  src/EditorScene.ts              level editor: grid, painting, spawn, shortcuts
  src/editorModel.ts              editor logic (place/erase/spawn/undo), no Phaser
  src/editorToolbar.ts            HTML tool palette, undo/redo/clear, length, scroll bar
  src/textures.ts                 procedurally drawn art (ground, spikes, flags, sky) shared by both scenes
  src/entities.ts                 Entity base class with onTouch(); Checkpoint and Goal
  src/playProgress.ts             respawn point, deaths, time and completion rules, no Phaser
  src/level.ts                    level format types and offline fallback
  tests/editorModel.test.ts       unit tests for the editor logic (npm test)
  tests/playProgress.test.ts      unit tests for checkpoint, respawn and goal rules

render.yaml                       Render Blueprint (DB + backend + frontend)
docker-compose.yml                PostgreSQL 16 for local development
```

---

## Pinned Versions

| Component | Version |
|---|---|
| Phaser | 3.90.0 |
| Vite | 7.3.6 |
| TypeScript | 5.9.3 |
| Spring Boot | 3.3.4 |
| PostgreSQL | 16 |

---

## Troubleshooting

- **`docker: command not found`** or "Cannot connect to the Docker daemon": Docker Desktop isn't installed or isn't open. Open it and wait for the whale icon to stop animating.
- **"bundled fallback (backend unreachable)"**: The frontend couldn't reach `http://localhost:8080`. Make sure the backend is running and check the browser console.
- **Backend fails with connection refused on port 5432**: The database isn't up yet. Check with `docker compose ps`.
- **Wrong Java version**: Run `java -version` and `mvn -version` and confirm both report 21. Set `JAVA_HOME` if you have several JDKs.
- **`node: command not found`** after Homebrew install: `node@22` isn't on your PATH. Run the `echo ... >> ~/.zshrc` lines from the macOS section, then open a new terminal.
- **Port already in use**: Change `server.port` in `application.properties` (backend) or `server.port` in `vite.config.ts` (frontend). If you move the backend, update `VITE_API_BASE`.

---

## License

MIT for the code in this repository. Phaser is MIT licensed; Spring Boot is Apache 2.0.
