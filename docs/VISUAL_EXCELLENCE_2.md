# Visual Excellence — phase 2

Separate successor to phase 1 exact head 2e692b912318b260d48730622583ed2c4da0847c. Keep beta PR #13 and phase 1 PR #14 unchanged while CI is pending.

- Three perspective camera presets: overview, near-overhead and selected-agent focus. Focus tracks selected actor, changes target with selection and falls back to overview when actor is removed. Reset, orbit and bounded zoom remain available. No automatic focus; user explicitly chooses mode.
- Damped camera transitions and shortest-arc walking/conversation rotation; deterministic per-agent pose phases and eye blink. Reduced-motion preference disables temporal transition and blinking. Existing seated pose/desk offset and navigation remain intact.
- Day/evening lighting presets, ambient/key/fill balance and ACES filmic tone mapping. No external assets, networking or new dependencies.
- Responsive camera controls, keyboard-accessible buttons and visible selected state. Disabled controls when WebGL unavailable.

Local Node 22.16.0: eight new pure camera/animation/lighting tests and six previous label tests passed (14/14). E2E assertions for camera mode, focus selection, reset and lighting added to existing WebGL scenario. Full scene integration, screenshot appearance and mobile usability await actual CI. Camera math tests are not a WebGL acceptance test. Avatars remain procedural; professional character assets and department visual identity remain separate follow-up. No live providers, no paid calls, no merge or deployment.
