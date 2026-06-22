"use strict";

const LEVELS = [
  { name: "SAFE", key: "safe", min: 0 },
  { name: "WATCH", key: "watch", min: 30 },
  { name: "WARNING", key: "warning", min: 50 },
  { name: "HIGH", key: "high", min: 70 },
  { name: "CRITICAL", key: "critical", min: 85 }
];

const SCENARIOS = {
  normal: {
    label: "Normal operation",
    events: [
      event("10:00", "ZONE_B", 14, 0.1, "healthy", 0, false, false, "N", false, "All systems normal."),
      event("10:02", "ZONE_B", 16, 0.2, "healthy", 1, false, false, "N", false, "Routine inspection enters the area."),
      event("10:04", "ZONE_B", 18, 0.2, "healthy", 1, false, false, "E", false, "Gas remains within normal operating range."),
      event("10:06", "ZONE_B", 17, -0.1, "healthy", 0, false, false, "E", false, "Inspection clears Zone B."),
      event("10:08", "ZONE_B", 15, -0.2, "healthy", 0, false, false, "S", false, "Stable ventilation and no permit conflict.")
    ]
  },
  gas_only: {
    label: "Gas increase only",
    events: [
      event("10:00", "ZONE_B", 36, 0.4, "healthy", 0, false, false, "N", false, "Trace gas increase detected."),
      event("10:03", "ZONE_B", 44, 1.2, "healthy", 0, false, false, "N", false, "Gas rises but no ignition source is present."),
      event("10:06", "ZONE_B", 52, 1.6, "healthy", 0, false, false, "W", false, "Conventional alarm remains green."),
      event("10:09", "ZONE_B", 58, 1.4, "healthy", 0, false, false, "W", false, "System moves to watch due to trend."),
      event("10:12", "ZONE_B", 61, 0.8, "healthy", 0, false, false, "S", false, "No exposed workers in plume.")
    ]
  },
  hot_work: {
    label: "Hot work with elevated gas",
    events: [
      event("10:00", "ZONE_B", 34, 0.2, "healthy", 1, true, false, "N", false, "Hot-work permit PTW-1042 is active."),
      event("10:03", "ZONE_B", 46, 1.5, "healthy", 2, true, false, "N", false, "Two workers remain near the permit boundary."),
      event("10:06", "ZONE_B", 55, 1.7, "healthy", 2, true, false, "E", false, "Gas remains below all standard thresholds."),
      event("10:09", "ZONE_B", 63, 1.9, "healthy", 2, true, false, "E", false, "Ignition source and exposure combine."),
      event("10:12", "ZONE_B", 67, 1.0, "healthy", 2, true, false, "E", false, "Rule baseline is still below 70 ppm.")
    ]
  },
  vent_failure: {
    label: "Ventilation failure",
    events: [
      event("10:00", "ZONE_B", 38, 0.5, "degraded", 1, false, true, "S", false, "Ventilation is placed under maintenance."),
      event("10:03", "ZONE_B", 47, 1.7, "failed", 1, false, true, "S", false, "Exhaust unit EF-04 fails to maintain negative pressure."),
      event("10:06", "ZONE_B", 56, 1.9, "failed", 1, false, true, "E", false, "Gas accumulation accelerates."),
      event("10:09", "ZONE_B", 66, 2.1, "failed", 2, false, true, "E", true, "Shift handover places workers near the plume."),
      event("10:12", "ZONE_B", 78, 2.4, "failed", 2, false, true, "E", true, "Rule baseline remains green without hot work.")
    ]
  },
  winning: {
    label: "Winning incident chain",
    events: [
      event("10:00", "ZONE_B", 32, 0.2, "healthy", 0, false, false, "N", false, "Normal pre-job atmosphere check."),
      event("10:03", "ZONE_B", 39, 1.2, "degraded", 0, true, true, "N", false, "Hot-work permit activates while ventilation enters maintenance."),
      event("10:07", "ZONE_B", 47, 1.8, "degraded", 1, true, true, "E", false, "Gas begins rising and wind rotates toward the active bay."),
      event("10:11", "ZONE_B", 54, 2.1, "failed", 2, true, true, "E", true, "Shift handover starts and two workers enter Zone B."),
      event("10:14", "ZONE_B", 61, 2.6, "failed", 3, true, true, "E", true, "AegisTwin detects the accident chain before gas threshold breach."),
      event("10:15", "ZONE_B", 64, 2.5, "failed", 3, true, true, "E", true, "Supervisor review requested for combined intervention."),
      event("10:16", "ZONE_B", 66, 2.2, "failed", 3, true, true, "E", true, "Traditional gas threshold is still green."),
      event("10:17", "ZONE_B", 69, 2.0, "failed", 3, true, true, "E", true, "Incident chain remains active until barriers recover.")
    ]
  }
};

const INTERVENTIONS = [
  {
    id: "STOP_HOT_WORK",
    name: "Stop hot work",
    description: "Remove the active ignition source and suspend PTW-1042.",
    apply: state => ({ ...state, hot_work_active: false })
  },
  {
    id: "RESTORE_VENTILATION",
    name: "Restore ventilation",
    description: "Return EF-04 to healthy status and close maintenance impairment.",
    apply: state => ({ ...state, ventilation_state: "healthy", maintenance_active: false })
  },
  {
    id: "EVACUATE_WORKERS",
    name: "Evacuate workers",
    description: "Clear personnel from the predicted plume and route to Zone F.",
    apply: state => ({ ...state, worker_count: 0 })
  },
  {
    id: "ISOLATE_GAS",
    name: "Isolate gas source",
    description: "Reduce the leak rate and slow additional accumulation.",
    apply: state => ({ ...state, gas_ppm: Math.max(8, state.gas_ppm - 12), gas_rate: Math.min(0.3, state.gas_rate) })
  },
  {
    id: "COMBINED",
    name: "Stop hot work + restore ventilation",
    description: "Remove ignition source and recover the failed ventilation barrier.",
    recommended: true,
    apply: state => ({ ...state, hot_work_active: false, ventilation_state: "healthy", maintenance_active: false, gas_rate: Math.min(0.4, state.gas_rate) })
  }
];

const SAMPLE_FALLBACK = {
  rows: 100,
  incidents: 0,
  maxRisk: 67.68,
  maxGas: 96.38
};

const state = {
  scenarioKey: "winning",
  index: 0,
  playing: true,
  timer: null,
  intervalMs: 1800,
  selectedAction: "COMBINED",
  approvedState: null,
  decisionMessage: "",
  approvalLog: []
};

const els = {};

document.addEventListener("DOMContentLoaded", () => {
  bindElements();
  bindEvents();
  startTimer();
  render();
  renderEvaluation();
  loadSampleProfile();
});

function event(time, zoneId, gasPpm, gasRate, ventilation, workers, hotWork, maintenance, wind, shift, note) {
  return {
    timestamp: time,
    zone_id: zoneId,
    gas_ppm: gasPpm,
    gas_rate: gasRate,
    ventilation_state: ventilation,
    worker_count: workers,
    hot_work_active: hotWork,
    maintenance_active: maintenance,
    wind_direction: wind,
    shift_change: shift,
    note
  };
}

function bindElements() {
  [
    "scenarioSelect", "speedSelect", "playPauseBtn", "resetBtn", "timeScrub", "eventClock",
    "zoneStatusBadge", "riskScore", "riskLevel", "riskMeter", "riskSummary",
    "thresholdStatus", "thresholdDetail", "ruleStatus", "ruleDetail", "aegisStatus", "aegisDetail",
    "gasValue", "rateValue", "ventValue", "workerValue", "permitValue", "leadTimeValue",
    "streamCount", "gasLine", "riskLine", "auditTimeline", "auditState",
    "explainRiskBadge", "contributorList", "barrierSummary", "barrierScore", "barrierList",
    "interventionGrid", "selectedActionBadge", "recommendedAction", "recommendationText",
    "beforeRisk", "afterRisk", "riskReduction", "approveBtn", "rejectBtn", "verificationBox",
    "metricsTable", "testRows", "fnReduction", "leadGain", "sampleProfile"
  ].forEach(id => {
    els[id] = document.getElementById(id);
  });
}

function bindEvents() {
  els.scenarioSelect.addEventListener("change", event => {
    state.scenarioKey = event.target.value;
    resetScenario();
  });

  els.speedSelect.addEventListener("change", event => {
    state.intervalMs = Number(event.target.value);
    startTimer();
  });

  els.playPauseBtn.addEventListener("click", () => {
    state.playing = !state.playing;
    els.playPauseBtn.textContent = state.playing ? "II" : ">";
    startTimer();
  });

  els.resetBtn.addEventListener("click", resetScenario);

  els.timeScrub.addEventListener("input", event => {
    state.index = Number(event.target.value);
    state.approvedState = null;
    render();
  });

  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      document.querySelectorAll(".rail-button").forEach(item => item.classList.toggle("active", item === button));
      document.querySelectorAll(".view").forEach(panel => panel.classList.toggle("active", panel.id === view));
      if (view === "simulate") {
        state.selectedAction = "COMBINED";
        render();
      }
    });
  });

  els.approveBtn.addEventListener("click", approveSelectedAction);
  els.rejectBtn.addEventListener("click", rejectSelectedAction);
}

function startTimer() {
  if (state.timer) {
    clearInterval(state.timer);
  }

  if (!state.playing) {
    return;
  }

  state.timer = setInterval(() => {
    const events = currentScenario().events;
    state.index = state.index >= events.length - 1 ? 0 : state.index + 1;
    state.approvedState = null;
    render();
  }, state.intervalMs);
}

function resetScenario() {
  state.index = 0;
  state.selectedAction = "COMBINED";
  state.approvedState = null;
  state.decisionMessage = "";
  state.approvalLog = [];
  render();
}

function currentScenario() {
  return SCENARIOS[state.scenarioKey];
}

function currentEvent() {
  return { ...currentScenario().events[state.index] };
}

function renderedEvent() {
  return state.approvedState ? { ...state.approvedState } : currentEvent();
}

function render() {
  const scenario = currentScenario();
  const eventState = renderedEvent();
  const originalEvent = currentEvent();
  const analysis = analyzeRisk(eventState);
  const originalAnalysis = analyzeRisk(originalEvent);

  els.timeScrub.max = String(scenario.events.length - 1);
  els.timeScrub.value = String(state.index);
  els.eventClock.textContent = eventState.timestamp;
  els.streamCount.textContent = `${state.index + 1} events`;

  renderRisk(analysis, eventState);
  renderMap(analysis, eventState);
  renderTrend(scenario.events.slice(0, state.index + 1), eventState);
  renderAudit(scenario.events.slice(0, state.index + 1), analysis);
  renderExplanation(analysis, eventState);
  renderBarriers(barriersFor(eventState));
  renderInterventions(originalAnalysis, originalEvent);
  renderWorkflow(analysis);
}

function analyzeRisk(input) {
  const gasNormalized = input.gas_ppm / 100;
  const gasRate = Math.max(0, input.gas_rate || 0);
  const gasRateNormalized = Math.min(1.2, gasRate / 4);
  const ventFailed = input.ventilation_state === "failed" ? 1 : 0;
  const ventDegraded = input.ventilation_state === "degraded" ? 1 : 0;
  const ventImpaired = Math.max(ventFailed, ventDegraded);
  const hotWork = input.hot_work_active ? 1 : 0;
  const workers = Math.min(1, input.worker_count / 10);
  const maintenance = input.maintenance_active ? 1 : 0;
  const windTowardWorkers = input.wind_direction === "E" && input.worker_count > 0 ? 1 : 0;
  const shiftChange = input.shift_change ? 1 : 0;

  const contributions = [
    { label: "Gas concentration", points: 20 * gasNormalized },
    { label: "Gas rise rate", points: 15 * gasRateNormalized },
    { label: "Ventilation failed", points: 20 * ventFailed },
    { label: "Ventilation degraded", points: 10 * ventDegraded },
    { label: "Active hot-work permit", points: 15 * hotWork },
    { label: "Worker exposure", points: 10 * workers },
    { label: "Gas x hot work", points: 15 * gasNormalized * hotWork },
    { label: "Gas x ventilation impairment", points: 20 * gasNormalized * ventImpaired },
    { label: "Compound exposure", points: 20 * gasNormalized * hotWork * workers },
    { label: "Wind toward workers", points: 10 * windTowardWorkers },
    { label: "Maintenance impairment", points: 8 * maintenance },
    { label: "Shift handover", points: 6 * shiftChange }
  ].map(item => ({ ...item, points: round(item.points, 1) }));

  const rawScore = contributions.reduce((sum, item) => sum + item.points, 0);
  const score = clamp(round(rawScore, 0), 0, 100);
  const level = levelFor(score);
  const thresholdAlert = input.gas_ppm >= 100;
  const ruleAlert = input.gas_ppm >= 70 && input.hot_work_active;
  const aegisAlert = score >= 70;
  const effectiveThreshold = compoundThreshold(input);
  const thresholdLead = gasRate > 0 ? Math.max(0, (100 - input.gas_ppm) / gasRate) : null;
  const compoundLead = gasRate > 0 ? Math.max(0, (effectiveThreshold - input.gas_ppm) / gasRate) : null;

  const topContributors = contributions
    .filter(item => item.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 6);

  return {
    score,
    level,
    thresholdAlert,
    ruleAlert,
    aegisAlert,
    effectiveThreshold,
    thresholdLead,
    compoundLead,
    topContributors,
    contributions
  };
}

function compoundThreshold(input) {
  let threshold = 100;
  if (input.hot_work_active) threshold -= 20;
  if (input.ventilation_state === "failed") threshold -= 20;
  if (input.ventilation_state === "degraded") threshold -= 10;
  if (input.worker_count > 0) threshold -= 10;
  if (input.wind_direction === "E" && input.worker_count > 0) threshold -= 5;
  if (input.maintenance_active) threshold -= 5;
  return Math.max(35, threshold);
}

function levelFor(score) {
  return LEVELS.reduce((current, item) => (score >= item.min ? item : current), LEVELS[0]);
}

function renderRisk(analysis, eventState) {
  setBadge(els.zoneStatusBadge, analysis.level);
  setBadge(els.riskLevel, analysis.level);
  setBadge(els.explainRiskBadge, analysis.level);

  els.riskScore.textContent = analysis.score;
  els.riskMeter.style.width = `${analysis.score}%`;
  els.riskSummary.textContent = summaryFor(analysis, eventState);

  els.thresholdStatus.textContent = analysis.thresholdAlert ? "ALERT" : "GREEN";
  els.thresholdDetail.textContent = analysis.thresholdAlert ? "Gas threshold crossed at 100 ppm." : `Gas is ${eventState.gas_ppm} ppm, below 100 ppm.`;
  els.ruleStatus.textContent = analysis.ruleAlert ? "ALERT" : "GREEN";
  els.ruleDetail.textContent = analysis.ruleAlert ? "Gas >= 70 ppm with active hot work." : "No alert from gas + permit rule.";
  els.aegisStatus.textContent = analysis.level.name;
  els.aegisDetail.textContent = analysis.aegisAlert ? "Compound risk detected from weak-signal interaction." : "No compound chain currently active.";

  els.gasValue.textContent = eventState.gas_ppm.toFixed(0);
  els.rateValue.textContent = eventState.gas_rate.toFixed(1);
  els.ventValue.textContent = eventState.ventilation_state;
  els.workerValue.textContent = eventState.worker_count;
  els.permitValue.textContent = eventState.hot_work_active ? "active" : "inactive";
  els.leadTimeValue.textContent = analysis.thresholdLead === null ? "n/a" : `${round(analysis.thresholdLead, 1)} min`;
}

function summaryFor(analysis, eventState) {
  if (state.approvedState) {
    return `Verified after supervisor action: residual risk is ${analysis.score}, with ventilation ${eventState.ventilation_state} and hot work ${eventState.hot_work_active ? "active" : "stopped"}.`;
  }
  if (analysis.aegisAlert && !analysis.thresholdAlert && !analysis.ruleAlert) {
    return `Traditional systems stay green, but AegisTwin sees gas, ${eventState.ventilation_state} ventilation, hot work and worker exposure combining.`;
  }
  if (analysis.aegisAlert) {
    return "Compound risk is active. Supervisor intervention is recommended before escalation.";
  }
  return "No critical accident chain is active in the current event state.";
}

function renderMap(analysis, eventState) {
  document.querySelectorAll(".zone").forEach(zone => {
    zone.classList.remove("safe", "watch", "warning", "high", "critical");
    if (zone.dataset.zone === eventState.zone_id) {
      zone.classList.add(analysis.level.key);
    } else if (zone.dataset.zone === "ZONE_F") {
      zone.classList.add("muster");
    } else {
      zone.classList.add("safe");
    }
  });

  const plume = document.getElementById("hazardPlume");
  plume.setAttribute("rx", String(70 + eventState.gas_ppm * 1.15));
  plume.setAttribute("ry", String(30 + eventState.gas_ppm * 0.34));
  const rotations = { N: -90, E: 0, S: 90, W: 180 };
  plume.setAttribute("transform", `rotate(${rotations[eventState.wind_direction] || 0} 430 210)`);
  plume.className.baseVal = `hazard-plume ${analysis.level.key}`;

  for (let i = 1; i <= 3; i += 1) {
    document.getElementById(`worker-${i}`).classList.toggle("visible", i <= eventState.worker_count);
  }

  document.getElementById("permitMarker").classList.toggle("visible", eventState.hot_work_active);
  const vent = document.getElementById("ventMarker");
  vent.classList.remove("healthy", "degraded", "failed");
  vent.classList.add(eventState.ventilation_state);
}

function renderTrend(events, current) {
  const source = state.approvedState ? [...events.slice(0, -1), current] : events;
  const width = 656;
  const left = 32;
  const top = 28;
  const height = 170;
  const maxGas = Math.max(100, ...source.map(item => item.gas_ppm));

  const pointsFor = (getter, maxValue) => source.map((item, index) => {
    const x = source.length === 1 ? left : left + (index / (source.length - 1)) * width;
    const y = top + height - (getter(item) / maxValue) * height;
    return `${round(x, 1)},${round(y, 1)}`;
  }).join(" ");

  els.gasLine.setAttribute("points", pointsFor(item => item.gas_ppm, maxGas));
  els.riskLine.setAttribute("points", pointsFor(item => analyzeRisk(item).score, 100));
}

function renderAudit(events, analysis) {
  const rows = events.map(item => ({
    time: item.timestamp,
    title: item.note,
    detail: `${item.gas_ppm} ppm, ${item.ventilation_state} ventilation, ${item.worker_count} workers`
  }));

  if (analysis.aegisAlert && !rows.some(row => row.title.includes("Compound risk"))) {
    rows.push({
      time: renderedEvent().timestamp,
      title: "Compound risk detected",
      detail: `AegisTwin risk ${analysis.score}; threshold and simple rule state checked.`
    });
  }

  state.approvalLog.forEach(item => rows.push(item));

  els.auditTimeline.innerHTML = rows.slice(-8).reverse().map(row => `
    <li>
      <time>${escapeHtml(row.time)}</time>
      <div><strong>${escapeHtml(row.title)}</strong><span>${escapeHtml(row.detail)}</span></div>
    </li>
  `).join("");

  els.auditState.textContent = state.approvedState ? "verified" : "live";
}

function renderExplanation(analysis, eventState) {
  const activeNodes = {
    causeVent: eventState.ventilation_state !== "healthy",
    causeHotWork: eventState.hot_work_active,
    causeWorkers: eventState.worker_count > 0,
    causeGas: eventState.gas_ppm >= 35 || eventState.gas_rate > 0.8,
    causeExplosion: analysis.score >= 70,
    causeInjury: analysis.score >= 70 && eventState.worker_count > 0
  };

  Object.entries(activeNodes).forEach(([id, active]) => {
    const node = document.getElementById(id);
    node.classList.toggle("active", active);
    node.classList.toggle("critical", active && analysis.score >= 85 && (id === "causeExplosion" || id === "causeInjury"));
  });

  const maxPoints = Math.max(1, ...analysis.topContributors.map(item => item.points));
  els.contributorList.innerHTML = analysis.topContributors.length
    ? analysis.topContributors.map(item => `
      <div class="contributor">
        <div class="contributor-top">
          <span>${escapeHtml(item.label)}</span>
          <span>+${item.points}</span>
        </div>
        <div class="bar"><span style="width:${Math.max(4, (item.points / maxPoints) * 100)}%"></span></div>
      </div>
    `).join("")
    : `<p class="risk-summary">No major contributor is active.</p>`;
}

function barriersFor(eventState) {
  return [
    { name: "Gas detector", status: "healthy", detail: "streaming" },
    { name: "Ventilation", status: eventState.ventilation_state === "healthy" ? "healthy" : eventState.ventilation_state, detail: eventState.ventilation_state },
    { name: "Permit control", status: eventState.hot_work_active && eventState.gas_ppm > 45 ? "degraded" : "healthy", detail: eventState.hot_work_active ? "PTW active" : "inactive" },
    { name: "Supervisor review", status: state.approvedState ? "healthy" : (analyzeRisk(eventState).score >= 70 ? "degraded" : "healthy"), detail: state.approvedState ? "approved" : "pending" },
    { name: "Evacuation route", status: eventState.wind_direction === "E" && eventState.worker_count > 0 ? "degraded" : "healthy", detail: "Zone F open" }
  ];
}

function renderBarriers(barriers) {
  const healthy = barriers.filter(item => item.status === "healthy").length;
  const impaired = barriers.length - healthy;
  els.barrierSummary.textContent = impaired ? `${impaired} of ${barriers.length} barriers degraded or unavailable` : "Safety barriers healthy";
  els.barrierScore.textContent = `${healthy}/${barriers.length}`;

  els.barrierList.innerHTML = barriers.map(item => `
    <article class="barrier ${escapeHtml(item.status)}">
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.status.toUpperCase())}</span>
      <p class="risk-summary">${escapeHtml(item.detail)}</p>
    </article>
  `).join("");
}

function renderInterventions(originalAnalysis, originalEvent) {
  const simulations = INTERVENTIONS.map(action => {
    const simulatedState = action.apply({ ...originalEvent });
    const simulatedAnalysis = analyzeRisk(simulatedState);
    return {
      ...action,
      simulatedState,
      simulatedAnalysis,
      reduction: Math.max(0, originalAnalysis.score - simulatedAnalysis.score)
    };
  }).sort((a, b) => b.reduction - a.reduction);

  const selected = simulations.find(item => item.id === state.selectedAction) || simulations[0];
  state.selectedAction = selected.id;
  const current = originalAnalysis.score;

  els.interventionGrid.innerHTML = simulations.map(item => `
    <button class="intervention-card ${item.id === state.selectedAction ? "selected" : ""} ${item.recommended ? "recommended" : ""}" type="button" data-action="${item.id}">
      <span>
        <h4>${escapeHtml(item.name)}</h4>
        <p>${escapeHtml(item.description)}</p>
      </span>
      <span class="residual-risk">
        <strong>${item.simulatedAnalysis.score}</strong>
        <small>-${item.reduction}</small>
      </span>
    </button>
  `).join("");

  els.interventionGrid.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => {
      state.selectedAction = button.dataset.action;
      render();
    });
  });

  els.selectedActionBadge.textContent = selected.recommended ? "recommended" : "selected";
  els.recommendedAction.textContent = selected.name;
  els.recommendationText.textContent = `${selected.description} Residual risk is ${selected.simulatedAnalysis.score}, down from ${current}.`;
  els.beforeRisk.textContent = current;
  els.afterRisk.textContent = selected.simulatedAnalysis.score;
  els.riskReduction.textContent = selected.reduction;
  els.approveBtn.disabled = Boolean(state.approvedState);

  const message = state.decisionMessage || "Awaiting supervisor decision.";
  els.verificationBox.innerHTML = `<span class="eyebrow">Outcome verification</span><p>${escapeHtml(message)}</p>`;
}

function approveSelectedAction() {
  const action = INTERVENTIONS.find(item => item.id === state.selectedAction) || INTERVENTIONS.find(item => item.id === "COMBINED");
  const before = currentEvent();
  const beforeScore = analyzeRisk(before).score;
  const after = action.apply({ ...before });
  const afterAnalysis = analyzeRisk(after);
  state.approvedState = after;
  state.decisionMessage = `Verified: ${action.name} reduced risk from ${beforeScore} to ${afterAnalysis.score}. Zone B remains monitored until gas normalizes.`;
  state.approvalLog.push({
    time: before.timestamp,
    title: `Supervisor approved: ${action.name}`,
    detail: `Risk fell from ${beforeScore} to ${afterAnalysis.score}. Outcome verification recorded.`
  });
  render();
}

function rejectSelectedAction() {
  const action = INTERVENTIONS.find(item => item.id === state.selectedAction);
  const now = currentEvent().timestamp;
  state.approvalLog.push({
    time: now,
    title: `Supervisor rejected: ${action ? action.name : "selected action"}`,
    detail: "AegisTwin retained the alert and requested an alternate mitigation review."
  });
  state.decisionMessage = "Rejected action logged. Compound risk remains active until another control is approved.";
  render();
}

function renderWorkflow(analysis) {
  const approved = Boolean(state.approvedState);
  const steps = {
    workflowDetect: approved || true,
    workflowExplain: approved || analysis.score >= 50,
    workflowSimulate: approved || analysis.score >= 70,
    workflowApprove: approved || analysis.score >= 70,
    workflowVerify: approved
  };

  Object.entries(steps).forEach(([id, active]) => {
    const element = document.getElementById(id);
    element.classList.toggle("active", active && id !== "workflowVerify" && !approved);
    element.classList.toggle("done", active && id !== "workflowVerify" && approved);
    element.classList.toggle("verified", id === "workflowVerify" && active);
  });
}

function renderEvaluation() {
  const testSet = buildEvaluationSet();
  const systems = [
    { name: "Threshold baseline", detector: item => analyzeRisk(item).thresholdAlert },
    { name: "Basic rule", detector: item => analyzeRisk(item).ruleAlert },
    { name: "AegisTwin", detector: item => analyzeRisk(item).aegisAlert }
  ];

  const rows = systems.map(system => ({
    name: system.name,
    ...confusion(testSet.rows, system.detector),
    medianLead: medianLead(testSet.cases, system.detector)
  }));

  els.testRows.textContent = `${testSet.rows.length} rows`;
  els.metricsTable.innerHTML = rows.map(row => `
    <tr>
      <td>${escapeHtml(row.name)}</td>
      <td>${percent(row.precision)}</td>
      <td>${percent(row.recall)}</td>
      <td>${percent(row.f1)}</td>
      <td>${row.fn}</td>
      <td>${round(row.medianLead, 1)} min</td>
    </tr>
  `).join("");

  const threshold = rows[0];
  const aegis = rows[2];
  const reduction = threshold.fn ? ((threshold.fn - aegis.fn) / threshold.fn) : 0;
  els.fnReduction.textContent = percent(reduction);
  els.leadGain.textContent = `${round(aegis.medianLead - threshold.medianLead, 1)} min`;
}

function buildEvaluationSet() {
  const cases = [
    {
      id: "normal",
      incidentMinute: null,
      rows: SCENARIOS.normal.events.map((item, index) => ({ ...item, minute: index * 2, incident: false }))
    },
    {
      id: "gas_only",
      incidentMinute: null,
      rows: SCENARIOS.gas_only.events.map((item, index) => ({ ...item, minute: index * 3, incident: false }))
    },
    {
      id: "hot_work",
      incidentMinute: 18,
      rows: SCENARIOS.hot_work.events.map((item, index) => ({ ...item, minute: index * 3, incident: index >= 2 }))
    },
    {
      id: "vent_failure",
      incidentMinute: 16,
      rows: SCENARIOS.vent_failure.events.map((item, index) => ({ ...item, minute: index * 3, incident: index >= 2 }))
    },
    {
      id: "winning",
      incidentMinute: 20,
      rows: SCENARIOS.winning.events.map((item, index) => ({ ...item, minute: [0, 3, 7, 11, 14, 15, 16, 17][index], incident: index >= 3 }))
    },
    {
      id: "late_threshold",
      incidentMinute: 20,
      rows: [
        event("11:00", "ZONE_B", 58, 2.0, "failed", 2, true, true, "E", false, "Compound risk active."),
        event("11:06", "ZONE_B", 72, 2.3, "failed", 2, true, true, "E", false, "Rule baseline finally alerts."),
        event("11:18", "ZONE_B", 101, 2.4, "failed", 2, true, true, "E", true, "Threshold baseline alerts very late.")
      ].map((item, index) => ({ ...item, minute: [0, 6, 18][index], incident: true }))
    }
  ];

  return {
    cases,
    rows: cases.flatMap(item => item.rows.map(row => ({ ...row, caseId: item.id })))
  };
}

function confusion(rows, detector) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  rows.forEach(row => {
    const detected = Boolean(detector(row));
    if (detected && row.incident) tp += 1;
    if (detected && !row.incident) fp += 1;
    if (!detected && !row.incident) tn += 1;
    if (!detected && row.incident) fn += 1;
  });
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { tp, fp, tn, fn, precision, recall, f1 };
}

function medianLead(cases, detector) {
  const leads = cases
    .filter(item => typeof item.incidentMinute === "number")
    .map(item => {
      const first = item.rows.find(row => row.minute <= item.incidentMinute && detector(row));
      return first ? item.incidentMinute - first.minute : 0;
    })
    .sort((a, b) => a - b);

  if (!leads.length) return 0;
  const middle = Math.floor(leads.length / 2);
  return leads.length % 2 ? leads[middle] : (leads[middle - 1] + leads[middle]) / 2;
}

async function loadSampleProfile() {
  try {
    const response = await fetch("data/industrial_safety_sample_data.csv", { cache: "no-store" });
    if (!response.ok) throw new Error("CSV unavailable");
    const text = await response.text();
    const rows = parseCsv(text);
    const incidents = rows.filter(row => Number(row.incident) === 1).length;
    const maxRisk = Math.max(...rows.map(row => Number(row.risk_score || 0)));
    const maxGas = Math.max(...rows.map(row => Number(row.gas_ppm || 0)));
    els.sampleProfile.textContent = `${rows.length} rows packaged. Incident labels: ${incidents}. Max supplied risk: ${round(maxRisk, 2)}. Max gas: ${round(maxGas, 2)} ppm.`;
  } catch (error) {
    els.sampleProfile.textContent = `${SAMPLE_FALLBACK.rows} rows packaged. Incident labels: ${SAMPLE_FALLBACK.incidents}. Max supplied risk: ${SAMPLE_FALLBACK.maxRisk}. Max gas: ${SAMPLE_FALLBACK.maxGas} ppm.`;
  }
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) return [];
  const headers = lines[0].split(",").map(item => item.trim());
  return lines.slice(1).map(line => {
    const values = line.split(",");
    return headers.reduce((row, header, index) => {
      row[header] = values[index];
      return row;
    }, {});
  });
}

function setBadge(element, level) {
  element.textContent = level.name;
  element.className = `status-badge ${level.key}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function percent(value) {
  return `${round(value * 100, 0)}%`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
