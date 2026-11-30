# SYNTAGMA 0.2 — Immersive Workforce

Status: approved user requirements captured; implementation and acceptance pending. This document is not evidence of working features.

## Product experience
- Actual WebGL 3D office with human-like animated avatars, orbit camera, zoom, selectable agents, visible desks and meeting spaces.
- Adaptable floor plans: create, rename, move, rotate and delete rooms, desks and furniture; persist layout and agent desk assignments. Validate placement and navigable paths.
- Idle avatars wander inside permitted zones; assigned avatars walk to desks; handoff events trigger walking to a colleague; meetings bring assigned avatars to a common room. Show status and conversation bubbles; open transcript and job detail on click.
- Visual motion is derived from real runtime events. Idle movement is decorative and never initiates paid inference. No fabricated dialogue or completed work. Accessible reduced-motion option.

## Runtime
Separate agent identity, role, provider, model reference, workspace, permissions, current activity and persistent session. Event types: task.created, task.assigned, agent.working, handoff.requested, message.sent, message.received, meeting.started, meeting.ended, task.completed, task.failed. Each has ID, timestamp, actor, task/correlation ID and sanitized payload. Durable history and reconnect replay; bounded loops, concurrency and token/cost budgets; no silent paid fallback.
The orchestrator authorizes and routes real structured handoffs. Agents may request another agent, but the engine validates the destination, remaining budget and policy before execution. Distinguish actual conversation messages from decorative animation. OpenClaw remains an external runtime; evaluate Claw3D gateway reuse vs custom React Three Fiber scene in a pinned upstream proof-of-concept. Do not label native 3D integration done before test.

## Administration
Routes proposed: /login, /office, /admin, /admin/agents, /admin/layouts, /admin/providers, /admin/tasks, /admin/users, /admin/audit, /admin/settings.
- Login/logout; initial admin created locally with no default credential. Hash passwords (scrypt or Argon2id); cookie sessions HttpOnly, SameSite=Strict; secure cookies under HTTPS, session expiry, revoke on logout, rate limits, CSRF and host/origin checks.
- Roles: ADMIN (manage users, permissions, agent configs, layouts, budgets), OPERATOR (assign work and monitor), VIEWER (read only). Enforce server-side; never trust client role. No plaintext credentials or gateway tokens in browser/API logs.
- CRUD agents, departments, office layouts, user accounts, provider configuration; provider secrets server-side; connection tests explicitly labeled as config vs real inference. Task queue, approve/reject, pause/cancel where supported, timeline and exports. Audit user/admin mutations.
- SQLite persistence for users, sessions, agents, layouts, tasks, messages, events and audit. Schema migrations and backups; migrate v0.1 history or retain export. Local single-tenant initially, multi-tenant only after isolation tests.

## Delivery order
1. Authentication/RBAC, database, admin shell and migration.
2. Dynamic agent registry, task routing, communication/event service and audit.
3. WebGL office, navigation/collision, avatar animation and editable/persisted layout.
4. Real provider/Gateway/Claw3D smoke tests and responsive browser acceptance.

## Acceptance scenarios
- Anonymous access denied to all task/admin APIs; login and logout revoke session; viewer cannot write; operator cannot administer. Test session fixation, CSRF, brute-force limits, credential redaction.
- Admin creates five agents, assigns providers and desks, moves a desk, refreshes and sees the same layout.
- A demo task triggers visibly distinct idle → walking → working → handoff → meeting → completed/failed state events; avatars follow valid paths and transcript matches the event IDs; label demo messages as synthetic.
- Real authorized run: two agents exchange actual messages; transcript reflects provider replies; rate-limit failure terminates bounded workflow with accurate visual state.
- Desktop and mobile Chromium tests, visual review, performance measurements, reduced motion, reconnect and restart recovery. Test with mock and real runtime separately.
- Keep v0.1 demo operational while implementing; merge only tested changes. No automatic costs or public deployment.

## Proposed technology (not final until verified)
ReactJS, Ant Design for admin, Three.js/React Three Fiber or reuse pinned Claw3D renderer; Node backend, SQLite, SSE initially or WebSocket for bidirectional events. Verify upstream dependency/asset licenses and current package compatibility before adoption.
