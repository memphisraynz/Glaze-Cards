(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const c = mk('popups', 0),
      q = (s) => c.shadowRoot.querySelector(s),
      k = (s) => q(s).click();
    await W(100);
    const ck = (n, a) => o.push((a ? 'ok ' : 'FAIL ') + n);
    k('[data-t="light.bathroom"]');
    ck('light on', calls.at(-1)[0] == 'light.turn_on');
    ck('optimistic', q('[data-t="light.bathroom"]').classList.contains('on'));
    k('[data-t="fan.living"]');
    ck('fan off', calls.at(-1)[0] == 'fan.turn_off');
    k('[data-t="climate.living"]');
    ck('ac off', calls.at(-1)[1].hvac_mode == 'off');
    k('[data-t="climate.living"]');
    ck('ac restores dry', calls.at(-1)[1].hvac_mode == 'dry');
    k('[data-d$="|1"]');
    k('[data-d$="|1"]');
    await W(600);
    ck(
      'temp 25 once',
      calls.at(-1)[1].temperature == 25 && calls.filter((x) => x[0] == 'climate.set_temperature').length == 1,
    );
    k('[data-o=say]');
    k('[data-i="switch.pump"]');
    ck('pump only opens info', infos.at(-1) == 'switch.pump' && !calls.some((x) => x[2] == 'switch.pump'));
    k('[data-t="cover.gate"]');
    ck('gate toggle', calls.at(-1)[0] == 'cover.toggle');
    k('[data-x]');
    ck('no gate on main screen', !q('[data-t="cover.gate"]'));
    k('[data-o=play]');
    ck('popup', q('.pop h2').textContent == 'Play Room');
    k('.pop [data-f$="|3"]');
    ck('fan 60%', calls.at(-1)[1].percentage == 60);
    let r = q('.pop [data-r]');
    r.value = 45;
    r.dispatchEvent(new Event('input', { bubbles: true }));
    c.push();
    ck('no redraw mid-drag', q('.pop [data-r]') === r);
    r.dispatchEvent(new Event('change', { bubbles: true }));
    ck('dim 45', calls.at(-1)[1].brightness_pct == 45);
    ck('shows 45', q('.pop em').textContent == '45%');
    r = q('.pop [data-r]');
    r.value = 0;
    r.dispatchEvent(new Event('change', { bubbles: true }));
    ck('0 is off', calls.at(-1)[0] == 'light.turn_off');
    k('.veil');
    ck('closes', !q('.pop'));
    const b = q('[data-t="light.bathroom"]'),
      n = calls.length;
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await W(560);
    b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    b.click();
    ck('hold = info, no toggle', infos.at(-1) == 'light.bathroom' && calls.length == n);
    k('[data-o=say]');
    k('[data-say]');
    ck('empty not sent', calls.length == n);
    q('.txt').value = 'Dinner <b>"now"';
    q('.txt').dispatchEvent(new Event('input', { bubbles: true }));
    k('[data-say]');
    await W(20);
    ck('announce', calls.at(-2)[1].value == 'Dinner <b>"now"' && calls.at(-1)[2] == 'script.announce' && !q('.pop'));
    await W(4300);
    ck('reverts if HA never confirms', !q('[data-t="light.bathroom"]').classList.contains('on'));
    for (const l of ['popups', 'stack', 'risers'])
      for (const m of [null, all])
        for (const op of [null, 'living', 'play', 'main', 'kids', 'bath', 'say']) {
          const d = mk(l, 0, m, op);
          await W(40);
          const p = d.shadowRoot.querySelector('.ph').getBoundingClientRect(),
            k = d.shadowRoot.querySelector('.top').lastElementChild.getBoundingClientRect(),
            lb = [...d.shadowRoot.querySelectorAll('.sh.last .hd')].at(-1)?.getBoundingClientRect().bottom || 0,
            s = d.shadowRoot.querySelector('.st'),
            g = [...d.shadowRoot.querySelectorAll('.k')].some(
              (x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1,
            );
          if (
            k.right > p.right - 10 ||
            d.shadowRoot.querySelector('.top').scrollWidth > p.width + 1 ||
            lb > p.bottom + 1 ||
            g ||
            (s && s.scrollHeight > s.clientHeight + 31)
          )
            o.push('FAIL fit ' + [l, m ? 'all' : 'real', op, innerHeight, s && s.scrollHeight - s.clientHeight, g]);
          d.closest?.('.w');
          d.parentElement.parentElement.remove();
        }
    o.push('fit checked at ' + innerHeight);
  } catch (e) {
    o.push('ERR ' + e.stack);
  }
  document.title = 'T:' + o.join(' | ');
})();
