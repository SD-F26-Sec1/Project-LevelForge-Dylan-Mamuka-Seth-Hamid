## Week 2 Progress

**Scrum Master:** [Name of this week's Scrum Master]

### Sprint Goal

Let creators try out and validate their own levels before sharing them: playtest a level straight from the editor, only allow publishing a level after its creator has beaten it, and ship the result as release v0.2.0 on Render.

### Sprint Backlog

| # | Item | Points | Owner | Status |
|---|---|---|---|---|
| 5 | Playtest custom levels: ▶ Playtest button in the editor launches PlayScene with `getLevel()`, Esc returns with edits intact | 3 | Hamid | Done, pending merge to `main` |
| – | Beat-before-publish rule: Publish unlocks after the creator beats the level once (re-locks on any edit) | 2 | Hamid | Done, pending merge to `main` |
| – | Create the v0.2.0 GitHub release (description, live link, run steps) | – | Hamid | Ready: release notes written; tag after merge |
| – | Make sure the Render deploy works and add the live link to the report | – | Hamid | Config fixed (backend DB env vars); verify live site after merge |
| – | Update the README for new build/run steps | – | Hamid | Done |

### Progress Notes

- Playtest runs on an unsaved copy of the level, so deaths and checkpoints never change the level being edited. The editor sleeps during the playtest, which keeps unsaved edits, undo history and scroll position.
- The publish gate remembers the beaten level by content, so editing a level after beating it requires beating it again. It is enforced in the editor UI only; server-side verification is not yet implemented.
- Frontend unit tests: 42 passing (`npm test`); production build passes (`npm run build`).
- Fixed a Render deploy issue: `render.yaml` provided `DATABASE_URL`, but the backend reads `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD`. These are now wired from `levelforge-db`.

### Live Link

- Live demo: https://levelforge-frontend.onrender.com (editor: https://levelforge-frontend.onrender.com/#editor)
- Backend API: https://levelforge-backend.onrender.com/api/levels
- Release: https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases (v0.2.0 once tagged)
