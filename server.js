"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const TOKEN_SECRET = crypto.randomBytes(32).toString("hex");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

const DEFAULT_PRODUCTS = [
  { id: "6-solid", category: "Solid", name: "6-inch Solid Block", dims: "400 x 150 x 200mm", price: 8.5, inStock: true, stockCount: 1700, isPaverOrCurb: false, perSqm: 12.5 },
  { id: "6-hollow", category: "Hollow", name: "6-inch Hollow Block", dims: "400 x 150 x 200mm", price: 8.0, inStock: true, stockCount: 6000, isPaverOrCurb: false, perSqm: 12.5 },
  { id: "5-solid", category: "Solid", name: "5-inch Solid Block", dims: "400 x 125 x 200mm", price: 8.0, inStock: true, stockCount: 1500, isPaverOrCurb: false, perSqm: 12.5 },
  { id: "5-hollow", category: "Hollow", name: "5-inch Hollow Block", dims: "400 x 125 x 200mm", price: 7.5, inStock: true, stockCount: 7500, isPaverOrCurb: false, perSqm: 12.5 },
  { id: "4-solid", category: "Solid", name: "4-inch Solid Block", dims: "400 x 100 x 200mm", price: 7.5, inStock: true, stockCount: 1000, isPaverOrCurb: false, perSqm: 12.5 },
  { id: "4-hollow", category: "Hollow", name: "4-inch Hollow Block", dims: "400 x 100 x 200mm", price: 7.25, inStock: true, stockCount: 1200, isPaverOrCurb: false, perSqm: 12.5 },
];

function createDefaultStore() {
  return {
    settings: {
      companyName: "AB-TANGA BLOCK FACTORY",
      whatsappNumber: "233598955126",
      callNumber: "+233 59 895 5126",
      email: "info@abtanga-blocks.com",
      address: "Tarkwa, Western Region, Ghana",
      mapQuery: "5.3018,-1.9886",
      mapLabel: "Tarkwa, Western Region, Ghana",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=5.3018,-1.9886",
      adminPassword: process.env.ADMIN_PASSWORD || "admin123",
    },
    products: DEFAULT_PRODUCTS,
    analytics: {
      totalVisits: 0,
      visits: [], // { path, referrer, userAgent, ip, timestamp }
    },
    orders: [],
    contacts: [],
  };
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(createDefaultStore(), null, 2), "utf8");
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function isAdminAuthorized(req) {
  const auth = req.headers["authorization"] || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return Boolean(verifyToken(token));
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function sanitizePublicSettings(settings) {
  const { adminPassword, ...publicSettings } = settings;
  return publicSettings;
}

function serveStatic(req, res, urlPath) {
  let cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  if (cleanPath.endsWith("/")) cleanPath += "index.html";
  const relPath = cleanPath.replace(/^\/+/, "");
  let filePath = path.resolve(ROOT_DIR, relPath);

  if (!filePath.startsWith(ROOT_DIR) || filePath.startsWith(DATA_DIR) || filePath === path.join(ROOT_DIR, "server.js")) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    if (!cleanPath.endsWith("/")) {
      res.writeHead(301, { Location: cleanPath + "/" + (urlPath.includes("?") ? "?" + urlPath.split("?")[1] : "") });
      return res.end();
    }
    filePath = path.join(filePath, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end("Not found");
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  const cacheHeader = ext === ".html" ? "no-cache" : "public, max-age=300";

  // Support Range requests for video streaming
  const range = req.headers.range;
  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
    if (Number.isNaN(start) || start >= stat.size || end >= stat.size) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      return res.end();
    }
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": contentType,
      "Cache-Control": cacheHeader,
    });
    return fs.createReadStream(filePath, { start, end }).pipe(res);
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
    "Cache-Control": cacheHeader,
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    });
    return res.end();
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  try {
    // Public API: get config + products
    if (req.method === "GET" && pathname === "/api/config") {
      const store = readStore();
      return sendJson(res, 200, {
        settings: sanitizePublicSettings(store.settings),
        products: store.products,
      });
    }

    // Public API: track page visit
    if (req.method === "POST" && pathname === "/api/track") {
      const body = await readBody(req);
      const store = readStore();
      store.analytics.totalVisits += 1;
      store.analytics.visits.unshift({
        path: String(body.path || "/").slice(0, 120),
        referrer: String(body.referrer || "").slice(0, 250),
        userAgent: String(req.headers["user-agent"] || "").slice(0, 200),
        timestamp: new Date().toISOString(),
      });
      if (store.analytics.visits.length > 500) {
        store.analytics.visits = store.analytics.visits.slice(0, 500);
      }
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    // Public API: submit order
    if (req.method === "POST" && pathname === "/api/orders") {
      const body = await readBody(req);
      const store = readStore();
      const order = {
        id: "ORD-" + Date.now().toString(36).toUpperCase(),
        customerName: String(body.customerName || "").trim(),
        phone: String(body.phone || "").trim(),
        address: String(body.address || "").trim(),
        fulfillment: body.fulfillment === "pickup" ? "pickup" : "delivery",
        notes: String(body.notes || "").trim(),
        items: Array.isArray(body.items) ? body.items : [],
        totalAmount: Number(body.totalAmount || 0),
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      store.orders.unshift(order);
      writeStore(store);
      return sendJson(res, 201, { ok: true, order });
    }

    // Public API: submit contact form
    if (req.method === "POST" && pathname === "/api/contact") {
      const body = await readBody(req);
      const store = readStore();
      const contact = {
        id: "MSG-" + Date.now().toString(36).toUpperCase(),
        name: String(body.name || "").trim(),
        email: String(body.email || "").trim(),
        phone: String(body.phone || "").trim(),
        company: String(body.company || "").trim(),
        message: String(body.message || "").trim(),
        routedToEmail: store.settings.email,
        createdAt: new Date().toISOString(),
      };
      store.contacts.unshift(contact);
      writeStore(store);
      return sendJson(res, 201, { ok: true, contact });
    }

    // Admin API: login
    if (req.method === "POST" && pathname === "/api/admin/login") {
      const body = await readBody(req);
      const store = readStore();
      if (String(body.password || "") !== store.settings.adminPassword) {
        return sendJson(res, 401, { error: "Invalid password" });
      }
      const token = signToken({ role: "admin", exp: Date.now() + 24 * 60 * 60 * 1000 });
      return sendJson(res, 200, { token });
    }

    // Protected Admin APIs
    if (pathname.startsWith("/api/admin/")) {
      if (!isAdminAuthorized(req)) {
        return sendJson(res, 401, { error: "Unauthorized" });
      }

      if (req.method === "GET" && pathname === "/api/admin/dashboard") {
        const store = readStore();
        const todayPrefix = new Date().toISOString().slice(0, 10);
        const todayVisits = store.analytics.visits.filter((v) => v.timestamp.startsWith(todayPrefix)).length;
        const pageBreakdown = store.analytics.visits.reduce((acc, v) => {
          acc[v.path] = (acc[v.path] || 0) + 1;
          return acc;
        }, {});
        return sendJson(res, 200, {
          settings: sanitizePublicSettings(store.settings),
          products: store.products,
          analytics: {
            totalVisits: store.analytics.totalVisits,
            todayVisits,
            pageBreakdown,
            recentVisits: store.analytics.visits.slice(0, 50),
          },
          orders: store.orders,
          contacts: store.contacts,
        });
      }

      if (req.method === "PUT" && pathname === "/api/admin/settings") {
        const body = await readBody(req);
        const store = readStore();
        if (body.companyName !== undefined) store.settings.companyName = String(body.companyName).trim() || store.settings.companyName;
        if (body.whatsappNumber !== undefined) store.settings.whatsappNumber = String(body.whatsappNumber).replace(/[^\d]/g, "");
        if (body.callNumber !== undefined) store.settings.callNumber = String(body.callNumber).trim();
        if (body.email !== undefined) store.settings.email = String(body.email).trim();
        if (body.address !== undefined) store.settings.address = String(body.address).trim();
        if (body.mapQuery !== undefined) store.settings.mapQuery = String(body.mapQuery).trim();
        if (body.mapLabel !== undefined) store.settings.mapLabel = String(body.mapLabel).trim();
        if (body.mapUrl !== undefined) store.settings.mapUrl = String(body.mapUrl).trim();
        if (body.newPassword && String(body.newPassword).trim().length >= 4) {
          store.settings.adminPassword = String(body.newPassword).trim();
        }
        writeStore(store);
        return sendJson(res, 200, { ok: true, settings: sanitizePublicSettings(store.settings) });
      }

      if (req.method === "PUT" && pathname === "/api/admin/products") {
        const body = await readBody(req);
        if (!Array.isArray(body.products)) {
          return sendJson(res, 400, { error: "Expected products array" });
        }
        const store = readStore();
        const updatesById = new Map(body.products.map((p) => [p.id, p]));
        store.products = store.products.map((prod) => {
          const upd = updatesById.get(prod.id);
          if (!upd) return prod;
          const nextPrice = Number(upd.price);
          const nextStock = Math.max(0, Math.round(Number(upd.stockCount ?? prod.stockCount)));
          return {
            ...prod,
            price: Number.isFinite(nextPrice) && nextPrice >= 0 ? nextPrice : prod.price,
            stockCount: nextStock,
            inStock: typeof upd.inStock === "boolean" ? upd.inStock : prod.inStock,
          };
        });
        writeStore(store);
        return sendJson(res, 200, { ok: true, products: store.products });
      }

      if (req.method === "PATCH" && pathname.startsWith("/api/admin/orders/")) {
        const orderId = pathname.split("/").pop();
        const body = await readBody(req);
        const store = readStore();
        const order = store.orders.find((o) => o.id === orderId);
        if (!order) return sendJson(res, 404, { error: "Order not found" });
        if (["pending", "confirmed", "delivered", "cancelled"].includes(body.status)) {
          order.status = body.status;
        }
        writeStore(store);
        return sendJson(res, 200, { ok: true, order });
      }

      return sendJson(res, 404, { error: "Unknown admin endpoint" });
    }

    // Static files
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

ensureStore();
server.listen(PORT, "0.0.0.0", () => {
  console.log(`AB-TANGA BLOCK FACTORY server running at http://localhost:${PORT}/`);
});
