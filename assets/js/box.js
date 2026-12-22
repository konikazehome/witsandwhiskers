(function () {
  "use strict";

  var pieces = Array.prototype.slice.call(document.querySelectorAll("[data-piece]"));
  var trayButtons = Array.prototype.slice.call(document.querySelectorAll(".box-tray [data-piece-target]"));
  var allPieceTriggers = Array.prototype.slice.call(document.querySelectorAll("[data-piece-target]"));
  var lensButtons = Array.prototype.slice.call(document.querySelectorAll("[data-lens-btn]"));
  var currentLens = "none";
  var teamLens = null; // "dog" or "cat" when opened from the Play hub team picker
  var teamBadge = document.querySelector("[data-team-badge]");

  function teamFromUrl() {
    var q = new URLSearchParams(location.search);
    var t = (q.get("team") || q.get("lens") || "").toLowerCase();
    if (t === "dog" || t === "red") return "dog";
    if (t === "cat" || t === "blue" || t === "cyan") return "cat";
    return null;
  }

  function renderTeamBadge() {
    if (!teamBadge) return;
    if (!teamLens) { teamBadge.hidden = true; return; }
    teamBadge.hidden = false;
    teamBadge.setAttribute("data-team", teamLens);
    var name = teamLens === "dog" ? "Team Dog · Red Lens" : "Team Cat · Cyan Lens";
    var sees = teamLens === "dog"
      ? "cyan ink: scents, tracks, and Mr. Guinness's veranda rule"
      : "red ink: moonlight, lights, and shapes";
    var status = currentLens === teamLens
      ? "Your lens preview is active. Tap the glasses icon on any card to toggle that card independently."
      : (currentLens === "none"
        ? "Naked Eye is active (camouflage hides both ink layers). Tap any card's glasses icon or the preview bar to decode."
        : "You are previewing the other team's lens. Switch back to " + name + " when done.");
    teamBadge.innerHTML = "<strong>Viewing as " + name + "</strong><span>You read the " + sees + ". " + status + "</span>";
    document.body.setAttribute("data-team", teamLens);
  }

  function effectiveLensForPiece(piece) {
    var override = piece.getAttribute("data-card-lens");
    if (override === "none" || override === "dog" || override === "cat") return override;
    return currentLens;
  }

  function syncPieceLensUI(piece) {
    var eff = effectiveLensForPiece(piece);
    piece.classList.toggle("card-lens-none", eff === "none");
    piece.classList.toggle("card-lens-dog", eff === "dog");
    piece.classList.toggle("card-lens-cat", eff === "cat");

    piece.querySelectorAll(".layer-dog").forEach(function (el) {
      el.setAttribute("aria-hidden", eff === "cat" ? "true" : "false");
    });
    piece.querySelectorAll(".layer-cat").forEach(function (el) {
      el.setAttribute("aria-hidden", eff === "dog" ? "true" : "false");
    });

    var toggle = piece.querySelector("[data-card-lens-toggle]");
    if (toggle) {
      var active = eff !== "none";
      toggle.setAttribute("aria-pressed", active ? "true" : "false");
      toggle.setAttribute("data-active-lens", eff);
      var labelSpan = toggle.querySelector("[data-card-lens-label]");
      if (labelSpan) {
        labelSpan.textContent = eff === "dog" ? "Red Lens" : eff === "cat" ? "Cyan Lens" : "Glasses Off";
      }
      var title = eff === "dog"
        ? "Red Lens active on this card — tap to switch"
        : eff === "cat"
          ? "Cyan Lens active on this card — tap to turn off"
          : "Tap to put decoder glasses on this card";
      toggle.setAttribute("title", title);
      toggle.setAttribute("aria-label", title);
    }
  }

  function syncAllPieces() {
    pieces.forEach(syncPieceLensUI);
  }

  function setLens(mode) {
    if (mode !== "dog" && mode !== "cat") mode = "none";
    currentLens = mode;
    document.body.setAttribute("data-lens", mode);
    document.body.classList.toggle("lens-none", mode === "none");
    document.body.classList.toggle("lens-dog", mode === "dog");
    document.body.classList.toggle("lens-cat", mode === "cat");

    // Clear per-card overrides when user picks a global preview bar mode so the bar responds predictably
    pieces.forEach(function (piece) {
      piece.removeAttribute("data-card-lens");
    });

    lensButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-lens-btn") === mode;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    var theme = document.querySelector('meta[name="theme-color"]');
    if (theme) {
      theme.setAttribute("content", mode === "cat" ? "#07161a" : mode === "dog" ? "#1a0d0c" : "#0b221e");
    }

    try { sessionStorage.setItem("ww-box-lens", mode); } catch (err) {}
    syncAllPieces();
    renderTeamBadge();
  }

  function toggleCardLens(piece) {
    var x = window.scrollX;
    var y = window.scrollY;
    var eff = effectiveLensForPiece(piece);
    var next;
    if (teamLens) {
      // In a team-specific view, toggle cleanly between this team's lens and Naked Eye on this card
      next = eff === teamLens ? "none" : teamLens;
    } else {
      // In shared preview mode, cycle Naked Eye -> Red Lens (Dog) -> Cyan Lens (Cat) -> Naked Eye
      next = eff === "none" ? "dog" : eff === "dog" ? "cat" : "none";
    }
    piece.setAttribute("data-card-lens", next);
    syncPieceLensUI(piece);
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  }

  function showPiece(id) {
    if (!document.querySelector('[data-piece="' + id + '"]')) id = "briefing";
    pieces.forEach(function (piece) {
      piece.hidden = piece.getAttribute("data-piece") !== id;
    });
    trayButtons.forEach(function (button) {
      button.setAttribute("aria-current", button.getAttribute("data-piece-target") === id ? "true" : "false");
    });
    // D6 fix: preserve the user's chosen lens state when switching cards (never snap back to teamLens)
    syncAllPieces();
    try { sessionStorage.setItem("ww-box-piece", id); } catch (err) {}
  }

  function setFlipped(piece, flipped) {
    piece.classList.toggle("is-flipped", flipped);
    var button = piece.querySelector("[data-flip]");
    if (button) {
      button.setAttribute("aria-pressed", flipped ? "true" : "false");
      button.textContent = flipped ? "Flip to front" : "Flip to back";
    }
    var front = piece.querySelector(".flip-front");
    var back = piece.querySelector(".flip-back");
    if (front) front.setAttribute("aria-hidden", flipped ? "true" : "false");
    if (back) back.setAttribute("aria-hidden", flipped ? "false" : "true");
  }

  function flipWithoutScroll(piece) {
    var x = window.scrollX;
    var y = window.scrollY;
    setFlipped(piece, !piece.classList.contains("is-flipped"));
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  }

  allPieceTriggers.forEach(function (button) {
    button.addEventListener("click", function () {
      showPiece(button.getAttribute("data-piece-target"));
    });
  });

  lensButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setLens(button.getAttribute("data-lens-btn"));
    });
  });

  pieces.forEach(function (piece) {
    var cardToggle = piece.querySelector("[data-card-lens-toggle]");
    if (cardToggle) {
      cardToggle.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleCardLens(piece);
      });
    }
    var flip = piece.querySelector("[data-flip]");
    if (flip) {
      flip.addEventListener("click", function () {
        flipWithoutScroll(piece);
      });
    }
    var surface = piece.querySelector("[data-flip-surface]");
    if (surface) {
      surface.addEventListener("click", function (event) {
        if (event.target.closest("button, a, input, label, summary, textarea, select, video, audio")) return;
        flipWithoutScroll(piece);
      });
    }
  });

  // Exhibit 2: Interactive Shared Night Timeline (persists in localStorage)
  var TIMELINE_KEY = "ww-case1-timeline";
  var timelineInputs = Array.prototype.slice.call(document.querySelectorAll("[data-timeline-slot]"));
  function loadTimeline() {
    var saved = {};
    try {
      var raw = localStorage.getItem(TIMELINE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (err) {}
    timelineInputs.forEach(function (input) {
      var slot = input.getAttribute("data-timeline-slot");
      if (typeof saved[slot] === "string") input.value = saved[slot];
    });
  }
  function saveTimeline() {
    var data = {};
    timelineInputs.forEach(function (input) {
      data[input.getAttribute("data-timeline-slot")] = input.value;
    });
    try { localStorage.setItem(TIMELINE_KEY, JSON.stringify(data)); } catch (err) {}
  }
  timelineInputs.forEach(function (input) {
    input.addEventListener("input", saveTimeline);
    input.addEventListener("change", saveTimeline);
  });
  var clearBtn = document.querySelector("[data-timeline-clear]");
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      timelineInputs.forEach(function (input) { input.value = ""; });
      try { localStorage.removeItem(TIMELINE_KEY); } catch (err) {}
    });
  }
  loadTimeline();

  // Case Closed Envelope
  var envelope = document.querySelector("[data-envelope]");
  function setEnvelope(open) {
    if (!envelope) return;
    var sealed = envelope.querySelector("[data-envelope-sealed]");
    var opened = envelope.querySelector("[data-envelope-open]");
    if (sealed) sealed.hidden = open;
    if (opened) opened.hidden = !open;
    try { sessionStorage.setItem("ww-box-envelope", open ? "open" : "sealed"); } catch (err) {}
  }
  var openBtn = document.querySelector("[data-open-envelope]");
  if (openBtn) {
    openBtn.addEventListener("click", function () { setEnvelope(true); });
  }
  var resealBtn = document.querySelector("[data-reseal-envelope]");
  if (resealBtn) {
    resealBtn.addEventListener("click", function () { setEnvelope(false); });
  }

  var envelopeOpen = false;
  try { envelopeOpen = sessionStorage.getItem("ww-box-envelope") === "open"; } catch (err) {}
  setEnvelope(envelopeOpen);

  // Support optional ?piece= deep link
  var urlParams = new URLSearchParams(location.search);
  var requested = urlParams.get("piece");
  var startPiece = requested || "briefing";
  if (!requested) {
    try { startPiece = sessionStorage.getItem("ww-box-piece") || "briefing"; } catch (err) {}
  }
  teamLens = teamFromUrl();
  var savedLens = null;
  try { savedLens = sessionStorage.getItem("ww-box-lens"); } catch (err) {}
  var initialLens = teamLens || (savedLens === "dog" || savedLens === "cat" || savedLens === "none" ? savedLens : "none");
  setLens(initialLens);
  showPiece(startPiece);
})();
