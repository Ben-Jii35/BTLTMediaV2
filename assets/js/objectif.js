/* ---------- objectif photo en 3D ----------
   L'image #affiche montre l'objectif dès l'arrivée ; la 3D se prépare sans bloquer la page, puis prend sa place. */
if (self.THREE && !matchMedia('(prefers-reduced-motion:reduce)').matches)
  try {
    THREE.ColorManagement.enabled = false;
    const $ = (i) => document.getElementById(i),
      T = THREE,
      PI = Math.PI,
      rad = PI / 180;
    const st = $('stage'),
      pin = st.parentNode,
      FL = [...document.querySelectorAll('#next .fl')],
      VO = $('voile'),
      nx = $('next'),
      nt = $('t-approche'),
      YC = new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--y').trim()),
      Y = new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--y').trim()).convertSRGBToLinear();
    const R = new T.WebGLRenderer({ antialias: true, alpha: true });
    R.debug.checkShaderErrors = false;
    R.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
    const S = new T.Scene(),
      C = new T.PerspectiveCamera(30, 1, 0.03, 80),
      G = new T.Group();
    S.add(G);
    /* studio : boîtes à lumière blanches, murs jaunes */
    {
      const E = new T.Scene(),
        box = (x, y, z, w, h, i, c) => {
          const m = new T.Mesh(
            new T.PlaneGeometry(w, h),
            new T.MeshBasicMaterial({ color: (c || new T.Color(1, 1, 1)).clone().multiplyScalar(i), side: 2 }),
          );
          m.position.set(x, y, z);
          m.lookAt(0, 0, 0);
          E.add(m);
        };
      E.add(
        new T.Mesh(
          new T.SphereGeometry(20, 32, 16),
          new T.MeshBasicMaterial({ color: Y.clone().multiplyScalar(0.16), side: 1 }),
        ),
      );
      box(-7, 7, 7, 7, 3, 11);
      box(9, 3, 4, 1.2, 10, 14);
      box(-10, -1, 2, 1, 9, 9);
      box(0, 11, -2, 9, 4, 8);
      box(3, -9, 5, 10, 2, 2.4, Y);
      box(2, 3, 13, 2.4, 2.4, 7);
      const P = new T.PMREMGenerator(R);
      S.environment = P.fromScene(E, 0.015).texture;
    }
    const key = new T.DirectionalLight(0xffffff, 0.55 * PI);
    key.position.set(-4, 6, 7);
    S.add(key);
    const GL = [],
      M = (c, m, r, o) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o });
    const noir = M(0x020202, 0.25, 0.3, { envMapIntensity: 0.55 }),
      mat = M(0x020202, 0, 0.6, { envMapIntensity: 0.5 }),
      alu = M(0xdcdcdc, 1, 0.22),
      jau = M(Y, 0.0, 0.38);
    /* anneau tourné, axe optique = z */
    const ring = (ri, ro, h, m, b = 0.03) => {
      const k = h / 2,
        g = new T.LatheGeometry(
          [
            [ri, -k + b],
            [ri, k - b],
            [ri + b, k],
            [ro - b, k],
            [ro, k - b],
            [ro, -k + b],
            [ro - b, -k],
            [ri + b, -k],
            [ri, -k + b],
          ].map((a) => new T.Vector2(...a)),
          128,
        );
      g.rotateX(PI / 2);
      const x = new T.Mesh(g, m);
      m.side = 2;
      return x;
    };
    const graver = [],
      tex = (w, h, f) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const t = new T.CanvasTexture(c);
        graver.push(() => {
          f(c.getContext('2d'));
          t.needsUpdate = true;
          R.initTexture(t);
        });
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
    const css = getComputedStyle(document.documentElement).getPropertyValue('--y').trim();
    const glass = (r, s) => {
      const p = [];
      for (let i = 0; i <= 24; i++) {
        const x = (r * i) / 24;
        p.push(new T.Vector2(Math.max(x, 0.0005), s * (1 - (x / r) ** 2) + 0.05));
      }
      for (let i = 24; i >= 0; i--) {
        const x = (r * i) / 24;
        p.push(new T.Vector2(Math.max(x, 0.0005), -s * 0.6 * (1 - (x / r) ** 2) - 0.05));
      }
      const g = new T.LatheGeometry(p, 96);
      g.rotateX(PI / 2);
      const o = new T.Group();
      const a = new T.Mesh(
        g,
        new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false }),
      );
      const b = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: 0,
          metalness: 0,
          roughness: 0.02,
          envMapIntensity: 3.2,
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneFactor,
          blendSrcAlpha: T.OneFactor,
          blendDstAlpha: T.OneFactor,
        }),
      );
      /* reflets seuls : l'alpha suit la luminosité du reflet */
      b.material.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\nfloat q=smoothstep(.42,.85,gl_FragColor.b);gl_FragColor.rgb*=q;gl_FragColor.a=q*.8;',
        );
      };
      GL.push(b.material);
      b.renderOrder = 3;
      a.renderOrder = 2;
      o.add(a, b, ring(r, r + 0.09, 0.16, noir, 0.02));
      return o;
    };
    const parts = [];
    const add = (z, e, ...m) => {
      const g = new T.Group();
      g.add(...m);
      parts.push({ g, z, e });
      G.add(g);
      return g;
    };
    /* face avant gravée */
    const face = new T.Mesh(
      new T.RingGeometry(1.56, 1.97, 128),
      new T.MeshStandardMaterial({
        metalness: 0.2,
        roughness: 0.5,
        map: tex(2048, 2048, (x) => {
          x.fillStyle = '#0b0b0b';
          x.fillRect(0, 0, 2048, 2048);
          x.translate(1024, 1024);
          x.font = '900 104px Archivo,Arial,sans-serif';
          x.fontStretch = 'expanded';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          const wr = (s, a0, c) => {
            x.fillStyle = c;
            const w = [...s].map((q) => x.measureText(q).width + 16),
              tot = w.reduce((a, b) => a + b, 0);
            let a = a0 - tot / 2 / 918;
            w.forEach((v, i) => {
              a += v / 2 / 918;
              x.save();
              x.rotate(a);
              x.fillText(s[i], 0, -918);
              x.restore();
              a += v / 2 / 918;
            });
          };
          wr('BTLTMEDIA', -0.95, '#fff');
          wr('RENNES', 0.28, css);
          wr('SAINT-MALO', 1.55, '#fff');
          wr('VITRÉ', 2.85, css);
          wr('35', -2.2, '#fff');
        }),
      }),
    );
    face.position.z = 0.262;
    const bez = add(1.55, 4.9, ring(1.5, 2.02, 0.52, noir), face);
    const v1 = add(1.32, 3.6, glass(1.42, 0.34));
    /* bague de mise au point crantée */
    const kn = new T.InstancedMesh(new T.BoxGeometry(0.085, 0.07, 0.74), mat, 84),
      mm = new T.Object3D();
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * 2 * PI;
      mm.position.set(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0);
      mm.rotation.z = a + PI / 2;
      mm.updateMatrix();
      kn.setMatrixAt(i, mm.matrix);
    }
    const foc = add(0.76, 2.25, ring(1.62, 1.88, 0.92, noir), kn);
    const jr = add(0.22, 1.15, ring(1.55, 1.93, 0.1, jau, 0.02));
    const v2 = add(0.45, 0.35, glass(1.3, 0.26));
    /* échelle des distances */
    const ech = new T.Mesh(
      new T.CylinderGeometry(1.872, 1.872, 0.56, 128, 1, true),
      new T.MeshStandardMaterial({
        metalness: 0.3,
        roughness: 0.45,
        map: tex(4096, 256, (x) => {
          x.fillStyle = '#0b0b0b';
          x.fillRect(0, 0, 4096, 256);
          x.font = '900 84px Archivo,Arial,sans-serif';
          x.fontStretch = 'expanded';
          x.textAlign = 'center';
          for (let r = 0; r < 4; r++)
            ['0,5', '1', '2', '5', '10', '∞'].forEach((s, i) => {
              const X = r * 1024 + 90 + i * 165;
              x.fillStyle = i % 2 ? css : '#fff';
              x.fillText(s, X, 120);
              x.fillRect(X - 4, 165, 8, 60);
              x.fillStyle = '#888';
              for (let k = 1; k < 4; k++) x.fillRect(X + k * 41, 190, 4, 35);
            });
        }),
      }),
    );
    ech.geometry.rotateX(PI / 2);
    const sc = add(-0.13, -2.05, ring(1.62, 1.86, 0.6, noir), ech);
    /* diaphragme */
    const sh = new T.Shape(),
      ri = 1.02,
      ro = 1.6,
      a0 = -6 * rad,
      a1 = 150 * rad;
    sh.absarc(0, 0, ri, a0, a1, false);
    sh.absarc(0, 0, ro, a1, a0, true);
    const bg = new T.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 48 }),
      bm = M(0x101010, 0.7, 0.34, { side: 2, envMapIntensity: 0.8 }),
      bl = [];
    const dia = new T.Group();
    for (let i = 0; i < 9; i++) {
      const o = new T.Group(),
        p = new T.Group(),
        m = new T.Mesh(bg, bm);
      m.position.x = -1.32;
      p.position.set(1.32, 0, (i - 4) * 0.013);
      p.add(m);
      m.rotation.x = 0.012;
      o.rotation.z = i * 40 * rad;
      o.add(p);
      dia.add(o);
      bl.push(p);
    }
    const h1 = ring(1, 1.6, 0.05, noir, 0.01),
      h2 = ring(1, 1.6, 0.05, noir, 0.01),
      h3 = ring(1.54, 1.62, 0.26, jau, 0.01);
    h1.position.z = 0.1;
    h2.position.z = -0.1;
    const ir = add(-0.13, -0.85, dia, h1, h2, h3);
    const v3 = add(-0.55, -3.1, glass(1.05, 0.24));
    add(-0.8, -4.15, ring(1.28, 1.8, 0.74, noir));
    const lug = [0, 1, 2].map((i) => {
      const m = new T.Mesh(new T.TorusGeometry(1.4, 0.05, 6, 24, 0.7), alu);
      m.rotation.z = i * 2.09;
      m.position.z = -0.16;
      return m;
    });
    add(-1.27, -5.2, ring(1.2, 1.66, 0.2, alu), ...lug);
    /* trou dans l'image : on voit la suite du site à travers l'ouverture */
    const lum = new T.Mesh(
      new T.CircleGeometry(1, 96),
      new T.MeshBasicMaterial({ color: 0, opacity: 0, blending: T.NoBlending }),
    );
    lum.visible = false;
    S.add(lum);

    const lab = $('lab');
    lab.innerHTML = ['Audit & stratégie', 'Tournage & montage', 'Publication', 'Publicité Meta Ads']
      .map((t) => `<span>${t}</span>`)
      .join('');
    const LP = [
        [bez, 2.02],
        [foc, 1.95],
        [ir, 1.62],
        [parts[parts.length - 1].g, 1.7],
      ],
      cap = [...st.querySelectorAll('.cap')];
    const cl = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))),
      sm = (x, a, b) => {
        x = cl(x, a, b);
        return x * x * (3 - 2 * x);
      },
      mix = (a, b, t) => a + (b - a) * t;
    let W = 1,
      H = 1,
      cy = 0,
      cs = 200,
      p = 0,
      tp = 0,
      mx = 0,
      my = 0,
      sx = 0,
      sy = 0,
      on = true,
      pret = false,
      first = true;
    const V = new T.Vector3();
    const size = () => {
      W = st.clientWidth;
      H = st.clientHeight;
      R.setSize(W, H, false);
      C.aspect = W / H;
      first = true;
      ({ cy, cs } = cadre());
    };
    const read = () => {
      const r = $('accueil').getBoundingClientRect(),
        h = r.height - H;
      tp = h <= 0 ? 0 : cl(64 - r.top, 0, h * 0.985);
    };
    const draw = (t) => {
      const tall = W < H * 0.95,
        o = sm(p, 0.025, 0.25),
        b = sm(p, 0.53, 0.69),
        f = cl(p, 0.67, 1),
        k = 0.536;
      for (const q of parts) q.g.position.z = mix(q.z, q.e, o);
      /* cadrage */
      const D0 = (4 * H) / ((tall ? cs : Math.min(H * 0.66, W * 0.37)) * k),
        D1 = tall ? (11.6 * H) / (H * 0.74 * k) : Math.max((13.6 * H) / (W * 0.92 * k), 14.5),
        D2 = (4 * H) / (Math.min(W, H) * 0.86 * k) + 5;
      const D = mix(mix(D0, D1, o), D2, b),
        fz = f * f * (1.5 - 0.5 * f);
      C.position.z = mix(D, -6.2, fz);
      const dx = tall ? mix(W * 0.07, -W * 0.17, o) : mix(W * 0.25, 0, o),
        dy = tall ? mix(cy, -H * 0.07, o) : mix(H * 0.075, -H * 0.12, o);
      C.setViewOffset(W, H, -dx * (1 - b), -dy * (1 - b), W, H);
      const idle = 1 - b,
        w = Math.sin(t * 0.0006);
      G.rotation.set(
        (mix(0.2, tall ? -1.12 : 0.3, o) + w * 0.03 + sy * 0.1) * idle,
        (mix(-0.62, tall ? 0.18 : -1.13, o) + Math.cos(t * 0.0005) * 0.04 + sx * 0.14) * idle,
        mix(-0.05, tall ? 0.1 : 0.05, o) * idle,
      );
      GL.forEach((m) => (m.envMapIntensity = 3.2 - 2.6 * b));
      foc.rotation.z = t * 0.00012 + p * 5;
      ir.rotation.z = p * 1.6;
      bez.rotation.z = o * 0.5;
      const ph = mix(mix(27 + w * 5, 34, o), 37, b) - 35 * sm(p, 0.7, 0.9);
      bl.forEach((q) => (q.rotation.z = ph * rad));
      const iz = ir.position.z,
        hole = b > 0.86;
      st.style.background = hole ? 'none' : '';
      R.setClearColor(YC, hole ? 1 : 0);
      lum.visible = hole;
      if (lum.visible) {
        lum.position.z = -7;
        const g = C.position.z - iz;
        lum.scale.setScalar(
          Math.max(0.01, g > 0.4 ? ((1.02 * (C.position.z + 7)) / g) * Math.min(1, (b - 0.86) / 0.1) : 60),
        );
        /* la suite grandit avec l'ouverture */
        const ap = g > 0.4 ? ((1.02 - 2.64 * Math.sin((ph * rad) / 2)) / (g * 0.268)) * Math.max(1, H / W) * 1.1 : 1,
          z = Math.max(0.4, Math.min(1, ap));
        nx.style.transform = z < 1 ? `scale(${z})` : '';
        const q = sm(f, 0.8, 0.98);
        nt.style.opacity = q;
        nt.style.transform = `translateY(${(1 - q) * 70}px)`;
      }
      if (pret) R.render(S, C);
      const i = $('intro'),
        hi = sm(p, 0.02, 0.13);
      if (!pret) affiche.style.opacity = 1 - hi;
      i.style.opacity = 1 - hi;
      i.style.transform = `translateY(${-hi * 60}px)`;
      i.style.visibility = hi > 0.98 ? 'hidden' : '';
      const wd = $('word');
      wd.style.transform = `translateY(${-sm(p, 0.02, 0.2) * 130}%)`;
      cap.forEach((c, n) => {
        const a = n ? 0.36 : 0.15,
          z = n ? 0.57 : 0.33,
          v = sm(p, a, a + 0.07) * (1 - sm(p, z - 0.05, z + 0.01));
        c.style.opacity = v;
        c.style.transform = `translateY(${(1 - sm(p, a, a + 0.07)) * 50}px)`;
      });
      const lo = pret ? sm(p, 0.36, 0.42) * (1 - sm(p, 0.53, 0.57)) : 0;
      lab.className = tall ? 'v' : '';
      [...lab.children].forEach((s, n) => {
        s.style.opacity = lo;
        if (lo) {
          const [g, r] = LP[n];
          V.set(tall ? r : 0, tall ? 0 : r, 0).applyMatrix4(g.matrixWorld);
          /* point haut (ou droit) de la pièce, à l'écran */
          V.setFromMatrixPosition(g.matrixWorld);
          if (tall) V.x += r;
          else V.y += r * 0.98;
          V.project(C);
          const x = ((V.x + 1) / 2) * W,
            y = ((1 - V.y) / 2) * H;
          s.style.transform = tall
            ? `translate(${x + 30}px,${y}px) translateY(-50%)`
            : `translate(${x}px,${y - 34}px) translate(-50%,-100%)`;
        }
      });
      /* mise au point : blanc, puis de moins en moins flou, puis net */
      VO.style.opacity = 1 - sm(f, 0.1, 0.4);
      FL[2].style.opacity = 1 - sm(f, 0.38, 0.58);
      FL[1].style.opacity = 1 - sm(f, 0.54, 0.72);
      FL[0].style.opacity = 1 - sm(f, 0.68, 0.88);
      st.style.visibility = p > 0.998 ? 'hidden' : '';
      st.style.pointerEvents = p > 0.6 ? 'none' : '';
    };
    const loop = (t) => {
      if (!on) return;
      read();
      const gone = innerHeight - pin.getBoundingClientRect().bottom;
      p += (tp - p) * (first || gone > 60 ? 1 : gone > 2 ? 0.4 : 0.12);
      first = false;
      if (Math.abs(tp - p) < 0.0002) p = tp;
      sx += (mx - sx) * 0.05;
      sy += (my - sy) * 0.05;
      draw(t);
      requestAnimationFrame(loop);
    };
    const affiche = $('affiche'),
      pause = () => new Promise((ok) => setTimeout(ok));
    size();
    new ResizeObserver(size).observe(st);
    new IntersectionObserver((e) => {
      const v = e[0].isIntersecting;
      if (v && !on) {
        on = true;
        first = true;
        requestAnimationFrame(loop);
      } else if (!v) on = false;
    }).observe(pin);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        mx = (e.clientX / innerWidth) * 2 - 1;
        my = (e.clientY / innerHeight) * 2 - 1;
      }
    });
    requestAnimationFrame(loop);
    self.btlt3d = (async () => {
      /* la carte graphique compile en parallèle pendant que la page reste fluide ; la gravure attend la police */
      await Promise.all([R.compileAsync(S, C), document.fonts.load('900 40px Archivo').catch(() => {})]);
      for (const f of graver) {
        await pause();
        f();
      }
      pret = true;
      st.insertBefore(R.domElement, lab);
      requestAnimationFrame(() => {
        R.domElement.classList.add('pret');
        setTimeout(() => affiche.remove(), 450);
      });
    })();
  } catch (e) {
    console.warn('3D indisponible', e);
  }
if (!self.btlt3d) document.getElementById('accueil').classList.add('flat');
