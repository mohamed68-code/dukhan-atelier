/* دُخَان — مشهد ثلاثي الأبعاد حقيقي (WebGL / three.js)
   كل شيء هنا مرسوم بالكود: المجمرة (LatheGeometry)، النحاس، الدخان (شادر جزيئات)، الأرضية العاكسة.
   لا صور، لا فيديو، لا موديلات جاهزة. */
(function () {
  'use strict';

  var canvas = document.getElementById('scene');
  if (!canvas) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CDN = [
    'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js',
    'https://unpkg.com/three@0.149.0/build/three.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r149/three.min.js'
  ];

  function fail() { document.documentElement.classList.add('no-webgl'); }

  function loadThree(i) {
    if (window.THREE) return boot();
    if (i >= CDN.length) return fail();
    var s = document.createElement('script');
    s.src = CDN[i];
    s.async = true;
    s.onload = function () { window.THREE ? boot() : loadThree(i + 1); };
    s.onerror = function () { loadThree(i + 1); };
    document.head.appendChild(s);
  }

  function boot() {
    try { init(); } catch (err) { fail(); }
  }

  function init() {
    var THREE = window.THREE;
    var DPR = Math.min(window.devicePixelRatio || 1, 2);

    var renderer = new THREE.WebGLRenderer({
      canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(DPR);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06060a);
    scene.fog = new THREE.FogExp2(0x06060a, 0.085);

    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    camera.position.set(0, 1.52, 4.35);
    var look = new THREE.Vector3(0, 0.95, 0);
    camera.lookAt(look);

    /* ---------- بيئة انعكاس مولّدة بالكود (نافذة دافئة + ضوء بارد) ---------- */
    function envCanvas() {
      var c = document.createElement('canvas');
      c.width = 1024; c.height = 512;
      var g = c.getContext('2d');
      var lin = g.createLinearGradient(0, 0, 0, 512);
      lin.addColorStop(0.00, '#0d0d14');
      lin.addColorStop(0.42, '#191820');
      lin.addColorStop(0.53, '#3b2c14');
      lin.addColorStop(0.66, '#0b0b0e');
      lin.addColorStop(1.00, '#050506');
      g.fillStyle = lin; g.fillRect(0, 0, 1024, 512);

      var warm = g.createRadialGradient(742, 205, 6, 742, 205, 250);
      warm.addColorStop(0, 'rgba(255,220,150,0.98)');
      warm.addColorStop(0.45, 'rgba(255,190,110,0.35)');
      warm.addColorStop(1, 'rgba(255,190,110,0)');
      g.fillStyle = warm; g.fillRect(470, 0, 554, 470);

      var bar = g.createLinearGradient(700, 0, 790, 0);
      bar.addColorStop(0, 'rgba(255,236,196,0)');
      bar.addColorStop(0.5, 'rgba(255,236,196,0.85)');
      bar.addColorStop(1, 'rgba(255,236,196,0)');
      g.fillStyle = bar; g.fillRect(690, 120, 110, 240);

      var cool = g.createRadialGradient(232, 190, 6, 232, 190, 210);
      cool.addColorStop(0, 'rgba(120,170,255,0.55)');
      cool.addColorStop(1, 'rgba(120,170,255,0)');
      g.fillStyle = cool; g.fillRect(20, 0, 440, 420);

      var t = new THREE.CanvasTexture(c);
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.encoding = THREE.sRGBEncoding;
      return t;
    }

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(envCanvas());
    scene.environment = envRT.texture;

    /* ---------- المجمرة ---------- */
    var rig = new THREE.Group();
    rig.position.y = 0;
    scene.add(rig);

    var brass = new THREE.MeshStandardMaterial({
      color: 0xd2ab52, metalness: 1, roughness: 0.15, envMapIntensity: 2.0, side: THREE.DoubleSide
    });
    var brassDark = new THREE.MeshStandardMaterial({
      color: 0x7d5f1c, metalness: 1, roughness: 0.42, envMapIntensity: 1.1, side: THREE.DoubleSide
    });

    var profile = [
      [0.00, 0.000], [0.66, 0.000], [0.68, 0.045], [0.60, 0.085], [0.42, 0.125],
      [0.27, 0.215], [0.205, 0.40], [0.185, 0.60], [0.215, 0.705], [0.30, 0.745],
      [0.45, 0.795], [0.545, 0.885], [0.60, 1.005], [0.625, 1.075], [0.60, 1.095],
      [0.545, 1.06], [0.515, 1.005], [0.44, 0.925], [0.24, 0.885], [0.00, 0.872]
    ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });

    var body = new THREE.Mesh(new THREE.LatheGeometry(profile, 108), brass);
    rig.add(body);

    // صينية نحاس
    var tray = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.99, 0.045, 96), brassDark);
    tray.position.y = 0.022;
    rig.add(tray);
    var trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.018, 10, 96), brass);
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.03;
    rig.add(trayRim);

    // حلقة الفوهة + تاج
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.612, 0.021, 10, 96), brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.078;
    rig.add(rim);

    var crownGeo = new THREE.ConeGeometry(0.036, 0.17, 10);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      var spike = new THREE.Mesh(crownGeo, brass);
      spike.position.set(Math.cos(a) * 0.585, 1.145, Math.sin(a) * 0.585);
      spike.rotation.z = Math.cos(a) * -0.16;
      spike.rotation.x = Math.sin(a) * 0.16;
      rig.add(spike);
    }


    // جمرة متوهجة داخل الوعاء
    var emberMat = new THREE.MeshStandardMaterial({
      color: 0x2a0f04, emissive: 0xff5a12, emissiveIntensity: 2.6, roughness: 0.9, metalness: 0
    });
    var ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), emberMat);
    ember.position.y = 0.90;
    rig.add(ember);
    var emberLight = new THREE.PointLight(0xff6a1e, 2.6, 3.4, 2);
    emberLight.position.set(0, 0.95, 0);
    rig.add(emberLight);

    /* ---------- أرضية عاكسة + بركة ضوء ---------- */
    var floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 96),
      new THREE.MeshStandardMaterial({ color: 0x08080c, metalness: 0.94, roughness: 0.26, envMapIntensity: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    function glowTexture() {
      var c = document.createElement('canvas');
      c.width = c.height = 256;
      var g = c.getContext('2d');
      var rg = g.createRadialGradient(128, 128, 4, 128, 128, 128);
      rg.addColorStop(0, 'rgba(255,186,96,0.95)');
      rg.addColorStop(0.35, 'rgba(232,140,48,0.35)');
      rg.addColorStop(1, 'rgba(232,140,48,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }
    var glow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 6.4),
      new THREE.MeshBasicMaterial({
        map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending,
        depthWrite: false, opacity: 0.55
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.012;
    scene.add(glow);

    var mouthGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color: 0xffb066, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8
    }));
    mouthGlow.scale.set(1.75, 1.75, 1);
    mouthGlow.position.set(0, 1.03, 0);
    rig.add(mouthGlow);

    /* ---------- الدخان ---------- */
    var isSmall = window.innerWidth < 620;
    var COUNT = isSmall ? 1800 : 3400;

    var pos = new Float32Array(COUNT * 3);
    var seed = new Float32Array(COUNT);
    var speed = new Float32Array(COUNT);
    var size = new Float32Array(COUNT);

    for (var p = 0; p < COUNT; p++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = Math.pow(Math.random(), 0.7) * 0.26;
      pos[p * 3 + 0] = Math.cos(ang) * rad;
      pos[p * 3 + 1] = 0.96 + Math.random() * 0.09;
      pos[p * 3 + 2] = Math.sin(ang) * rad;
      seed[p] = Math.random();
      speed[p] = 0.55 + Math.random() * 0.85;
      size[p] = 10 + Math.random() * 22;
    }

    var smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    smokeGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    smokeGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

    var smokeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: DPR },
        uColorA: { value: new THREE.Color(0xffb066) },
        uColorB: { value: new THREE.Color(0x9aa0b4) }
      },
      vertexShader: [
        'attribute float aSeed;',
        'attribute float aSpeed;',
        'attribute float aSize;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'varying float vLife;',
        'void main(){',
        '  vec3 p = position;',
        '  float life = fract(uTime * aSpeed * 0.075 + aSeed);',
        '  vLife = life;',
        '  p.y += life * 2.6;',
        '  p.x += sin(uTime * 0.55 + aSeed * 41.0 + life * 7.0) * (0.06 + life * 0.62);',
        '  p.z += cos(uTime * 0.47 + aSeed * 23.0 + life * 6.0) * (0.06 + life * 0.5);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = aSize * (0.55 + life * 2.1) * uPixelRatio * (1.0 / max(-mv.z, 0.001)) * 3.4;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColorA;',
        'uniform vec3 uColorB;',
        'varying float vLife;',
        'void main(){',
        '  vec2 c = gl_PointCoord - 0.5;',
        '  float d = length(c);',
        '  float alpha = smoothstep(0.5, 0.0, d);',
        '  alpha *= smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife));',
        '  vec3 col = mix(uColorA, uColorB, smoothstep(0.05, 0.75, vLife));',
        '  if (alpha <= 0.001) discard;',
        '  gl_FragColor = vec4(col, alpha * 0.15);',
        '}'
      ].join('\n'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var smoke = new THREE.Points(smokeGeo, smokeMat);
    smoke.frustumCulled = false;
    scene.add(smoke);

    // شرارات صغيرة صاعدة
    var sparkCount = isSmall ? 60 : 120;
    var sp = new Float32Array(sparkCount * 3);
    var spSeed = new Float32Array(sparkCount);
    for (var s = 0; s < sparkCount; s++) {
      var sa = Math.random() * Math.PI * 2;
      var sr = Math.random() * 0.24;
      sp[s * 3] = Math.cos(sa) * sr;
      sp[s * 3 + 1] = 1.0 + Math.random() * 0.1;
      sp[s * 3 + 2] = Math.sin(sa) * sr;
      spSeed[s] = Math.random();
    }
    var sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(spSeed, 1));
    var sparkMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: DPR } },
      vertexShader: [
        'attribute float aSeed;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'varying float vA;',
        'void main(){',
        '  vec3 p = position;',
        '  float life = fract(uTime * 0.11 + aSeed * 3.7);',
        '  p.y += life * 2.6;',
        '  p.x += sin(uTime * 1.6 + aSeed * 30.0) * 0.18 * life;',
        '  p.z += cos(uTime * 1.4 + aSeed * 19.0) * 0.16 * life;',
        '  vA = (1.0 - life) * smoothstep(0.0, 0.08, life);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = (2.2 + aSeed * 2.4) * uPixelRatio * (1.0 / max(-mv.z, 0.001)) * 3.2;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vA;',
        'void main(){',
        '  vec2 c = gl_PointCoord - 0.5;',
        '  float a = smoothstep(0.5, 0.05, length(c)) * vA;',
        '  if (a <= 0.002) discard;',
        '  gl_FragColor = vec4(1.0, 0.72, 0.38, a * 0.85);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    scene.add(sparks);

    /* ---------- إضاءة ---------- */
    scene.add(new THREE.AmbientLight(0x2a2118, 0.85));

    var rim = new THREE.DirectionalLight(0xffd6a8, 2.6);
    rim.position.set(-1.4, 2.6, -3.4);
    scene.add(rim);

    var key = new THREE.DirectionalLight(0xffd9a0, 2.1);
    key.position.set(2.6, 4.6, 3.1);
    scene.add(key);

    var top = new THREE.SpotLight(0xffcf8a, 16, 9, 0.62, 0.55, 1.4);
    top.position.set(0.2, 3.6, 1.1);
    top.target.position.set(0, 0.9, 0);
    scene.add(top); scene.add(top.target);

    var back = new THREE.PointLight(0xff8a2a, 5.5, 8, 2);
    back.position.set(-1.7, 1.35, -1.9);
    scene.add(back);

    var cool = new THREE.PointLight(0x6f9bff, 2.6, 9, 2);
    cool.position.set(2.4, 1.9, -0.8);
    scene.add(cool);

    /* ---------- قياس/تخطيط ---------- */
    var heroEl = document.getElementById('hero');
    function layout() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      var aspect = w / h;
      camera.aspect = aspect;
      camera.fov = w < 560 ? 46 : (w < 900 ? 38 : 34);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      rig.position.y = w < 560 ? 0.46 : 0.0;
      rig.position.x = 0;
      rig.scale.setScalar(w < 560 ? 0.8 : 1);
      smokeMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      sparkMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    }
    layout();
    window.addEventListener('resize', function () {
      layout();
      if (reduceMotion) render();
    });

    /* ---------- مؤشر + تمرير ---------- */
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', function (e) {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    var scrollP = 0;
    function readScroll() {
      var h = heroEl ? heroEl.offsetHeight : window.innerHeight;
      scrollP = Math.min(Math.max(window.scrollY / (h || 1), 0), 1);
    }
    readScroll();
    window.addEventListener('scroll', readScroll, { passive: true });

    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0 }).observe(canvas);
    }

    /* ---------- الحلقة ---------- */
    var clock = new THREE.Clock();
    var t = 0;

    function render() {
      renderer.render(scene, camera);
    }

    function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      var dt = Math.min(clock.getDelta(), 0.05);
      t += dt;

      pointer.x += (pointer.tx - pointer.x) * Math.min(dt * 3.2, 1);
      pointer.y += (pointer.ty - pointer.y) * Math.min(dt * 3.2, 1);

      smokeMat.uniforms.uTime.value = t;
      sparkMat.uniforms.uTime.value = t;

      rig.rotation.y = t * 0.115 + pointer.x * 0.22 + scrollP * 0.6;
      rig.rotation.z = Math.sin(t * 0.35) * 0.006;

      emberMat.emissiveIntensity = 2.2 + Math.sin(t * 3.1) * 0.55 + Math.sin(t * 7.7) * 0.2;
      emberLight.intensity = 2.3 + Math.sin(t * 3.1) * 0.5;

      camera.position.x = pointer.x * 0.3;
      camera.position.y = 1.52 + scrollP * 0.55 - pointer.y * 0.1;
      camera.position.z = 4.35 - scrollP * 1.15;
      look.y = 0.95 + scrollP * 0.12;
      camera.lookAt(look);

      render();
    }

    if (reduceMotion) {
      render();
      window.addEventListener('scroll', render, { passive: true });
    } else {
      frame();
    }
  }

  loadThree(0);
})();
