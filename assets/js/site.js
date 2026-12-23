/* image de l'objectif, menu et lien actif */
const BARRE = 72; /* place prise en haut par la barre flottante, comme --barre dans site.css */
/* centre (cx, cy, depuis le milieu de l'écran) et diamètre de l'objectif ; sur téléphone, il occupe la place libre au-dessus du titre */
const cadre = () => {
  const W = stage.clientWidth,
    H = stage.clientHeight,
    y0 = BARRE + 10,
    y1 = intro.offsetTop;
  return W < H * 0.95
    ? { cx: W * 0.07, cy: (y0 + y1) / 2 - H / 2 - 8, cs: Math.min(W * 0.76, (y1 - y0) * 0.8) }
    : { cx: W * 0.28, cy: BARRE / 2 + (H - BARRE) * 0.03, cs: Math.min((H - BARRE) * 0.66, W * 0.37) };
};
{
  const $ = (i) => document.getElementById(i);
  const AW = 1.2259,
    AX = -0.0772,
    AY = 0.0735;
  /* l'image occupe exactement la place que prendra l'objectif 3D */
  const poser = () => {
    const a = $('affiche');
    if (!a) return;
    const W = stage.clientWidth,
      H = stage.clientHeight,
      { cx, cy, cs: d } = cadre();
    a.style.cssText = `width:${d * AW}px;left:${W / 2 + cx + d * AX}px;top:${H / 2 + cy + d * AY}px`;
  };
  poser();
  new ResizeObserver(poser).observe(stage);
  document.fonts?.ready.then(poser);

  /* barre de navigation : lien actif et menu mobile */
  {
    const h = $('haut'),
      I = [...h.querySelectorAll('nav a')].filter((a) => a.hash);
    let q = 0;
    const maj = () => {
      q = 0;
      const y = (s) => document.querySelector(s).getBoundingClientRect().top;
      let c = null;
      for (const a of I) if (y(a.hash) <= (a.hash === '#faq' ? innerHeight * 0.4 : 70)) c = a;
      if (y('#contact') < innerHeight * 0.4) c = null;
      I.forEach((a) => (a === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    addEventListener(
      'scroll',
      () => {
        q ||= requestAnimationFrame(maj);
      },
      { passive: true },
    );
    addEventListener('resize', maj);
    maj();
    const B = $('burger'),
      M = $('menu'),
      set = (o) => {
        M.classList.toggle('open', o);
        B.setAttribute('aria-expanded', o);
        document.body.style.overflow = o ? 'hidden' : '';
      };
    B.onclick = () => set(!M.classList.contains('open'));
    M.onclick = (e) => {
      if (e.target.closest('a')) set(false);
    };
    /* un appui à côté du menu le referme */
    addEventListener('pointerdown', (e) => {
      if (!h.contains(e.target)) set(false);
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && M.classList.contains('open')) {
        set(false);
        B.focus();
      }
    });
    matchMedia('(min-width:1021px)').addEventListener('change', () => set(false));
  }

  /* vidéo : version verticale sur téléphone ; l'affiche laisse place au lecteur au clic, et la lecture s'arrête quand on quitte la section */
  {
    const v = $('film'),
      b = $('lire'),
      lecture = (o) => {
        b.hidden = o;
        $('video').classList.toggle('lecture', o);
      };
    const tel = matchMedia('(max-width: 600px) and (orientation: portrait)'),
      large = v.querySelector('source').getAttribute('src'),
      format = () => $('video').classList.toggle('vertical', tel.matches),
      charger = () => {
        const src = tel.matches ? v.dataset.telephone : large;
        if (v.getAttribute('src') !== src) v.src = src;
      };
    lecture(false);
    format();
    /* téléphone tourné pendant la lecture : on reprend au même moment dans l'autre format */
    tel.addEventListener('change', () => {
      if (document.fullscreenElement || v.webkitDisplayingFullscreen) return;
      format();
      if (!b.hidden) return;
      const t = v.currentTime,
        joue = !v.paused;
      charger();
      v.onloadedmetadata = () => {
        v.onloadedmetadata = null;
        v.currentTime = t;
        if (joue) v.play();
      };
      v.load();
      if (joue) v.scrollIntoView({ block: 'end', behavior: 'instant' });
    });
    b.onclick = () => {
      charger();
      lecture(true);
      v.play();
      v.focus({ preventScroll: true });
    };
    v.onplay = () => lecture(true);
    v.onended = () => {
      if (!document.fullscreenElement) lecture(false);
    };
    new IntersectionObserver((e) => {
      if (!e[0].isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) v.pause();
    }).observe(v);
  }
}
