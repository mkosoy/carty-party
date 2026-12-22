export async function initTitle() {
  // snow canvas
  const canvas = document.getElementById('title-snow');
  const ctx = canvas.getContext('2d');
  let w, h;
  const resize = () => { w = canvas.width = canvas.clientWidth; h = canvas.height = canvas.clientHeight; };
  resize();
  window.addEventListener('resize', resize);
  const flakes = Array.from({ length: 85 }, () => ({
    x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, s: 0.02 + Math.random() * 0.06, drift: Math.random() * 2,
  }));
  let alive = true;
  const draw = (t) => {
    if (!alive) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,249,234,.5)';
    for (const f of flakes) {
      f.y += f.s / 100;
      if (f.y > 1.02) f.y = -0.02;
      const x = (f.x + Math.sin(t / 1600 + f.drift) * 0.02) * w;
      ctx.beginPath();
      ctx.arc(x, f.y * h, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  const browse = document.getElementById('browse');
  document.getElementById('browse-games').onclick = () => browse.showModal();
  browse.addEventListener('click', (event) => {
    if (event.target === browse) browse.close();
  });

  // completion stars on venues you've finished — progress you can see
  for (const btn of document.querySelectorAll('.mg-btn[data-scene]')) {
    if (localStorage.getItem('cp-done-' + btn.dataset.scene)) btn.classList.add('done-venue');
  }

  return {
    stop() {
      alive = false;
      browse.close();
      window.removeEventListener('resize', resize);
    },
  };
}
