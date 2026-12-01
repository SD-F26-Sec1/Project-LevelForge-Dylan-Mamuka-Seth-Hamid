# LevelForge

LevelForge is a browser-based 2D platformer with a built-in level editor. Creators can build a level on a tile grid, save it, publish it to a public gallery, and send a link so anyone can play it. Players can browse the gallery, search levels by name, and play without installing anything.

Final project for CIS 3296 Software Design, Temple University, Fall 2026.

**Team 4:** Dylan Lanza · Mamuka Kvezereli · Seth Hoong · Hamid Damala

## ⚡ Quick Start for Graders

Nothing to install. Everything below works on the live site in any desktop browser.

**Live site: https://levelforge-frontend.onrender.com**

> The site runs on Render's free tier, which sleeps when nobody has used it for a while. The first page load can take up to a minute. If Browse or Home says it could not load levels, wait 30 seconds and refresh.

| Feature | How to try it |
|---|---|
| Tutorial | Click **Start here: play the tutorial** on the first page (or open [`/#tutorial`](https://levelforge-frontend.onrender.com/#tutorial)). Arrow keys move, Up or Space jumps, R restarts. |
| Accounts | Click **Sign up**. Usernames are 3 to 32 letters, numbers, `_` or `-`. Passwords are 6 to 72 characters. You are logged in right after. |
| Level editor | Click **Create**. A tips panel explains the tools the first time (open it again with **Tips**). Paint ground with the mouse, right-click to erase, keys 1 to 6 switch tools. Place a **Spawn** and a **Goal**. |
| Playtest | Click **▶ Playtest** in the editor. The level opens in a popup. Esc closes it. |
| Beat before publish | **Publish** stays locked until you reach the goal in a playtest. Change any tile and it locks again. |
| Publish and share | Log in, type a level name and click **Publish**. Use **Copy link** and open the link in another browser or a private window to play the level without an account. |
| Browse and search | Click **Browse**. Search by level name or creator, and sort by **Most played** or **Newest**. Click a card to play. Each card shows its plays, clears and best time. |
| Best times and leaderboard | Finish a published level while logged in. On the level's page, click **🏆 Leaderboard** to see the top 10 fastest clears (one personal best per player). |
| Delete your levels | Log in and open **Home**. Your levels are listed there with a **Delete** button. Deleting asks for confirmation and cannot be undone. |
| Report a level | Log in, then click **Report** on a level card in Browse and give a reason. |
| Moderation | Moderators are the usernames listed in the `LEVELFORGE_MODERATORS` setting on the Render backend. A moderator sees a **Moderation queue** at the bottom of Browse, where they can mark a report as under review, resolved or rejected, add a note, and unpublish the level. An unpublished level leaves Browse and its share link stops working. |
| Custom art | In the editor, open **Custom art (optional)** and upload a PNG, JPEG, GIF or WebP image (up to 256 KB) for the ground, spikes, checkpoint, goal or player. Save or publish to keep it. |
| Game controller | Plug in or pair an Xbox, PlayStation or Switch Pro controller and press any button once. Stick or d-pad moves, A (Cross) jumps, Start restarts. |

To run LevelForge on your own computer instead, see [Installation](#installation) and [Run Instructions](#run-instructions-local-development).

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
- A redesigned site with About, Home, Browse, Play and Editor pages, plus separate Log in and Sign up pages (#27). All styles live in `frontend/src/style.css` (#26).
- A Browse page that combines the public gallery and search: search by level or creator, and sort by most played or newest (#31). Each level counts its plays.
- Game controller support for Xbox, PlayStation and Switch Pro controllers (#20).
- Custom art uploads: creators can replace the ground, spikes, checkpoint, goal and player art with their own images (#12).
- Reporting levels with a reason, and a moderation queue where moderators can review reports, add a note, and unpublish a level (#11).
- A Java and Spring Boot backend with a REST API, PostgreSQL storage through Spring Data JPA, and server-side checks before a level can be published.
- Playtesting a level directly in the editor with an isolated snapshot (#5).
- Beat-before-publish verification: publishing unlocks only after the creator beats their own level (#41).
- A built-in tutorial level (`/#tutorial`), linked as **Start here** on the About and Home pages.
- A "How to build and play" tips panel that opens the first time someone visits the editor, and a **Tips** button to open it again.
- Level ownership: only a level's author can save over it, and someone else's unpublished level is hidden. Sign-up checks usernames and passwords on both the frontend and the backend.
- Completion stats: every published level counts its plays (one per run, including restarts) and clears, and keeps its best time (#45).
- A top 10 leaderboard of the fastest clears for each level, with one personal best per player (#47).
- Creators can delete their own levels from the Home page (#46).
- Frontend, backend, and database deployed on Render.

Still in progress (see the project board):

- Rating levels (#10). Levels have a `ratings` field, but there is no way to rate a level yet.

### Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/levels` | Lists the levels you can open: published and guest levels plus your own drafts (moderators see all) |
| GET | `/api/levels?published=true` | Lists published levels, newest first (used by the gallery) |
| GET | `/api/levels?query=<text>&page=<n>` | Searches published levels by name, 20 results per page |
| GET | `/api/levels/{slug}` | Gets one level by its slug (used by share links). Someone else's unpublished level answers 404 |
| POST | `/api/levels` | Creates or updates a level (another user's level answers 403) |
| POST | `/api/levels/{slug}/publish` | Publishes a level (login required) |
| POST | `/api/levels/{slug}/unpublish` | Removes a level from the gallery (login required, author only) |
| POST | `/api/levels/{slug}/play` | Counts one play (one run) of a level and returns the new total |
| POST | `/api/levels/{slug}/clear` | Records a finished run with body `{"timeMs": <number>}`, updates the clear count and best time, and adds a logged-in player's time to the leaderboard |
| GET | `/api/levels/{slug}/leaderboard` | Gets the level's top 10 fastest clears |
| DELETE | `/api/levels/{slug}` | Deletes a level (login required, author only) |
| POST | `/api/auth/register` | Creates an account (400 with a message if the username or password breaks the sign-up rules) |
| POST | `/api/auth/login` | Logs in and returns a JWT |
| GET | `/api/auth/whoAmI` | Returns the logged-in username |
| POST | `/api/reports` | Reports a level with a reason (login required) |
| GET | `/api/reports` | Lists reports (moderators only) |
| PATCH | `/api/reports/{id}` | Reviews a report: sets its status, an optional note, and can unpublish the level (moderators only) |
| POST | `/api/assets` | Uploads a custom art image as multipart field `file` (login required; PNG, JPEG, GIF or WebP, up to 256 KB, 50 per user) and returns its `uri` |
| GET | `/api/assets/{id}` | Gets an uploaded image |

Requests that need a login send the JWT as `Authorization: Bearer <token>`. The backend root URL does not serve a webpage. Use `/api/levels` to check that the API is up.

### Level Format

A stored level document has a `slug`, a `name`, the level itself as JSON text in `data`, and server-managed fields (`author`, `published`, `publishedAt`, `ratings`, `plays`, `clears`, `bestTimeMs`).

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

See the [LevelForge Project Board](https://github.com/orgs/SD-F26-Sec1/projects/11) for current priorities.

## 📦 Releases

### v1.0.0: Final Release

- Every feature from v0.1.0 to v0.5.1 in one release, deployed on Render.
- Fix: a play is now counted at the start of every run, including restarts, so a level can no longer show more clears than plays.
- Fix: `GET /api/levels` no longer lists other creators' drafts or levels a moderator took down. The editor sends the login so your own drafts still show up.

### v0.5.1: Completion Stats, Leaderboards and Level Deletion

- Level cards and the play page show how many times each level was played and cleared, and its best time (#45).
- Every level keeps a top 10 of the fastest clears, plus your personal best (#47).
- Creators can delete their own levels from the Home page (#46).

### v0.5.0: Sprint 4, Beta Readiness, Tutorial and Editor Tips

- Built-in tutorial level at `/#tutorial`, linked as **Start here** on the About and Home pages.
- "How to build and play" tips panel the first time someone opens the editor, plus a **Tips** button.
- Playtest fixes: keyboard controls work inside the playtest, the editor is paused while it is open, and Publish unlocks for the exact copy that was beaten (#43).
- The run timer starts on the level's first frame instead of when the page loaded (#43).
- Only a level's author can save over it, the editor's Load list shows only your own levels, and someone else's unpublished level answers 404 (#43).
- Sign-up rules on the frontend and backend, and an expired or bad login token now counts as logged out instead of causing errors (#43).

### v0.4.0: Sprint 3, New UI, Controllers, Custom Art, and Moderation

- Redesigned site with About, Home, Browse, Play and Editor pages, and separate Log in and Sign up pages (#27).
- All styles moved into one CSS file (#26).
- Game controller support (#20).
- Custom art uploads for levels (#12).
- Gallery and search merged into one Browse page, with sorting by most played or newest (#31).
- Reporting levels and a moderation queue (#11).
- Refactors: all API calls now live in `api.ts` (#25), the Phaser scenes were reorganized (#28), and login logic moved into an `AuthenticationService` on the backend.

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

- **http://localhost:5173** for the start page (About when logged out, Home when logged in)
- **http://localhost:5173/#play** to play the sample level
- **http://localhost:5173/#editor** for the level editor
- **http://localhost:5173/#browse** for published levels (old `#gallery` links still work)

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
- `LEVELFORGE_MODERATORS` (comma-separated usernames that can see and review reports)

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

New players can start with the tutorial level at `/#tutorial` (the **Start here** button on the About and Home pages). It is built into the frontend, so it loads even while the backend is waking up. `/#play` loads the sample level, and a share link (`/#play/<slug>`) loads that level instead.

## Accounts

Use **Sign up** (`/#signup`) to create an account, then **Log in** (`/#login`). After logging in, the Home page shows your levels. Usernames are 3 to 32 letters, numbers, `_` or `-`, and passwords need at least 6 characters.

The login is remembered in the browser until the token expires, so the editor can publish levels with it. You do not need an account to play, browse the gallery, or save a level. Levels saved while logged in belong to your account: only you can open your unpublished levels or save over them, and the editor's **Load** list shows only your levels. Levels saved without an account are shared by all guests.

## How to Use the Level Editor

Open the **Editor** page or go to `/#editor`. A saved level opens at `/#editor/<slug>`.

The first time you open the editor in a browser, a **How to build and play** panel explains the tools, playtesting and publishing. Open it again any time with the **Tips** button next to the page title. The editor ignores keys and clicks while the panel is open.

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

The level is saved, made public, and a **Share link** appears with **Copy link** and **Open** buttons. Anyone with the link can play the level, and it shows up in the public gallery. The server also checks the level before publishing (for example, it must have a goal), and only the level's author can change or unpublish a published level. Once a level is unpublished, its share link stops working for everyone except its author.

## Browsing and Searching Levels

Open the **Browse** page or go to `/#browse`. It lists every published level with its name, creator, and play count. Use the search box to find levels by name or creator, and switch between **Most played** and **Newest**. Click a level card to play it.

### Reporting a Level

Logged-in players can report a published level and give a reason. Moderators (the usernames in `LEVELFORGE_MODERATORS`) see a **Moderation queue** on the Browse page, where they can mark a report as under review, resolved or rejected, add a note, and unpublish the level. An unpublished level disappears from Browse and its share link stops working.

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
    dto/         UserBodyDto.java, AssetInfo.java,
                 CreateLevelReportRequest.java, ReviewLevelReportRequest.java
    model/       LevelDocument.java, User.java, Asset.java, LevelReport.java
    repo/        LevelRepository.java, UserRepository.java,
                 AssetRepository.java, LevelReportRepository.java
    service/     LevelService.java, LevelValidator.java, JwtService.java,
                 LevelForgeUserDetailsService.java, AuthenticationService.java,
                 AssetService.java, LevelReportService.java
    web/         LevelController.java, AuthController.java,
                 AssetController.java, LevelReportController.java
  src/main/resources/
    application.properties
  src/test/java/edu/temple/levelforge/service/
    LevelServiceTest.java, LevelValidatorTest.java, AssetServiceTest.java

frontend/
  .env.example
  index.html
  src/
    main.ts            app entry, page switching
    router.ts          URL hash routes (#about, #home, #browse, #play, #tutorial, #editor, #login, #signup)
    api.ts             every call to the backend
    ApiClient.ts       login token client
    game.ts            Phaser game size and setup
    PlayScene.ts       game runtime
    EditorScene.ts     level editor
    editorModel.ts     editor state, undo/redo
    editorToolbar.ts   editor toolbar, save/load/publish, share link
    controls.ts        keyboard and game controller input
    assetLoader.ts     loads custom art for a level
    customAssets.ts    custom art slots and checks
    entities.ts        checkpoints and goal
    playProgress.ts    respawn and finish tracking
    level.ts           level types and fallback level
    levelLists.ts      sorting and filtering level lists
    textures.ts        generated graphics
    sharing.ts         share links and saved login session
    publishGate.ts     beat-before-publish rule
    tutorialLevel.ts   built-in tutorial level and its how-to-play steps
    editorTips.ts      editor tips text and "seen once" flag
    style.css          all site styles
    ui/                shared page pieces (header, level cards, pixel text, tile art, editor tips dialog)
    views/             pages: about, auth, browse, editor, home, play
  tests/
    controls.test.ts, customAssets.test.ts, editorModel.test.ts, editorTips.test.ts,
    levelLists.test.ts, playProgress.test.ts, publishGate.test.ts, router.test.ts,
    sharing.test.ts, tutorialLevel.test.ts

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
