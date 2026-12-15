// Project a curved leaf into the decorative strip on the right. All points
// on a vein use the same surface as the outline and central rib.
function paint(ctx, width, height, turn, tilt, progress) {
  const narrow = width < 720;
  const length = Math.min(height * 1.37, width * (narrow ? 0.92 : 0.71));
  const breadth = length * 0.213;
  const cx = width * (narrow ? 0.956 : 0.88);
  const cy = height * 0.51;
  const axis = (narrow ? 0.42 : 0.595) + tilt * 0.105;
  const sin = Math.sin(axis),
    cos = Math.cos(axis);
  const twist = 0.25 + turn * 0.82;
  const extent = Math.min(1, progress * 1.25);
  const strength = Math.min(1, progress * 2);

  function point(t, u) {
    const wave = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.86);
    const angle = twist + (t - 0.5) * 0.81;
    const along = (t - 0.5) * length;
    const across =
      breadth *
      wave *
      (u * (1 - 0.12 * Math.abs(u)) + 0.16 * Math.cos(t * 4.9));
    const z =
      wave * breadth * (0.35 * u * u - 0.2 + tilt * 0.24 - 0.19 * Math.abs(u));
    const side = across * Math.cos(angle) + z * Math.sin(angle);
    const depth =
      z * Math.cos(angle) -
      across * Math.sin(angle) +
      wave * tilt * length * 0.05;
    const perspective = 850 / (850 - depth);
    return [
      cx + (sin * along + cos * side) * perspective,
      cy + (-cos * along + sin * side) * perspective,
    ];
  }
  function stroke(curve, steps, alpha, weight) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) ctx.lineTo(...curve(i / steps));
    ctx.lineWidth = weight;
    ctx.strokeStyle = `rgba(249,218,148,${alpha * strength})`;
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const tint = ctx.createLinearGradient(
      cx - breadth,
      cy + 31,
      cx + breadth,
      cy - 31,
    );
    tint.addColorStop(0, "#153f31a6");
    tint.addColorStop(0.53 - turn * 0.35 + side * 0.08, "#d1b35145");
    tint.addColorStop(1, "#164036a1");
    ctx.beginPath();
    for (let i = 0; i <= 52; i++) ctx.lineTo(...point(i / 52, side));
    for (let i = 52; i >= 0; i--) ctx.lineTo(...point(i / 52, 0));
    ctx.closePath();
    ctx.globalAlpha = progress * progress;
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.globalAlpha = 1;
    const veins = narrow ? 26 : 37;
    for (let i = 1; i <= veins; i++) {
      const base = i / (veins + 2);
      const growth = Math.min(1, (progress - base * 0.73) * 4);
      if (growth <= 0) break;
      const glint = Math.exp(
        -((base - (0.51 + tilt * 0.23 + turn * 0.14)) ** 2) / 0.027,
      );
      stroke(
        (fraction) => {
          const u = fraction * growth;
          return point(
            base + Math.sin(base * Math.PI) * (0.19 * u + 0.04 * u * u),
            u * side,
          );
        },
        14,
        0.12 + (side > 0 ? 0.13 : 0) + glint * 0.31,
        0.8,
      );
    }
    stroke((t) => point(t * extent, side), 64, 0.56, 1.15);
  }
  stroke((t) => point(t * extent, 0), 64, 0.76, 1.4);
}

export function attachFooterLeaf(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !window.ResizeObserver) return;
  const area = canvas.closest(".leaf-footer-invite");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false,
    frame = 0,
    last = 0,
    progress = 0;
  let turn = 0,
    tilt = 0,
    goalX = 0,
    goalY = 0;
  let width, height, offset, ratio;

  function schedule() {
    if (visible && !document.hidden && !frame)
      frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!visible || !width || !height || document.hidden) return;
    const dt = Math.max(1, Math.min(50, now - last));
    last = now;
    const ease = 1 - Math.exp(-dt / 145);
    if (motion.matches) {
      turn = tilt = goalX = goalY = 0;
      progress = 1;
    } else {
      turn += (goalX - turn) * ease;
      tilt += (goalY - tilt) * ease;
      progress = Math.min(1, progress + dt / 2050);
    }
    ctx.setTransform(ratio, 0, 0, ratio, -offset * ratio, 0);
    ctx.clearRect(offset, 0, width - offset + 1, height + 1);
    paint(ctx, width, height, turn, tilt, 1 - (1 - progress) ** 2);
    if (progress < 1 || Math.abs(goalX - turn) + Math.abs(goalY - tilt) > 0.002)
      schedule();
  }
  function resize() {
    width = area.clientWidth;
    height = area.clientHeight;
    offset = width - canvas.clientWidth;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.ceil((width - offset) * ratio);
    canvas.height = Math.ceil(height * ratio);
    schedule();
  }
  function follow(e) {
    if (!visible || motion.matches || e.pointerType === "touch") return;
    const rect = area.getBoundingClientRect();
    const unit = (v) => Math.max(-1, Math.min(1, v));
    goalX = unit(((e.clientX - rect.left) * 2) / rect.width - 1);
    goalY = unit(1 - ((e.clientY - rect.top) * 2) / rect.height);
    schedule();
  }
  function rest() {
    goalX = goalY = 0;
    schedule();
  }
  function reveal(inView) {
    visible = inView;
    if (visible) resize();
    else {
      cancelAnimationFrame(frame);
      frame = last = progress = turn = tilt = goalX = goalY = 0;
    }
  }
  const size = new ResizeObserver(() => {
    if (visible) resize();
  });
  size.observe(area);
  const observer = window.IntersectionObserver
    ? new IntersectionObserver((entries) =>
        reveal(entries.at(-1).isIntersecting),
      )
    : null;
  if (observer) observer.observe(area);
  else reveal(true);
  canvas.dataset.ready = "true";
  area.addEventListener("pointermove", follow);
  area.addEventListener("pointerleave", rest);
  area.addEventListener("pointercancel", rest);
  motion.addEventListener("change", rest);
  document.addEventListener("visibilitychange", schedule);
  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    size.disconnect();
    area.removeEventListener("pointermove", follow);
    area.removeEventListener("pointerleave", rest);
    area.removeEventListener("pointercancel", rest);
    motion.removeEventListener("change", rest);
    document.removeEventListener("visibilitychange", schedule);
    delete canvas.dataset.ready;
  };
}
