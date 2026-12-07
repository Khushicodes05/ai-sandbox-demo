/* Access-code gate for this static demo. No backend: only a SHA-256 hash
   of the correct code is stored here, never the code itself. See README.md
   for how to change it. */
(function () {
  "use strict";

  var STORAGE_KEY = "ahy_gate";
  var CODE_HASH = "85a34e786ead48c3a9b17cc75bca958c6e5c14760293187eb9967363d1d3dadc";

  function isUnlocked() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "unlocked";
    } catch (e) {
      return false;
    }
  }

  function setUnlocked() {
    try {
      localStorage.setItem(STORAGE_KEY, "unlocked");
    } catch (e) {
      /* ignore (e.g. private browsing blocks storage) */
    }
  }

  function bufferToHex(buffer) {
    var bytes = new Uint8Array(buffer);
    var hex = "";
    for (var i = 0; i < bytes.length; i++) {
      hex += ("0" + bytes[i].toString(16)).slice(-2);
    }
    return hex;
  }

  function sha256Hex(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(bufferToHex);
  }

  /* Hide the page immediately so nothing flashes before the gate renders. */
  var hideStyle = document.createElement("style");
  hideStyle.id = "ahy-gate-hide";
  hideStyle.textContent = "body{visibility:hidden !important}";
  document.head.appendChild(hideStyle);

  function reveal() {
    var overlay = document.getElementById("ahy-gate-overlay");
    if (overlay) overlay.parentNode.removeChild(overlay);
    var gateStyle = document.getElementById("ahy-gate-style");
    if (gateStyle) gateStyle.parentNode.removeChild(gateStyle);
    var hide = document.getElementById("ahy-gate-hide");
    if (hide) hide.parentNode.removeChild(hide);
  }

  function buildOverlay() {
    var style = document.createElement("style");
    style.id = "ahy-gate-style";
    style.textContent =
      "#ahy-gate-overlay{position:fixed;inset:0;z-index:2147483647;" +
      "background:#eaf2fb;display:flex;align-items:center;justify-content:center;" +
      "padding:1.25rem;box-sizing:border-box;" +
      'font-family:"IBM Plex Sans",Arial,sans-serif;visibility:visible}' +
      "#ahy-gate-card{background:#fff;border-radius:14px;" +
      "box-shadow:0 12px 32px rgba(15,40,70,.18);padding:2rem 1.75rem;" +
      "max-width:380px;width:100%;text-align:center;box-sizing:border-box}" +
      "#ahy-gate-card h1{margin:0 0 .5rem;font-size:1.3rem;color:#0b3e73}" +
      "#ahy-gate-card p{margin:0 0 1.25rem;font-size:.92rem;color:#43566b;line-height:1.4}" +
      "#ahy-gate-input{width:100%;box-sizing:border-box;padding:.65rem .8rem;" +
      "font-size:1rem;border:1px solid #c7d6e6;border-radius:8px;margin-bottom:.85rem}" +
      "#ahy-gate-input:focus{outline:2px solid #0b5aa8;border-color:#0b5aa8}" +
      "#ahy-gate-btn{width:100%;padding:.7rem .8rem;font-size:1rem;font-weight:600;" +
      "color:#fff;background:#c21f1f;border:none;border-radius:8px;cursor:pointer}" +
      "#ahy-gate-btn:hover{background:#a51818}" +
      "#ahy-gate-error{color:#b3170f;font-size:.85rem;margin-top:.75rem;min-height:1.1em}" +
      "#ahy-gate-foot{margin-top:1.5rem;font-size:.75rem;color:#8294a8}" +
      "@media (max-width:420px){#ahy-gate-card{padding:1.5rem 1.25rem}}";
    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = "ahy-gate-overlay";
    overlay.innerHTML =
      '<div id="ahy-gate-card">' +
      "<h1>UBI AI Sandbox</h1>" +
      "<p>Enter the access code you were given to open this demo.</p>" +
      '<input id="ahy-gate-input" type="password" autocomplete="off" ' +
      'autocapitalize="off" spellcheck="false" placeholder="Access code">' +
      '<button id="ahy-gate-btn" type="button">Open demo</button>' +
      '<div id="ahy-gate-error" role="alert"></div>' +
      '<div id="ahy-gate-foot">Proof of concept by AHY Consulting</div>' +
      "</div>";
    document.body.appendChild(overlay);

    var input = overlay.querySelector("#ahy-gate-input");
    var btn = overlay.querySelector("#ahy-gate-btn");
    var errorEl = overlay.querySelector("#ahy-gate-error");

    function submit() {
      var value = input.value || "";
      if (!value) return;
      sha256Hex(value).then(function (hex) {
        if (hex === CODE_HASH) {
          setUnlocked();
          reveal();
        } else {
          errorEl.textContent =
            "That code is not correct. Please check the code you were given.";
          input.value = "";
          input.focus();
        }
      });
    }

    btn.addEventListener("click", submit);
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        submit();
      }
    });

    setTimeout(function () {
      input.focus();
    }, 0);
  }

  function init() {
    if (isUnlocked()) {
      reveal();
    } else {
      buildOverlay();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
