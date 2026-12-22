/* menu, lien actif et diaphragme de secours */
{
  const $ = (i) => document.getElementById(i),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* diaphragme à 9 lames : même géométrie en SVG et en 3D */
  const N = 9,
    PV = 1.32,
    rad = Math.PI / 180;
  const lame = (ri = 1.02, ro = 1.62, a = -6 * rad, b = 150 * rad) => {
    const q = (r, t) => `${(r * Math.cos(t)).toFixed(3)} ${(r * Math.sin(t)).toFixed(3)}`;
    return `M${q(ri, a)}A${ri} ${ri} 0 0 1 ${q(ri, b)}L${q(ro, b)}A${ro} ${ro} 0 0 0 ${q(ro, a)}z`;
  };
  const lames = (deg, f = '#161616', st = '#fff') =>
    Array.from(
      { length: N },
      (_, i) =>
        `<path class="lm" transform="rotate(${i * 40}) rotate(${deg} ${PV} 0)" d="${lame()}" fill="${f}" stroke="${st}" stroke-width=".014"/>`,
    ).join('');
  let uid = 0;
  const iris = (deg, back = 'var(--y)') => {
    const c = 'ic' + uid++;
    return `<svg viewBox="-1.62 -1.62 3.24 3.24" aria-hidden="true"><defs><clipPath id="${c}"><circle r="1.3"/></clipPath></defs><circle r="1.6" fill="#0a0a0a"/><circle r="1.3" fill="${back}"/><g clip-path="url(#${c})">${lames(deg)}</g><circle r="1.45" fill="none" stroke="#0a0a0a" stroke-width=".3"/><circle r="1.46" fill="none" stroke="#fff" stroke-width=".07" stroke-dasharray=".012 .09"/></svg>`;
  };
  $('fb').innerHTML = iris(26, '#fff');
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
        if (o) M.style.height = innerHeight - h.getBoundingClientRect().bottom + 'px';
        M.classList.toggle('open', o);
        B.setAttribute('aria-expanded', o);
        document.body.style.overflow = o ? 'hidden' : '';
      };
    B.onclick = () => set(!M.classList.contains('open'));
    M.onclick = (e) => {
      if (e.target.closest('a')) set(false);
    };
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && M.classList.contains('open')) {
        set(false);
        B.focus();
      }
    });
    matchMedia('(min-width:941px)').addEventListener('change', () => set(false));
  }
}
