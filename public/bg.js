// The background: the web as a field of drifting points. Most are dim. The few you vouch for
// are bright, and thin lines join them into a constellation. It reacts gently to the pointer.
const canvas = document.getElementById('field');
const ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let w = 0, h = 0, dpr = 1, nodes = [], pointer = null, raf = 0;

function seed() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = canvas.clientWidth; h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const count = Math.round(Math.min(150, (w * h) / 9000));
  nodes = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * w, y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16,
    trusted: i % 4 === 0, r: 0.8 + Math.random() * 0.9,
  }));
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const reach = Math.min(190, w * 0.22);
  const trusted = nodes.filter((n) => n.trusted);

  ctx.lineWidth = 1;
  for (let i = 0; i < trusted.length; i++) {
    for (let j = i + 1; j < trusted.length; j++) {
      const a = trusted[i], b = trusted[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > reach) continue;
      ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - d / reach)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  for (const n of nodes) {
    const near = pointer ? Math.max(0, 1 - Math.hypot(n.x - pointer.x, n.y - pointer.y) / 160) : 0;
    if (n.trusted) {
      ctx.fillStyle = `rgba(255,255,255,${0.75 + near * 0.25})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 0.7 + near * 1.4, 0, 7); ctx.fill();
      if (near > 0.05) {
        ctx.strokeStyle = `rgba(255,255,255,${near * 0.55})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, 7 + near * 5, 0, 7); ctx.stroke();
      }
    } else {
      ctx.fillStyle = `rgba(255,255,255,${0.16 - near * 0.1})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.fill();
    }
  }
}

function tick() {
  for (const n of nodes) {
    n.x += n.vx; n.y += n.vy;
    if (n.x < -10) n.x = w + 10; else if (n.x > w + 10) n.x = -10;
    if (n.y < -10) n.y = h + 10; else if (n.y > h + 10) n.y = -10;
  }
  draw();
  raf = requestAnimationFrame(tick);
}

function start() {
  cancelAnimationFrame(raf);
  seed();
  if (still) draw(); else tick();
}
addEventListener('resize', start);
addEventListener('pointermove', (e) => {
  const box = canvas.getBoundingClientRect();
  pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
  if (still) draw();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelAnimationFrame(raf); else if (!still) { cancelAnimationFrame(raf); tick(); }
});
start();
