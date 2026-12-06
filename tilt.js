/* Нахил телефона як джойстик (для FPV і F-16).
   Береться вектор «вгору» з акселерометра (devicemotion) -> у системі координат екрана, тож порядок орієнтацій
   (портрет / ландшафт / перевернутий) вже врахований, а різкі стрибки кутів бета/гамма відсутні. Вектор згладжується.
   TILT.enable()  -> Promise (запитує дозвіл на iOS), TILT.disable(), TILT.zero(), TILT.read() -> {r, p, ok}
   r — крен «рульового колеса» у градусах (+ за годинниковою стрілкою), p — нахил верхнього краю ВІД себе (+), відносно нуля. */
(function () {
  var u = null, sign = 1, zr = 0, zp = 0, on = false, want0 = false, n = 0;
  function ang() { var a = (screen.orientation && screen.orientation.angle !== undefined) ? screen.orientation.angle : (window.orientation || 0); return ((a % 360) + 360) % 360; }
  function onMotion(e) {
    var a = e.accelerationIncludingGravity; if (!a || a.x === null || a.y === null || a.z === null) return;
    var L = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z); if (L < 3) return; var x = a.x / L, y = a.y / L, z = a.z / L, A = ang(), sx, sy;
    if (A === 90) { sx = -y; sy = x; } else if (A === 270) { sx = y; sy = -x; } else if (A === 180) { sx = -x; sy = -y; } else { sx = x; sy = y; }
    if (!u) u = [sx, sy, z]; else { var k = 0.16; u[0] += (sx - u[0]) * k; u[1] += (sy - u[1]) * k; u[2] += (z - u[2]) * k; }
    n++; if (want0 && n > 10) { want0 = false; calib(); }
  }
  function raw() { if (!u) return null; var U = [u[0] * sign, u[1] * sign, u[2] * sign]; return { r: Math.atan2(-U[0], U[1]) * 57.2958, p: Math.atan2(U[2], Math.sqrt(U[0] * U[0] + U[1] * U[1])) * 57.2958 }; }
  function calib() { if (!u) return; sign = u[1] < -0.2 ? -1 : 1; var r = raw(); zr = r.r; zp = r.p; }
  function wrap(d) { while (d > 180) d -= 360; while (d < -180) d += 360; return d; }
  window.TILT = {
    get on() { return on; },
    enable: function () {
      return new Promise(function (res, rej) {
        var go = function () { if (!on) { on = true; addEventListener("devicemotion", onMotion); addEventListener("orientationchange", function () { u = null; n = 0; want0 = true; }); } u = null; n = 0; want0 = true; res(); };
        try { if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().then(function (r) { r === "granted" ? go() : rej(); }, rej); else go(); } catch (e) { go(); }
      });
    },
    disable: function () { on = false; removeEventListener("devicemotion", onMotion); u = null; },
    zero: function () { want0 = true; n = 0; },
    read: function () { if (!on || !u || want0) return { r: 0, p: 0, ok: false }; var r = raw(); return { r: wrap(r.r - zr), p: r.p - zp, ok: true }; }
  };
})();
