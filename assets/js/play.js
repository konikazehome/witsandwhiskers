(function () {
  var team = document.body.getAttribute("data-team") || "dog";
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-exhibit]"));
  var navButtons = Array.prototype.slice.call(document.querySelectorAll("[data-exhibit-target]"));
  var storageKey = "ww-play-" + team + "-exhibit";

  function showExhibit(id) {
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-exhibit") !== id;
    });
    navButtons.forEach(function (button) {
      var current = button.getAttribute("data-exhibit-target") === id;
      button.setAttribute("aria-current", current ? "true" : "false");
      if (current && button.scrollIntoView) {
        button.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }
    });
    try { sessionStorage.setItem(storageKey, id); } catch (err) {}
  }

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showExhibit(button.getAttribute("data-exhibit-target"));
    });
  });

  var startId = "1";
  try { startId = sessionStorage.getItem(storageKey) || "1"; } catch (err) {}
  if (!document.querySelector('[data-exhibit="' + startId + '"]')) startId = "1";
  showExhibit(startId);

  var glassesOn = false;
  var onLabel = team === "cat" ? "Put On Cat Vision Glasses (Cyan)" : "Put On Dog Vision Glasses (Red)";
  var offLabel = team === "cat" ? "Take Off Cat Vision Glasses" : "Take Off Dog Vision Glasses";

  function setGlasses(on) {
    glassesOn = on;
    document.body.classList.toggle("glasses-on", on);
    document.body.classList.toggle("glasses-off", !on);
    document.querySelectorAll("[data-glasses-state]").forEach(function (el) {
      el.textContent = on ? "Glasses: ON" : "Glasses: OFF";
    });
    document.querySelectorAll("[data-glasses-toggle]").forEach(function (button) {
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.textContent = on ? offLabel : onLabel;
    });
    document.querySelectorAll(".print-layer").forEach(function (layer) {
      layer.setAttribute("aria-hidden", on ? "true" : "false");
    });
    document.querySelectorAll(".vision-layer").forEach(function (layer) {
      layer.setAttribute("aria-hidden", on ? "false" : "true");
    });
    if (!on) {
      document.querySelectorAll("[data-marker], [data-legend]").forEach(function (item) {
        item.classList.remove("is-active");
      });
    }
  }

  document.querySelectorAll("[data-glasses-toggle]").forEach(function (button) {
    button.addEventListener("click", function () {
      setGlasses(!glassesOn);
    });
  });

  setGlasses(false);

  function highlightLegend(marker) {
    var id = marker.getAttribute("data-marker");
    var scope = marker.closest("[data-exhibit]") || document;
    scope.querySelectorAll("[data-marker]").forEach(function (item) {
      item.classList.toggle("is-active", item === marker);
    });
    scope.querySelectorAll("[data-legend]").forEach(function (line) {
      line.classList.toggle("is-active", line.getAttribute("data-legend") === id);
    });
  }

  document.querySelectorAll("[data-marker]").forEach(function (marker) {
    marker.addEventListener("click", function (event) {
      event.preventDefault();
      highlightLegend(marker);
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
    if (team === "dog") {
      beep(140, 0.18, "sawtooth", 0.07, t + 3.2);
      beep(150, 0.18, "sawtooth", 0.07, t + 3.5);
      beep(130, 0.18, "sawtooth", 0.07, t + 3.8);
    } else {
      beep(880, 0.08, "square", 0.03, t + 3.1);
      beep(620, 0.22, "sine", 0.04, t + 4.0);
      beep(180, 0.06, "square", 0.03, t + 4.4);
    }
  }

  var playBtn = document.querySelector("[data-soundscape]");
  if (playBtn) {
    playBtn.addEventListener("click", function () {
      playSoundscape();
      playBtn.textContent = "Play night sounds again";
    });
  }

  document.querySelectorAll("[data-hint]").forEach(function (button) {
    button.addEventListener("click", function () {
      var target = document.getElementById(button.getAttribute("data-hint"));
      if (target) target.hidden = false;
    });
  });

  var form = document.querySelector("[data-solve]");
  if (!form) return;

  var answers = {
    q1: "martin",
    q2: "bark",
    q3: "shed"
  };

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var wrong = [];
    ["q1", "q2", "q3"].forEach(function (name) {
      var chosen = form.querySelector('input[name="' + name + '"]:checked');
      if (!chosen || chosen.value !== answers[name]) wrong.push(name);
    });

    var feedback = form.querySelector("[data-feedback]");
    var epilogue = document.querySelector("[data-epilogue]");
    if (wrong.length === 0) {
      feedback.textContent = "All three answers hold. Case closed.";
      feedback.className = "feedback is-right";
      if (epilogue) epilogue.hidden = false;
      form.hidden = true;
      var hints = document.querySelector(".hint-drawer");
      if (hints) hints.hidden = true;
      return;
    }

    var labels = { q1: "Question 1", q2: "Question 2", q3: "Question 3" };
    var names = wrong.map(function (name) { return labels[name]; });
    var subject = names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    var verb = names.length === 1 ? "needs" : "need";
    feedback.textContent = subject + " " + verb + " another look. Talk it through with the other team.";
    feedback.className = "feedback is-wrong";
    if (epilogue) epilogue.hidden = true;
  });
})();
