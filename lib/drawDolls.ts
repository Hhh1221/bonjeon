import { CHUTE_LIP, CHUTE_RIGHT, CHUTE_X, FLOOR, RAIL_Y, VIEW_H, VIEW_W, WALL } from "./physics";

export interface DrawDoll {
  name: string;
  fill: string;
  x: number;
  y: number;
  size: number;
  tilt: number;
  rarity: string;
  rank: number;
}

export interface DrawParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

const INK = "#2B2420";

function labelFont(size: number): string {
  return `700 ${size}px SUITE, Pretendard, sans-serif`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function layoutLabel(ctx: CanvasRenderingContext2D, name: string, maxW: number): { lines: string[]; size: number } {
  const text = name.replace(/\s+/g, "");
  const chars = Array.from(text);
  for (let size = 11; size >= 6; size -= 1) {
    ctx.font = labelFont(size);
    if (ctx.measureText(text).width <= maxW) return { lines: [text], size };
    for (let split = Math.ceil(chars.length / 2); split < chars.length; split += 1) {
      const first = chars.slice(0, split).join("");
      const second = chars.slice(split).join("");
      if (ctx.measureText(first).width <= maxW && ctx.measureText(second).width <= maxW) {
        return { lines: [first, second], size };
      }
    }
    for (let split = Math.floor(chars.length / 2); split >= 1; split -= 1) {
      const first = chars.slice(0, split).join("");
      const second = chars.slice(split).join("");
      if (ctx.measureText(first).width <= maxW && ctx.measureText(second).width <= maxW) {
        return { lines: [first, second], size };
      }
    }
  }
  ctx.font = labelFont(6);
  const mid = Math.ceil(chars.length / 2);
  return { lines: [chars.slice(0, mid).join(""), chars.slice(mid).join("")], size: 6 };
}

export function drawPlush(ctx: CanvasRenderingContext2D, doll: DrawDoll, shineMs = 0) {
  const s = doll.size;
  const heavy = doll.rank <= 3;
  const rare = doll.rarity !== "인기";
  const x = doll.x;
  const y = doll.y;
  ctx.save();
  ctx.translate(x, y);

  const floorGap = Math.max(0, FLOOR - (y + s));
  const shadowScale = Math.max(0.35, 1 - floorGap / 80);
  ctx.fillStyle = `rgba(43, 36, 32, ${0.18 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(1, s * 0.82, s * 0.72 * shadowScale, s * 0.16 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(doll.tilt);
  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.clip();

  const top = ctx.createRadialGradient(-s * 0.28, -s * 0.48, s * 0.08, 0, -s * 0.1, s);
  if (heavy) {
    top.addColorStop(0, "#FFF6D2");
    top.addColorStop(0.38, "#E4B44E");
    top.addColorStop(1, "#9A6820");
  } else {
    top.addColorStop(0, "#FFFFFF");
    top.addColorStop(0.28, doll.fill);
    top.addColorStop(1, doll.fill);
  }
  ctx.fillStyle = top;
  ctx.fillRect(-s, -s, s * 2, s);

  const bottom = ctx.createRadialGradient(-s * 0.16, s * 0.18, s * 0.06, 0, s * 0.38, s);
  bottom.addColorStop(0, "rgba(255, 253, 248, 0.98)");
  bottom.addColorStop(0.58, "rgba(255, 248, 236, 0.9)");
  bottom.addColorStop(1, heavy ? "rgba(168, 118, 42, 0.5)" : "rgba(255, 255, 255, 0.18)");
  ctx.fillStyle = bottom;
  ctx.fillRect(-s, 0, s * 2, s);

  ctx.fillStyle = heavy ? "rgba(92, 64, 28, 0.34)" : "rgba(43, 36, 32, 0.14)";
  ctx.fillRect(-s, -1.4, s * 2, 2.8);

  if (heavy) {
    const travel = ((shineMs % 2500) / 2500) * s * 3.2 - s * 1.6;
    ctx.save();
    ctx.translate(travel, 0);
    ctx.rotate(-0.7);
    const shimmer = ctx.createLinearGradient(-7, 0, 7, 0);
    shimmer.addColorStop(0, "rgba(255, 255, 255, 0)");
    shimmer.addColorStop(0.5, "rgba(255, 248, 220, 0.72)");
    shimmer.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = shimmer;
    ctx.fillRect(-8, -s * 1.5, 16, s * 3);
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(doll.tilt);
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.beginPath();
  ctx.ellipse(-s * 0.34, -s * 0.4, s * 0.3, s * 0.13, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-s * 0.08, -s * 0.46, Math.max(1.4, s * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.rotate(doll.tilt);
  const band = layoutLabel(ctx, doll.name, s * 1.7);
  ctx.font = labelFont(band.size);
  const lineH = band.size + 1;
  const boxH = band.lines.length * lineH + 6;
  const boxW = Math.min(s * 1.86, s * 2 - 6);
  ctx.fillStyle = "#FFFCF6";
  roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(43, 36, 32, 0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  band.lines.forEach((line, index) => {
    const offset = (index - (band.lines.length - 1) / 2) * lineH;
    ctx.fillText(line, 0, offset);
  });
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.strokeStyle = heavy ? "#8C6A28" : rare ? doll.fill : "rgba(43, 36, 32, 0.55)";
  ctx.lineWidth = heavy ? 3.2 : rare ? 2.2 : 1.6;
  ctx.stroke();
  if (heavy) {
    ctx.beginPath();
    ctx.arc(0, 0, s - 2.2, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 226, 140, 0.9)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawInterior(ctx: CanvasRenderingContext2D, chuteLabel = "배출구") {
  const stripe = 18;
  for (let x = 0; x < VIEW_W; x += stripe) {
    ctx.fillStyle = Math.floor(x / stripe) % 2 === 0 ? "#FBF9F4" : "#F2EFE7";
    ctx.fillRect(x, 0, stripe, VIEW_H);
  }

  const leftWall = ctx.createLinearGradient(0, 0, 46, 0);
  leftWall.addColorStop(0, "rgba(90, 84, 76, 0.16)");
  leftWall.addColorStop(1, "rgba(90, 84, 76, 0)");
  ctx.fillStyle = leftWall;
  ctx.fillRect(0, 0, 46, VIEW_H);

  const rightWall = ctx.createLinearGradient(VIEW_W, 0, VIEW_W - 46, 0);
  rightWall.addColorStop(0, "rgba(90, 84, 76, 0.14)");
  rightWall.addColorStop(1, "rgba(90, 84, 76, 0)");
  ctx.fillStyle = rightWall;
  ctx.fillRect(VIEW_W - 46, 0, 46, VIEW_H);

  const ceiling = ctx.createLinearGradient(0, 0, 0, 42);
  ceiling.addColorStop(0, "rgba(70, 64, 58, 0.12)");
  ceiling.addColorStop(1, "rgba(70, 64, 58, 0)");
  ctx.fillStyle = ceiling;
  ctx.fillRect(0, 0, VIEW_W, 42);

  for (const spotX of [108, 248]) {
    const spot = ctx.createRadialGradient(spotX, 6, 4, spotX, 78, 118);
    spot.addColorStop(0, "rgba(255, 244, 214, 0.55)");
    spot.addColorStop(0.45, "rgba(255, 236, 196, 0.18)");
    spot.addColorStop(1, "rgba(255, 236, 196, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.moveTo(spotX - 16, 0);
    ctx.lineTo(spotX + 16, 0);
    ctx.lineTo(spotX + 78, VIEW_H * 0.62);
    ctx.lineTo(spotX - 78, VIEW_H * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#F3E2B8";
    ctx.beginPath();
    ctx.ellipse(spotX, 8, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const floorGrad = ctx.createLinearGradient(0, FLOOR - 28, 0, VIEW_H);
  floorGrad.addColorStop(0, "rgba(120, 86, 52, 0)");
  floorGrad.addColorStop(1, "rgba(92, 64, 38, 0.22)");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR - 28, VIEW_W, VIEW_H - (FLOOR - 28));

  ctx.fillStyle = "#CDB892";
  ctx.fillRect(0, FLOOR, VIEW_W, 7);
  ctx.fillStyle = "#B08962";
  ctx.fillRect(0, FLOOR + 7, VIEW_W, VIEW_H - FLOOR - 7);
  ctx.fillStyle = "rgba(255, 248, 232, 0.35)";
  ctx.fillRect(0, FLOOR, VIEW_W, 2);
  ctx.fillStyle = "rgba(62, 42, 28, 0.28)";
  ctx.fillRect(0, FLOOR + 6, VIEW_W, 2);

  const hole = ctx.createLinearGradient(CHUTE_X, CHUTE_LIP, CHUTE_X, FLOOR);
  hole.addColorStop(0, "rgba(62, 42, 30, 0.18)");
  hole.addColorStop(0.55, "rgba(42, 28, 20, 0.42)");
  hole.addColorStop(1, "rgba(28, 18, 14, 0.62)");
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.moveTo(CHUTE_X + 5, CHUTE_LIP + 8);
  ctx.lineTo(CHUTE_X + 5, FLOOR - 2);
  ctx.lineTo(CHUTE_RIGHT - 4, FLOOR - 2);
  ctx.lineTo(CHUTE_RIGHT - 4, CHUTE_LIP + 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(232, 244, 246, 0.22)";
  ctx.strokeStyle = "rgba(92, 78, 64, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CHUTE_X, CHUTE_LIP);
  ctx.lineTo(CHUTE_X + 4, CHUTE_LIP + 4);
  ctx.lineTo(CHUTE_X + 4, FLOOR);
  ctx.lineTo(CHUTE_X, FLOOR);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(CHUTE_X + 1.5, CHUTE_LIP + 6);
  ctx.lineTo(CHUTE_X + 1.5, FLOOR - 4);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 250, 240, 0.86)";
  ctx.font = labelFont(10);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(chuteLabel, Math.round((CHUTE_X + CHUTE_RIGHT) / 2), FLOOR - 16);
}

export function drawLights(ctx: CanvasRenderingContext2D, chase: boolean, now: number) {
  const y = 9;
  const left = 34;
  const right = VIEW_W - 34;
  ctx.save();
  ctx.fillStyle = "#3A3330";
  roundRect(ctx, left - 12, y - 6, right - left + 24, 13, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(198, 161, 90, 0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let index = 0; index < 7; index += 1) {
    const x = left + ((right - left) * index) / 6;
    const lit = !chase || (Math.floor(now / 140) + index) % 2 === 0;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = lit ? "#FFF6DE" : "#C8BBA4";
    ctx.fill();
    if (lit) {
      const glow = ctx.createRadialGradient(x, y, 1, x, y + 8, 16);
      glow.addColorStop(0, "rgba(255, 244, 214, 0.42)");
      glow.addColorStop(1, "rgba(255, 244, 214, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y + 4, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawGlass(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(16, 36);
  ctx.lineTo(168, 250);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 28);
  ctx.lineTo(186, 228);
  ctx.stroke();

  ctx.strokeStyle = "rgba(232, 220, 186, 0.92)";
  ctx.lineWidth = 1.6;
  const corners: Array<[number, number, number, number, number, number]> = [
    [8, 20, 8, 8, 20, 8],
    [VIEW_W - 20, 8, VIEW_W - 8, 8, VIEW_W - 8, 20],
    [8, VIEW_H - 20, 8, VIEW_H - 8, 20, VIEW_H - 8],
    [VIEW_W - 20, VIEW_H - 8, VIEW_W - 8, VIEW_H - 8, VIEW_W - 8, VIEW_H - 20],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(214, 196, 150, 0.7)";
  ctx.lineWidth = 1;
  ctx.strokeRect(3.5, 3.5, VIEW_W - 7, VIEW_H - 7);

  const inset = ctx.createLinearGradient(0, 0, 0, 16);
  inset.addColorStop(0, "rgba(43, 36, 32, 0.16)");
  inset.addColorStop(1, "rgba(43, 36, 32, 0)");
  ctx.fillStyle = inset;
  ctx.fillRect(0, 0, VIEW_W, 16);
  ctx.strokeStyle = "rgba(43, 36, 32, 0.28)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1.5, 1.5, VIEW_W - 3, VIEW_H - 3);
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: DrawParticle[]) {
  for (const particle of particles) {
    ctx.fillStyle = `rgba(120, 96, 72, ${Math.max(0, particle.life)})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const CLAW_HEAD_RADIUS = 14;

export interface ClawGrip {
  x: number;
  y: number;
  r: number;
}

export function clawHeadCenter(x: number, y: number, swing = 0, jitter = 0) {
  return {
    x: x + Math.sin(swing) * 10 + jitter,
    y: y + Math.abs(swing) * 2 - 10,
  };
}

export function drawClaw(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  open: number,
  swing = 0,
  wheel = 0,
  jitter = 0,
  grip: ClawGrip | null = null,
  fingersOnly = false,
) {
  const head = clawHeadCenter(x, y, swing, jitter);
  const cx = head.x;
  const cy = head.y + 10;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (!fingersOnly) {
  ctx.strokeStyle = "#6F6A62";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(WALL, RAIL_Y - 4);
  ctx.lineTo(VIEW_W - WALL, RAIL_Y - 4);
  ctx.stroke();
  ctx.strokeStyle = "#C8C2B6";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(WALL, RAIL_Y + 3);
  ctx.lineTo(VIEW_W - WALL, RAIL_Y + 3);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(WALL, RAIL_Y - 5);
  ctx.lineTo(VIEW_W - WALL, RAIL_Y - 5);
  ctx.stroke();

  const trolleyX = Math.round(x);
  ctx.fillStyle = "#B7B1A6";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  roundRect(ctx, trolleyX - 16, RAIL_Y - 11, 32, 18, 4);
  ctx.fill();
  ctx.stroke();
  for (const wheelX of [trolleyX - 9, trolleyX + 9]) {
    ctx.save();
    ctx.translate(wheelX, RAIL_Y + 5);
    ctx.rotate(wheel);
    ctx.fillStyle = "#5E5A54";
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E7E1D6";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, 0);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = "#6F6A62";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(trolleyX, RAIL_Y + 8);
  ctx.quadraticCurveTo(trolleyX + Math.sin(swing) * 16, (RAIL_Y + cy) / 2, cx, cy - 14);
  ctx.stroke();

  const metal = ctx.createRadialGradient(cx - 4, cy - 16, 2, cx, cy - 10, 16);
  metal.addColorStop(0, "#F7F4EE");
  metal.addColorStop(0.55, "#C9C3B8");
  metal.addColorStop(1, "#8D877C");
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#8A847A";
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 3, 0, Math.PI * 2);
  ctx.fill();
  }

  const spread = 10 + open * 18;
  drawFinger(ctx, cx, cy, -1, spread, open, grip);
  drawFinger(ctx, cx, cy, 1, spread, open, grip);
  ctx.restore();
}

function drawFinger(ctx: CanvasRenderingContext2D, cx: number, cy: number, side: number, spread: number, open: number, grip: ClawGrip | null) {
  const hingeX = cx + side * 6;
  const hingeY = cy - 1;
  const tipX = grip ? grip.x + side * grip.r * 0.94 : cx + side * (spread - 6);
  const tipY = grip ? grip.y - grip.r * 0.15 : cy + 24;
  const midX = grip ? grip.x + side * grip.r * 1.08 : cx + side * spread;
  const midY = grip ? (hingeY + tipY) / 2 : cy + 10;
  ctx.strokeStyle = "#6E6962";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(hingeX, hingeY);
  ctx.lineTo(midX, midY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "#E4DED4";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(hingeX, hingeY - 1);
  ctx.lineTo(midX - side, midY);
  ctx.stroke();
  ctx.fillStyle = "#4E4A45";
  ctx.beginPath();
  ctx.arc(hingeX, hingeY, 3, 0, Math.PI * 2);
  ctx.arc(midX, midY, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#C4A484";
  ctx.beginPath();
  ctx.ellipse(tipX - side * 1.5, tipY - 1, 4, 2.6, side * 0.4, 0, Math.PI * 2);
  ctx.fill();
  void open;
}
