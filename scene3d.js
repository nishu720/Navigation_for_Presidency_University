/* ===== Presidency University 3D Campus Renderer (Modeled from ImmersiveTourz 360° View) ===== */
class CampusScene3D {
  constructor(container, graph, callbacks) {
    this.container = container;
    this.graph = graph;
    this.cb = callbacks || {};
    this.S = CAMPUS_CONFIG.scale3D;
    this.seed = 7;
    this.camMode = 'aerial';
    this.graphOnly = false;
    this.hiddenForGO = [];
    this.tween = null;

    this.routeColorsHex = [0xff6a1a, 0x2563eb, 0x7c3aed];
    this.bMeshes = [];
    this.bById = {};
    this.labels = [];
    this.edgeMeshes = [];
    this.goNames = [];
    this.jets = [];
    this.people = [];
    this.walker = null;
    this.walkPath = [];
    this.walkT = 0;
    this.walkDist = 0;
    this.walkPause = 0;
    this.liveTarget = null;
    this.routeAnim = { segs: [], len: 0, chev: null };

    this._initThree();
    this._buildGround();
    this._buildRoadsAndMainAvenue();
    this._buildBuildings();
    this._buildGatesAndHRBlock();
    this._buildFountainAndOAT();
    this._buildFacilitiesAndParking();
    this._buildTreesAndClouds();
    this._buildCrowd();
    this._initOverlays();
    this._initLiveBeacon();
    this._initPicking();

    this.clock = new THREE.Clock();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this.setCameraPreset('aerial', true);
    this._startLoop();
  }

  rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  to3D(px, py) {
    return new THREE.Vector3((px - 377.5) * this.S, 0, (py - 532.5) * this.S);
  }

  _stdM(col, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.85 }, extra));
  }

  _mk(geo, mat, x, y, z, cast = true, parent = null) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    (parent || this.scene).add(m);
    return m;
  }

  _initThree() {
    this.scene = new THREE.Scene();
    const sky = document.createElement('canvas');
    sky.width = 4; sky.height = 256;
    const g = sky.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#4f8ec9');
    gr.addColorStop(0.55, '#9ec7e6');
    gr.addColorStop(1, '#e6f0f5');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    this.skyTex = new THREE.CanvasTexture(sky);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.Fog(0xd2e3ed, 160, 350);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.cam = new THREE.PerspectiveCamera(45, 1, 0.5, 620);
    this.ctl = new THREE.OrbitControls(this.cam, this.renderer.domElement);
    this.ctl.enableDamping = true;
    this.ctl.maxPolarAngle = 1.48;
    this.ctl.maxDistance = 225;

    this.scene.add(new THREE.HemisphereLight(0xe6f2ff, 0x8a7a55, 0.82));
    const sun = new THREE.DirectionalLight(0xfff3db, 0.96);
    sun.position.set(-52, 85, 42);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 260 });
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    this.roofMat = this._stdM(0xc4bfb3, { roughness: 1 });
    this.parMat = this._stdM(0x9d9382);
    this.slabMat = this._stdM(0xdcd9d2);
    this.acMat = this._stdM(0xc9ced2, { roughness: 0.6, metalness: 0.3 });
    this.darkMat = this._stdM(0x283e52, { roughness: 0.22, metalness: 0.55 });
    this.tankMat = this._stdM(0x2563eb, { roughness: 0.5 });
    this.concMat = this._stdM(0xcfcbc2);
  }

  _paverTex(r, gn, b, mortar = '#22262b') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = mortar; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y++) {
      for (let x = -1; x < 9; x++) {
        const k = 0.86 + this.rnd() * 0.28;
        g.fillStyle = `rgb(${Math.min(255, r * k) | 0},${Math.min(255, gn * k) | 0},${Math.min(255, b * k) | 0})`;
        g.fillRect(x * 16 + (y % 2) * 8 + 1, y * 8 + 1, 14, 6);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }

  _paintGroundCanvas() {
    const c = document.createElement('canvas');
    c.width = 1510; c.height = 2130;
    const g = c.getContext('2d');
    g.scale(2, 2);

    g.fillStyle = '#baa076';
    g.fillRect(0, 0, 755, 1065);
    for (let i = 0; i < 7000; i++) {
      const v = 140 + (this.rnd() * 55 | 0);
      g.fillStyle = `rgba(${v},${v - 20},${v - 55},.25)`;
      g.fillRect(this.rnd() * 755, this.rnd() * 1065, 2, 2);
    }

    const poly = (pts, col) => {
      g.fillStyle = col; g.beginPath();
      pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.closePath(); g.fill();
    };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

    const mainLawn = [[440, 282], [518, 300], [508, 470], [472, 600], [425, 622], [392, 600], [400, 500], [410, 400]];
    poly(mainLawn, '#6ca346');
    g.save();
    g.beginPath(); mainLawn.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.07)';
    for (let y = 260; y < 640; y += 14) g.fillRect(380, y, 160, 7);
    g.restore();
    poly([[395, 600], [470, 600], [480, 640], [440, 662], [395, 640]], '#75ad4e');

    rect(264, 343, 68, 126, '#4e9141');
    g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 1.2;
    g.strokeRect(270, 349, 56, 114);
    g.beginPath(); g.moveTo(270, 406); g.lineTo(326, 406); g.stroke();
    g.beginPath(); g.arc(298, 406, 8.5, 0, Math.PI * 2); g.stroke();

    poly([[130, 540], [205, 540], [205, 480], [250, 480], [250, 570], [268, 570], [268, 618], [130, 618]], '#bc794e');
    rect(138, 560, 58, 46, '#2d5da3');
    g.strokeStyle = '#fff'; g.strokeRect(143, 565, 48, 36);
    rect(206, 588, 62, 18, '#4f8f5a');
    rect(212, 492, 40, 48, '#d9bb8d');

    PARKING_LOTS.forEach(([id, x, y, w, h, kind]) => {
      rect(x, y, w, h, '#6c6e70');
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.6;
      const step = kind === 'bike' ? 4 : 5.5;
      for (let i = step; i < w; i += step) {
        g.beginPath(); g.moveTo(x + i, y + 2); g.lineTo(x + i, y + h - 2); g.stroke();
      }
    });

    rect(366, 485, 12, 70, '#7a5ea8');
    rect(565, 222, 12, 75, '#7a5ea8');
    rect(285, 660, 170, 72, '#d2c9b6');
    rect(210, 676, 74, 58, '#d4cbb8');
    rect(372, 262, 73, 85, '#2b3036');
    g.beginPath(); g.arc(352, 630, 31, 0, Math.PI * 2);
    g.lineWidth = 14; g.strokeStyle = '#a9aeb2'; g.stroke();

    return new THREE.CanvasTexture(c);
  }

  _buildGround() {
    const W = CAMPUS_CONFIG.mapWidth * this.S;
    const H = CAMPUS_CONFIG.mapHeight * this.S;
    this.gTexReal = this._paintGroundCanvas();
    this.gTexReal.anisotropy = 8;
    this.gTexMap = (typeof MAP_IMG !== 'undefined') ? new THREE.TextureLoader().load(MAP_IMG) : this.gTexReal;

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: this.gTexReal, roughness: 1 })
    );
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    const soil = new THREE.Mesh(
      new THREE.PlaneGeometry(310, 310).rotateX(-Math.PI / 2),
      this._stdM(0xb29a6f, { roughness: 1 })
    );
    soil.position.y = -0.05;
    soil.receiveShadow = true;
    this.scene.add(soil);
  }

  _strip(ax, ay, bx, by, w, h, mat, y) {
    const A = this.to3D(ax, ay), B = this.to3D(bx, by);
    const m = new THREE.Mesh(new THREE.BoxGeometry(A.distanceTo(B), h, w), mat);
    m.position.set((A.x + B.x) / 2, y, (A.z + B.z) / 2);
    m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  _buildRoadsAndMainAvenue() {
    const asph = this._stdM(0x1f2328, { roughness: 0.88 });
    const aveTex = this._paverTex(34, 38, 44, '#14171a');
    const footTex = this._paverTex(58, 63, 70, '#272b30');
    const kerbM = this._stdM(0xc4c7cc);
    const blueTotem = this._stdM(0x1d4ed8, { roughness: 0.35, metalness: 0.2 });
    const tealFence = this._stdM(0x0f766e, { roughness: 0.8 });
    const poleM = this._stdM(0x475569);
    const wid = { ave: 2.4, r: 1.25, f: 0.7 };

    const pavMat = (tex, L, w) => {
      const t = tex.clone(); t.needsUpdate = true;
      t.repeat.set(Math.max(1, L / 0.7), Math.max(1, w / 0.7));
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 });
    };

    this.graph.edges.forEach(e => {
      const A = NODES[e.a], B = NODES[e.b];
      const k = e.isAve ? 'ave' : e.kind;
      const L = Math.hypot(A[1] - B[1], A[2] - B[2]) * this.S;
      const mat = k === 'ave' ? pavMat(aveTex, L, wid.ave) : (k === 'r' ? asph : pavMat(footTex, L, wid.f));
      const hh = 0.046 + (e.i % 5) * 0.0005;
      this._strip(A[1], A[2], B[1], B[2], wid[k], hh, mat, hh / 2);

      if (e.isAve) {
        const dx = B[1] - A[1], dy = B[2] - A[2], Lp = Math.hypot(dx, dy) || 1;
        const nx = -dy / Lp, ny = dx / Lp;
        const offK = (wid.ave / 2 + 0.05) / this.S;
        [-1, 1].forEach(s => this._strip(A[1] + nx * offK * s, A[2] + ny * offK * s, B[1] + nx * offK * s, B[2] + ny * offK * s, 0.09, 0.08, kerbM, 0.04));
        this._strip(A[1] + nx * 14.5, A[2] + ny * 14.5, B[1] + nx * 14.5, B[2] + ny * 14.5, 0.06, 0.26, tealFence, 0.13);
        for (let d = 14; d < Lp - 8; d += 44) {
          const p = this.to3D(A[1] + (dx / Lp) * d - nx * 16.5, A[2] + (dy / Lp) * d - ny * 16.5);
          this._mk(new THREE.BoxGeometry(0.36, 0.08, 0.36), kerbM, p.x, 0.04, p.z);
          const tot = this._mk(new THREE.BoxGeometry(0.08, 0.72, 0.32), blueTotem, p.x, 0.42, p.z);
          tot.rotation.y = -Math.atan2(dy, dx);
        }
        for (let d = 18; d < Lp - 10; d += 42) {
          const p = this.to3D(A[1] + (dx / Lp) * d + nx * 12.8, A[2] + (dy / Lp) * d + ny * 12.8);
          this._mk(new THREE.CylinderGeometry(0.024, 0.036, 1.55, 6), poleM, p.x, 0.78, p.z);
          this._mk(new THREE.BoxGeometry(0.36, 0.03, 0.04), poleM, p.x - 0.16, 1.54, p.z, false);
        }
      }
    });
  }

  _facadeTex(w, floors, style) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#eeede8'; g.fillRect(0, 0, 256, 128);
    if (style === 0) {
      g.fillStyle = '#334d63'; g.fillRect(0, 34, 256, 56);
      g.fillStyle = '#f5f5f2'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 34, 3, 56);
      g.fillStyle = '#d3d1ca'; g.fillRect(0, 28, 256, 6); g.fillRect(0, 90, 256, 5);
    } else if (style === 1) {
      for (let x = 10; x < 256; x += 64) {
        g.fillStyle = '#cfcdc6'; g.fillRect(x - 3, 26, 50, 68);
        g.fillStyle = '#334d63'; g.fillRect(x, 30, 44, 60);
        g.fillStyle = '#e9e8e3'; g.fillRect(x + 21, 30, 2, 60); g.fillRect(x, 58, 44, 2);
      }
    } else {
      g.fillStyle = '#334d63'; g.fillRect(0, 30, 256, 60);
      g.fillStyle = '#dad8d1'; for (let x = 0; x < 256; x += 8) g.fillRect(x, 26, 4, 68);
    }
    g.fillStyle = '#c2bfb7'; g.fillRect(0, 116, 256, 12);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 5.2)), floors);
    t.anisotropy = 4;
    return t;
  }

  addLabel(text, pos, bg = '#0f2229') {
    const fs = 28, h = 48;
    const m = document.createElement('canvas').getContext('2d');
    m.font = `600 ${fs}px Arial, sans-serif`;
    const w = Math.ceil(m.measureText(text).width) + 32;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(14, 3); g.arcTo(w - 3, 3, w - 3, h - 3, 14);
    g.arcTo(w - 3, h - 3, 3, h - 3, 14); g.arcTo(3, h - 3, 3, 3, 14);
    g.arcTo(3, 3, w - 3, 3, 14); g.fill();
    g.fillStyle = '#fff'; g.font = `600 ${fs}px Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 1);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), depthTest: false, transparent: true
    }));
    s.scale.set(0.95 * w / h, 0.95, 1);
    s.position.copy(pos);
    s.renderOrder = 10;
    this.scene.add(s);
    this.labels.push(s);
    return s;
  }

  _textPlane(text, w, h, color, bg, font, side = THREE.DoubleSide) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
    g.fillStyle = color;
    g.font = font || `700 ${Math.round(c.height * 0.68)}px Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 2, c.width * 0.94);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, transparent: !bg, alphaTest: bg ? 0 : 0.35, side })
    );
  }

  _gateTitlePlane(w, h) {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = Math.round(2048 * h / w);
    const g = c.getContext('2d');
    g.fillStyle = '#24292f';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 8;
    g.strokeRect(4, 4, c.width - 8, c.height - 8);

    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    const engText = 'PRESIDENCY UNIVERSITY';
    const kanText = '\u0CAA\u0CCD\u0CB0\u0CC6\u0CB8\u0CBF\u0CA1\u0CC6\u0CA8\u0CCD\u0CB8\u0CBF \u0CAF\u0CC2\u0CA8\u0CBF\u0CB5\u0CB0\u0CCD\u0CB8\u0CBF\u0C9F\u0CBF';
    g.font = `800 ${Math.round(c.height * 0.54)}px Arial, sans-serif`;
    g.textAlign = 'left';
    g.fillText(engText, 48, c.height / 2, 920);
    g.fillStyle = '#94a3b8';
    g.fillRect(1018, 22, 4, c.height - 44);
    g.fillStyle = '#ffffff';
    g.font = `700 ${Math.round(c.height * 0.54)}px "Noto Sans Kannada","Nirmala UI",sans-serif`;
    g.textAlign = 'right';
    g.fillText(kanText, c.width - 48, c.height / 2 + 2, 920);

    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.15, side: THREE.FrontSide })
    );
  }

  _buildBuildings() {
    const FL = 0.42;
    const accents = [0xe8590c, 0xf0c808, 0xd62828, 0x1e6fe0];
    const solarMat = this._stdM(0x1e3a5f, { roughness: 0.3, metalness: 0.6 });

    BUILDINGS.forEach(([id, x, y, w, h, fl], idx) => {
      const bw = w * this.S, bd = h * this.S;
      const c = this.to3D(x + w / 2, y + h / 2);
      const baseFl = fl >= 4 ? fl - 1 : fl;
      const bh = baseFl * FL;
      const st = idx % 3;

      const mz = new THREE.MeshStandardMaterial({ map: this._facadeTex(bw, baseFl, st), roughness: 0.8 });
      const mx = new THREE.MeshStandardMaterial({ map: this._facadeTex(bd, baseFl, st), roughness: 0.8 });
      const core = this._mk(new THREE.BoxGeometry(bw, bh, bd), [mx, mx, this.roofMat, this.parMat, mz, mz], c.x, bh / 2, c.z);
      core.userData.id = id;
      this.bMeshes.push(core);
      this.bById[id] = core;

      let topY = bh;
      if (fl >= 4) {
        const tw = bw * 0.72, td = bd * 0.8;
        const t1 = new THREE.MeshStandardMaterial({ map: this._facadeTex(tw, 1, st), roughness: 0.8 });
        const t2 = new THREE.MeshStandardMaterial({ map: this._facadeTex(td, 1, st), roughness: 0.8 });
        const up = this._mk(new THREE.BoxGeometry(tw, FL, td), [t2, t2, this.roofMat, this.parMat, t1, t1], c.x, bh + FL / 2, c.z);
        up.userData.id = id;
        this.bMeshes.push(up);
        topY = bh + FL;
      }

      for (let k = 1; k < baseFl; k++) {
        this._mk(new THREE.BoxGeometry(bw + 0.08, 0.032, bd + 0.08), this.slabMat, c.x, k * FL, c.z, false);
      }
      this._mk(new THREE.BoxGeometry(bw + 0.08, 0.09, bd + 0.08), this.slabMat, c.x, bh + 0.02, c.z);
      this._mk(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 12), this.tankMat, c.x + bw * 0.25, topY + 0.22, c.z - bd * 0.2);

      if (['D', 'E', 'F', 'L', 'J', 'K'].includes(id)) {
        for (let k = 1; k <= 3; k++) {
          this._mk(new THREE.BoxGeometry(0.22, 0.26, 0.04), this._stdM(accents[(k + idx) % 4]), c.x - bw / 2 + 0.45, k * FL + 0.2, c.z + bd / 2 + 0.03, false);
        }
      }
      if (fl >= 3 && id !== 'HR') {
        const sp = this._mk(new THREE.BoxGeometry(bw * 0.55, 0.02, bd * 0.32), solarMat, c.x - bw * 0.1, topY + 0.08, c.z, false);
        sp.rotation.x = -0.25;
      }

      const lblText = id.length <= 2 ? id + ' Block' : this.graph.nameOf(id).split(' / ')[0];
      const lblY = id === 'ADM' ? topY + 0.95 : (id === 'REG' ? topY + 2.15 : topY + 1.45);
      const lblZ = id === 'ADM' ? c.z + 0.35 : (id === 'REG' ? c.z - 0.15 : c.z);
      this.addLabel(lblText, new THREE.Vector3(c.x, lblY, lblZ));
    });
  }

  _buildCurvedGate(id, W, title) {
    const p = this.to3D(NODES[id][1], NODES[id][2]);
    const grp = new THREE.Group();
    grp.position.set(p.x, 0, p.z);
    this.scene.add(grp);

    const gray = this._stdM(0xc2c7ca, { metalness: 0.35, roughness: 0.45 });
    const gran = this._stdM(0x4b4f52, { roughness: 0.6 });
    const light = this._stdM(0xdfe3e5, { roughness: 0.5 });
    const R = W * 1.3, n = 9, span = W / R;

    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * span;
      const sg = new THREE.Group();
      sg.position.set(R * Math.sin(a), 0, R * (1 - Math.cos(a)));
      sg.rotation.y = -a;
      grp.add(sg);
      const L = (W / n) * 1.08;
      this._mk(new THREE.BoxGeometry(L, 0.12, 2.5), gray, 0, 2.7, 0, true, sg);
      this._mk(new THREE.BoxGeometry(L, 0.4, 0.1), light, 0, 2.82, -1.25, true, sg);
      this._mk(new THREE.BoxGeometry(L, 0.2, 0.58), gran, 0, 1.95, -0.2, true, sg);
      if (i % 2 === 0) this._mk(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8), light, 0, 1.3, 0.7, true, sg);
    }
    [-1, 1].forEach(s => {
      const a = s * span * 0.47;
      const pier = this._mk(new THREE.BoxGeometry(0.9, 2.7, 1.1), gran, R * Math.sin(a), 1.35, R * (1 - Math.cos(a)) - 0.2, true, grp);
      pier.rotation.y = -a;
    });

    const lw = W * 0.94, lh = lw * 0.1;
    // Solid fascia mounting bar + single-sided front/back plates prevent any text mirroring or Z-fighting
    this._mk(new THREE.BoxGeometry(lw + 0.16, lh + 0.12, 0.28), gran, 0, 3.36, -0.58, true, grp);
    const fr = title === 'PRESIDENCY UNIVERSITY'
      ? this._gateTitlePlane(lw, lh)
      : this._textPlane(title, lw, lh, '#ffffff', '#24292f', null, THREE.FrontSide);
    fr.position.set(0, 3.36, -0.43); grp.add(fr);
    const bk = fr.clone(); bk.rotation.y = Math.PI; bk.position.z = -0.73; grp.add(bk);

    this._mk(new THREE.BoxGeometry(1, 1, 1), light, W / 2 + 1.1, 0.5, 0.6, true, grp);
    this._mk(new THREE.BoxGeometry(0.12, 0.55, 0.12), this._stdM(0xe8590c), -W / 2 + 1.2, 0.28, 1.4, true, grp);
    this._mk(new THREE.BoxGeometry(2.2, 0.05, 0.05), this._stdM(0xf5f5f5), -W / 2 + 2.3, 0.55, 1.4, true, grp);
  }

  _buildGatesAndHRBlock() {
    this._buildCurvedGate('MG', 9.6, 'PRESIDENCY UNIVERSITY');
    this._buildCurvedGate('G2', 5.6, 'GATE 2');
    this.addLabel('Main Gate', this.to3D(420, 275).add(new THREE.Vector3(0, 5.1, 0)), '#7a1f1f');
    this.addLabel('Gate 2', this.to3D(545, 300).add(new THREE.Vector3(0, 4.2, 0)), '#7a1f1f');

    const o = this.to3D(335, 705), W = 5.0, Dp = 2.0, Hc = 2.5, zf = o.z - Dp;
    const grey = this._stdM(0xa9b0b6, { metalness: 0.55, roughness: 0.35 });
    const deck = this._mk(new THREE.BoxGeometry(W, 0.12, Dp), grey, o.x, Hc, o.z - Dp / 2);
    deck.userData.id = 'HR'; this.bMeshes.push(deck);
    for (let i = 0; i < 5; i++) {
      const x = o.x - W / 2 + 0.5 + i * (W - 1) / 4;
      this._mk(new THREE.CylinderGeometry(0.12, 0.05, Hc - 0.15, 8), grey, x, (Hc - 0.15) / 2, zf + 0.35);
    }
    this._mk(
      new THREE.BoxGeometry(W, Hc, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x8fb7d1, transparent: true, opacity: 0.45, metalness: 0.7, roughness: 0.08 }),
      o.x, Hc / 2, o.z - 0.03, false
    );
    const wall = this._mk(new THREE.BoxGeometry(1.6, Hc + 1.1, Dp), this._stdM(0xf3f2ee), o.x - W / 2 - 0.8, (Hc + 1.1) / 2, o.z - Dp / 2);
    const sign = this._textPlane('PRESIDENCY UNIVERSITY', 1.5, 0.45, '#5b6268', '#f3f2ee');
    sign.position.set(wall.position.x, 1.7, zf - 0.02); sign.rotation.y = Math.PI;
    this.scene.add(sign);

    const mb = this.bById.MBA;
    if (mb) {
      const nm2 = this._textPlane('SCHOOL OF MANAGEMENT', 3.4, 0.32, '#1a56a0', '#ffffff', '700 80px Arial');
      nm2.position.set(mb.position.x, 1.0, mb.position.z - 1.54);
      nm2.rotation.y = Math.PI;
      this.scene.add(nm2);
    }

    // Grand entrance porticos for enlarged Admission Block (ADM) & Registrar's Office (REG)
    [
      { id: 'ADM', x: 232, y: 688, title: 'ADMISSION BLOCK', bg: '#122b36' },
      { id: 'REG', x: 262, y: 688, title: "REGISTRAR'S OFFICE", bg: '#1e3a5f' }
    ].forEach(cfg => {
      const gp = this.to3D(cfg.x, cfg.y);
      const can = this._mk(new THREE.BoxGeometry(2.3, 0.08, 0.85), grey, gp.x, 0.92, gp.z - 0.42);
      can.userData.id = cfg.id; this.bMeshes.push(can);
      [-0.95, 0.95].forEach(dx => {
        this._mk(new THREE.CylinderGeometry(0.055, 0.065, 0.88, 10), grey, gp.x + dx, 0.44, gp.z - 0.72);
      });
      this._mk(
        new THREE.BoxGeometry(1.75, 0.78, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x6ea8c9, transparent: true, opacity: 0.52, metalness: 0.65, roughness: 0.12 }),
        gp.x, 0.39, gp.z - 0.03, false
      );
      const pl = this._textPlane(cfg.title, 2.0, 0.24, '#ffffff', cfg.bg, '700 58px Arial', THREE.FrontSide);
      pl.position.set(gp.x, 1.06, gp.z - 0.86);
      pl.rotation.y = Math.PI;
      this.scene.add(pl);
    });
  }

  _buildFountainAndOAT() {
    const fp = this.to3D(352, 630), FS = 0.84;
    this.waterRipples = [];
    this.fountainMist = [];

    // Stepped plaza apron & landscaped outer ring
    [
      [2.34, 0.04, 0x7c7b74],
      [2.18, 0.07, 0x5c9640],
      [1.92, 0.10, 0xdad5cb],
      [1.68, 0.16, 0x629e44]
    ].forEach(([r, h, col]) => {
      this._mk(new THREE.CylinderGeometry(r * FS, r * FS, h, 48), this._stdM(col), fp.x, h / 2, fp.z, false);
    });

    // Clipped perimeter hedges & flowers on the landscaped ring
    const shrubM = this._stdM(0x2f6d31, { roughness: 0.9 });
    const bloomA = this._stdM(0xf97316, { roughness: 0.6 });
    const bloomB = this._stdM(0xfacc15, { roughness: 0.6 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sx = fp.x + Math.cos(a) * 2.05 * FS;
      const sz = fp.z + Math.sin(a) * 2.05 * FS;
      this._mk(new THREE.SphereGeometry(0.14, 10, 8), shrubM, sx, 0.14, sz, true);
      if (i % 2 === 0) {
        this._mk(new THREE.SphereGeometry(0.055, 8, 6), i % 4 === 0 ? bloomA : bloomB, sx, 0.24, sz, false);
      }
    }

    // Courtyard perimeter bollards
    const postM = this._stdM(0x27323a, { roughness: 0.5, metalness: 0.4 });
    const glowM = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb347, emissiveIntensity: 0.65, roughness: 0.2 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const bx = fp.x + Math.cos(a) * 1.78 * FS;
      const bz = fp.z + Math.sin(a) * 1.78 * FS;
      this._mk(new THREE.CylinderGeometry(0.04, 0.048, 0.34, 8), postM, bx, 0.22, bz, true);
      this._mk(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 8), glowM, bx, 0.40, bz, false);
    }

    // Marble outer basin wall, coping torus rim & deep turquoise pool
    const marbleM = this._stdM(0xf1efe8, { roughness: 0.38, metalness: 0.08 });
    const stoneM = this._stdM(0xe4e0d6, { roughness: 0.45 });
    this._mk(new THREE.CylinderGeometry(1.44 * FS, 1.48 * FS, 0.34, 48), marbleM, fp.x, 0.20, fp.z, true);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.41 * FS, 0.085, 14, 48), marbleM);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(fp.x, 0.38, fp.z);
    rim.castShadow = true; rim.receiveShadow = true;
    this.scene.add(rim);

    // Deep basin bed + shimmering water disc
    this._mk(new THREE.CylinderGeometry(1.32 * FS, 1.32 * FS, 0.08, 40), this._stdM(0x164e54, { roughness: 0.6 }), fp.x, 0.24, fp.z, false);
    this.water = this._mk(
      new THREE.CylinderGeometry(1.34 * FS, 1.34 * FS, 0.04, 48),
      this._stdM(0x2fa8b8, { roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.84 }),
      fp.x, 0.33, fp.z, false
    );

    // Expanding surface ripple rings
    const rippleM = new THREE.MeshBasicMaterial({ color: 0xdcf7ff, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 3; i++) {
      const rp = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.014, 6, 36), rippleM.clone());
      rp.rotation.x = Math.PI / 2;
      rp.position.set(fp.x, 0.355, fp.z);
      rp.userData.ph = i / 3;
      this.scene.add(rp);
      this.waterRipples.push(rp);
    }

    // Two-tier carved pedestal & sculpted LatheGeometry bowls
    this._mk(new THREE.CylinderGeometry(0.32, 0.40, 0.28, 20), stoneM, fp.x, 0.42, fp.z, true);
    this._mk(new THREE.CylinderGeometry(0.18, 0.24, 0.48, 20), marbleM, fp.x, 0.68, fp.z, true);

    const lowerBowlPts = [
      new THREE.Vector2(0.01, 0), new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.56 * FS, 0.10), new THREE.Vector2(0.76 * FS, 0.22),
      new THREE.Vector2(0.78 * FS, 0.27), new THREE.Vector2(0.70 * FS, 0.27),
      new THREE.Vector2(0.50 * FS, 0.15), new THREE.Vector2(0.01, 0.12)
    ];
    this._mk(new THREE.LatheGeometry(lowerBowlPts, 32), marbleM, fp.x, 0.72, fp.z, true);
    this._mk(
      new THREE.CylinderGeometry(0.70 * FS, 0.70 * FS, 0.03, 32),
      this._stdM(0x4bc4d4, { roughness: 0.1, transparent: true, opacity: 0.85 }),
      fp.x, 0.94, fp.z, false
    );

    this._mk(new THREE.CylinderGeometry(0.11, 0.15, 0.36, 16), marbleM, fp.x, 1.10, fp.z, true);
    const upperBowlPts = [
      new THREE.Vector2(0.01, 0), new THREE.Vector2(0.16, 0.02),
      new THREE.Vector2(0.36 * FS, 0.08), new THREE.Vector2(0.45 * FS, 0.16),
      new THREE.Vector2(0.46 * FS, 0.19), new THREE.Vector2(0.40 * FS, 0.19),
      new THREE.Vector2(0.26 * FS, 0.11), new THREE.Vector2(0.01, 0.09)
    ];
    this._mk(new THREE.LatheGeometry(upperBowlPts, 28), marbleM, fp.x, 1.21, fp.z, true);
    this._mk(
      new THREE.CylinderGeometry(0.39 * FS, 0.39 * FS, 0.025, 28),
      this._stdM(0x4bc4d4, { roughness: 0.1, transparent: true, opacity: 0.86 }),
      fp.x, 1.36, fp.z, false
    );
    this._mk(new THREE.CylinderGeometry(0.05, 0.09, 0.22, 12), stoneM, fp.x, 1.46, fp.z, true);

    // Translucent cascading waterfall curtains from both tiers
    const veilMat = new THREE.MeshBasicMaterial({ color: 0xe0f6ff, transparent: true, opacity: 0.30, side: THREE.DoubleSide });
    this._mk(new THREE.CylinderGeometry(0.72 * FS, 0.75 * FS, 0.60, 32, 1, true), veilMat, fp.x, 0.65, fp.z, false);
    this._mk(new THREE.CylinderGeometry(0.41 * FS, 0.43 * FS, 0.42, 24, 1, true), veilMat, fp.x, 1.16, fp.z, false);

    // 16 graceful parabolic outer water jets + 8 upper spill arcs
    const arcMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.62 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = 1.08 * FS, r1 = 0.28 * FS;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(a) * r0, 0.35, Math.sin(a) * r0),
        new THREE.Vector3(Math.cos(a) * 0.68 * FS, 1.28, Math.sin(a) * 0.68 * FS),
        new THREE.Vector3(Math.cos(a) * r1, 0.94, Math.sin(a) * r1)
      );
      const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.017, 6, false), arcMat);
      jet.position.set(fp.x, 0, fp.z);
      jet.userData.ph = i * 0.4;
      jet.userData.baseY = 1;
      this.scene.add(jet);
      this.jets.push(jet);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(a) * 0.42 * FS, 1.37, Math.sin(a) * 0.42 * FS),
        new THREE.Vector3(Math.cos(a) * 0.56 * FS, 1.46, Math.sin(a) * 0.56 * FS),
        new THREE.Vector3(Math.cos(a) * 0.62 * FS, 0.96, Math.sin(a) * 0.62 * FS)
      );
      const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.014, 5, false), arcMat);
      arc.position.set(fp.x, 0, fp.z);
      arc.userData.ph = i * 0.7;
      this.scene.add(arc);
      this.jets.push(arc);
    }

    // Central high geyser plume + spray droplets
    const plume = this._mk(new THREE.CylinderGeometry(0.11, 0.04, 0.85, 12), arcMat, fp.x, 1.92, fp.z, false);
    plume.userData.ph = 99;
    this.jets.push(plume);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rad = 0.08 + (i % 3) * 0.06;
      const drop = this._mk(
        new THREE.SphereGeometry(0.032, 6, 6),
        arcMat,
        fp.x + Math.cos(a) * rad, 2.22 + (i % 3) * 0.14, fp.z + Math.sin(a) * rad,
        false
      );
      drop.userData.baseY = drop.position.y;
      drop.userData.ph = i * 0.65;
      this.fountainMist.push(drop);
    }

    this.addLabel('Fountain', new THREE.Vector3(fp.x, 3.05, fp.z), '#1d6f9a');
  }

  _buildFacilitiesAndParking() {
    const foodCfg = {
      FOOD1: { ox: 0, oz: -1.30, pw: 2.6, pd: 1.7, pergola: true },
      FOOD2: { ox: -0.2, oz: 0.55, pw: 2.0, pd: 1.35, pergola: true },
      FOOD3: { ox: 0.8, oz: 1.0, pw: 1.95, pd: 1.35, pergola: false },
      FOOD4: { ox: 0.8, oz: -0.35, pw: 2.15, pd: 1.35, pergola: true },
      FOOD5: { ox: 0.8, oz: 0.9, pw: 2.6, pd: 1.85, pergola: true }
    };
    const deckM = this._stdM(0xd4c7ad), curbM = this._stdM(0x7c786e), woodM = this._stdM(0x7a4b2a);
    const wallM = this._stdM(0xf5efe6), counterM = this._stdM(0x3e2723), glassWinM = this._stdM(0x263238);
    const roofM = this._stdM(0xc2542d), stallRoofM = this._stdM(0x0f766e), menuGlowM = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
    const awningM = this._stdM(0xe06028), trimM = this._stdM(0xfff8f0), poleM = this._stdM(0x37474f);
    const umbCols = [this._stdM(0xd96b27), this._stdM(0x1d6f9a), this._stdM(0xd97706)];
    const tableM = this._stdM(0xfff3e0), hedgeM = this._stdM(0x2f6d31);

    const buildBistro = (bx, bz, uIdx) => {
      this._mk(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6), poleM, bx, 0.25, bz);
      this._mk(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 10), tableM, bx, 0.21, bz);
      this._mk(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), woodM, bx - 0.14, 0.10, bz + 0.06);
      this._mk(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), woodM, bx + 0.14, 0.10, bz - 0.06);
      this._mk(new THREE.ConeGeometry(0.24, 0.12, 8), umbCols[uIdx % umbCols.length], bx, 0.49, bz);
    };

    const buildPergola = (px, pz) => {
      [-0.36, 0.36].forEach(dx => [-0.26, 0.26].forEach(dz => {
        this._mk(new THREE.BoxGeometry(0.04, 0.46, 0.04), woodM, px + dx, 0.25, pz + dz);
      }));
      this._mk(new THREE.BoxGeometry(0.82, 0.035, 0.04), woodM, px, 0.48, pz - 0.26);
      this._mk(new THREE.BoxGeometry(0.82, 0.035, 0.04), woodM, px, 0.48, pz + 0.26);
      [-0.30, -0.15, 0, 0.15, 0.30].forEach(sx => {
        this._mk(new THREE.BoxGeometry(0.03, 0.03, 0.60), woodM, px + sx, 0.51, pz);
      });
      // Picnic table & two benches inside pergola
      this._mk(new THREE.BoxGeometry(0.46, 0.03, 0.24), tableM, px, 0.22, pz);
      this._mk(new THREE.BoxGeometry(0.46, 0.03, 0.09), woodM, px, 0.13, pz + 0.17);
      this._mk(new THREE.BoxGeometry(0.46, 0.03, 0.09), woodM, px, 0.13, pz - 0.17);
    };

    ['FOOD1', 'FOOD2', 'FOOD3', 'FOOD4', 'FOOD5'].forEach((id, idx) => {
      const p = this.to3D(NODES[id][1], NODES[id][2]);
      const cfg = foodCfg[id];
      const cx = p.x + cfg.ox, cz = p.z + cfg.oz;

      // Plaza floor pad + subtle stone curb
      this._mk(new THREE.BoxGeometry(cfg.pw, 0.045, cfg.pd), deckM, cx, 0.022, cz);
      this._mk(new THREE.BoxGeometry(cfg.pw + 0.06, 0.03, 0.04), curbM, cx, 0.03, cz + cfg.pd / 2);

      // Main cafe kiosk pavilion (left-rear of plaza)
      const kx = cx - 0.34, kz = cz - 0.18;
      this._mk(new THREE.BoxGeometry(0.82, 0.22, 0.56), woodM, kx, 0.15, kz);
      this._mk(new THREE.BoxGeometry(0.82, 0.32, 0.56), wallM, kx, 0.42, kz);
      this._mk(new THREE.BoxGeometry(0.62, 0.18, 0.04), glassWinM, kx, 0.37, kz + 0.29);
      this._mk(new THREE.BoxGeometry(0.68, 0.04, 0.14), counterM, kx, 0.25, kz + 0.33);
      this._mk(new THREE.BoxGeometry(0.50, 0.11, 0.03), menuGlowM, kx, 0.52, kz + 0.29, false);
      const rf = this._mk(new THREE.CylinderGeometry(0.08, 0.64, 0.24, 4), roofM, kx, 0.70, kz);
      rf.rotation.y = Math.PI / 4;
      const aw = this._mk(new THREE.BoxGeometry(0.84, 0.035, 0.32), awningM, kx, 0.49, kz + 0.35);
      aw.rotation.x = 0.28;
      [-0.24, 0, 0.24].forEach(sx => {
        const st = this._mk(new THREE.BoxGeometry(0.11, 0.04, 0.31), trimM, kx + sx, 0.496, kz + 0.35);
        st.rotation.x = 0.28;
      });
      this._mk(new THREE.BoxGeometry(0.035, 0.44, 0.035), poleM, kx - 0.34, 0.25, kz + 0.42);
      this._mk(new THREE.BoxGeometry(0.035, 0.44, 0.035), poleM, kx + 0.34, 0.25, kz + 0.42);

      // Second snack & beverage stall (right-rear of plaza)
      const sx = cx + 0.46, sz = cz - 0.20;
      this._mk(new THREE.BoxGeometry(0.54, 0.46, 0.44), wallM, sx, 0.27, sz);
      this._mk(new THREE.BoxGeometry(0.56, 0.16, 0.46), woodM, sx, 0.12, sz);
      this._mk(new THREE.BoxGeometry(0.38, 0.16, 0.04), glassWinM, sx, 0.33, sz + 0.23);
      this._mk(new THREE.BoxGeometry(0.44, 0.035, 0.10), counterM, sx, 0.23, sz + 0.25);
      const rf2 = this._mk(new THREE.CylinderGeometry(0.06, 0.44, 0.20, 4), stallRoofM, sx, 0.60, sz);
      rf2.rotation.y = Math.PI / 4;

      // Outdoor bistro seating & planter boxes along plaza front
      buildBistro(cx - 0.56, cz + cfg.pd * 0.27, idx);
      buildBistro(cx + 0.56, cz + cfg.pd * 0.26, idx + 1);
      if (cfg.pergola) {
        buildPergola(cx + (id === 'FOOD5' ? 0.08 : 0.0), cz + cfg.pd * 0.23);
      } else {
        buildBistro(cx + 0.02, cz + cfg.pd * 0.27, idx + 2);
      }

      // Perimeter shrub planter boxes
      [-cfg.pw * 0.44, cfg.pw * 0.44].forEach(pxOff => {
        this._mk(new THREE.BoxGeometry(0.14, 0.12, 0.42), curbM, cx + pxOff, 0.08, cz - cfg.pd * 0.12);
        this._mk(new THREE.BoxGeometry(0.12, 0.14, 0.38), hedgeM, cx + pxOff, 0.19, cz - cfg.pd * 0.12);
      });

      this.addLabel('🍴 ' + this.graph.nameOf(id), new THREE.Vector3(cx, 1.55, cz), '#b4531f');
    });

    const mp = this.to3D(457, 706);
    this._mk(new THREE.BoxGeometry(0.7, 0.42, 0.5), this._stdM(0xf3f6f7), mp.x, 0.21, mp.z);
    this._mk(new THREE.BoxGeometry(0.72, 0.04, 0.52), this._stdM(0xc0392b), mp.x, 0.43, mp.z);
    this.addLabel('➕ Medical Room', new THREE.Vector3(mp.x, 1.35, mp.z), '#b02a37');

    [[371, 505], [371, 540], [571, 250], [571, 280]].forEach(([bx, by]) => {
      const p = this.to3D(bx, by);
      this._mk(new THREE.BoxGeometry(0.24, 0.24, 0.78), this._stdM(0xf4f4f1), p.x, 0.2, p.z);
      this._mk(new THREE.BoxGeometry(0.25, 0.06, 0.78), this._stdM(0x1d4f91), p.x, 0.12, p.z);
    });

    this.addLabel('📚 Library', this.to3D(418, 700).add(new THREE.Vector3(0, 1.9, 0)), '#6a2c91');
    this.addLabel('🏧 ATM', this.to3D(436, 700).add(new THREE.Vector3(0, 1.85, 0)), '#8a2a2a');
    this.addLabel('Football Court', this.to3D(298, 406).add(new THREE.Vector3(0, 1.9, 0)), '#2f6d2f');
    this.addLabel('Basketball Court', this.to3D(165, 585).add(new THREE.Vector3(0, 1.3, 0)), '#2f6d2f');
    this.addLabel('🚌 Bus Boarding', this.to3D(388, 520).add(new THREE.Vector3(0, 1.5, 0)), '#5b3f8c');

    const cars = [];
    PARKING_LOTS.forEach(([, x, y, w, h, kind, fill]) => {
      const stepX = kind === 'bike' ? 3.5 : 5.5;
      const stepY = kind === 'bike' ? 4.5 : 7.0;
      for (let yy = y + 4; yy < y + h - 4; yy += stepY) {
        for (let xx = x + 3; xx < x + w - 3; xx += stepX) {
          if (this.rnd() < fill) cars.push([xx, yy, kind === 'bike']);
        }
      }
    });
    const carMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.36),
      this._stdM(0xffffff, { roughness: 0.4, metalness: 0.4 }),
      Math.max(1, cars.length)
    );
    const pal = [0xf2f2f2, 0x222222, 0x8b1e1e, 0x2a4d8f, 0xa9a9a9, 0xe6c229];
    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), col = new THREE.Color();
    cars.forEach(([x, y, isBike], i) => {
      const p = this.to3D(x, y);
      m4.compose(new THREE.Vector3(p.x, 0.08, p.z), q0, isBike ? new THREE.Vector3(0.45, 0.7, 0.5) : new THREE.Vector3(1, 1, 1));
      carMesh.setMatrixAt(i, m4);
      carMesh.setColorAt(i, col.setHex(pal[i % pal.length]));
    });
    carMesh.count = cars.length;
    carMesh.castShadow = true;
    this.scene.add(carMesh);
  }

  _buildTreesAndClouds() {
    const inBuilding = (x, y) => BUILDINGS.some(([, bx, by, w, h]) => x > bx - 8 && x < bx + w + 8 && y > by - 8 && y < by + h + 8);
    const nearRoad = (x, y) => this.graph.edges.some(e => {
      const A = NODES[e.a], B = NODES[e.b];
      const dx = B[1] - A[1], dy = B[2] - A[2];
      const t = Math.max(0, Math.min(1, ((x - A[1]) * dx + (y - A[2]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - A[1] - t * dx, y - A[2] - t * dy) < 13;
    });

    const spots = [];
    this.graph.edges.filter(e => e.isAve).forEach(e => {
      const A = NODES[e.a], B = NODES[e.b];
      const dx = B[1] - A[1], dy = B[2] - A[2], L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      for (let d = 6; d < L - 4; d += 12) {
        [-1, 1].forEach(s => {
          const x = A[1] + (dx / L) * d + nx * s * 20;
          const y = A[2] + (dy / L) * d + ny * s * 20;
          if (!inBuilding(x, y)) spots.push([x, y, 1.25]);
        });
      }
    });

    // Ornamental trees beside Fountain Circle lawns
    [
      [392, 604, 0.90], [396, 594, 0.96], [418, 588, 1.05], [444, 582, 1.02],
      [428, 636, 0.96], [448, 632, 0.92],
      [388, 678, 0.86], [396, 672, 0.88], [418, 678, 0.92],
      [300, 566, 0.92], [282, 620, 0.95], [272, 642, 0.90], [305, 684, 0.86]
    ].forEach(([x, y, s]) => {
      if (!inBuilding(x, y) && !nearRoad(x, y)) spots.push([x, y, s]);
    });

    const zones = [
      [412, 800, 230, 110, 85], [105, 520, 170, 100, 10],
      [545, 560, 140, 140, 18], [60, 640, 40, 340, 14], [245, 200, 120, 80, 10]
    ];
    zones.forEach(([zx, zy, zw, zh, n]) => {
      let k = 0;
      for (let t = 0; t < n * 12 && k < n; t++) {
        const x = zx + this.rnd() * zw, y = zy + this.rnd() * zh;
        if (inBuilding(x, y) || nearRoad(x, y) || Math.hypot(x - 352, y - 630) < 36) continue;
        spots.push([x, y, 0.8 + this.rnd() * 0.75]); k++;
      }
    });

    const n = Math.max(1, spots.length);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 0.85, 6), this._stdM(0x5a3d26), n);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.68, 1), this._stdM(0xffffff, { roughness: 1 }), n);
    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), col = new THREE.Color();
    spots.forEach(([x, y, s], i) => {
      const p = this.to3D(x, y);
      m4.compose(new THREE.Vector3(p.x, 0.42 * s, p.z), q0, new THREE.Vector3(s, s, s));
      trunks.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(p.x, 1.15 * s, p.z), q0, new THREE.Vector3(s * 1.2, s * 0.95, s * 1.2));
      crowns.setMatrixAt(i, m4);
      col.setHSL(0.24 + this.rnd() * 0.08, 0.44 + this.rnd() * 0.22, 0.25 + this.rnd() * 0.14);
      crowns.setColorAt(i, col);
    });
    trunks.count = crowns.count = spots.length;
    trunks.castShadow = crowns.castShadow = true;
    this.scene.add(trunks, crowns);

    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    [[64, 70, 40], [38, 78, 30], [92, 78, 32], [64, 54, 30]].forEach(([x, y, r]) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.78)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    const tx = new THREE.CanvasTexture(cv);
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0.52, fog: false, depthWrite: false }));
      const a = this.rnd() * Math.PI * 2, r = 140 + this.rnd() * 140;
      s.position.set(Math.cos(a) * r, 78 + this.rnd() * 55, Math.sin(a) * r);
      s.scale.set(68 + this.rnd() * 55, 28 + this.rnd() * 18, 1);
      this.scene.add(s);
    }
  }

  _makePerson(shirtCol, scale = 1.0) {
    const g = new THREE.Group();
    const h = 0.22 * scale;
    const mS = this._stdM(shirtCol), mP = this._stdM(0x1f2a44), mK = this._stdM(0xe0b48c);
    this._mk(new THREE.BoxGeometry(h * 0.28, h * 0.34, h * 0.15), mS, 0, h * 0.62, 0, true, g);
    this._mk(new THREE.SphereGeometry(h * 0.09, 8, 8), mK, 0, h * 0.9, 0, true, g);
    const legL = this._mk(new THREE.BoxGeometry(h * 0.1, h * 0.44, h * 0.11), mP, -h * 0.07, h * 0.22, 0, true, g);
    const legR = this._mk(new THREE.BoxGeometry(h * 0.1, h * 0.44, h * 0.11), mP, h * 0.07, h * 0.22, 0, true, g);
    g.userData.anim = ph => {
      const a = Math.sin(ph) * 0.6;
      legL.rotation.x = a; legR.rotation.x = -a;
    };
    return g;
  }

  _buildCrowd() {
    const ids = Object.keys(NODES);
    const pal = [0xd62839, 0x2563eb, 0xf0c808, 0x0f766e, 0xf2f2f2, 0x7c3aed, 0xff6a1a];
    for (let i = 0; i < 38; i++) {
      const g = this._makePerson(pal[i % pal.length], 0.95 + this.rnd() * 0.15);
      this.scene.add(g);
      this.people.push({
        g, a: ids[this.rnd() * ids.length | 0], b: null, prev: null,
        t: 1, len: 1, sp: 0.13 + this.rnd() * 0.05, ph: this.rnd() * 6
      });
    }
  }

  _stepCrowd(dt) {
    this.people.forEach(c => {
      if (c.t >= 1) {
        c.a = c.b || c.a;
        let opts = this.graph.adj[c.a].filter(n => !this.graph.edges[n.edgeIdx].closed && n.to !== c.prev);
        if (!opts.length) opts = this.graph.adj[c.a].filter(n => !this.graph.edges[n.edgeIdx].closed);
        if (!opts.length) return;
        const pick = opts[Math.floor(this.rnd() * opts.length)];
        c.prev = c.a; c.b = pick.to; c.t = 0;
        c.A = this.to3D(NODES[c.a][1], NODES[c.a][2]);
        c.B = this.to3D(NODES[c.b][1], NODES[c.b][2]);
        c.len = Math.max(0.1, c.A.distanceTo(c.B));
      }
      c.t = Math.min(1, c.t + c.sp * dt / c.len);
      c.ph += dt * 7;
      const dx = c.B.x - c.A.x, dz = c.B.z - c.A.z;
      c.g.position.set(c.A.x + dx * c.t, 0.05, c.A.z + dz * c.t);
      c.g.rotation.y = Math.atan2(dx, dz);
      c.g.userData.anim(c.ph);
    });
  }

  _seg(a, b, w, col, y, op = 1) {
    const A = this.to3D(NODES[a][1], NODES[a][2]);
    const B = this.to3D(NODES[b][1], NODES[b][2]);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(A.distanceTo(B), 0.05, w),
      new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op })
    );
    m.position.set((A.x + B.x) / 2, y, (A.z + B.z) / 2);
    m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
    return m;
  }

  _pillSprite(text, bg, fg, border, fs, h, unit) {
    const m = document.createElement('canvas').getContext('2d');
    m.font = `700 ${fs}px Arial, sans-serif`;
    const w = Math.ceil(m.measureText(text).width) + 22;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.font = `700 ${fs}px Arial, sans-serif`;
    g.fillStyle = bg;
    const r = (h - 4) / 2;
    g.beginPath();
    g.moveTo(2 + r, 2); g.arcTo(w - 2, 2, w - 2, h - 2, r);
    g.arcTo(w - 2, h - 2, 2, h - 2, r); g.arcTo(2, h - 2, 2, 2, r);
    g.arcTo(2, 2, w - 2, 2, r); g.closePath(); g.fill();
    if (border) { g.strokeStyle = border; g.lineWidth = 2.5; g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 1);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), depthTest: false, transparent: true
    }));
    s.scale.set(unit * (w / h), unit, 1);
    s.renderOrder = 30;
    return s;
  }

  _badge(text, bg, size) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '700 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 64, 68);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), depthTest: false, transparent: true
    }));
    s.scale.set(size, size, 1);
    s.renderOrder = 40;
    return s;
  }

  _initOverlays() {
    this.gGraph = new THREE.Group();
    this.gRoute = new THREE.Group();
    this.gExp = new THREE.Group();
    this.gGO = new THREE.Group();
    this.gGO.visible = false;
    this.goBase = new THREE.Group();
    this.goDyn = new THREE.Group();
    this.gGO.add(this.goBase, this.goDyn);

    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 180).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf3f6f5 })
    );
    bg.position.y = -0.02;
    this.goBase.add(bg);
    const pts = [];
    for (let x = -70; x <= 70; x += 10) pts.push(new THREE.Vector3(x, -0.015, -85), new THREE.Vector3(x, -0.015, 85));
    for (let z = -80; z <= 80; z += 10) pts.push(new THREE.Vector3(-75, -0.015, z), new THREE.Vector3(75, -0.015, z));
    this.goBase.add(new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xdfe7e5 })
    ));

    this.gGraph.visible = false;
    this.scene.add(this.gGraph, this.gRoute, this.gExp, this.gGO);
    this.chevGeo = new THREE.ConeGeometry(0.15, 0.34, 3).rotateX(Math.PI / 2).scale(1, 0.3, 1);
    this.chevMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.rebuildGraphOverlay();
  }

  _initLiveBeacon() {
    this.gLive = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x0284c7 })
    );
    core.position.y = 0.55;
    this.liveRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.9, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    this.liveRing.position.y = 0.16;
    const tag = this._pillSprite('YOU', '#0284c7', '#ffffff', '#ffffff', 28, 42, 0.9);
    tag.position.y = 1.6;
    this.gLive.add(core, this.liveRing, tag);
    this.gLive.visible = false;
    this.scene.add(this.gLive);
  }

  setLiveBeacon(px, py, visible) {
    if (!visible) {
      this.gLive.visible = false;
      this.liveTarget = null;
      return;
    }
    const p = this.to3D(px, py);
    if (!this.gLive.visible || !this.liveTarget) {
      this.gLive.position.set(p.x, 0, p.z);
    }
    this.liveTarget = new THREE.Vector3(p.x, 0, p.z);
    this.gLive.visible = true;
  }

  rebuildGraphOverlay(showGoNames = true) {
    while (this.gGraph.children.length) this.gGraph.remove(this.gGraph.children[0]);
    while (this.goDyn.children.length) this.goDyn.remove(this.goDyn.children[0]);
    this.edgeMeshes = [];
    this.goNames = [];

    this.graph.edges.forEach(e => {
      const m = this._seg(e.a, e.b, e.closed ? 0.5 : 0.22, e.closed ? 0xdc2626 : 0x13a8c7, 0.1, e.closed ? 0.95 : 0.72);
      m.userData.edge = e.i;
      this.gGraph.add(m);
      this.edgeMeshes.push(m);

      const col = e.closed ? 0xdc2626 : (e.kind === 'f' ? 0x13a8c7 : 0x5d6b72);
      const gm = this._seg(e.a, e.b, e.closed ? 0.6 : 0.42, col, 0.02 + (e.i % 5) * 0.001);
      gm.userData.edge = e.i;
      this.goDyn.add(gm);
      const A = this.to3D(NODES[e.a][1], NODES[e.a][2]);
      const B = this.to3D(NODES[e.b][1], NODES[e.b][2]);
      const lbl = this._pillSprite(e.closed ? 'closed' : e.d + 'm', e.closed ? '#dc2626' : '#ffffff', e.closed ? '#fff' : '#0f2229', '#9fb0b5', 26, 40, 0.9);
      lbl.position.set((A.x + B.x) / 2, 0.22, (A.z + B.z) / 2);
      this.goDyn.add(lbl);
    });

    Object.keys(NODES).forEach(k => {
      const p = this.to3D(NODES[k][1], NODES[k][2]);
      const named = !!NODES[k][0];
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(named ? 0.3 : 0.16, 10, 8),
        new THREE.MeshBasicMaterial({ color: named ? 0xffffff : 0x13a8c7 })
      );
      dot.position.set(p.x, 0.22, p.z);
      this.gGraph.add(dot);

      const b = this._badge(String(this.graph.nodeNum[k]), named ? '#0f2229' : '#7d8f95', named ? 1.4 : 1.05);
      b.position.set(p.x, 0.3, p.z);
      this.goDyn.add(b);
      if (named) {
        const n = this._pillSprite(this.graph.nameOf(k), 'rgba(255,255,255,.92)', '#0f2229', null, 26, 40, 0.8);
        n.position.set(p.x + 0.9 + n.scale.x / 2, 0.25, p.z - 0.15);
        n.visible = showGoNames;
        this.goNames.push(n);
        this.goDyn.add(n);
      }
    });
  }

  drawRoutes(activeRoute, allRoutes, animateExp) {
    while (this.gRoute.children.length) this.gRoute.remove(this.gRoute.children[0]);
    while (this.gExp.children.length) this.gExp.remove(this.gExp.children[0]);
    this.walker = null;
    this.walkPath = [];
    this.routeAnim = { segs: [], len: 0, chev: null };
    if (!activeRoute) return;

    const ci = Math.max(0, allRoutes.indexOf(activeRoute));
    allRoutes.forEach((alt, idx) => {
      if (alt === activeRoute) return;
      for (let i = 0; i < alt.path.length - 1; i++) {
        this.gRoute.add(this._seg(alt.path[i], alt.path[i + 1], 0.26, this.routeColorsHex[idx] || 0x2563eb, 0.06 + idx * 0.002));
      }
    });

    for (let i = 0; i < activeRoute.path.length - 1; i++) {
      this.gRoute.add(this._seg(activeRoute.path[i], activeRoute.path[i + 1], 0.62, 0xffffff, 0.075));
      this.gRoute.add(this._seg(activeRoute.path[i], activeRoute.path[i + 1], 0.42, this.routeColorsHex[ci] || 0xff6a1a, 0.085));
    }

    [0, activeRoute.path.length - 1].forEach(idx => {
      const k = activeRoute.path[idx];
      const p = this.to3D(NODES[k][1], NODES[k][2]);
      const pin = this._badge(idx ? 'B' : 'A', idx ? '#dc2626' : '#0f766e', 1.35);
      pin.position.set(p.x, 1.55, p.z);
      this.gRoute.add(pin);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6),
        new THREE.MeshBasicMaterial({ color: idx ? 0xdc2626 : 0x0f766e })
      );
      pole.position.set(p.x, 0.62, p.z);
      this.gRoute.add(pole);
    });

    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < activeRoute.path.length - 1; i++) {
      const a = this.to3D(NODES[activeRoute.path[i]][1], NODES[activeRoute.path[i]][2]);
      const b = this.to3D(NODES[activeRoute.path[i + 1]][1], NODES[activeRoute.path[i + 1]][2]);
      a.y = b.y = 0.13;
      const len = a.distanceTo(b);
      segs.push({ a, b, len });
      totalLen += len;
    }
    const chev = new THREE.InstancedMesh(this.chevGeo, this.chevMat, 300);
    chev.count = Math.min(300, Math.floor(totalLen / 0.95));
    chev.frustumCulled = false;
    this.gRoute.add(chev);
    this.routeAnim = { segs, len: totalLen, chev };

    this.walker = this._makePerson(0xff6a1a, 1.65);
    this.gRoute.add(this.walker);
    this.walkPath = activeRoute.path.map(k => this.to3D(NODES[k][1], NODES[k][2]));
    this.walkT = 0;
    this.walkDist = 0;
    this.walkPause = 0;
    if (this.walkPath.length) {
      this.walker.position.copy(this.walkPath[0]);
      this.walker.position.y = 0.05;
    }

    activeRoute.visitedOrder.forEach((k, i) => {
      const p = this.to3D(NODES[k][1], NODES[k][2]);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.04, 20),
        new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.52 })
      );
      disc.position.set(p.x, 0.14, p.z);
      disc.visible = !animateExp;
      this.gExp.add(disc);
      if (animateExp) setTimeout(() => { disc.visible = true; }, i * 60);
    });

    this.flyToRoute(activeRoute);
  }

  setGraphOnly(on) {
    this.graphOnly = on;
    const keep = new Set([this.gGO, this.gRoute, this.gExp, this.gLive]);
    if (on) {
      this.scene.background = new THREE.Color(0xf3f6f5);
      this.scene.fog = null;
      this.hiddenForGO = [];
      this.scene.children.forEach(o => {
        if (!keep.has(o) && !o.isLight && o.visible) {
          o.visible = false;
          this.hiddenForGO.push(o);
        }
      });
      this.gGO.visible = true;
      this.tweenTo(new THREE.Vector3(0, 138, 0.01), new THREE.Vector3(0, 0, 0));
    } else {
      this.hiddenForGO.forEach(o => { o.visible = true; });
      this.hiddenForGO = [];
      this.scene.background = this.skyTex;
      this.scene.fog = new THREE.Fog(0xd2e3ed, 160, 350);
      this.gGO.visible = false;
      this.tweenTo(new THREE.Vector3(-5, 78, 108), new THREE.Vector3(0, 0, 8));
    }
  }

  setGoNamesVisible(on) { this.goNames.forEach(n => { n.visible = on; }); }
  setGraphVisible(on) { this.gGraph.visible = on; }
  setLabelsVisible(on) { this.labels.forEach(l => { l.visible = on; }); }
  setOfficialMapGround(on) {
    this.ground.material.map = on ? this.gTexMap : this.gTexReal;
    this.ground.material.needsUpdate = true;
  }

  tweenTo(pos, target) {
    this.camMode = 'aerial';
    this.tween = { t: 0, p0: this.cam.position.clone(), p1: pos, t0: this.ctl.target.clone(), t1: target };
  }

  flyToRoute(route) {
    const box = new THREE.Box3();
    route.path.forEach(k => box.expandByPoint(this.to3D(NODES[k][1], NODES[k][2])));
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const rad = Math.max(size.x, size.z, 14) * 0.5;
    if (this.graphOnly) {
      this.tweenTo(new THREE.Vector3(c.x, Math.max(40, rad * 2.6), c.z + 0.01), c);
    } else {
      this.tweenTo(new THREE.Vector3(c.x, Math.max(26, rad * 1.7), c.z + Math.max(18, rad * 1.15)), c);
    }
  }

  setCameraPreset(mode, instant = false) {
    this.camMode = mode;
    let p = new THREE.Vector3(-5, 78, 108);
    let t = new THREE.Vector3(0, 0, 8);
    if (mode === 'top') { p.set(0, 148, 1); t.set(0, 0, 0); }
    else if (mode === 'front') { const o = this.to3D(335, 705); p.set(o.x + 6, 2.5, o.z - 9); t.set(o.x - 0.5, 1.6, o.z); }
    else if (mode === 'gate') { const gp = this.to3D(420, 275); p.set(gp.x - 2.2, 2.7, gp.z + 12.2); t.set(gp.x, 2.5, gp.z - 0.5); }
    else if (mode === 'avenue') { const a = this.to3D(414, 320); p.set(a.x, 1.7, a.z); t.set(a.x - 0.6, 1.3, a.z + 22); }
    else if (mode === 'fountain') { const f = this.to3D(352, 630); p.set(f.x + 6, 4.5, f.z - 7); t.set(f.x, 0.8, f.z); }
    else if (mode === 'walk' && this.walker) {
      this.tween = null;
      const wp = this.walker.position;
      this.ctl.target.set(wp.x, 1, wp.z);
      this.cam.position.set(wp.x - 3.5, 5.5, wp.z + 8.5);
      return;
    }
    else if (mode === 'live' && this.gLive.visible) {
      this.tween = null;
      const lp = this.gLive.position;
      this.ctl.target.set(lp.x, 1, lp.z);
      this.cam.position.set(lp.x - 4, 8, lp.z + 10);
      return;
    }

    if (instant) { this.cam.position.copy(p); this.ctl.target.copy(t); }
    else { this.tweenTo(p, t); this.camMode = mode; }
  }

  _initPicking() {
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let downAt = null;
    this.renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
    this.renderer.domElement.addEventListener('pointerup', e => {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, this.cam);

      if (this.cb.isCloseMode && this.cb.isCloseMode()) {
        const hit = ray.intersectObjects(this.edgeMeshes)[0];
        if (hit && this.cb.onToggleEdge) this.cb.onToggleEdge(hit.object.userData.edge);
        return;
      }
      const hit = ray.intersectObjects(this.bMeshes.filter(m => m.visible))[0];
      if (hit && this.cb.onPickBuilding) this.cb.onPickBuilding(hit.object.userData.id);
    });
  }

  _resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  _startLoop() {
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const yAxis = new THREE.Vector3(0, 1, 0);
    let last = 0;

    const tick = () => {
      requestAnimationFrame(tick);
      const t = this.clock.getElapsedTime();
      const dt = Math.min(0.1, t - last);
      last = t;

      this._stepCrowd(dt);
      if (this.cb.onTick) this.cb.onTick(t, dt);

      this.jets.forEach(j => {
        const ph = j.userData.ph || 0;
        if (ph === 99) {
          j.scale.set(1 + Math.sin(t * 5) * 0.12, 1.0 + Math.sin(t * 4.2) * 0.18, 1 + Math.sin(t * 5) * 0.12);
        } else {
          j.scale.y = 0.96 + Math.sin(t * 4.5 + ph) * 0.08;
        }
      });
      if (this.waterRipples) {
        this.waterRipples.forEach(rp => {
          const p = (t * 0.35 + rp.userData.ph) % 1;
          const sc = 0.7 + p * 1.45;
          rp.scale.set(sc, sc, 1);
          rp.material.opacity = (1 - p) * 0.55;
        });
      }
      if (this.fountainMist) {
        this.fountainMist.forEach(d => {
          d.position.y = d.userData.baseY + Math.sin(t * 6 + d.userData.ph) * 0.11;
        });
      }
      if (this.water) this.water.rotation.y = t * 0.3;

      if (this.gLive.visible) {
        if (this.liveTarget) {
          this.gLive.position.lerp(this.liveTarget, Math.min(1, dt * 10));
        }
        const s = 1 + Math.sin(t * 4.5) * 0.35;
        this.liveRing.scale.set(s, s, 1);
        this.liveRing.material.opacity = 0.85 - (s - 0.65) * 0.8;
        if (this.camMode === 'live') {
          this.tween = null;
          const p = this.gLive.position, old = this.ctl.target.clone();
          this.ctl.target.lerp(new THREE.Vector3(p.x, 1, p.z), 0.14);
          this.cam.position.add(this.ctl.target.clone().sub(old));
        }
      }

      if (this.routeAnim.chev && this.routeAnim.len > 0) {
        const n = this.routeAnim.chev.count;
        const ph = (t * 0.85) % 0.95;
        for (let i = 0; i < n; i++) {
          let a = (i * 0.95 + ph) % this.routeAnim.len;
          let k = 0;
          while (k < this.routeAnim.segs.length - 1 && a > this.routeAnim.segs[k].len) {
            a -= this.routeAnim.segs[k].len; k++;
          }
          const sg = this.routeAnim.segs[k];
          v.lerpVectors(sg.a, sg.b, a / (sg.len || 1));
          q.setFromAxisAngle(yAxis, Math.atan2(sg.b.x - sg.a.x, sg.b.z - sg.a.z));
          mm.compose(v, q, one);
          this.routeAnim.chev.setMatrixAt(i, mm);
        }
        this.routeAnim.chev.instanceMatrix.needsUpdate = true;
      }

      // Smooth arc-length route walker that reaches exact destination B cleanly and pauses 1.5s
      if (this.walker && this.routeAnim.segs.length > 0 && this.routeAnim.len > 0) {
        const total = this.routeAnim.len;
        if (this.walkPause > 0) {
          this.walkPause -= dt;
          if (this.walkPause <= 0) this.walkDist = 0;
          this.walker.userData.anim(0);
        } else {
          const walkSpeed = Math.max(2.6, total / 14);
          this.walkDist += dt * walkSpeed;
          if (this.walkDist >= total) {
            this.walkDist = total;
            this.walkPause = 1.5;
          }
          let rem = this.walkDist;
          let k = 0;
          while (k < this.routeAnim.segs.length - 1 && rem > this.routeAnim.segs[k].len) {
            rem -= this.routeAnim.segs[k].len;
            k++;
          }
          const sg = this.routeAnim.segs[k];
          const frac = Math.max(0, Math.min(1, rem / (sg.len || 1)));
          this.walker.position.lerpVectors(sg.a, sg.b, frac);
          this.walker.position.y = 0.05;
          this.walker.rotation.y = Math.atan2(sg.b.x - sg.a.x, sg.b.z - sg.a.z);
          this.walker.userData.anim(this.walkDist * 4.5);
        }
        if (this.camMode === 'walk') {
          this.tween = null;
          const p = this.walker.position, old = this.ctl.target.clone();
          this.ctl.target.lerp(new THREE.Vector3(p.x, 1, p.z), 0.14);
          this.cam.position.add(this.ctl.target.clone().sub(old));
        }
      }

      if (this.tween) {
        this.tween.t = Math.min(1, this.tween.t + dt / 1.2);
        const e = this.tween.t * this.tween.t * (3 - 2 * this.tween.t);
        this.cam.position.lerpVectors(this.tween.p0, this.tween.p1, e);
        this.ctl.target.lerpVectors(this.tween.t0, this.tween.t1, e);
        if (this.tween.t >= 1) this.tween = null;
      }

      this.ctl.update();
      this.renderer.render(this.scene, this.cam);
    };
    tick();
  }
}
