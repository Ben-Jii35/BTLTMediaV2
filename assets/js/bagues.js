/* ---------- l'objectif, vu de côté : trois bagues gravées à tourner ----------
   Les textes suivent le défilement tout de suite ; la 3D se construit quand celle de l'accueil est prête. */
if (self.btlt3d)
  try {
    const $ = (i) => document.getElementById(i),
      T = THREE,
      PI = Math.PI,
      SH = $('approche'),
      PN = SH.querySelector('.plateau'),
      A = [...SH.querySelectorAll('.act')],
      FL = $('jour');
    const css = getComputedStyle(document.documentElement).getPropertyValue('--y').trim(),
      Y = new T.Color(css).convertSRGBToLinear();
    let O = null;
    const pause = () =>
      new Promise((ok) => (self.requestIdleCallback ? requestIdleCallback(ok, { timeout: 300 }) : setTimeout(ok, 30)));
    const construire = async () => {
      const R = new T.WebGLRenderer({ antialias: true, alpha: true });
      R.debug.checkShaderErrors = false;
      R.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
      const S = new T.Scene(),
        C = new T.PerspectiveCamera(26, 1, 0.1, 80),
        G = new T.Group();
      S.add(G);
      /* studio : deux grands panneaux latéraux qui dessinent le bord du fût */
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
        E.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x0b0b0b, side: 1 })));
        box(-9, 1, 1.5, 1.7, 13, 13);
        box(9, 0, -1, 1.6, 13, 12);
        box(-5, 8, 8, 3, 2, 5);
        box(1, -9, 6, 5, 3, 1.2);
        box(5, 2, 10, 0.7, 9, 2.2);
        S.environment = new T.PMREMGenerator(R).fromScene(E, 0.015).texture;
      }
      await pause();
      /* la lentille a ses propres reflets : une grande fenêtre et un filet */
      let EV;
      {
        const E = new T.Scene(),
          box = (x, y, z, w, h, i) => {
            const m = new T.Mesh(
              new T.PlaneGeometry(w, h),
              new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: 2 }),
            );
            m.position.set(x, y, z);
            m.lookAt(0, 0, 0);
            E.add(m);
          };
        E.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0, side: 1 })));
        box(-5.5, 2, 9, 2.6, 9, 14);
        box(-2.6, 2.4, 10, 0.5, 8, 11);
        box(7, -3, 8, 0.8, 7, 9);
        EV = new T.PMREMGenerator(R).fromScene(E, 0.004).texture;
      }
      await pause();
      const key = new T.DirectionalLight(0xffffff, 0.8 * PI);
      key.position.set(-3, 3, 8);
      S.add(key);
      const MS = [],
        M = (c, m, r, k = 1, o) => {
          const x = new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o });
          x.userData.k = k;
          MS.push(x);
          return x;
        };
      const noir = M(0x030303, 0.25, 0.3, 0.8),
        mat = M(0x030303, 0, 0.55, 0.7),
        alu = M(0xdcdcdc, 1, 0.24),
        jau = M(Y, 0, 0.38);
      const graver = [],
        tex = (w, h, f) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const x = c.getContext('2d'),
            t = new T.CanvasTexture(c);
          t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = 8;
          graver.push(() => {
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.fillStyle = '#0b0b0b';
            x.fillRect(0, 0, w, h);
            x.textAlign = 'center';
            x.textBaseline = 'alphabetic';
            f(x);
            t.needsUpdate = true;
            R.initTexture(t);
          });
          return t;
        };
      const ft = (x, s) => {
        x.font = `900 ${s}px Archivo,Arial,sans-serif`;
        x.fontStretch = 'expanded';
      };
      /* pièces tournées, axe = y */
      const tour = (y, h, r, m, ri = 1.5, b = 0.035) => {
        const k = h / 2,
          o = new T.Mesh(
            new T.LatheGeometry(
              [
                [ri, -k],
                [r - b, -k],
                [r, -k + b],
                [r, k - b],
                [r - b, k],
                [ri, k],
              ].map((a) => new T.Vector2(...a)),
              160,
            ),
            m,
          );
        m.side = 2;
        o.position.y = y;
        return o;
      };
      const cran = (y, h, r, n) => {
        const g = new T.InstancedMesh(new T.BoxGeometry(((2 * PI * r) / n) * 0.58, h, 0.09), mat, n),
          o = new T.Object3D();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI;
          o.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
          o.rotation.y = a;
          o.updateMatrix();
          g.setMatrixAt(i, o.matrix);
        }
        return g;
      };
      /* gravure : le milieu du dessin fait face quand la bague est à 0 */
      const L = 4096,
        grav = (y, h, r, f) => {
          const H = Math.round((L * h) / (2 * PI * r)),
            o = new T.Mesh(
              new T.CylinderGeometry(r, r, h, 160, 1, true, -PI),
              M(0xffffff, 0.1, 0.5, 0.42, { map: tex(L, H, (x) => f(x, H)) }),
            );
          o.position.y = y;
          return o;
        };
      const X = (a) => L * (0.5 + a / (2 * PI));
      const echelle = (mot, g, d) => (x, H) => {
        x.fillStyle = css;
        ft(x, H * 0.62);
        x.fillText(mot, X(0), H * 0.74);
        const s = (L, sg, c) =>
          L.forEach((t, i) => {
            const p = X(sg * (1.2 + i * 0.33));
            x.fillStyle = c;
            ft(x, H * 0.4);
            x.fillText(t, p, H * 0.8);
            x.fillRect(p - 4, 0, 8, H * 0.26);
            x.fillStyle = '#8a8a8a';
            for (let k = 1; k < 4; k++) x.fillRect(p + sg * k * 0.0825 * L_ - 2, 0, 4, H * 0.15);
          });
        const L_ = 4096 / (2 * PI);
        s(g, -1, '#fff');
        s(d, 1, '#9a9a9a');
      };
      const bague = (...m) => {
        const g = new T.Group();
        g.add(...m);
        G.add(g);
        return g;
      };
      /* 1. mise au point = vidéos */
      const b1 = bague(
        tour(2.15, 1.34, 1.9, noir),
        grav(
          1.79,
          0.6,
          1.905,
          echelle('VIDÉOS', ['∞', '10', '5', '3', '2', '1', '0,5'], ['ft', '30', '15', '10', '7', '5', '3']),
        ),
        cran(2.47, 0.66, 1.92, 96),
      );
      /* 2. ouverture = publicité */
      const b2 = bague(
        tour(0.36, 1.2, 1.94, noir),
        grav(0.08, 0.62, 1.945, echelle('PUBLICITÉ', ['1,4', '2', '2,8', '4', '5,6', '8', '11'], ['16', '22'])),
        cran(0.68, 0.46, 1.95, 72),
      );
      /* 3. les quatre étapes */
      const PAS = 0.98,
        b3 = bague(
          tour(-1.42, 1.42, 2.02, noir),
          grav(-1.42, 1.34, 2.025, (x, H) => {
            for (let i = 0; i < 4; i++) {
              const p = X(i * PAS);
              x.fillStyle = '#fff';
              ft(x, H * 0.86);
              x.fillText(i + 1, p, H * 0.88);
              x.fillRect(p - 5, 0, 10, H * 0.17);
            }
            for (let k = -13; k < 50; k++) {
              const p = X((k * PAS) / 8);
              if (k % 8 || k < 0 || k > 24) {
                x.fillStyle = '#8a8a8a';
                x.fillRect(p - 2, 0, 4, H * (k % 4 ? 0.07 : 0.11));
              }
            }
          }),
        );
      /* fût fixe, repère jaune et face avant */
      const rep = (y, h, r) => {
        const o = new T.Mesh(new T.BoxGeometry(0.055, h, 0.03), new T.MeshBasicMaterial({ color: Y }));
        o.position.set(0, y, r);
        return o;
      };
      G.add(
        tour(1.24, 0.42, 1.82, noir),
        rep(1.24, 0.4, 1.82),
        tour(-0.47, 0.4, 1.86, noir),
        rep(-0.47, 0.38, 1.86),
        tour(-2.19, 0.1, 1.96, jau),
        tour(-2.56, 0.62, 2.06, noir, 1.42),
        tour(3.5, 1.3, 1.76, noir, 1.2),
        tour(4.3, 0.3, 1.6, alu, 1.1),
        grav(-0.47, 0.3, 1.863, (x, H) => {
          x.fillStyle = '#fff';
          ft(x, H * 0.6);
          x.fillText('35 MM', X(-0.62), H * 0.71);
          x.fillText('VITRÉ', X(0.6), H * 0.71);
        }),
      );
      const fa = new T.Mesh(
        new T.RingGeometry(1.5, 2.02, 160),
        M(0xffffff, 0.1, 0.5, 0.45, {
          map: tex(2048, 2048, (x) => {
            x.translate(1024, 1024);
            ft(x, 112);
            x.textBaseline = 'middle';
            /* même intervalle entre tous les mots, BTLTMEDIA en haut quand l'objectif nous fait face */
            const mots = [
              ['BTLTMEDIA', '#fff'],
              ['RENNES', css],
              ['SAINT-MALO', '#fff'],
              ['VITRÉ', css],
              ['35', '#fff'],
            ].map(([s, c]) => ({ s, c, l: [...s].map((q) => (x.measureText(q).width + 16) / 890) }));
            const long = (m) => m.l.reduce((a, b) => a + b, 0),
              vide = (2 * PI - mots.reduce((a, m) => a + long(m), 0)) / mots.length;
            let a = -0.42 - long(mots[0]) / 2;
            for (const m of mots) {
              x.fillStyle = m.c;
              m.l.forEach((v, i) => {
                x.save();
                x.rotate(a + v / 2);
                x.fillText(m.s[i], 0, -890);
                x.restore();
                a += v;
              });
              a += vide;
            }
          }),
        }),
      );
      /* lettres aussi blanches que sur l'objectif de l'accueil */
      Object.assign(fa.material, {
        emissive: new T.Color(1, 1, 1),
        emissiveMap: fa.material.map,
        emissiveIntensity: 0.45,
      });
      fa.rotation.x = PI / 2;
      fa.position.y = -2.872;
      G.add(fa);
      /* lentille : bombée, avec la lumière derrière */
      const lu = new T.Mesh(
        new T.CircleGeometry(1.42, 96),
        new T.MeshBasicMaterial({ color: Y, transparent: true, opacity: 0 }),
      );
      lu.rotation.x = PI / 2;
      lu.position.y = -2.3;
      const vg = new T.SphereGeometry(2.6, 96, 32, 0, 2 * PI, PI - 0.58, 0.58);
      const ver = new T.Mesh(
        vg,
        new T.MeshStandardMaterial({
          color: 0x020202,
          metalness: 0,
          roughness: 0.03,
          transparent: true,
          opacity: 0.5,
          envMap: EV,
          envMapIntensity: 1.6,
        }),
      );
      ver.position.y = -0.24;
      const fo = new T.Mesh(new T.CircleGeometry(1.45, 96), new T.MeshBasicMaterial({ color: 0x050505 }));
      fo.rotation.x = PI / 2;
      fo.position.y = -2.28;
      const it = [1.15, 0.86, 0.6].map((r, i) => {
        const o = new T.Mesh(new T.TorusGeometry(r, 0.03, 12, 96), i === 1 ? jau : noir);
        o.rotation.x = PI / 2;
        o.position.y = -2.36 + i * 0.02;
        return o;
      });
      G.add(fo, lu, ...it, ver);
      await Promise.all([R.compileAsync(S, C), document.fonts.load('900 40px Archivo').catch(() => {})]);
      for (const f of graver) {
        await pause();
        f();
      }
      O = { R, S, C, G, b1, b2, b3, MS, key, lu, PAS };
      size();
      PN.insertBefore(R.domElement, PN.querySelector('.act'));
      draw(0);
      requestAnimationFrame(() => R.domElement.classList.add('pret'));
    };

    const cl = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))),
      sm = (x, a, b) => {
        x = cl(x, a, b);
        return x * x * (3 - 2 * x);
      },
      mix = (a, b, t) => a + (b - a) * t;
    /* une bague qui tombe dans son cran : léger dépassement puis arrêt net */
    const cr = (x, a, b) => {
      x = cl(x, a, b);
      return x === 1
        ? 1
        : x < 0.8
          ? 1.03 * sm(x, 0, 0.8)
          : 1 + 0.03 * Math.cos(((x - 0.8) / 0.2) * PI * 1.5) * (1 - (x - 0.8) / 0.2);
    };
    let W = 1,
      H = 1,
      u = 0,
      tu = 0,
      on = false,
      first = true,
      mx = 0,
      my = 0,
      sx = 0,
      sy = 0;
    const k = 2 * Math.tan((13 * PI) / 180),
      /* chaque bloc de texte occupe une part du défilement ; les quatre étapes se partagent le troisième */
      N = 7,
      PL = [
        [0, 1],
        [1, 2],
        [2, 6],
        [6, 7],
      ],
      E = [...SH.querySelectorAll('.pas li')];
    const size = () => {
      W = PN.clientWidth;
      H = PN.clientHeight;
      if (O) {
        O.R.setSize(W, H, false);
        O.C.aspect = W / H;
      }
      first = true;
    };
    const read = () => {
      const r = SH.getBoundingClientRect(),
        h = r.height - H;
      tu = cl(-r.top, 0, h) * (N - 0.3);
    };
    const draw = (t) => {
      const tall = W < H * 1.05,
        jour = sm(u, 1.7, 2.08);
      if (O) rendre(t, tall, jour);
      /* pleine ouverture : la lumière sort par la lentille */
      FL.style.clipPath = `circle(${jour * 175}% at ${tall ? 50 : 72.5}% ${tall ? 56 : 92}%)`;
      SH.classList.toggle('jour', u > 1.9);
      A.forEach((e, i) => {
        const [a, z] = PL[i],
          tot = i === 1 ? 0.16 : 0,
          der = i === A.length - 1,
          v = (i ? sm(u, a + 0.04, a + 0.2) : 1) * (der ? 1 : 1 - sm(u, z - 0.16 - tot, z - 0.03 - tot));
        e.style.opacity = v;
        e.style.visibility = v < 0.01 ? 'hidden' : 'visible';
        e.style.transform = `translateY(${((i ? 1 - sm(u, a + 0.04, a + 0.24) : 0) - (der ? 0 : sm(u, z - 0.18, z))) * 40}px)`;
      });
      const n = Math.max(0, Math.min(3, Math.floor(u - 1.97)));
      E.forEach((e, i) => e.classList.toggle('ici', i === n));
    };
    /* un clic sur une étape y mène directement */
    E.forEach((e, i) => {
      e.onclick = () => {
        const h = SH.offsetHeight - H;
        scrollTo({ top: SH.offsetTop + (h * (2.45 + i)) / (N - 0.3), behavior: 'smooth' });
      };
    });
    const rendre = (t, tall, jour) => {
      const { R, S, C, G, b1, b2, b3, MS, key, lu, PAS } = O,
        c1 = cr(u, 0.12, 0.72),
        c2 = cr(u, 1.06, 1.6),
        et = sm(u, 1.75, 2.15),
        fin = sm(u, 5.86, 6.4);
      b1.rotation.y = 2.85 * (1 - c1);
      b2.rotation.y = 2.52 * (1 - c2);
      b3.rotation.y = -PAS * (cr(u, 2.8, 3.14) + cr(u, 3.8, 4.14) + cr(u, 4.8, 5.14) - (1 - cr(u, 1.7, 2.2)) * 2.6);
      /* fût suspendu à droite sur ordinateur, en haut sur téléphone ; à la fin il se tourne vers nous */
      const HU = H - BARRE, // hauteur libre sous la barre
        lar = tall ? Math.min(W * 0.8, HU * 0.42) : Math.min(W * 0.36, HU * 0.72),
        lf = tall ? Math.min(W * 0.74, HU * 0.42) : Math.min(W * 0.36, HU * 0.72);
      const z = mix(1, tall ? 1.04 : 1.1, et * (1 - fin)),
        d = (4.1 * H) / ((mix(lar, lf, fin) / z) * k) / (z * z) + 2;
      C.position.set(0, 0, d);
      C.lookAt(0, 0, 0);
      const uy = mix(tall ? 0.0 : mix(0.15, 0.42, et), 0, fin),
        /* sur un petit téléphone, le fût remonte pour laisser la place aux quatre étapes */
        oy = (tall ? HU * mix(0.215, 0.2, fin) + Math.max(0, 590 - HU) * 0.57 * et * (1 - fin) : 0) - BARRE / 2;
      C.setViewOffset(W, H, tall ? 0 : -W * 0.225, oy, W, H);
      const w = Math.sin(t * 0.0005);
      G.rotation.set(
        mix(-0.2, -1.22, fin) - sy * 0.04 + w * 0.012,
        mix(sx * 0.08, 0, fin),
        mix(0.09, 0.12, fin) + w * 0.008,
        'ZXY',
      );
      G.rotation.y += fin * 0.42;
      G.position.set(0, uy, -fin * 1.4);
      const am = mix(0.34 + c1 * 0.3 + c2 * 0.3, 1, jour);
      MS.forEach((m) => (m.envMapIntensity = 1.05 * am * m.userData.k));
      key.intensity = 0.6 * PI * am;
      lu.material.opacity = 0.9 * sm(u, 1.3, 1.62) * (1 - fin);
      R.render(S, C);
    };
    const loop = (t) => {
      if (!on) return;
      read();
      u += (tu - u) * (first || Math.abs(tu - u) > 2.5 ? 1 : 0.13);
      first = false;
      if (Math.abs(tu - u) < 0.0005) u = tu;
      sx += (mx - sx) * 0.05;
      sy += (my - sy) * 0.05;
      draw(t);
      requestAnimationFrame(loop);
    };
    SH.classList.add('live');
    const roShow = new ResizeObserver(size);
    roShow.observe(PN);
    size();
    read();
    u = tu;
    draw(0);
    const ioShow = new IntersectionObserver(
      (e) => {
        const v = e[0].isIntersecting;
        if (v && !on) {
          on = true;
          first = true;
          requestAnimationFrame(loop);
        } else if (!v) on = false;
      },
      { rootMargin: '20%' },
    );
    ioShow.observe(PN);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        mx = (e.clientX / innerWidth) * 2 - 1;
        my = (e.clientY / innerHeight) * 2 - 1;
      }
    });
    btlt3d
      .then(pause)
      .then(construire)
      .catch((e) => console.warn('Bagues indisponibles', e));
  } catch (e) {
    console.warn('Scène 2 indisponible', e);
    document.getElementById('approche').classList.remove('live');
  }
