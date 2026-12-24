(function () {
  "use strict";

  const TOKEN_KEY = "abtanga_admin_token";
  let token = localStorage.getItem(TOKEN_KEY) || "";
  let dashboardData = null;

  const loginView = document.getElementById("login-view");
  const dashboardView = document.getElementById("dashboard-view");
  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");
  const toastEl = document.getElementById("admin-toast");

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toastEl.hidden = true;
    }, 3000);
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(path, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== "/api/admin/login") {
      logout();
      throw new Error("Session expired");
    }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function logout() {
    token = "";
    localStorage.removeItem(TOKEN_KEY);
    dashboardView.hidden = true;
    loginView.hidden = false;
  }

  async function loadDashboard() {
    dashboardData = await api("/api/admin/dashboard");
    loginView.hidden = true;
    dashboardView.hidden = false;
    renderDashboard();
  }

  function renderDashboard() {
    const { settings, products, analytics, orders, contacts } = dashboardData;

    document.getElementById("stat-total-visits").textContent = analytics.totalVisits.toLocaleString();
    document.getElementById("stat-today-visits").textContent = analytics.todayVisits.toLocaleString();
    document.getElementById("stat-total-orders").textContent = orders.length.toLocaleString();
    document.getElementById("stat-total-contacts").textContent = contacts.length.toLocaleString();
    document.getElementById("badge-orders").textContent = orders.length;
    document.getElementById("badge-contacts").textContent = contacts.length;

    // Page breakdown
    const breakdownEl = document.getElementById("page-breakdown");
    const entries = Object.entries(analytics.pageBreakdown || {});
    breakdownEl.innerHTML = entries.length
      ? entries.map(([p, count]) => `
        <div class="flex items-center justify-between rounded-md border px-3 py-2">
          <span class="font-mono text-xs">${esc(p)}</span>
          <span class="font-semibold">${count} visits</span>
        </div>`).join("")
      : '<p class="text-muted-foreground">No visits recorded yet.</p>';

    // Recent visits
    const visitsTbody = document.getElementById("recent-visits-tbody");
    visitsTbody.innerHTML = analytics.recentVisits.length
      ? analytics.recentVisits.slice(0, 20).map((v) => `
        <tr>
          <td class="whitespace-nowrap text-xs text-muted-foreground">${esc(new Date(v.timestamp).toLocaleString())}</td>
          <td class="font-mono text-xs">${esc(v.path)}</td>
          <td class="text-xs text-muted-foreground">${esc(v.referrer || "Direct")}</td>
        </tr>`).join("")
      : '<tr><td colspan="3" class="text-center text-muted-foreground py-4">No visits recorded yet.</td></tr>';

    // Products
    const prodTbody = document.getElementById("products-tbody");
    prodTbody.innerHTML = products.map((p) => `
      <tr data-prod-id="${esc(p.id)}">
        <td>
          <div class="font-semibold">${esc(p.name)}</div>
          <div class="text-xs text-muted-foreground">${esc(p.dims)}</div>
        </td>
        <td class="text-xs">${esc(p.category)}</td>
        <td style="width:130px"><input type="number" step="0.05" min="0" class="admin-input prod-price" value="${p.price}"></td>
        <td style="width:130px"><input type="number" step="1" min="0" class="admin-input prod-stock" value="${p.stockCount}"></td>
        <td style="width:160px">
          <select class="admin-input prod-instock">
            <option value="true" ${p.inStock ? "selected" : ""}>In stock</option>
            <option value="false" ${!p.inStock ? "selected" : ""}>Made to order</option>
          </select>
        </td>
      </tr>`).join("");

    // Settings
    document.getElementById("set-company").value = settings.companyName || "";
    document.getElementById("set-whatsapp").value = settings.whatsappNumber || "";
    document.getElementById("set-call").value = settings.callNumber || "";
    document.getElementById("set-email").value = settings.email || "";
    document.getElementById("set-address").value = settings.address || "";
    document.getElementById("set-map-query").value = settings.mapQuery || "";
    document.getElementById("set-map-label").value = settings.mapLabel || "";
    document.getElementById("set-map-url").value = settings.mapUrl || "";
    document.getElementById("set-password").value = "";
    updateAdminMapPreview();

    // Orders
    const ordersEl = document.getElementById("orders-list");
    ordersEl.innerHTML = orders.length
      ? orders.map((o) => `
        <div class="rounded-xl border bg-background p-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-mono text-xs font-bold text-primary">${esc(o.id)}</span>
              <span class="ml-2 font-semibold">${esc(o.customerName)}</span>
              <span class="ml-2 text-xs text-muted-foreground">${esc(o.phone)}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold">GH₵${Number(o.totalAmount || 0).toFixed(2)}</span>
              <select class="admin-input order-status-select" data-order-id="${esc(o.id)}" style="width:auto;height:2rem;">
                ${["pending", "confirmed", "delivered", "cancelled"].map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="mt-2 text-xs text-muted-foreground">
            ${esc(o.fulfillment === "pickup" ? "Factory pickup" : `Delivery: ${o.address}`)} · ${esc(new Date(o.createdAt).toLocaleString())}
          </div>
          <ul class="mt-2 list-disc pl-5 text-xs">
            ${(o.items || []).map((it) => `<li>${esc(it.qty)} × ${esc(it.name)} (GH₵${Number(it.lineTotal || 0).toFixed(2)})</li>`).join("")}
          </ul>
          ${o.notes ? `<div class="mt-2 rounded bg-secondary/40 px-2.5 py-1.5 text-xs">Notes: ${esc(o.notes)}</div>` : ""}
        </div>`).join("")
      : '<div class="rounded-xl border bg-background p-6 text-center text-sm text-muted-foreground">No orders submitted yet.</div>';

    // Contacts
    const contactsEl = document.getElementById("contacts-list");
    contactsEl.innerHTML = contacts.length
      ? contacts.map((c) => `
        <div class="rounded-xl border bg-background p-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-semibold">${esc(c.name)}</span>
              ${c.company ? `<span class="ml-2 text-xs text-muted-foreground">(${esc(c.company)})</span>` : ""}
            </div>
            <span class="text-xs text-muted-foreground">${esc(new Date(c.createdAt).toLocaleString())}</span>
          </div>
          <div class="mt-1 text-xs text-muted-foreground">
            Email: <a class="text-accent hover:underline" href="mailto:${esc(c.email)}">${esc(c.email)}</a>
            ${c.phone ? ` · Phone: ${esc(c.phone)}` : ""}
            · Routed to: <span class="font-medium text-foreground">${esc(c.routedToEmail)}</span>
          </div>
          <p class="mt-2 rounded bg-secondary/40 p-2.5 text-sm">${esc(c.message)}</p>
        </div>`).join("")
      : '<div class="rounded-xl border bg-background p-6 text-center text-sm text-muted-foreground">No contact messages yet.</div>';
  }

  // Tab switching
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-admin-tab");
      document.querySelectorAll("[data-admin-tab]").forEach((b) => b.classList.toggle("is-active", b === btn));
      ["analytics", "prices", "settings", "orders", "contacts"].forEach((id) => {
        document.getElementById(`panel-${id}`).hidden = id !== target;
      });
    });
  });

  // Login
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    try {
      const data = await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password: document.getElementById("admin-password").value }),
      });
      token = data.token;
      localStorage.setItem(TOKEN_KEY, token);
      await loadDashboard();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove("hidden");
    }
  });

  // Save products
  document.getElementById("save-products-btn").addEventListener("click", async () => {
    const rows = Array.from(document.querySelectorAll("#products-tbody tr"));
    const products = rows.map((tr) => ({
      id: tr.getAttribute("data-prod-id"),
      price: Number(tr.querySelector(".prod-price").value),
      stockCount: Number(tr.querySelector(".prod-stock").value),
      inStock: tr.querySelector(".prod-instock").value === "true",
    }));
    try {
      await api("/api/admin/products", {
        method: "PUT",
        body: JSON.stringify({ products }),
      });
      showToast("Prices & stock updated!");
      await loadDashboard();
    } catch (err) {
      showToast("Error: " + err.message);
    }
  });

  function updateAdminMapPreview() {
    const q = (document.getElementById("set-map-query").value || document.getElementById("set-address").value || "Tarkwa, Western Region, Ghana").trim();
    const iframe = document.getElementById("admin-map-preview");
    if (iframe) {
      iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=14&output=embed`;
    }
  }

  document.getElementById("set-map-query").addEventListener("input", updateAdminMapPreview);

  // Save settings
  document.getElementById("settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const mapQuery = document.getElementById("set-map-query").value.trim();
    const mapUrlInput = document.getElementById("set-map-url").value.trim();
    const payload = {
      companyName: document.getElementById("set-company").value,
      whatsappNumber: document.getElementById("set-whatsapp").value,
      callNumber: document.getElementById("set-call").value,
      email: document.getElementById("set-email").value,
      address: document.getElementById("set-address").value,
      mapQuery,
      mapLabel: document.getElementById("set-map-label").value,
      mapUrl: mapUrlInput || (mapQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}` : ""),
      newPassword: document.getElementById("set-password").value,
    };
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showToast("Business settings saved!");
      await loadDashboard();
    } catch (err) {
      showToast("Error: " + err.message);
    }
  });

  // Order status change
  document.getElementById("orders-list").addEventListener("change", async (e) => {
    const sel = e.target.closest(".order-status-select");
    if (!sel) return;
    try {
      await api(`/api/admin/orders/${encodeURIComponent(sel.getAttribute("data-order-id"))}`, {
        method: "PATCH",
        body: JSON.stringify({ status: sel.value }),
      });
      showToast("Order status updated");
    } catch (err) {
      showToast("Error: " + err.message);
    }
  });

  document.getElementById("refresh-btn").addEventListener("click", () => loadDashboard().then(() => showToast("Refreshed")));
  document.getElementById("logout-btn").addEventListener("click", logout);

  if (token) {
    loadDashboard().catch(() => {});
  }
})();
