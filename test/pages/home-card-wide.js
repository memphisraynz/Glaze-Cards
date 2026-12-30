(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    for (const wd of [600, 1000, 1280, 1414, 1900].filter(
      (w) => w == Math.min(1900, innerWidth) || (w == 600 && innerWidth > 1800),
    ))
      for (const l of ['popups', 'stack', 'risers'])
        for (const m of [null, all])
          for (const op of [null, 'kids', 'main', 'say']) {
            const d = mk(l, 0, m, op, wd);
            await W(40);
            const R = d.shadowRoot,
              p = R.querySelector('.ph').getBoundingClientRect(),
              bad = [];
            if (wd >= 1000 != !!R.querySelector('.desk')) bad.push('mode');
            if (p.width < wd - 1) bad.push('bg');
            for (const b of R.querySelectorAll('.ct button,.bs button,.top button,.ct label,h2')) {
              const r = b.getBoundingClientRect(),
                c = (b.closest('.sh,.k,.pop') || R.querySelector('.ph')).getBoundingClientRect();
              if (getComputedStyle(b).visibility != 'hidden' && b.scrollWidth > b.clientWidth + 1)
                bad.push('clip ' + b.textContent.trim());
              if (r.right > c.right + 1 || r.left < c.left - 1) bad.push('out ' + b.textContent.trim());
              if (r.bottom > innerHeight + 1) bad.push('below ' + b.textContent.trim());
            }
            const cs = [...R.querySelectorAll('.bands .sh')];
            cs.forEach((c, i) => {
              if (cs[i + 1])
                for (const b of c.querySelectorAll('button:not(.open)'))
                  if (b.getBoundingClientRect().bottom > cs[i + 1].getBoundingClientRect().top + 1)
                    bad.push('covered ' + b.textContent.trim());
            });
            if (bad.length)
              o.push('FAIL ' + [l, m ? 'all' : 'real', op, wd, innerHeight] + ' ' + [...new Set(bad)].slice(0, 6));
            d.parentElement.parentElement.remove();
          }
    o.push('wide checked ' + innerHeight);
  } catch (e) {
    o.push('ERR ' + e.stack);
  }
  document.title = 'T:' + o.join(' | ');
})();
