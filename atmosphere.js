(function () {
      if (typeof THREE === 'undefined') return;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var canvas = document.getElementById('stage');
      if(reduce || !canvas || window.innerWidth <= 730) return;
      // Skip WebGL setup when the page opens at the vessel diagram.
      if ('IntersectionObserver' in window) {
        var firstView = new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting) return;
          firstView.disconnect();
          startBackground();
        });
        firstView.observe(canvas);
      } else {
        startBackground();
      }
      function startBackground() {
      var renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true }); }
      catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setClearColor(0x000000, 0);

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
      camera.position.set(0, 0, 8);

      var group = new THREE.Group();
      scene.add(group);

      // soft white/gray glass spheres
      var blobs = [];
      var defs = [
        { c: 0xf0f0f2, r: 1.35, p: [2.6, 1.2, -1.5], o: 0.55, s: 0.25 },
        { c: 0xe8e8ec, r: 0.7, p: [-2.4, -0.6, -0.8], o: 0.4, s: 0.4 },
        { c: 0xf5f5f7, r: 0.45, p: [-1.2, 1.6, -1.2], o: 0.5, s: 0.55 },
        { c: 0xeaeaea, r: 0.9, p: [1.8, -1.6, -1.8], o: 0.35, s: 0.3 },
        { c: 0xf2f2f4, r: 0.28, p: [0.2, 0.4, 0.5], o: 0.45, s: 0.7 }
      ];
      defs.forEach(function (d) {
        var m = new THREE.Mesh(
          new THREE.SphereGeometry(d.r, 48, 32),
          new THREE.MeshPhysicalMaterial({
            color: d.c,
            roughness: 0.35,
            metalness: 0.0,
            transparent: true,
            opacity: d.o,
            transmission: 0.35,
            thickness: 0.6
          })
        );
        // fallback if MeshPhysicalMaterial transmission unsupported
        if (m.material.transmission === undefined) {
          m.material = new THREE.MeshStandardMaterial({
            color: d.c, roughness: 0.45, metalness: 0.05,
            transparent: true, opacity: d.o
          });
        }
        m.position.set(d.p[0], d.p[1], d.p[2]);
        m.userData = { home: d.p.slice(), s: d.s, ph: Math.random() * Math.PI * 2, r: d.r };
        group.add(m);
        blobs.push(m);
      });

      // very light ambient field
      var pts = [];
      for (var i = 0; i < 80; i++) {
        pts.push((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }
      var pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      var particles = new THREE.Points(pg, new THREE.PointsMaterial({
        color: 0xc8c8cc, size: 0.025, transparent: true, opacity: 0.35
      }));
      group.add(particles);

      var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      function resize() {
        var w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(h, 1);
        camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', function (e) {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
      }, { passive: true });

      var clock = new THREE.Clock();
      function tick() {
        if (paused) return;
        requestAnimationFrame(tick);
        var dt = Math.min(clock.getDelta(), 0.05);
        var t = clock.elapsedTime;
        pointer.x += (pointer.tx - pointer.x) * 0.04;
        pointer.y += (pointer.ty - pointer.y) * 0.04;

        if (!reduce) {
          blobs.forEach(function (m) {
            var u = m.userData;
            m.position.x = u.home[0] + Math.sin(t * u.s + u.ph) * 0.18 + pointer.x * 0.25;
            m.position.y = u.home[1] + Math.cos(t * u.s * 0.8 + u.ph) * 0.15 + pointer.y * 0.15;
            m.rotation.y += dt * 0.08;
          });
          particles.rotation.y += dt * 0.02;
        }

        group.rotation.y = pointer.x * 0.08;
        group.rotation.x = pointer.y * 0.04;
        renderer.render(scene, camera);
      }
      var paused=false;
      if ('IntersectionObserver' in window) new IntersectionObserver(function(entries) {
        var prev=paused;
        paused=!entries[0].isIntersecting;
        if (prev && !paused) requestAnimationFrame(tick);
      }).observe(canvas);
      tick();
      }
    })();
