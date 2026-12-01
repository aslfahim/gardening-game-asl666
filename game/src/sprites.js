// Starlight Greenhouse — canvas-drawn original sprites.
// Every plant, the watering can and the dome are drawn with paths, no images.
const Sprites = (() => {
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function star(ctx, cx, cy, r, points, color, rot = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = rot + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function leaf(ctx, x, y, len, ang, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.35, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.35, 0, 0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  // Draw one crop at growth stage 0..3 inside a bed rect.
  function drawCrop(ctx, crop, stage, bx, by, bw, bh, t, glowing) {
    const cx = bx + bw / 2;
    const soilY = by + bh - 14;
    if (stage === 0) return;
    if (stage === 1) {
      // Sprout: two tiny leaves.
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, soilY);
      ctx.quadraticCurveTo(cx - 2, soilY - 14, cx - 6, soilY - 20);
      ctx.moveTo(cx, soilY);
      ctx.quadraticCurveTo(cx + 2, soilY - 14, cx + 6, soilY - 20);
      ctx.stroke();
      leaf(ctx, cx, soilY - 18, 12, -0.7, crop.sprout);
      leaf(ctx, cx, soilY - 18, 12, Math.PI + 0.7, crop.sprout);
      return;
    }
    const sway = Math.sin(t / 600 + cx) * 2;
    // Stem
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = stage === 2 ? 4 : 5;
    ctx.beginPath();
    ctx.moveTo(cx, soilY);
    ctx.quadraticCurveTo(cx + sway, soilY - (bh * 0.45), cx + sway * 1.5, soilY - (bh * (stage === 2 ? 0.55 : 0.72)));
    ctx.stroke();
    const topY = soilY - bh * (stage === 2 ? 0.55 : 0.72);
    leaf(ctx, cx, soilY - bh * 0.3, 26, -0.6, crop.leaf);
    leaf(ctx, cx, soilY - bh * 0.42, 26, Math.PI + 0.6, crop.leaf);
    leaf(ctx, cx, soilY - bh * 0.5, 22, -1.2, crop.leaf);
    if (stage === 2) {
      // Buds: small unopened stars.
      star(ctx, cx + sway * 1.5, topY, 7, 5, crop.fruit, 0);
      star(ctx, cx - 14, topY + 8, 5, 5, crop.fruit, 0);
      return;
    }
    // Mature: glowing star-fruit.
    if (glowing) {
      const pulse = 0.5 + 0.3 * Math.sin(t / 350);
      ctx.save();
      ctx.globalAlpha = 0.25 + pulse * 0.2;
      ctx.fillStyle = crop.glow;
      ctx.beginPath();
      ctx.arc(cx + sway * 1.5, topY - 4, 26 + pulse * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    star(ctx, cx + sway * 1.5, topY - 2, 15, 5, crop.fruit, t / 1500);
    star(ctx, cx - 16, topY + 12, 10, 5, crop.fruit, 0.4);
    star(ctx, cx + 18, topY + 14, 9, 5, crop.fruit, -0.3);
    ctx.fillStyle = '#fff8';
    ctx.beginPath();
    ctx.arc(cx + sway * 1.5 - 4, topY - 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // The watering can, drawn tilted as if pouring. scale ~1 = 64px wide.
  function drawWateringCan(ctx, x, y, scale, tilt, droplets) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    // Body
    ctx.fillStyle = '#74c0fc';
    rr(ctx, -26, -14, 44, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Highlight
    ctx.fillStyle = '#a5d8ff';
    rr(ctx, -22, -10, 36, 8, 4);
    ctx.fill();
    // Spout
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.quadraticCurveTo(34, -14, 40, -2);
    ctx.stroke();
    // Rose head
    ctx.fillStyle = '#4dabf7';
    ctx.beginPath();
    ctx.arc(42, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1971c2';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(38 + i * 2, -3 + (i % 2) * 6, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Handle
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -10);
    ctx.quadraticCurveTo(-38, -22, -24, -26);
    ctx.stroke();
    ctx.restore();
    // Droplets falling from the rose
    if (droplets) {
      ctx.fillStyle = '#74c0fc';
      for (let i = 0; i < 5; i++) {
        const dx = 46 + i * 3 - 6;
        const dy = 12 + ((i * 17 + Math.floor(Date.now() / 90) * 9) % 46);
        ctx.beginPath();
        ctx.arc(x + dx * scale, y + dy * scale, 2.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Twinkling starfield for the night sky above the dome.
  function drawStars(ctx, w, h, t, seed) {
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 70; i++) {
      const x = rnd() * w;
      const y = rnd() * h * 0.5;
      const r = 0.6 + rnd() * 1.6;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 700 + i));
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle = i % 7 === 0 ? '#ffd43b' : '#e7f5ff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { rr, star, leaf, drawCrop, drawWateringCan, drawStars };
})();
