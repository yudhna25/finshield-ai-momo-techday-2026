# Page Override — Agentic Fraud & SecOps Workspace (`/ops`)

- **Default Theme:** `dark` (ZEN Kaiz Carbon Obsidian `#111111` canvas / `#191919` panels; toggleable in Top Bar).
- **Geometry:** `standard` (`8–12px` controls, `14–16px` panels) + `compact` density (`36–40px` controls).
- **Layout Architecture — Full-Width Precision Command Center (`max-w-[1440px]`):**
  - **Compact Analyst Identity Header:** Session badge (`Verified` / `Demo Signed`), quick `Luật & Eval (N)` drawer trigger, refresh button, sign-out.
  - **6 ZEN Kaiz `MetricCard` Strip:** Inline SVG sparklines (Alert Queue, Active Policies) and SVG circular progress rings (Eval Recall Critical, FPR, p95 Fast-Path, Avg Cost VND) — strictly preserving honest `SEED PRE-RUN` provenance labeling!
  - **3-Column Investigation Workbench (`lg:grid-cols-12` — `3 / 6 / 3` or `4 / 5 / 3` balanced):**
    - *Left (`AlertQueuePanel` + `IncidentStressControls`):* Linear-inspired triage inbox with 3px left severity rail per card, instant search, compact filter tabs, `$0 CSV/JSON` batch upload modal, and collapsible Stress Drill controls.
    - *Center (`AgentTraceStream` + `EntityMuleGraph`):*
      - **`AgentTraceStream`:** ZEN `AIThinkingSteps` horizontal/vertical connected 3-agent telemetry pipeline (`Forensics` -> `Mule Graph` -> `Policy Drafter`) with tool-call mono badges, latency pills, and honest `SIMULATED` fallback disclosure.
      - **`EntityMuleGraph`:** **Custom ReactFlow `entityCard` Nodes** (distinct entity icon, type tag, risk score pill, dormant-age badge e.g. `Ngủ đông 145 ngày`, crisp Carbon Obsidian dark card with hairline semantic border & subtle spotlight), animated directional money-flow edges with mono VND pill labels, **Expand/Fullscreen toggle** (`380px` -> `560px` or modal), and rich bottom **Node Forensics Inspector**.
    - *Right (`PolicyApprovalPanel`):* **ZEN `AIInsightCard` Human-in-the-Loop Gatekeeper** — dramatic visual shift from dashed amber/magenta `DRAFT_BY_AI` (*"AI không có quyền tự phát hành luật"*) -> solid emerald `ACTIVE LIVE` card with 6h TTL countdown + **contextual Closed-Loop verification links** (*"Kiểm chứng trên `/` ↗"* & *"Test trên `/developers` ↗"*).
