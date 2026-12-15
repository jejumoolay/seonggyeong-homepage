/* 성경철강농자재 — 첫 화면 3D 비닐하우스 장면 (Three.js r159, classic build) */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  var canvas = document.getElementById('hero3d');
  if (!hero || !canvas || typeof THREE === 'undefined') { if (hero) hero.classList.add('no3d'); return; }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { hero.classList.add('no3d'); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x3a6344, 24, 75);

  var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);

  /* ---------- 환경광 (금속 반사용) ---------- */
  (function buildEnv() {
    var env = new THREE.Scene();
    var room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x5b6b62, side: THREE.BackSide }));
    env.add(room);
    function panel(w, h, x, y, z, ry, c, k) {
      var m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
      var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z); p.rotation.y = ry || 0; p.lookAt(0, 0, 0);
      env.add(p);
    }
    panel(14, 3, 0, 5.8, 0, 0, 0xdfeeff, 3.2);     // 하늘
    panel(6, 6, 9.5, 2, -3, 0, 0xffd29a, 5);        // 노을 쪽 햇빛
    panel(5, 4, -9.5, 1, 4, 0, 0xffffff, 1.6);
    var pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();
  })();

  /* ---------- 조명 ---------- */
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a3d2c, 0.7));
  var sun = new THREE.DirectionalLight(0xffd6a0, 2.4);
  sun.position.set(9, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 40;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  /* ---------- 재질 ---------- */
  var steel = new THREE.MeshStandardMaterial({ color: 0xdfe5e8, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.2 });
  var steelDark = new THREE.MeshStandardMaterial({ color: 0xaeb7bb, metalness: 0.85, roughness: 0.4 });
  var filmMat = new THREE.MeshStandardMaterial({
    color: 0xf3f8f5, metalness: 0, roughness: 0.15, transparent: true, opacity: 0,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6
  });
  var soilMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  var plantMat = new THREE.MeshStandardMaterial({ color: 0x6fae4f, roughness: 0.7 });
  var groundMat = new THREE.MeshStandardMaterial({ color: 0x2b4a35, roughness: 1 });

  /* ---------- 땅 ---------- */
  var ground = new THREE.Mesh(new THREE.CircleGeometry(260, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- 하우스 단면 (아치) ---------- */
  var SPAN = 7, HALF = SPAN / 2, LEG = 1.5, RISE = 1.7, N = 10, GAP = 1.15;
  var LEN = (N - 1) * GAP;

  function profilePoint(t) { // t: 0(왼쪽 땅) → 1(오른쪽 땅)
    var legLen = LEG, arcLen = Math.PI * (HALF + RISE) / 2, total = legLen * 2 + arcLen;
    var d = t * total;
    if (d <= legLen) return new THREE.Vector2(-HALF, d);
    if (d >= legLen + arcLen) return new THREE.Vector2(HALF, legLen - (d - legLen - arcLen));
    var a = Math.PI - ((d - legLen) / arcLen) * Math.PI;
    return new THREE.Vector2(HALF * Math.cos(a), LEG + RISE * Math.sin(a));
  }
  var profile = [];
  for (var i = 0; i <= 60; i++) profile.push(profilePoint(i / 60));

  var archCurve = new THREE.CatmullRomCurve3(profile.map(function (p) { return new THREE.Vector3(p.x, p.y, 0); }), false, 'centripetal');
  var archGeo = new THREE.TubeGeometry(archCurve, 120, 0.05, 8, false);

  function arcPoint(a) { return new THREE.Vector3(HALF * Math.cos(a), LEG + RISE * Math.sin(a), 0); }

  function buildHouse(opts) {
    var g = new THREE.Group();
    var parts = { arches: [], purlins: [], film: null, plants: null, beds: [] };

    // 아치 파이프
    for (var i = 0; i < N; i++) {
      var holder = new THREE.Group();
      holder.position.z = -LEN / 2 + i * GAP;
      var m = new THREE.Mesh(archGeo, steel);
      m.castShadow = true;
      holder.add(m);
      g.add(holder);
      parts.arches.push(holder);
    }

    // 도리 (길이 방향 파이프)
    var purlinGeo = new THREE.CylinderGeometry(0.04, 0.04, LEN + 0.6, 8);
    purlinGeo.rotateX(Math.PI / 2);
    var spots = [arcPoint(Math.PI / 2), arcPoint(Math.PI / 4), arcPoint(3 * Math.PI / 4),
                 new THREE.Vector3(-HALF, LEG, 0), new THREE.Vector3(HALF, LEG, 0),
                 new THREE.Vector3(-HALF, 0.35, 0), new THREE.Vector3(HALF, 0.35, 0)];
    spots.forEach(function (p) {
      var holder = new THREE.Group();
      holder.position.copy(p);
      var m = new THREE.Mesh(purlinGeo, steelDark);
      m.castShadow = true;
      holder.add(m);
      g.add(holder);
      parts.purlins.push(holder);
    });

    // 앞쪽 출입문 프레임
    var postGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.3, 8);
    [-0.75, 0.75].forEach(function (x) {
      var post = new THREE.Mesh(postGeo, steelDark);
      post.position.set(x, 1.15, LEN / 2);
      post.castShadow = true;
      g.add(post); parts.purlins.push(post);
    });
    var header = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 8), steelDark);
    header.rotation.z = Math.PI / 2; header.position.set(0, 2.3, LEN / 2);
    g.add(header); parts.purlins.push(header);

    // 비닐 (단면을 길이 방향으로 늘인 리본)
    var segZ = 24, cols = profile.length;
    var pos = [], idx = [], uv = [];
    for (var zi = 0; zi <= segZ; zi++) {
      var z = -LEN / 2 - 0.25 + (LEN + 0.5) * zi / segZ;
      for (var c = 0; c < cols; c++) {
        var p = profile[c];
        var sag = Math.sin((zi / segZ) * Math.PI * (N - 1)) * 0.03; // 파이프 사이 살짝 처진 비닐
        pos.push(p.x * (1 + 0.012), p.y + 0.06 - Math.abs(sag), z);
        uv.push(c / (cols - 1), zi / segZ);
      }
    }
    for (zi = 0; zi < segZ; zi++) for (c = 0; c < cols - 1; c++) {
      var a = zi * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    var filmGeo = new THREE.BufferGeometry();
    filmGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    filmGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    filmGeo.setIndex(idx);
    filmGeo.computeVertexNormals();
    var film = new THREE.Mesh(filmGeo, opts.solidFilm ? filmMat.clone() : filmMat);
    film.renderOrder = 2;
    g.add(film);
    parts.film = film;

    // 이랑과 작물
    if (opts.crops) {
      var bedGeo = new THREE.BoxGeometry(1.1, 0.18, LEN - 0.6);
      [-2.1, 0, 2.1].forEach(function (x) {
        var bed = new THREE.Mesh(bedGeo, soilMat);
        bed.position.set(x, 0.09, 0); bed.receiveShadow = true;
        bed.scale.y = 0.001;
        g.add(bed); parts.beds.push(bed);
      });
      var plantGeo = new THREE.IcosahedronGeometry(0.2, 0);
      var count = 3 * 2 * 16;
      var plants = new THREE.InstancedMesh(plantGeo, plantMat, count);
      plants.castShadow = true;
      var k = 0, mtx = new THREE.Matrix4();
      [-2.1, 0, 2.1].forEach(function (x) {
        [-0.28, 0.28].forEach(function (dx) {
          for (var j = 0; j < 16; j++) {
            var zz = -LEN / 2 + 0.6 + j * ((LEN - 1.2) / 15);
            mtx.makeScale(0.001, 0.001, 0.001).setPosition(x + dx, 0.3, zz);
            plants.setMatrixAt(k, mtx);
            plants.userData['p' + k] = [x + dx, zz, 0.75 + Math.random() * 0.5, Math.random()];
            k++;
          }
        });
      });
      g.add(plants);
      parts.plants = plants;
      parts.plantCount = count;
    }
    return { group: g, parts: parts };
  }

  var main = buildHouse({ crops: true });
  scene.add(main.group);

  // 뒤쪽 다른 하우스들 (깊이감)
  var backs = [];
  [[-10.5, -9, 0.25], [10, -12, -0.15], [0.5, -22, 0.1]].forEach(function (cfg) {
    var h = buildHouse({ crops: false, solidFilm: true });
    h.group.position.set(cfg[0], 0, cfg[1]);
    h.group.rotation.y = cfg[2];
    h.parts.film.material.opacity = 0.32;
    scene.add(h.group);
    backs.push(h);
  });

  /* ---------- 떠다니는 빛 입자 ---------- */
  var PCOUNT = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(PCOUNT * 3), pspeed = [];
  for (i = 0; i < PCOUNT; i++) {
    pp[i * 3] = (Math.random() - 0.5) * 34;
    pp[i * 3 + 1] = Math.random() * 9;
    pp[i * 3 + 2] = (Math.random() - 0.5) * 30;
    pspeed.push(0.15 + Math.random() * 0.35);
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  var dots = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe3a3, size: 0.07, transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(dots);

  /* ---------- 크기 / 시점 ---------- */
  var W = 1, H = 1, isWide = true;
  function resize() {
    var r = hero.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    isWide = W > 960;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // 넓은 화면: 하우스를 오른쪽으로, 좁은 화면: 아래쪽으로
    if (isWide) camera.setViewOffset(W, H, -W * 0.2, 0, W, H);
    else camera.setViewOffset(W, H, 0, -H * 0.2, W, H);
    camera.fov = isWide ? 34 : 46;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- 입력 (마우스 / 스크롤) ---------- */
  var mx = 0, my = 0, tmx = 0, tmy = 0, scrollP = 0;
  window.addEventListener('pointermove', function (e) {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('scroll', function () {
    scrollP = Math.min(1, Math.max(0, window.scrollY / (H || 1)));
  }, { passive: true });

  /* ---------- 조립 애니메이션 ---------- */
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOutBack(x) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  var mtx2 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  function applyBuild(t) {
    var P = main.parts;
    P.arches.forEach(function (h, i) {
      var k = clamp01((t - 0.25 - i * 0.12) / 0.7);
      var s = k <= 0 ? 0.0001 : easeOutBack(k);
      h.scale.set(1, s, 1);
      h.visible = k > 0;
    });
    P.purlins.forEach(function (h, i) {
      var k = clamp01((t - 1.7 - i * 0.07) / 0.6);
      var s = easeOutCubic(k);
      h.visible = k > 0;
      if (h.isGroup) h.scale.set(1, 1, Math.max(0.0001, s));
      else h.scale.set(Math.max(0.0001, s), Math.max(0.0001, s), Math.max(0.0001, s));
    });
    P.film.material.opacity = 0.3 * easeOutCubic(clamp01((t - 2.6) / 1.0));
    P.beds.forEach(function (b, i) { b.scale.y = Math.max(0.001, easeOutCubic(clamp01((t - 2.4 - i * 0.12) / 0.5))); });
    if (P.plants) {
      for (var k2 = 0; k2 < P.plantCount; k2++) {
        var d = P.plants.userData['p' + k2];
        var kk = clamp01((t - 3.0 - d[3] * 0.8) / 0.5);
        var s2 = kk <= 0 ? 0.001 : easeOutBack(kk) * d[2];
        pv.set(d[0], 0.18 + 0.2 * s2, d[1]);
        sv.set(s2, s2 * 1.15, s2);
        mtx2.compose(pv, q, sv);
        P.plants.setMatrixAt(k2, mtx2);
      }
      P.plants.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---------- 렌더 루프 ---------- */
  var clock = new THREE.Clock(), running = true, buildT = reduceMotion ? 10 : 0, elapsed = 0;
  var target = new THREE.Vector3(0, 1.3, 0);

  function frame() {
    if (!running) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    if (buildT < 10) { buildT += dt; applyBuild(buildT); }

    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    var motion = reduceMotion ? 0 : 1;
    var ang = 0.72 + motion * (Math.sin(elapsed * 0.12) * 0.35 + mx * 0.28 + scrollP * 0.6);
    var rad = (isWide ? 19 : 26) - scrollP * 3;
    var camY = 6.2 + motion * (-my * 1.2 - scrollP * 2.2);
    camera.position.set(Math.sin(ang) * rad, camY, Math.cos(ang) * rad);
    camera.lookAt(target);

    if (motion) {
      var arr = pg.attributes.position.array;
      for (var i = 0; i < PCOUNT; i++) {
        arr[i * 3 + 1] += pspeed[i] * dt * 0.4;
        arr[i * 3] += Math.sin(elapsed * 0.6 + i) * dt * 0.08;
        if (arr[i * 3 + 1] > 9) arr[i * 3 + 1] = 0;
      }
      pg.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  // 화면에 안 보일 때는 멈춰서 배터리 절약
  var visible = true;
  function setRunning() {
    var should = visible && !document.hidden;
    if (should && !running) { running = true; clock.getDelta(); requestAnimationFrame(frame); }
    else if (!should) running = false;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; setRunning(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', setRunning);

  applyBuild(buildT);
  hero.classList.add('has3d');
  requestAnimationFrame(frame);
})();
