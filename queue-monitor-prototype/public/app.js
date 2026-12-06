const DEFAULT_ALERT_MESSAGE =
  "Crowd alert at {location}: {count}/{threshold} people detected. Prediction: {prediction} people.";

const state = {
  mode: "idle",
  stream: null,
  rafId: null,
  people: 0,
  rawPeople: 0,
  predicted: 0,
  threshold: 5,
  manualOffset: 0,
  sensitivity: 48,
  alertCount: 0,
  lastAlertKey: "",
  lastAlertAt: 0,
  alerts: [],
  editingAlertId: "",
  history: [],
  demoPeople: [],
  backgroundFrame: null,
  frameNumber: 0
};

const els = {
  video: document.querySelector("#cameraVideo"),
  canvas: document.querySelector("#cameraCanvas"),
  history: document.querySelector("#historyCanvas"),
  note: document.querySelector("#permissionNote"),
  startCamera: document.querySelector("#startCamera"),
  startDemo: document.querySelector("#startDemo"),
  stop: document.querySelector("#stopMonitoring"),
  location: document.querySelector("#locationInput"),
  threshold: document.querySelector("#thresholdInput"),
  sensitivity: document.querySelector("#sensitivityInput"),
  emails: document.querySelector("#emailsInput"),
  message: document.querySelector("#messageInput"),
  feedTitle: document.querySelector("#feedTitle"),
  systemState: document.querySelector("#systemState"),
  systemPill: document.querySelector("#systemPill"),
  peopleCount: document.querySelector("#peopleCount"),
  thresholdReadout: document.querySelector("#thresholdReadout"),
  prediction: document.querySelector("#predictionReadout"),
  alertCount: document.querySelector("#alertCount"),
  alertLog: document.querySelector("#alertLog"),
  increaseOffset: document.querySelector("#increaseOffset"),
  decreaseOffset: document.querySelector("#decreaseOffset"),
  offsetReadout: document.querySelector("#offsetReadout"),
  testAlert: document.querySelector("#testAlert"),
  toastRegion: document.querySelector("#toastRegion")
};

const ctx = els.canvas.getContext("2d", { willReadFrequently: true });
const historyCtx = els.history.getContext("2d");
const lowCanvas = document.createElement("canvas");
const lowCtx = lowCanvas.getContext("2d", { willReadFrequently: true });
lowCanvas.width = 160;
lowCanvas.height = 90;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getLocation() {
  return els.location.value.trim();
}

function getRecipients() {
  return els.emails.value
    .split(/[,\n;]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatAlertMessage(payload) {
  const template = (els.message.value.trim() || DEFAULT_ALERT_MESSAGE).slice(0, 240);
  return template
    .replace(/\{location\}/g, payload.location)
    .replace(/\{count\}/g, String(payload.count))
    .replace(/\{threshold\}/g, String(payload.threshold))
    .replace(/\{prediction\}/g, String(payload.predictedCount));
}

function setSystem(status, tone = "idle") {
  els.systemState.textContent = status;
  const dot = els.systemPill.querySelector(".status-dot");
  dot.className = `status-dot ${tone}`;
}

function toast(message, tone = "") {
  const node = document.createElement("div");
  node.className = `toast ${tone}`.trim();
  node.textContent = message;
  els.toastRegion.appendChild(node);
  window.setTimeout(() => node.remove(), 4200);
}

function validateSetup() {
  if (!getLocation()) {
    toast("Enter or select a location before monitoring.", "alert");
    els.location.focus();
    return false;
  }
  state.threshold = clamp(Number(els.threshold.value || 5), 1, 99);
  els.threshold.value = String(state.threshold);
  return true;
}

function updateReadouts() {
  els.peopleCount.textContent = String(state.people);
  els.thresholdReadout.textContent = String(state.threshold);
  els.prediction.textContent = String(state.predicted);
  els.alertCount.textContent = String(state.alertCount);
  els.offsetReadout.textContent = state.manualOffset > 0 ? `+${state.manualOffset}` : String(state.manualOffset);
  els.feedTitle.textContent = getLocation() || "Awaiting location";

  const overLimit = state.people > state.threshold;
  document.body.classList.toggle("alerting", overLimit);

  if (state.mode === "idle") {
    setSystem("Idle", "idle");
  } else if (overLimit) {
    setSystem("Threshold exceeded", "alert");
  } else if (state.people >= Math.max(1, state.threshold - 1)) {
    setSystem("Near capacity", "warning");
  } else {
    setSystem(state.mode === "camera" ? "Camera active" : "Demo active", "active");
  }
}

function fitCanvasToDisplay() {
  const rect = els.canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(640, Math.round(rect.width * ratio));
  const height = Math.max(360, Math.round(rect.height * ratio));
  if (els.canvas.width !== width || els.canvas.height !== height) {
    els.canvas.width = width;
    els.canvas.height = height;
  }

  const historyRect = els.history.getBoundingClientRect();
  const historyWidth = Math.max(360, Math.round(historyRect.width * ratio));
  const historyHeight = Math.max(120, Math.round(historyRect.height * ratio));
  if (els.history.width !== historyWidth || els.history.height !== historyHeight) {
    els.history.width = historyWidth;
    els.history.height = historyHeight;
  }
}

function drawPlaceholder() {
  fitCanvasToDisplay();
  const { width, height } = els.canvas;
  const image = window.demoBackground;
  if (image && image.complete) {
    ctx.drawImage(image, 0, 0, width, height);
    drawFeedScrim("Queue monitoring ready");
    return;
  }
  ctx.fillStyle = "#172022";
  ctx.fillRect(0, 0, width, height);
  drawFeedScrim("Queue monitoring ready");
}

function drawFeedScrim(label) {
  const { width, height } = els.canvas;
  ctx.fillStyle = "rgba(8, 15, 16, 0.22)";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = Math.max(2, width * 0.002);
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(width * 0.13, height * 0.18, width * 0.74, height * 0.66);
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255, 253, 247, 0.94)";
  ctx.font = `800 ${Math.max(16, width * 0.018)}px Inter, sans-serif`;
  ctx.fillText(label, width * 0.15, height * 0.24);
}

function drawBadge(text, x, y, tone = "normal") {
  ctx.save();
  ctx.font = `800 ${Math.max(13, els.canvas.width * 0.012)}px Inter, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 12;
  const badgeHeight = 34;
  ctx.fillStyle = tone === "alert" ? "#b93632" : "#182224";
  ctx.beginPath();
  ctx.roundRect(x, y, metrics.width + padX * 2, badgeHeight, 8);
  ctx.fill();
  ctx.fillStyle = "#fffdf7";
  ctx.fillText(text, x + padX, y + 22);
  ctx.restore();
}

function drawPersonBox(person, index) {
  const { width, height } = els.canvas;
  const x = person.x * width;
  const y = person.y * height;
  const w = person.w * width;
  const h = person.h * height;
  const alert = state.people > state.threshold;

  ctx.save();
  ctx.strokeStyle = alert ? "#ffb4aa" : "#73e0c1";
  ctx.lineWidth = Math.max(2, width * 0.002);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = alert ? "rgba(185, 54, 50, 0.18)" : "rgba(34, 120, 100, 0.16)";
  ctx.fillRect(x, y, w, h);
  drawBadge(`P${index + 1}`, x, Math.max(8, y - 38), alert ? "alert" : "normal");
  ctx.restore();
}

function seedDemoPeople() {
  state.demoPeople = Array.from({ length: 4 }, (_, index) => ({
    x: 0.17 + index * 0.12,
    y: 0.39 + index * 0.015,
    w: 0.07,
    h: 0.28,
    speed: 0.00045 + index * 0.00008,
    phase: Math.random() * Math.PI * 2
  }));
}

function updateDemoPeople() {
  if (Math.random() < 0.009 && state.demoPeople.length < 11) {
    state.demoPeople.push({
      x: -0.08,
      y: 0.4 + Math.random() * 0.06,
      w: 0.065 + Math.random() * 0.015,
      h: 0.25 + Math.random() * 0.05,
      speed: 0.00036 + Math.random() * 0.00035,
      phase: Math.random() * Math.PI * 2
    });
  }

  if (Math.random() < 0.006 && state.demoPeople.length > 2) {
    state.demoPeople.shift();
  }

  state.demoPeople.forEach((person) => {
    person.x += person.speed;
    person.phase += 0.04;
    if (person.x > 1.02) {
      person.x = -0.08;
    }
  });
}

function drawDemoFrame() {
  const { width, height } = els.canvas;
  ctx.clearRect(0, 0, width, height);

  const image = window.demoBackground;
  if (image && image.complete) {
    ctx.drawImage(image, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#172022";
    ctx.fillRect(0, 0, width, height);
  }

  ctx.fillStyle = "rgba(8, 15, 16, 0.3)";
  ctx.fillRect(0, 0, width, height);
  drawQueueZone();

  updateDemoPeople();
  state.demoPeople.forEach((person, index) => {
    drawSilhouette(person, index);
    drawPersonBox(person, index);
  });

  state.rawPeople = state.demoPeople.length;
}

function drawSilhouette(person, index) {
  const { width, height } = els.canvas;
  const x = person.x * width;
  const y = person.y * height;
  const w = person.w * width;
  const h = person.h * height;
  const bob = Math.sin(person.phase) * 3;
  const skin = ["#243235", "#314447", "#1c2b2d", "#45575a"][index % 4];

  ctx.save();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.17 + bob, w * 0.23, w * 0.23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x + w * 0.22, y + h * 0.32 + bob, w * 0.56, h * 0.45, 14);
  ctx.fill();
  ctx.fillRect(x + w * 0.28, y + h * 0.72 + bob, w * 0.16, h * 0.22);
  ctx.fillRect(x + w * 0.56, y + h * 0.72 + bob, w * 0.16, h * 0.22);
  ctx.restore();
}

function drawQueueZone() {
  const { width, height } = els.canvas;
  const x = width * 0.13;
  const y = height * 0.18;
  const w = width * 0.74;
  const h = height * 0.66;
  ctx.save();
  ctx.strokeStyle = state.people > state.threshold ? "rgba(255, 180, 170, 0.92)" : "rgba(115, 224, 193, 0.78)";
  ctx.lineWidth = Math.max(2, width * 0.002);
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
  drawBadge("Queue zone", x + 12, y + 12, state.people > state.threshold ? "alert" : "normal");
  ctx.restore();
}

function processCameraFrame() {
  const videoReady = els.video.readyState >= 2 && els.video.videoWidth > 0;
  if (!videoReady) {
    state.rawPeople = 0;
    return;
  }

  const { width, height } = els.canvas;
  const videoRatio = els.video.videoWidth / els.video.videoHeight;
  const canvasRatio = width / height;
  let drawWidth = width;
  let drawHeight = height;
  let dx = 0;
  let dy = 0;
  if (videoRatio > canvasRatio) {
    drawHeight = height;
    drawWidth = height * videoRatio;
    dx = (width - drawWidth) / 2;
  } else {
    drawWidth = width;
    drawHeight = width / videoRatio;
    dy = (height - drawHeight) / 2;
  }

  ctx.drawImage(els.video, dx, dy, drawWidth, drawHeight);
  ctx.fillStyle = "rgba(8, 15, 16, 0.08)";
  ctx.fillRect(0, 0, width, height);
  drawQueueZone();

  lowCtx.drawImage(els.video, 0, 0, lowCanvas.width, lowCanvas.height);
  const frame = lowCtx.getImageData(0, 0, lowCanvas.width, lowCanvas.height);
  const boxes = estimateMotionBoxes(frame);
  state.rawPeople = boxes.length;
  boxes.forEach((box, index) => drawPersonBox(box, index));
}

function estimateMotionBoxes(frame) {
  const data = frame.data;
  const width = lowCanvas.width;
  const height = lowCanvas.height;
  const threshold = 36 + (90 - state.sensitivity) * 0.7;
  const activeColumns = [];

  if (!state.backgroundFrame || state.backgroundFrame.length !== data.length) {
    state.backgroundFrame = new Uint8ClampedArray(data);
    return [];
  }

  for (let x = Math.floor(width * 0.13); x < Math.floor(width * 0.87); x += 1) {
    let active = 0;
    for (let y = Math.floor(height * 0.18); y < Math.floor(height * 0.84); y += 2) {
      const index = (y * width + x) * 4;
      const diff =
        Math.abs(data[index] - state.backgroundFrame[index]) +
        Math.abs(data[index + 1] - state.backgroundFrame[index + 1]) +
        Math.abs(data[index + 2] - state.backgroundFrame[index + 2]);
      if (diff > threshold) {
        active += 1;
      }
    }
    if (active > height * 0.08) {
      activeColumns.push(x);
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    state.backgroundFrame[i] = state.backgroundFrame[i] * 0.985 + data[i] * 0.015;
    state.backgroundFrame[i + 1] = state.backgroundFrame[i + 1] * 0.985 + data[i + 1] * 0.015;
    state.backgroundFrame[i + 2] = state.backgroundFrame[i + 2] * 0.985 + data[i + 2] * 0.015;
  }

  const clusters = [];
  let start = null;
  let previous = null;
  for (const x of activeColumns) {
    if (start === null) {
      start = x;
      previous = x;
    } else if (x - previous > 3) {
      clusters.push([start, previous]);
      start = x;
    }
    previous = x;
  }
  if (start !== null) {
    clusters.push([start, previous]);
  }

  return clusters
    .filter(([left, right]) => right - left > 4)
    .slice(0, 12)
    .map(([left, right]) => ({
      x: left / width,
      y: 0.24,
      w: clamp((right - left) / width, 0.05, 0.16),
      h: 0.58
    }));
}

function updatePeopleCount() {
  const corrected = clamp(state.rawPeople + state.manualOffset, 0, 99);
  state.people = corrected;

  const now = Date.now();
  const last = state.history[state.history.length - 1];
  if (!last || now - last.time > 1000) {
    state.history.push({ time: now, count: corrected });
    state.history = state.history.slice(-90);
  }

  if (state.history.length >= 6) {
    const recent = state.history.slice(-6);
    const trend = (recent[recent.length - 1].count - recent[0].count) / Math.max(1, recent.length - 1);
    state.predicted = clamp(Math.round(corrected + trend * 5), 0, 99);
  } else {
    state.predicted = corrected;
  }
}

function drawHistory() {
  const { width, height } = els.history;
  historyCtx.clearRect(0, 0, width, height);
  historyCtx.fillStyle = "#fffdf7";
  historyCtx.fillRect(0, 0, width, height);

  const pad = 18;
  const maxValue = Math.max(state.threshold, ...state.history.map((item) => item.count), 5);
  const graphWidth = width - pad * 2;
  const graphHeight = height - pad * 2;

  historyCtx.strokeStyle = "#ded7ca";
  historyCtx.lineWidth = 1;
  for (let i = 0; i <= 3; i += 1) {
    const y = pad + (graphHeight / 3) * i;
    historyCtx.beginPath();
    historyCtx.moveTo(pad, y);
    historyCtx.lineTo(width - pad, y);
    historyCtx.stroke();
  }

  const thresholdY = pad + graphHeight - (state.threshold / maxValue) * graphHeight;
  historyCtx.strokeStyle = "#b96f14";
  historyCtx.setLineDash([8, 7]);
  historyCtx.beginPath();
  historyCtx.moveTo(pad, thresholdY);
  historyCtx.lineTo(width - pad, thresholdY);
  historyCtx.stroke();
  historyCtx.setLineDash([]);

  if (state.history.length > 1) {
    historyCtx.strokeStyle = state.people > state.threshold ? "#b93632" : "#227864";
    historyCtx.lineWidth = 4;
    historyCtx.lineJoin = "round";
    historyCtx.beginPath();
    state.history.forEach((item, index) => {
      const x = pad + (index / Math.max(1, state.history.length - 1)) * graphWidth;
      const y = pad + graphHeight - (item.count / maxValue) * graphHeight;
      if (index === 0) {
        historyCtx.moveTo(x, y);
      } else {
        historyCtx.lineTo(x, y);
      }
    });
    historyCtx.stroke();
  }

  historyCtx.fillStyle = "#61706d";
  historyCtx.font = `800 ${Math.max(12, width * 0.014)}px Inter, sans-serif`;
  historyCtx.fillText("queue trend", pad, pad + 4);
  historyCtx.fillText(`limit ${state.threshold} people`, width - pad - 112, thresholdY - 7);
}

function monitoringLoop() {
  fitCanvasToDisplay();
  if (state.mode === "demo") {
    drawDemoFrame();
  } else if (state.mode === "camera") {
    processCameraFrame();
  }

  updatePeopleCount();
  updateReadouts();
  drawHistory();
  maybeSendAlert();
  state.rafId = window.requestAnimationFrame(monitoringLoop);
}

function requestNotificationPermission() {
  if (!("Notification" in window)) {
    return;
  }
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {
      // Browsers can reject permission prompts when not triggered directly by the user.
    });
  }
}

async function startCamera() {
  if (!validateSetup()) {
    return;
  }

  try {
    await stopMonitoring(false);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    state.stream = stream;
    els.video.srcObject = stream;
    await els.video.play();
    state.mode = "camera";
    state.backgroundFrame = null;
    state.history = [];
    state.lastAlertKey = "";
    els.note.textContent = "Camera active. The prototype estimates people from movement inside the queue zone.";
    requestNotificationPermission();
    monitoringLoop();
  } catch (error) {
    els.note.textContent = "Camera permission was not granted. Demo feed is available.";
    toast(`Camera unavailable: ${error.message}`, "alert");
  }
}

async function startDemo() {
  if (!validateSetup()) {
    return;
  }
  await stopMonitoring(false);
  seedDemoPeople();
  state.mode = "demo";
  state.history = [];
  state.lastAlertKey = "";
  els.note.textContent = "Demo feed running with simulated queue entries and exits.";
  requestNotificationPermission();
  monitoringLoop();
}

async function stopMonitoring(showToast = true) {
  if (state.rafId) {
    window.cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }
  state.mode = "idle";
  state.rawPeople = 0;
  state.people = 0;
  state.predicted = 0;
  updateReadouts();
  drawPlaceholder();
  drawHistory();
  if (showToast) {
    toast("Monitoring stopped.");
  }
}

async function maybeSendAlert(force = false) {
  const exceeded = state.people > state.threshold;
  if (!force && !exceeded) {
    return;
  }

  const now = Date.now();
  const alertKey = `${getLocation()}-${state.threshold}`;
  if (!force && state.lastAlertKey === alertKey && now - state.lastAlertAt < 30_000) {
    return;
  }

  state.lastAlertKey = alertKey;
  state.lastAlertAt = now;
  const alertPeopleCount = force ? Math.max(state.people, state.threshold + 1) : state.people;
  const payload = {
    location: getLocation() || "Unspecified location",
    count: alertPeopleCount,
    threshold: state.threshold,
    predictedCount: state.predicted,
    recipients: getRecipients()
  };
  payload.message = formatAlertMessage(payload);

  try {
    const response = await fetch("/api/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    upsertAlert(data.alert);
    updateReadouts();
    toast(
      force
        ? "Test alert queued with custom message."
        : `Alert queued: ${payload.count}/${payload.threshold} people at ${payload.location}.`,
      force ? "" : "alert"
    );
    showBrowserNotification(payload);
  } catch (error) {
    toast(`Could not queue alert: ${error.message}`, "alert");
  }
}

function showBrowserNotification(payload) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  new Notification("Queue crowd alert", {
    body: payload.message
  });
}

function upsertAlert(alert) {
  state.alerts = [alert, ...state.alerts.filter((item) => item.id !== alert.id)].slice(0, 100);
  state.alertCount = state.alerts.length;
  renderAlertLog();
}

function makeLogButton(action, label, tone = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `log-button ${tone}`.trim();
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function createEditField(label, field, value, type = "text") {
  const wrapper = document.createElement("label");
  wrapper.className = "edit-field";

  const labelText = document.createElement("span");
  labelText.textContent = label;
  wrapper.append(labelText);

  const control = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
  control.dataset.field = field;
  control.value = value;
  if (type !== "textarea") {
    control.type = type;
  }
  if (type === "number") {
    control.min = "0";
    control.max = "999";
  }
  if (type === "textarea") {
    control.maxLength = 240;
  }
  wrapper.append(control);
  return wrapper;
}

function renderAlertEditor(alert) {
  const item = document.createElement("li");
  item.className = "alert-item editing";
  item.dataset.alertId = alert.id;

  const form = document.createElement("div");
  form.className = "alert-editor";

  const grid = document.createElement("div");
  grid.className = "alert-editor-grid";
  grid.append(
    createEditField("Location", "location", alert.location),
    createEditField("People count", "count", String(alert.count), "number"),
    createEditField("People threshold", "threshold", String(alert.threshold), "number")
  );

  form.append(
    grid,
    createEditField("Recipients", "recipients", (alert.recipients || []).join(", ")),
    createEditField("Message", "message", alert.message || "", "textarea")
  );

  const actions = document.createElement("div");
  actions.className = "editor-actions";
  actions.append(makeLogButton("save-alert", "Save", "primary"), makeLogButton("cancel-edit", "Cancel"));
  form.append(actions);
  item.append(form);
  return item;
}

function renderAlertCard(alert) {
  const item = document.createElement("li");
  item.className = "alert-item";
  item.dataset.alertId = alert.id;

  const row = document.createElement("div");
  row.className = "alert-entry";

  const main = document.createElement("div");
  main.className = "alert-main";

  const title = document.createElement("strong");
  title.textContent = `${alert.location} - ${alert.count}/${alert.threshold} people`;

  const recipients = alert.recipients && alert.recipients.length ? alert.recipients.join(", ") : "no email recipients";
  const time = new Date(alert.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const meta = document.createElement("span");
  meta.className = "alert-meta";
  meta.textContent = `${time} - ${recipients}`;

  const message = document.createElement("p");
  message.className = "alert-message";
  message.textContent = alert.message || "Crowd threshold exceeded";

  main.append(title, meta, message);

  const actions = document.createElement("div");
  actions.className = "log-actions";
  actions.append(makeLogButton("edit-alert", "Edit"), makeLogButton("delete-alert", "Delete", "danger"));

  row.append(main, actions);
  item.append(row);
  return item;
}

function renderAlertLog() {
  els.alertLog.replaceChildren();
  state.alerts.slice(0, 8).forEach((alert) => {
    const item = state.editingAlertId === alert.id ? renderAlertEditor(alert) : renderAlertCard(alert);
    els.alertLog.append(item);
  });
}

function readAlertEditor(item) {
  const valueFor = (field) => item.querySelector(`[data-field="${field}"]`)?.value.trim() || "";
  return {
    location: valueFor("location"),
    count: Number(valueFor("count")),
    threshold: Number(valueFor("threshold")),
    recipients: valueFor("recipients")
      .split(/[,\n;]/)
      .map((entry) => entry.trim())
      .filter(Boolean),
    message: valueFor("message")
  };
}

async function saveEditedAlert(item, id) {
  const payload = readAlertEditor(item);
  const response = await fetch(`/api/alerts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  state.alerts = state.alerts.map((alert) => (alert.id === id ? data.alert : alert));
  state.editingAlertId = "";
  state.alertCount = state.alerts.length;
  renderAlertLog();
  updateReadouts();
  toast("Alert log updated.");
}

async function deleteEditedAlert(id) {
  const response = await fetch(`/api/alerts/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  state.alerts = state.alerts.filter((alert) => alert.id !== id);
  if (state.editingAlertId === id) {
    state.editingAlertId = "";
  }
  state.alertCount = state.alerts.length;
  renderAlertLog();
  updateReadouts();
  toast("Alert removed from log.");
}

async function handleAlertLogAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const item = button.closest("[data-alert-id]");
  const id = item?.dataset.alertId;
  if (!id) {
    return;
  }

  try {
    if (button.dataset.action === "edit-alert") {
      state.editingAlertId = id;
      renderAlertLog();
    } else if (button.dataset.action === "cancel-edit") {
      state.editingAlertId = "";
      renderAlertLog();
    } else if (button.dataset.action === "save-alert") {
      await saveEditedAlert(item, id);
    } else if (button.dataset.action === "delete-alert") {
      await deleteEditedAlert(id);
    }
  } catch (error) {
    toast(`Alert log action failed: ${error.message}`, "alert");
  }
}

async function loadExistingAlerts() {
  try {
    const response = await fetch("/api/alerts");
    const data = await response.json();
    state.alerts = Array.isArray(data.alerts) ? data.alerts : [];
    state.alertCount = state.alerts.length;
    renderAlertLog();
    updateReadouts();
  } catch {
    state.alertCount = 0;
  }
}

function savePreferences() {
  const prefs = {
    threshold: els.threshold.value,
    sensitivity: els.sensitivity.value,
    message: els.message.value
  };
  localStorage.setItem("queue-monitor-prefs", JSON.stringify(prefs));
}

function loadPreferences() {
  try {
    const prefs = JSON.parse(localStorage.getItem("queue-monitor-prefs") || "{}");
    els.threshold.value = prefs.threshold || "5";
    els.sensitivity.value = prefs.sensitivity || "48";
    els.message.value = prefs.message || DEFAULT_ALERT_MESSAGE;
    els.location.value = "";
    els.emails.value = "";
  } catch {
    // Ignore invalid saved preferences.
  }
  state.threshold = clamp(Number(els.threshold.value || 5), 1, 99);
  state.sensitivity = Number(els.sensitivity.value || 48);
}

function bindEvents() {
  els.startCamera.addEventListener("click", startCamera);
  els.startDemo.addEventListener("click", startDemo);
  els.stop.addEventListener("click", () => stopMonitoring(true));
  els.testAlert.addEventListener("click", () => {
    if (validateSetup()) {
      maybeSendAlert(true);
    }
  });
  els.increaseOffset.addEventListener("click", () => {
    state.manualOffset = clamp(state.manualOffset + 1, -10, 20);
    updateReadouts();
    savePreferences();
  });
  els.decreaseOffset.addEventListener("click", () => {
    state.manualOffset = clamp(state.manualOffset - 1, -10, 20);
    updateReadouts();
    savePreferences();
  });
  els.threshold.addEventListener("input", () => {
    state.threshold = clamp(Number(els.threshold.value || 5), 1, 99);
    updateReadouts();
    savePreferences();
  });
  els.sensitivity.addEventListener("input", () => {
    state.sensitivity = Number(els.sensitivity.value || 48);
    savePreferences();
  });
  els.location.addEventListener("input", () => {
    updateReadouts();
  });
  els.message.addEventListener("input", savePreferences);
  els.alertLog.addEventListener("click", handleAlertLogAction);
  window.addEventListener("resize", () => {
    fitCanvasToDisplay();
    drawPlaceholder();
    drawHistory();
  });
}

function prepareBackgroundAsset() {
  window.demoBackground = new Image();
  window.demoBackground.onload = drawPlaceholder;
  window.demoBackground.src = "./assets/concourse.png";
}

loadPreferences();
bindEvents();
prepareBackgroundAsset();
loadExistingAlerts();
updateReadouts();
drawHistory();
