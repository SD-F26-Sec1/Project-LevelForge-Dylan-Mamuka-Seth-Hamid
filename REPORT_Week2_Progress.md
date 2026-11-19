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
- Frontend unit tests: 60 passing (`npm test`); production build passes (`npm run build`).
- Fixed a Render deploy issue: `render.yaml` provided `DATABASE_URL`, but the backend reads `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD`. These are now wired from `levelforge-db`.

### UML Sequence Diagram: Playtesting from the Editor

```mermaid
sequenceDiagram
    autonumber
    actor Creator
    participant Toolbar as EditorToolbar (HTML DOM)
    participant Main as main.ts
    participant EditorScene as EditorScene (Phaser)
    participant Gate as PublishGate
    participant PlayScene as PlayScene (Playtest Phaser)

    Creator->>Toolbar: Click "▶ Playtest" button
    Toolbar->>Main: playtestLevel()
    Main->>EditorScene: getLevel()
    EditorScene-->>Main: level snapshot (LevelData copy)
    Main->>EditorScene: getArt()
    EditorScene-->>Main: art snapshot
    Main->>Main: Mount & show modal <dialog> overlay
    Main->>PlayScene: Boot temporary Phaser.Game(level, art, onBeaten)
    
    rect rgb(30, 35, 50)
        Note over Creator,PlayScene: Playtest Session
        Creator->>PlayScene: Arrow keys / Jump
        alt Creator hits hazard or pit
            PlayScene->>PlayScene: respawn() at last checkpoint (editor untouched)
        else Creator reaches Goal entity
            PlayScene->>PlayScene: completeLevel() & showCompleteBanner()
            PlayScene->>Main: onBeaten(level)
            Main->>Toolbar: markPlaytestBeaten()
            Toolbar->>Gate: markBeaten(level)
            Gate->>Gate: Store level fingerprint
            Toolbar->>Gate: canPublish(currentLevel) -> returns true
            Toolbar->>Toolbar: Enable Publish button & update tooltip
        end
    end

    Creator->>Main: Click "✕ Close playtest" or Esc key
    Main->>PlayScene: destroy(true) & remove dialog overlay
    Note over Creator,EditorScene: Creator returns to editor with all edits, undo history & scroll intact
    
    opt Creator edits any tile after beating
        Creator->>EditorScene: Paint / Erase tile
        EditorScene->>Toolbar: emit(LEVEL_CHANGED)
        Toolbar->>Gate: canPublish(newLevel) -> returns false
        Toolbar->>Toolbar: Disable Publish button until re-beaten
    end
```

#### Plain-English Walkthrough

1. **Triggering Playtest:** In the level editor, the creator clicks the **▶ Playtest** button in the toolbar.
2. **Snapshotting the Level:** `main.ts` calls `EditorScene.getLevel()`, returning an isolated deep copy of the current grid, spawn location, and entities, alongside `EditorScene.getArt()` for any custom textures.
3. **Modal Overlay:** A `<dialog id="playtest-overlay">` is mounted on top of the DOM and opened with `.showModal()`, keeping the underlying editor game intact without resetting its canvas, camera scroll, or undo/redo stacks.
4. **Isolated Gameplay:** A secondary `Phaser.Game` runs `PlayScene` inside the dialog. Deaths or checkpoint triggers during playtesting only mutate local play progress and never bleed into the editor's level model.
5. **Goal Completion & Gate Notification:** When the creator touches the goal entity, `PlayScene.completeLevel()` stops physics, displays the victory banner, and calls the `onBeaten` callback.
6. **Publish Gate Verification:** `onBeaten` invokes `markPlaytestBeaten()`, causing `PublishGate` to hash and store the beaten level's exact content fingerprint.
7. **Publish Button Unlocked:** The toolbar re-evaluates `gate.canPublish(scene.getLevel())`, which now returns `true`. The **Publish** button is immediately enabled and its tooltip informs the user that publishing is unlocked.
8. **Exiting Playtest:** The creator closes the dialog via the close button or the `Esc` key. The playtest Phaser instance is cleanly destroyed, and the creator is right back in the editor.
9. **Tamper Protection:** If the creator changes even a single tile or entity after beating the level, `EditorEvents.LEVEL_CHANGED` fires, `gate.canPublish()` detects the fingerprint mismatch, and the Publish button immediately re-locks until the altered version is beaten again.

### Sprint 2 Retrospective

| Team Member | What went well | What could be better | One improvement |
|---|---|---|---|
| **Hamid Damala** | The decoupled architecture (`getLevel()` snapshotting, independent `PublishGate` logic, and modal overlay) made integrating Playtest and Beat-Before-Publish clean and completely non-destructive to the editor canvas or undo history. Vitest/Node test runner allowed rapid verification. | Staging and coordination of environment variables across Render and local configurations caused minor deployment friction early in the sprint. | Add automated GitHub Actions CI workflow to run backend and frontend builds and unit tests on every pull request prior to review. |
| **Dylan Lanza** | *[Add your input here]* | *[Add your input here]* | *[Add your input here]* |
| **Mamuka Kvezereli** | *[Add your input here]* | *[Add your input here]* | *[Add your input here]* |
| **Seth Hoong** | *[Add your input here]* | *[Add your input here]* | *[Add your input here]* |

### Live Link

- Live demo: https://levelforge-frontend.onrender.com (editor: https://levelforge-frontend.onrender.com/#editor)
- Backend API: https://levelforge-backend.onrender.com/api/levels
- Release: https://github.com/SD-F26-Sec1/Project-LevelForge-Dylan-Mamuka-Seth-Hamid/releases (v0.2.0 once tagged)
