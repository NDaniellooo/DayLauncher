/* ==========================================================================
   DAYLAUNCHER — Visor 3D WebGL interactivo (mismo motor real que Skin Studio)
   Renderiza un personaje Minecraft 64x64 con capas base + exteriores (Classic/Slim)
   ========================================================================== */
(function () {
  const cv = document.getElementById("web-skin-3d");
  const box = document.getElementById("web-skin-box");
  if (!cv || !box) return;

  const gl = cv.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    varying vec2 vUV;
    varying float vLight;
    void main() {
      vec3 n = normalize(mat3(uModel) * aNorm);
      vec3 lDir = normalize(vec3(0.45, 0.85, 0.65));
      vLight = 0.64 + 0.36 * max(dot(n, lDir), 0.0);
      vUV = aUV;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;
  const FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform float uAlphaTest;
    varying vec2 vUV;
    varying float vLight;
    void main() {
      vec4 c = texture2D(uTex, vUV);
      if (uAlphaTest > 0.5 && c.a < 0.08) discard;
      gl_FragColor = vec4(c.rgb * vLight, c.a);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const uMVP = gl.getUniformLocation(prog, "uMVP");
  const uModel = gl.getUniformLocation(prog, "uModel");
  const uTex = gl.getUniformLocation(prog, "uTex");
  const uAlphaTest = gl.getUniformLocation(prog, "uAlphaTest");

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  function m4Id() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
  function m4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
      }
    }
    return o;
  }
  function m4Persp(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,(2*far*near)*nf,0]);
  }
  function m4Trans(x, y, z) { const m = m4Id(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function m4RotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); }
  function m4RotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); }
  function m4RotZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); }

  function createMCBox(w, h, d, u, v, ox, oy, oz, inflate) {
    const inf = inflate || 0;
    const x0 = ox - w/2 - inf, x1 = ox + w/2 + inf;
    const y0 = oy - h/2 - inf, y1 = oy + h/2 + inf;
    const z0 = oz - d/2 - inf, z1 = oz + d/2 + inf;
    const TW = 64, TH = 64;
    const uvRect = (px, py, pw, ph) => [
      px/TW, py/TH, (px+pw)/TW, py/TH, (px+pw)/TW, (py+ph)/TH, px/TW, (py+ph)/TH
    ];
    const faces = [
      { p:[[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1]], n:[0,0,1],  uv: uvRect(u+d, v+d, w, h) },
      { p:[[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0]], n:[0,0,-1], uv: uvRect(u+d+w+d, v+d, w, h) },
      { p:[[x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1]], n:[1,0,0],  uv: uvRect(u+d+w, v+d, d, h) },
      { p:[[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0]], n:[-1,0,0], uv: uvRect(u, v+d, d, h) },
      { p:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], n:[0,1,0],  uv: uvRect(u+d, v, w, d) },
      { p:[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]], n:[0,-1,0], uv: uvRect(u+d+w, v, w, d) }
    ];
    const pos = [], norm = [], uv = [];
    faces.forEach(fc => {
      [0,1,2, 0,2,3].forEach(k => {
        pos.push(fc.p[k][0], fc.p[k][1], fc.p[k][2]);
        norm.push(fc.n[0], fc.n[1], fc.n[2]);
        uv.push(fc.uv[k*2], fc.uv[k*2+1]);
      });
    });
    const bPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const bNorm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bNorm); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
    const bUV = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    return { bPos, bNorm, bUV, count: 36 };
  }

  // Genera la misma textura base 64x64 que incluye Skin Studio (Steve Classic / Alex Slim)
  function buildStarterTexture(model) {
    const tc = document.createElement("canvas");
    tc.width = 64; tc.height = 64;
    const ctx = tc.getContext("2d");
    const isSlim = model === "slim";
    const hair = isSlim ? "#d47630" : "#3a2618";
    const skin = isSlim ? "#f2c6a8" : "#c68663";
    const eye = isSlim ? "#3e9442" : "#7c3aed";
    const shirt = isSlim ? "#7c3aed" : "#6d28d9";
    const shirtD = isSlim ? "#5b21b6" : "#4c1d95";
    const accent = "#38bdf8";
    const pants = "#1e293b";
    const shoes = "#0f172a";
    const aw = isSlim ? 3 : 4;

    // Cabeza
    ctx.fillStyle = skin; ctx.fillRect(0, 8, 32, 8);
    ctx.fillStyle = hair; ctx.fillRect(8, 0, 16, 8); ctx.fillRect(0, 8, 32, 2); ctx.fillRect(16, 8, 16, 5);
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(9, 11, 1, 1); ctx.fillRect(14, 11, 1, 1);
    ctx.fillStyle = eye; ctx.fillRect(10, 11, 1, 1); ctx.fillRect(13, 11, 1, 1);
    ctx.fillStyle = "#8a523b"; ctx.fillRect(10, 14, 4, 1);

    // Visor / capa exterior sombrero
    ctx.fillStyle = "rgba(192,132,252,0.75)";
    ctx.fillRect(40, 10, 8, 1);

    // Torso
    ctx.fillStyle = shirt; ctx.fillRect(16, 20, 24, 12);
    ctx.fillStyle = shirtD; ctx.fillRect(20, 16, 16, 4);
    ctx.fillStyle = accent; ctx.fillRect(21, 22, 6, 2); ctx.fillRect(23, 24, 2, 5);

    // Brazos
    [[40,16], [32,48]].forEach(([ox, oy]) => {
      ctx.fillStyle = skin; ctx.fillRect(ox, oy + 4, 16, 12);
      ctx.fillStyle = shirt; ctx.fillRect(ox + 4, oy, aw * 2, 4); ctx.fillRect(ox, oy + 4, 16, 5);
      ctx.fillStyle = accent; ctx.fillRect(ox, oy + 8, 16, 1);
      if (isSlim) ctx.clearRect(ox + 14, oy + 4, 2, 12);
    });

    // Piernas
    [[0,16], [16,48]].forEach(([ox, oy]) => {
      ctx.fillStyle = pants; ctx.fillRect(ox, oy + 4, 16, 10); ctx.fillRect(ox + 4, oy, 8, 4);
      ctx.fillStyle = shoes; ctx.fillRect(ox, oy + 14, 16, 2);
    });

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
  }

  let parts = null;
  function buildCharacter(model) {
    const aw = model === "slim" ? 3 : 4;
    const armX = 4 + aw / 2;
    parts = {
      head: { pivot:[0,12,0], base:createMCBox(8,8,8,0,0,0,4,0,0), outer:createMCBox(8,8,8,32,0,0,4,0,0.48) },
      body: { pivot:[0,6,0],  base:createMCBox(8,12,4,16,16,0,0,0,0), outer:createMCBox(8,12,4,16,32,0,0,0,0.28) },
      rarm: { pivot:[-armX,10,0], base:createMCBox(aw,12,4,40,16,0,-4,0,0), outer:createMCBox(aw,12,4,40,32,0,-4,0,0.28) },
      larm: { pivot:[armX,10,0],  base:createMCBox(aw,12,4,32,48,0,-4,0,0), outer:createMCBox(aw,12,4,48,48,0,-4,0,0.28) },
      rleg: { pivot:[-2,0,0], base:createMCBox(4,12,4,0,16,0,-6,0,0), outer:createMCBox(4,12,4,0,32,0,-6,0,0.28) },
      lleg: { pivot:[2,0,0],  base:createMCBox(4,12,4,16,48,0,-6,0,0), outer:createMCBox(4,12,4,0,48,0,-6,0,0.28) }
    };
    buildStarterTexture(model);
  }

  function drawMesh(m, modelMat, vpMat, alphaTest) {
    const aPos = gl.getAttribLocation(prog, "aPos");
    const aNorm = gl.getAttribLocation(prog, "aNorm");
    const aUV = gl.getAttribLocation(prog, "aUV");
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bPos); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bNorm); gl.enableVertexAttribArray(aNorm); gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.bUV); gl.enableVertexAttribArray(aUV); gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(uModel, false, modelMat);
    gl.uniformMatrix4fv(uMVP, false, m4Mul(vpMat, modelMat));
    gl.uniform1f(uAlphaTest, alphaTest ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  let yaw = 0.45, pitch = 0.14, targetYaw = 0.45, targetPitch = 0.14, zoom = 38;
  let dragging = false, lastX = 0, lastY = 0;
  let animMode = "idle", animTime = 0, lastTs = 0;
  let inView = false;

  buildCharacter("classic");

  box.addEventListener("mousedown", e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener("mousemove", e => {
    if (!dragging) return;
    targetYaw += (e.clientX - lastX) * 0.012;
    targetPitch = Math.max(-0.9, Math.min(0.9, targetPitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener("mouseup", () => { dragging = false; });

  document.querySelectorAll("[data-demo-model]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-demo-model]").forEach(b => b.classList.toggle("active", b === btn));
      buildCharacter(btn.dataset.demoModel);
    });
  });

  document.querySelectorAll("[data-demo-anim]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-demo-anim]").forEach(b => b.classList.toggle("active", b === btn));
      animMode = btn.dataset.demoAnim;
    });
  });

  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
    }, { threshold: 0.05 });
    obs.observe(box);
  } else {
    inView = true;
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!inView || !parts) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.floor(box.clientWidth * dpr));
    const h = Math.max(220, Math.floor(box.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (!dragging && !reducedMotion) targetYaw += dt * 0.5;
    yaw += (targetYaw - yaw) * Math.min(1, dt * 10);
    pitch += (targetPitch - pitch) * Math.min(1, dt * 10);
    if (!reducedMotion) animTime += dt;

    let bodyY = 0, headY = 0, rArmX = 0, lArmX = 0, rArmZ = 0.06, lArmZ = -0.06, rLegX = 0, lLegX = 0;
    const t = animTime;
    if (animMode === "idle") {
      rArmZ = 0.05 + Math.sin(t * 2) * 0.03; lArmZ = -rArmZ;
      headY = Math.sin(t * 0.9) * 0.14;
    } else if (animMode === "walk") {
      const sw = Math.sin(t * 5.2);
      rArmX = sw * 0.65; lArmX = -sw * 0.65; rLegX = -sw * 0.65; lLegX = sw * 0.65;
      bodyY = Math.abs(Math.cos(t * 5.2)) * 0.45;
    } else if (animMode === "wave") {
      rArmX = -2.65; rArmZ = 0.16 + Math.sin(t * 7.2) * 0.36; headY = -0.18;
    }

    const proj = m4Persp(0.68, w / h, 0.5, 200);
    let view = m4Trans(0, -2.5, -zoom);
    view = m4Mul(view, m4RotX(pitch));
    view = m4Mul(view, m4RotY(yaw));
    const vp = m4Mul(proj, view);
    const rootM = m4Trans(0, bodyY, 0);

    const mats = {
      head: m4Mul(rootM, m4Mul(m4Trans(...parts.head.pivot), m4RotY(headY))),
      body: m4Mul(rootM, m4Trans(...parts.body.pivot)),
      rarm: m4Mul(rootM, m4Mul(m4Trans(...parts.rarm.pivot), m4Mul(m4RotZ(rArmZ), m4RotX(rArmX)))),
      larm: m4Mul(rootM, m4Mul(m4Trans(...parts.larm.pivot), m4Mul(m4RotZ(lArmZ), m4RotX(lArmX)))),
      rleg: m4Mul(rootM, m4Mul(m4Trans(...parts.rleg.pivot), m4RotX(rLegX))),
      lleg: m4Mul(rootM, m4Mul(m4Trans(...parts.lleg.pivot), m4RotX(lLegX)))
    };

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uTex, 0);
    Object.keys(parts).forEach(k => drawMesh(parts[k].base, mats[k], vp, false));
    Object.keys(parts).forEach(k => drawMesh(parts[k].outer, mats[k], vp, true));
  }
  requestAnimationFrame(loop);
})();
