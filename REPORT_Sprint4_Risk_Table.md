# Risk Management & RMMM Plan (Pressman Ch. 26)

**Project:** LevelForge (CIS 3296 Software Design, Fall 2026)  
**Authors:** Team 4 (Dylan Lanza, Mamuka Kvezereli, Seth Hoong, Hamid Damala)  

---

## 1. Risk Table

| # | Risk Description | Category | Prob. ($P$) | Impact ($I$) | Risk Exposure ($RE$) | Risk Mitigation (Prevention) | Risk Monitoring (Indicators) | Risk Management (Contingency) |
|:---:|---|:---:|:---:|:---:|:---:|---|---|---|
| **R1** | **Free Database Expiry (Render 30-Day Limit)** | Technical / Infra | **85%** | **Catastrophic** | **High** | Calculate exact 30-day lifecycle upon deployment; maintain automated PostgreSQL bootstrap seeders in Spring Boot (`SampleLevelLoader.java`). | Scrum Master weekly audit of Render Dashboard status banner; monitor automated API health checks (`/api/levels`). | Upgrade `levelforge-db` to the \$7/month Starter plan before expiration, or pre-stage a replica PostgreSQL instance and swap environment connection strings. |
| **R2** | **Free-Tier Web Service Cold Starts** | Technical / Perf | **95%** | **Marginal** | **Moderate** | Document 50-second idle container spin-up latency in README and evaluation instructions; implement lightweight client loading spinners. | Monitor Time to First Byte (TTFB) in browser network inspection during initial session requests. | Warm up the backend Docker container by sending automated HTTP requests to `/api/levels` 5 minutes prior to live evaluations or presentations. |
| **R3** | **Merge Conflicts & Late Pull Requests** | Project / Process | **50%** | **Critical** | **Moderate** | Enforce small, single-responsibility PRs; rebase active branches onto `main` daily; require peer review approval before merging. | Track branch divergence and open PR aging in the GitHub repository and Discord development channels. | Conduct immediate live pair-programming sessions via Discord screen-share to manually resolve merge conflicts with the original author. |
| **R4** | **Team Availability Over Thanksgiving Break** | Resource / Schedule | **80%** | **Critical** | **High** | Front-load Sprint 4 core functionality prior to 11/25; establish asynchronous Discord check-in threads and explicit task assignments. | Conduct a mid-sprint milestone audit on Wednesday 11/25 to assess individual sprint progress. | Triage the Sprint 4 backlog; preserve core acceptance criteria (ratings, security) and defer non-essential cosmetic polish to "Future Work". |
| **R5** | **Scope Creep vs. Engine & Playability Stability** | Product / Scope | **40%** | **Critical** | **Moderate** | Establish a strict feature freeze following Sprint 3; enforce strict Definition of Done (DoD) before adding new feature cards. | Scrum Master monitors Sprint Backlog items against original project requirements during weekly planning. | Cut or defer secondary feature proposals (e.g., animated tiles, user profile avatars, comment threads) to post-course development. |
| **R6** | **Dev Secret Exposure & Authorization Flaws** | Technical / Security | **45%** | **Critical** | **Moderate** | Parameterize `JWT_SECRET` and `LEVELFORGE_MODERATORS` via environment variables; restrict default keys strictly to local development. | Audit Render cloud service environment variables against local `application.properties` settings. | Generate a cryptographically secure 32-byte Base64 key, apply it to the production environment, and rotate all active user sessions. |
| **R7** | **Cross-Browser & Gamepad Incompatibilities** | Technical / Quality | **25%** | **Marginal** | **Low** | Build on standardized HTML5 Gamepad APIs and Phaser WebGL/Canvas pipelines; enforce cross-browser test sweeps (Chrome, Firefox, Edge). | Perform multi-device manual testing during sprint reviews across various controller models (Xbox, PlayStation, Switch Pro). | Implement seamless keyboard fallback (WASD / Arrows) when gamepads are disconnected or when vendor axis mapping diverges. |

---

## 2. Detailed RMMM Narrative

### 1. Database Expiry and Cold Starts (Render Hosting)
* **Mitigation:** Deployment date documented; automatic database seeder (`SampleLevelLoader.java`) ensures rapid re-initialization if a replacement database is provisioned.
* **Monitoring:** Weekly dashboard reviews by the Scrum Master; status pings on `/api/levels`.
* **Management:** Upgrade to paid Starter tier ($7/mo) for presentation week or point backend env vars to a fresh PostgreSQL instance.

### 2. Merge Conflicts and Late Pull Requests
* **Mitigation:** Strict branch-and-PR policy, daily rebasing onto `main`, and peer reviews.
* **Monitoring:** Commit graph audits during standups and PR aging checks in Discord.
* **Management:** Pair-resolution sessions on Discord followed by clean verification via `mvn test` and `npm test`.

### 3. Team Availability Over Thanksgiving Break
* **Mitigation:** Sprint 4 planning front-loaded on Monday 11/23; asynchronous Discord threads used for daily updates.
* **Monitoring:** Mid-sprint check-in on Wednesday 11/25.
* **Management:** Scope adjustment to protect core rubric deliverables.

### 4. Scope Creep vs. Core Engine Stability
* **Mitigation:** Feature freeze after Sprint 3; all post-Sprint 3 ideas triaged to Future Work.
* **Monitoring:** Sprint backlog capacity tracking by the Scrum Master.
* **Management:** Relocate unscheduled features (sound effects, enemy AI, comment threads) to the final presentation's Future Extensions slide.

### 5. Security & Authentication Hardening
* **Mitigation:** Dynamic environment injection for `JWT_SECRET` and `LEVELFORGE_MODERATORS`.
* **Monitoring:** Review of authentication filter PRs and production Render configuration.
* **Management:** Emergency rotation of JWT secret via Render dashboard environment tab.

### 6. Browser & Hardware Input Compatibility
* **Mitigation:** Adherence to W3C Gamepad API specs with 0.25 deadzone threshold in `controls.ts`.
* **Monitoring:** Multi-browser matrix testing (Chrome, Firefox, Edge) with multiple gamepad controllers.
* **Management:** Automatic, graceful fallback to keyboard WASD/Arrow controls.
