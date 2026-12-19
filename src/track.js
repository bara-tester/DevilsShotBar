// 사용 기록(GA4). config.js에 측정 ID가 있을 때만 Google에 요청한다. 이름, 사진, 계정 id는 넣지 않는다
import { cfg, local } from './backend.js';
const on = /^G-[A-Z0-9]+$/.test(cfg.ga4 || ''), seen = [];
function gtag() { window.dataLayer.push(arguments); }               // gtag는 배열이 아니라 arguments를 받아야 한다
if (on) {
  window.dataLayer = window.dataLayer || []; gtag('js', new Date()); gtag('config', cfg.ga4);
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + cfg.ga4; document.head.append(s);
}
export function track(name, data = {}) { if (local) { seen.push({ name, ...data }); if (seen.length > 200) seen.shift(); } if (on) gtag('event', name, data); }
/** 점검용: 내 컴퓨터에서만 쌓인다 */
export const tracked = seen;
