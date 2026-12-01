# Living Office — Room geometry increment

Stacked feature branch on PR #2, not merged. Implements persistent rectangular rooms, adjustable dimensions and four door orientations, open door offsets, drag-and-drop in a separate admin room editor, low 3D walls and open passage markers. The existing furniture editor shows room outlines. Geometry is shared between renderer, editor, navigation and server validation.

SQLite adds an idempotent rooms table. Room mutations use the existing admin RBAC and active/queued task protection. Geometry checks reject bounds/corridor violations, overlaps, blocked doors, and inaccessible desks or room entrances. Navigation uses a half-unit grid and checks continuous sampled segments for obstacle clearance; layout edits invalidate existing movement paths. No new runtime dependencies.

Limits: fixed single floor, rectangular non-overlapping rooms, one always-open door per room, no dynamic collision between agents, no arbitrary polygonal walls, no full room template system. Actual 3D visual acceptance requires Chromium CI; local unit checks do not prove browser compatibility. Real provider login and live model calls remain out of scope.

The parent v0.2 PR remains gated by its queued CI; do not merge either PR until the corresponding head and integrated base are verified.
