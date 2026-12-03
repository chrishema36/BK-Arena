import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Generates authentic Rwandan Imigongo architectural facade textures
 * (alternating concentric spirals, nested chevrons/zigzags, and concentric diamonds)
 * matching BK Arena's laser-cut bronze outer screen.
 */
export function createImigongoTextures(): {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 256;
  const [cColor, ctxC] = makeCanvas(W, H);
  const [cAlpha, ctxA] = makeCanvas(W, H);

  ctxC.fillStyle = '#7E5A3D';
  ctxC.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) {
    ctxC.fillStyle = x % 128 === 0 ? 'rgba(255,220,175,0.06)' : 'rgba(20,12,6,0.08)';
    ctxC.fillRect(x, 0, 64, H);
  }

  ctxA.fillStyle = '#FFFFFF';
  ctxA.fillRect(0, 0, W, H);

  const panels = 16;
  const panelW = W / panels;

  for (let i = 0; i < panels; i++) {
    const x0 = i * panelW;
    const cx = x0 + panelW / 2;
    const cy = H / 2;
    const motif = i % 3;

    ctxA.strokeStyle = '#000000';
    ctxA.lineWidth = 6.5;

    if (motif === 0) {
      for (let r = 18; r <= 112; r += 16) {
        ctxA.beginPath();
        ctxA.arc(cx, cy, r, 0, Math.PI * 2);
        ctxA.stroke();
      }
      ctxA.lineWidth = 4;
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctxA.beginPath();
        ctxA.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
        ctxA.lineTo(cx + Math.cos(ang) * 114, cy + Math.sin(ang) * 114);
        ctxA.stroke();
      }
    } else if (motif === 1) {
      for (let y = 14; y < H - 10; y += 22) {
        ctxA.beginPath();
        const steps = 6;
        const stepW = panelW / steps;
        for (let s = 0; s <= steps; s++) {
          const px = x0 + s * stepW;
          const py = y + (s % 2 === 0 ? -9 : 9);
          if (s === 0) ctxA.moveTo(px, py);
          else ctxA.lineTo(px, py);
        }
        ctxA.stroke();
      }
    } else {
      for (let s = 22; s <= 110; s += 16) {
        ctxA.beginPath();
        ctxA.moveTo(cx, cy - s);
        ctxA.lineTo(cx + s * 0.54, cy);
        ctxA.lineTo(cx, cy + s);
        ctxA.lineTo(cx - s * 0.54, cy);
        ctxA.closePath();
        ctxA.stroke();
      }
    }

    ctxA.fillStyle = '#FFFFFF';
    ctxA.fillRect(x0, 0, 5, H);
    ctxC.fillStyle = '#4B3423';
    ctxC.fillRect(x0, 0, 5, H);
  }

  ctxA.fillStyle = '#FFFFFF';
  ctxA.fillRect(0, 0, W, 12);
  ctxA.fillRect(0, H - 12, W, 12);

  const map = new THREE.CanvasTexture(cColor);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const alphaMap = new THREE.CanvasTexture(cAlpha);
  alphaMap.wrapS = THREE.RepeatWrapping;
  alphaMap.anisotropy = 8;

  return { map, alphaMap };
}

export function createBasketballCourtTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);

  // Deep royal BK Arena perimeter apron with subtle radial spotlight shading
  const apronGrad = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, W * 0.6);
  apronGrad.addColorStop(0, '#1054A4');
  apronGrad.addColorStop(1, '#082752');
  ctx.fillStyle = apronGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle perimeter apron framing line
  ctx.strokeStyle = 'rgba(233, 185, 75, 0.38)';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 24, W - 64, H - 48);

  // Inner warm honey-maple hardwood playing court
  const padX = 180;
  const padY = 120;
  const cw = W - padX * 2;
  const ch = H - padY * 2;

  const woodGrad = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, cw * 0.65);
  woodGrad.addColorStop(0, '#E6BF85');
  woodGrad.addColorStop(0.6, '#D9AD70');
  woodGrad.addColorStop(1, '#C59557');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(padX, padY, cw, ch);

  // Realistic staggered hardwood plank grain
  for (let y = padY; y < padY + ch; y += 12) {
    ctx.fillStyle = (y / 12) % 2 === 0 ? 'rgba(255,244,220,0.08)' : 'rgba(110,65,20,0.08)';
    ctx.fillRect(padX, y, cw, 11);
    for (let x = padX + ((y * 17) % 140); x < padX + cw; x += 180) {
      ctx.fillStyle = 'rgba(95,55,18,0.12)';
      ctx.fillRect(x, y, 2, 11);
    }
  }

  // Painted keys — real BK Arena light blue (#5BB8D4 matching photos)
  const keyW = 310;
  const keyH = 260;
  ctx.fillStyle = '#5BB8D4';
  ctx.fillRect(padX, H / 2 - keyH / 2, keyW, keyH);
  ctx.fillRect(padX + cw - keyW, H / 2 - keyH / 2, keyW, keyH);

  // White key inner border
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(padX + 12, H / 2 - keyH / 2 + 12, keyW - 24, keyH - 24);
  ctx.strokeRect(padX + cw - keyW + 12, H / 2 - keyH / 2 + 12, keyW - 24, keyH - 24);

  // Center court emblem
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#071426';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#E9B94B';
  ctx.stroke();

  // Imigongo diamond ring inside center circle
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 98, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BK ARENA', W / 2, H / 2 - 14);
  ctx.fillStyle = '#E9B94B';
  ctx.font = '700 17px Manrope, sans-serif';
  ctx.fillText('KIGALI · RWANDA', W / 2, H / 2 + 22);

  // Baseline & sideline lettering
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '800 22px Manrope, sans-serif';
  ctx.fillText("AFRICA'S EVENTS HUB", W / 2, 68);
  ctx.fillText('BK ARENA · KIGALI', W / 2, H - 68);

  // Crisp white court lines
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(padX, padY, cw, ch);

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(W / 2, padY);
  ctx.lineTo(W / 2, padY + ch);
  ctx.stroke();

  // Keys & free-throw circles
  ctx.strokeRect(padX, H / 2 - keyH / 2, keyW, keyH);
  ctx.strokeRect(padX + cw - keyW, H / 2 - keyH / 2, keyW, keyH);

  ctx.beginPath();
  ctx.arc(padX + keyW, H / 2, keyH / 2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + cw - keyW, H / 2, keyH / 2, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();

  // 3-point arcs
  const threeR = 340;
  ctx.beginPath();
  ctx.arc(padX + 92, H / 2, threeR, -Math.PI * 0.43, Math.PI * 0.43);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(padX, H / 2 - threeR * 0.96);
  ctx.lineTo(padX + 165, H / 2 - threeR * 0.96);
  ctx.moveTo(padX, H / 2 + threeR * 0.96);
  ctx.lineTo(padX + 165, H / 2 + threeR * 0.96);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(padX + cw - 92, H / 2, threeR, Math.PI - Math.PI * 0.43, Math.PI + Math.PI * 0.43);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(padX + cw, H / 2 - threeR * 0.96);
  ctx.lineTo(padX + cw - 165, H / 2 - threeR * 0.96);
  ctx.moveTo(padX + cw, H / 2 + threeR * 0.96);
  ctx.lineTo(padX + cw - 165, H / 2 + threeR * 0.96);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createVolleyballCourtTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#0B3A75';
  ctx.fillRect(0, 0, W, H);

  const padX = 280;
  const padY = 170;
  const cw = W - padX * 2;
  const ch = H - padY * 2;

  ctx.fillStyle = '#DC7B3B';
  ctx.fillRect(padX, padY, cw, ch);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.strokeRect(padX, padY, cw, ch);

  ctx.beginPath();
  ctx.moveTo(W / 2, padY);
  ctx.lineTo(W / 2, padY + ch);
  ctx.moveTo(W / 2 - cw / 6, padY);
  ctx.lineTo(W / 2 - cw / 6, padY + ch);
  ctx.moveTo(W / 2 + cw / 6, padY);
  ctx.lineTo(W / 2 + cw / 6, padY + ch);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 34px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BK ARENA · KIGALI VOLLEYBALL', W / 2, 95);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createArenaSignTexture(text = 'BK ARENA'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 192);
  ctx.clearRect(0, 0, 1024, 192);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 112px Manrope, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLedRibbonTexture(messages: string[], accent = '#E9B94B'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(2048, 128);
  const grad = ctx.createLinearGradient(0, 0, 2048, 0);
  grad.addColorStop(0, '#060C18');
  grad.addColorStop(0.5, '#0F2547');
  grad.addColorStop(1, '#060C18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 128);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 2048, 5);
  ctx.fillRect(0, 123, 2048, 5);

  const items = messages.length > 0 ? messages : ["VISIT RWANDA · BK ARENA KIGALI", 'WELCOME TO BK ARENA · KIGALI'];
  const segCount = Math.max(items.length, 3);
  const segW = 2048 / segCount;
  ctx.font = '800 28px Manrope, Inter, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (let i = 0; i < segCount; i++) {
    const msg = items[i % items.length];
    const x = i * segW + segW / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * segW + 18, 0, segW - 36, 128);
    ctx.clip();
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : accent;
    ctx.fillText(msg.slice(0, 32), x, 64);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const fasciaCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates crisp architectural wall fascia banners like the luxury arena signage in the reference video
 * (e.g., "LOWER BOWL  ·  FROM RWF 15,000", "VIP SUITES  ·  FROM RWF 65,000", "BK ARENA KIGALI").
 */
export function getTierFasciaTexture(
  primary: string,
  secondary = '',
  bg = '#111827',
  accent = '#E9B94B'
): THREE.CanvasTexture {
  const key = `${primary}|${secondary}|${bg}|${accent}`;
  const cached = fasciaCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(1024, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle horizontal metallic bevel lines
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, 1024, 3);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 122, 1024, 6);

  ctx.textBaseline = 'middle';
  if (secondary) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 44px Manrope, Inter, sans-serif';
    ctx.fillText(primary, 48, 64);

    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '700 32px Manrope, Inter, sans-serif';
    ctx.fillText(secondary, 976, 65);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 50px Manrope, Inter, sans-serif';
    ctx.fillText(primary, 512, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  fasciaCache.set(key, tex);
  return tex;
}

const plaqueCache = new Map<string, THREE.CanvasTexture>();

export function getSectionPlaqueTexture(label: string, accent = '#E9B94B'): THREE.CanvasTexture {
  const key = `${label}:${accent}`;
  const cached = plaqueCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#09111F';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px Manrope, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  plaqueCache.set(key, tex);
  return tex;
}

export function createConcoursePortalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#C9BFA9';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#8B1418';
  ctx.fillRect(110, 28, 292, 292);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 78px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('14   13', 256, 120);
  ctx.font = '700 22px Manrope, sans-serif';
  ctx.fillText('← 108–107 →   209–208 ↑', 256, 165);

  ctx.fillStyle = '#6E0D10';
  ctx.fillRect(142, 188, 102, 132);
  ctx.fillRect(268, 188, 102, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTierFasciaTexture(
  tierName: string,
  fromPriceRwf: number,
  accent = '#E9B94B'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 128);

  // Deep obsidian fascia backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#0A1428');
  grad.addColorStop(1, '#071426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  // Gold accent baseline
  ctx.fillStyle = accent;
  ctx.fillRect(0, 120, 1024, 8);

  // Tier name — left aligned, bold uppercase
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 52px Manrope, Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tierName.toUpperCase(), 36, 62);

  // "FROM RWF X,XXX" — right aligned in gold
  ctx.fillStyle = accent;
  ctx.font = '700 38px Manrope, Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`FROM RWF ${Math.round(fromPriceRwf).toLocaleString('en-US')}`, 988, 64);

  // Thin divider between name and price
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(700, 30);
  ctx.lineTo(700, 98);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function drawScoreboardCanvas(
  ctx: CanvasRenderingContext2D,
  mode: string,
  eventTitle: string,
  progress: number
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#050A14');
  grad.addColorStop(0.5, '#0D2140');
  grad.addColorStop(1, '#050A14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#E9B94B';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = '#E9B94B';
  ctx.font = '800 20px Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BK ARENA · KIGALI', W / 2, 46);

  const cleanTitle = eventTitle.replace(/\s*\(Demonstration Event\)/i, '').toUpperCase();

  if (mode === 'BASKETBALL' || mode === 'VOLLEYBALL') {
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 18px Manrope, sans-serif';
    ctx.fillText(cleanTitle.slice(0, 38), W / 2, 82);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 52px Manrope, sans-serif';
    ctx.fillText(mode === 'BASKETBALL' ? 'KIGALI  84  —  82  EAST' : 'SET 3  ·  24  —  22', W / 2, 148);

    ctx.fillStyle = '#E9B94B';
    ctx.font = '700 21px Manrope, sans-serif';
    const clock = `Q4 · 00:${String(Math.max(1, Math.round(14 - progress * 10))).padStart(2, '0')} · COURTSIDE LIVE`;
    ctx.fillText(clock, W / 2, 198);

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 224, W - 240, 112);
    ctx.beginPath();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.moveTo(155, 314);
    ctx.quadraticCurveTo(W / 2, 206, W - 155, 294);
    ctx.stroke();

    const bx = 155 + (W - 310) * progress;
    const by =
      (1 - progress) * (1 - progress) * 314 +
      2 * (1 - progress) * progress * 206 +
      progress * progress * 294;
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#F97316';
    ctx.fill();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 32px Manrope, sans-serif';
    ctx.fillText(cleanTitle.slice(0, 32), W / 2, 138);
    ctx.fillStyle = '#E9B94B';
    ctx.font = '700 22px Manrope, sans-serif';
    ctx.fillText(`${mode} CONFIGURATION · AFRICA'S EVENTS HUB`, W / 2, 196);

    for (let i = 0; i < 16; i++) {
      const barH = 26 + Math.abs(Math.sin(progress * Math.PI * 4 + i * 0.6)) * 65;
      ctx.fillStyle = i % 2 === 0 ? '#1457A6' : '#E9B94B';
      ctx.fillRect(110 + i * 26, 330 - barH, 16, barH);
    }
  }
}
