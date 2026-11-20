# LevelForge

LevelForge is a browser-based 2D platformer with a built-in level editor. Creators can build a level on a tile grid, save it, publish it to a public gallery, and send a link so anyone can play it. Players can browse the gallery, search levels by name, and play without installing anything.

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

Creating platformer levels can be expensive or difficult for people without experience using game development tools. LevelForge makes platformer level design more accessible by giving creators a browser-based editor and a place to share what they build.

Every level is a single JSON document, and that one format drives the editor, the game runtime, and the backend. This keeps saving, publishing, and sharing simple.

## Current Status

The current release includes:

- A TypeScript and Phaser frontend bundled with Vite.
- A tile-based 2D platformer with running, jumping, platform collisions, spikes, pits, checkpoints, and a goal.
- A level editor with painting, erasing, undo/redo, long scrolling levels, spawn, checkpoints, and a goal.
- Saving and loading custom levels through the backend.
- User registration and login, with hashed passwords and JWT authentication.
- Publishing a level and getting a share link that opens it straight into play mode.
- A public gallery that lists every published level, newest first.
- Searching levels by name.
- A Java and Spring Boot backend with a REST API, PostgreSQL storage through Spring Data JPA, and server-side checks before a level can be published.
- Playtesting a level directly in the editor with an isolated snapshot (#5).
- Beat-before-publish verification: publishing unlocks only after the creator beats their own level.
- Frontend, backend, and database deployed on Render.

Still in progress (see the project board):

- Rating levels (#10). Search works; ratings are not stored yet.

### Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/levels` | Lists all saved levels |
| GET | `/api/levels?published=true` | Lists published levels, newest first (used by the gallery) |
| GET | `/api/levels?query=<text>&page=<n>` | Searches levels by name, 20 results per page |
| GET | `/api/levels/{slug}` | Gets one level by its slug (used by share links) |
| POST | `/api/levels` | Creates or updates a level |
| POST | `/api/levels/{slug}/publish` | Publishes a level (login required) |
| POST | `/api/levels/{slug}/unpublish` | Removes a level from the gallery (login required, author only) |
| POST | `/api/auth/register` | Creates an account |
| POST | `/api/auth/login` | Logs in and returns a JWT |
| POST | `/api/assets` | Uploads a custom art image as multipart field `file` (login required; PNG, JPEG, GIF or WebP, up to 256 KB, 50 per user) and returns its `uri` |
| GET | `/api/assets/{id}` | Gets an uploaded image |

Requests that need a login send the JWT as `Authorization: Bearer <token>`. The backend root URL does not serve a webpage. Use `/api/levels` to check that the API is up.

### Level Format

A stored level document has a `slug`, a `name`, the level itself as JSON text in `data`, and server-managed fields (`author`, `published`, `publishedAt`, `ratings`).

The level JSON in `data` contains:

- `formatVersion`: Version of the level format.
- `tileSize`: Size of each tile.
- `spawn`: Player starting position.
- `rows`: Array of strings representing the level layout.
- `entities`: Optional checkpoint and goal locations.
- `assets`: Optional custom art, for example `{"ground": "/api/assets/<id>"}`. Slots are `ground`, `spikes`, `checkpoint`, `goal` and `player`. Any slot that is missing uses the built-in art.

Tile symbols:

- `#`: Solid platform or ground.
- `.`: Empty space.
- `^`: Spikes (hazard).

## Planned Features

- Rating levels (#10).
- Reporting levels and moderation tools (#11).
- Controller support (#20).

See the [LevelForge Project Board](https://github.com/orgs/SD-F26-Sec1/projects/11) for current priorities.

## 📦 Releases

### v0.3.0: Sprint 2, Publishing, Sharing, Gallery, and Search

- Publish a level from the editor and get a share link (#8).
- Share links (`/#play/<slug>`) open the level straight into play mode.
- Public gallery of published levels (#9).
- Search levels by name (#10, search part).
- The login session is remembered in the browser so the editor can publish with it.

### v0.2.0: Sprint 1, Level Editor, Save/Load, and Accounts

- Tile-based level editor (#3).
- Checkpoints, goal, and pit respawn (#6).
- Save and load custom levels (#4).
- User registration and login (#7).

### v0.1.0: Proof of Concept

- Browser-based Phaser platformer with movement, jumping, and collisions.
- Hazard tiles with player respawning.
- Spring Boot backend and PostgreSQL with sample levels.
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

This runs the backend unit tests and creates the runnable JAR in `backend/target/` (for example `levelforge-backend-0.1.0.jar`).

### Frontend

From the repository root:

```bash
cd frontend
npm install
npm run build
```

The production build is created in `frontend/dist/`.

Run the frontend unit tests with Node's built-in test runner:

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

Wait for the Spring Boot application to finish starting. The backend runs at `http://localhost:8080`.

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

Then open:

- **http://localhost:5173** to play
- **http://localhost:5173/#editor** for the level editor
- **http://localhost:5173/#gallery** for the public gallery

## ☁️ Production Deployment on Render

The repository includes a `render.yaml` Blueprint configuration for deploying the project on Render.

The deployment consists of:

| Resource | Render service |
|---|---|
| Database | `levelforge-db` |
| Backend | `levelforge-backend` |
| Frontend | `levelforge-frontend` |

Render redeploys the frontend and backend automatically when `main` changes. The free tier sleeps when idle, so the first request can take up to a minute.

### Deployment Setup

1. Log in at https://dashboard.render.com.
2. Select **New + → Blueprint**.
3. Connect your GitHub account if necessary.
4. Select the LevelForge repository.
5. Render detects the `render.yaml` file.
6. Review the resources and apply the Blueprint.

### Environment Variables

The deployment uses environment variables to configure the database connection, frontend API address, CORS, and login tokens.

Backend variables:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `LEVELFORGE_CORS_ALLOWED_ORIGIN`
- `JWT_SECRET` (optional locally; set a strong secret in production)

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
- **Game controller:** Left stick or d-pad to move, A (Cross on PlayStation) or d-pad up to jump, Start to restart. Works with Xbox, PlayStation and Switch Pro controllers over USB or Bluetooth. Press any button once after the page loads so the browser detects it.
- **Spikes (`^`) and pits:** Touching spikes or falling off the bottom respawns you at your last checkpoint (or the start).
- **Blue flags:** Checkpoints. Touch one and it turns green; that's where you respawn now.
- **Checkered flag:** The goal. Reaching it finishes the level and shows your time and deaths.

The **Play** tab loads the sample level. A share link (`/#play/<slug>`) loads that level instead.

## Accounts

The register and login forms are below the game.

1. Enter a username and password in the **Register** form and submit it.
2. Log in with the same details in the **Login** form.

The login is remembered in the browser until the token expires, so the editor can publish levels with it. You do not need an account to play, browse the gallery, or save a level.

## How to Use the Level Editor

Open the **Level Editor** tab or go to `/#editor`.

- **Left click or drag:** Paint with the selected tool. **Right click or drag:** Erase.
- **Tools (keys 1 to 6):** Ground, Spikes, Erase, Spawn, Checkpoint, Goal.
- **Ctrl/Cmd+Z:** Undo (a whole drag is one step). **Ctrl/Cmd+Shift+Z** or **Ctrl+Y:** Redo.
- **Scrolling:** Mouse wheel, arrow keys, middle-click drag, or the bar under the level.
- **Level length:** Painting near the right edge adds 20 columns automatically, and the **− 10 / + 10** buttons change it by hand (20 to 1000 columns).
- **Clear:** Reset to a blank level (can be undone).
- **Playtest (▶ Playtest):** Test the level right away. A modal play session opens with a live copy of your level. Falling or touching spikes respawns you without modifying the editor.
- **Save / Load:** Name the level and save it to the backend, or pick a saved level to load it back into the editor.

Rules that keep every level playable: there is only one goal (placing it again moves it), the spawn, checkpoints, and goal never share a cell, and ground or spikes cannot be painted over them. The info line under the toolbar warns when a level has no goal.

### Beat-Before-Publish Rule

To prevent impossible or untested levels from flooding the gallery, LevelForge requires creators to beat their own level before publishing:
1. Place a goal entity and configure your hazards/platforms.
2. Click **▶ Playtest** to launch the playtest session.
3. Reach the checkered goal flag. Upon completion, the level is verified and the **Publish** button unlocks.
4. If you modify any tile or entity in the level after beating it, the Publish button automatically re-locks until the updated version is beaten again.

### Publishing and Sharing a Level

1. Log in (see [Accounts](#accounts)).
2. Beat your level in a playtest (see [Beat-Before-Publish Rule](#beat-before-publish-rule)).
3. Enter a level name and click **Publish**.

The level is saved, made public, and a **Share link** appears with **Copy link** and **Open** buttons. Anyone with the link can play the level, and it shows up in the public gallery. The server also checks the level before publishing (for example, it must have a goal), and only the level's author can change or unpublish a published level.

## Public Gallery

Open the **Public Gallery** tab or go to `/#gallery`. It lists every published level, newest first, with its name, creator, and publish date. Click **Play level** on a card to play it.

## Searching Levels

Use the search box below the game to find levels by name. Matching levels are listed with their name, author, and publish date. Playing a level straight from the search results and showing ratings are still being worked on (#10).

## Level Format Example

```json
{
  "formatVersion": 1,
  "tileSize": 16,
  "spawn": { "x": 2, "y": 18 },
  "rows": ["....", "....", "####"],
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

We use a branch and pull request workflow. Team members should not push directly to `main`.

```bash
git checkout main
git pull
git checkout -b your-branch-name

# Make changes
git add .
git commit -m "Describe your change"
git push -u origin your-branch-name
```

Then open a pull request on GitHub and request a teammate review. Link the pull request to its issue on the project board.

## Project Layout

```text
backend/
  Dockerfile
  pom.xml
  src/main/java/edu/temple/levelforge/
    LevelForgeApplication.java
    bootstrap/   SampleLevelLoader.java
    config/      CorsConfig.java, SecurityConfig.java, JwtAuthenticationFilter.java
    dto/         UserBodyDto.java
    model/       LevelDocument.java, User.java
    repo/        LevelRepository.java, UserRepository.java
    service/     LevelService.java, LevelValidator.java, JwtService.java,
                 LevelForgeUserDetailsService.java
    web/         LevelController.java, AuthController.java
  src/main/resources/
    application.properties
  src/test/java/edu/temple/levelforge/service/
    LevelServiceTest.java, LevelValidatorTest.java

frontend/
  .env.example
  index.html
  src/
    main.ts            app entry, routing (#play, #editor, #gallery), save/publish
    PlayScene.ts       game runtime
    EditorScene.ts     level editor
    editorModel.ts     editor state, undo/redo
    editorToolbar.ts   editor toolbar, save/load/publish, share link
    entities.ts        checkpoints and goal
    playProgress.ts    respawn and finish tracking
    level.ts           level types and fallback level
    textures.ts        generated graphics
    ApiClient.ts       login client
    authentication.ts  register and login forms
    sharing.ts         share links and saved login session
    gallery.ts         public gallery
    searchLevel.ts     level search
    publishGate.ts     beat-before-publish helper (not wired in yet, #5)
  tests/
    editorModel.test.ts, playProgress.test.ts, publishGate.test.ts, sharing.test.ts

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

For local development, make sure the backend is running at `http://localhost:8080` and check the browser console. On Render, wait up to a minute for the backend to wake up.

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
