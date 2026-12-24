(function () {
  "use strict";

  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "/", referrer: document.referrer }),
  }).catch(() => {});

  let liveConfig = null;
  let scheduled = false;

  // Intercept React's window.open() calls so WhatsApp & mailto buttons always use live admin settings
  const origOpen = window.open.bind(window);
  window.open = function (url, target, features) {
    if (typeof url === "string" && liveConfig) {
      if (url.includes("wa.me/") && liveConfig.whatsappNumber) {
        url = url.replace(/https?:\/\/wa\.me\/\d+/i, `https://wa.me/${liveConfig.whatsappNumber}`);
      }
      if (url.startsWith("mailto:") && liveConfig.email) {
        url = url.replace(/^mailto:[^?]+/i, `mailto:${liveConfig.email}`);
      }
    }
    return origOpen(url, target, features);
  };

  function applyConfigToDOM() {
    scheduled = false;
    if (!liveConfig || !document.body) return;
    const { companyName, whatsappNumber, callNumber, email, address } = liveConfig;

    if (companyName && document.title.includes("AB-TANGA BLOCK FACTORY")) {
      const nextTitle = document.title.replace(/AB-TANGA BLOCK FACTORY/g, companyName);
      if (document.title !== nextTitle) document.title = nextTitle;
    }

    document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
      const targetHref = `mailto:${email}`;
      if (a.getAttribute("href") !== targetHref) a.setAttribute("href", targetHref);
      if (a.textContent.includes("@") && a.textContent !== email) a.textContent = email;
    });

    document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      const targetHref = `tel:${callNumber.replace(/\s+/g, "")}`;
      if (a.getAttribute("href") !== targetHref) a.setAttribute("href", targetHref);
      if ((a.textContent.includes("+233") || a.textContent.includes("059")) && a.textContent !== callNumber) {
        a.textContent = callNumber;
      }
    });

    document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
      try {
        const u = new URL(a.href);
        const targetHref = `https://wa.me/${whatsappNumber}${u.search}`;
        if (a.href !== targetHref) a.href = targetHref;
      } catch (_) {}
    });

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      let val = node.nodeValue;
      if (!val) continue;
      if (companyName && val.includes("AB-TANGA BLOCK FACTORY") && companyName !== "AB-TANGA BLOCK FACTORY") {
        val = val.replace(/AB-TANGA BLOCK FACTORY/g, companyName);
      }
      if (val.includes("info@abtanga-blocks.com") || val.includes("info@amjblockfactory.com")) {
        val = val.replace(/info@(?:abtanga-blocks|amjblockfactory)\.com/g, email);
      }
      if (val.includes("+233 59 895 5126")) {
        val = val.replace(/\+233 59 895 5126/g, callNumber);
      }
      if (address && (val.includes("Tarkwa, Western Region, Ghana") || val.includes("1 Factory Road, Katapor, near Pokuase, Greater Accra, Ghana"))) {
        val = val
          .replace("1 Factory Road, Katapor, near Pokuase, Greater Accra, Ghana", address)
          .replace("Tarkwa, Western Region, Ghana", address);
      }
      if (val !== node.nodeValue) {
        node.nodeValue = val;
      }
    }
  }

  function hookContactForm() {
    const contactSection = document.getElementById("contact");
    if (!contactSection) return;
    const form = contactSection.querySelector("form");
    if (!form || form.dataset.abtangaHooked) return;
    form.dataset.abtangaHooked = "1";

    form.addEventListener("submit", async () => {
      const inputs = form.querySelectorAll("input, textarea");
      const values = {};
      inputs.forEach((el) => {
        const key = (el.name || el.id || el.placeholder || el.type || "").toLowerCase();
        if (key.includes("email") || el.type === "email") values.email = el.value;
        else if (key.includes("phone") || el.type === "tel") values.phone = el.value;
        else if (key.includes("company")) values.company = el.value;
        else if (el.tagName === "TEXTAREA" || key.includes("message") || key.includes("project")) values.message = el.value;
        else if (!values.name) values.name = el.value;
      });
      try {
        await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
      } catch (_) {}
    });
  }

  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      applyConfigToDOM();
      hookContactForm();
    });
  }

  fetch("/api/config")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.settings) {
        liveConfig = data.settings;
        scheduleUpdate();
      }
    })
    .catch(() => {});

  const observer = new MutationObserver(scheduleUpdate);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
