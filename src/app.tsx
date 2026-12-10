import { useState, useEffect, useRef, useMemo, useTheme } from "./theme";
import type { ChangeEvent, KeyboardEvent, PointerEvent, CSSProperties } from "./theme";

type Status = "trabalhando" | "precisa" | "ocioso" | "erro";
type Mode = "agora" | "dia" | "tarde" | "noite";
type Phase = "dia" | "tarde" | "noite";
interface Sub { t: string; done: boolean }
interface Task { title: string; step?: number; total?: number; subs: Sub[] }
interface Ask { id: string; q: string; task: string }
interface FeedItem { time: string; text: string }
interface Bot {
  id: string; name: string; dept: string; bld: string; icon: string; status: Status;
  activity: string; activityDone?: string; role: string; task?: Task; also?: string;
  asks?: Ask[]; feed: FeedItem[]; custom?: boolean; createdAt?: string;
}
interface Bld { id: string; name: string; icon: string; i: number; j: number; w: number; d: number; h: number; color: string; roof: string; block: number[] }
interface Decision { v: "aprovado" | "recusado"; at: string }
interface CustomBot { id: string; name: string; dept: string; lot: number; at: string }
interface Pt { x: number; y: number }
interface Rect { x: number; y: number; w: number; h: number }
interface Hit { kind: "bot" | "bld" | "new"; id: string; x: number; y: number; w: number; h: number }
interface View { zoom: number; px: number; py: number }
interface Con { lot: number; name: string; dept: string; start: number; id: string }
interface Live {
  bots: Bot[]; st: Record<string, Status>; vis: Record<string, boolean>; pending: Record<string, string[]>;
  selected: string | null; phase: Phase; customs: CustomBot[]; w: number; h: number; font: string; deptFilter: string | null;
}
interface Pal { bg0: string; bg1: string; road: string; grass: string; walk: string; plaza: string; mark: string; tint: string; tintAmt: number; night: number }
interface WinOpt { seed: number; lit: number; night: number }

const CFG: any = (window as any).CIDADE_CONFIG || {};
const SNAP: string = CFG.snapshot || "exemplo";
const KEY_D = "cidadeDosBots.v1.decisoes";
const KEY_C = "cidadeDosBots.v1.botsNovos";
const ORANGE = "#F28A2E";
const DARK = "#2F3441";

const ST: Record<Status, { label: string; color: string }> = {
  trabalhando: { label: "Trabalhando", color: "#2EAD6B" },
  precisa: { label: "Precisa de você", color: "#F08A24" },
  ocioso: { label: "Ocioso", color: "#8E96A3" },
  erro: { label: "Erro", color: "#E5484D" },
};

const PALS: Record<Phase, Pal> = {
  dia: { bg0: "#FDE8DB", bg1: "#F8D3DE", road: "#4B4F5A", grass: "#BFEBD2", walk: "#ECE7EF", plaza: "#EFE6D6", mark: "#F4F1EA", tint: "#000000", tintAmt: 0, night: 0 },
  tarde: { bg0: "#FBC7A0", bg1: "#E8A0B9", road: "#4A4656", grass: "#B2DCBD", walk: "#EBDCE0", plaza: "#EBD8C6", mark: "#F3E6DD", tint: "#FF9663", tintAmt: 0.12, night: 0.35 },
  noite: { bg0: "#1D1536", bg1: "#3B2868", road: "#262738", grass: "#35605F", walk: "#4C4670", plaza: "#5A4F74", mark: "#8C88A8", tint: "#2A1E55", tintAmt: 0.48, night: 1 },
};

const BLDS: Bld[] = [
  { id: "conteudo", name: "Estúdio de Conteúdo", icon: "📸", i: 0.5, j: 0.5, w: 3, d: 3, h: 72, color: "#C9B6F2", roof: "garden", block: [0, 0] },
  { id: "hq", name: "Sede", icon: "🏢", i: 5.5, j: 0.6, w: 3, d: 2.8, h: 118, color: "#8FD3CF", roof: "helipad", block: [5, 0] },
  { id: "video", name: "Torre de Vídeo", icon: "▶️", i: 10.9, j: 0.9, w: 2.2, d: 2.2, h: 160, color: "#F4A7A0", roof: "antenna", block: [10, 0] },
  { id: "pub", name: "Central de Publicação", icon: "📡", i: 10.5, j: 5.4, w: 3, d: 1.7, h: 58, color: "#FFD98A", roof: "dish", block: [10, 5] },
  { id: "cafe", name: "Café do Conselho", icon: "☕", i: 10.8, j: 7.5, w: 1.8, d: 1.3, h: 30, color: "#F6B8CF", roof: "awning", block: [10, 5] },
  { id: "saude", name: "Clube de Saúde", icon: "💪", i: 0.6, j: 10.6, w: 2.8, d: 2.6, h: 48, color: "#9CC9F5", roof: "garden", block: [0, 10] },
  { id: "banco", name: "Banco & Contabilidade", icon: "🏦", i: 5.6, j: 10.6, w: 2.8, d: 2.8, h: 92, color: "#F7E08C", roof: "dish", block: [5, 10] },
  { id: "pref", name: "Prefeitura", icon: "🏛️", i: 5.8, j: 5.8, w: 2.4, d: 2.4, h: 50, color: "#EFE0C4", roof: "clock", block: [5, 5] },
];
const LOTS: number[][] = [[10.35, 10.35], [12.15, 10.35], [10.35, 12.15], [12.15, 12.15]];
const PASTELS = ["#B9E4F7", "#FFD1A8", "#D7C4F5", "#C3EBC9", "#F9C6D3", "#FFE39A"];
const TREES: number[][] = [[0.7, 5.7], [1.6, 5.55], [2.8, 5.6], [3.4, 6.4], [3.4, 7.6], [3.3, 8.5], [2.4, 8.45], [1.2, 8.5], [0.6, 7.6], [0.6, 6.6], [5.45, 8.5], [8.5, 5.45], [3.6, 13.5], [10.4, 3.6], [13.6, 0.45], [0.45, 3.65], [8.55, 13.55]];
const CABS = [
  { pts: [[4.3, 4.3], [9.7, 4.3], [9.7, 9.7], [4.3, 9.7]], closed: true, speed: 1.0, off: 0 },
  { pts: [[4.7, 4.7], [4.7, 9.3], [9.3, 9.3], [9.3, 4.7]], closed: true, speed: 0.8, off: 5 },
  { pts: [[9.3, 14.4], [9.3, -0.4]], closed: false, speed: 1.3, off: 0 },
  { pts: [[-0.4, 4.7], [14.4, 4.7]], closed: false, speed: 1.1, off: 7 },
];

const idle = (role: string): FeedItem[] => [{ time: SNAP, text: "Aguardando a próxima tarefa — " + role }];

// bots vêm do arquivo bots.js (window.CIDADE_CONFIG.bots)
const BASE_BOTS: Bot[] = ((CFG.bots || []) as any[]).map((b: any): Bot => ({
  ...b,
  activity: b.activity || "Aguardando — " + b.role,
  feed: b.feed || idle(b.role),
}));
// nomes e ícones dos prédios vêm do bots.js (window.CIDADE_CONFIG.predios)
for (const b of BLDS) { const o = (CFG.predios || {})[b.id]; if (o) { if (o.nome) b.name = o.nome; if (o.icone) b.icon = o.icone; } }
const CHIEF_ID: string = CFG.chefe || "chief";
const CHIEF_NAME: string = (BASE_BOTS.find((x: Bot) => x.id === CHIEF_ID) || { name: "O chefe" }).name;

const DELIVERED: string[] = CFG.entregues || [];
const UPCOMING: FeedItem[] = CFG.agenda || [];

// ---------- helpers ----------
function rnd(n: number): number { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function hashStr(s: string): number { let h = 7; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0; return h; }
function hexRgb(h: string): number[] { const s = h.replace("#", ""); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }
function toHex(c: number[]): string { return "#" + c.map((v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join(""); }
function shade(h: string, f: number): string { return toHex(hexRgb(h).map((v: number) => v * f)); }
function mix(a: string, b: string, t: number): string { const A = hexRgb(a), B = hexRgb(b); return toHex(A.map((v: number, k: number) => v + (B[k] - v) * t)); }
function clamp(v: number, a: number, b: number): number { return Math.max(a, Math.min(b, v)); }
function P(i: number, j: number, z: number = 0): Pt { return { x: (i - j) * 32, y: (i + j) * 16 - z }; }
function up(p: Pt, z: number): Pt { return { x: p.x, y: p.y - z }; }
function lerp(a: Pt, b: Pt, u: number): Pt { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; }
function poly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string): void {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function flat(ctx: CanvasRenderingContext2D, i: number, j: number, w: number, d: number, z: number, fill: string): void {
  poly(ctx, [P(i, j, z), P(i + w, j, z), P(i + w, j + d, z), P(i, j + d, z)], fill);
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient): void {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function windows(ctx: CanvasRenderingContext2D, A: Pt, B: Pt, len: number, h: number, o: WinOpt): void {
  const floors = Math.floor((h - 10) / 13); const cols = Math.max(1, Math.floor((len * 35.8) / 14));
  for (let r = 0; r < floors; r++) {
    const z1 = 7 + r * 13, z2 = z1 + 7.5;
    for (let k = 0; k < cols; k++) {
      const p1 = lerp(A, B, (k + 0.28) / cols), p2 = lerp(A, B, (k + 0.72) / cols);
      const on = rnd(o.seed + r * 17.3 + k * 3.1) < o.lit;
      const fill = on ? (o.night > 0.5 ? "#FFE08A" : "#FFE6B3") : o.night > 0.5 ? "rgba(18,14,38,0.55)" : "rgba(255,255,255,0.5)";
      poly(ctx, [up(p1, z1), up(p2, z1), up(p2, z2), up(p1, z2)], fill);
    }
  }
}
function box(ctx: CanvasRenderingContext2D, i: number, j: number, w: number, d: number, z0: number, h: number, col: string, win?: WinOpt): void {
  const a = P(i, j, z0), b = P(i + w, j, z0), c = P(i + w, j + d, z0), e = P(i, j + d, z0);
  poly(ctx, [b, c, up(c, h), up(b, h)], shade(col, 0.8));
  poly(ctx, [e, c, up(c, h), up(e, h)], shade(col, 0.93));
  poly(ctx, [up(a, h), up(b, h), up(c, h), up(e, h)], shade(col, 1.05));
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 0.8; ctx.beginPath();
  const ue = up(e, h), uc = up(c, h), ub = up(b, h);
  ctx.moveTo(ue.x, ue.y); ctx.lineTo(uc.x, uc.y); ctx.lineTo(ub.x, ub.y); ctx.moveTo(uc.x, uc.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  if (win) { windows(ctx, e, c, w, h, win); windows(ctx, c, b, d, h, { seed: win.seed + 50, lit: win.lit, night: win.night }); }
}
function along(pts: number[][], closed: boolean, dist: number): { i: number; j: number; dir: string; a: number } {
  const segs: number[][] = [];
  const n = closed ? pts.length : pts.length - 1;
  let total = 0;
  for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; const l = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); segs.push([p[0], p[1], q[0], q[1], l]); total += l; }
  let s = ((dist % total) + total) % total; const s0 = s;
  for (const g of segs) {
    if (s <= g[4]) { const u = s / g[4]; const a = closed ? 1 : clamp(Math.min(s0, total - s0) / 0.9, 0, 1); return { i: g[0] + (g[2] - g[0]) * u, j: g[1] + (g[3] - g[1]) * u, dir: Math.abs(g[2] - g[0]) > Math.abs(g[3] - g[1]) ? "i" : "j", a }; }
    s -= g[4];
  }
  return { i: pts[0][0], j: pts[0][1], dir: "i", a: 1 };
}
function ringPos(i0: number, j0: number, t: number): number[] {
  const a = 0.13, L = 4 - 2 * a; const u = (((t % 1) + 1) % 1) * 4; const k = Math.floor(u), f = u - k;
  if (k === 0) return [i0 + a + f * L, j0 + a];
  if (k === 1) return [i0 + a + L, j0 + a + f * L];
  if (k === 2) return [i0 + a + L - f * L, j0 + a + L];
  return [i0 + a, j0 + a + L - f * L];
}
function customBld(c: CustomBot | Con): Bld {
  const h = hashStr(c.name + c.dept); const floors = 3 + (h % 4);
  return { id: "c-" + c.id, name: c.dept, icon: "🤖", i: LOTS[c.lot][0], j: LOTS[c.lot][1], w: 1.5, d: 1.5, h: floors * 13 + 8, color: PASTELS[h % PASTELS.length], roof: h % 2 ? "antenna" : "garden", block: [10, 10] };
}
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" "); const lines: string[] = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function pill(ctx: CanvasRenderingContext2D, cx: number, bottom: number, text: string, font: string, bg: string, fg: string): Rect {
  ctx.font = font; const tw = ctx.measureText(text).width; const w = tw + 18, h = 22; const x = cx - w / 2, y = bottom - h;
  ctx.shadowColor = "rgba(0,0,0,0.18)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  rr(ctx, x, y, w, h, 11); ctx.fillStyle = bg; ctx.fill();
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, cx, y + h / 2 + 0.5);
  return { x, y, w, h };
}
function spParts(): { d: string; m: string; h: number; mi: string } {
  const f = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  const parts = f.formatToParts(new Date());
  const g = (t: string): string => { const p = parts.find((x: Intl.DateTimeFormatPart) => x.type === t); return p ? p.value : "00"; };
  return { d: g("day"), m: g("month"), h: parseInt(g("hour"), 10) % 24, mi: g("minute") };
}
function spClock(): string { const p = spParts(); return String(p.h).padStart(2, "0") + ":" + p.mi; }
function spStamp(): string { const p = spParts(); return p.d + "/" + p.m + " " + String(p.h).padStart(2, "0") + "h" + p.mi; }
function phaseOf(h: number): Phase { return h >= 6 && h < 17 ? "dia" : h >= 17 && h < 19 ? "tarde" : "noite"; }
function load<T>(k: string, def: T): T { try { const v = window.localStorage.getItem(k); return v ? (JSON.parse(v) as T) : def; } catch (e) { return def; } }
function save(k: string, v: unknown): void { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }

// ---------- world objects ----------
function drawTree(ctx: CanvasRenderingContext2D, i: number, j: number, sz: number, pal: Pal): void {
  const g = P(i, j, 3); ell(ctx, g.x + 3, g.y + 1, 11 * sz, 5.5 * sz, "rgba(0,0,0,0.13)");
  box(ctx, i - 0.05, j - 0.05, 0.1, 0.1, 3, 9 * sz, "#A07A58");
  const c = P(i, j, 3 + 18 * sz);
  const green = pal.night > 0.5 ? "#3F7A63" : pal.night > 0 ? "#78BD88" : "#7DCF98";
  dot(ctx, c.x, c.y, 11 * sz, shade(green, 0.92));
  dot(ctx, c.x + 1, c.y - 7 * sz, 8.5 * sz, green);
  dot(ctx, c.x - 3 * sz, c.y - 9 * sz, 4.5 * sz, shade(green, 1.18));
}
function drawLamp(ctx: CanvasRenderingContext2D, i: number, j: number, night: number): void {
  const a = P(i, j, 3), b = P(i, j, 30);
  ctx.strokeStyle = night > 0.5 ? "#8D88A8" : "#6B6F7A"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  if (night > 0.5) {
    const rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 11); rg.addColorStop(0, "rgba(255,231,160,0.8)"); rg.addColorStop(1, "rgba(255,231,160,0)");
    dot(ctx, b.x, b.y, 11, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, Math.PI * 2); ctx.fill();
  }
  dot(ctx, b.x, b.y, 2.6, night > 0.5 ? "#FFF0B8" : night > 0 ? "#F5E3B5" : "#D5D9E0");
}
function drawFountain(ctx: CanvasRenderingContext2D, t: number, pal: Pal): void {
  box(ctx, 1.3, 6.3, 1.4, 1.4, 3, 5, mix("#DCE3EA", pal.tint, pal.tintAmt));
  flat(ctx, 1.45, 6.45, 1.1, 1.1, 8, pal.night > 0.5 ? "#3F6E9C" : "#9ED9F2");
  box(ctx, 1.93, 6.93, 0.14, 0.14, 8, 12, "#E6EBF0");
  for (let k = 0; k < 10; k++) {
    const ang = (k / 10) * Math.PI * 2;
    for (let q = 0; q < 3; q++) {
      const f = (t * 0.9 + q / 3 + k * 0.07) % 1; const r = 0.06 + f * 0.42; const z = 20 + Math.sin(f * Math.PI) * 8 - f * 12;
      const p = P(2 + Math.cos(ang) * r, 7 + Math.sin(ang) * r, z); dot(ctx, p.x, p.y, 1.4, pal.night > 0.5 ? "rgba(170,215,255,0.9)" : "rgba(225,247,255,0.95)");
    }
  }
}
function drawRoof(ctx: CanvasRenderingContext2D, b: Bld, col: string, t: number, night: number): void {
  const zt = 3 + b.h, ci = b.i + b.w / 2, cj = b.j + b.d / 2;
  if (b.roof === "helipad") {
    box(ctx, b.i + 0.25, b.j + 0.25, 0.5, 0.4, zt, 6, "#D9DDE3");
    const c = P(ci + 0.2, cj + 0.2, zt); ctx.beginPath(); ctx.ellipse(c.x, c.y, 38, 19, 0, 0, Math.PI * 2); ctx.fillStyle = "#56626B"; ctx.fill();
    ctx.strokeStyle = night > 0.5 ? "#9FF3EE" : "#FFFFFF"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1.4, 0.7); ctx.fillStyle = "#FFFFFF"; ctx.font = "700 16px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("H", 0, 1); ctx.restore();
  } else if (b.roof === "antenna") {
    box(ctx, ci - 0.2, cj - 0.2, 0.4, 0.4, zt, 8, shade(col, 0.88));
    const a = P(ci, cj, zt + 8), top = P(ci, cj, zt + 38);
    ctx.strokeStyle = "#7A7F8C"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    const blink = 0.4 + 0.6 * Math.max(0, Math.sin(t * 3));
    dot(ctx, top.x, top.y, 2.8, "rgba(255,70,70," + blink.toFixed(2) + ")");
  } else if (b.roof === "dish") {
    box(ctx, ci - 0.3, cj - 0.3, 0.6, 0.6, zt, 6, "#D9DDE3");
    const s = P(ci, cj, zt + 6), dsh = P(ci, cj, zt + 15);
    ctx.strokeStyle = "#9AA1AC"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(dsh.x, dsh.y); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(dsh.x, dsh.y, 11, 6.5, -0.5 + Math.sin(t * 0.4) * 0.2, 0, Math.PI * 2); ctx.fillStyle = "#F2F4F7"; ctx.fill(); ctx.strokeStyle = "#B9C0C9"; ctx.lineWidth = 1; ctx.stroke();
  } else if (b.roof === "garden") {
    const g = night > 0.5 ? "#4F8A67" : "#8ACB88";
    box(ctx, b.i + 0.2, b.j + 0.2, b.w * 0.35, b.d * 0.3, zt, 4, g);
    box(ctx, b.i + b.w * 0.55, b.j + b.d * 0.55, b.w * 0.3, b.d * 0.3, zt, 4, g);
    const c1 = P(b.i + b.w * 0.7, b.j + b.d * 0.7, zt + 12); dot(ctx, c1.x, c1.y, 6, shade(g, 1.1));
    box(ctx, b.i + b.w * 0.6, b.j + 0.2, 0.3, 0.3, zt, 7, "#E3E6EB");
  } else if (b.roof === "awning") {
    const e = P(b.i, b.j + b.d, 3), c = P(b.i + b.w, b.j + b.d, 3);
    const n = 7;
    for (let k = 0; k < n; k++) {
      const p1 = lerp(e, c, k / n), p2 = lerp(e, c, (k + 1) / n);
      poly(ctx, [up(p1, b.h - 6), up(p2, b.h - 6), { x: p2.x - 3, y: p2.y - b.h + 16 }, { x: p1.x - 3, y: p1.y - b.h + 16 }], k % 2 ? "#FFFFFF" : "#F27BA0");
    }
    box(ctx, ci - 0.25, cj - 0.25, 0.5, 0.5, zt, 5, "#E3E6EB");
  }
}
function drawBld(ctx: CanvasRenderingContext2D, b: Bld, pal: Pal, t: number): void {
  const col = pal.tintAmt > 0 ? mix(b.color, pal.tint, pal.tintAmt) : b.color;
  const lit = pal.night >= 1 ? 0.7 : pal.night > 0 ? 0.3 : 0;
  box(ctx, b.i, b.j, b.w, b.d, 3, b.h, col, { seed: hashStr(b.id) % 997, lit, night: pal.night });
  // porta
  const e = P(b.i, b.j + b.d, 3), c = P(b.i + b.w, b.j + b.d, 3);
  const p1 = lerp(e, c, 0.42), p2 = lerp(e, c, 0.58);
  poly(ctx, [p1, p2, up(p2, 11), up(p1, 11)], pal.night > 0.5 ? "#FFD98A" : shade(col, 0.6));
  drawRoof(ctx, b, col, t, pal.night);
}
function drawPref(ctx: CanvasRenderingContext2D, pal: Pal): void {
  const col = pal.tintAmt > 0 ? mix("#EFE0C4", pal.tint, pal.tintAmt) : "#EFE0C4";
  box(ctx, 5.55, 5.55, 2.9, 2.9, 3, 4, shade(col, 0.95));
  box(ctx, 5.85, 5.85, 2.3, 2.3, 7, 40, col);
  const e = P(5.85, 8.15, 7), c = P(8.15, 8.15, 7), b = P(8.15, 5.85, 7);
  const cols = (A: Pt, B: Pt, dk: number): void => {
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6; const a1 = lerp(A, B, u - 0.03), a2 = lerp(A, B, u + 0.03), a3 = lerp(A, B, u + 0.055);
      poly(ctx, [up(a2, 2), up(a3, 2), up(a3, 34), up(a2, 34)], shade(col, 0.72 * dk));
      poly(ctx, [up(a1, 2), up(a2, 2), up(a2, 34), up(a1, 34)], shade(col, 1.1 * dk));
    }
  };
  cols(e, c, 1); cols(c, b, 0.9);
  const d1 = lerp(e, c, 0.44), d2 = lerp(e, c, 0.56); poly(ctx, [d1, d2, up(d2, 20), up(d1, 20)], pal.night > 0.5 ? "#FFD98A" : "#8A6F4E");
  box(ctx, 5.75, 5.75, 2.5, 2.5, 47, 6, shade(col, 1.06));
  box(ctx, 6.6, 6.6, 0.8, 0.8, 53, 34, mix(col, "#FFFFFF", 0.15));
  const cc = up(lerp(P(6.6, 7.4, 53), P(7.4, 7.4, 53), 0.5), 21);
  ctx.beginPath(); ctx.ellipse(cc.x, cc.y, 7, 7.5, 0, 0, Math.PI * 2); ctx.fillStyle = pal.night > 0.5 ? "#FFF3C4" : "#FFFFFF"; ctx.fill(); ctx.strokeStyle = "#6B5B45"; ctx.lineWidth = 1.2; ctx.stroke();
  const sp = spParts(); const ha = ((sp.h % 12) / 12) * Math.PI * 2 - Math.PI / 2; const ma = (parseInt(sp.mi, 10) / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "#3B2F22"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(cc.x, cc.y); ctx.lineTo(cc.x + Math.cos(ha) * 3.8, cc.y + Math.sin(ha) * 3.8); ctx.moveTo(cc.x, cc.y); ctx.lineTo(cc.x + Math.cos(ma) * 5.6, cc.y + Math.sin(ma) * 5.6); ctx.stroke();
  const apex = P(7, 7, 107); const t1 = P(6.6, 7.4, 87), t2 = P(7.4, 7.4, 87), t3 = P(7.4, 6.6, 87);
  poly(ctx, [t1, t2, apex], "#D08A66"); poly(ctx, [t2, t3, apex], "#B87252");
}
function drawCab(ctx: CanvasRenderingContext2D, i: number, j: number, dir: string, t: number, seed: number, night: number, alpha: number): Pt {
  ctx.globalAlpha = alpha;
  const z0 = 10 + Math.sin(t * 3 + seed) * 1.5;
  const g = P(i, j, 0.5);
  const rg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 22);
  rg.addColorStop(0, night > 0.5 ? "rgba(255,205,90,0.8)" : "rgba(255,190,60,0.38)"); rg.addColorStop(1, "rgba(255,190,60,0)");
  ell(ctx, g.x, g.y, 22, 11, rg);
  const u = P(i, j, z0 - 0.5); ell(ctx, u.x, u.y, 12, 5, night > 0.5 ? "rgba(255,240,170,0.95)" : "rgba(255,228,140,0.85)");
  const w = dir === "i" ? 0.62 : 0.32, d = dir === "i" ? 0.32 : 0.62;
  box(ctx, i - w / 2, j - d / 2, w, d, z0, 5, "#FFCF3F");
  if (dir === "i") box(ctx, i - 0.17, j - 0.12, 0.34, 0.24, z0 + 5, 4, "#3F4656"); else box(ctx, i - 0.12, j - 0.17, 0.24, 0.34, z0 + 5, 4, "#3F4656");
  box(ctx, i - 0.05, j - 0.05, 0.1, 0.1, z0 + 9, 2, "#FF8A3D");
  ctx.globalAlpha = 1;
  return P(i, j, z0 + 26);
}
function drawCon(ctx: CanvasRenderingContext2D, c: Con, t: number, pal: Pal): void {
  const el = t - c.start; const li = LOTS[c.lot][0], lj = LOTS[c.lot][1], wv = 1.5;
  const b = customBld(c); const F = Math.round((b.h - 8) / 13); const fh = (b.h) / F;
  if (el < 6.2) {
    const pulse = 0.5 + 0.5 * Math.sin(el * 6);
    flat(ctx, li - 0.06, lj - 0.06, wv + 0.12, wv + 0.12, 3.5, "rgba(255,214,74," + (0.16 + 0.2 * pulse).toFixed(2) + ")");
    ctx.save(); ctx.shadowColor = "#FFD54A"; ctx.shadowBlur = 10; ctx.strokeStyle = "#FFD54A"; ctx.lineWidth = 1.6;
    const q = [P(li - 0.06, lj - 0.06, 3.5), P(li + wv + 0.06, lj - 0.06, 3.5), P(li + wv + 0.06, lj + wv + 0.06, 3.5), P(li - 0.06, lj + wv + 0.06, 3.5)];
    ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(q[k].x, q[k].y); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  const prog = clamp((el - 1.4) / 3.4, 0, 1); const built = Math.floor(prog * F + 0.0001);
  const col = pal.tintAmt > 0 ? mix(b.color, pal.tint, pal.tintAmt) : b.color;
  if (built > 0) box(ctx, li, lj, wv, wv, 3, built * fh, col, { seed: 3, lit: pal.night >= 1 ? 0.6 : 0, night: pal.night });
  let dropZ = 3 + built * fh;
  if (built < F && el > 1.4) {
    const f = (prog * F) % 1; dropZ = 3 + built * fh + (1 - f) * 55;
    ctx.globalAlpha = 0.92; box(ctx, li, lj, wv, wv, dropZ, fh, mix(col, "#FFFFFF", 0.25)); ctx.globalAlpha = 1;
  }
  const ci = li - 0.28, cj = lj - 0.28;
  if (el < 6.3) {
    ctx.globalAlpha = clamp((6.3 - el) / 0.5, 0, 1);
    box(ctx, ci - 0.08, cj - 0.08, 0.16, 0.16, 3, 150, "#F5B700");
    const a = 0.7 + Math.sin(el * 0.9) * 1.3; const ca = Math.cos(a), sa = Math.sin(a);
    const tip = P(ci + ca * 2.4, cj + sa * 2.4, 155), back = P(ci - ca * 0.8, cj - sa * 0.8, 155);
    ctx.strokeStyle = "#F5B700"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(back.x, back.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.strokeStyle = "#C78F00"; ctx.lineWidth = 1; const top = P(ci, cj, 172); ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(tip.x, tip.y); ctx.moveTo(top.x, top.y); ctx.lineTo(back.x, back.y); ctx.stroke();
    box(ctx, ci - ca * 0.8 - 0.12, cj - sa * 0.8 - 0.12, 0.24, 0.24, 148, 7, "#5B606B");
    box(ctx, ci - 0.15, cj - 0.15, 0.3, 0.3, 150, 8, "#3F4656");
    const tr = P(ci + ca * 1.7, cj + sa * 1.7, 155), hook = P(ci + ca * 1.7, cj + sa * 1.7, Math.min(150, dropZ + fh + 10));
    ctx.strokeStyle = "#4A4E57"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tr.x, tr.y); ctx.lineTo(hook.x, hook.y); ctx.stroke(); dot(ctx, hook.x, hook.y, 2, "#4A4E57");
    ctx.globalAlpha = 1;
  }
  if (el > 0.8 && el < 5) {
    const u = (Math.sin(el * 3.2) + 1) / 2; const z = 3 + built * fh + 4;
    ctx.save(); ctx.shadowBlur = 8; ctx.lineWidth = 1.6;
    const a1 = P(li + u * wv, lj - 0.15, z), a2 = P(li + u * wv, lj + wv + 0.15, z);
    const b1 = P(li - 0.15, lj + (1 - u) * wv, z), b2 = P(li + wv + 0.15, lj + (1 - u) * wv, z);
    ctx.shadowColor = "#5CE1E6"; ctx.strokeStyle = "#5CE1E6"; ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
    ctx.shadowColor = "#FF5C8A"; ctx.strokeStyle = "#FF5C8A"; ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    const tip = P(ci, cj, 150); ctx.globalAlpha = 0.35; ctx.strokeStyle = "#5CE1E6"; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(a1.x, a1.y); ctx.moveTo(tip.x, tip.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
    ctx.restore();
  }
  if (el > 4.7 && el < 6.5) {
    const f = (el - 4.7) / 1.8;
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2; const r = 0.5 + f * 1.1;
      const p = P(li + wv / 2 + Math.cos(ang) * r, lj + wv / 2 + Math.sin(ang) * r, 4 + f * 8);
      dot(ctx, p.x, p.y, 4 + f * 9, "rgba(236,226,212," + (0.65 * (1 - f)).toFixed(2) + ")");
    }
  }
}

interface RCtx { live: Live; view: View; hits: Hit[]; con: { cur: Con | null }; onDone: { cur: (c: Con) => void }; transit: { n: number } }

function render(ctx: CanvasRenderingContext2D, t: number, R: RCtx): void {
  const L = R.live; const dpr = window.devicePixelRatio || 1; const W = L.w, H = L.h;
  const pal = PALS[L.phase];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.bg0); g.addColorStop(1, pal.bg1); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (pal.night >= 1) for (let k = 0; k < 70; k++) { const a = 0.35 + 0.35 * Math.sin(t * 1.3 + k); ctx.fillStyle = "rgba(255,255,255," + a.toFixed(2) + ")"; ctx.fillRect(rnd(k) * W, rnd(k + 99) * H * 0.7, 1.6, 1.6); }
  const base = Math.min(W / 960, H / 610); const s = base * R.view.zoom;
  const ox = W / 2 + R.view.px, oy = H / 2 + R.view.py - 175 * s;
  const toS = (p: Pt): Pt => ({ x: ox + p.x * s, y: oy + p.y * s });
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);

  // base / ruas
  box(ctx, 0, 0, 14, 14, -18, 18, pal.road);
  ctx.strokeStyle = pal.mark; ctx.lineWidth = 1.4;
  for (const r of [4, 9]) for (let k = 0; k < 14; k++) {
    if (k === 4 || k === 9) continue;
    let a = P(r + 0.5, k + 0.25), b = P(r + 0.5, k + 0.75); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    a = P(k + 0.25, r + 0.5); b = P(k + 0.75, r + 0.5); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const zebra = pal.night > 0.5 ? "rgba(220,215,240,0.55)" : "rgba(255,255,255,0.85)";
  for (const a of [4, 9]) for (const b of [4, 9]) {
    for (let q = 0; q < 5; q++) {
      const u = 0.1 + q * 0.17;
      for (const band of [[b - 0.45, b - 0.12], [b + 1.12, b + 1.45]]) flat(ctx, a + u, band[0], 0.09, band[1] - band[0], 0, zebra);
      for (const band of [[a - 0.45, a - 0.12], [a + 1.12, a + 1.45]]) flat(ctx, band[0], b + u, band[1] - band[0], 0.09, 0, zebra);
    }
  }
  // quarteirões
  for (const bi of [0, 5, 10]) for (const bj of [0, 5, 10]) {
    box(ctx, bi, bj, 4, 4, 0, 3, pal.walk);
    const center = bi === 5 && bj === 5;
    flat(ctx, bi + 0.28, bj + 0.28, 3.44, 3.44, 3, center ? pal.plaza : pal.grass);
  }
  // parque: caminhos
  flat(ctx, 0.28, 6.85, 3.44, 0.3, 3.01, pal.plaza); flat(ctx, 1.85, 5.28, 0.3, 3.44, 3.01, pal.plaza);
  // praça: grama nos cantos
  flat(ctx, 5.3, 5.3, 0.6, 0.6, 3.01, pal.grass); flat(ctx, 8.1, 8.1, 0.6, 0.6, 3.01, pal.grass);
  // lotes vazios
  const usedLots = new Set<number>(L.customs.map((c: CustomBot) => c.lot)); if (R.con.cur) usedLots.add(R.con.cur.lot);
  ctx.setLineDash([4, 3]); ctx.strokeStyle = pal.night > 0.5 ? "rgba(220,210,255,0.5)" : "rgba(70,70,95,0.4)"; ctx.lineWidth = 1.2;
  LOTS.forEach((lt: number[], k: number) => {
    if (usedLots.has(k)) return;
    flat(ctx, lt[0], lt[1], 1.5, 1.5, 3.02, "rgba(255,255,255,0.18)");
    const q = [P(lt[0], lt[1], 3), P(lt[0] + 1.5, lt[1], 3), P(lt[0] + 1.5, lt[1] + 1.5, 3), P(lt[0], lt[1] + 1.5, 3)];
    ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); for (let n = 1; n < 4; n++) ctx.lineTo(q[n].x, q[n].y); ctx.closePath(); ctx.stroke();
  });
  ctx.setLineDash([]);
  // postes
  const lamps: number[][] = [];
  for (const bi of [0, 5, 10]) for (const bj of [0, 5, 10]) for (const c of [[0.14, 0.14], [3.86, 0.14], [3.86, 3.86], [0.14, 3.86]]) lamps.push([bi + c[0], bj + c[1]]);
  if (pal.night > 0.5) {
    ctx.globalCompositeOperation = "lighter";
    for (const lp of lamps) { const p = P(lp[0], lp[1], 3); const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34); rg.addColorStop(0, "rgba(255,215,140,0.35)"); rg.addColorStop(1, "rgba(255,215,140,0)"); ell(ctx, p.x, p.y, 34, 17, rg); }
    ctx.globalCompositeOperation = "source-over";
  }

  // objetos ordenados
  const objs: { k: number; f: () => void }[] = [];
  const customBlds = L.customs.map((c: CustomBot) => customBld(c));
  for (const b of BLDS) objs.push({ k: b.i + b.w / 2 + b.j + b.d / 2, f: () => (b.id === "pref" ? drawPref(ctx, pal) : drawBld(ctx, b, pal, t)) });
  for (const b of customBlds) objs.push({ k: b.i + b.w / 2 + b.j + b.d / 2, f: () => drawBld(ctx, b, pal, t) });
  for (const tr of TREES) objs.push({ k: tr[0] + tr[1], f: () => drawTree(ctx, tr[0], tr[1], 0.9 + rnd(tr[0] * 3 + tr[1]) * 0.35, pal) });
  objs.push({ k: 9, f: () => drawFountain(ctx, t, pal) });
  for (const lp of lamps) objs.push({ k: lp[0] + lp[1], f: () => drawLamp(ctx, lp[0], lp[1], pal.night) });
  const con = R.con.cur;
  if (con) objs.push({ k: LOTS[con.lot][0] + LOTS[con.lot][1] + 1.5, f: () => drawCon(ctx, con, t, pal) });

  // passageiros
  const working = L.bots.filter((b: Bot) => L.st[b.id] === "trabalhando" && L.vis[b.id] && b.id !== L.selected);
  const win = Math.floor(t / 16); const riding = t % 16 < 10;
  const riders: Record<number, Bot> = {}; const riderIds = new Set<string>();
  if (riding && working.length) for (const ci of [0, 2]) { const b = working[(win + ci) % working.length]; if (!riderIds.has(b.id)) { riders[ci] = b; riderIds.add(b.id); } }
  R.transit.n = riderIds.size;
  const cabAnchors: { p: Pt; bot: Bot; a: number }[] = [];
  CABS.forEach((c: { pts: number[][]; closed: boolean; speed: number; off: number }, ci: number) => {
    const pos = along(c.pts, c.closed, c.off + t * c.speed);
    objs.push({ k: pos.i + pos.j, f: () => { const anc = drawCab(ctx, pos.i, pos.j, pos.dir, t, ci * 2.1, pal.night, pos.a); const rb = riders[ci]; if (rb) cabAnchors.push({ p: anc, bot: rb, a: pos.a }); } });
  });
  objs.sort((a: { k: number }, b: { k: number }) => a.k - b.k);
  for (const o of objs) o.f();
  if (con && t - con.start > 6.6) { R.con.cur = null; R.onDone.cur(con); }

  // ---------- camada de tela ----------
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  R.hits.length = 0;
  const fs = s < 0.5 ? 10 : 11;
  const pf = "600 " + fs + "px " + L.font;
  const allB = [...BLDS, ...customBlds];
  for (const b of allB) {
    const extra = b.id === "pref" ? 58 : b.roof === "antenna" ? 38 : b.roof === "dish" ? 18 : 10;
    const anc = toS(P(b.i + b.w / 2, b.j + b.d / 2, 3 + b.h + extra));
    const lift = b.id === "cafe" ? 14 : 22;
    const dim = L.deptFilter && L.deptFilter !== b.id;
    ctx.globalAlpha = dim ? 0.45 : 1;
    ctx.strokeStyle = "rgba(47,52,65,0.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(anc.x, anc.y); ctx.lineTo(anc.x, anc.y - lift); ctx.stroke();
    dot(ctx, anc.x, anc.y, 2, "rgba(47,52,65,0.7)");
    const active = L.deptFilter === b.id;
    const r = pill(ctx, anc.x, anc.y - lift, b.icon + "  " + b.name, pf, active ? ORANGE : "rgba(47,52,65,0.94)", "#FFFFFF");
    ctx.globalAlpha = 1;
    R.hits.push({ kind: "bld", id: b.id, x: r.x, y: r.y, w: r.w, h: r.h });
  }
  // Novo Distrito
  {
    const anc = toS(P(12, 12, 6));
    const full = usedLots.size >= LOTS.length;
    const r1 = pill(ctx, anc.x, anc.y + 14, "🚧  Novo Distrito", pf, "rgba(47,52,65,0.94)", "#FFFFFF");
    const r2 = pill(ctx, anc.x, anc.y + 42, R.con.cur ? "🏗️ Construindo…" : full ? "Distrito lotado" : "+ Novo bot", "700 " + fs + "px " + L.font, R.con.cur || full ? "#8E96A3" : ORANGE, "#FFFFFF");
    R.hits.push({ kind: "new", id: "new", x: r1.x, y: r1.y, w: r1.w, h: r1.h }); R.hits.push({ kind: "new", id: "new", x: r2.x, y: r2.y, w: r2.w, h: r2.h });
  }
  // bots
  const rad = clamp(11 * Math.sqrt(s / 0.8), 8, 15);
  const byBlock: Record<string, Bot[]> = {};
  for (const b of L.bots) { const bl = b.custom ? [10, 10] : (BLDS.find((x: Bld) => x.id === b.bld) || BLDS[0]).block; const key = bl[0] + "-" + bl[1]; (byBlock[key] = byBlock[key] || []).push(b); }
  const drawn: { b: Bot; p: Pt; st: Status }[] = [];
  for (const key of Object.keys(byBlock)) {
    const list = byBlock[key]; const bl = key.split("-").map((v: string) => parseInt(v, 10));
    list.forEach((b: Bot, idx: number) => {
      if (!L.vis[b.id] || riderIds.has(b.id)) return;
      const st = L.st[b.id]; let pi: number, pj: number;
      if (b.id === CHIEF_ID && st === "precisa") { pi = 8.62; pj = 7.0 + Math.sin(t * 0.6) * 0.05; }
      else {
        const ph = idx / list.length + (st === "trabalhando" ? t * 0.013 : Math.sin(t * 0.25 + idx) * 0.006);
        const rp = ringPos(bl[0], bl[1], ph); pi = rp[0]; pj = rp[1];
      }
      const bob = Math.sin(t * 2 + idx * 1.7) * 2;
      const sh = toS(P(pi, pj, 3)); ell(ctx, sh.x, sh.y, rad * 0.8, rad * 0.35, "rgba(0,0,0,0.16)");
      drawn.push({ b, p: toS(P(pi, pj, 3 + 17 + bob)), st });
    });
  }
  for (const ca of cabAnchors) drawn.push({ b: ca.bot, p: toS(ca.p), st: L.st[ca.bot.id] });
  drawn.sort((a: { p: Pt }, b: { p: Pt }) => a.p.y - b.p.y);
  const tagF = "600 " + (fs - 1) + "px " + L.font;
  for (const d of drawn) {
    const sel = L.selected === d.b.id; const { x, y } = d.p;
    if (sel) { const pr = rad + 5 + Math.sin(t * 4) * 2; ctx.strokeStyle = "rgba(242,138,46,0.9)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.stroke(); }
    ctx.shadowColor = "rgba(0,0,0,0.2)"; ctx.shadowBlur = 6; dot(ctx, x, y, rad, "#FFFFFF"); ctx.shadowColor = "transparent"; ctx.shadowBlur = 0;
    ctx.strokeStyle = ST[d.st].color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, rad - 1, 0, Math.PI * 2); ctx.stroke();
    ctx.font = Math.round(rad * 1.05) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(d.b.icon, x, y + 1);
    if (s >= 0.45 || sel || d.st === "precisa") {
      ctx.font = tagF; const tw = ctx.measureText(d.b.name).width; const tw2 = tw + 10, th = 15;
      rr(ctx, x - tw2 / 2, y + rad + 3, tw2, th, 7.5); ctx.fillStyle = sel ? ORANGE : "rgba(40,42,54,0.86)"; ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.fillText(d.b.name, x, y + rad + 3 + th / 2 + 0.5);
    }
    R.hits.push({ kind: "bot", id: d.b.id, x: x - rad - 3, y: y - rad - 3, w: rad * 2 + 6, h: rad * 2 + 22 });
  }
  // balões "precisa de você"
  for (const d of drawn) {
    const pend = L.pending[d.b.id]; if (!pend || !pend.length || d.st !== "precisa") continue;
    const q = pend[Math.floor(t / 6) % pend.length];
    const maxW = Math.min(210, W * 0.55);
    ctx.font = "500 11px " + L.font; const lines = wrapText(ctx, q, maxW).slice(0, 4);
    let lw = 0; for (const l of lines) lw = Math.max(lw, ctx.measureText(l).width);
    ctx.font = "800 10px " + L.font; const hw = ctx.measureText("❗ PRECISA DE VOCÊ").width;
    const w = Math.max(lw, hw) + 22, h = 26 + lines.length * 14;
    const bob = Math.sin(t * 2.2) * 2; const bx = clamp(d.p.x - w / 2, 6, W - w - 6), by = d.p.y - rad - 16 - h + bob;
    ctx.shadowColor = "rgba(240,120,20,0.4)"; ctx.shadowBlur = 12; rr(ctx, bx, by, w, h, 10); ctx.fillStyle = ORANGE; ctx.fill(); ctx.shadowColor = "transparent"; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(d.p.x - 6, by + h - 0.5); ctx.lineTo(d.p.x + 6, by + h - 0.5); ctx.lineTo(d.p.x, by + h + 8); ctx.closePath(); ctx.fill();
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#FFFFFF"; ctx.font = "800 10px " + L.font; ctx.fillText("❗ PRECISA DE VOCÊ", bx + 11, by + 13);
    ctx.font = "500 11px " + L.font; lines.forEach((l: string, k: number) => ctx.fillText(l, bx + 11, by + 29 + k * 14));
    if (pend.length > 1) { ctx.textAlign = "right"; ctx.font = "700 9px " + L.font; ctx.fillText((Math.floor(t / 6) % pend.length) + 1 + "/" + pend.length, bx + w - 9, by + 13); }
    R.hits.push({ kind: "bot", id: d.b.id, x: bx, y: by, w, h });
  }
}

// ---------- UI ----------
function Logo(): JSX.Element {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
      <polygon points="20,3 36,12 20,21 4,12" fill="#FFB45E" />
      <polygon points="4,12 20,21 20,38 4,29" fill="#F28A2E" />
      <polygon points="36,12 20,21 20,38 36,29" fill="#D46E17" />
      <circle cx="9.5" cy="21" r="1.7" fill="#3B2414" />
      <circle cx="15.5" cy="24.3" r="1.7" fill="#3B2414" />
      <path d="M8 26.5 Q12 32 17.5 29.5" stroke="#3B2414" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const theme = useTheme();
  const wrapRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [wrapW, setWrapW] = useState<number>(1100);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 760, h: 600 });
  const [mode, setMode] = useState<Mode>("agora");
  const [filters, setFilters] = useState<Record<Status, boolean>>({ trabalhando: true, precisa: true, ocioso: true, erro: true });
  const [deptFilter, setDeptFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, Decision>>(() => load<Record<string, Decision>>(KEY_D, {}));
  const [customs, setCustoms] = useState<CustomBot[]>(() => load<CustomBot[]>(KEY_C, []));
  const [modal, setModal] = useState<boolean>(false);
  const [nName, setNName] = useState<string>("");
  const [nDept, setNDept] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);
  const [transit, setTransit] = useState<number>(0);
  const [sheetOpen, setSheetOpen] = useState<boolean>(true);
  const [clock, setClock] = useState<string>(spClock());
  const [building, setBuilding] = useState<boolean>(false);

  const narrow = wrapW < 820;
  const cityH = narrow ? Math.round(clamp(wrapW * 1.12, 400, 560)) : 620;

  const bots = useMemo<Bot[]>(() => [
    ...BASE_BOTS,
    ...customs.map((c: CustomBot): Bot => ({ id: c.id, name: c.name, dept: c.dept, bld: "c-" + c.id, icon: "🤖", status: "ocioso", role: "recém-chegado ao Novo Distrito", activity: "Recém-chegado — aguardando a primeira tarefa", feed: [{ time: c.at, text: "Prédio construído no Novo Distrito (local)" }], custom: true, createdAt: c.at })),
  ], [customs]);

  const pending = useMemo<Record<string, string[]>>(() => {
    const m: Record<string, string[]> = {};
    for (const b of bots) if (b.asks) m[b.id] = b.asks.filter((a: Ask) => !decisions[a.id]).map((a: Ask) => a.q);
    return m;
  }, [bots, decisions]);
  const st = useMemo<Record<string, Status>>(() => {
    const m: Record<string, Status> = {};
    for (const b of bots) m[b.id] = b.asks ? (pending[b.id].length ? "precisa" : "trabalhando") : b.status;
    return m;
  }, [bots, pending]);
  const vis = useMemo<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    for (const b of bots) m[b.id] = filters[st[b.id]] && (!deptFilter || b.bld === deptFilter);
    return m;
  }, [bots, st, filters, deptFilter]);

  const phase: Phase = mode === "agora" ? phaseOf(parseInt(clock.slice(0, 2), 10)) : mode;
  const night = phase === "noite";

  const viewRef = useRef<View>({ zoom: 1, px: 0, py: 0 });
  (window as any).__viewRef = viewRef;
  const hitsRef = useRef<Hit[]>([]);
  const conRef = useRef<{ cur: Con | null }>({ cur: null });
  const transitRef = useRef<{ n: number }>({ n: 0 });
  const doneRef = useRef<{ cur: (c: Con) => void }>({ cur: () => undefined });
  const liveRef = useRef<Live>({ bots, st, vis, pending, selected, phase, customs, w: size.w, h: size.h, font: theme.font.family, deptFilter });
  liveRef.current = { bots, st, vis, pending, selected, phase, customs, w: size.w, h: size.h, font: theme.font.family, deptFilter };

  doneRef.current.cur = (c: Con): void => {
    const cb: CustomBot = { id: c.id, name: c.name, dept: c.dept, lot: c.lot, at: spStamp() };
    setCustoms((prev: CustomBot[]) => { const n = [...prev, cb]; save(KEY_C, n); return n; });
    setBuilding(false);
    setToast("🏢 Prédio pronto! " + c.name + " (" + c.dept + ") se mudou para o Novo Distrito.");
  };

  // tamanho
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (wrapRef.current) setWrapW(wrapRef.current.clientWidth);
      if (cityRef.current) setSize({ w: cityRef.current.clientWidth, h: cityRef.current.clientHeight });
    });
    if (wrapRef.current) ro.observe(wrapRef.current);
    if (cityRef.current) ro.observe(cityRef.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    viewRef.current = { zoom: narrow ? 1.3 : 1, px: 0, py: narrow ? 10 : 0 };
  }, [narrow]);
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, Math.round(size.w * dpr)); cv.height = Math.max(1, Math.round(size.h * dpr));
  }, [size]);
  // loop
  useEffect(() => {
    let raf = 0;
    const loop = (ts: number): void => {
      const cv = canvasRef.current;
      if (cv) { const ctx = cv.getContext("2d"); if (ctx) { try { render(ctx, ts / 1000, { live: liveRef.current, view: viewRef.current, hits: hitsRef.current, con: conRef.current, onDone: doneRef.current, transit: transitRef.current }); } catch (e) { /* segue */ } } }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => { setTransit(transitRef.current.n); setClock(spClock()); }, 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => { if (!toast) return; const id = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(id); }, [toast]);

  const select = (id: string | null): void => {
    setSelected(id);
    if (id && narrow) { setSheetOpen(true); window.setTimeout(() => { if (sheetRef.current) sheetRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }
  };
  const openNew = (): void => {
    if (conRef.current.cur) { setToast("🏗️ Já tem uma obra em andamento — aguarde terminar."); return; }
    const used = new Set<number>(customs.map((c: CustomBot) => c.lot));
    if (used.size >= LOTS.length) { setToast("O Novo Distrito está lotado (4 lotes). Demola um prédio local para liberar espaço."); return; }
    setModal(true);
  };
  const startBuild = (): void => {
    const name = nName.trim().slice(0, 24), dept = nDept.trim().slice(0, 28);
    if (!name || !dept) { setToast("Preencha o nome e o departamento do bot."); return; }
    const used = new Set<number>(customs.map((c: CustomBot) => c.lot)); let lot = -1;
    for (let k = 0; k < LOTS.length; k++) if (!used.has(k)) { lot = k; break; }
    if (lot < 0) { setToast("O Novo Distrito está lotado."); return; }
    conRef.current.cur = { lot, name, dept, start: performance.now() / 1000, id: "novo-" + Date.now().toString(36) };
    setBuilding(true); setModal(false); setNName(""); setNDept("");
    setToast("🏗️ Obra iniciada: prédio de " + dept + " para " + name + ".");
  };
  const demolish = (id: string): void => {
    setCustoms((prev: CustomBot[]) => { const n = prev.filter((c: CustomBot) => c.id !== id); save(KEY_C, n); return n; });
    setSelected(null); setToast("Prédio local removido do Novo Distrito.");
  };
  const decide = (askId: string, v: "aprovado" | "recusado" | null): void => {
    setDecisions((prev: Record<string, Decision>) => {
      const n: Record<string, Decision> = { ...prev };
      if (v) n[askId] = { v, at: spStamp() }; else delete n[askId];
      save(KEY_D, n); return n;
    });
    setToast(v ? (v === "aprovado" ? "✅ Marcado localmente como aprovado." : "✖️ Marcado localmente como recusado.") + " O bot não foi avisado." : "Marcação local desfeita.");
  };

  const onCanvasClick = (x: number, y: number): void => {
    const hs = hitsRef.current;
    for (let k = hs.length - 1; k >= 0; k--) {
      const h = hs[k];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        if (h.kind === "bot") select(h.id);
        else if (h.kind === "new") openNew();
        else if (h.kind === "bld") {
          if (h.id === "hq") { setToast(CFG.mensagemSede || "🏢 Sede. Aqui não mora nenhum bot."); return; }
          setDeptFilter(deptFilter === h.id ? null : h.id); setSelected(null);
          if (narrow) setSheetOpen(true);
        }
        return;
      }
    }
  };
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const onDown = (e: PointerEvent<HTMLCanvasElement>): void => { drag.current = { x: e.clientX, y: e.clientY, px: viewRef.current.px, py: viewRef.current.py, moved: false }; };
  const onMove = (e: PointerEvent<HTMLCanvasElement>): void => {
    const d = drag.current; const cv = canvasRef.current;
    if (!d) {
      if (cv) { const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; const over = hitsRef.current.some((h: Hit) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h); cv.style.cursor = over ? "pointer" : "grab"; }
      return;
    }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (d.moved) { viewRef.current.px = d.px + dx; viewRef.current.py = d.py + dy; }
  };
  const onUp = (e: PointerEvent<HTMLCanvasElement>): void => {
    const d = drag.current; drag.current = null; const cv = canvasRef.current;
    if (d && !d.moved && cv) { const r = cv.getBoundingClientRect(); onCanvasClick(e.clientX - r.left, e.clientY - r.top); }
  };
  const zoomBy = (f: number): void => { viewRef.current.zoom = clamp(viewRef.current.zoom * f, 0.6, 2.8); };
  const recenter = (): void => { viewRef.current = { zoom: narrow ? 1.3 : 1, px: 0, py: narrow ? 10 : 0 }; };

  // contagens
  const count = (s: Status): number => bots.filter((b: Bot) => st[b.id] === s).length;
  const nWork = count("trabalhando"), nNeed = count("precisa"), nIdle = count("ocioso"), nErr = count("erro");
  const nPend = Object.keys(pending).reduce((a: number, k: string) => a + pending[k].length, 0);

  const order: Record<Status, number> = { precisa: 0, erro: 1, trabalhando: 2, ocioso: 3 };
  const list = bots.filter((b: Bot) => vis[b.id]).sort((a: Bot, b: Bot) => order[st[a.id]] - order[st[b.id]]);
  const sel = selected ? bots.find((b: Bot) => b.id === selected) || null : null;
  const deptName = deptFilter ? ([...BLDS, ...customs.map((c: CustomBot) => customBld(c))].find((b: Bld) => b.id === deptFilter) || { name: "" }).name : "";

  // notícias
  const decidedNews: string[] = [];
  for (const b of bots) if (b.asks) for (const a of b.asks) { const d = decisions[a.id]; if (d) decidedNews.push((d.v === "aprovado" ? "✅ " : "✖️ ") + "Você marcou localmente (" + d.at + "): " + a.q); }
  const news: string[] = [
    ...(nPend ? ["🏛️ " + CHIEF_NAME + " está na Prefeitura com " + nPend + (nPend > 1 ? " pedidos" : " pedido") + " para você"] : []),
    ...decidedNews,
    ...DELIVERED.map((d: string) => "📦 Entregue hoje — " + d),
    ...((CFG.noticias || []) as string[]),
    ...UPCOMING.map((u: FeedItem) => "📅 " + u.time + " — " + u.text),
    ...customs.map((c: CustomBot) => "🏗️ Novo prédio no Novo Distrito: " + c.dept + " (" + c.name + ")"),
  ];

  // estilos
  const font: CSSProperties = { fontFamily: theme.font.family };
  const panelBg = theme.bg.elevated; const bd = "1px solid " + theme.border.default;
  const chipOver: CSSProperties = { background: night ? "rgba(30,24,56,0.82)" : "rgba(255,255,255,0.88)", color: night ? "#FFFFFF" : DARK, border: "none", borderRadius: 999, padding: "6px 11px", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, boxShadow: "0 2px 8px rgba(0,0,0,0.12)", fontFamily: theme.font.family };
  const badge = (s: Status): JSX.Element => (<span style={{ background: ST[s].color, color: "#FFFFFF", borderRadius: 999, padding: "2px 8px", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{ST[s].label}</span>);
  const iconCircle = (b: Bot, sz: number): JSX.Element => (<div style={{ width: sz, height: sz, borderRadius: "50%", background: "#FFFFFF", border: "2.5px solid " + ST[st[b.id]].color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.round(sz * 0.5), flexShrink: 0 }}>{b.icon}</div>);
  const pillBtn = (bg: string): CSSProperties => ({ background: bg, color: "#FFFFFF", border: "none", borderRadius: 999, padding: "8px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: theme.font.family });
  const stat = (n: number, label: string, color: string, title?: string): JSX.Element => (
    <div title={title} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 999, border: bd, background: panelBg, fontSize: 12 }}>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
      <b style={{ fontSize: 13 }}>{n}</b><span style={{ color: theme.text.secondary }}>{label}</span>
    </div>
  );

  const modeOpts: { v: Mode; l: string }[] = [{ v: "agora", l: "Agora · " + clock }, { v: "dia", l: "☀️ Dia" }, { v: "tarde", l: "🌇 Fim de tarde" }, { v: "noite", l: "🌙 Noite" }];
  const controls = (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {(Object.keys(ST) as Status[]).map((s: Status) => (
          <button key={s} onClick={() => setFilters({ ...filters, [s]: !filters[s] })} style={{ ...chipOver, opacity: filters[s] ? 1 : 0.45 }} title={filters[s] ? "Ocultar" : "Mostrar"}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: ST[s].color }} />{ST[s].label} ({count(s)})
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 2, padding: 3, borderRadius: 999, background: night ? "rgba(30,24,56,0.82)" : "rgba(255,255,255,0.88)", boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
        {modeOpts.map((o: { v: Mode; l: string }) => (
          <button key={o.v} onClick={() => setMode(o.v)} style={{ border: "none", borderRadius: 999, padding: "6px 11px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: theme.font.family, background: mode === o.v ? ORANGE : "transparent", color: mode === o.v ? "#FFFFFF" : night ? "#FFFFFF" : DARK }}>{o.l}</button>
        ))}
      </div>
    </div>
  );

  const feedFor = (b: Bot): FeedItem[] => {
    const f: FeedItem[] = [...b.feed];
    if (b.asks) for (const a of b.asks) { const d = decisions[a.id]; if (d) f.unshift({ time: d.at + " · local", text: "Você marcou " + (d.v === "aprovado" ? "Aprovado" : "Recusado") + ": " + a.q }); }
    return f;
  };

  const listView = (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "14px 16px 8px" }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Cidadãos <span style={{ color: theme.text.tertiary, fontWeight: 500 }}>{list.length}</span></div>
        {deptFilter && <button onClick={() => setDeptFilter(null)} style={{ ...pillBtn(DARK), padding: "4px 10px", fontSize: 11 }}>{deptName} ✕</button>}
      </div>
      <div style={{ padding: "0 8px 10px" }}>
        {list.map((b: Bot) => (
          <div key={b.id} onClick={() => select(b.id)} style={{ display: "flex", gap: 10, alignItems: "center", padding: "9px 8px", borderRadius: 12, cursor: "pointer", background: selected === b.id ? theme.fill.hover : "transparent" }}>
            {iconCircle(b, 36)}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 650, fontSize: 13.5 }}>{b.name}</span>{badge(st[b.id])}
              </div>
              <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{b.dept}</div>
              <div style={{ fontSize: 12, color: theme.text.secondary, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{st[b.id] === "trabalhando" && b.activityDone ? b.activityDone : b.activity}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const detailView = sel ? (
    <div style={{ padding: "12px 16px 18px" }}>
      <button onClick={() => setSelected(null)} style={{ background: "transparent", border: "none", color: theme.text.secondary, cursor: "pointer", padding: 0, fontSize: 13, fontFamily: theme.font.family }}>← Cidadãos</button>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
        {iconCircle(sel, 54)}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{sel.name}</div>
          <div style={{ fontSize: 12, color: theme.text.tertiary, marginBottom: 4 }}>{sel.dept}</div>
          {badge(st[sel.id])}
        </div>
      </div>
      <div style={{ fontSize: 12.5, color: theme.text.secondary, marginTop: 10 }}>Função: {sel.role}</div>

      {sel.task && (
        <div style={{ marginTop: 14, border: bd, borderRadius: 14, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, color: theme.text.tertiary }}>TAREFA ATUAL</div>
          <div style={{ fontWeight: 650, fontSize: 14, marginTop: 4 }}>{sel.task.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: ORANGE }}>{sel.task.step ? "Etapa " + sel.task.step + " de " + sel.task.total : "Em andamento"}</span>
            {sel.task.step && sel.task.total && (<div style={{ flex: 1, height: 6, borderRadius: 3, background: theme.fill.secondary }}><div style={{ width: (sel.task.step / sel.task.total) * 100 + "%", height: 6, borderRadius: 3, background: ORANGE }} /></div>)}
          </div>
          <div style={{ marginTop: 10 }}>
            {sel.task.subs.map((s: Sub, k: number) => (
              <div key={k} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, padding: "4px 0", color: s.done ? theme.text.secondary : theme.text.primary }}>
                <span style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, marginTop: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#FFFFFF", background: s.done ? "#2EAD6B" : "transparent", border: s.done ? "none" : "1.5px solid " + theme.border.strong }}>{s.done ? "✓" : ""}</span>
                <span style={{ textDecoration: s.done ? "line-through" : "none" }}>{s.t}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: theme.text.tertiary, marginTop: 6 }}>Status de exemplo (edite o bots.js)</div>
        </div>
      )}
      {sel.also && <div style={{ fontSize: 12.5, color: theme.text.secondary, marginTop: 10 }}>{sel.also}</div>}
      {!sel.task && <div style={{ marginTop: 14, border: bd, borderRadius: 14, padding: 12, fontSize: 13, color: theme.text.secondary }}>{sel.activity}</div>}

      {sel.asks && sel.asks.map((a: Ask) => {
        const d = decisions[a.id];
        return (
          <div key={a.id} style={{ marginTop: 12, borderRadius: 14, padding: 12, border: "1.5px solid " + (d ? theme.border.default : ORANGE) }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6, color: d ? theme.text.tertiary : ORANGE }}>{d ? "MARCADO LOCALMENTE" : "PRECISA DE VOCÊ"}</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>{a.q}</div>
            <div style={{ fontSize: 11.5, color: theme.text.tertiary, marginTop: 2 }}>{a.task}</div>
            {d ? (
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 10, fontSize: 12.5 }}>
                <span style={{ fontWeight: 700, color: d.v === "aprovado" ? "#2EAD6B" : theme.text.secondary }}>{d.v === "aprovado" ? "✓ Aprovado" : "✕ Recusado"} · {d.at}</span>
                <button onClick={() => decide(a.id, null)} style={{ background: "transparent", border: bd, borderRadius: 999, padding: "4px 10px", cursor: "pointer", color: theme.text.primary, fontSize: 12, fontFamily: theme.font.family }}>Desfazer</button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                <button onClick={() => decide(a.id, "aprovado")} style={pillBtn(ORANGE)}>Aprovar</button>
                <button onClick={() => decide(a.id, "recusado")} style={pillBtn(DARK)}>Recusar</button>
              </div>
            )}
          </div>
        );
      })}
      {sel.asks && <div style={{ fontSize: 11.5, color: theme.text.tertiary, marginTop: 8 }}>Marcação local — para responder de verdade, fale com o seu bot de verdade.</div>}
      {sel.custom && <div style={{ marginTop: 12 }}><button onClick={() => demolish(sel.id)} style={{ ...pillBtn(DARK), padding: "6px 14px", fontSize: 12 }}>Demolir prédio (local)</button><div style={{ fontSize: 11.5, color: theme.text.tertiary, marginTop: 6 }}>Bot criado só nesta página (salvo no seu navegador). Para criar um bot de verdade, crie o agente na sua plataforma e depois inclua no bots.js.</div></div>}

      <div style={{ marginTop: 18, fontSize: 11, fontWeight: 700, letterSpacing: 0.6, color: theme.text.tertiary }}>FEED DA CIDADE</div>
      <div style={{ marginTop: 6, borderLeft: "2px solid " + theme.border.default, paddingLeft: 12 }}>
        {feedFor(sel).map((f: FeedItem, k: number) => (
          <div key={k} style={{ padding: "5px 0" }}>
            <div style={{ fontSize: 11, color: theme.text.tertiary, fontFamily: theme.font.mono }}>{f.time}</div>
            <div style={{ fontSize: 12.5 }}>{f.text}</div>
          </div>
        ))}
        <div style={{ padding: "8px 0 2px", fontSize: 11, fontWeight: 700, color: theme.text.tertiary }}>Entregues hoje na cidade</div>
        {DELIVERED.map((d: string, k: number) => (<div key={k} style={{ padding: "3px 0" }}><span style={{ fontSize: 11, color: theme.text.tertiary, fontFamily: theme.font.mono }}>hoje </span><span style={{ fontSize: 12.5 }}>{d}</span></div>))}
        <div style={{ padding: "8px 0 2px", fontSize: 11, fontWeight: 700, color: theme.text.tertiary }}>Próximos na agenda da cidade</div>
        {UPCOMING.map((u: FeedItem, k: number) => (<div key={k} style={{ padding: "3px 0" }}><span style={{ fontSize: 11, color: theme.text.tertiary, fontFamily: theme.font.mono }}>{u.time} </span><span style={{ fontSize: 12.5 }}>{u.text}</span></div>))}
      </div>
    </div>
  ) : null;

  const css = "@keyframes cdbTicker{from{transform:translateX(0)}to{transform:translateX(-50%)}}@keyframes cdbToast{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}.cdb-in{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;font-size:14px;outline:none}";
  const inputStyle: CSSProperties = { border: bd, background: theme.bg.base, color: theme.text.primary, fontFamily: theme.font.family };

  return (
    <div ref={wrapRef} style={{ ...font, color: theme.text.primary, background: theme.bg.base, borderRadius: 18, border: bd, overflow: "hidden" }}>
      <style>{css}</style>
      {/* barra superior */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 14px", borderBottom: bd }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Logo />
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, lineHeight: "20px" }}>{CFG.titulo || "Cidade dos Bots"} <span style={{ color: ORANGE }}>{CFG.destaque || ""}</span></div>
            <div style={{ fontSize: 11, color: theme.text.tertiary }}>{CFG.subtitulo || "Animação ilustrativa"}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          {stat(nWork, "trabalhando", ST.trabalhando.color)}
          {stat(nNeed, nPend ? "precisa de você · " + nPend + (nPend > 1 ? " pedidos" : " pedido") : "precisam de você", ST.precisa.color)}
          {stat(nIdle, "ociosos", ST.ocioso.color)}
          {nErr > 0 && stat(nErr, "com erro", ST.erro.color)}
          {stat(transit, "em trânsito", "#FFCF3F", "Bots que estão de táxi na animação agora (ilustrativo)")}
          {stat(DELIVERED.length, "entregues hoje", "#5CB8E6", DELIVERED.join(" · "))}
        </div>
        <div style={{ fontWeight: 700, fontSize: 13, padding: "6px 12px", borderRadius: 999, background: DARK, color: "#FFFFFF" }}>{CFG.handle || ""}</div>
      </div>

      <div style={{ display: "flex", flexDirection: narrow ? "column" : "row" }}>
        {/* cidade */}
        <div ref={cityRef} style={{ position: "relative", flex: 1, minWidth: 0, height: cityH }}>
          <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
            style={{ width: "100%", height: "100%", display: "block", touchAction: narrow ? "pan-y" : "none", cursor: "grab" }} />
          <div style={{ position: "absolute", top: 10, left: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button style={chipOver} onClick={() => zoomBy(1.2)} aria-label="Aproximar">＋</button>
            <button style={chipOver} onClick={() => zoomBy(1 / 1.2)} aria-label="Afastar">－</button>
            <button style={chipOver} onClick={recenter}>⟲ Centralizar</button>
            <button style={{ ...chipOver, background: building ? "#8E96A3" : ORANGE, color: "#FFFFFF" }} onClick={openNew}>{building ? "🏗️ Construindo…" : "+ Novo bot"}</button>
          </div>
          {!narrow && <div style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>{controls}</div>}
          {toast && (
            <div style={{ position: "absolute", top: 52, left: "50%", transform: "translate(-50%,0)", animation: "cdbToast .25s ease-out", background: DARK, color: "#FFFFFF", padding: "10px 16px", borderRadius: 14, fontSize: 13, fontWeight: 600, boxShadow: "0 6px 20px rgba(0,0,0,0.25)", maxWidth: "86%", textAlign: "center" }}>{toast}</div>
          )}
          {modal && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(20,16,40,0.35)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
              <div style={{ width: "100%", maxWidth: 360, background: panelBg, border: bd, borderRadius: 18, padding: 18, boxShadow: "0 12px 40px rgba(0,0,0,0.3)" }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>🏗️ Novo bot no Novo Distrito</div>
                <div style={{ fontSize: 12, color: theme.text.tertiary, marginTop: 4 }}>Constrói um prédio só nesta página (fica salvo no seu navegador). Não cria um bot de verdade.</div>
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 14, marginBottom: 4 }}>Nome do bot</div>
                <input className="cdb-in" style={inputStyle} value={nName} maxLength={24} placeholder="Ex.: Analista de Métricas" onChange={(e: ChangeEvent<HTMLInputElement>) => setNName(e.target.value)} onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") startBuild(); }} />
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 10, marginBottom: 4 }}>Departamento (nome do prédio)</div>
                <input className="cdb-in" style={inputStyle} value={nDept} maxLength={28} placeholder="Ex.: Torre de Dados" onChange={(e: ChangeEvent<HTMLInputElement>) => setNDept(e.target.value)} onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") startBuild(); }} />
                <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
                  <button onClick={startBuild} style={pillBtn(ORANGE)}>Construir</button>
                  <button onClick={() => setModal(false)} style={pillBtn(DARK)}>Cancelar</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {narrow && <div style={{ padding: "10px 12px", borderTop: bd }}>{controls}</div>}

        {/* barra lateral / bottom sheet */}
        <div ref={sheetRef} style={narrow
          ? { borderTop: bd, background: panelBg, borderRadius: "18px 18px 0 0", boxShadow: "0 -6px 18px rgba(0,0,0,0.08)" }
          : { width: 340, flexShrink: 0, height: cityH, overflowY: "auto", borderLeft: bd, background: panelBg }}>
          {narrow && (
            <button onClick={() => setSheetOpen(!sheetOpen)} style={{ width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "8px 0 0", fontFamily: theme.font.family, color: theme.text.secondary }}>
              <div style={{ width: 40, height: 5, borderRadius: 3, background: theme.border.strong, margin: "0 auto 6px" }} />
              <span style={{ fontSize: 12 }}>{sheetOpen ? "Recolher painel ▾" : (sel ? sel.name : "Cidadãos (" + list.length + ")") + " ▴"}</span>
            </button>
          )}
          {(!narrow || sheetOpen) && (sel ? detailView : listView)}
        </div>
      </div>

      {/* notícias */}
      <div style={{ display: "flex", alignItems: "center", background: DARK, color: "#FFFFFF", overflow: "hidden", height: 38 }}>
        <div style={{ background: ORANGE, height: "100%", display: "flex", alignItems: "center", padding: "0 12px", fontWeight: 800, fontSize: 11.5, letterSpacing: 0.8, flexShrink: 0, zIndex: 1 }}>NOTÍCIAS DA CIDADE</div>
        <div style={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
          <div style={{ display: "inline-flex", whiteSpace: "nowrap", animation: "cdbTicker " + Math.max(40, news.length * 7) + "s linear infinite" }}>
            {[0, 1].map((rep: number) => (
              <span key={rep} style={{ display: "inline-flex" }}>
                {news.map((n: string, k: number) => (<span key={k} style={{ padding: "0 22px", fontSize: 12.5 }}>{n}<span style={{ color: ORANGE, paddingLeft: 22 }}>•</span></span>))}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div style={{ padding: "8px 14px", fontSize: 11, color: theme.text.tertiary, borderTop: bd }}>
        {CFG.rodape || ""}
      </div>
    </div>
  );
}
