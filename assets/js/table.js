(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-checkpoint-target]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-checkpoint]"));
  var current = "1";

  function showCheckpoint(id) {
    if (!document.querySelector('[data-checkpoint="' + id + '"]')) id = "1";
    current = id;
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-checkpoint") !== id;
    });
    buttons.forEach(function (button) {
      button.setAttribute("aria-current", button.getAttribute("data-checkpoint-target") === id ? "true" : "false");
    });
    try { sessionStorage.setItem("ww-table-checkpoint", id); } catch (err) {}
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      showCheckpoint(button.getAttribute("data-checkpoint-target"));
    });
  });

  document.querySelectorAll("[data-checkpoint-next]").forEach(function (button) {
    button.addEventListener("click", function () {
      showCheckpoint(button.getAttribute("data-checkpoint-next"));
    });
  });

  var start = "1";
  try { start = sessionStorage.getItem("ww-table-checkpoint") || "1"; } catch (err) {}
  showCheckpoint(start);

  var video = document.querySelector("[data-veranda-video]");
  var videoBtn = document.querySelector("[data-video-play]");
  var videoStatus = document.querySelector("[data-video-status]");

  function syncVideo() {
    if (!video || !videoBtn) return;
    var playing = !video.paused && !video.ended;
    videoBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    videoBtn.textContent = playing ? "Pause Veranda Cam" : "Play Veranda Cam";
    if (videoStatus) {
      videoStatus.textContent = playing ? "Playing the 11:05 PM veranda clip." : (video.ended ? "Clip finished. Play it again if the table wants another look." : "Ready. Play when both teams are watching.");
    }
  }

  if (video && videoBtn) {
    videoBtn.addEventListener("click", function () {
      if (video.paused || video.ended) {
        video.play().catch(function () {
          if (videoStatus) videoStatus.textContent = "Tap play to start the clip on this iPad.";
        });
      } else {
        video.pause();
      }
    });
    video.addEventListener("play", syncVideo);
    video.addEventListener("pause", syncVideo);
    video.addEventListener("ended", syncVideo);
    syncVideo();
  }

  var form = document.querySelector("[data-accuse]");
  if (!form) return;

  var answers = { who: "martin", what: "egg", how: "silent", why: "warm" };

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var wrong = [];
    Object.keys(answers).forEach(function (name) {
      var chosen = form.querySelector('input[name="' + name + '"]:checked');
      if (!chosen || chosen.value !== answers[name]) wrong.push(name);
    });
    var feedback = form.querySelector("[data-feedback]");
    var reveal = document.querySelector("[data-case-reveal]");
    if (wrong.length === 0) {
      feedback.textContent = "The accusation holds. Open the Case Closed reveal.";
      feedback.className = "feedback is-right";
      if (reveal) reveal.hidden = false;
      return;
    }
    feedback.textContent = "That accusation needs another look. Talk it through, then try again.";
    feedback.className = "feedback is-wrong";
    if (reveal) reveal.hidden = true;
  });
})();
