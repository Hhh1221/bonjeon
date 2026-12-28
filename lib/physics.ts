import type { MachineDoll } from "./machine";

export const VIEW_W = 360;
export let VIEW_H = 448;
export const WALL = 16;
export let FLOOR = VIEW_H - 24;
export const CHUTE_X = 274;
export const CHUTE_RIGHT = VIEW_W - 8;
export let CHUTE_LIP = FLOOR - Math.round(VIEW_H * 0.32);
export const RAIL_Y = 20;
export const CLAW_HOME_Y = 76;
export let CLAW_MAX_Y = FLOOR - 36;
export let EMPTY_LINE = VIEW_H * 0.45;

let lastMotionAt = 0;
let floorChanged = false;
let spawning = false;

export function syncViewHeight(height: number) {
  const nextH = Math.max(448, Math.round(height));
  const nextFloor = nextH - 24;
  if (nextFloor !== FLOOR) floorChanged = true;
  VIEW_H = nextH;
  FLOOR = nextFloor;
  CHUTE_LIP = Math.round(FLOOR - VIEW_H * 0.32);
  CLAW_MAX_Y = FLOOR - 36;
  EMPTY_LINE = VIEW_H * 0.45;
}

export function markMotion() {
  lastMotionAt = Date.now();
}

export interface Body {
  doll: MachineDoll;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
  av: number;
  r: number;
  held: boolean;
  inChute: boolean;
  fallingPrize: boolean;
  asleep: boolean;
}

const GRAVITY = 0.58;
const REST = 0.04;
const SLEEP_SPEED = 0.28;

function canEnterChute(body: Body) {
  return body.held || body.fallingPrize || body.inChute;
}

function clampChuteWall(body: Body) {
  if (canEnterChute(body)) return;
  const maxX = CHUTE_X - body.r - 4;
  if (body.x > maxX) {
    body.x = maxX;
    body.vx = -Math.abs(body.vx) * 0.2;
  }
}

function clampWalls(body: Body): number {
  let impact = 0;
  if (body.y + body.r >= FLOOR) {
    impact = Math.max(impact, Math.max(0, body.vy));
    body.y = FLOOR - body.r;
    body.vx *= 0.55;
    if (body.vy > 1.6) body.vy *= -REST;
    else if (body.vy > 0) body.vy = 0;
  }
  if (body.y - body.r < RAIL_Y + 8) {
    body.y = RAIL_Y + 8 + body.r;
    body.vy = Math.abs(body.vy) * 0.12;
  }

  if (canEnterChute(body) && (body.fallingPrize || body.inChute)) {
    if (body.x - body.r < CHUTE_X) {
      impact = Math.max(impact, Math.abs(body.vx));
      body.x = CHUTE_X + body.r;
      body.vx = Math.abs(body.vx) * 0.2;
    }
    if (body.x + body.r > CHUTE_RIGHT) {
      impact = Math.max(impact, Math.abs(body.vx));
      body.x = CHUTE_RIGHT - body.r;
      body.vx = -Math.abs(body.vx) * 0.2;
    }
    return impact;
  }

  if (body.x - body.r < WALL) {
    impact = Math.max(impact, Math.abs(body.vx));
    body.x = WALL + body.r;
    body.vx = Math.abs(body.vx) * 0.2;
  }
  clampChuteWall(body);
  return impact;
}

function pairNormal(a: Body, b: Body) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const min = a.r + b.r;
  if (dist >= min) return null;
  return { dx, dy, dist, min, nx: dx / dist, ny: dy / dist, overlap: min - dist };
}

function separatePair(a: Body, b: Body) {
  if (a.held || b.held) return;
  const hit = pairNormal(a, b);
  if (!hit) return;
  if (a.asleep && b.asleep) return;
  a.asleep = false;
  b.asleep = false;
  const invA = 1 / a.doll.mass;
  const invB = 1 / b.doll.mass;
  const invSum = invA + invB || 1;
  a.x -= hit.nx * hit.overlap * (invA / invSum);
  a.y -= hit.ny * hit.overlap * (invA / invSum);
  b.x += hit.nx * hit.overlap * (invB / invSum);
  b.y += hit.ny * hit.overlap * (invB / invSum);
}

function resolvePair(a: Body, b: Body): number {
  if (a.held || b.held) return 0;
  const hit = pairNormal(a, b);
  if (!hit) return 0;
  if (a.asleep && b.asleep) return 0;
  a.asleep = false;
  b.asleep = false;
  const invA = 1 / a.doll.mass;
  const invB = 1 / b.doll.mass;
  const invSum = invA + invB || 1;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const rel = rvx * hit.nx + rvy * hit.ny;
  let impact = 0;
  if (rel < 0) {
    impact = -rel;
    const impulse = (-(1 + 0.02) * rel) / invSum;
    a.vx -= impulse * invA * hit.nx;
    a.vy -= impulse * invA * hit.ny;
    b.vx += impulse * invB * hit.nx;
    b.vy += impulse * invB * hit.ny;
  }
  a.vx *= 0.92;
  a.vy *= 0.9;
  b.vx *= 0.92;
  b.vy *= 0.9;
  return impact;
}

function supported(body: Body, bodies: Body[], seen = new Set<Body>()): boolean {
  if (body.y + body.r >= FLOOR - 1.5) return true;
  if (seen.has(body)) return false;
  seen.add(body);
  return bodies.some((other) => {
    if (other === body || other.held || other.inChute || other.y <= body.y + 1) return false;
    const dist = Math.hypot(other.x - body.x, other.y - body.y);
    const touching = dist <= body.r + other.r + 2.8;
    return touching && supported(other, bodies, seen);
  });
}

function settleSpeed(body: Body, bodies: Body[]) {
  if (Math.hypot(body.vx, body.vy) <= SLEEP_SPEED) {
    body.vx = 0;
    body.vy = 0;
    body.av = 0;
    if (!body.held && supported(body, bodies)) body.asleep = true;
  }
}

export function forceSleep(bodies: Body[]) {
  for (const body of bodies) {
    if (body.held || body.fallingPrize || body.inChute) continue;
    clampWalls(body);
    clampChuteWall(body);
    body.vx = 0;
    body.vy = 0;
    body.av = 0;
    body.tilt = 0;
    body.asleep = supported(body, bodies);
  }
}

export function stepPhysics(bodies: Body[]): number {
  let impact = 0;
  if (floorChanged) {
    floorChanged = false;
    markMotion();
    for (const body of bodies) {
      if (!body.held && !body.inChute && !body.fallingPrize) body.asleep = false;
    }
  }
  for (const body of bodies) {
    if (!body.held) {
      body.tilt *= 0.78;
      if (Math.abs(body.tilt) < 0.004) body.tilt = 0;
      if (body.tilt > 0.08) body.tilt = 0.08;
      if (body.tilt < -0.08) body.tilt = -0.08;
    } else {
      body.tilt = 0;
    }
    if (!body.held && body.asleep && !supported(body, bodies)) body.asleep = false;
    if (body.held || body.asleep) {
      if (!body.held) clampChuteWall(body);
      continue;
    }
    body.vy += GRAVITY;
    body.vx *= 0.985;
    body.x += body.vx;
    body.y += body.vy;
    impact = Math.max(impact, clampWalls(body));
  }

  for (let pass = 0; pass < 8; pass += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        separatePair(bodies[i], bodies[j]);
      }
    }
    for (const body of bodies) {
      if (!body.held) {
        if (!body.asleep) impact = Math.max(impact, clampWalls(body));
        else clampChuteWall(body);
      }
    }
  }

  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      impact = Math.max(impact, resolvePair(bodies[i], bodies[j]));
    }
  }
  for (const body of bodies) {
    if (!body.held) {
      if (!body.asleep) impact = Math.max(impact, clampWalls(body));
      else clampChuteWall(body);
    }
  }

  const resting = [...bodies].sort((a, b) => b.y - a.y);
  for (const body of resting) {
    if (!body.held) settleSpeed(body, bodies);
    if (!body.held) clampChuteWall(body);
  }

  if (!spawning && lastMotionAt && Date.now() - lastMotionAt > 1200) {
    for (let frame = 0; frame < 24; frame += 1) {
      const hanging = bodies.some((body) => !body.held && !body.fallingPrize && !body.inChute && !supported(body, bodies));
      if (!hanging) break;
      for (const body of bodies) {
        if (body.held || body.asleep || body.fallingPrize || body.inChute) continue;
        body.vy += GRAVITY;
        body.y += body.vy;
        clampWalls(body);
      }
    }
    forceSleep(bodies);
  }
  return impact;
}

export function wakeBodies(bodies: Body[]) {
  markMotion();
  for (const body of bodies) {
    if (!body.held) body.asleep = false;
  }
}

function shuffleDolls(dolls: MachineDoll[]): MachineDoll[] {
  const next = dolls.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = next[i];
    next[i] = next[j];
    next[j] = swap;
  }
  return next;
}

export function spawnBodies(dolls: MachineDoll[]): Body[] {
  spawning = true;
  markMotion();
  const order = shuffleDolls(dolls);
  const bodies: Body[] = order.map((doll, index) => {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const r = doll.size;
    const left = WALL + r + 2;
    const right = CHUTE_X - r - 4;
    const slot = (right - left) / 4;
    const jitter = (Math.random() - 0.5) * 24;
    return {
      doll,
      x: Math.min(right, Math.max(left, left + col * slot + (row % 2) * 3 + jitter)),
      y: FLOOR - r - 6 - row * (r * 2 + 4),
      vx: 0,
      vy: 0,
      tilt: 0,
      av: 0,
      r,
      held: false,
      inChute: false,
      fallingPrize: false,
      asleep: false,
    };
  });
  for (let frame = 0; frame < 240; frame += 1) {
    stepPhysics(bodies);
    const settled = bodies.every((body) => body.asleep || (supported(body, bodies) && Math.hypot(body.vx, body.vy) <= SLEEP_SPEED));
    if (frame > 24 && settled) break;
  }
  forceSleep(bodies);
  for (const body of bodies) {
    body.inChute = false;
    body.fallingPrize = false;
    body.tilt = 0;
    clampWalls(body);
    clampChuteWall(body);
    if (!supported(body, bodies)) body.asleep = false;
  }
  spawning = false;
  return bodies;
}

export function nudgeBodies(bodies: Body[]) {
  wakeBodies(bodies);
  for (const body of bodies) {
    if (body.held || body.inChute || body.fallingPrize) continue;
    const kick = body.doll.rarity === "인기" ? 3.2 : 4.6;
    body.vx += (Math.random() - 0.5) * kick;
    body.vy -= 1.4 + Math.random() * 2.8;
    body.tilt = (Math.random() - 0.5) * 0.16;
    body.av = 0;
    body.asleep = false;
    clampChuteWall(body);
  }
}

export function dollInPrizeChute(body: Body): boolean {
  return body.inChute && body.y + body.r >= FLOOR - 1 && Math.abs(body.vy) < 1.2;
}

export function pileTop(bodies: Body[], ignore?: Body | null): number {
  let top = FLOOR;
  for (const body of bodies) {
    if (body === ignore || body.held || body.inChute) continue;
    top = Math.min(top, body.y - body.r);
  }
  return top;
}
