# LevelForge

LevelForge is a browser-based 2D platformer featuring a tile-based game environment. Players can explore levels, move through platforms, jump, and avoid hazards. The project is being developed toward a complete level creation and sharing platform, where users will eventually be able to build, publish, and play custom levels directly in their browser.

Final project for CIS 3296 Software Design, Temple University, Fall 2026.

**Team 4:** Dylan Lanza · Mamuka Kvezereli · Seth Hoong · Hamid Damala

## 🔗 Project Links

| Resource | Link |
|---|---|
| Live Demo | [LevelForge on Render](https://levelforge-frontend.onrender.com) |
| Latest Release | [GitHub Releases](https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases) |
| Project Board | [LevelForge Project Board](https://github.com/orgs/SD-F26-Sec1/projects/11) |
| Backend API | [LevelForge API](https://levelforge-backend.onrender.com/api/levels) |

## Project Description

Creating platformer levels can be expensive or difficult for people without experience using game development tools. LevelForge aims to make platformer game design more accessible by providing a browser-based environment for playing and eventually creating custom levels.

The project uses a JSON-based level format shared between the backend and frontend. This provides a foundation for level editing, storage, and sharing.

## Current Status

LevelForge currently has a deployed proof of concept demonstrating the frontend, backend, and database working together.

The current implementation includes:

- A TypeScript and Phaser frontend bundled with Vite.
- A tile-based 2D platformer with player movement and jumping.
- Platform collisions and hazard tiles that respawn the player when touched.
- Checkpoints and a goal in the level editor/gameplay flow.
- Playtesting from the level editor: play the current level, unsaved, and return to the editor with its edits intact.
- Beat-before-publish: the editor's Publish button stays locked until the creator beats the level once in a playtest.
- A Java and Spring Boot backend providing REST API endpoints.
- PostgreSQL database integration through Spring Data JPA.
- Sample levels stored in PostgreSQL and retrieved through the backend API.
- Frontend and backend services deployed on Render, with a PostgreSQL database.

### Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/levels` | Retrieves all saved levels |
| GET | `/api/levels/{slug}` | Retrieves a specific level by its slug |
| POST | `/api/levels` | Saves a level |

The deployed API currently returns sample level records, including `sample-hazards` and `sample-hazards-2`.

The backend root URL does not serve a webpage. Use the `/api/levels` endpoint to access the API.

### Level Format

Levels are stored as JSON documents containing:

- `formatVersion`: Version of the level format.
- `tileSize`: Size of each tile.
- `spawn`: Player starting position.
- `rows`: Array of strings representing the level layout.
- `entities`: Optional checkpoint and goal locations.

Tile symbols:

- `#` — Solid platform or ground.
- `.` — Empty space.
- `^` — Hazard tile.

## Planned Features

The following features are planned for future development:

- User accounts and login.
- Publishing levels to a public gallery with shareable links.
- Browsing, searching, and rating levels.
- Reporting levels and moderation tools.
- Custom asset uploads.

See the [LevelForge Project Board](https://github.com/orgs/SD-F26-Sec1/projects/11) for current development priorities.

## 📦 Releases

### v0.2.0 — Editor Playtesting

Playtest support for custom levels, on top of everything in v0.1.0.

It includes:

- **Playtest custom levels:** from the level editor, click **▶ Playtest** (or press **P**) to launch PlayScene with the level exactly as it is right now. No save to the backend is required first.
- **Return to the editor intact:** press **Esc** or click **← Back to editor** to return. The editor is put to sleep during the playtest, not stopped, so unsaved edits, undo/redo history, and scroll position are preserved. Deaths and checkpoints during a playtest never change the edited level.
- **Playtest controls:** the usual play controls apply (arrow keys, jump, **R** to restart the playtest run).
- **Beat-before-publish:** the **Publish** button stays locked (🔒) until you reach the goal in a playtest of the level. Editing the level locks it again.

**Live Demo:** https://levelforge-frontend.onrender.com

**Release:** created as tag `v0.2.0` on GitHub after the playtest changes are merged to `main` — see `RELEASE_NOTES_v0.2.0.md` in the repository root for the full release text. Until then, the latest published release is listed at [View all releases](https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases).

### v0.1.0 — Proof of Concept

The first release establishes the initial deployed version of LevelForge.

It includes:

- Browser-based Phaser platformer.
- Player movement, jumping, and platform collisions.
- Hazard tiles with player respawning.
- Spring Boot backend and REST API.
- PostgreSQL database integration with sample levels.
- Render deployment for the frontend and backend.

**Live Demo:** https://levelforge-frontend.onrender.com

**Release History:** [View all releases](https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases)

## Installation

The following tools are required to run the project locally.

| Tool | Version | Used for |
|---|---|---|
| Git | Recent version | Cloning the repository |
| Node.js | 22 LTS | Frontend |
| npm | 10 or newer | Frontend dependencies |
| JDK | 21 | Backend |
| Maven | 3.9 or newer | Building the backend |
| Docker Desktop | Recent version | Running PostgreSQL locally |

### macOS (Homebrew)

If Homebrew is not installed, install it from https://brew.sh.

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

Install the required tools using their official websites:

- Node.js 22 LTS: https://nodejs.org
- JDK 21: https://adoptium.net
- Maven: https://maven.apache.org/download.cgi
- Docker Desktop: https://www.docker.com/products/docker-desktop/

### Check Your Setup

Run the following commands:

```bash
java -version
mvn -version
node --version
npm --version
docker --version
```

Then clone the repository:

```bash
git clone https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid.git
cd Project-LevelForge-Dylan-Mamuka-Seth-Hamid
```

## Build Instructions

### Backend

From the repository root:

```bash
cd backend
mvn clean package
```

The runnable JAR is created in:

```text
backend/target/levelforge-backend-0.2.0.jar
```

### Frontend

From the repository root:

```bash
cd frontend
npm install
npm run build
```

The production build is created in:

```text
frontend/dist/
```

Run frontend unit tests with Node's built-in test runner:

```bash
cd frontend
npm test
```

## Run Instructions (Local Development)

Make sure Docker Desktop is running. Use three terminal tabs from the repository folder.

### 1. Start the Database

```bash
docker compose up -d db
```

This starts PostgreSQL 16 on port `5432` using the local development database configuration.

The default local credentials are for development only. Never use them as production credentials or commit production passwords to GitHub.

### 2. Start the Backend

In a separate terminal tab, from the repository root:

```bash
cd backend
mvn spring-boot:run
```

Wait for the Spring Boot application to finish starting.

The backend runs at:

```text
http://localhost:8080
```

Check the API:

```bash
curl http://localhost:8080/api/levels
```

### 3. Start the Frontend

Open another terminal tab, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** to play, or **http://localhost:5173/#editor** for the level editor.

## ☁️ Production Deployment on Render

The repository includes a `render.yaml` Blueprint configuration for deploying the project on Render.

The deployment consists of:

| Resource | Render service |
|---|---|
| Database | `levelforge-db` |
| Backend | `levelforge-backend` |
| Frontend | `levelforge-frontend` |

### Deployment Setup

1. Log in at https://dashboard.render.com.
2. Select **New + → Blueprint**.
3. Connect your GitHub account if necessary.
4. Select the LevelForge repository.
5. Render detects the `render.yaml` file.
6. Review the resources and apply the Blueprint.

### Environment Variables

The deployment uses environment variables to configure the database connection, frontend API address, and CORS settings.

Backend variables:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `LEVELFORGE_CORS_ALLOWED_ORIGIN`

Frontend variable:

- `VITE_API_BASE`

These values must be configured in Render. Database passwords and other secrets should remain in Render's environment settings and must never be committed to GitHub.

### Deployed URLs

- Frontend: https://levelforge-frontend.onrender.com
- Backend API: https://levelforge-backend.onrender.com/api/levels

## How to Play

- **Arrow keys:** Move.
- **Up arrow or Space:** Jump.
- **R:** Restart the level.
- **Esc (playtest only):** Return to the level editor. In normal play mode there is no editor to return to, so Esc does nothing there.
- **Spikes (`^`) and pits:** Touching spikes or falling off the bottom respawns you at your last checkpoint (or the start).
- **Blue flags:** Checkpoints. Touch one and it turns green; that's where you respawn now.
- **Checkered flag:** The goal. Reaching it finishes the level and shows your time and deaths.

The current proof of concept focuses on playing sample levels and using the level editor. Public level-sharing features are planned for future development.

## How to Use the Level Editor

Open the **Level Editor** tab or go to `/#editor`.

- **Left click or drag:** Paint with the selected tool. **Right click or drag:** Erase.
- **Tools (keys 1 to 6):** Ground, Spikes, Erase, Spawn, Checkpoint, Goal.
- **Ctrl/Cmd+Z:** Undo (a whole drag is one step). **Ctrl/Cmd+Shift+Z** or **Ctrl+Y:** Redo.
- **Scrolling:** Mouse wheel, arrow keys, middle-click drag, or the bar under the level.
- **Level length:** Painting near the right edge adds 20 columns automatically, and the **− 10 / + 10** buttons change it by hand (20 to 1000 columns).
- **Clear:** Reset to a blank level (can be undone).

Rules that keep every level playable: there is only one goal (placing it again moves it), the spawn, checkpoints, and goal never share a cell, and ground or spikes cannot be painted over them. The info line under the toolbar warns when a level has no goal.

### Playtesting a Custom Level

Click **▶ Playtest** in the toolbar, or press **P** in the editor. This plays the level exactly as it is right now — you do not need to save it first, and it does not need to exist on the backend.

While playtesting, the HUD shows the usual time and death count plus "Esc to return to editor", and a **← Back to editor (Esc)** button sits at the top right. Press **Esc**, click that button, or press **R** to restart the playtest run.

Returning to the editor restores the level you were editing, including unsaved changes, undo/redo history, and scroll position. What happened during the playtest (deaths, checkpoints reached, time) does not change the edited level.

For integration, `EditorScene.getLevel()` returns the current level as `LevelData` (for saving and playtesting), `EditorScene.playtest()` launches PlayScene with that level and sleeps the editor until the playtest ends, and `EditorScene.loadLevel(level)` loads a level into the editor.

### Publishing a Level (Beat-Before-Publish)

The **🔒 Publish** button in the toolbar is disabled until you have beaten your own level once. To unlock it:

1. Make sure the level has a goal (the info line under the toolbar warns when it does not).
2. Click **▶ Playtest** (or press **P**) and reach the goal.
3. Press **Esc** to return to the editor. **Publish** is now enabled; enter a level name and click it.

The unlock applies to the exact level you beat. Changing any tile, the spawn, a checkpoint, or the goal locks Publish again until you beat the changed level. Publishing saves the level to the backend with `published: true` (the API's level documents have a new optional `published` field). The lock is enforced in the editor UI only; the backend does not yet verify that a level was beaten.

### Level Format Example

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

## Stopping Everything (Local Development)

Press `Ctrl + C` in the backend and frontend terminal tabs.

Then stop the database:

```bash
docker compose down
```

## Contributing

We use a branch and pull request workflow. Team members should avoid pushing directly to `main`.

```bash
git checkout main
git pull
git checkout -b your-branch-name

# Make changes
git add .
git commit -m "Describe your change"
git push -u origin your-branch-name
```

Then open a pull request on GitHub and request a teammate review. Link the pull request to its corresponding issue on the project board.

## Project Layout

```text
backend/
  Dockerfile
  src/main/java/edu/temple/levelforge/
    LevelForgeApplication.java
    model/
      LevelDocument.java
      User.java
    repo/
      LevelRepository.java
      UserRepository.java
    web/
      LevelController.java
      AuthController.java
    config/
      CorsConfig.java
      SecurityConfig.java
    dto/
      UserBodyDto.java
    bootstrap/
      SampleLevelLoader.java
  src/main/resources/
    application.properties

frontend/
  .env.example
  index.html
  src/
    main.ts
    PlayScene.ts
    EditorScene.ts
    editorModel.ts
    editorToolbar.ts
    textures.ts
    entities.ts
    playProgress.ts
    publishGate.ts
    level.ts
  tests/
    editorModel.test.ts
    playProgress.test.ts
    publishGate.test.ts

render.yaml
docker-compose.yml
```

## Pinned Versions

| Component | Version |
|---|---|
| Phaser | 3.90.0 |
| Vite | 7.3.6 |
| TypeScript | 5.9.3 |
| Spring Boot | 3.3.4 |
| PostgreSQL | 16 |
| Java | 21 |

## Troubleshooting

**Docker command not found or cannot connect to Docker daemon**

Make sure Docker Desktop is installed and running.

**Frontend cannot reach the backend**

For local development, make sure the backend is running at `http://localhost:8080` and check the browser console.

**Backend connection refused on port 5432**

Make sure the local PostgreSQL container is running:

```bash
docker compose ps
```

**Wrong Java version**

Run `java -version` and `mvn -version` to confirm Java 21 is being used. Set `JAVA_HOME` if multiple JDK versions are installed.

**Node command not found after Homebrew installation**

Make sure Node.js is included in your PATH. Re-run the PATH configuration commands from the macOS installation section if necessary.

**Port already in use**

Check whether another process is using the required port. The backend defaults to port `8080`, while the Vite development server defaults to port `5173`.

## License

The code in this repository is intended to use the MIT License. Phaser is MIT licensed, and Spring Boot is licensed under Apache 2.0.