# AegisTwin MVP Architecture

```text
Synthetic plant simulator
  - Five scenario streams
  - Zone B winning incident chain
  - Gas, ventilation, workers, permit, maintenance, wind, shift signals

Event ingestion
  - Browser playback timer
  - Time scrubber
  - Scenario selector

Feature processing
  - Gas normalized
  - Rate of rise
  - Ventilation impairment
  - Hot-work active
  - Worker exposure
  - Maintenance active
  - Wind toward workers
  - Shift handover

Detectors
  - Threshold baseline
  - Basic rule baseline
  - AegisTwin compound-risk score

Risk graph engine
  - Causal nodes and active paths
  - Top contribution bars
  - Safety-barrier model

Counterfactual simulator
  - Stop hot work
  - Restore ventilation
  - Evacuate workers
  - Isolate gas source
  - Combined recommended intervention

Human workflow
  - Supervisor approve/reject
  - Simulated action
  - Risk recalculation
  - Outcome verification
  - Audit timeline

Evaluation
  - Runtime-generated test set
  - Precision, recall, F1
  - False-negative reduction
  - Median lead time
```

## Closed Loop

```text
Detect -> Explain -> Simulate -> Approve -> Act -> Verify
```

The prototype is intentionally static and local-first so judges can run it immediately without installing Python, Node, Docker, databases or API keys.
