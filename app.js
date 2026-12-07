/* AI Sandbox POC - shared script
   Demo only: all data is fake and AI answers are pre-written samples.
   Data is kept in this browser (localStorage). */

/* ---------- Bank name and colour used across the demo ---------- */
const DEFAULT_BANK = { name: "UBI", full: "Union Bank of India", color: "#0b5aa8" };
const DEFAULT_AI = {
  models: { ib: "Claude Sonnet 4.6", fraud: "Claude Opus 4.7", coll: "Claude Sonnet 4.6", mb: "Claude Haiku 4.5", cbs: "Claude Opus 4.7" },
  dailyLimit: 50
};
const MFA_DEMO_CODE = "246810";
const ADMIN_DEMO_CODE = "135790";

/* ---------- Simple storage ---------- */
const Store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("sbx_" + key); return v ? (JSON.parse(v) ?? fallback) : fallback; }
    catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("sbx_" + key, JSON.stringify(value)); } catch (e) {}
  },
  remove(key) { try { localStorage.removeItem("sbx_" + key); } catch (e) {} }
};
function getBank() { return DEFAULT_BANK; }
function getAI() { return Store.get("ai", DEFAULT_AI); }

/* ---------- Banking areas ---------- */
const AREAS = [
  { id: "ib", ns: "ubi-digital", name: "Internet Banking", feature: "chat.html", featureName: "Customer chat assistant",
    desc: "Answers customer questions about their account, using fake customer data.", ready: true },
  { id: "fraud", ns: "ubi-risk", name: "Fraud / Risk", feature: "fraud.html", featureName: "Fraud scoring",
    desc: "Scores fake transactions and explains why a transaction looks risky.", ready: true },
  { id: "coll", ns: "ubi-collections", name: "Collections / RM", feature: "collections.html", featureName: "Collections message",
    desc: "Drafts polite payment reminders for fake customers who are behind on payments.", ready: true },
  { id: "mb", ns: "ubi-digital", name: "Mobile Banking", feature: "mobile.html", featureName: "Mobile AI assistant",
    desc: "Tests the AI assistant in the mobile app, including what happens when the AI is slow or the phone is offline.", ready: true },
  { id: "cbs", ns: "ubi-core", name: "Core Banking", feature: "cbs.html", featureName: "Unusual activity detection",
    desc: "Checks fake ledger entries, flags unusual activity and explains why.", ready: true }
];
function nsOf(a) { return getBank().name.toLowerCase().replace(/[^a-z0-9]+/g, "") + "-" + a.ns.split("-")[1]; }
function areaName(id) { const a = AREAS.find(x => x.id === id); return a ? a.name : id; }

/* ---------- Helpers ---------- */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function fmtDate(ts) { return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
function fmtTime(ts) { return new Date(ts).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
function randomToken() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let t = "";
  for (let i = 0; i < 10; i++) t += c[Math.floor(Math.random() * c.length)];
  return t;
}
/* A short fingerprint (hash) of a text. The audit log stores this instead of the question itself. */
function hashText(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ("00000000" + (h >>> 0).toString(16)).slice(-8);
}
function fakeIP(actor) { const h = parseInt(hashText(actor || "x").slice(0, 4), 16); return "10.20." + (h % 200) + "." + (h % 97 + 10); }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Site header and footer ---------- */
/* The user's own latest request, remembered in this browser after they send it */
function myRequest() {
  const id = Store.get("myrequest", null);
  return id ? getRequests().find(r => r.id === id) || null : null;
}
function peekRequest() {
  const t = new URLSearchParams(location.search).get("token") || Store.get("session", null);
  if (t) return getRequests().find(r => r.token === t) || null;
  return myRequest();
}

function renderHeader(active, mode) {
  const bank = getBank();
  document.title = document.title.replace("{bank}", bank.name);
  const signedIn = Store.get("admin", false);
  let links, status;

  if (mode === "admin") {
    const pending = getRequests().filter(r => r.status === "pending").length;
    const open = Store.get("alerts", []).filter(a => a.status === "Open").length;
    links = signedIn ? [["overview", "Overview"], ["requests", "Access requests", pending], ["alerts", "Alerts", open], ["audit", "Audit log"],
      ["ai", "AI settings"], ["security", "Security"], ["rights", "Customer data"], ["reports", "Reports"], ["settings", "Reset demo"]]
      .map(([k, l, n]) => `<a href="admin.html#${k}" class="${k === active ? "active" : ""}">${l}${n ? `<span class="badge">${n}</span>` : ""}</a>`).join("") : "";
    status = signedIn ? `<span class="chip-status"><span class="dot"></span>Sandbox admin</span><a href="#" class="head-link signout">Sign out</a>` : "";
  } else {
    const r = peekRequest();
    const live = r && r.status === "approved" && Date.now() < r.expires;
    const can = id => live && r.areas.includes(id);
    const items = [["index.html", "Overview", "home", true], ["request.html", "Request access", "request", true], ["workspace.html", "My workspace", "workspace", true],
      ["data.html", "Test data", "data", live], ["chat.html", "Chat assistant", "chat", can("ib")], ["mobile.html", "Mobile assistant", "mobile", can("mb")],
      ["cbs.html", "Unusual activity", "cbs", can("cbs")], ["fraud.html", "Fraud scoring", "fraud", can("fraud")], ["collections.html", "Collections", "coll", can("coll")]];
    links = items.map(([h, l, k, ok]) => `<a href="${h}" class="${k === active ? "active" : ""} ${ok ? "" : "locked"}" ${ok ? "" : 'title="Request access to unlock"'}>${l}</a>`).join("");
    const WORD = { pending: "waiting for approval", revoked: "access ended", expired: "access expired", suspended: "access suspended", rejected: "not approved", approved: "access expired" };
    status = r ? `<span class="chip-status"><span class="dot ${live ? "" : "grey"}"></span>${esc(r.id)} · ${live ? "access active" : esc(WORD[r.status] || r.status)}</span>`
      : `<span class="chip-status"><span class="dot grey"></span>No access yet</span>`;
  }

  const el = document.getElementById("header");
  if (el) {
    el.className = "site-head";
    el.innerHTML = `
      <div class="util"><div class="wrap util-in">
        <span class="util-note">Proof of concept based on the <b>UBI AI Sandbox Framework</b></span>
        <span class="tag sandbox">Sandbox: test environment</span><span class="tag"><span class="dot"></span>Fake data only</span>
        <span class="tag util-more">Data stays in India</span><span class="tag util-more">Every AI request is checked</span>
      </div></div>
      <div class="wrap head-row">
        <a class="brand" href="${mode === "admin" ? "admin.html" : "index.html"}">
          <span class="brand-mark">AI</span>
          <span class="brand-text"><b>${esc(bank.name)} AI Sandbox</b><small>${esc(bank.full)} · test environment</small></span>
        </a>
        ${mode === "admin" ? `<div class="seg-tabs"><a class="on" href="admin.html">Admin portal</a></div>` : ""}
        <div class="head-right">${status}</div>
        ${links ? `<button type="button" class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="mainnav"><span class="burger" aria-hidden="true"></span>Menu</button>` : ""}
      </div>
      <div class="wrap status-line">${status}</div>
      ${links ? `<div class="wrap"><nav class="pillnav" id="mainnav">${links}</nav></div>` : ""}`;
    const mb = document.getElementById("menu-btn");
    if (mb) mb.onclick = () => {
      const open = el.classList.toggle("nav-open");
      mb.setAttribute("aria-expanded", open ? "true" : "false");
    };
  }
  document.querySelectorAll(".signout").forEach(so => so.onclick = ev => { ev.preventDefault(); Store.set("admin", false); location.href = "admin-login.html"; });

  const foot = document.getElementById("footer");
  if (foot) foot.innerHTML = `
    <div class="wrap foot-in">
      <div><b>${esc(bank.name)} AI Sandbox</b>
        <p>All customers and data are fake. AI answers are sample responses.</p></div>
      <nav class="foot-links">${mode === "admin"
        ? `<a href="admin.html#overview">Overview</a><a href="admin.html#requests">Access requests</a><a href="admin.html#audit">Audit log</a><a href="index.html">Sandbox user site</a>`
        : `<a href="index.html">Overview</a><a href="request.html">Request access</a><a href="workspace.html">My workspace</a><a href="${signedIn ? "admin.html" : "admin-login.html"}">Admin portal (for this demo only)</a>`}</nav>
    </div>`;
  document.querySelectorAll("[data-bank]").forEach(x => x.textContent = bank.name);

  let envTag = document.getElementById("env-floating-tag");
  if (!envTag) {
    envTag = document.createElement("div");
    envTag.id = "env-floating-tag";
    document.body.appendChild(envTag);
  }
  const envLabel = mode === "admin" ? "Admin Portal" : "User Site";
  envTag.className = `env-floating-tag ${mode === "admin" ? "admin" : "user"}`;
  envTag.innerHTML = `<span class="dot"></span><span class="env-tag-text"><span class="env-tag-who">You're viewing</span><span class="env-tag-mode">${envLabel}</span></span>`;
  envTag.style.animation = "none";
  void envTag.offsetWidth;
  envTag.style.animation = "";
}

/* ---------- Data ---------- */
function seedData() {
  if (Store.get("seeded", false)) return;
  const now = Date.now(), day = 86400000;
  Store.set("requests", [
    { id: "REQ-1001", name: "Digital Banking Team", team: "UBI Digital Banking", email: "digital.team@example.com", type: "Internal team",
      areas: ["ib"], purpose: "Test the customer chat assistant on common account questions.", ownIP: "", days: 30,
      status: "approved", token: "DIGI7K2M4Q", created: now - 25 * day, expires: now + 5 * day },
    { id: "REQ-1002", name: "Risk Analytics Team", team: "UBI Fraud & Risk", email: "risk.team@example.com", type: "Internal team",
      areas: ["fraud"], purpose: "Check how often the AI wrongly flags normal transactions.", ownIP: "", days: 30,
      status: "approved", token: "RISK8P3X5N", created: now - 3 * day, expires: now + 27 * day },
    { id: "REQ-1000", name: "PayNova Fintech", team: "PayNova (fintech partner)", email: "lab@paynova.example.com", type: "Fintech partner",
      areas: ["fraud"], purpose: "Test a fraud alert integration.", ownIP: "Own prompt library for fraud alerts", days: 7,
      status: "expired", token: "PNOV4T7W2K", created: now - 12 * day, expires: now - 5 * day,
      confirmation: { ts: now - 4 * day, by: "A. Sharma, PayNova" } }
  ]);
  const a = (ts, actor, action, area, outcome, extra) => Object.assign({ ts, actor, action, area, outcome, ip: fakeIP(actor) }, extra || {});
  Store.set("audit", [
    a(now - 12 * day, "PayNova Fintech", "Requested access (REQ-1000)", "Fraud / Risk", "Pending"),
    a(now - 12 * day + 3600e3, "Sandbox Admin", "Approved access request REQ-1000", "Fraud / Risk", "Success"),
    a(now - 10 * day, "PayNova Fintech", "AI request: fraud scoring (8 transactions)", "Fraud / Risk", "Allowed",
      { model: "Claude Opus 4.7", tokens: 2400, latency: 1840, hash: "9f2c41ab", reqId: "AI-7001" }),
    a(now - 5 * day, "System", "Access expired: credentials revoked, area wiped, records archived (REQ-1000)", "Fraud / Risk", "Success"),
    a(now - 4 * day, "PayNova Fintech", "Written offboarding confirmation received (REQ-1000)", "Fraud / Risk", "Success"),
    a(now - 25 * day, "Sandbox Admin", "Approved access request REQ-1001", "Internet Banking", "Success"),
    a(now - 6 * day, "Digital Banking Team", "AI request: customer chat", "Internet Banking", "Allowed",
      { model: "Claude Sonnet 4.6", tokens: 820, latency: 1210, hash: "3b7e0d92", reqId: "AI-7002" }),
    a(now - 6 * day + 3600e3, "Digital Banking Team", "AI request blocked: personal data found (Aadhaar number)", "Internet Banking", "Blocked"),
    a(now - 3 * day, "Sandbox Admin", "Approved access request REQ-1002", "Fraud / Risk", "Success"),
    a(now - 2 * day, "Risk Analytics Team", "AI request: fraud scoring (8 transactions)", "Fraud / Risk", "Allowed",
      { model: "Claude Opus 4.7", tokens: 2400, latency: 1795, hash: "9f2c41ab", reqId: "AI-7003" })
  ].sort((x, y) => x.ts - y.ts));
  Store.set("alerts", [
    { ts: now - 6 * day + 3600e3, type: "Personal data in an AI request", who: "Digital Banking Team", area: "Internet Banking",
      action: "Request blocked before leaving the sandbox", notified: "App team lead (within 1 hour), data steward (within 2 hours)", status: "Closed: test data, not real" }
  ]);
  Store.set("consent", [
    { ts: now - 20 * day, customer: "Priya Nair", useCase: "Customer chat assistant", choice: "Agreed" }
  ]);
  Store.set("ailogs", [
    { ts: now - 6 * day, customer: "Priya Nair", area: "Internet Banking", text: "What is my account balance?" },
    { ts: now - 6 * day + 600e3, customer: "Priya Nair", area: "Internet Banking", text: "Show my recent transactions" }
  ]);
  Store.set("datasets", []);
  Store.set("seeded", true);
}
function getRequests() { seedData(); return Store.get("requests", []); }
function saveRequests(list) { Store.set("requests", list); }
function getAudit() { seedData(); return Store.get("audit", []); }

function addAudit(actor, action, area, outcome, extra) {
  const log = getAudit();
  log.push(Object.assign({ ts: Date.now(), actor, action, area, outcome, ip: fakeIP(actor) }, extra || {}));
  Store.set("audit", log);
}
function addAlert(type, who, area, action, notified) {
  const list = Store.get("alerts", []);
  list.push({ ts: Date.now(), type, who, area, action, notified, status: "Open" });
  Store.set("alerts", list);
}

/* ---------- The current user's access ---------- */
function getSession(opts) {
  seedData();
  const params = new URLSearchParams(location.search);
  const mine = myRequest();
  const token = params.get("token") || Store.get("session", null) || (mine && mine.token);
  if (!token) return mine && (mine.status === "pending" || mine.status === "rejected") ? { state: mine.status, req: mine } : { state: "none" };
  const list = getRequests();
  const req = list.find(r => r.token === token);
  if (!req) return { state: "invalid" };
  Store.set("session", token);
  if (req.status === "approved" && Date.now() > req.expires) {
    req.status = "expired";
    saveRequests(list);
    addAudit("System", "Access expired: credentials revoked, area wiped, records archived (" + req.id + ")", req.areas.map(areaName).join(", "), "Success");
  }
  if (req.status === "revoked" || req.status === "expired") return { state: "ended", req };
  if (req.status === "suspended") return { state: "suspended", req };
  if (req.status !== "approved") return { state: "pending", req };
  if (!(opts && opts.skipMfa) && !Store.get("mfa_" + token, false)) return { state: "mfa", req };
  return { state: "ok", req };
}

function noAccessHTML(s) {
  if (s.state === "mfa") return `<div class="card stack" style="max-width:480px;margin:2rem auto">
    <h2>Verify it's you</h2>
    <p class="muted">Sign-in uses ${esc(getBank().name)}'s login system with two-step verification. Enter the 6-digit code sent to your phone.</p>
    <div class="field"><label for="mfa">Verification code</label><input type="text" id="mfa" inputmode="numeric" maxlength="6" placeholder="6-digit code"></div>
    <div class="hint">Demo code: ${MFA_DEMO_CODE}</div>
    <div id="mfa-err" class="notice notice-bad" hidden>That code is not correct.</div>
    <div><button class="btn btn-primary" id="mfa-go">Verify and continue</button></div></div>`;
  if (s.state === "ended") return `<div class="card stack" style="max-width:600px;margin:2rem auto">
    <h2>Your access has ended</h2>
    <p class="muted">Your access ${s.req.status === "expired" ? "expired on " + fmtDate(s.req.expires) : "was ended"}. Your link no longer works and your area has been wiped.</p>
    ${confirmationHTML(s.req)}
    <div><a class="btn btn-outline" href="request.html">Request access again</a></div></div>`;
  const msg = {
    none: "You don't have access yet. Request access to get your personal link.",
    invalid: "This access link is not valid.",
    pending: "Your request is still waiting for the admin's approval.",
    rejected: "Your request was not approved. You can send a new one with more detail.",
    suspended: "Your access has been suspended by the sandbox admin after a security alert. Please contact the sandbox team."
  }[s.state];
  const btn = s.state === "pending" ? `<a class="btn btn-primary" href="access.html?id=${s.req.id}">View request ${s.req.id}</a>`
    : `<a class="btn btn-primary" href="request.html">Request access</a>`;
  return `<div class="card stack" style="max-width:560px;margin:2rem auto;text-align:center">
    <h2>${s.state === "pending" ? "Waiting for approval" : "No access"}</h2><p class="muted">${msg}</p>
    <div>${btn}</div></div>`;
}
/* Wires up the verification form (call after noAccessHTML for state "mfa") */
function bindMfa(token) {
  const go = document.getElementById("mfa-go");
  if (!go) return;
  go.onclick = () => {
    if (document.getElementById("mfa").value.trim() === MFA_DEMO_CODE) {
      Store.set("mfa_" + token, true);
      addAudit(getRequests().find(r => r.token === token).name, "Signed in with two-step verification", "Sandbox", "Success");
      location.reload();
    } else document.getElementById("mfa-err").hidden = false;
  };
}

/* Written confirmation that the participant kept no data (Section 4, offboarding) */
function confirmationHTML(req) {
  if (req.confirmation) return `<div class="notice notice-ok">Written confirmation received on ${fmtDate(req.confirmation.ts)} from ${esc(req.confirmation.by)}. Offboarding is complete.</div>`;
  return `<div class="card stack" id="confirm-box" style="background:var(--soft)">
    <h3>Written confirmation</h3>
    <p class="muted small" style="margin:0">To complete offboarding, please confirm the following.</p>
    <label class="check"><input type="checkbox" id="c1"><span>I have not kept any data, outputs or copies from the sandbox.</span></label>
    <label class="check"><input type="checkbox" id="c2"><span>I did not bring any real customer data into the sandbox.</span></label>
    <div class="field" style="margin:0"><label for="c-name">Your full name</label><input type="text" id="c-name"></div>
    <div id="c-err" class="notice notice-bad" hidden>Please tick both boxes and enter your name.</div>
    <div><button class="btn btn-primary" id="c-send" data-req="${req.id}">Submit confirmation</button></div></div>`;
}
function bindConfirmation() {
  const b = document.getElementById("c-send");
  if (!b) return;
  b.onclick = () => {
    const name = document.getElementById("c-name").value.trim();
    if (!document.getElementById("c1").checked || !document.getElementById("c2").checked || !name) {
      document.getElementById("c-err").hidden = false; return;
    }
    const list = getRequests();
    const r = list.find(x => x.id === b.dataset.req);
    r.confirmation = { ts: Date.now(), by: name };
    saveRequests(list);
    addAudit(r.name, "Written offboarding confirmation received (" + r.id + ")", r.areas.map(areaName).join(", "), "Success");
    document.getElementById("confirm-box").outerHTML =
      `<div class="notice notice-ok">Thank you. Your written confirmation has been recorded and offboarding is complete.</div>`;
  };
}

/* Opening an area that is not in your access counts as a cross-area attempt (Table 4) */
function notInScopeHTML(s, area) {
  const list = getRequests();
  const r = list.find(x => x.id === s.req.id);
  r.status = "suspended";
  saveRequests(list);
  addAudit(r.name, "Tried to open an area not in their access (" + area + ")", area, "Blocked");
  addAudit("System", "Access key changed after security incident (" + r.id + ")", area, "Success");
  addAlert("Attempt to enter another area", r.name, area, "Access suspended automatically", "Sandbox committee (within 1 hour)");
  setTimeout(() => renderHeader(""), 0);
  return `<div class="card stack" style="max-width:600px;margin:2rem auto;text-align:center">
    <h2>Access suspended</h2>
    <p class="muted">Your access does not include ${area}. Trying to open another area is a security event, so your access has been suspended automatically and the sandbox committee has been alerted.</p>
    <p class="muted small">The sandbox admin can review this and reinstate your access.</p></div>`;
}

/* ---------- AI gateway check ---------- */
/* Finds personal data. In the real sandbox this is done by Microsoft Presidio. */
function findPersonalData(text) {
  const t = text.replace(/SYN-[A-Z0-9-]+/gi, ""); // test-marked fake IDs are ignored
  const found = [];
  if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(t)) found.push("Aadhaar number");
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/i.test(t)) found.push("PAN");
  if (/\b[A-Z]{4}0[A-Z0-9]{6}\b/i.test(t)) found.push("IFSC code");
  if (/(\+91[\s-]?)?\b[6-9]\d{9}\b/.test(t)) found.push("mobile number");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) found.push("email address");
  return found;
}

const GATEWAY_STEPS = [
  ["login", "Login and access checked"],
  ["limit", "Usage limit checked"],
  ["pii", "Personal data check"],
  ["send", "Sent to Claude"],
  ["answer", "Answer checked for personal data"],
  ["log", "Recorded in audit log (stored in India)"]
];
function gatewayPanelHTML() {
  return `<div class="gw" id="gw"><h4>AI gateway check</h4>
    <ol>${GATEWAY_STEPS.map(([k, t]) => `<li data-s="${k}">${t}</li>`).join("")}</ol>
    <div class="note muted" id="gw-note">Every AI request passes through these checks before and after it reaches the AI.</div></div>`;
}
function aiRequestsToday(area) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return getAudit().filter(l => l.area === area && l.ts >= start.getTime() && l.action.startsWith("AI request:")).length;
}

/* Animates the gateway steps. Returns { blocked, found, model } */
async function runGateway(text, areaId, actor, label, tokens) {
  const area = areaName(areaId);
  const ai = getAI();
  const model = ai.models[areaId] || "Claude Sonnet 4.6";
  const note = document.getElementById("gw-note");
  document.querySelectorAll("#gw li").forEach(li => {
    li.className = "";
    li.textContent = GATEWAY_STEPS.find(s => s[0] === li.dataset.s)[1];
  });
  const found = findPersonalData(text);
  const used = aiRequestsToday(area);
  const started = performance.now();
  const stop = (key, msg, noteText, audit) => {
    const li = document.querySelector(`#gw li[data-s="${key}"]`);
    li.className = "fail"; li.textContent = msg;
    let after = false;
    GATEWAY_STEPS.forEach(([k]) => {
      if (k === key) { after = true; return; }
      if (after && k !== "log") document.querySelector(`#gw li[data-s="${k}"]`).className = "skip";
    });
    document.querySelector('#gw li[data-s="log"]').className = "ok";
    note.innerHTML = noteText;
    addAudit(actor, audit, area, "Blocked");
  };
  for (const [key] of GATEWAY_STEPS) {
    const li = document.querySelector(`#gw li[data-s="${key}"]`);
    li.className = "run";
    if (key === "send") li.textContent = "Sent to Claude (" + model + ")";
    await wait(key === "send" ? 700 : 350);
    if (key === "limit" && used >= ai.dailyLimit) {
      stop("limit", "Daily limit of " + ai.dailyLimit + " AI requests for this area reached. Request blocked",
        "Usage limits keep costs under control. The admin can change the limit.", "AI request blocked: daily usage limit reached");
      return { blocked: true, found: [], reason: "limit", model };
    }
    if (key === "pii" && found.length) {
      stop("pii", "Personal data found: " + found.join(", ") + ". Request blocked",
        "The request never left the sandbox. The app team has been alerted.",
        "AI request blocked: personal data found (" + found.join(", ") + ")");
      addAlert("Personal data in an AI request", actor, area, "Request blocked before leaving the sandbox",
        "App team lead (within 1 hour), data steward (within 2 hours)");
      return { blocked: true, found, reason: "pii", model };
    }
    li.className = "ok";
  }
  const latency = 800 + Math.floor(Math.random() * 900); // sample response time for the demo
  const reqId = "AI-" + (7000 + getAudit().length);
  const gate = "GP-" + hashText(text + Date.now()).slice(0, 6).toUpperCase();
  note.innerHTML = `No personal data found. Gate pass <strong>${gate}</strong> issued and the request was answered by ${model}.`;
  addAudit(actor, "AI request: " + label, area, "Allowed",
    { model, tokens: tokens || 600, latency, hash: hashText(text), reqId, gate });
  return { blocked: false, found, model, reqId };
}

/* ---------- Phone view: tables turn into stacked cards ----------
   Each cell gets its column name, so on a narrow screen every row reads as a small card. */
function labelTables(root) {
  (root || document).querySelectorAll("table").forEach(t => {
    const heads = [...t.querySelectorAll("thead th")].map(th => th.textContent.trim());
    if (!heads.length) return;
    t.classList.add("stack-table");
    t.querySelectorAll("tbody tr").forEach(tr => {
      [...tr.children].forEach((td, i) => {
        const h = heads[i] || "";
        if (td.dataset.label !== h) td.dataset.label = h;
        td.classList.toggle("no-label", !h);
      });
    });
  });
}
document.addEventListener("DOMContentLoaded", () => {
  labelTables();
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; labelTables(); });
  }).observe(document.body, { childList: true, subtree: true });
});
