// 파일: ganeum-vitals.js
// 가늠 서비스 바이탈 측정 모듈 v0.3 (AI 웹서비스, 콘텐츠 사이트 공용)
// 가늠 설치 파일이 만든 파일입니다. 아래 GV_CONFIG 칸만 고치고, 나머지(이벤트 이름, 값 목록, 가리기 규칙)는 바꾸지 마세요.

const GV_CONFIG = {
  // 1) GA4 측정 ID. 'G-XXXXXXXXXX' 그대로면 연습 모드: 콘솔에만 기록하고 아무것도 보내지 않습니다.
  measurementId: 'G-WGP5E0E3DT',

  // 2) 서비스 종류. 'ai_service'(AI가 결과를 만들어 주는 서비스) 또는 'content'(글, 소개, 랜딩 중심 사이트)
  serviceType: 'content',

  // 3) [ai_service] 결과 종류(content_kind) 목록. 영문 소문자, 숫자, 밑줄만. 20개 이하. 예: 'saju_basic', 'saju_love'
  contentKinds: ['basic'],

  // 4) [content] 기록할 주요 버튼 이름(cta_id) 목록. 영문 소문자, 숫자, 밑줄만. 20개 이하. 예: 'home_request', 'req_kakao_top'
  ctaIds: ['gate_guest', 'gate_google', 'acct_google', 'home_story', 'home_free', 'setup_start'],

  // 5) 사용자가 입력한 값이나 AI 결과가 화면에 보이는 페이지.
  //    여기 적은 경로(와 그 아래 경로)는 주소와 제목을 아래 고정값으로 바꿔서 보냅니다.
  privatePages: [
    // { path: '/result', title: '결과' },
  ],

  // 6) 제목에 개인정보로 보이는 값이 있을 때 대신 보낼 제목
  safeTitle: "Devil's Shot Bar",

  // 7) 개발, 미리보기 주소. 여기서는 build_id가 'dev'가 되고 콘솔에 기록이 보입니다.
  //    '.'으로 시작하면 끝부분 일치, 아니면 포함 일치입니다.
  devHosts: ['localhost', '127.0.0.1', '[::1]', '.local', '.lovableproject.com', 'id-preview--',
    '.webcontainer.io', 'webcontainer-api.io', '.vusercontent.net', '.csb.app', '.stackblitz.io'],

  // 8) 유럽(EEA), 영국, 스위스 방문자는 GA4 쿠키를 기본으로 쓰지 않음(구글 동의 모드 기본값 거부).
  //    true 그대로 두세요. 그 지역 방문자의 동의를 받는 배너를 따로 설치한 경우에만 false로 바꿉니다.
  //    어느 쪽이든 광고용 저장과 신호(ad_storage, ad_user_data, ad_personalization)는 모든 지역에서 거부입니다.
  euDefaultDeny: true,
};

// ===== 아래는 고치지 마세요 =====
const GV_VERSION = '0.3';
// 유럽 경제 지역(EU 27개국, 아이슬란드, 리히텐슈타인, 노르웨이)과 영국, 스위스. ISO 3166-1 국가 코드
const EU_REGIONS = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV',
  'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
const SHARE_METHODS = ['kakao', 'link_copy', 'x', 'instagram', 'web_share', 'other'];
const ERROR_TYPES = ['timeout', 'server', 'blocked', 'quota', 'other'];
const LEAD_SOURCES = ['email', 'discord', 'kakao_channel', 'other'];
function contentType() { return GV_CONFIG.serviceType === 'content' ? 'article' : 'result'; }
const KEEP_QUERY = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'];
const PII_KEYS = /^(name|nick|nickname|first_?name|last_?name|birth|birthday|birthdate|birth_?time|dob|bday|byear|bmonth|email|mail|phone|tel|mobile|gender|sex|age|partner|child|kid|q|query|search|keyword|text|prompt|input|order_?id|payment_?key|amount|token|code)$/i;
const PII_PATTERNS = [
  ['이메일', /[^\s@/?&=]+@[^\s@/?&=]+\.[a-z]{2,}/i],
  ['전화번호', /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/],
  ['생년월일 8자리', /(?:^|\D)(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:\D|$)/],
  ['날짜', /(?:19|20)\d{2}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}/],
  ['한글 이름(OO님)', /[가-힣]{2,4}\s?님/],
  ['긴 숫자', /\d{9,}/],
];
const KIND_RE = /^[a-z][a-z0-9_]{0,39}$/;

function isBrowser() { return typeof window !== 'undefined' && typeof document !== 'undefined'; }
function st() { return isBrowser() ? window.__ganeumVitals : undefined; }
function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

function piiHit(text) {
  if (!text) return null;
  let t = String(text);
  try { t = decodeURIComponent(t); } catch (e) { /* 그대로 검사 */ }
  for (const [label, re] of PII_PATTERNS) if (re.test(t)) return label;
  return null;
}

function isDevHost(host) {
  if (/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)) return true;
  return GV_CONFIG.devHosts.some((h) => (h.startsWith('.') ? host.endsWith(h) : host.includes(h)));
}

// '/result.html', '/result', '/result/' 를 같은 경로로 봅니다(호스팅마다 .html을 떼고 열기 때문).
function normPath(p) { return (p || '/').replace(/\/index(\.html?)?$/i, '/').replace(/\.html?$/i, '').replace(/(.)\/$/, '$1'); }
function findPrivate(pathname) {
  const path = normPath(pathname);
  return GV_CONFIG.privatePages.find((p) => { const b = normPath(p.path); return path === b || path.startsWith(b.replace(/\/$/, '') + '/'); });
}

function maskSegment(seg) {
  if (!seg) return seg;
  let d = seg;
  try { d = decodeURIComponent(seg); } catch (e) { /* 그대로 */ }
  if (/[가-힣]/.test(d) || d.includes('@') || /\d{6,}/.test(d) || piiHit(d) ||
      (d.length >= 16 && /\d/.test(d) && /[a-z]/i.test(d))) return ':id';
  return seg;
}

// 주소를 GA4로 보내도 되는 모양으로 바꿉니다. 쿼리는 utm과 gclid만 남깁니다.
function cleanUrl(href, isReferrer) {
  if (!href) return '';
  let u;
  try { u = new URL(href, window.location.href); } catch (e) { return ''; }
  if (u.origin !== window.location.origin) return isReferrer ? u.origin + '/' : '';
  const pp = findPrivate(u.pathname);
  const path = pp ? pp.path : u.pathname.split('/').map(maskSegment).join('/');
  const q = new URLSearchParams();
  if (!isReferrer) {
    u.searchParams.forEach((v, k) => {
      if (KEEP_QUERY.includes(k.toLowerCase()) && !piiHit(v)) q.set(k.toLowerCase(), v.slice(0, 100));
    });
  }
  const qs = q.toString();
  return u.origin + path + (qs ? '?' + qs : '');
}

function cleanTitle() {
  const pp = findPrivate(window.location.pathname);
  if (pp) return pp.title || GV_CONFIG.safeTitle;
  const t = (document.title || '').trim();
  if (!t || piiHit(t)) return GV_CONFIG.safeTitle;
  return t.slice(0, 100);
}

function warn(msg) {
  const s = st();
  if (s && !s.warnings.includes(msg)) s.warnings.push(msg);
  if (s && s.debug) console.warn('[가늠 바이탈] 경고: ' + msg);
}

function privacyCheck() {
  const s = st();
  if (!s) return;
  const loc = window.location;
  new URLSearchParams(loc.search).forEach((v, k) => {
    if (PII_KEYS.test(k) || piiHit(v)) warn('주소 쿼리에 개인정보로 보이는 값이 있습니다(' + k + '). GA4에는 지워서 보냈지만 코드에서 이 값을 주소에 넣지 않게 고쳐 주세요.');
  });
  if (!findPrivate(loc.pathname) && loc.pathname.split('/').some((seg) => seg && maskSegment(seg) === ':id' && piiHit(seg)))
    warn('주소 경로에 개인정보로 보이는 값이 있습니다(' + loc.pathname + '). privatePages에 등록하거나 무작위 값으로 바꿔 주세요.');
  const hit = piiHit(document.title);
  if (hit && !findPrivate(loc.pathname)) warn('페이지 제목에 ' + hit + ' 형태가 있습니다. GA4에는 safeTitle로 보냈지만 제목을 일반 문구로 고쳐 주세요.');
}

function pick(value, list, fallback, label) {
  if (list.includes(value)) return value;
  warn(label + ' 값 "' + value + '"는 허용 목록에 없어 "' + fallback + '"로 보냈습니다. 허용: ' + list.join(', '));
  return fallback;
}

function kindOf(kind) {
  if (GV_CONFIG.contentKinds.includes(kind)) return kind;
  warn('content_kind "' + kind + '"는 GV_CONFIG.contentKinds에 없어 "other"로 보냈습니다.');
  return 'other';
}

function syncPage() {
  const s = st();
  const fields = { page_location: cleanUrl(window.location.href, false), page_title: cleanTitle() };
  const key = fields.page_location + '|' + fields.page_title;
  if (s.pageKey !== key) {
    s.pageKey = key;
    if (!s.dry) window.gtag('set', fields);
  }
  return fields;
}

function send(name, params) {
  if (!isBrowser()) return;
  if (!st()) initVitals();
  const s = st();
  // 화면이 바뀌었는데 page_view가 아직 안 나갔으면(300ms 대기 중) 먼저 보내 순서를 지킵니다.
  if (name !== 'page_view' && window.location.pathname !== s.lastPath) { clearTimeout(s.timer); onRoute(false); }
  const pageFields = syncPage();
  const p = Object.assign({}, params);
  s.log.push({ name: name, params: p, page: pageFields.page_location, at: new Date().toISOString() });
  if (s.debug) console.info('[가늠 바이탈] ' + (s.dry ? '(연습 모드, 보내지 않음) ' : '보냄 ') + name, p);
  if (s.dry) return;
  window.gtag('event', name, Object.assign({}, p, { send_to: s.id }));
}

function onRoute(force) {
  const s = st();
  const path = window.location.pathname;
  if (!force && path === s.lastPath) return;
  s.lastPath = path;
  s.paywallSeen = [];
  const fields = syncPage();
  const ref = s.lastLoc || cleanUrl(document.referrer, true);
  s.lastLoc = fields.page_location;
  const pv = Object.assign({}, fields);
  if (ref) pv.page_referrer = ref;
  if (!s.dry && ref) window.gtag('set', { page_referrer: ref });
  send('page_view', pv);
  privacyCheck();
}

function randomId() {
  const a = new Uint8Array(8);
  (window.crypto || window.msCrypto).getRandomValues(a);
  return 'gv-' + Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hashKey(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

function makeRun(eventName, kind) {
  if (!isBrowser()) return { complete() {}, error() {} };
  if (!st()) initVitals();
  const s = st();
  const k = kindOf(kind);
  // 1초 안에 같은 요청이 또 오면(두 번 클릭, React 개발 모드의 이중 실행) 한 번만 셉니다.
  const last = s.lastRun;
  if (last && last.eventName === eventName && last.kind === k && Date.now() - last.at < 1000) return last.run;
  const t0 = now();
  let done = false;
  const run = {
    complete() {
      if (done) return; done = true;
      send('gen_complete', { content_kind: k, gen_ms: Math.round(now() - t0) });
    },
    error(type) {
      if (done) return; done = true;
      send('gen_error', { content_kind: k, error_type: pick(type, ERROR_TYPES, 'other', 'error_type') });
    },
  };
  s.lastRun = { eventName: eventName, kind: k, at: Date.now(), run: run };
  send(eventName, { content_kind: k });
  return run;
}

export const vitals = {
  // 생성 요청이 서버로 나가는 순간. 돌려받은 run으로 끝을 알립니다.
  genStart(kind) { return makeRun('gen_start', kind); },
  // 결과 화면의 "다시 만들기"(같은 입력으로 새 결과). 입력을 바꿔 새로 만들면 genStart를 씁니다.
  genRegenerate(kind) { return makeRun('gen_regenerate', kind); },
  // 결제 유도 화면이 실제로 보였을 때. 같은 페이지에서는 종류별 1회만 보냅니다.
  paywallView(kind) {
    if (!isBrowser()) return;
    if (!st()) initVitals();
    const s = st();
    const k = kindOf(kind);
    if (s.paywallSeen.includes(k)) return;
    s.paywallSeen.push(k);
    send('paywall_view', { content_kind: k });
  },
  // 공유가 실제로 실행된 뒤에만 부릅니다(취소하면 부르지 않음).
  share(method) {
    send('share', { method: pick(method, SHARE_METHODS, 'other', 'method'), content_type: contentType() });
  },
  // [content] 주요 버튼을 눌렀을 때. 보통은 버튼에 data-gv-cta="<cta_id>" 속성만 붙이면 모듈이 알아서 부릅니다.
  ctaClick(id) {
    const ok = GV_CONFIG.ctaIds.includes(id);
    if (!ok) warn('cta_id "' + id + '"는 GV_CONFIG.ctaIds에 없어 "other"로 보냈습니다.');
    send('cta_click', { cta_id: ok ? id : 'other' });
  },
  // 알림 신청, 뉴스레터 구독이 서버에서 성공한 뒤 1회. 이메일 주소는 넘기지 않습니다.
  lead(source) {
    send('generate_lead', { lead_source: pick(source, LEAD_SOURCES, 'other', 'lead_source') });
  },
  // 공유할 주소에 가늠 UTM 규칙을 붙입니다. 기존 utm 값만 바꾸고 다른 쿼리는 그대로 둡니다(링크가 깨지지 않게).
  // 개인정보로 보이는 쿼리나 경로가 있으면 경고만 남깁니다. GA4로 갈 때는 모듈이 따로 가립니다.
  shareUrl(url, method) {
    if (!isBrowser()) return url;
    const m = pick(method, SHARE_METHODS, 'other', 'method');
    const u = new URL(url || window.location.href, window.location.href);
    Array.from(u.searchParams.keys()).forEach((k) => {
      if (/^utm_/i.test(k)) u.searchParams.delete(k);
      else if (PII_KEYS.test(k) || piiHit(u.searchParams.get(k))) warn('공유 주소에 개인정보로 보이는 쿼리(' + k + ')가 있습니다. 공유받은 사람에게 그대로 전달됩니다. 10절 보고의 "고치지 못한 곳"에 적어 주세요.');
    });
    if (u.pathname.split('/').some((seg) => seg && piiHit(seg))) warn('공유 주소 경로에 개인정보로 보이는 값이 있습니다: ' + u.pathname);
    u.searchParams.set('utm_source', m);
    u.searchParams.set('utm_medium', 'user_share');
    u.searchParams.set('utm_campaign', contentType());
    return u.toString();
  },
  // 링크 복사 버튼용. 복사에 성공했을 때만 share를 보냅니다. 성공 여부를 돌려줍니다.
  async copyLink(url) {
    const link = vitals.shareUrl(url, 'link_copy');
    try {
      await navigator.clipboard.writeText(link);
    } catch (e) {
      warn('링크 복사 실패: ' + (e && e.name));
      return false;
    }
    vitals.share('link_copy');
    return true;
  },
  // 휴대폰 공유창(Web Share API)용. 사용자가 공유를 끝냈을 때만 share를 보냅니다.
  async webShare(data) {
    const d = Object.assign({}, data || {});
    d.url = vitals.shareUrl(d.url, 'web_share');
    if (!navigator.share) return false;
    try {
      await navigator.share(d);
    } catch (e) {
      return false; // 취소(AbortError) 포함: 보내지 않음
    }
    vitals.share('web_share');
    return true;
  },
  // 결제가 승인된 뒤 완료 화면에서 1회. value는 원 단위 숫자.
  // orderKey는 결제대행사 주문번호처럼 주문마다 다른 값. GA4로 보내지 않고, 새로고침 중복을 막는 데만 씁니다.
  purchase(opts) {
    if (!isBrowser()) return;
    if (!st()) initVitals();
    const o = opts || {};
    const v = Number(o.value);
    if (!isFinite(v) || v <= 0) { warn('purchase value가 0보다 큰 숫자가 아닙니다: ' + o.value); return; }
    if (o.orderKey) {
      const key = 'gv_tx_seen';
      let seen = [];
      try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { seen = []; }
      const h = hashKey(String(o.orderKey));
      if (seen.includes(h)) { if (st().debug) console.info('[가늠 바이탈] 이미 보낸 결제라 다시 보내지 않음'); return; }
      seen.push(h);
      try { localStorage.setItem(key, JSON.stringify(seen.slice(-50))); } catch (e) { /* 저장 실패는 무시 */ }
    } else {
      warn('purchase에 orderKey가 없어 새로고침하면 결제가 두 번 셀 수 있습니다.');
    }
    send('purchase', { transaction_id: randomId(), value: Math.round(v), currency: 'KRW' });
  },
  // 자가 점검: 이 탭에서 보낸 이벤트 수와 경고를 보여 줍니다. 브라우저 콘솔에서 ganeumVitals.check()
  check() {
    const s = st();
    if (!s) { console.warn('[가늠 바이탈] 아직 initVitals()가 실행되지 않았습니다.'); return null; }
    const names = GV_CONFIG.serviceType === 'content'
      ? ['page_view', 'cta_click', 'share', 'generate_lead', 'purchase']
      : ['page_view', 'gen_start', 'gen_complete', 'gen_error', 'gen_regenerate', 'paywall_view', 'share', 'purchase'];
    const rows = names.map((n) => ({ 이벤트: n, 횟수: s.log.filter((e) => e.name === n).length }));
    const result = { 버전: GV_VERSION, 측정ID: s.dry ? '없음(연습 모드)' : s.id, build_id: s.buildId,
      유럽기본거부: GV_CONFIG.euDefaultDeny !== false, 이벤트: rows, 경고: s.warnings.slice() };
    console.table(rows);
    if (s.warnings.length) console.warn('[가늠 바이탈] 경고 ' + s.warnings.length + '건', s.warnings);
    else console.info('[가늠 바이탈] 경고 없음');
    return result;
  },
};

// 앱이 시작될 때 한 번 부릅니다. 여러 번 불러도 한 번만 동작합니다.
export function initVitals(opts) {
  if (!isBrowser()) return;
  if (window.__ganeumVitals) return;
  const o = opts || {};
  const id = GV_CONFIG.measurementId;
  const dry = !/^G-[A-Z0-9]{6,12}$/.test(id) || id === 'G-XXXXXXXXXX';
  const dev = isDevHost(window.location.hostname);
  const debug = dev || /[?&]gv_debug=1/.test(window.location.search);
  const buildId = dev ? 'dev' : String(o.buildId || 'unknown').replace(/[^0-9A-Za-z_.-]/g, '').slice(0, 40) || 'unknown';
  window.__ganeumVitals = { id: id, dry: dry, debug: debug, buildId: buildId, log: [], warnings: [], paywallSeen: [],
    lastPath: null, lastLoc: '', pageKey: '', lastRun: null, timer: null };
  window.ganeumVitals = vitals;

  if (!dry) {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      // gtag는 반드시 arguments 객체를 그대로 넣어야 동작합니다(배열로 바꾸지 마세요).
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
    }
    // 동의 기본값은 config와 event보다 먼저 넣어야 동작합니다. 지역을 적은 값이 지역 없는 값보다 우선합니다.
    if (GV_CONFIG.euDefaultDeny !== false) {
      window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied',
        ad_personalization: 'denied', region: EU_REGIONS });
    }
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied',
      ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('set', { page_location: cleanUrl(window.location.href, false), page_title: cleanTitle() });
    const cfg = { send_page_view: false, build_id: buildId, allow_google_signals: false, allow_ad_personalization_signals: false };
    if (debug) cfg.debug_mode = true; // false를 넣어도 디버그가 켜지므로, 끌 때는 아예 넣지 않습니다.
    window.gtag('config', id, cfg);
    const sc = document.createElement('script');
    sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(sc);
  }
  if (debug) console.info('[가늠 바이탈] 시작 v' + GV_VERSION + (dry ? ' (연습 모드: 측정 ID 없음, 보내지 않음)' : ' 측정 ID ' + id) + ', build_id=' + buildId);
  if (o.buildId === undefined && !dev) warn('buildId가 없습니다. 배포할 때마다 바뀌는 값을 initVitals({ buildId })로 넘겨 주세요.');

  const schedule = () => {
    const s = st();
    clearTimeout(s.timer);
    s.timer = setTimeout(() => onRoute(false), 300); // 화면 제목이 바뀔 시간을 줍니다.
  };
  ['pushState', 'replaceState'].forEach((fn) => {
    const orig = window.history[fn];
    window.history[fn] = function () { const r = orig.apply(this, arguments); schedule(); return r; };
  });
  window.addEventListener('popstate', schedule);
  // data-gv-cta 속성이 붙은 버튼과 링크의 클릭을 기록합니다(캡처 단계라 다른 코드가 막아도 기록됨).
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-gv-cta]') : null;
    if (el) vitals.ctaClick(el.getAttribute('data-gv-cta'));
  }, true);
  onRoute(true);
}
