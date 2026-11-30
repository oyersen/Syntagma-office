# v0.2 — Immersive Workforce
## Start
Node.js 22.13+ (22 LTS latest or 24 recommended), npm install, npm run start:v2. First run requires SYNTAGMA_ADMIN_PASSWORD (12–128 characters), local env only. Username admin. No default password. http://127.0.0.1:4180. SQLite data/v2.sqlite; v1 JSON remains separate. v1 remains available via npm start.
PowerShell:
```powershell
git pull
npm install
$env:SYNTAGMA_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Admin parolası' -AsSecureString)).Password
npm run start:v2
```
After initial setup, the variable can be removed from the shell with Remove-Item Env:SYNTAGMA_ADMIN_PASSWORD. Do not commit credentials. For real providers use existing .env configuration and SETUP.md.
## Implemented on branch
- Local login/logout; eight-hour hashed session cookies; scrypt passwords, no default credential; CSRF header/host/origin checks; server-side ADMIN/OPERATOR/VIEWER; rate limit.
- Admin views: agents, departments as agent attributes, users with edit/reset/revocation, furniture, provider configuration status, tasks and audit.
- SQLite persistence; independent WebGL office using Three.js 0.183.2 (MIT, npm package license). Stylized procedural humanoids, animated limbs, orbit/zoom, raycast selection, message labels, idle walking.
- Drag/drop map editor and numeric coordinate/rotation controls; desk, meeting table, sofa, shelf, plant; collision and corridor validation. Half-unit static-obstacle pathfinding; no dynamic avatar collision.
- Ordered 1–8 agent workflow, actual model output handoffs, meeting review event, persistent messages; optional consultation with allowlisted selected peers and max two extra calls; real output marker only, demo synthetic explicitly. No automatic paid fallback or retry.
## Limits
Not a Claw3D fork or native integration; real accounts and upstream gateway still unverified. Fixed office footprint with configurable furniture, not arbitrary floor/room geometry. Provider mapping uses server .env; no secret editor. Consultation limited to one per workflow, no unrestricted autonomous chat or tool execution. Review meeting is a bounded workflow representation, not open-ended group conversation. No token cost metering, queue cancellation, multi-tenant, public deployment or penetration test. Polling 500ms, no WebSocket. Local HTTP cookie intentionally not Secure; loopback only. No v1 automatic history migration. Do not expose to LAN/Internet.
## Acceptance
See CI pull request #2. Browser tests exercise login, WebGL, drag/drop, agent creation, handoff and consultation, reload, mobile and logout. Backend tests verify role enforcement, password and session revocation, layout constraints, navigation and bounded model routing with mocks. No real paid inference in tests.
