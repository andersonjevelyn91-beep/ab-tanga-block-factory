"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const STORE_KEY = "abtanga:store:v1";
const LOCAL_STORE_PATH = path.join(__dirname, "..", "data", "store.json");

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
      visits: [],
    },
    orders: [],
    contacts: [],
  };
}

function getKvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

async function readStore() {
  const kv = getKvConfig();
  if (kv) {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(STORE_KEY)}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.result) {
        let parsed = data.result;
        try {
          while (typeof parsed === "string") {
            parsed = JSON.parse(parsed);
          }
        } catch (_) {
          parsed = null;
        }
        if (parsed && typeof parsed === "object" && parsed.settings) {
          return parsed;
        }
      }
    }
    const fresh = createDefaultStore();
    await writeStore(fresh);
    return fresh;
  }

  if (fs.existsSync(LOCAL_STORE_PATH)) {
    return JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, "utf8"));
  }
  return createDefaultStore();
}

async function writeStore(store) {
  const kv = getKvConfig();
  if (kv) {
    await fetch(`${kv.url}/set/${encodeURIComponent(STORE_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kv.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(store),
    });
    return;
  }
  try {
    const dir = path.dirname(LOCAL_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (_) {}
}

function getTokenSecret(store) {
  return process.env.TOKEN_SECRET || crypto.createHash("sha256").update((process.env.ADMIN_PASSWORD || store.settings.adminPassword || "admin123") + ":abtanga-v1").digest("hex");
}

function signToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizePublicSettings(settings) {
  const { adminPassword, ...publicSettings } = settings;
  return publicSettings;
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) reject(new Error("Payload too large"));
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

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    return res.end();
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const rawPath = urlObj.pathname;
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;

  try {
    if (req.method === "GET" && pathname === "/api/config") {
      const store = await readStore();
      return sendJson(res, 200, {
        settings: sanitizePublicSettings(store.settings),
        products: store.products,
        persistence: getKvConfig() ? "kv" : "local-ephemeral",
      });
    }

    if (req.method === "POST" && pathname === "/api/track") {
      const body = await readBody(req);
      const store = await readStore();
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
      await writeStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/orders") {
      const body = await readBody(req);
      const store = await readStore();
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
      await writeStore(store);
      return sendJson(res, 201, { ok: true, order });
    }

    if (req.method === "POST" && pathname === "/api/contact") {
      const body = await readBody(req);
      const store = await readStore();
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
      await writeStore(store);
      return sendJson(res, 201, { ok: true, contact });
    }

    if (req.method === "POST" && pathname === "/api/admin/login") {
      const body = await readBody(req);
      const store = await readStore();
      const expectedPassword = process.env.ADMIN_PASSWORD || store.settings.adminPassword;
      if (String(body.password || "") !== expectedPassword) {
        return sendJson(res, 401, { error: "Invalid password" });
      }
      const token = signToken({ role: "admin", exp: Date.now() + 24 * 60 * 60 * 1000 }, getTokenSecret(store));
      return sendJson(res, 200, { token });
    }

    if (pathname.startsWith("/api/admin/")) {
      const store = await readStore();
      const auth = req.headers["authorization"] || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      if (!verifyToken(token, getTokenSecret(store))) {
        return sendJson(res, 401, { error: "Unauthorized" });
      }

      if (req.method === "GET" && pathname === "/api/admin/dashboard") {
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
        await writeStore(store);
        return sendJson(res, 200, { ok: true, settings: sanitizePublicSettings(store.settings) });
      }

      if (req.method === "PUT" && pathname === "/api/admin/products") {
        const body = await readBody(req);
        if (!Array.isArray(body.products)) {
          return sendJson(res, 400, { error: "Expected products array" });
        }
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
        await writeStore(store);
        return sendJson(res, 200, { ok: true, products: store.products });
      }

      if (req.method === "PATCH" && pathname.startsWith("/api/admin/orders/")) {
        const orderId = pathname.split("/").pop();
        const body = await readBody(req);
        const order = store.orders.find((o) => o.id === orderId);
        if (!order) return sendJson(res, 404, { error: "Order not found" });
        if (["pending", "confirmed", "delivered", "cancelled"].includes(body.status)) {
          order.status = body.status;
        }
        await writeStore(store);
        return sendJson(res, 200, { ok: true, order });
      }

      return sendJson(res, 404, { error: "Unknown admin endpoint" });
    }

    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: err.message || "Internal server error" });
  }
};
