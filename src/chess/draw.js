// 체스 기물 그림. (x, y)는 받침의 가운데 아래, size는 기물 높이
import { C } from '../draw.js';
const TAU = Math.PI * 2;
/** 기물의 윤곽(받침 포함). 단위 칸: 가로 -0.5~0.5, 세로 0(바닥)~-1(꼭대기) */
function outline(c, t) {
  const poly = (pts) => { c.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) c.lineTo(x, y); c.closePath(); };
  c.beginPath(); c.roundRect(-0.36, -0.14, 0.72, 0.14, 0.05);
  if (t === 1) { poly([[-0.24, -0.12], [0.24, -0.12], [0.1, -0.5], [-0.1, -0.5]]); c.moveTo(0.19, -0.62); c.arc(0, -0.62, 0.19, 0, TAU); }
  else if (t === 4) { poly([[-0.25, -0.12], [0.25, -0.12], [0.2, -0.62], [-0.2, -0.62]]); poly([[-0.3, -0.58], [0.3, -0.58], [0.3, -0.9], [0.17, -0.9], [0.17, -0.78], [0.07, -0.78], [0.07, -0.9], [-0.07, -0.9], [-0.07, -0.78], [-0.17, -0.78], [-0.17, -0.9], [-0.3, -0.9]]); }
  else if (t === 3) { poly([[-0.25, -0.12], [0.25, -0.12], [0.09, -0.5], [-0.09, -0.5]]); c.moveTo(0.17, -0.66); c.ellipse(0, -0.66, 0.17, 0.23, 0, 0, TAU); c.moveTo(0.06, -0.95); c.arc(0, -0.95, 0.06, 0, TAU); }
  else if (t === 2) { c.moveTo(-0.27, -0.12); c.lineTo(0.28, -0.12); c.quadraticCurveTo(0.34, -0.5, 0.2, -0.74); c.quadraticCurveTo(0.1, -0.92, -0.04, -0.98); c.lineTo(-0.07, -0.86); c.quadraticCurveTo(-0.24, -0.78, -0.4, -0.54); c.lineTo(-0.34, -0.42); c.quadraticCurveTo(-0.2, -0.42, -0.08, -0.52); c.quadraticCurveTo(-0.1, -0.34, -0.27, -0.12); c.closePath(); }
  else if (t === 5) { poly([[-0.26, -0.12], [0.26, -0.12], [0.14, -0.56], [-0.14, -0.56]]); poly([[-0.2, -0.52], [0.2, -0.52], [0.34, -0.86], [0.15, -0.68], [0, -0.94], [-0.15, -0.68], [-0.34, -0.86]]); for (const [x, y] of [[-0.34, -0.88], [0, -0.96], [0.34, -0.88]]) { c.moveTo(x + 0.055, y); c.arc(x, y, 0.055, 0, TAU); } }
  else { poly([[-0.26, -0.12], [0.26, -0.12], [0.14, -0.56], [-0.14, -0.56]]); poly([[-0.23, -0.52], [0.23, -0.52], [0.26, -0.74], [-0.26, -0.74]]); poly([[-0.05, -0.72], [0.05, -0.72], [0.05, -0.84], [0.14, -0.84], [0.14, -0.92], [0.05, -0.92], [0.05, -1], [-0.05, -1], [-0.05, -0.92], [-0.14, -0.92], [-0.14, -0.84], [-0.05, -0.84]]); }
}
/** 기물 하나. t는 1 폰 2 나이트 3 비숍 4 룩 5 퀸 6 킹, col은 { main, light, dark } */
export function chessman(c, x, y, size, t, col, lift = 0) {
  c.save(); c.translate(x, y); if (lift) { c.beginPath(); c.ellipse(0, 0, size * 0.3, size * 0.07, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.translate(0, -lift); }
  c.scale(size, size); c.lineJoin = 'round'; outline(c, t); c.strokeStyle = C.ink; c.lineWidth = 0.16; c.stroke(); c.fillStyle = col.main; c.fill();
  c.save(); c.clip(); c.fillStyle = col.dark; c.globalAlpha = 0.5; c.fillRect(0.06, -1.1, 0.6, 1.2); c.globalAlpha = 0.75; c.fillStyle = col.light; c.fillRect(-0.2, -1.1, 0.07, 1.2); c.restore();
  c.fillStyle = C.ink; if (t === 2) { c.beginPath(); c.arc(-0.1, -0.7, 0.04, 0, TAU); c.fill(); } else if (t === 3) { c.save(); c.translate(0.03, -0.7); c.rotate(0.6); c.fillRect(-0.02, -0.14, 0.04, 0.2); c.restore(); }
  c.restore();
}
/** 나이트 그림 한 장(DOM). 로비의 아이콘과 첫 화면의 금색 뱃지에 쓴다 */
export function knightPic(col, px = 160, cls = '') {
  const e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = px; e.className = cls; e.setAttribute('aria-hidden', 'true'); chessman(c, px / 2, px * 0.95, px * 0.9, 2, col); return e;
}
