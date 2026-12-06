/* Спільне для ігор: ⏸ пауза (P / Esc) і 📳 вібрація при ударах.
   Підключається ПЕРЕД скриптом гри. Паузу робить тим, що притримує requestAnimationFrame. */
(function () {
  var raf = window.requestAnimationFrame.bind(window), held = [], paused = false, btn = null, ov = null;
  window.requestAnimationFrame = function (cb) {
    return raf(function (ts) { if (paused) { held.push(cb); } else cb(ts); });
  };
  var vib = true; try { vib = localStorage.getItem("bus.game.vib") !== "0"; } catch (e) {}
  function buzz(ms) { if (vib && !paused && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }
  window.BUZZ = buzz;
  function wrapSfx() {
    if (!window.SFXLIB || window.SFXLIB.__w) return; var n = window.SFXLIB.noise, tn = window.SFXLIB.tone;
    window.SFXLIB.noise = function (d, vol) { if (vol >= 0.12) buzz(vol >= 0.25 ? 45 : 25); return n.apply(this, arguments); };
    window.SFXLIB.tone = function (f, d, type, vol, when, slide) { if (type === "sawtooth" && vol >= 0.18 && (when || 0) === 0 && slide && slide < f) buzz(35); return tn.apply(this, arguments); };
    window.SFXLIB.__w = 1;
  }
  function paintOv() { if (!ov) return; ov.querySelector("#qv").textContent = "📳 Вібрація: " + (vib ? "увімкнена" : "вимкнена"); }
  function setPause(v) {
    if (v === paused) return; paused = v;
    try { var a = window.SFXLIB && window.SFXLIB.ac && window.SFXLIB.ac(); if (a) { if (v) a.suspend(); else a.resume(); } } catch (e) {}
    if (ov) ov.style.display = v ? "grid" : "none"; if (btn) btn.textContent = v ? "▶" : "⏸";
    if (!v) { var h = held; held = []; var now = performance.now(); h.forEach(function (cb) { raf(function () { cb(now + 16); }); }); }
  }
  function init() {
    wrapSfx();
    btn = document.createElement("button"); btn.type = "button"; btn.textContent = "⏸"; btn.setAttribute("aria-label", "Пауза");
    btn.style.cssText = "position:fixed;z-index:60;top:calc(52px + env(safe-area-inset-top));right:10px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);color:#fff;font-size:16px;opacity:.65;cursor:pointer;padding:0;touch-action:manipulation";
    btn.addEventListener("click", function (e) { e.stopPropagation(); setPause(!paused); });
    btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:70;display:none;place-items:center;background:rgba(5,6,13,.78);color:#fff;font-family:system-ui,sans-serif;text-align:center;touch-action:none";
    ov.innerHTML = "<div style='display:grid;gap:10px;justify-items:center'><div style='font-size:28px;font-weight:800'>⏸ Пауза</div><button id='qr' style='font:800 16px system-ui;padding:12px 28px;border:0;border-radius:12px;background:#ffd23f;color:#2a2200;cursor:pointer'>Продовжити</button><button id='qv' style='font:700 13px system-ui;padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;cursor:pointer'></button></div>";
    ov.querySelector("#qr").onclick = function () { setPause(false); };
    ov.querySelector("#qv").onclick = function () { vib = !vib; try { localStorage.setItem("bus.game.vib", vib ? "1" : "0"); } catch (e) {} paintOv(); if (vib) buzz(30); };
    ov.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    document.body.appendChild(btn); document.body.appendChild(ov); paintOv();
    addEventListener("keydown", function (e) { if (e.key === "p" || e.key === "P" || e.key === "Escape") setPause(!paused); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) setPause(true); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.QOL = { pause: setPause, get paused() { return paused; } };
})();
