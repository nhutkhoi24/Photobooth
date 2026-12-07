export interface GridSlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const GRID_2X2_SLOTS: GridSlotRect[] = [
  { x: 42, y: 38, w: 252, h: 332 },
  { x: 306, y: 38, w: 252, h: 332 },
  { x: 42, y: 382, w: 252, h: 332 },
  { x: 306, y: 382, w: 252, h: 332 },
];

export type GridShape = 'arch' | 'rounded' | 'rect';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ir = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 4 / 3;
  const sr = w / h;
  let dw = w;
  let dh = h;
  let ox = x;
  let oy = y;
  if (ir > sr) {
    dh = h;
    dw = h * ir;
    ox = x - (dw - w) / 2;
  } else {
    dw = w;
    dh = w / ir;
    oy = y - (dh - h) / 2;
  }
  ctx.drawImage(img, ox, oy, dw, dh);
}

function drawSlotPath(
  ctx: CanvasRenderingContext2D,
  slot: GridSlotRect,
  shape: GridShape,
  radius = 24
) {
  if (shape === 'arch') {
    const archR = slot.w / 2;
    ctx.beginPath();
    ctx.moveTo(slot.x, slot.y + slot.h);
    ctx.lineTo(slot.x, slot.y + archR);
    ctx.arc(slot.x + archR, slot.y + archR, archR, Math.PI, 0, false);
    ctx.lineTo(slot.x + slot.w, slot.y + slot.h);
    ctx.closePath();
    return;
  }
  if (shape === 'rounded') {
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, radius);
    return;
  }
  ctx.beginPath();
  ctx.rect(slot.x, slot.y, slot.w, slot.h);
}

async function renderSlots(
  ctx: CanvasRenderingContext2D,
  photoUrls: string[],
  shape: GridShape,
  borderColor: string,
  borderWidth = 3.5,
  radius = 24
) {
  const imgs = await Promise.all(photoUrls.map((u) => loadImage(u)));
  GRID_2X2_SLOTS.forEach((slot, i) => {
    const img = imgs[i] ?? imgs[0];
    if (!img) return;
    ctx.save();
    drawSlotPath(ctx, slot, shape, radius);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    drawCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
    ctx.restore();

    if (borderWidth > 0) {
      ctx.save();
      drawSlotPath(ctx, slot, shape, radius);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.stroke();
      ctx.restore();
    }
  });
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const a = (i * Math.PI) / 4;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGradCap(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#1E3A5F';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(18, -2);
  ctx.lineTo(0, 6);
  ctx.lineTo(-18, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-9, 3, 18, 7);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -1);
  ctx.lineTo(16, 10);
  ctx.stroke();
  ctx.restore();
}

function drawDaisy(ctx: CanvasRenderingContext2D, cx: number, cy: number, petalColor = '#FFFFFF', centerColor = '#FACC15') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = petalColor;
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.ellipse(0, -8, 3.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRings(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-5, 1, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5, -1, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawScallopBorder(ctx: CanvasRenderingContext2D, W: number, H: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  const r = 10;
  for (let x = 14; x < W - 14; x += r * 2) {
    ctx.beginPath();
    ctx.arc(x + r, 10, r, 0, Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r, H - 10, r, Math.PI, 0, false);
    ctx.stroke();
  }
  for (let y = 14; y < H - 14; y += r * 2) {
    ctx.beginPath();
    ctx.arc(10, y + r, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - 10, y + r, r, Math.PI / 2, -Math.PI / 2, false);
    ctx.stroke();
  }
  ctx.restore();
}

function makeCanvas(W = 600, H = 960): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return [canvas, canvas.getContext('2d')!];
}

export async function renderGradNavy(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#192B4D';
  ctx.fillRect(0, 0, 600, 960);
  await renderSlots(ctx, photoUrls, 'arch', '#D8B878', 3.5);
  ctx.fillStyle = '#F2D27A';
  ctx.textAlign = 'center';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('Class of 2026', 300, 822);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 16px "Inter", sans-serif';
  ctx.fillText('Heartfelt congratulations, grads', 300, 864);
  drawSparkle(ctx, 100, 810, 14, '#7DD3FC');
  drawSparkle(ctx, 500, 810, 16, '#FACC15');
  return canvas.toDataURL('image/png');
}

export async function renderGradCream(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#F4EFE4';
  ctx.fillRect(0, 0, 600, 960);
  await renderSlots(ctx, photoUrls, 'arch', '#2B3F60', 3);
  ctx.fillStyle = '#2B3F60';
  ctx.textAlign = 'center';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('CONGRATULATIONS', 300, 818);
  ctx.fillStyle = '#D97736';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Congrats, grad 2026', 300, 858);
  drawGradCap(ctx, 76, 886);
  drawSparkle(ctx, 524, 886, 14, '#F59E0B');
  return canvas.toDataURL('image/png');
}

export async function renderGradMint(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#DFF5EC';
  ctx.fillRect(0, 0, 600, 560);
  ctx.fillStyle = '#FCE6EC';
  ctx.fillRect(0, 560, 600, 400);
  await renderSlots(ctx, photoUrls, 'arch', '#FFFFFF', 4);
  ctx.fillStyle = '#256B4E';
  ctx.textAlign = 'center';
  ctx.font = '700 38px "Inter", sans-serif';
  ctx.fillText('Congrats, grad!', 300, 824);
  ctx.fillStyle = '#6B7280';
  ctx.font = '500 16px "Inter", sans-serif';
  ctx.fillText('2026  •  a new beginning', 300, 864);
  drawGradCap(ctx, 84, 836);
  drawDaisy(ctx, 514, 836);
  return canvas.toDataURL('image/png');
}

export async function renderGradChalk(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#244532';
  ctx.fillRect(0, 0, 600, 960);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 24; x < 600; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 960);
    ctx.stroke();
  }
  for (let y = 24; y < 960; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(600, y);
    ctx.stroke();
  }
  await renderSlots(ctx, photoUrls, 'rounded', '#FFFFFF', 4, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'italic 700 36px Georgia, serif';
  ctx.fillText('congrats, grad!', 300, 824);
  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 16px "Inter", sans-serif';
  ctx.fillText('You really did it', 300, 864);
  drawSparkle(ctx, 94, 816, 13, '#93C5FD');
  drawSparkle(ctx, 506, 816, 15, '#FACC15');
  return canvas.toDataURL('image/png');
}

export async function renderGradPlaid(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#213B6E';
  ctx.fillRect(0, 0, 600, 960);
  ctx.fillStyle = 'rgba(210, 56, 56, 0.35)';
  for (let x = 0; x < 600; x += 44) ctx.fillRect(x, 0, 14, 960);
  for (let y = 0; y < 960; y += 44) ctx.fillRect(0, y, 600, 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let x = 22; x < 600; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 960);
    ctx.stroke();
  }
  for (let y = 22; y < 960; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(600, y);
    ctx.stroke();
  }
  await renderSlots(ctx, photoUrls, 'rounded', '#FFFFFF', 4, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(42, 744, 516, 178, 20);
  ctx.fill();
  ctx.fillStyle = '#1E3A8A';
  ctx.textAlign = 'center';
  ctx.font = '800 36px "Inter", sans-serif';
  ctx.fillText('SCHOOL DAYS', 300, 822);
  ctx.fillStyle = '#DC2626';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('2026  •  Best class ever', 300, 864);
  drawSparkle(ctx, 90, 888, 12, '#93C5FD');
  drawSparkle(ctx, 510, 780, 12, '#93C5FD');
  return canvas.toDataURL('image/png');
}

export async function renderWedIvory(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 600, 960);
  drawScallopBorder(ctx, 600, 960, '#D6C5A2');
  await renderSlots(ctx, photoUrls, 'arch', '#D6C5A2', 3);
  ctx.fillStyle = '#8C7A5B';
  ctx.textAlign = 'center';
  ctx.font = '600 32px Georgia, serif';
  ctx.fillText("We're Getting Married", 300, 822);
  ctx.fillStyle = '#A8987A';
  ctx.font = '500 15px monospace';
  ctx.fillText("our forever starts here", 300, 862);
  drawRings(ctx, 510, 896, '#C4B18C');
  return canvas.toDataURL('image/png');
}

export async function renderWedBlush(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#FBF3EC';
  ctx.fillRect(0, 0, 600, 960);
  await renderSlots(ctx, photoUrls, 'rect', '#FFFFFF', 4);
  drawRings(ctx, 300, 774, '#D4B499');
  ctx.fillStyle = '#57534E';
  ctx.textAlign = 'center';
  ctx.font = '600 26px Georgia, serif';
  ctx.fillText('Thank you for celebrating with us', 300, 828);
  ctx.fillStyle = '#A89483';
  ctx.font = '500 14px monospace';
  ctx.fillText('GROOM & BRIDE', 300, 868);
  return canvas.toDataURL('image/png');
}

export async function renderWedGarden(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  const grad = ctx.createLinearGradient(0, 0, 0, 960);
  grad.addColorStop(0, '#DCE6D8');
  grad.addColorStop(0.6, '#F4F7F2');
  grad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 600, 960);
  await renderSlots(ctx, photoUrls, 'rounded', '#FFFFFF', 4, 24);
  drawDaisy(ctx, 104, 816, '#FDE68A', '#D97706');
  drawDaisy(ctx, 496, 816, '#FDE68A', '#D97706');
  ctx.fillStyle = '#2F5233';
  ctx.textAlign = 'center';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('Garden Wedding', 300, 826);
  ctx.fillStyle = '#6B7280';
  ctx.font = '500 14px "Inter", sans-serif';
  ctx.fillText('THANK YOU FOR COMING', 300, 866);
  return canvas.toDataURL('image/png');
}

export async function renderWedGold(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#FAF4E4';
  ctx.fillRect(0, 0, 600, 960);
  drawScallopBorder(ctx, 600, 960, '#D4AF37');
  await renderSlots(ctx, photoUrls, 'arch', '#D4AF37', 3);
  drawSparkle(ctx, 300, 376, 12, '#D4AF37');
  ctx.fillStyle = '#B8860B';
  ctx.textAlign = 'center';
  ctx.font = 'italic 700 38px Georgia, serif';
  ctx.fillText('Forever & Always', 300, 824);
  ctx.fillStyle = '#8C7A5B';
  ctx.font = '500 15px Georgia, serif';
  ctx.fillText('our promise', 300, 864);
  drawRings(ctx, 90, 886, '#D4AF37');
  drawSparkle(ctx, 510, 886, 14, '#D4AF37');
  return canvas.toDataURL('image/png');
}

export async function renderWedNoir(photoUrls: string[]): Promise<string> {
  const [canvas, ctx] = makeCanvas();
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(0, 0, 600, 960);
  ctx.strokeStyle = 'rgba(217, 178, 111, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 568, 928);
  await renderSlots(ctx, photoUrls, 'arch', '#D9B26F', 3);
  ctx.fillStyle = '#F5DFB0';
  ctx.textAlign = 'center';
  ctx.font = '600 36px Georgia, serif';
  ctx.fillText('Forever & Always', 300, 824);
  drawRings(ctx, 94, 814, '#D9B26F');
  drawSparkle(ctx, 504, 814, 15, '#FACC15');
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '500 14px monospace';
  ctx.fillText('ALWAYS & FOREVER', 300, 864);
  return canvas.toDataURL('image/png');
}
