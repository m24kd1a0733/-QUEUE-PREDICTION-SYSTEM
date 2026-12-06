const crypto = require("crypto");
const fs = require("fs");
const fsp = require("fs/promises");
const http = require("http");
const path = require("path");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const ALERTS_FILE = path.join(DATA_DIR, "alerts.json");
const PORT = Number(process.env.PORT || 4173);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".ico": "image/x-icon"
};

async function ensureDataStore() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ALERTS_FILE)) {
    await fsp.writeFile(ALERTS_FILE, "[]\n", "utf8");
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(body);
}

function sendText(res, statusCode, body, contentType = "text/plain; charset=utf-8") {
  res.writeHead(statusCode, {
    "content-type": contentType,
    "cache-control": "no-store"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request body is too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim()) {
    return {};
  }
  return JSON.parse(raw);
}

async function getAlerts() {
  await ensureDataStore();
  const raw = await fsp.readFile(ALERTS_FILE, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function cleanString(value, fallback, maxLength) {
  const text = String(value ?? fallback ?? "").trim();
  return (text || String(fallback ?? "")).slice(0, maxLength);
}

function cleanNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(number)));
}

function cleanRecipients(value, fallback = []) {
  const source = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n;]/)
      : fallback;
  return source.map((item) => String(item).trim()).filter(Boolean).slice(0, 12);
}

function cleanAlertFields(payload, existing = {}) {
  return {
    location: cleanString(payload.location, existing.location || "Unspecified location", 120),
    count: cleanNumber(payload.count, existing.count || 0, 0, 999),
    threshold: cleanNumber(payload.threshold, existing.threshold || 1, 1, 999),
    predictedCount: cleanNumber(payload.predictedCount, existing.predictedCount || 0, 0, 999),
    recipients: cleanRecipients(payload.recipients, existing.recipients || []),
    channel: existing.channel || "prototype-email-queue",
    message: cleanString(payload.message, existing.message || "Crowd threshold exceeded", 240)
  };
}

async function writeAlerts(alerts) {
  await fsp.writeFile(ALERTS_FILE, `${JSON.stringify(alerts.slice(0, 100), null, 2)}\n`, "utf8");
}

async function saveAlert(payload) {
  const alerts = await getAlerts();
  const alert = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...cleanAlertFields(payload)
  };
  alerts.unshift(alert);
  await writeAlerts(alerts);
  return alert;
}

async function updateAlert(id, payload) {
  const alerts = await getAlerts();
  const index = alerts.findIndex((alert) => alert.id === id);
  if (index === -1) {
    return null;
  }
  alerts[index] = {
    ...alerts[index],
    ...cleanAlertFields(payload, alerts[index]),
    updatedAt: new Date().toISOString()
  };
  await writeAlerts(alerts);
  return alerts[index];
}

async function deleteAlert(id) {
  const alerts = await getAlerts();
  const nextAlerts = alerts.filter((alert) => alert.id !== id);
  if (nextAlerts.length === alerts.length) {
    return false;
  }
  await writeAlerts(nextAlerts);
  return true;
}

function safePublicPath(pathname) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const decoded = decodeURIComponent(requested);
  const candidate = path.normalize(path.join(PUBLIC_DIR, decoded));
  if (!candidate.startsWith(PUBLIC_DIR)) {
    return null;
  }
  return candidate;
}

async function serveStatic(req, res, pathname) {
  const filePath = safePublicPath(pathname);
  if (!filePath) {
    sendText(res, 403, "Forbidden");
    return;
  }

  try {
    const file = await fsp.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "content-type": mimeTypes[ext] || "application/octet-stream",
      "cache-control": ext === ".png" ? "public, max-age=3600" : "no-store"
    });
    res.end(file);
  } catch (error) {
    if (error.code === "ENOENT") {
      sendText(res, 404, "Not found");
      return;
    }
    console.error(error);
    sendText(res, 500, "Internal server error");
  }
}

async function handleRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (requestUrl.pathname === "/api/health" && req.method === "GET") {
    sendJson(res, 200, {
      ok: true,
      app: "Queue Prediction and Crowd Monitoring System",
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (requestUrl.pathname === "/api/alerts" && req.method === "GET") {
    sendJson(res, 200, { alerts: await getAlerts() });
    return;
  }

  if (requestUrl.pathname === "/api/alerts" && req.method === "POST") {
    try {
      const payload = await readJsonBody(req);
      const alert = await saveAlert(payload);
      console.log(
        `[alert] ${alert.location}: ${alert.count}/${alert.threshold}, recipients=${alert.recipients.join(",") || "none"}`
      );
      sendJson(res, 201, { ok: true, alert });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message });
    }
    return;
  }

  const alertItemMatch = requestUrl.pathname.match(/^\/api\/alerts\/([^/]+)$/);
  if (alertItemMatch && req.method === "PATCH") {
    try {
      const payload = await readJsonBody(req);
      const alert = await updateAlert(decodeURIComponent(alertItemMatch[1]), payload);
      if (!alert) {
        sendJson(res, 404, { ok: false, error: "Alert not found" });
        return;
      }
      sendJson(res, 200, { ok: true, alert });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message });
    }
    return;
  }

  if (alertItemMatch && req.method === "DELETE") {
    const deleted = await deleteAlert(decodeURIComponent(alertItemMatch[1]));
    if (!deleted) {
      sendJson(res, 404, { ok: false, error: "Alert not found" });
      return;
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    sendText(res, 405, "Method not allowed");
    return;
  }

  await serveStatic(req, res, requestUrl.pathname);
}

ensureDataStore()
  .then(() => {
    const server = http.createServer((req, res) => {
      handleRequest(req, res).catch((error) => {
        console.error(error);
        sendText(res, 500, "Internal server error");
      });
    });

    server.listen(PORT, () => {
      console.log(`Queue Monitor prototype running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
