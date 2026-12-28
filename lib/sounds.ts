let ctx: AudioContext | null = null;
let muted = false;
let motor: { osc: OscillatorNode; amp: GainNode } | null = null;
let lastHitAt = 0;
let hitQuietUntil = 0;

type AudioContextCtor = typeof AudioContext;

function nowMs() {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

export function silenceHits(ms = 1200) {
  hitQuietUntil = Math.max(hitQuietUntil, nowMs() + ms);
}

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext || null;
}

function playSilentFrame(ac: AudioContext) {
  const buffer = ac.createBuffer(1, 1, ac.sampleRate);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  source.connect(ac.destination);
  source.start(0);
}

function resumeIfNeeded(ac: AudioContext) {
  if (ac.state === "suspended" || ac.state === "interrupted") void ac.resume();
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  resumeIfNeeded(ctx);
  return ctx;
}

export function setMuted(next: boolean) {
  muted = next;
  if (muted) setMotor(false);
}

export function isMuted() {
  return muted;
}

function tone(freq: number, duration: number, type: OscillatorType, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + delay);
  osc.connect(amp);
  amp.connect(ac.destination);
  const start = ac.currentTime + delay;
  osc.start(start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(duration: number, gain: number, highpass = 400) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const length = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const amp = ac.createGain();
  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = highpass;
  amp.gain.value = gain;
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ac.destination);
  source.start();
}

export function unlockAudio() {
  const ac = audio();
  if (!ac) return;
  resumeIfNeeded(ac);
  playSilentFrame(ac);
}

export function playToggleClick() {
  const ac = audio();
  if (!ac) return;
  resumeIfNeeded(ac);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = "square";
  osc.frequency.value = 980;
  amp.gain.setValueAtTime(0.035, ac.currentTime);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.045);
  osc.stop(ac.currentTime + 0.06);
}

export function setMotor(on: boolean) {
  const ac = audio();
  if (!ac) return;
  if (!on || muted) {
    if (motor) {
      motor.amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.08);
      motor.osc.stop(ac.currentTime + 0.1);
      motor = null;
    }
    return;
  }
  if (motor) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = 72;
  amp.gain.value = 0.018;
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  motor = { osc, amp };
}

export function playCoin() {
  tone(880, 0.08, "square", 0.04);
  tone(1320, 0.12, "square", 0.04, 0.08);
}

export function playMove() {
  tone(118, 0.06, "triangle", 0.02);
}

export function playClose() {
  tone(420, 0.04, "square", 0.035);
  tone(180, 0.08, "triangle", 0.04, 0.03);
  noiseBurst(0.05, 0.03, 900);
}

export function playHit(speed: number) {
  if (Math.abs(speed) < 2.5) return;
  const now = nowMs();
  if (now < hitQuietUntil) return;
  if (now - lastHitAt < 130) return;
  lastHitAt = now;
  const gain = Math.min(0.028, 0.008 + Math.abs(speed) * 0.003);
  noiseBurst(0.035, gain, 820);
  tone(210 + Math.min(90, Math.abs(speed) * 12), 0.03, "triangle", gain * 0.45);
}

export function playTap() {
  tone(156, 0.045, "triangle", 0.04);
  tone(74, 0.08, "sine", 0.045, 0.018);
  noiseBurst(0.035, 0.03, 480);
}

export function playSlip() {
  tone(320, 0.08, "sawtooth", 0.025);
  tone(140, 0.14, "triangle", 0.03, 0.05);
  noiseBurst(0.08, 0.025, 1200);
}

export function playChute() {
  tone(160, 0.08, "triangle", 0.04);
  noiseBurst(0.07, 0.035, 300);
  tone(90, 0.1, "sine", 0.03, 0.04);
}

export function playWin() {
  tone(523, 0.1, "square", 0.04);
  tone(784, 0.12, "square", 0.04, 0.1);
  tone(1046, 0.16, "triangle", 0.035, 0.2);
  noiseBurst(0.04, 0.02, 1500);
}
