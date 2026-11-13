# LevelForge v0.3.0: Sprint 2, Publishing, Sharing, Gallery, and Search

Sprint 2 release of LevelForge.

**Live demo:** https://levelforge-frontend.onrender.com
(The backend sleeps when idle on Render's free tier, so the first load may take up to a minute.)

## What's new in Sprint 2

**Publish and share levels (#8)**
- Log in, give your level a name, and click **Publish** in the editor.
- The level is saved, made public, and you get a share link with **Copy link** and **Open** buttons.
- Share links (`/#play/<slug>`) open the level straight into play mode.
- The server checks the level before publishing (it must have a goal), and only the author can change or unpublish a published level.
- Your login is remembered in the browser, so you stay logged in while you build.

**Public level gallery (#9)**
- New **Public Gallery** tab (`/#gallery`) lists every published level, newest first, with its name, creator, and publish date.
- Click **Play level** on any card to play it.

**Level search (#10, search part)**
- Search levels by name from the search box below the game. Results show the name, author, and publish date.
- Backend: `GET /api/levels?query=<text>&page=<n>` (20 results per page).

**Fixes**
- The backend starts correctly on both new and existing databases after the ratings column was added.
- Opening a share link starts only the shared level (it no longer also starts the sample level).

## Not in this release

- Playtesting from the editor and the beat-before-publish rule (#5) are still in progress. The `publishGate.ts` helper and its tests are in the repo but not wired into the editor yet.
- Rating levels (#10, ratings part) and playing a level straight from the search results are still in progress.

## How to run it

**Online:** open the live demo link above.
- **Play** plays the sample level.
- **Level Editor** lets you build, save, load, and publish.
- **Public Gallery** lists published levels.
- Register and log in with the forms below the game before publishing.

**Locally:** see the Run Instructions in the README (database with Docker, backend with Maven, frontend with npm).

## Tests

- Backend: 13 unit tests (`mvn test` in `backend`).
- Frontend: unit tests for the editor model, play progress, publish gate, and sharing (`npm test` in `frontend`).

## Contributors

Dylan Lanza, Mamuka Kvezereli, Seth Hoong, Hamid Damala
