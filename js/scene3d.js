/**
 * Worldwide Cyber / Hacker Network 3D WebGL Engine (Three.js r147)
 * Features a rotating 3D network globe with regional server nodes,
 * great-circle cyber links, racing data packets, radar orbit rings,
 * raycasted domain beacons, drag-to-spin physics, and a 2D-canvas 3D fallback.
 */
(function (global) {
  'use strict';

  var CYBER_PALETTE = {
    primary: 0x8b7dff,
    secondary: 0xff4da6,
    accent: 0x00f5d4,
    grid: 0x2c2463,
    coreDark: 0x080711,
    particleOpacity: 0.8
  };

  // Approximate global cyber hub coordinates [lat, lon, isPrimaryHub]
  var GLOBAL_HUBS = [
    [23.8, 90.4, true],   // Dhaka / Bangladesh
    [1.3, 103.8, false],  // Singapore
    [35.7, 139.7, true],  // Tokyo
    [37.6, 127.0, false], // Seoul
    [22.3, 114.2, false], // Hong Kong
    [19.1, 72.9, false],  // Mumbai
    [25.2, 55.3, false],  // Dubai
    [51.5, -0.1, true],   // London
    [50.1, 8.7, false],   // Frankfurt
    [52.4, 4.9, false],   // Amsterdam
    [48.9, 2.3, false],   // Paris
    [59.3, 18.1, false],  // Stockholm
    [40.7, -74.0, true],  // New York
    [37.8, -122.4, true], // San Francisco
    [39.0, -77.5, false], // Virginia
    [43.7, -79.4, false], // Toronto
    [-23.5, -46.6, true], // Sao Paulo
    [-34.6, -58.4, false],// Buenos Aires
    [19.4, -99.1, false], // Mexico City
    [-33.9, 151.2, true], // Sydney
    [-36.8, 174.8, false],// Auckland
    [30.0, 31.2, false],  // Cairo
    [-26.2, 28.0, false], // Johannesburg
    [6.5, 3.4, false],    // Lagos
    [55.8, 37.6, false],  // Moscow
    [41.0, 29.0, false]   // Istanbul
  ];

  var NETWORK_ROUTES = [
    [0, 1], [0, 5], [0, 6], [0, 4], [1, 2], [1, 19],
    [2, 3], [2, 13], [3, 4], [4, 5], [5, 6], [6, 7],
    [6, 21], [7, 8], [7, 9], [7, 12], [8, 10], [8, 11],
    [8, 25], [9, 14], [10, 16], [11, 24], [12, 13], [12, 14],
    [12, 15], [12, 16], [13, 18], [13, 19], [16, 17], [18, 14],
    [19, 20], [21, 23], [22, 23], [22, 6], [24, 25], [25, 0]
  ];

  function latLonToVec3(lat, lon, radius) {
    var phi = (90 - lat) * (Math.PI / 180);
    var theta = (lon + 180) * (Math.PI / 180);
    return [
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    ];
  }

  function hasWebGL() {
    try {
      var probe = document.createElement('canvas');
      return !!(
        global.WebGLRenderingContext &&
        (probe.getContext('webgl') || probe.getContext('experimental-webgl'))
      );
    } catch (err) {
      return false;
    }
  }

  function createPortfolio3D(config) {
    var canvas = config.canvas;
    var overlay = config.overlay;
    var hitbox = config.hitbox;
    var beaconsData = config.beacons || [];
    var onBeaconSelect = config.onBeaconSelect || function () {};

    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var nav = global.navigator || {};
    var mobileViewport =
      global.matchMedia &&
      (global.matchMedia('(max-width: 760px)').matches ||
        global.matchMedia('(pointer: coarse)').matches);
    var isLowPowerDevice = Boolean(
      mobileViewport ||
        (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
        (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) ||
        (nav.connection && nav.connection.saveData)
    );
    var initialMotionScale = prefersReduced ? 0.25 : isLowPowerDevice ? 0.7 : 1;
    var initialParticleDensity = isLowPowerDevice ? 0.7 : 1;
    var minimumFrameInterval =
      isLowPowerDevice || prefersReduced ? 1000 / 30 : 0;

    var state = {
      motionScale: initialMotionScale,
      particleDensity: initialParticleDensity,
      wireframe: false,
      autoRotate: !prefersReduced,
      activeBeaconId: null,
      scrollProgress: 0,
      pointerX: 0,
      pointerY: 0,
      rotX: 0.28,
      rotY: -1.45,
      targetRotX: 0.28,
      targetRotY: -1.45,
      dragging: false,
      dragStartX: 0,
      dragStartY: 0,
      dragMoved: false,
      pulseStrength: 0,
      pulseRadius: 0.8
    };

    function startAnimationLoop(drawFrame) {
      var frameId = null;
      var lastFrameTime = 0;

      function scheduleFrame() {
        if (frameId === null && !document.hidden) {
          frameId = global.requestAnimationFrame(runFrame);
        }
      }

      function runFrame(timestamp) {
        frameId = null;
        if (document.hidden) return;

        if (!minimumFrameInterval || timestamp - lastFrameTime >= minimumFrameInterval) {
          lastFrameTime = timestamp;
          drawFrame();
        }
        scheduleFrame();
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (frameId !== null) global.cancelAnimationFrame(frameId);
          frameId = null;
        } else {
          lastFrameTime = 0;
          scheduleFrame();
        }
      });

      scheduleFrame();
    }

    function bindSharedInteractions(hitTestFn) {
      global.addEventListener(
        'mousemove',
        function (e) {
          state.pointerX = (e.clientX / Math.max(1, global.innerWidth)) * 2 - 1;
          state.pointerY = -(e.clientY / Math.max(1, global.innerHeight)) * 2 + 1;
          if (state.dragging) {
            var dx = e.clientX - state.dragStartX;
            var dy = e.clientY - state.dragStartY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
              state.dragMoved = true;
            }
            state.targetRotY += dx * 0.008;
            state.targetRotX = Math.max(-1.0, Math.min(1.0, state.targetRotX + dy * 0.006));
            state.dragStartX = e.clientX;
            state.dragStartY = e.clientY;
          }
        },
        { passive: true }
      );

      global.addEventListener('mouseup', function () {
        state.dragging = false;
      });

      if (hitbox) {
        hitbox.addEventListener('mousedown', function (e) {
          state.dragging = true;
          state.dragMoved = false;
          state.dragStartX = e.clientX;
          state.dragStartY = e.clientY;
        });

        hitbox.addEventListener('click', function (e) {
          if (state.dragMoved) return;
          if (hitTestFn) {
            hitTestFn(e.clientX, e.clientY);
          }
        });

        hitbox.addEventListener(
          'touchstart',
          function (e) {
            if (e.touches.length === 1) {
              state.dragging = true;
              state.dragMoved = false;
              state.dragStartX = e.touches[0].clientX;
              state.dragStartY = e.touches[0].clientY;
            }
          },
          { passive: true }
        );

        hitbox.addEventListener(
          'touchmove',
          function (e) {
            if (state.dragging && e.touches.length === 1) {
              var dx = e.touches[0].clientX - state.dragStartX;
              var dy = e.touches[0].clientY - state.dragStartY;
              state.targetRotY += dx * 0.009;
              state.targetRotX = Math.max(-1.0, Math.min(1.0, state.targetRotX + dy * 0.007));
              state.dragStartX = e.touches[0].clientX;
              state.dragStartY = e.touches[0].clientY;
            }
          },
          { passive: true }
        );

        hitbox.addEventListener('touchend', function () {
          state.dragging = false;
        });
      }

      global.addEventListener(
        'scroll',
        function () {
          var maxScroll = Math.max(1, document.documentElement.scrollHeight - global.innerHeight);
          state.scrollProgress = Math.max(0, Math.min(1, global.scrollY / maxScroll));
        },
        { passive: true }
      );
    }

    if (global.THREE && hasWebGL()) {
      try {
        return initThreeWebGL();
      } catch (err) {
        var replacement = canvas.cloneNode(false);
        canvas.parentNode.replaceChild(replacement, canvas);
        canvas = replacement;
      }
    }

    return initCanvas2DFallback();

    /* ----------------------------------------------------------------------
       THREE.JS WORLDWIDE HACKER NETWORK ENGINE
       ---------------------------------------------------------------------- */
    function initThreeWebGL() {
      var THREE = global.THREE;
      var renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isLowPowerDevice,
        alpha: true,
        powerPreference: isLowPowerDevice ? 'low-power' : 'high-performance'
      });
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, isLowPowerDevice ? 1.5 : 2));
      renderer.setSize(global.innerWidth, global.innerHeight);

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(
        48,
        global.innerWidth / Math.max(1, global.innerHeight),
        0.1,
        120
      );
      camera.position.set(0, 0.35, 9.2);

      // Lighting
      var ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
      scene.add(ambientLight);

      var keyLight = new THREE.PointLight(CYBER_PALETTE.primary, 2.1, 34);
      keyLight.position.set(5, 5, 6);
      scene.add(keyLight);

      var rimLight = new THREE.PointLight(CYBER_PALETTE.secondary, 1.7, 32);
      rimLight.position.set(-5, -3, 4);
      scene.add(rimLight);

      var worldGroup = new THREE.Group();
      scene.add(worldGroup);

      // Globe Assembly
      var globeGroup = new THREE.Group();
      worldGroup.add(globeGroup);

      var GLOBE_RADIUS = 1.98;

      // 1. Dark inner occluder sphere so front cyber arcs read sharply
      var coreGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 0.96, 28, 20);
      var coreMat = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.coreDark,
        transparent: true,
        opacity: 0.78,
        wireframe: false
      });
      var coreMesh = new THREE.Mesh(coreGeo, coreMat);
      globeGroup.add(coreMesh);

      // 2. Global Latitude/Longitude Wireframe Mesh
      var cageGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 24, 16);
      var cageMat = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.grid,
        wireframe: true,
        transparent: true,
        opacity: 0.48
      });
      var cageMesh = new THREE.Mesh(cageGeo, cageMat);
      globeGroup.add(cageMesh);

      // 3. Outer Dotted Cyber Sphere Shell (Fibonacci lattice points)
      var SHELL_POINTS = 720;
      var shellPositions = new Float32Array(SHELL_POINTS * 3);
      var goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (var sp = 0; sp < SHELL_POINTS; sp++) {
        var y = 1 - (sp / (SHELL_POINTS - 1)) * 2;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var theta = goldenAngle * sp;
        var pr = GLOBE_RADIUS * 1.005;
        shellPositions[sp * 3] = Math.cos(theta) * r * pr;
        shellPositions[sp * 3 + 1] = y * pr;
        shellPositions[sp * 3 + 2] = Math.sin(theta) * r * pr;
      }
      var shellGeo = new THREE.BufferGeometry();
      shellGeo.setAttribute('position', new THREE.BufferAttribute(shellPositions, 3));
      var shellMat = new THREE.PointsMaterial({
        color: CYBER_PALETTE.primary,
        size: 0.042,
        transparent: true,
        opacity: 0.56
      });
      var shellPoints = new THREE.Points(shellGeo, shellMat);
      globeGroup.add(shellPoints);

      // 4. Global Hub Nodes (City / Server Endpoints)
      var hubVectors = [];
      var hubSpikes = [];
      var nodeGeo = new THREE.OctahedronGeometry(0.055, 0);
      var primaryNodeMat = new THREE.MeshBasicMaterial({ color: CYBER_PALETTE.accent });
      var secondaryNodeMat = new THREE.MeshBasicMaterial({ color: CYBER_PALETTE.secondary });

      GLOBAL_HUBS.forEach(function (hub, idx) {
        var posArr = latLonToVec3(hub[0], hub[1], GLOBE_RADIUS * 1.015);
        var vec = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
        hubVectors.push(vec);

        var nodeMesh = new THREE.Mesh(nodeGeo, hub[2] ? primaryNodeMat : secondaryNodeMat);
        nodeMesh.position.copy(vec);
        if (idx === 0) nodeMesh.scale.setScalar(1.45); // Highlight Dhaka/BD hub
        globeGroup.add(nodeMesh);

        // Vertical cyber signal beam from hub outward
        var outerVec = vec.clone().multiplyScalar(hub[2] ? 1.13 : 1.08);
        var spikeGeo = new THREE.BufferGeometry().setFromPoints([vec, outerVec]);
        var spikeMat = new THREE.LineBasicMaterial({
          color: hub[2] ? CYBER_PALETTE.accent : CYBER_PALETTE.primary,
          transparent: true,
          opacity: 0.65
        });
        var spike = new THREE.Line(spikeGeo, spikeMat);
        globeGroup.add(spike);
        hubSpikes.push(nodeMesh);
      });

      // 5. Great-Circle Cyber Arcs + Precomputed Path Samples for Racing Packets
      var ARC_SEGMENTS = 36;
      var arcSamples = [];
      NETWORK_ROUTES.forEach(function (pair, idx) {
        var start = hubVectors[pair[0]];
        var end = hubVectors[pair[1]];
        if (!start || !end) return;

        var dist = start.distanceTo(end);
        var mid = start.clone().add(end).multiplyScalar(0.5);
        var elevation = GLOBE_RADIUS + Math.min(1.15, 0.25 + dist * 0.28);
        mid.normalize().multiplyScalar(elevation);

        var curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        var pts = curve.getPoints(ARC_SEGMENTS);
        var arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
        var isAccentRoute = idx % 3 === 0;
        var arcMat = new THREE.LineBasicMaterial({
          color: isAccentRoute ? CYBER_PALETTE.accent : CYBER_PALETTE.primary,
          transparent: true,
          opacity: isAccentRoute ? 0.56 : 0.34
        });
        var arcLine = new THREE.Line(arcGeo, arcMat);
        globeGroup.add(arcLine);

        arcSamples.push({
          pts: pts,
          speed: 0.22 + (idx % 5) * 0.06,
          offset: (idx * 0.17) % 1
        });
      });

      // 6. Racing Data Packets Along Global Arcs (Zero-GC per frame)
      var PACKETS_PER_ARC = 2;
      var TOTAL_PACKETS = arcSamples.length * PACKETS_PER_ARC;
      var packetPositions = new Float32Array(TOTAL_PACKETS * 3);
      var packetGeo = new THREE.BufferGeometry();
      packetGeo.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
      var packetMat = new THREE.PointsMaterial({
        color: CYBER_PALETTE.accent,
        size: 0.085,
        transparent: true,
        opacity: 0.96
      });
      var packetPoints = new THREE.Points(packetGeo, packetMat);
      globeGroup.add(packetPoints);

      // 7. Orbital Satellite Radar Rings
      var ringGeo1 = new THREE.TorusGeometry(2.58, 0.018, 12, 96);
      var ringMat1 = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.accent,
        transparent: true,
        opacity: 0.45
      });
      var ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.x = Math.PI * 0.42;
      ring1.rotation.y = Math.PI * 0.12;
      worldGroup.add(ring1);

      var ringGeo2 = new THREE.TorusGeometry(2.96, 0.015, 12, 96);
      var ringMat2 = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.secondary,
        transparent: true,
        opacity: 0.36
      });
      var ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = -Math.PI * 0.28;
      ring2.rotation.z = Math.PI * 0.2;
      worldGroup.add(ring2);

      // Expanding Radar Pulse Ring
      var pulseGeo = new THREE.RingGeometry(0.94, 1.0, 64);
      var pulseMat = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.accent,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      });
      var pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
      pulseRing.rotation.x = Math.PI * 0.42;
      worldGroup.add(pulseRing);

      // 8. Lower Cyber Network Terrain Grid
      var waveGeo = new THREE.PlaneGeometry(26, 16, 40, 26);
      waveGeo.rotateX(-Math.PI * 0.47);
      var wavePositions = waveGeo.attributes.position.array;
      var waveBaseY = new Float32Array(wavePositions.length / 3);
      for (var wi = 0; wi < waveBaseY.length; wi++) {
        waveBaseY[wi] = wavePositions[wi * 3 + 1];
      }
      var waveMat = new THREE.MeshBasicMaterial({
        color: CYBER_PALETTE.grid,
        wireframe: true,
        transparent: true,
        opacity: 0.3
      });
      var waveMesh = new THREE.Mesh(waveGeo, waveMat);
      waveMesh.position.set(0, -3.7, -2.6);
      scene.add(waveMesh);

      // 9. Deep-Space Network Starfield
      var MAX_PARTICLES = 900;
      var pPositions = new Float32Array(MAX_PARTICLES * 3);
      for (var pi = 0; pi < MAX_PARTICLES; pi++) {
        pPositions[pi * 3] = (Math.random() - 0.5) * 24;
        pPositions[pi * 3 + 1] = (Math.random() - 0.5) * 14;
        pPositions[pi * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
      }
      var particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      var particleMat = new THREE.PointsMaterial({
        color: CYBER_PALETTE.primary,
        size: 0.068,
        transparent: true,
        opacity: CYBER_PALETTE.particleOpacity
      });
      var particlePoints = new THREE.Points(particleGeo, particleMat);
      scene.add(particlePoints);

      // 10. Interactive Raycasted Orbital Domain Beacons
      var beaconMeshes = [];
      var beaconTags = [];
      if (overlay) {
        overlay.innerHTML = '';
      }

      beaconsData.forEach(function (item) {
        var group = new THREE.Group();
        group.position.set(item.position[0], item.position[1], item.position[2]);
        group.userData = { beacon: item, basePos: item.position.slice() };

        var dotGeo = new THREE.OctahedronGeometry(0.2, 0);
        var dotMat = new THREE.MeshStandardMaterial({
          color: CYBER_PALETTE.secondary,
          emissive: CYBER_PALETTE.secondary,
          emissiveIntensity: 0.35,
          flatShading: true
        });
        var dot = new THREE.Mesh(dotGeo, dotMat);
        dot.userData = { beaconId: item.id };
        group.add(dot);

        var haloGeo = new THREE.RingGeometry(0.28, 0.34, 32);
        var haloMat = new THREE.MeshBasicMaterial({
          color: CYBER_PALETTE.accent,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72
        });
        var halo = new THREE.Mesh(haloGeo, haloMat);
        group.add(halo);

        worldGroup.add(group);
        beaconMeshes.push({ data: item, group: group, dot: dot, halo: halo });

        if (overlay) {
          var tag = document.createElement('button');
          tag.type = 'button';
          tag.className = 'beacon-tag';
          tag.dataset.beaconId = item.id;
          tag.style.opacity = '0';
          tag.style.pointerEvents = 'none';
          var dotSpan = document.createElement('span');
          dotSpan.className = 'beacon-tag__dot';
          dotSpan.setAttribute('aria-hidden', 'true');
          var textSpan = document.createElement('span');
          textSpan.textContent = item.label;
          tag.appendChild(dotSpan);
          tag.appendChild(textSpan);
          tag.addEventListener('click', function () {
            selectBeacon(item.id);
          });
          overlay.appendChild(tag);
          beaconTags.push(tag);
        }
      });

      var raycaster = new THREE.Raycaster();
      var ndcVec = new THREE.Vector2();
      var projVec = new THREE.Vector3();

      function handleCanvasClick(clientX, clientY) {
        ndcVec.x = (clientX / Math.max(1, global.innerWidth)) * 2 - 1;
        ndcVec.y = -(clientY / Math.max(1, global.innerHeight)) * 2 + 1;
        raycaster.setFromCamera(ndcVec, camera);
        var targets = beaconMeshes.map(function (b) {
          return b.dot;
        });
        var hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          selectBeacon(hits[0].object.userData.beaconId);
        } else {
          emitPulse();
        }
      }

      bindSharedInteractions(handleCanvasClick);

      function setOptions(opts) {
        if (typeof opts.motionScale === 'number') state.motionScale = opts.motionScale;
        if (typeof opts.particleDensity === 'number') {
          state.particleDensity = opts.particleDensity;
          var starCount = Math.max(120, Math.min(MAX_PARTICLES, Math.floor(550 * state.particleDensity)));
          particleGeo.setDrawRange(0, starCount);
          var pktCount = Math.max(12, Math.min(TOTAL_PACKETS, Math.floor(TOTAL_PACKETS * Math.min(1, state.particleDensity))));
          packetGeo.setDrawRange(0, pktCount);
        }
        if (typeof opts.wireframe === 'boolean') {
          state.wireframe = opts.wireframe;
          coreMat.wireframe = opts.wireframe;
          coreMat.opacity = opts.wireframe ? 0.25 : 0.78;
        }
        if (typeof opts.autoRotate === 'boolean') {
          state.autoRotate = opts.autoRotate;
        }
      }

      function emitPulse() {
        state.pulseStrength = 1;
        state.pulseRadius = 0.85;
      }

      function resetCamera() {
        state.targetRotX = 0.28;
        state.targetRotY = -1.45;
        emitPulse();
      }

      function selectBeacon(beaconId) {
        state.activeBeaconId = beaconId;
        var found = null;
        beaconMeshes.forEach(function (b, idx) {
          var active = b.data.id === beaconId;
          b.dot.scale.setScalar(active ? 1.45 : 1);
          if (beaconTags[idx]) {
            beaconTags[idx].classList.toggle('is-active', active);
          }
          if (active) found = b.data;
        });
        if (found) {
          emitPulse();
          onBeaconSelect(found);
        }
      }

      function updateWorldPlacement() {
        var w = Math.max(1, global.innerWidth);
        var h = Math.max(1, global.innerHeight);

        if (hitbox) {
          var rect = hitbox.getBoundingClientRect();
          if (rect.width > 120 && rect.bottom > 40 && rect.top < h) {
            var cx = (rect.left + rect.width * 0.5) / w;
            var cy = (rect.top + rect.height * 0.5) / h;
            var targetX = (cx - 0.5) * (w >= 900 ? 8.4 : 4.6);
            var targetY = (0.5 - cy) * 5.0;
            worldGroup.position.x += (targetX - worldGroup.position.x) * 0.12;
            worldGroup.position.y += (targetY - worldGroup.position.y) * 0.12;
            worldGroup.position.z += (0 - worldGroup.position.z) * 0.1;
            var targetScale = Math.min(0.92, Math.max(0.56, rect.width / 540));
            worldGroup.scale.setScalar(
              worldGroup.scale.x + (targetScale - worldGroup.scale.x) * 0.12
            );
            return w >= 900;
          }
        }

        // Scrolled past hero: drift into atmospheric full-page global cyber backdrop
        var scrollDriftX = w >= 900 ? Math.sin(state.scrollProgress * Math.PI) * 2.1 : 0;
        worldGroup.position.x += (scrollDriftX - worldGroup.position.x) * 0.08;
        worldGroup.position.y += (0.15 - worldGroup.position.y) * 0.08;
        worldGroup.position.z += (-2.4 - worldGroup.position.z) * 0.08;
        worldGroup.scale.setScalar(worldGroup.scale.x + (0.78 - worldGroup.scale.x) * 0.08);
        return false;
      }

      function updateBeaconOverlays(inHeroStage) {
        if (!overlay) return;
        var w = global.innerWidth;
        var h = global.innerHeight;
        var rect = hitbox ? hitbox.getBoundingClientRect() : null;
        var showTags = inHeroStage && w >= 640 && rect && rect.bottom > 110 && rect.top < h - 80;

        beaconMeshes.forEach(function (b, idx) {
          var tag = beaconTags[idx];
          if (!tag) return;
          if (!showTags) {
            tag.style.opacity = '0';
            tag.style.pointerEvents = 'none';
            return;
          }
          b.group.getWorldPosition(projVec);
          projVec.project(camera);
          var sx = (projVec.x * 0.5 + 0.5) * w;
          var sy = (-projVec.y * 0.5 + 0.5) * h;

          var clampedX = Math.max(rect.left + 68, Math.min(rect.right - 68, sx));
          var clampedY = Math.max(rect.top + 38, Math.min(rect.bottom - 18, sy));

          tag.style.left = clampedX.toFixed(1) + 'px';
          tag.style.top = clampedY.toFixed(1) + 'px';
          tag.style.opacity = projVec.z < 1 ? '0.94' : '0';
          tag.style.pointerEvents = projVec.z < 1 ? 'auto' : 'none';
        });
      }

      var clock = new THREE.Clock();
      var elapsed = 0;

      function animate() {
        var dt = Math.min(0.05, clock.getDelta());
        elapsed += dt * (0.35 + state.motionScale * 0.9);

        if (state.autoRotate && !state.dragging) {
          state.targetRotY += dt * 0.2 * state.motionScale;
        }

        state.rotX += (state.targetRotX - state.rotX) * 0.09;
        state.rotY += (state.targetRotY - state.rotY) * 0.09;

        globeGroup.rotation.x = state.rotX + state.pointerY * 0.14;
        globeGroup.rotation.y = state.rotY + state.pointerX * 0.22 + state.scrollProgress * 2.2;

        // Spin satellite radar rings
        ring1.rotation.z += dt * 0.26 * state.motionScale;
        ring2.rotation.y -= dt * 0.3 * state.motionScale;

        // Animate racing cyber packets along great-circle arcs
        var pktArr = packetGeo.attributes.position.array;
        var pIdx = 0;
        for (var a = 0; a < arcSamples.length; a++) {
          var arc = arcSamples[a];
          var pts = arc.pts;
          var segCount = pts.length - 1;
          for (var k = 0; k < PACKETS_PER_ARC; k++) {
            var t = (elapsed * arc.speed + arc.offset + k * 0.5) % 1;
            var scaled = t * segCount;
            var i0 = Math.floor(scaled);
            var i1 = Math.min(segCount, i0 + 1);
            var frac = scaled - i0;
            var p0 = pts[i0];
            var p1 = pts[i1];
            pktArr[pIdx * 3] = p0.x + (p1.x - p0.x) * frac;
            pktArr[pIdx * 3 + 1] = p0.y + (p1.y - p0.y) * frac;
            pktArr[pIdx * 3 + 2] = p0.z + (p1.z - p0.z) * frac;
            pIdx++;
          }
        }
        packetGeo.attributes.position.needsUpdate = true;

        // Pulse hub nodes softly
        for (var h = 0; h < hubSpikes.length; h++) {
          var baseScale = h === 0 ? 1.45 : 1.0;
          var sPulse = baseScale + Math.sin(elapsed * 2.6 + h) * 0.16;
          hubSpikes[h].scale.setScalar(sPulse);
        }

        // Radar pulse expansion
        if (state.pulseStrength > 0.01) {
          state.pulseRadius += dt * 4.6;
          state.pulseStrength *= 0.94;
          pulseRing.scale.setScalar(state.pulseRadius);
          pulseMat.opacity = state.pulseStrength * 0.78;
        } else {
          pulseMat.opacity = 0;
        }

        // Cyber horizon grid wave
        var posAttr = waveGeo.attributes.position;
        var arr = posAttr.array;
        for (var i = 0; i < waveBaseY.length; i++) {
          var vx = arr[i * 3];
          var vz = arr[i * 3 + 2];
          arr[i * 3 + 1] =
            waveBaseY[i] + Math.sin(vx * 0.5 + elapsed * 1.4) * Math.cos(vz * 0.6 + elapsed * 1.1) * 0.28;
        }
        posAttr.needsUpdate = true;

        // Starfield drift
        particlePoints.rotation.y = elapsed * 0.025 + state.pointerX * 0.07;
        particlePoints.rotation.x = state.pointerY * 0.04;

        // Orbit beacons gently around globe
        beaconMeshes.forEach(function (b, idx) {
          var base = b.group.userData.basePos;
          b.group.position.y = base[1] + Math.sin(elapsed * 1.5 + idx * 1.4) * 0.15;
          b.dot.rotation.y += dt * 1.2;
          b.halo.lookAt(camera.position);
        });

        var inHero = updateWorldPlacement();
        updateBeaconOverlays(inHero);
        renderer.render(scene, camera);
      }

      global.addEventListener('resize', function () {
        var w = global.innerWidth;
        var h = Math.max(1, global.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });

      emitPulse();
      setOptions({
        particleDensity: initialParticleDensity,
        motionScale: state.motionScale
      });
      startAnimationLoop(animate);

      return {
        mode: 'webgl',
        lowPowerMode: isLowPowerDevice,
        setOptions: setOptions,
        emitPulse: emitPulse,
        resetCamera: resetCamera,
        selectBeacon: selectBeacon
      };
    }

    /* ----------------------------------------------------------------------
       CANVAS 2D 3D-PROJECTION GLOBAL HACKER NETWORK FALLBACK
       ---------------------------------------------------------------------- */
    function initCanvas2DFallback() {
      var ctx = canvas.getContext('2d');
      var sphereDots = [];
      var goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (var i = 0; i < 190; i++) {
        var y = 1 - (i / 189) * 2;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var theta = goldenAngle * i;
        sphereDots.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
      }

      var hubPts = GLOBAL_HUBS.map(function (h) {
        return latLonToVec3(h[0], h[1], 1.02);
      });

      var stars = [];
      for (var s = 0; s < 140; s++) {
        stars.push({
          x: (Math.random() - 0.5) * 2,
          y: (Math.random() - 0.5) * 2,
          z: Math.random() * 1.5 + 0.3
        });
      }

      if (overlay) {
        overlay.innerHTML = '';
      }

      function hexToCss(num, alpha) {
        var r = (num >> 16) & 255;
        var g = (num >> 8) & 255;
        var b = num & 255;
        return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
      }

      function projectPoint(v, cx, cy, scale, cosX, sinX, cosY, sinY) {
        var x1 = v[0] * cosY - v[2] * sinY;
        var z1 = v[0] * sinY + v[2] * cosY;
        var y2 = v[1] * cosX - z1 * sinX;
        var z2 = v[1] * sinX + z1 * cosX;
        var perspective = 3.8 / (3.8 - z2 * 0.7);
        return {
          x: cx + x1 * scale * perspective,
          y: cy + y2 * scale * perspective,
          z: z2
        };
      }

      function resize() {
        canvas.width = global.innerWidth;
        canvas.height = global.innerHeight;
      }
      resize();
      global.addEventListener('resize', resize);
      bindSharedInteractions(function () {
        state.pulseStrength = 1;
        state.pulseRadius = 24;
      });

      var t = 0;
      function draw() {
        if (!ctx) return;
        var w = canvas.width;
        var h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        t += 0.015 * Math.max(0.15, state.motionScale);
        if (state.autoRotate && !state.dragging) {
          state.targetRotY += 0.004 * state.motionScale;
        }
        state.rotX += (state.targetRotX - state.rotX) * 0.08;
        state.rotY += (state.targetRotY - state.rotY) * 0.08;

        var cx = w * 0.5;
        var cy = h * 0.5;
        if (hitbox) {
          var rect = hitbox.getBoundingClientRect();
          if (rect.width > 120 && rect.bottom > 40 && rect.top < h) {
            cx = rect.left + rect.width * 0.5;
            cy = rect.top + rect.height * 0.5;
          }
        }

        // Background starfield
        var starCount = Math.floor(stars.length * Math.min(1, state.particleDensity));
        ctx.fillStyle = hexToCss(CYBER_PALETTE.primary, 0.45);
        for (var stIdx = 0; stIdx < starCount; stIdx++) {
          var st = stars[stIdx];
          var sx = w * 0.5 + ((st.x + Math.sin(t + stIdx) * 0.03) * w * 0.5) / st.z;
          var sy = h * 0.5 + ((st.y + Math.cos(t + stIdx) * 0.03) * h * 0.5) / st.z;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, 2.0 - st.z), 0, Math.PI * 2);
          ctx.fill();
        }

        var rx = state.rotX + state.pointerY * 0.16;
        var ry = state.rotY + state.pointerX * 0.25 + state.scrollProgress * 2;
        var cosX = Math.cos(rx), sinX = Math.sin(rx);
        var cosY = Math.cos(ry), sinY = Math.sin(ry);
        var scale = Math.min(w, h) * 0.21;

        // Sphere lattice dots
        for (var d = 0; d < sphereDots.length; d++) {
          var dp = projectPoint(sphereDots[d], cx, cy, scale, cosX, sinX, cosY, sinY);
          ctx.fillStyle = hexToCss(CYBER_PALETTE.primary, dp.z > 0 ? 0.58 : 0.16);
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, dp.z > 0 ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Projected hubs + network routes + racing packets
        var projHubs = hubPts.map(function (pt) {
          return projectPoint(pt, cx, cy, scale, cosX, sinX, cosY, sinY);
        });

        for (var rIdx = 0; rIdx < NETWORK_ROUTES.length; rIdx++) {
          var pair = NETWORK_ROUTES[rIdx];
          var a = projHubs[pair[0]];
          var b = projHubs[pair[1]];
          if (!a || !b || (a.z < -0.3 && b.z < -0.3)) continue;

          var midX = (a.x + b.x) * 0.5;
          var midY = (a.y + b.y) * 0.5 - scale * 0.24;
          ctx.strokeStyle = hexToCss(
            rIdx % 3 === 0 ? CYBER_PALETTE.accent : CYBER_PALETTE.primary,
            0.35
          );
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(midX, midY, b.x, b.y);
          ctx.stroke();

          var pt = (t * 0.45 + rIdx * 0.17) % 1;
          var omt = 1 - pt;
          var px = omt * omt * a.x + 2 * omt * pt * midX + pt * pt * b.x;
          var py = omt * omt * a.y + 2 * omt * pt * midY + pt * pt * b.y;
          ctx.fillStyle = hexToCss(CYBER_PALETTE.accent, 0.92);
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        projHubs.forEach(function (hp, idx) {
          if (hp.z < -0.15) return;
          ctx.fillStyle = hexToCss(
            GLOBAL_HUBS[idx][2] ? CYBER_PALETTE.accent : CYBER_PALETTE.secondary,
            0.9
          );
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, idx === 0 ? 4 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        });

        if (state.pulseStrength > 0.02) {
          state.pulseRadius += 4.5;
          state.pulseStrength *= 0.94;
          ctx.strokeStyle = hexToCss(CYBER_PALETTE.accent, state.pulseStrength * 0.8);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, state.pulseRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      startAnimationLoop(draw);

      return {
        mode: 'canvas-3d-fallback',
        lowPowerMode: isLowPowerDevice,
        setOptions: function (opts) {
          if (typeof opts.motionScale === 'number') state.motionScale = opts.motionScale;
          if (typeof opts.particleDensity === 'number') state.particleDensity = opts.particleDensity;
          if (typeof opts.autoRotate === 'boolean') state.autoRotate = opts.autoRotate;
        },
        emitPulse: function () {
          state.pulseStrength = 1;
          state.pulseRadius = 24;
        },
        resetCamera: function () {
          state.targetRotX = 0.28;
          state.targetRotY = -1.45;
        },
        selectBeacon: function (id) {
          var found = beaconsData.find(function (b) {
            return b.id === id;
          });
          if (found) onBeaconSelect(found);
        }
      };
    }
  }

  global.Portfolio3D = {
    create: createPortfolio3D
  };
})(window);
