// Mobil og tablet: joystick, hvor venstre tommel lander, kig rundt med højre, og fire knapper.
const finger = { x: 0, y: 0 };
{
  const lag = document.getElementById('finger'), pind = document.getElementById('pind'), knop = pind.firstElementChild, R = 56, SES = new Map();
  const vis = () => { document.body.classList.add('finger'); start.querySelector('small')?.remove(); if (start.firstChild) start.firstChild.textContent = start.firstChild.textContent.replace('Klik', 'Tryk'); };
  if (matchMedia('(pointer: coarse)').matches) vis();
  const flytPind = (f, x, y) => {
    let dx = x - f.x, dy = y - f.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    finger.x = Math.abs(dx) < 8 ? 0 : dx / R; finger.y = Math.abs(dy) < 8 ? 0 : -dy / R; knop.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  addEventListener('pointerdown', p => {
    if (p.pointerType === 'mouse' || p.target.closest('#hjem')) return;
    p.preventDefault(); vis(); start.hidden = true;
    const k = p.target.closest('[data-gor]');
    if (k) { tryk[k.dataset.gor] = true; k.classList.add('on'); SES.set(p.pointerId, { k }); if (navigator.vibrate) navigator.vibrate(8); return; }
    const venstre = p.clientX < innerWidth * 0.45 && ![...SES.values()].some(f => f.pind);
    SES.set(p.pointerId, { pind: venstre, x: p.clientX, y: p.clientY });
    if (venstre) { pind.style.left = p.clientX + 'px'; pind.style.top = p.clientY + 'px'; pind.classList.add('on'); }
  });
  addEventListener('pointermove', p => {
    const f = SES.get(p.pointerId); if (!f || f.k) return;
    if (f.pind) return flytPind(f, p.clientX, p.clientY);
    drejKam((p.clientX - f.x) * 0.0065, (p.clientY - f.y) * 0.005); f.x = p.clientX; f.y = p.clientY;
  });
  const slip = p => { const f = SES.get(p.pointerId); if (!f) return; SES.delete(p.pointerId); if (f.k) f.k.classList.remove('on'); if (f.pind) { finger.x = finger.y = 0; knop.style.transform = pind.style.left = pind.style.top = ''; pind.classList.remove('on'); } };
  addEventListener('pointerup', slip); addEventListener('pointercancel', slip);
  addEventListener('blur', () => { for (const id of [...SES.keys()]) slip({ pointerId: id }); });
  for (const n of ['touchmove', 'gesturestart']) document.addEventListener(n, k => k.preventDefault(), { passive: false });
  // Første tryk: fuld skærm på tværs, hvor telefonen kan det
  addEventListener('pointerup', p => { if (p.pointerType === 'mouse' || p.target.closest('#hjem') || !document.fullscreenEnabled || document.fullscreenElement || finger.fuld) return; finger.fuld = true; Promise.resolve(document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => screen.orientation.lock('landscape')).catch(() => {}); });
}
