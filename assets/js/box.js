(function () {
  var pieces = Array.prototype.slice.call(document.querySelectorAll("[data-piece]"));
  var trayButtons = Array.prototype.slice.call(document.querySelectorAll("[data-piece-target]"));
  var glassesOn = false;
  var team = "dog";

  function teamFromUrl() {
    var value = new URLSearchParams(location.search).get("team");
    return value === "cat" ? "cat" : value === "dog" ? "dog" : null;
  }

  function syncUrl() {
    var url = new URL(location.href);
    url.searchParams.set("team", team);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function labels() {
    return team === "cat"
      ? { tip: "Toggle blue Cat glasses" }
      : { tip: "Toggle red Dog glasses" };
  }

  function setGlasses(on) {
    glassesOn = on;
    document.body.classList.toggle("glasses-on", on);
    document.body.classList.toggle("glasses-off", !on);
    var text = labels();
    document.querySelectorAll("[data-glasses-toggle]").forEach(function (button) {
      button.setAttribute("aria-pressed", on ? "true" : "false");
      if (button.hasAttribute("data-ink-icon")) {
        button.setAttribute("aria-label", text.tip);
        button.setAttribute("title", text.tip);
      }
    });
    document.querySelectorAll(".print-layer").forEach(function (layer) {
      layer.setAttribute("aria-hidden", on ? "true" : "false");
    });
    document.querySelectorAll(".vision-layer").forEach(function (layer) {
      var active = layer.classList.contains(team === "cat" ? "vision-cat" : "vision-dog");
      layer.setAttribute("aria-hidden", on && active ? "false" : "true");
    });
  }

  function setTeam(next, updateUrl) {
    team = next === "cat" ? "cat" : "dog";
    document.body.setAttribute("data-team", team);
    document.body.classList.toggle("team-dog", team === "dog");
    document.body.classList.toggle("team-cat", team === "cat");
    var badgeHtml = team === "cat"
      ? '<span class="lens lens-cat" aria-hidden="true"></span> Team Cat · Cyan Vision'
      : '<span class="lens lens-dog" aria-hidden="true"></span> Team Dog · Red Vision';
    document.querySelectorAll("[data-team-pill], [data-team-badge]").forEach(function (el) {
      el.innerHTML = badgeHtml;
    });
    var theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", team === "cat" ? "#07161a" : "#1a0d0c");
    if (updateUrl && !document.documentElement.classList.contains("retail-box")) syncUrl();
    setGlasses(glassesOn);
  }

  function retailOnly(id) {
    return (id === "glasses" || id === "envelope") && !document.documentElement.classList.contains("retail-box");
  }

  function showPiece(id) {
    if (!document.querySelector('[data-piece="' + id + '"]') || retailOnly(id)) id = "briefing";
    pieces.forEach(function (piece) {
      piece.hidden = piece.getAttribute("data-piece") !== id;
    });
    trayButtons.forEach(function (button) {
      button.setAttribute("aria-current", button.getAttribute("data-piece-target") === id ? "true" : "false");
    });
    try { sessionStorage.setItem("ww-box-piece", id); } catch (err) {}
  }

  function flipWithoutScroll(piece) {
    var x = window.scrollX;
    var y = window.scrollY;
    setFlipped(piece, !piece.classList.contains("is-flipped"));
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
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

  trayButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showPiece(button.getAttribute("data-piece-target"));
    });
  });

  pieces.forEach(function (piece) {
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

  var setupModal = document.querySelector("[data-team-setup]");
  function showSetup(show) {
    var root = document.documentElement;
    root.classList.toggle("team-setup", show);
    root.classList.toggle("team-locked", !show);
    [".site-header", "[data-lens-bar]", "#main"].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) el.inert = show;
    });
    if (show && setupModal) {
      var first = setupModal.querySelector("[data-lock-team]");
      if (first) first.focus({ preventScroll: true });
    }
  }

  function lockTeam(next) {
    if (next !== "dog" && next !== "cat") return;
    setTeam(next, true);
    document.documentElement.setAttribute("data-locked-team", next);
    showSetup(false);
    setGlasses(false);
  }

  document.querySelectorAll("[data-lock-team]").forEach(function (button) {
    button.addEventListener("click", function () {
      lockTeam(button.getAttribute("data-lock-team"));
    });
  });

  document.querySelectorAll("[data-glasses-toggle]").forEach(function (button) {
    button.addEventListener("click", function () {
      var x = window.scrollX;
      var y = window.scrollY;
      setGlasses(!glassesOn);
      if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
    });
  });

  document.querySelectorAll("[data-timeline] button").forEach(function (button) {
    button.addEventListener("click", function () {
      var list = button.parentElement;
      list.querySelectorAll("button").forEach(function (item) {
        item.classList.toggle("is-active", item === button);
      });
    });
  });

  var audioCtx = null;
  function ctx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  function beep(freq, duration, type, gainValue, when) {
    var ac = ctx();
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.05, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  function playSoundscape() {
    var ac = ctx();
    if (ac.state === "suspended") ac.resume();
    var t = ac.currentTime + 0.05;
    var notes = team === "cat" ? [392, 440, 494, 523, 494, 440] : [196, 220, 247, 262];
    notes.forEach(function (freq, i) {
      beep(freq, 0.45, "triangle", 0.04, t + i * 0.5);
    });
  }

  document.querySelectorAll("[data-soundscape]").forEach(function (button) {
    button.addEventListener("click", function () {
      playSoundscape();
      button.textContent = "Play night sounds again";
    });
  });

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
    openBtn.addEventListener("click", function () {
      setEnvelope(true);
    });
  }

  var startPiece = "briefing";
  try { startPiece = sessionStorage.getItem("ww-box-piece") || "briefing"; } catch (err) {}
  showPiece(startPiece);

  var envelopeOpen = false;
  try { envelopeOpen = sessionStorage.getItem("ww-box-envelope") === "open"; } catch (err) {}
  setEnvelope(envelopeOpen);

  // Retail Box view (/play/box/ opened without ?team=) keeps the physical glasses and sealed envelope.
  // Team Dog / Team Cat screens (?team=dog or ?team=cat) show only the 10-card investigation deck.
  var urlTeam = teamFromUrl();
  document.documentElement.classList.toggle("retail-box", !urlTeam);
  if (urlTeam) {
    lockTeam(urlTeam);
  } else {
    setTeam("dog", false);
    showSetup(true);
  }
  setGlasses(false);

  window.addEventListener("popstate", function () {
    var t = teamFromUrl();
    document.documentElement.classList.toggle("retail-box", !t);
    if (t) lockTeam(t);
    else showSetup(true);
  });
})();
