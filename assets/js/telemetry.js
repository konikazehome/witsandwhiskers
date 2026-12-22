/* Wits & Whiskers playtest telemetry (shared by /play/table/ and /play/box/).
   Fail-silent: network problems never affect gameplay. */
(function () {
  "use strict";
  if (window.WWGTelemetry) return;

  var SID_KEY = "wwwg_session_id";
  var SID_START_KEY = "wwwg_session_started_ms";
  var EMAIL_KEY = "wwwg_player_email";
  var SKIP_KEY = "wwwg_email_skipped";
  var EMAIL_RE = /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[a-z]{2,}$/i;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function cookieGet(name) {
    var parts = (document.cookie || "").split(";");
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      var eq = p.indexOf("=");
      if (eq > 0 && p.slice(0, eq) === name) {
        try { return decodeURIComponent(p.slice(eq + 1)); } catch (e) { return p.slice(eq + 1); }
      }
    }
    return null;
  }
  function cookieSet(name, value) {
    try {
      document.cookie = name + "=" + encodeURIComponent(value) + "; Path=/; Max-Age=2592000; SameSite=Lax" +
        (location.protocol === "https:" ? "; Secure" : "");
    } catch (e) {}
  }

  function validEmail(v) {
    v = String(v == null ? "" : v).trim().toLowerCase();
    return v && v.length <= 254 && EMAIL_RE.test(v) ? v : "";
  }

  function getEmail() {
    var fromCookie = validEmail(cookieGet(EMAIL_KEY));
    var fromLs = validEmail(lsGet(EMAIL_KEY));
    if (fromCookie) {
      if (fromCookie !== fromLs) lsSet(EMAIL_KEY, fromCookie);
      return fromCookie;
    }
    return fromLs;
  }
  function setEmail(v) {
    var e = validEmail(v);
    if (!e) return "";
    lsSet(EMAIL_KEY, e);
    cookieSet(EMAIL_KEY, e);
    lsDel(SKIP_KEY);
    return e;
  }
  function clearEmail() {
    lsDel(EMAIL_KEY);
    lsDel(SKIP_KEY);
    lsDel(SID_KEY);
    lsDel(SID_START_KEY);
    try {
      document.cookie = EMAIL_KEY + "=; Path=/; Max-Age=0; SameSite=Lax" +
        (location.protocol === "https:" ? "; Secure" : "");
    } catch (e) {}
  }
  function skipped() { return lsGet(SKIP_KEY) === "1"; }
  function markSkipped() { lsSet(SKIP_KEY, "1"); }

  function newId() {
    var r = "";
    try {
      var a = new Uint8Array(8);
      crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) r += ("0" + a[i].toString(16)).slice(-2);
    } catch (e) {
      r = Math.random().toString(16).slice(2, 12) + Math.random().toString(16).slice(2, 8);
    }
    return "s_" + Date.now().toString(36) + "_" + r;
  }

  function getSessionId() {
    var id = lsGet(SID_KEY);
    if (!id) {
      id = newId();
      lsSet(SID_KEY, id);
      lsSet(SID_START_KEY, String(Date.now()));
    }
    if (!lsGet(SID_START_KEY)) lsSet(SID_START_KEY, String(Date.now()));
    return id;
  }
  function newSession() {
    var id = newId();
    lsSet(SID_KEY, id);
    lsSet(SID_START_KEY, String(Date.now()));
    return id;
  }
  function elapsedSec() {
    var t = parseInt(lsGet(SID_START_KEY) || "", 10);
    if (!isFinite(t)) return 0;
    return Math.max(0, Math.round((Date.now() - t) / 1000));
  }

  function send(type, extra) {
    try {
      var body = { sessionId: getSessionId(), type: type, elapsedSec: elapsedSec() };
      var email = getEmail();
      if (email) body.email = email;
      if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k) && extra[k] !== undefined) body[k] = extra[k];
      var payload = JSON.stringify(body);
      if (window.fetch) {
        return fetch("/api/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
          credentials: "same-origin"
        }).then(function (r) { return r.ok; }).catch(function () { return false; });
      }
    } catch (e) {}
    return Promise.resolve(false);
  }

  window.WWGTelemetry = {
    validEmail: validEmail,
    getEmail: getEmail,
    setEmail: setEmail,
    clearEmail: clearEmail,
    skipped: skipped,
    markSkipped: markSkipped,
    getSessionId: getSessionId,
    newSession: newSession,
    elapsedSec: elapsedSec,
    send: send
  };
})();
