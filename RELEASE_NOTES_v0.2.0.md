# LevelForge v0.2.0 — Editor Playtesting

> Draft release text. Publish this as GitHub release tag `v0.2.0` **after**
> the playtest changes are merged to `main`, so the Render deploy (which
> auto-deploys from `main`) picks them up. Do not tag it from a feature
> branch.

## What is new

- **Playtest custom levels from the editor.** Click **▶ Playtest** in the
  level editor toolbar, or press **P**, to launch PlayScene with the level
  exactly as it is right now. Saving to the backend is not required first,
  so an unsaved draft can be tried out immediately.
- **Return to the editor intact.** Press **Esc** or click
  **← Back to editor** to come back. The editor is put to sleep during the
  playtest, not stopped, so unsaved edits, undo/redo history, and scroll
  position are preserved. Deaths and checkpoints during a playtest never
  change the edited level.
- **Beat-before-publish.** The editor's **Publish** button is locked until
  the creator beats the level once in a playtest. Editing the level locks it
  again until the changed level is beaten.
- **Playtest controls.** Arrow keys to move, Up/Space to jump,
  **R** to restart the playtest run, **Esc** to return to the editor.

Everything from v0.1.0 is still included: the browser-based Phaser
platformer, player movement/jumping/platform collisions, hazard tiles with
respawning, checkpoints and a goal, the Spring Boot backend with its REST
API, PostgreSQL with sample levels, and Render deployment.

## Live link

- **Live demo (frontend):** https://levelforge-frontend.onrender.com
- **Open the editor directly:** https://levelforge-frontend.onrender.com/#editor
- **Backend API:** https://levelforge-backend.onrender.com/api/levels

Note: Render's free services spin down when idle, so the first load after a
period of inactivity can take up to about a minute. That is a Render free-tier
behaviour, not a LevelForge error — just wait for the page/API to respond.

## Run steps

### Try the live demo

1. Open https://levelforge-frontend.onrender.com/#editor
2. Paint a level, or use the blank level (it already has ground, a spawn,
   and a goal).
3. Click **▶ Playtest**, play the level, then press **Esc** to return to
   the editor and keep editing.

### Run locally

```bash
# Database (needs Docker Desktop running)
docker compose up -d db

# Backend, in a second terminal
cd backend
mvn spring-boot:run        # http://localhost:8080

# Frontend, in a third terminal
cd frontend
npm install
npm run dev                # http://localhost:5173/#editor
```

Then open http://localhost:5173/#editor, edit a level, and click
**▶ Playtest** (or press **P**). Press **Esc** to return to the editor.

### Verify the build and tests

```bash
cd frontend
npm test                   # frontend unit tests
npm run build              # TypeScript + Vite production build
```

## How to create this release on GitHub (after merging to main)

```bash
git checkout main
git pull
git tag -a v0.2.0 -m "v0.2.0 - Editor playtesting"
git push origin v0.2.0
```

Then on GitHub, go to **Releases → Draft a new release**, choose tag
`v0.2.0`, and paste the "What is new" and "Live link" sections above as
the description. Once Render finishes deploying `main`, confirm the live
demo shows the Playtest button in the editor before announcing the release.

Or, with the GitHub CLI (from a checkout of `main`):

```bash
gh release create v0.2.0 --title "v0.2.0 - Editor Playtesting" --notes-file RELEASE_NOTES_v0.2.0.md
```

## For the course report — copy/paste

> LevelForge v0.2.0 is deployed live at
> https://levelforge-frontend.onrender.com (editor:
> https://levelforge-frontend.onrender.com/#editor). From the editor,
> **▶ Playtest** launches the current custom level in PlayScene without
> requiring a save, and **Esc** returns to the editor with unsaved edits
> intact. The backend API is at
> https://levelforge-backend.onrender.com/api/levels.
