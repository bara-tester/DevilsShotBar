// 온라인 별명: 꾸밈말 + 술 이름. 글자를 직접 받지 않고 고르게만 한다(상대에게는 번호만 간다).
// 번호가 곧 전송 값이라 이미 있는 줄의 순서는 바꾸지 말고, 새 낱말은 끝에 덧붙인다. 셋째 값 1 = 주사위로만 1% 확률로 나오는 희귀 낱말.
import { tr } from './lang.js';
export const ADJ = [['독한', 'Strong'], ['순한', 'Mild'], ['달콤한', 'Sweet'], ['쌉쌀한', 'Bitter'], ['차가운', 'Chilled'], ['미지근한', 'Lukewarm'], ['취한', 'Tipsy'], ['멀쩡한', 'Sober'],
  ['수상한', 'Shady'], ['외상 많은', 'Indebted'], ['첫 잔의', 'First-Round'], ['막잔의', 'Last-Call'], ['온더락', 'On-the-Rocks'], ['흔들린', 'Shaken'], ['단골', 'Regular'], ['금빛', 'Golden'],
  ['녹은', 'Melted'], ['명랑한', 'Cheerful'], ['어지러운', 'Dizzy'], ['출근하는', 'Commuting'], ['죽어가는', 'Dying'], ['열정적인', 'Passionate'], ['알쓰', 'Lightweight'],
  ['안주킬러', 'Snack-Killer'], ['일렁이는', 'Swaying'], ['불타는', 'Flaming'], ['가품', 'Knockoff'], ['숙성된', 'Aged'], ['CEO', 'CEO', 1]];
export const DRINK = [['하이볼', 'Highball'], ['위스키', 'Whiskey'], ['소주', 'Soju'], ['막걸리', 'Makgeolli'], ['와인', 'Wine'], ['사케', 'Sake'], ['진토닉', 'Gin Tonic'],
  ['모히토', 'Mojito'], ['마티니', 'Martini'], ['럼', 'Rum'], ['테킬라', 'Tequila'], ['보드카', 'Vodka'], ['샴페인', 'Champagne'], ['칵테일', 'Cocktail'], ['무알콜', 'Mocktail'],
  ['진', 'Gin'], ['베르무트', 'Vermouth'], ['셰리', 'Sherry'], ['꼬냑', 'Cognac'], ['포트와인', 'Port'], ['에일맥주', 'Ale'], ['라거맥주', 'Lager'], ['흑맥주', 'Stout'],
  ['캪틴큐', "Capt'n Q"], ['준마이', 'Junmai'], ['다이긴죠', 'Daiginjo'], ['고량주', 'Baijiu'], ['죽엽청주', 'Zhuyeqing'], ['문샤인', 'Moonshine'], ['인삼주', 'Ginseng Wine'], ['뱀술', 'Snake Wine'],
  ['진저에일', 'Ginger Ale'], ['버번', 'Bourbon'], ['스카치', 'Scotch'], ['에타노르', "Eth'anor", 1]];
export const RARE = 0.01;
/** 체스왕: 주사위에는 없다. 숨은 체스에서 에타노르를 이기면 꾸밈말 자리를 대신한다. 번호는 랭킹 자릿값(49개)의 마지막 칸 */
export const KING = 48, CROWN = ['체스왕', 'Chess King'], king = (p) => (p ? [KING, p[1]] : null);
const adj = (a) => a === KING || !!ADJ[a];
/** 전송 값(0 = 없음) ↔ [꾸밈말 번호, 술 번호]. 모르는 번호는 null */
export const pack = ([a, b]) => 1 + a * 256 + b;
export const unpack = (n) => { const a = (n - 1) >> 8, b = (n - 1) & 255; return Number.isSafeInteger(n) && n > 0 && adj(a) && DRINK[b] ? [a, b] : null; };
/** 랭킹 점수에 싣는 번호(1~1999, 0 = 없음). 자릿값이 고정이라 꾸밈말은 49개, 술은 40개까지 늘릴 수 있다 */
export const WIDE = 40, toRank = ([a, b]) => (a < 49 && b < WIDE ? 1 + a * WIDE + b : 0), fromRank = (k) => { const a = Math.floor((k - 1) / WIDE), b = (k - 1) % WIDE; return Number.isSafeInteger(k) && k > 0 && adj(a) && DRINK[b] ? [a, b] : null; };
export const pairText = (p) => (p ? `${word(ADJ, p[0])} ${word(DRINK, p[1])}` : '');
export const word = (list, i) => { const w = list === ADJ && i === KING ? CROWN : list[i]; return tr(w[0], w[1]); };
/** 보이는 별명. 없거나 모르는 번호면 '' */
export const nickText = (n) => pairText(unpack(n));
/** 주사위: 칸마다 1%로 희귀 낱말, 아니면 보통 낱말 중 하나 */
export const draw = (list, rnd = Math.random) => { const rare = list.flatMap((x, i) => (x[2] ? [i] : [])), plain = list.flatMap((x, i) => (x[2] ? [] : [i])), l = rare.length && rnd() < RARE ? rare : plain; return l[Math.floor(rnd() * l.length)]; };
/** 눌러서 넘기기: 다음 보통 낱말(희귀 낱말은 건너뛴다) */
export const after = (list, i) => { do i = (i + 1) % list.length; while (list[i][2]); return i; };
/** 술 번호마다의 아이콘: [잔 모양, 술 색]. DRINK와 같은 순서 */
export const ICON = [['tall', '#f0b64a'], ['rocks', '#c8762a'], ['shot', '#d8f3e6'], ['bowl', '#f3ead2'], ['wine', '#8e1f3d'], ['sake', '#e9f1f6'], ['tall', '#bfe6ee'],
  ['tall', '#8fd46a'], ['cone', '#dfe9b0'], ['rocks', '#7a3a18'], ['shot', '#f1d77a'], ['shot', '#e6eef5'], ['flute', '#f4dc8a'], ['cone', '#ff5c8d'], ['tall', '#7fd8c8'],
  ['shot', '#cfe8f0'], ['wine', '#b5492b'], ['wine', '#c98a3c'], ['rocks', '#a5521c'], ['wine', '#5e1630'], ['mug', '#d98a2b'], ['mug', '#f7d04a'], ['mug', '#2a1714'],
  ['rocks', '#5a2a12'], ['sake', '#f2f0e4'], ['sake', '#dff0ff'], ['shot', '#f4f4ee'], ['shot', '#a9d46a'], ['jar', '#eef3f5'], ['jar', '#e0a93a'], ['jar', '#9bb04a'],
  ['tall', '#e9c35a'], ['rocks', '#b5651d'], ['rocks', '#d99a3a'], ['imp', '#ff2f6d']];
