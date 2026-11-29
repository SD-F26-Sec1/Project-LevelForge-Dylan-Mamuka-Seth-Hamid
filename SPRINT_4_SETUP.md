# Sprint 4 Setup & Production Database Verification

**Date:** Mon 11/23/2026 – Mon 11/30/2026  
**Scrum Master:** Hamid Damala  
**Project:** LevelForge (CIS 3296 Software Design, Fall 2026, Temple University)  
**Team 4:** Dylan Lanza, Mamuka Kvezereli, Seth Hoong, Hamid Damala  

---

## 1. Production Database Expiry Verification (`levelforge-db`)

### Findings & Timeline
* **Database Instance:** `levelforge-db` (PostgreSQL on Render Free Tier)
* **Creation Date:** October 30, 2026 (via blueprint commit `314d761`)
* **Render Free Database Policy:** Free databases expire **30 days** after creation and are permanently deleted **14 days** later.
* **Calculated Expiry Date:** **Sunday, November 29, 2026**
* **Status:** **EXPIRES BEFORE THE FINAL PROJECT DEADLINE (12/04/2026).**

### Action & Resolution Options
1. **Option A (Seamless):** Upgrade `levelforge-db` to the \$7/month Starter plan in the Render Dashboard through Dec 4 to prevent any downtime or data loss.
2. **Option B (Free Re-seed):** Create a fresh new PostgreSQL instance on Render, run automatic migrations/seeders via Spring Boot (`SampleLevelLoader.java`), and update `DB_HOST`, `DB_PORT`, and `DB_PASSWORD` in the backend environment.

---

## 2. Production Environment Security Hardening

The backend reads `JWT_SECRET` and `LEVELFORGE_MODERATORS` from environment variables, falling back to a static repository development key if unset.

### Required Render Configuration (for `levelforge-backend`)
Set under **Render Dashboard > levelforge-backend > Environment** once the fix PR merges:

| Environment Variable | Recommended Production Value | Description |
|---|---|---|
| `JWT_SECRET` | `6Qir7aSzUGUr+BeGmqgYrDLHoh2GZxUqf5n04gT/tz4=` | Cryptographically secure 32-byte Base64 key (generated via secure RNG matching `openssl rand -base64 32`) |
| `LEVELFORGE_MODERATORS` | `Dylan,Mamuka,Seth,Hamid` | Comma-separated list of team member usernames authorized to access the moderation queue |

---

## 3. Sprint 4 Project Board Setup

**Project Board:** [LevelForge Project Board #11](https://github.com/orgs/SD-F26-Sec1/projects/11)

### Cards Moved to "Done"
* **#5: Playtest custom levels & Beat-Before-Publish gate** — Playtesting from editor with state retention; publish button locked until creator beats level once.
* **#41: Beta readiness & gameplay bug fixes** — Fixed playtest controls, run timer, level ownership, sign-up validation, and bad token error handling.

### Sprint 4 Backlog & Story Point Estimates

| Issue # | Title | Points | Owner | Description |
|:---:|---|:---:|:---:|---|
| **#10** | Level Ratings System | 5 | Dylan / Seth | Star rating UI on Play/Browse; backend rating submission and average calculation. |
| **#43** | Database Keep-Alive / Migration | 2 | Hamid | Handle Render database expiry before 11/29 to ensure demo stability through 12/4. |
| **#44** | Production Env Configuration | 1 | Hamid | Set `JWT_SECRET` and `LEVELFORGE_MODERATORS` on Render after fix PR merges. |
| **#45** | Moderation Flow Verification | 2 | Mamuka | Test report submissions as player, review queue as moderator, and unpublish action. |
| **#46** | End-to-End Beta Testing & Polish | 3 | Mamuka / Dylan | Test playtest gate, guest/auth level creation, gamepad controls, and custom assets. |
| **#47** | Final Release (v0.5.0) & Docs | 3 | Seth / Hamid | Tag final release, write release notes, update README API docs and architecture diagrams. |
| **#48** | Final Scrum Report & Presentation | 3 | Hamid | Compile meeting logs, burndown, individual contributions, and presentation slides. |

---

## 4. Showcase & Tutorial Levels

A set of 6 balanced levels prepared for the live gallery (`#play/<slug>`):
1. **Tutorial: First Steps** — Onboarding level teaching movement, small gap jumps, hazard jumping (`^`), checkpoints, and the goal.
2. **Castle Ramparts** — Elevated brick platforms, spike moats, and 2 intermediate checkpoints.
3. **Skyward Spire** — Vertical climb testing jump height and rhythm above a hazard pit.
4. **Cavern of Peril** — Tight ceiling clearances, narrow stepping stones, and spike hazards.
5. **Speedrun Sprint** — Horizontal momentum and continuous dash navigation.
6. **Emerald Grove (Custom Art)** — Showcases custom art asset slots (`ground`, `spikes`, `goal`).
