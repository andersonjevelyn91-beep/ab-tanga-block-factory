(function () {
  "use strict";

  let SITE_CONFIG = {
    companyName: "AB-TANGA BLOCK FACTORY",
    whatsappNumber: "233598955126",
    callNumber: "+233 59 895 5126",
    email: "info@abtanga-blocks.com",
    address: "Tarkwa, Western Region, Ghana",
    mapQuery: "5.3018,-1.9886",
    mapLabel: "Tarkwa, Western Region, Ghana",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=5.3018,-1.9886",
  };

  let PRODUCTS = [
    {
      id: "6-solid",
      category: "Solid",
      name: "6-inch Solid Block",
      dims: "400 x 150 x 200mm",
      price: 8.5,
      inStock: true,
      stockCount: 1700,
      badgeText: "In stock — about 1,700 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
    {
      id: "6-hollow",
      category: "Hollow",
      name: "6-inch Hollow Block",
      dims: "400 x 150 x 200mm",
      price: 8.0,
      inStock: true,
      stockCount: 6000,
      badgeText: "In stock — about 6,000 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
    {
      id: "5-solid",
      category: "Solid",
      name: "5-inch Solid Block",
      dims: "400 x 125 x 200mm",
      price: 8.0,
      inStock: true,
      stockCount: 1500,
      badgeText: "In stock — about 1,500 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
    {
      id: "5-hollow",
      category: "Hollow",
      name: "5-inch Hollow Block",
      dims: "400 x 125 x 200mm",
      price: 7.5,
      inStock: true,
      stockCount: 7500,
      badgeText: "In stock — about 7,500 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
    {
      id: "4-solid",
      category: "Solid",
      name: "4-inch Solid Block",
      dims: "400 x 100 x 200mm",
      price: 7.5,
      inStock: true,
      stockCount: 1000,
      badgeText: "In stock — about 1,000 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
    {
      id: "4-hollow",
      category: "Hollow",
      name: "4-inch Hollow Block",
      dims: "400 x 100 x 200mm",
      price: 7.25,
      inStock: true,
      stockCount: 1200,
      badgeText: "In stock — about 1,200 available",
      badgeStyle: "success",
      cardBorder: "border-success/40",
      isPaverOrCurb: false,
      perSqm: 12.5,
    },
  ];

  const ICONS = {
    ruler:
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-ruler h-3 w-3" aria-hidden="true"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"></path><path d="m14.5 12.5 2-2"></path><path d="m11.5 9.5 2-2"></path><path d="m8.5 6.5 2-2"></path><path d="m17.5 15.5 2-2"></path></svg>',
    minus:
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-minus h-4 w-4" aria-hidden="true"><path d="M5 12h14"></path></svg>',
    plus:
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plus h-4 w-4" aria-hidden="true"><path d="M5 12h14"></path><path d="M12 5v14"></path></svg>',
    trash:
      '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>',
  };

  const state = {
    category: "All",
    fulfillment: "delivery", // 'delivery' | 'pickup'
    cart: {}, // productId -> quantity
    cardQty: {}, // productId -> pending quantity input
    paveMode: "area", // 'area' | 'dims'
    paveUnit: "m", // 'm' | 'ft'
    wallUnit: "m",
    curbUnit: "m",
  };

  PRODUCTS.forEach((p) => {
    state.cardQty[p.id] = 100;
  });

  function ghs(amount) {
    return "GH₵" + amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function badgeClasses(style) {
    if (style === "success") return "bg-success text-success-foreground";
    if (style === "warning") return "bg-warning text-black";
    return "bg-accent text-accent-foreground";
  }

  // Toast notifications
  function showToast(message, type = "success", actionText = "", actionHref = "") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `amj-toast amj-toast-${type}`;
    toast.innerHTML =
      `<span>${escapeHtml(message)}</span>` +
      (actionText && actionHref
        ? `<a href="${escapeHtml(actionHref)}" class="shrink-0 font-semibold text-accent hover:underline">${escapeHtml(actionText)}</a>`
        : "");
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  // Video fallback if remote video can't load offline
  function setupHeroVideoFallback() {
    const video = document.getElementById("hero-video");
    const fallback = document.getElementById("hero-video-fallback");
    if (!video || !fallback) return;

    const showFallback = () => {
      video.style.display = "none";
      fallback.classList.remove("is-hidden");
    };

    video.addEventListener("error", showFallback, { once: true });
    // If video still has no network state / metadata after 4s and error wasn't emitted, check readiness
    setTimeout(() => {
      if (video.readyState === 0 && (video.networkState === 3 || video.error)) {
        showFallback();
      }
    }, 4000);
  }

  // Render Catalog cards
  function createCardHtml(p) {
    const qty = state.cardQty[p.id] || 100;
    return `
      <div class="flex flex-col rounded-xl border border-l-4 ${p.cardBorder} bg-card text-card-foreground shadow" data-product-card="${p.id}" data-category="${escapeHtml(p.category)}">
        <div class="flex flex-1 flex-col gap-3 p-4">
          <div>
            <div class="text-xs uppercase tracking-wide text-muted-foreground">${escapeHtml(p.category)}</div>
            <h3 class="mt-1 font-display text-lg font-semibold leading-tight">${escapeHtml(p.name)}</h3>
            <div class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">${ICONS.ruler} ${escapeHtml(p.dims)}</div>
          </div>
          <div class="text-3xl font-bold text-primary">${ghs(p.price)}<span class="text-sm font-normal text-muted-foreground"> / block</span></div>
          <div>
            <div class="inline-flex items-center rounded-md border border-transparent px-2.5 py-0.5 text-xs font-semibold shadow ${badgeClasses(p.badgeStyle)}">${escapeHtml(p.badgeText)}</div>
          </div>
          <div class="mt-auto space-y-2">
            <div class="flex items-center gap-1">
              <button type="button" data-step="-50" data-id="${p.id}" class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground" aria-label="Decrease by 50">${ICONS.minus}</button>
              <input type="number" min="1" inputmode="numeric" value="${qty}" data-qty-input="${p.id}" aria-label="Quantity" class="flex h-9 w-full flex-1 rounded-md border border-input bg-transparent px-3 py-1 text-center text-base shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm">
              <button type="button" data-step="50" data-id="${p.id}" class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground" aria-label="Increase by 50">${ICONS.plus}</button>
            </div>
            <button type="button" data-add-id="${p.id}" class="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90">
              ${ICONS.plus} <span>Add ${qty.toLocaleString()} to order</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCatalog() {
    const avail = PRODUCTS.filter((p) => p.inStock);
    const mto = PRODUCTS.filter((p) => !p.inStock);
    document.getElementById("grid-available").innerHTML = avail.map(createCardHtml).join("");
    document.getElementById("grid-mto").innerHTML = mto.map(createCardHtml).join("");
    applyCategoryFilter();
  }

  function applyCategoryFilter() {
    const cat = state.category;
    let availVisible = 0;
    let mtoVisible = 0;

    document.querySelectorAll("[data-product-card]").forEach((card) => {
      const match = cat === "All" || card.dataset.category === cat;
      card.classList.toggle("is-hidden-cat", !match);
      if (match) {
        if (card.closest("#grid-available")) availVisible++;
        else mtoVisible++;
      }
    });

    document.getElementById("section-available").hidden = availVisible === 0;
    document.getElementById("section-mto").hidden = mtoVisible === 0;
    document.getElementById("count-available").textContent = `${availVisible} ${availVisible === 1 ? "product" : "products"}`;
    document.getElementById("count-mto").textContent = `${mtoVisible} ${mtoVisible === 1 ? "product" : "products"}`;

    document.querySelectorAll("#category-filters button").forEach((btn) => {
      const active = btn.dataset.category === cat;
      btn.className = active
        ? "rounded-full border border-primary bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition"
        : "rounded-full border border-border bg-background px-4 py-1.5 text-sm font-medium transition hover:bg-secondary";
    });
  }

  function syncCardQtyUI(id) {
    const qty = Math.max(1, parseInt(state.cardQty[id], 10) || 1);
    state.cardQty[id] = qty;
    const input = document.querySelector(`[data-qty-input="${id}"]`);
    if (input && parseInt(input.value, 10) !== qty) {
      input.value = String(qty);
    }
    const addBtnSpan = document.querySelector(`[data-add-id="${id}"] span`);
    if (addBtnSpan) {
      addBtnSpan.textContent = `Add ${qty.toLocaleString()} to order`;
    }
  }

  function addToCart(id, qty) {
    const p = getProduct(id);
    if (!p) return;
    const cleanQty = Math.max(1, Math.round(qty));
    state.cart[id] = (state.cart[id] || 0) + cleanQty;
    renderCart();
    showToast(`Added ${cleanQty.toLocaleString()} × ${p.name}`, "success", "View order", "#order-form");
  }

  function updateSubmitButtonState() {
    const hasItems = Object.keys(state.cart).length > 0;
    const name = document.getElementById("order-name").value.trim();
    const phone = document.getElementById("order-phone").value.trim();
    document.getElementById("submit-order-btn").disabled = !(hasItems && name && phone);
  }

  function getCartStats() {
    let subtotal = 0;
    let totalPieces = 0;
    let paverCurbPieces = 0;
    let otherPieces = 0;

    const items = Object.entries(state.cart)
      .map(([id, qty]) => {
        const product = getProduct(id);
        if (!product || qty <= 0) return null;
        const lineTotal = product.price * qty;
        subtotal += lineTotal;
        totalPieces += qty;
        if (product.isPaverOrCurb) paverCurbPieces += qty;
        else otherPieces += qty;
        return { product, qty, lineTotal };
      })
      .filter(Boolean);

    const qualifiesFreeDelivery = paverCurbPieces >= 1000 || otherPieces >= 500;
    return { items, subtotal, totalPieces, paverCurbPieces, otherPieces, qualifiesFreeDelivery };
  }

  function renderCart() {
    const container = document.getElementById("cart-container");
    const headerLink = document.getElementById("header-cart-link");
    const headerTotal = document.getElementById("header-cart-total");
    const headerCount = document.getElementById("header-cart-count");

    const { items, subtotal, totalPieces, paverCurbPieces, otherPieces, qualifiesFreeDelivery } = getCartStats();

    if (items.length === 0) {
      container.innerHTML =
        '<div class="py-4 text-center text-sm text-muted-foreground">Your order is empty. Pick items from the catalog above or use the estimator.</div>';
      headerLink.hidden = true;
      updateSubmitButtonState();
      return;
    }

    headerLink.hidden = false;
    headerTotal.textContent = ghs(subtotal);
    headerCount.textContent = String(items.length);

    let deliveryBannerHtml = "";
    if (state.fulfillment === "pickup") {
      deliveryBannerHtml = `<div class="delivery-banner delivery-banner-free mt-3"><strong>Free factory pickup</strong> — no delivery fee applies.</div>`;
    } else if (qualifiesFreeDelivery) {
      deliveryBannerHtml = `<div class="delivery-banner delivery-banner-free mt-3"><strong>Qualifies for free delivery</strong> within 7 miles of Katapor factory.</div>`;
    } else {
      const notes = [];
      if (paverCurbPieces > 0) notes.push(`${(1000 - paverCurbPieces).toLocaleString()} more pavers/curbs`);
      if (otherPieces > 0) notes.push(`${(500 - otherPieces).toLocaleString()} more blocks`);
      deliveryBannerHtml = `<div class="delivery-banner delivery-banner-info mt-3">Add ${notes.join(" or ")} for free delivery within 7 miles — otherwise delivery is quoted before you pay.</div>`;
    }

    container.innerHTML = `
      <div class="mb-2 flex items-center justify-between">
        <span class="font-display text-sm font-bold">Order summary (${totalPieces.toLocaleString()} pieces)</span>
        <button type="button" id="clear-cart-btn" class="cursor-pointer text-xs font-medium text-muted-foreground hover:text-destructive">Clear all</button>
      </div>
      <div>
        ${items
          .map(
            ({ product, qty, lineTotal }) => `
          <div class="cart-line-item">
            <div class="min-w-0 flex-1">
              <div class="font-medium leading-tight">${escapeHtml(product.name)}</div>
              <div class="text-xs text-muted-foreground">${ghs(product.price)} / block</div>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-cart-step="-50" data-cart-id="${product.id}" class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-input bg-background hover:bg-secondary" aria-label="Decrease quantity">${ICONS.minus}</button>
              <input type="number" min="1" value="${qty}" data-cart-qty="${product.id}" class="h-8 w-20 rounded-md border border-input bg-transparent px-2 text-center text-sm" aria-label="Order quantity">
              <button type="button" data-cart-step="50" data-cart-id="${product.id}" class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-input bg-background hover:bg-secondary" aria-label="Increase quantity">${ICONS.plus}</button>
            </div>
            <div class="w-24 text-right text-sm font-semibold">${ghs(lineTotal)}</div>
            <button type="button" data-cart-remove="${product.id}" class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-danger-light hover:text-danger" aria-label="Remove item">${ICONS.trash}</button>
          </div>`
          )
          .join("")}
      </div>
      <div class="mt-3 flex items-baseline justify-between border-t pt-3">
        <span class="text-sm text-muted-foreground">Estimated subtotal (excl. delivery if applicable)</span>
        <span class="font-display text-xl font-bold text-primary">${ghs(subtotal)}</span>
      </div>
      ${deliveryBannerHtml}
    `;

    updateSubmitButtonState();
  }

  // Render Specs Table
  function renderSpecsTable() {
    const tbody = document.getElementById("specs-tbody");
    tbody.innerHTML = PRODUCTS.map(
      (p) => `
      <tr>
        <td class="font-medium">${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.category)}</td>
        <td class="whitespace-nowrap text-muted-foreground">${escapeHtml(p.dims)}</td>
        <td class="whitespace-nowrap font-semibold text-primary">${ghs(p.price)}</td>
        <td class="whitespace-nowrap"><span class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${p.badgeStyle === "success" ? "bg-success-light text-success" : p.badgeStyle === "warning" ? "bg-warning-light text-foreground" : "bg-secondary text-foreground"}">${escapeHtml(p.badgeText)}</span></td>
      </tr>`
    ).join("");
  }

  // Estimator calculations
  const FT_TO_M = 0.3048;
  const SQFT_TO_SQM = 0.092903;

  function renderEstimateCard(targetId, { heading, summary, baseCount, extraCount, totalCount, cost, productId }) {
    const el = document.getElementById(targetId);
    el.innerHTML = `
      <div class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">${escapeHtml(heading)}</div>
      <div class="mt-1 font-display text-3xl font-bold text-primary">${totalCount.toLocaleString()} <span class="text-base font-medium text-muted-foreground">pieces</span></div>
      <div class="mt-1 text-sm text-muted-foreground">${escapeHtml(summary)}</div>
      <div class="mt-3 space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <div class="flex justify-between"><span>Base quantity</span><strong class="text-foreground">${baseCount.toLocaleString()} pcs</strong></div>
        <div class="flex justify-between"><span>Allowance</span><strong class="text-foreground">+${extraCount.toLocaleString()} pcs</strong></div>
        <div class="flex justify-between text-sm"><span>Estimated cost</span><strong class="text-primary">${ghs(cost)}</strong></div>
      </div>
      <button type="button" data-est-add="${productId}" data-est-qty="${totalCount}" class="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90">
        ${ICONS.plus} Add ${totalCount.toLocaleString()} to order
      </button>
    `;
  }

  function updatePavingEstimate() {
    const product = getProduct(document.getElementById("pave-product").value);
    const useWaste = document.getElementById("pave-waste").checked;
    let sqm = 0;

    if (state.paveMode === "area") {
      const val = parseFloat(document.getElementById("pave-area").value) || 0;
      sqm = state.paveUnit === "m" ? val : val * SQFT_TO_SQM;
    } else {
      const l = parseFloat(document.getElementById("pave-len").value) || 0;
      const w = parseFloat(document.getElementById("pave-wid").value) || 0;
      const lm = state.paveUnit === "m" ? l : l * FT_TO_M;
      const wm = state.paveUnit === "m" ? w : w * FT_TO_M;
      sqm = lm * wm;
    }

    if (sqm <= 0 || !product) {
      document.getElementById("pave-result").innerHTML =
        '<div class="text-sm text-muted-foreground">Enter area and pick a paver to see the estimate.</div>';
      return;
    }

    const baseCount = Math.ceil(sqm * product.perSqm);
    const extraCount = useWaste ? Math.ceil(baseCount * 0.1) : 0;
    const totalCount = baseCount + extraCount;

    renderEstimateCard("pave-result", {
      heading: "Estimated pavers needed",
      summary: `${sqm.toFixed(1)} m² × ${product.perSqm}/m² (${product.name})`,
      baseCount,
      extraCount,
      totalCount,
      cost: totalCount * product.price,
      productId: product.id,
    });
  }

  function updateWallEstimate() {
    const product = getProduct(document.getElementById("wall-product").value);
    const useWaste = document.getElementById("wall-waste").checked;
    const l = parseFloat(document.getElementById("wall-len").value) || 0;
    const h = parseFloat(document.getElementById("wall-hei").value) || 0;
    const lm = state.wallUnit === "m" ? l : l * FT_TO_M;
    const hm = state.wallUnit === "m" ? h : h * FT_TO_M;
    const sqm = lm * hm;

    if (sqm <= 0 || !product) {
      document.getElementById("wall-result").innerHTML =
        '<div class="text-sm text-muted-foreground">Enter wall length and height to see the estimate.</div>';
      return;
    }

    const rate = product.perSqm || 12.5;
    const baseCount = Math.ceil(sqm * rate);
    const extraCount = useWaste ? Math.ceil(baseCount * 0.05) : 0;
    const totalCount = baseCount + extraCount;

    renderEstimateCard("wall-result", {
      heading: "Estimated wall blocks needed",
      summary: `${sqm.toFixed(1)} m² × ${rate}/m² (${product.name})`,
      baseCount,
      extraCount,
      totalCount,
      cost: totalCount * product.price,
      productId: product.id,
    });
  }

  function updateCurbEstimate() {
    const product = getProduct("curbstone");
    const useWaste = document.getElementById("curb-waste").checked;
    const rawLen = parseFloat(document.getElementById("curb-len").value) || 0;
    const metres = state.curbUnit === "m" ? rawLen : rawLen * FT_TO_M;

    if (metres <= 0) {
      document.getElementById("curb-result").innerHTML =
        '<div class="text-sm text-muted-foreground">Enter total length to see how many curbstones you need.</div>';
      return;
    }

    const baseCount = Math.ceil(metres * 2);
    const extraCount = useWaste ? Math.ceil(baseCount * 0.05) : 0;
    const totalCount = baseCount + extraCount;

    renderEstimateCard("curb-result", {
      heading: "Estimated curbstones needed",
      summary: `${metres.toFixed(1)} m × 2 pieces/m (500mm length)`,
      baseCount,
      extraCount,
      totalCount,
      cost: totalCount * product.price,
      productId: product.id,
    });
  }

  function toggleBtnPair(selector, activeVal, dataAttr) {
    document.querySelectorAll(selector).forEach((btn) => {
      const active = btn.dataset[dataAttr] === activeVal;
      const small = selector.includes("unit");
      btn.className = active
        ? `rounded-md border border-primary bg-primary px-3 ${small ? "py-1 text-xs" : "py-1.5 text-sm"} font-medium text-primary-foreground`
        : `rounded-md border border-border bg-background px-3 ${small ? "py-1 text-xs" : "py-1.5 text-sm"} font-medium hover:bg-secondary`;
    });
  }

  // Event listeners
  function bindEvents() {
    // Category filters
    document.getElementById("category-filters").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      applyCategoryFilter();
    });

    // Catalog card interactions (delegated)
    document.getElementById("catalog").addEventListener("click", (e) => {
      const stepBtn = e.target.closest("button[data-step]");
      if (stepBtn) {
        const id = stepBtn.dataset.id;
        const delta = parseInt(stepBtn.dataset.step, 10);
        state.cardQty[id] = Math.max(1, (state.cardQty[id] || 100) + delta);
        syncCardQtyUI(id);
        return;
      }
      const addBtn = e.target.closest("button[data-add-id]");
      if (addBtn) {
        const id = addBtn.dataset.addId;
        addToCart(id, state.cardQty[id] || 100);
      }
    });

    document.getElementById("catalog").addEventListener("input", (e) => {
      const inp = e.target.closest("input[data-qty-input]");
      if (!inp) return;
      const id = inp.dataset.qtyInput;
      const val = parseInt(inp.value, 10);
      if (!Number.isNaN(val) && val > 0) {
        state.cardQty[id] = val;
        const addBtnSpan = document.querySelector(`[data-add-id="${id}"] span`);
        if (addBtnSpan) addBtnSpan.textContent = `Add ${val.toLocaleString()} to order`;
      }
    });

    // Cart interactions
    document.getElementById("cart-container").addEventListener("click", (e) => {
      if (e.target.closest("#clear-cart-btn")) {
        state.cart = {};
        renderCart();
        showToast("Order cleared", "success");
        return;
      }
      const stepBtn = e.target.closest("button[data-cart-step]");
      if (stepBtn) {
        const id = stepBtn.dataset.cartId;
        const next = (state.cart[id] || 0) + parseInt(stepBtn.dataset.cartStep, 10);
        if (next <= 0) delete state.cart[id];
        else state.cart[id] = next;
        renderCart();
        return;
      }
      const remBtn = e.target.closest("button[data-cart-remove]");
      if (remBtn) {
        delete state.cart[remBtn.dataset.cartRemove];
        renderCart();
      }
    });

    document.getElementById("cart-container").addEventListener("change", (e) => {
      const inp = e.target.closest("input[data-cart-qty]");
      if (!inp) return;
      const id = inp.dataset.cartQty;
      const val = parseInt(inp.value, 10);
      if (Number.isNaN(val) || val <= 0) delete state.cart[id];
      else state.cart[id] = val;
      renderCart();
    });

    // Delivery / pickup toggle
    document.getElementById("btn-delivery").addEventListener("click", () => {
      state.fulfillment = "delivery";
      document.getElementById("btn-delivery").className =
        "flex-1 rounded-md border border-primary bg-primary px-3 py-2 text-sm font-medium text-primary-foreground";
      document.getElementById("btn-pickup").className =
        "flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-secondary";
      document.getElementById("delivery-address-wrap").hidden = false;
      document.getElementById("pickup-info-wrap").hidden = true;
      renderCart();
    });

    document.getElementById("btn-pickup").addEventListener("click", () => {
      state.fulfillment = "pickup";
      document.getElementById("btn-pickup").className =
        "flex-1 rounded-md border border-primary bg-primary px-3 py-2 text-sm font-medium text-primary-foreground";
      document.getElementById("btn-delivery").className =
        "flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-secondary";
      document.getElementById("delivery-address-wrap").hidden = true;
      document.getElementById("pickup-info-wrap").hidden = false;
      renderCart();
    });

    // Order form inputs
    ["order-name", "order-phone"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateSubmitButtonState);
    });

    // Submit order -> save to backend + confirmation modal
    document.getElementById("submit-order-btn").addEventListener("click", async () => {
      const { items, subtotal, qualifiesFreeDelivery } = getCartStats();
      const name = document.getElementById("order-name").value.trim();
      const phone = document.getElementById("order-phone").value.trim();
      const address = document.getElementById("order-address").value.trim();
      const notes = document.getElementById("order-notes").value.trim();
      if (items.length === 0 || !name || !phone) return;

      let ref = "ABT-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: name,
            phone,
            address,
            fulfillment: state.fulfillment,
            notes,
            totalAmount: subtotal,
            items: items.map(({ product, qty, lineTotal }) => ({
              id: product.id,
              name: product.name,
              qty,
              unitPrice: product.price,
              lineTotal,
            })),
          }),
        });
        const data = await res.json();
        if (data && data.order && data.order.id) ref = data.order.id;
      } catch (_) {}

      const lines = items.map(
        ({ product, qty, lineTotal }) => `• ${qty.toLocaleString()} × ${product.name} (${ghs(lineTotal)})`
      );
      const fulfillmentText =
        state.fulfillment === "pickup"
          ? `Pickup from ${SITE_CONFIG.address} (Free)`
          : `Delivery${address ? " to " + address : ""}${qualifiesFreeDelivery ? " (Qualifies for free delivery within 7 mi)" : " (Fee to be confirmed)"}`;

      const waMessage = [
        `Hi ${SITE_CONFIG.companyName}, I'd like to place order ${ref}:`,
        ...lines,
        `Estimated subtotal: ${ghs(subtotal)}`,
        `Fulfillment: ${fulfillmentText}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        notes ? `Notes: ${notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      document.getElementById("modal-body").innerHTML = `
        <div class="rounded-md bg-secondary p-3 text-xs">
          <div><strong>Reference:</strong> ${ref}</div>
          <div><strong>Customer:</strong> ${escapeHtml(name)} · ${escapeHtml(phone)}</div>
          <div><strong>Fulfillment:</strong> ${escapeHtml(fulfillmentText)}</div>
          ${notes ? `<div><strong>Notes:</strong> ${escapeHtml(notes)}</div>` : ""}
        </div>
        <div class="space-y-1 border-t pt-3">
          ${items
            .map(
              ({ product, qty, lineTotal }) =>
                `<div class="flex justify-between gap-2"><span>${qty.toLocaleString()} × ${escapeHtml(product.name)}</span><strong class="shrink-0">${ghs(lineTotal)}</strong></div>`
            )
            .join("")}
          <div class="mt-2 flex justify-between border-t pt-2 text-base font-bold text-primary">
            <span>Subtotal</span><span>${ghs(subtotal)}</span>
          </div>
        </div>
        <p class="text-xs text-muted-foreground">Order saved to ${escapeHtml(SITE_CONFIG.companyName)} dashboard. Click below to also send this summary on WhatsApp.</p>
      `;
      document.getElementById("modal-whatsapp-btn").href =
        `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=` + encodeURIComponent(waMessage);
      document.getElementById("confirm-modal").hidden = false;
    });

    const closeModal = () => {
      document.getElementById("confirm-modal").hidden = true;
    };
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
    document.getElementById("modal-done-btn").addEventListener("click", closeModal);
    document.getElementById("confirm-modal").addEventListener("click", (e) => {
      if (e.target.id === "confirm-modal") closeModal();
    });

    // Estimator tabs
    document.querySelectorAll(".est-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.tab;
        document.querySelectorAll(".est-tab").forEach((t) => {
          const active = t.dataset.tab === target;
          t.setAttribute("aria-selected", String(active));
          t.dataset.state = active ? "active" : "inactive";
        });
        ["paving", "building", "curbs"].forEach((name) => {
          document.getElementById(`est-panel-${name}`).hidden = name !== target;
        });
      });
    });

    // Paving controls
    document.querySelectorAll("[data-pave-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.paveMode = btn.dataset.paveMode;
        toggleBtnPair("[data-pave-mode]", state.paveMode, "paveMode");
        document.getElementById("pave-area-input").hidden = state.paveMode !== "area";
        document.getElementById("pave-dims-input").hidden = state.paveMode !== "dims";
        updatePavingEstimate();
      });
    });
    document.querySelectorAll("[data-pave-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.paveUnit = btn.dataset.paveUnit;
        toggleBtnPair("[data-pave-unit]", state.paveUnit, "paveUnit");
        document.getElementById("pave-area-unit-lbl").textContent = state.paveUnit === "m" ? "sq m" : "sq ft";
        document.querySelectorAll(".pave-len-unit-lbl").forEach((el) => (el.textContent = state.paveUnit));
        updatePavingEstimate();
      });
    });
    ["pave-area", "pave-len", "pave-wid", "pave-product", "pave-waste"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updatePavingEstimate);
      document.getElementById(id).addEventListener("change", updatePavingEstimate);
    });

    // Wall controls
    document.querySelectorAll("[data-wall-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.wallUnit = btn.dataset.wallUnit;
        toggleBtnPair("[data-wall-unit]", state.wallUnit, "wallUnit");
        document.querySelectorAll(".wall-unit-lbl").forEach((el) => (el.textContent = state.wallUnit));
        updateWallEstimate();
      });
    });
    ["wall-len", "wall-hei", "wall-product", "wall-waste"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateWallEstimate);
      document.getElementById(id).addEventListener("change", updateWallEstimate);
    });

    // Curb controls
    document.querySelectorAll("[data-curb-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.curbUnit = btn.dataset.curbUnit;
        toggleBtnPair("[data-curb-unit]", state.curbUnit, "curbUnit");
        document.getElementById("curb-unit-lbl").textContent = state.curbUnit;
        updateCurbEstimate();
      });
    });
    ["curb-len", "curb-waste"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateCurbEstimate);
      document.getElementById(id).addEventListener("change", updateCurbEstimate);
    });

    // Estimator "Add to order" button
    document.getElementById("estimator").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-est-add]");
      if (!btn) return;
      const qty = parseInt(btn.dataset.estQty, 10) || 1;
      addToCart(btn.dataset.estAdd, qty);
    });

    // Specs accordion
    document.getElementById("specs-toggle").addEventListener("click", () => {
      const content = document.getElementById("specs-content");
      const btn = document.getElementById("specs-toggle");
      const chev = document.getElementById("specs-chevron");
      const isHidden = content.hidden;
      content.hidden = !isHidden;
      btn.setAttribute("aria-expanded", String(isHidden));
      chev.classList.toggle("rotate-180", isHidden);
    });
  }

  async function syncWithBackend() {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "/order/", referrer: document.referrer }),
    }).catch(() => {});

    try {
      const res = await fetch("/api/config");
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) {
        SITE_CONFIG = Object.assign(SITE_CONFIG, data.settings);
        document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
          const textParam = a.href.includes("?text=") ? "?text=" + encodeURIComponent(`Hi ${SITE_CONFIG.companyName}, I'd like to order blocks.`) : "";
          a.href = `https://wa.me/${SITE_CONFIG.whatsappNumber}${textParam}`;
          if (a.textContent.trim().startsWith("+")) {
            a.textContent = SITE_CONFIG.callNumber;
          }
        });
        const heroAddr = document.getElementById("hero-address-text");
        if (heroAddr) heroAddr.textContent = `Made at our factory in ${SITE_CONFIG.address}.`;
        const pickupAddr = document.getElementById("pickup-address-text");
        if (pickupAddr) pickupAddr.textContent = SITE_CONFIG.address;
        const whyAddr = document.getElementById("why-address-text");
        if (whyAddr) whyAddr.textContent = SITE_CONFIG.address;
        const mapIframe = document.getElementById("order-map-iframe");
        if (mapIframe && (SITE_CONFIG.mapQuery || SITE_CONFIG.address)) {
          const q = SITE_CONFIG.mapQuery || SITE_CONFIG.address;
          const nextSrc = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=14&output=embed`;
          if (mapIframe.src !== nextSrc) mapIframe.src = nextSrc;
        }
        const mapLabel = document.getElementById("order-map-label");
        if (mapLabel) mapLabel.textContent = SITE_CONFIG.mapLabel || SITE_CONFIG.address;
        const mapLink = document.getElementById("order-map-link");
        if (mapLink) {
          mapLink.href = SITE_CONFIG.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE_CONFIG.mapQuery || SITE_CONFIG.address)}`;
        }
      }
      if (Array.isArray(data.products) && data.products.length) {
        const byId = new Map(data.products.map((p) => [p.id, p]));
        PRODUCTS = PRODUCTS.map((p) => {
          const remote = byId.get(p.id);
          if (!remote) return p;
          const inStock = Boolean(remote.inStock);
          const stockCount = Number(remote.stockCount || 0);
          return Object.assign({}, p, {
            price: Number(remote.price),
            inStock,
            stockCount,
            badgeText: inStock
              ? `In stock — about ${stockCount.toLocaleString()} available`
              : "Made to order · 3 days",
            badgeStyle: inStock ? "success" : "warning",
            cardBorder: inStock ? "border-success/40" : "border-border",
          });
        });
        renderCatalog();
        renderSpecsTable();
        renderCart();
      }
    } catch (_) {}
  }

  renderCatalog();
  renderSpecsTable();
  renderCart();
  setupHeroVideoFallback();
  bindEvents();
  syncWithBackend();
})();
