# AegisTwin AI

## Causal Safety Intelligence for Industrial Incident Prevention

AegisTwin AI is a simulation-first working prototype for detecting, explaining, simulating and resolving compound industrial safety risk before a traditional threshold alarm fires.

The project focuses on one high-impact incident chain:

```text
Hot-work permit + rising gas + ventilation failure + worker presence
```

Traditional gas monitoring systems usually alert only when gas crosses a fixed threshold. In this scenario, the gas level stays below that threshold, so the traditional system remains green. AegisTwin detects the danger earlier because it evaluates the complete accident chain: gas trend, ventilation impairment, active hot work, exposed workers, maintenance state, wind direction and shift handover.

This is intentionally not a full industrial platform. It is a polished MVP designed to demonstrate one flawless closed loop:

```text
Detect -> Explain -> Simulate -> Approve -> Act -> Verify
```

## Live Prototype

Open the app directly:

```text
index.html
```

No installation, database, API key, build command or backend server is required. The prototype is a static HTML, CSS and JavaScript application.

## Repository Contents

```text
AegisTwin_Working_Prototype/
  index.html
  styles.css
  app.js
  README.md
  ARCHITECTURE.md
  DEMO_SCRIPT.md
  data/
    industrial_safety_sample_data.csv
```

### File Responsibilities

| File | Purpose |
| --- | --- |
| `index.html` | Main static application shell and dashboard layout. |
| `styles.css` | Complete industrial dark-mode UI styling, responsive layout, map visuals, risk states and tables. |
| `app.js` | Simulator, risk engine, causal explanation, intervention logic, audit trail and evaluation calculations. |
| `data/industrial_safety_sample_data.csv` | Bundled sample CSV used for transparency and data profiling. |
| `ARCHITECTURE.md` | System architecture summary and module flow. |
| `DEMO_SCRIPT.md` | Three-minute hackathon demo script. |
| `README.md` | Full project explanation and usage guide. |

## Problem Statement

Industrial incidents often do not come from one obvious signal. They emerge from several individually acceptable conditions that combine into a dangerous state.

Example:

- Gas is rising, but still below the alarm threshold.
- Hot work is approved in the same area.
- Ventilation is degraded or failed.
- Workers enter the projected plume.
- Maintenance is active.
- Wind direction shifts toward workers.
- Shift handover creates operational blind spots.

A traditional threshold system may miss this because no single sensor has crossed its alarm point. AegisTwin treats the situation as a causal chain rather than isolated readings.

## Core Demonstration Scenario

The winning demo scenario is:

```text
Zone B: Hot-work area
Time: 10:00 to 10:17
Gas: rising but below 100 ppm
Ventilation: healthy -> degraded -> failed
Permit: hot-work permit active
Workers: three workers enter the affected zone
Wind: direction shifts toward workers
Shift: handover begins
```

At the critical moment:

- Traditional threshold baseline remains green.
- Basic gas + hot-work rule remains green.
- AegisTwin raises a critical compound-risk alert.
- The dashboard explains why the alert fired.
- The simulator compares possible interventions.
- A supervisor approves the recommended action.
- Risk is recalculated and verified after action.

## What The Prototype Does

### 1. Synthetic Plant Simulator

The app includes five scenario presets:

1. `Normal operation`
2. `Gas increase only`
3. `Hot work with elevated gas`
4. `Ventilation failure`
5. `Winning incident chain`

Each scenario emits deterministic plant events with:

- Timestamp
- Zone
- Gas concentration
- Gas rate of rise
- Ventilation state
- Worker count
- Hot-work permit state
- Maintenance state
- Wind direction
- Shift handover state
- Event note for the audit trail

### 2. Live Event Playback

The dashboard simulates real-time ingestion with:

- Scenario selector
- Playback speed selector
- Pause/resume control
- Reset control
- Timeline scrubber
- Live event count

### 3. Baseline Comparisons

The prototype compares three systems.

#### Threshold Baseline

```javascript
gas_ppm >= 100
```

This represents the traditional gas-only threshold alarm.

#### Basic Rule Baseline

```javascript
gas_ppm >= 70 && hot_work_active
```

This represents a simple rule system that considers gas plus an active hot-work permit.

#### AegisTwin Compound Risk

AegisTwin evaluates interaction effects across physical, spatial and operational signals.

### 4. Compound-Risk Engine

The risk engine is interpretable and rule-based. No LLM is used for scoring.

Signals considered:

- Gas concentration
- Gas rate of rise
- Ventilation failed state
- Ventilation degraded state
- Active hot-work permit
- Worker exposure
- Maintenance impairment
- Wind toward workers
- Shift handover

Interaction features:

- Gas x hot work
- Gas x ventilation impairment
- Gas x hot work x worker exposure

The score is clamped to `0..100`.

Risk levels:

| Score | Level |
| --- | --- |
| `0..29` | Safe |
| `30..49` | Watch |
| `50..69` | Warning |
| `70..84` | High |
| `85..100` | Critical |

### 5. Context-Adjusted Threshold Logic

AegisTwin calculates a lower effective critical threshold when the operating context is dangerous.

Examples:

- Active hot work lowers tolerance.
- Failed ventilation lowers tolerance.
- Worker presence lowers tolerance.
- Wind toward workers lowers tolerance.
- Maintenance impairment lowers tolerance.

This lets the prototype show why `safe-looking` gas values can still be dangerous.

### 6. Digital Twin Plant Map

The map shows six plant zones:

| Zone | Meaning |
| --- | --- |
| Zone A | Gas processing |
| Zone B | Hot-work area |
| Zone C | Storage |
| Zone D | Maintenance bay |
| Zone E | Control room |
| Zone F | Muster point |

The map visualizes:

- Zone risk color
- Projected gas plume
- Worker markers
- Active hot-work permit marker
- Ventilation unit state
- Evacuation route toward the muster point

### 7. Causal Explanation Graph

The `Why` view explains the alert using causal nodes:

- Ventilation impairment
- Gas accumulation
- Hot work
- Worker exposure
- Explosion risk
- Injury risk

The graph highlights active causal paths based on the current event. It also shows the top contributing factors that drove the current risk score.

### 8. Safety-Barrier Model

The barrier model makes the prototype feel closer to real industrial safety practice.

Tracked barriers:

- Gas detector
- Ventilation
- Permit control
- Supervisor review
- Evacuation route

Each barrier can be:

- Healthy
- Degraded
- Failed

The dashboard summarizes how many barriers are degraded or unavailable.

### 9. Counterfactual Intervention Simulator

The simulator tests possible actions against the current event state.

Available interventions:

| Intervention | Effect |
| --- | --- |
| Stop hot work | Removes active ignition source. |
| Restore ventilation | Recovers the ventilation barrier and closes maintenance impairment. |
| Evacuate workers | Clears exposed personnel from the plume. |
| Isolate gas source | Reduces gas concentration and rise rate. |
| Stop hot work + restore ventilation | Recommended combined action. |

For each intervention, the app calculates:

- Predicted residual risk
- Risk reduction
- Recommended action state
- Before/after comparison

### 10. Supervisor Approval Workflow

The prototype does not automatically execute safety actions. It follows a human-in-the-loop workflow:

```text
AI recommendation
Supervisor review
Approve or reject
Simulated action
Risk recalculation
Outcome verification
Audit log entry
```

This is important for industrial credibility: AegisTwin supports safety decisions, but a supervisor remains in control.

### 11. Audit Timeline

The audit timeline records:

- Sensor and scenario events
- Risk detection
- Supervisor action
- Outcome verification

This supports explainability, compliance review and incident reconstruction.

### 12. Evaluation Page

The evaluation view computes metrics at runtime from deterministic scenario rows generated by the app.

Metrics shown:

- Precision
- Recall
- F1 score
- False negatives
- Median lead time
- False-negative reduction
- Lead-time gain

This avoids hardcoding fake performance claims. The numbers are calculated by the same in-browser logic that powers the demo.

## Data Notes

The bundled CSV is:

```text
data/industrial_safety_sample_data.csv
```

The provided sample contains:

- `100` rows
- `0` incident-labelled rows
- Max supplied risk around `67.68`

Because the sample file does not contain the full critical winning scenario, the live demo uses deterministic synthetic events designed from the hackathon brief. The CSV is kept in the repo for transparency and auditability.

## Example Event Schema

```json
{
  "timestamp": "10:14",
  "zone_id": "ZONE_B",
  "gas_ppm": 61,
  "gas_rate": 2.6,
  "ventilation_state": "failed",
  "worker_count": 3,
  "hot_work_active": true,
  "maintenance_active": true,
  "wind_direction": "E",
  "shift_change": true
}
```

## Example Risk Explanation

At the critical demo point:

```text
Gas is still below 100 ppm.
Traditional threshold remains green.
Basic gas + hot-work rule remains green.
AegisTwin detects critical compound risk.
```

Why:

- Gas is rising quickly.
- Ventilation has failed.
- Hot-work permit is active.
- Workers are inside the affected zone.
- Maintenance impairment is active.
- Wind direction points toward exposed workers.
- Shift handover increases operational risk.

## How To Run Locally

### Option 1: Open Directly

Open:

```text
index.html
```

### Option 2: Serve Locally

Any static file server works. Example:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Serving locally allows the browser to fetch the bundled CSV profile directly. If opened from disk, the app uses a built-in fallback profile for the CSV summary.

## Demo Walkthrough

1. Open the app.
2. Select `Winning incident chain`.
3. Let playback reach `10:14`, or drag the scrubber there.
4. Confirm that:
   - Threshold baseline is green.
   - Basic rule baseline is green.
   - AegisTwin is critical.
5. Open `Why`.
6. Show the causal graph, contributors and barrier status.
7. Open `Sim`.
8. Select the recommended intervention: `Stop hot work + restore ventilation`.
9. Click `Approve action`.
10. Confirm that risk drops and the audit timeline records verification.
11. Open `Eval`.
12. Show the baseline comparison metrics.

## Three-Minute Pitch Narrative

Industrial accidents often emerge from combinations of individually safe conditions. Existing systems monitor individual sensors. AegisTwin predicts the accident chain.

In this demo, gas is rising but still below the traditional threshold. Ventilation fails, hot work is active and workers enter the plume. Traditional monitoring stays green. AegisTwin recognizes the compound pattern, explains the causal chain, recommends an intervention and verifies that risk is reduced after supervisor approval.

## Design Philosophy

The UI is designed as an industrial control-room prototype:

- Dark theme for high-focus monitoring
- Dense operational information
- Color-coded risk states
- Geospatial evidence through the plant map
- Causal evidence through the graph
- Clear before/after intervention comparison
- Minimal dependencies for easy demo reliability

## Why This Is Useful

AegisTwin demonstrates five capabilities that are important in industrial safety:

1. Earlier warning from compound-risk detection.
2. Explainability through causal evidence.
3. Geospatial context through a digital twin map.
4. Human-approved intervention simulation.
5. Measurable improvement over baseline detectors.

## Current Limitations

This is an MVP, not a production platform.

Known limitations:

- Data is synthetic and deterministic.
- There is no backend service.
- There is no real WebSocket stream.
- No database is attached.
- No authentication or role management is included.
- Plume geometry is illustrative, not fluid-dynamics accurate.
- Evaluation is based on deterministic scenario rows, not a large validated plant dataset.

These choices are deliberate so the demo stays focused, fast and reliable.

## Future Roadmap

Possible next steps:

- FastAPI backend with WebSocket event streaming.
- Persistent audit log in SQLite or PostgreSQL.
- Larger synthetic dataset generator.
- Model calibration using historical incident and near-miss data.
- React or Next.js frontend.
- React Flow causal graph.
- Leaflet or GIS-based plant maps.
- Role-based supervisor approval.
- Exportable compliance reports.
- Real-time integrations with permit, worker tracking and sensor systems.

## Deployment Notes

The project is static and can be deployed to:

- Vercel
- Netlify
- GitHub Pages
- Any static web server

For Vercel, the repo can be imported directly. No build command is required.

Suggested Vercel settings:

```text
Framework Preset: Other
Build Command: None
Output Directory: .
Install Command: None
```

## Technical Summary

| Layer | Implementation |
| --- | --- |
| Frontend | Static HTML, CSS and JavaScript |
| Simulator | Deterministic in-browser event streams |
| Risk engine | Interpretable rule-based scoring |
| Baselines | Threshold and simple rule detectors |
| Causal view | SVG graph and contribution bars |
| Map | SVG plant layout with live risk state |
| Interventions | Counterfactual state simulation |
| Evaluation | Runtime-computed metrics |
| Data | Bundled CSV plus synthetic scenario events |

## Project Status

The prototype is ready for hackathon demonstration:

- Live events update.
- Traditional baseline can miss the incident chain.
- AegisTwin detects compound risk.
- Causal explanation is available.
- Interventions can be simulated.
- Supervisor action can be approved or rejected.
- Risk is recalculated after action.
- Audit timeline records verification.
- Evaluation metrics are calculated at runtime.

## License

This project is a hackathon prototype. Add a formal license before production or public reuse.
