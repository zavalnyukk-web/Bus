/* Мінімальний 3D-рушій на WebGL для ігор сайту (без зовнішніх бібліотек, працює офлайн).
   G3.create(canvas) -> рушій: e.begin(cam), e.draw(mesh, model, color, opts), e.sprite(...), builder() для сіток. */
(function () {
  var V = {
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }, sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    mul: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }, dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
    len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
    norm: function (a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  };
  var Q = {
    id: function () { return [0, 0, 0, 1]; },
    axis: function (ax, a) { var s = Math.sin(a / 2), n = V.norm(ax); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; },
    mul: function (a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
    norm: function (q) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
    rot: function (q, v) { var x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)]; },
    conj: function (q) { return [-q[0], -q[1], -q[2], q[3]]; },
    euler: function (yaw, pitch, roll) { return Q.mul(Q.mul(Q.axis([0, 1, 0], yaw), Q.axis([1, 0, 0], pitch)), Q.axis([0, 0, 1], roll)); },
    // напрямок «вперед» = -Z, «вгору» = +Y, «вправо» = +X
    fwd: function (q) { return Q.rot(q, [0, 0, -1]); }, up: function (q) { return Q.rot(q, [0, 1, 0]); }, right: function (q) { return Q.rot(q, [1, 0, 0]); },
    look: function (dir, up) { // кватерніон, що дивиться вздовж dir
      var f = V.norm(dir), r = V.norm(V.cross(f, up || [0, 1, 0])); if (V.len(V.cross(f, up || [0, 1, 0])) < 1e-4) r = [1, 0, 0]; var u = V.cross(r, f);
      var m00 = r[0], m01 = u[0], m02 = -f[0], m10 = r[1], m11 = u[1], m12 = -f[1], m20 = r[2], m21 = u[2], m22 = -f[2], tr = m00 + m11 + m22, q;
      if (tr > 0) { var s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s]; }
      else if (m00 > m11 && m00 > m22) { var s2 = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s2, (m01 + m10) / s2, (m02 + m20) / s2, (m21 - m12) / s2]; }
      else if (m11 > m22) { var s3 = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s3, 0.25 * s3, (m12 + m21) / s3, (m02 - m20) / s3]; }
      else { var s4 = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s4, (m12 + m21) / s4, 0.25 * s4, (m10 - m01) / s4]; }
      return Q.norm(q);
    }
  };
  function mMul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function mPersp(fovy, asp, n, f) { var t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function mTRS(p, q, s) { var x = q[0], y = q[1], z = q[2], w = q[3], o = new Float32Array(16); s = s || [1, 1, 1];
    o[0] = (1 - 2 * (y * y + z * z)) * s[0]; o[1] = 2 * (x * y + z * w) * s[0]; o[2] = 2 * (x * z - y * w) * s[0];
    o[4] = 2 * (x * y - z * w) * s[1]; o[5] = (1 - 2 * (x * x + z * z)) * s[1]; o[6] = 2 * (y * z + x * w) * s[1];
    o[8] = 2 * (x * z + y * w) * s[2]; o[9] = 2 * (y * z - x * w) * s[2]; o[10] = (1 - 2 * (x * x + y * y)) * s[2];
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o; }
  function mView(p, q) { var r = Q.right(q), u = Q.up(q), f = Q.rot(q, [0, 0, 1]), o = new Float32Array(16);
    o[0] = r[0]; o[4] = r[1]; o[8] = r[2]; o[1] = u[0]; o[5] = u[1]; o[9] = u[2]; o[2] = f[0]; o[6] = f[1]; o[10] = f[2];
    o[12] = -V.dot(r, p); o[13] = -V.dot(u, p); o[14] = -V.dot(f, p); o[15] = 1; return o; }

  var VS = "attribute vec3 aP,aN,aC;uniform mat4 uVP,uM;varying vec3 vN,vW,vC;void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*w;}";
  var FS = "precision mediump float;varying vec3 vN,vW,vC;uniform vec3 uCol,uSun,uFog,uAmbT,uAmbB,uCam,uSunC;uniform float uFogD,uEm,uAlpha;void main(){vec3 n=normalize(vN);float d=max(dot(n,uSun),0.);vec3 amb=mix(uAmbB,uAmbT,n.y*.5+.5);vec3 base=vC*uCol;vec3 col=base*(amb+uSunC*d)+uCol*uEm;float dist=length(vW-uCam);float f=1.-exp(-dist*dist*uFogD*uFogD);col=mix(col,uFog,clamp(f,0.,1.));gl_FragColor=vec4(col,uAlpha);}";
  var SVS = "attribute vec2 aQ;varying vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,.9999,1.);}";
  var SFS = "precision mediump float;varying vec2 vQ;uniform vec3 uF,uR,uU,uTop,uHor,uGnd,uSun;uniform float uT,uA;void main(){vec3 d=normalize(uF+vQ.x*uA*uT*uR+vQ.y*uT*uU);float h=d.y;vec3 c=h>0.?mix(uHor,uTop,pow(clamp(h,0.,1.),.55)):mix(uHor,uGnd,clamp(-h*3.,0.,1.));float s=max(dot(d,uSun),0.);c+=vec3(1.,.9,.6)*(pow(s,600.)*3.+pow(s,12.)*.25);gl_FragColor=vec4(c,1.);}";

  function create(canvas, opts) {
    opts = opts || {};
    var gl = canvas.getContext("webgl", { antialias: opts.aa !== false, alpha: false, powerPreference: "high-performance" }) || canvas.getContext("experimental-webgl");
    if (!gl) return null;
    gl.getExtension("OES_element_index_uint");
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
    var P = prog(VS, FS), SP = prog(SVS, SFS), U = {}, SU = {};
    "uVP uM uCol uSun uFog uAmbT uAmbB uCam uSunC uFogD uEm uAlpha".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
    "uF uR uU uTop uHor uGnd uSun uT uA".split(" ").forEach(function (n) { SU[n] = gl.getUniformLocation(SP, n); });
    var aP = gl.getAttribLocation(P, "aP"), aN = gl.getAttribLocation(P, "aN"), aC = gl.getAttribLocation(P, "aC"), aQ = gl.getAttribLocation(SP, "aQ");
    var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var E = { gl: gl, canvas: canvas, W: 1, H: 1, V: V, Q: Q, mMul: mMul, mTRS: mTRS, calls: 0,
      env: { sun: V.norm([0.4, 0.8, 0.3]), sunC: [1.0, 0.92, 0.78], ambT: [0.5, 0.6, 0.8], ambB: [0.28, 0.26, 0.22], fog: [0.62, 0.74, 0.88], fogD: 0.0006, top: [0.22, 0.42, 0.8], hor: [0.7, 0.82, 0.95], gnd: [0.3, 0.32, 0.3] } };
    E.resize = function () { var dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.6), w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr); if (w < 2 || h < 2) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } E.W = w; E.H = h; gl.viewport(0, 0, w, h); };
    /* builder: збирає сітку з простих форм */
    E.builder = function () {
      var pos = [], nor = [], col = [], idx = [];
      var B = {
        v: function (p, n, c) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; },
        tri: function (a, b, c, color) { var n = V.norm(V.cross(V.sub(b, a), V.sub(c, a))), i = B.v(a, n, color); B.v(b, n, color); B.v(c, n, color); idx.push(i, i + 1, i + 2); },
        quad: function (a, b, c, d, color) { var n = V.cross(V.sub(b, a), V.sub(c, a)); if (V.len(n) < 1e-6) n = V.cross(V.sub(c, b), V.sub(d, b)); if (V.len(n) < 1e-6) n = V.cross(V.sub(d, c), V.sub(a, c)); if (V.len(n) < 1e-6) n = [0, 1, 0]; n = V.norm(n); var i = B.v(a, n, color); B.v(b, n, color); B.v(c, n, color); B.v(d, n, color); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); },
        // коробка з центром c, розмірами s, поворотом навколо Y (ry)
        box: function (cx, cy, cz, sx, sy, sz, color, ry) {
          var c = Math.cos(ry || 0), s = Math.sin(ry || 0), hx = sx / 2, hy = sy / 2, hz = sz / 2;
          function T(x, y, z) { return [cx + x * c + z * s, cy + y, cz - x * s + z * c]; }
          var shade = function (k) { return [color[0] * k, color[1] * k, color[2] * k]; };
          B.quad(T(-hx, -hy, hz), T(hx, -hy, hz), T(hx, hy, hz), T(-hx, hy, hz), color); B.quad(T(hx, -hy, -hz), T(-hx, -hy, -hz), T(-hx, hy, -hz), T(hx, hy, -hz), color);
          B.quad(T(hx, -hy, hz), T(hx, -hy, -hz), T(hx, hy, -hz), T(hx, hy, hz), color); B.quad(T(-hx, -hy, -hz), T(-hx, -hy, hz), T(-hx, hy, hz), T(-hx, hy, -hz), color);
          B.quad(T(-hx, hy, hz), T(hx, hy, hz), T(hx, hy, -hz), T(-hx, hy, -hz), shade(1.08)); B.quad(T(-hx, -hy, -hz), T(hx, -hy, -hz), T(hx, -hy, hz), T(-hx, -hy, hz), shade(0.6));
        },
        // циліндр/конус вздовж Y: основа внизу
        cyl: function (cx, cy, cz, rb, rt, h, n, color) {
          n = n || 8; var tb = [], tt = [];
          for (var i = 0; i < n; i++) { var a = i / n * 6.2832; tb.push([cx + Math.cos(a) * rb, cy, cz + Math.sin(a) * rb]); tt.push([cx + Math.cos(a) * rt, cy + h, cz + Math.sin(a) * rt]); }
          for (var j = 0; j < n; j++) { var k = (j + 1) % n; B.quad(tb[j], tt[j], tt[k], tb[k], color); if (rt > 0.01) B.tri([cx, cy + h, cz], tt[k], tt[j], color); B.tri([cx, cy, cz], tb[j], tb[k], color); }
        },
        sphere: function (cx, cy, cz, r, color, nl, nm, sy) {
          nl = nl || 6; nm = nm || 8; sy = sy || 1; var rows = [];
          for (var i = 0; i <= nl; i++) { var th = i / nl * Math.PI, row = []; for (var j = 0; j < nm; j++) { var ph = j / nm * 6.2832; row.push([cx + r * Math.sin(th) * Math.cos(ph), cy + r * sy * Math.cos(th), cz + r * Math.sin(th) * Math.sin(ph)]); } rows.push(row); }
          for (i = 0; i < nl; i++) for (j = 0; j < nm; j++) { var k2 = (j + 1) % nm; B.quad(rows[i][j], rows[i][k2], rows[i + 1][k2], rows[i + 1][j], color); }
        },
        // вільне перетворення: додає всі вершини з іншого builder-даних? (не потрібно)
        build: function () {
          var vb = gl.createBuffer(), nb = gl.createBuffer(), cb = gl.createBuffer(), ib = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
          return { vb: vb, nb: nb, cb: cb, ib: ib, n: idx.length };
        },
        count: function () { return pos.length / 3; }
      };
      return B;
    };
    E.terrain = function (nx, nz, cell, hfn, cfn, ox, oz) {
      var B = E.builder(), pts = [], i, j; ox = ox || 0; oz = oz || 0;
      for (i = 0; i <= nx; i++) { pts.push([]); for (j = 0; j <= nz; j++) { var x = ox + (i - nx / 2) * cell, z = oz + (j - nz / 2) * cell, y = hfn(x, z); pts[i].push([x, y, z]); } }
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) {
        var a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1], cc = cfn((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, a[1]);
        B.tri(a, d, c, cc); B.tri(a, c, b, cc);
      }
      return B.build();
    };
    function bindMesh(m) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.cb); gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    }
    var unit = null;
    E.begin = function (camPos, camQ, fov, near, far) {
      E.resize(); E.cam = { p: camPos, q: camQ, fov: fov }; var env = E.env, asp = E.W / E.H;
      gl.clearColor(env.fog[0], env.fog[1], env.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // небо
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(SP); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
      var r = Q.right(camQ), u = Q.up(camQ), f = Q.fwd(camQ);
      gl.uniform3fv(SU.uF, f); gl.uniform3fv(SU.uR, r); gl.uniform3fv(SU.uU, u); gl.uniform3fv(SU.uTop, env.top); gl.uniform3fv(SU.uHor, env.hor); gl.uniform3fv(SU.uGnd, env.gnd); gl.uniform3fv(SU.uSun, env.sun);
      gl.uniform1f(SU.uT, Math.tan(fov / 2)); gl.uniform1f(SU.uA, asp); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(aQ);
      // сцена
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.useProgram(P);
      E.VP = mMul(mPersp(fov, asp, near || 0.1, far || 4000), mView(camPos, camQ));
      gl.uniformMatrix4fv(U.uVP, false, E.VP); gl.uniform3fv(U.uSun, env.sun); gl.uniform3fv(U.uSunC, env.sunC); gl.uniform3fv(U.uFog, env.fog); gl.uniform3fv(U.uAmbT, env.ambT); gl.uniform3fv(U.uAmbB, env.ambB);
      gl.uniform3fv(U.uCam, camPos); gl.uniform1f(U.uFogD, env.fogD); E.calls = 0;
    };
    E.draw = function (mesh, model, color, o) {
      o = o || {}; bindMesh(mesh); gl.uniformMatrix4fv(U.uM, false, model); gl.uniform3fv(U.uCol, color || [1, 1, 1]); gl.uniform1f(U.uEm, o.em || 0); gl.uniform1f(U.uAlpha, o.alpha === undefined ? 1 : o.alpha);
      if (o.alpha !== undefined && o.alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
      if (o.noCull) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_INT, 0); E.calls++; gl.depthMask(true);
    };
    var ident = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    E.drawStatic = function (mesh, color, o) { E.draw(mesh, ident, color, o); };
    // готові одиничні форми
    function unitMesh(fn) { var B = E.builder(); fn(B); return B.build(); }
    E.shapes = {
      box: unitMesh(function (B) { B.box(0, 0, 0, 1, 1, 1, [1, 1, 1]); }), sphere: unitMesh(function (B) { B.sphere(0, 0, 0, 0.5, [1, 1, 1], 8, 12); }),
      cyl: unitMesh(function (B) { B.cyl(0, -0.5, 0, 0.5, 0.5, 1, 10, [1, 1, 1]); }), cone: unitMesh(function (B) { B.cyl(0, -0.5, 0, 0.5, 0, 1, 10, [1, 1, 1]); }),
      quad: unitMesh(function (B) { B.quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [1, 1, 1]); })
    };
    // спрайт: квадрат, що дивиться на камеру
    E.sprite = function (p, size, color, alpha, em) {
      var c = E.cam, r = Q.right(c.q), u = Q.up(c.q), f = Q.rot(c.q, [0, 0, 1]), m = new Float32Array(16);
      m[0] = r[0] * size; m[1] = r[1] * size; m[2] = r[2] * size; m[4] = u[0] * size; m[5] = u[1] * size; m[6] = u[2] * size; m[8] = f[0]; m[9] = f[1]; m[10] = f[2]; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; m[15] = 1;
      E.draw(E.shapes.quad, m, color, { alpha: alpha, em: em === undefined ? 1 : em, noCull: true });
    };
    // проєкція світової точки на екран: повертає [x,y,w] у нормалізованих (0..1) координатах або null
    E.project = function (p) { var m = E.VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0.01) return { x: 0, y: 0, w: w, ok: false }; return { x: (x / w * 0.5 + 0.5), y: (1 - (y / w * 0.5 + 0.5)), w: w, ok: true }; };
    E.model = function (pos, q, scale) { return mTRS(pos, q, scale); };
    return E;
  }
  window.G3 = { create: create, V: V, Q: Q, mMul: mMul, mTRS: mTRS };
})();
