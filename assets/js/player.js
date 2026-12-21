(function () {
  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return "0:00";
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function readStore(key) {
    if (!key) return null;
    try {
      return JSON.parse(sessionStorage.getItem(key) || "null");
    } catch (err) {
      return null;
    }
  }

  function writeStore(key, value) {
    if (!key) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* Private mode can block storage; playback still works. */
    }
  }

  document.querySelectorAll("[data-player]").forEach(function (root) {
    var audio = root.querySelector("audio");
    var playBtn = root.querySelector("[data-play]");
    var seek = root.querySelector("[data-seek]");
    var currentEl = root.querySelector("[data-current]");
    var durationEl = root.querySelector("[data-duration]");
    var volume = root.querySelector("[data-volume]");
    var loopBox = root.querySelector("[data-loop]");
    var statusEl = root.querySelector("[data-status]");
    var storageKey = root.getAttribute("data-storage-key");
    if (!audio || !playBtn) return;

    var seeking = false;

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function syncPlayButton() {
      var playing = !audio.paused && !audio.ended;
      playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
      playBtn.textContent = playing ? "❚❚" : "▶";
    }

    function syncTimes() {
      if (currentEl) currentEl.textContent = formatTime(audio.currentTime);
      if (durationEl) durationEl.textContent = formatTime(audio.duration);
      if (seek && !seeking && isFinite(audio.duration) && audio.duration > 0) {
        seek.value = String((audio.currentTime / audio.duration) * 100);
      }
    }

    function persist() {
      writeStore(storageKey, {
        time: audio.currentTime || 0,
        playing: !audio.paused && !audio.ended,
        volume: audio.volume,
        loop: audio.loop
      });
    }

    var saved = readStore(storageKey);
    if (saved) {
      if (typeof saved.volume === "number") audio.volume = saved.volume;
      if (typeof saved.loop === "boolean") audio.loop = saved.loop;
      if (typeof saved.time === "number") audio.currentTime = saved.time;
    } else if (loopBox) {
      audio.loop = loopBox.checked;
    }

    if (volume) volume.value = String(Math.round(audio.volume * 100));
    if (loopBox) loopBox.checked = audio.loop;

    playBtn.addEventListener("click", function () {
      if (audio.paused || audio.ended) {
        audio.play().then(function () {
          setStatus("Playing");
        }).catch(function () {
          setStatus("Tap play to start audio on this device.");
        });
      } else {
        audio.pause();
        setStatus("Paused");
      }
    });

    audio.addEventListener("play", function () {
      syncPlayButton();
      persist();
    });
    audio.addEventListener("pause", function () {
      syncPlayButton();
      persist();
    });
    audio.addEventListener("ended", function () {
      syncPlayButton();
      setStatus(audio.loop ? "Playing" : "Finished");
      persist();
    });
    audio.addEventListener("timeupdate", function () {
      syncTimes();
      persist();
    });
    audio.addEventListener("loadedmetadata", syncTimes);
    audio.addEventListener("error", function () {
      setStatus("The farm sound could not start. Try play again.");
    });

    if (seek) {
      seek.addEventListener("input", function () {
        seeking = true;
        if (isFinite(audio.duration)) {
          audio.currentTime = (Number(seek.value) / 100) * audio.duration;
          syncTimes();
        }
      });
      seek.addEventListener("change", function () {
        seeking = false;
        persist();
      });
    }

    if (volume) {
      volume.addEventListener("input", function () {
        audio.volume = Number(volume.value) / 100;
        persist();
      });
    }

    if (loopBox) {
      loopBox.addEventListener("change", function () {
        audio.loop = loopBox.checked;
        persist();
      });
    }

    syncPlayButton();
    syncTimes();

    if (saved && saved.playing) {
      audio.play().then(function () {
        setStatus("Playing");
      }).catch(function () {
        setStatus("Soundtrack paused. Tap play to keep it going.");
      });
    }
  });

  document.querySelectorAll("[data-clip]").forEach(function (root) {
    var playBtn = root.querySelector("[data-clip-play]");
    var statusEl = root.querySelector("[data-clip-status]");
    var timer = null;
    if (!playBtn) return;

    function stopClip() {
      root.classList.remove("is-playing");
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.textContent = "Play clip";
      if (statusEl) statusEl.textContent = "Ready to watch.";
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    playBtn.addEventListener("click", function () {
      if (root.classList.contains("is-playing")) {
        stopClip();
        return;
      }
      root.classList.remove("is-playing");
      void root.offsetWidth;
      root.classList.add("is-playing");
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.textContent = "Stop clip";
      if (statusEl) statusEl.textContent = "Watching the south fence…";
      timer = setTimeout(stopClip, 25000);
    });
  });
})();
