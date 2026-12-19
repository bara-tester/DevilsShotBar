// 스토리의 규칙 안내: 게임 화면 위에 강조 테두리, 지시선, 말풍선을 얹고 에타노르가 한 단계씩 설명한다.
// 대상(k)은 그 게임의 spots 키 묶음(합친 네모)이거나, 누를 수 없는 자리면 { w: 넓은 화면, t: 좁은 화면 } 장면 좌표다.
// each: 키마다 따로 테두리. arrow: [어디서, 어디로] 움직임 화살표.
import { tr } from './lang.js';

const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const DUEL = { foe: { w: [41, 6, 258, 38], t: [10, 4, 174, 26] }, lane: { w: [12, 49, 316, 172], t: [3, 30, 188, 128] } };
const FADE = { foe: { w: [36, 6, 266, 42], t: [13, 4, 168, 30] }, mat: { w: [12, 49, 316, 172], t: [3, 34, 188, 168] } };
const RACK = { mine: { w: [30, 124, 60, 70], t: [6, 148, 54, 52] }, foe: { w: [30, 34, 60, 68], t: [6, 78, 54, 26] }, shots: { w: [264, 130, 56, 28], t: [8, 110, 40, 20] }, medal: { w: [130, 128, 20, 54], t: [88, 139, 18, 52] } };
const RAIL = { pile: { w: [9, 9, 46, 118], t: [4, 272, 54, 38] } };
const ROAD = { mine: { w: [12, 196, 31, 62], t: [5, 239, 104, 13] }, foe: { w: [12, 16, 31, 62], t: [86, 28, 104, 13] } };

export const GUIDE = {
  cover: [
    { say: ['잔은 크기별로 두 개씩, 여섯 개야. 큰 것, 중간 것, 작은 것.', 'Six glasses each, two of every size: big, medium, small.'], at: [{ k: ['h00', 'h01', 'h02'], t: ['당신의 잔', 'Your glasses'] }, { k: ['h10', 'h11', 'h12'], t: ['에타노르 잔', "Eth'anor's glasses"] }] },
    { say: ['차례마다 잔 하나를 판에 놓거나, 이미 놓은 네 잔을 다른 칸으로 옮겨.', 'Each turn, set one glass on the board, or move one of yours that is already there.'], at: [{ k: ['h02'], t: ['잔을 고르고', 'Pick a glass'] }, { k: [4], t: ['칸을 누른다', 'then tap a square'] }], arrow: [['h02'], [4]] },
    { say: ['큰 잔은 더 작은 잔 위에 엎을 수 있어. 내 잔이든 네 잔이든. 덮인 잔은 못 움직이니까, 뭘 덮었는지 기억해 둬.', 'A bigger glass can cover a smaller one, mine or yours. A covered glass cannot move, so remember what is under there.'], at: [{ k: ['h02'], t: ['큰 잔은', 'A big glass'] }, { k: ['h10'], t: ['작은 잔을 덮는다', 'covers a small one'] }] },
    { say: ['네 잔 세 개가 한 줄로 보이면 네가 이겨. 가로, 세로, 대각선 다 돼.', 'Three of your glasses showing in a line and you win. Rows, columns, diagonals.'], at: [{ k: [3, 4, 5], t: ['세 개 한 줄이면 승리', 'Three in a line wins'] }] },
    { say: ['조심해. 잔을 들었는데 밑에 있던 내 줄이 드러나면, 그건 내 승리야.', 'Careful. Lift a glass and uncover a line of mine, and the win is mine.'], at: [{ k: seq(0, 8), t: ['들면 밑의 잔이 드러난다', 'Lifting shows what is under'] }] },
  ],
  twelve: [
    { say: ['한 차례에 잔 하나를 한 칸. 잔 테두리의 화살표가 갈 수 있는 방향이야.', 'One glass, one square per turn. The arrows on each glass show where it can go.'], at: [{ k: [7, 9, 10, 11], t: ['당신의 잔', 'Your glasses'] }, { k: [0, 1, 2, 4], t: ['에타노르 잔', "Eth'anor's glasses"] }] },
    { say: ['내 잔이 있는 칸으로 들어가면 잡는 거야. 잡힌 쪽이 그 술을 마시고, 잔은 네 것이 돼.', 'Step onto my glass to take it. The loser drinks it, and the glass becomes yours.'], at: [{ k: [7], t: ['이 잔으로', 'With this glass'] }, { k: [4], t: ['들어가서 잡는다', 'step in and take'] }], arrow: [[7], [4]] },
    { say: ['잡은 잔은 여기 모여. 움직이는 대신 빈칸에 내려놓을 수 있어. 내 끝줄만 빼고.', 'Taken glasses wait here. Instead of moving, you may drop one on an empty square, just not on my back row.'], at: [{ k: ['h01', 'h02', 'h04'], t: ['잡은 잔', 'Taken glasses'] }, { k: [0, 1, 2], t: ['여기에는 못 놓는다', 'No drops here'] }] },
    { say: ['앞으로만 가는 잔이 내 끝줄에 닿으면 뒤집혀서 더 세져.', 'The glass that only walks forward flips and grows stronger when it reaches my back row.'], at: [{ k: [7], t: ['앞으로만 가는 잔', 'Forward-only glass'] }, { k: [0, 1, 2], t: ['닿으면 뒤집힌다', 'Flips on arrival'] }] },
    { say: ['술병이 왕이야. 내 술병을 잡으면 네 승리. 네 술병이 내 끝줄에 들어가서 한 차례 버텨도 이겨.', 'The bottle is the king. Take mine and you win. Walk yours onto my back row, survive one turn, and you win too.'], at: [{ k: [1], t: ['에타노르의 왕', "Eth'anor's king"] }, { k: [10], t: ['당신의 왕', 'Your king'] }] },
  ],
  card: [
    { say: ['카드 다섯 장의 순서를 몰래 정해. 카드마다 움직이는 법이 달라.', 'Secretly order your five cards. Each card moves a glass in its own way.'], at: [{ k: ['c00', 'c01', 'c02', 'c03', 'c04'], t: ['당신의 카드', 'Your cards'] }, { k: ['c10', 'c11', 'c12', 'c13', 'c14'], t: ['에타노르 카드', "Eth'anor's cards"] }] },
    { say: ['맨 앞 카드는 서로 보여. 차례가 오면 그 카드가 가리키는 대로 네 잔 하나를 옮겨. 술병을 옮겨도 되고.', 'The front card is always face up. On your turn, move one of your glasses the way that card points. You may move the bottle too.'], at: [{ k: ['c00'], t: ['지금 쓸 카드', 'The card in play'] }, { k: [21, 22, 23, 27], t: ['당신의 잔', 'Your glasses'] }] },
    { say: ['내 잔이 있는 칸에 들어가면 잡을 수 있어. 잡힌 쪽이 마시고, 그 잔은 판에서 치워져. 다섯 장을 다 쓰면 순서를 다시 정할거야.', 'Land on my glass to take it. The loser drinks and the glass leaves the board. After five cards, you order them again.'], at: [{ k: [6, 7, 8], t: ['들어가면 잡는다', 'Land here to take'] }] },
    { say: ['내 술병을 잡거나, 네 술병이 내 술병의 시작 칸에 들어가면 네가 이겨.', 'Take my bottle, or walk your bottle onto the square mine started on, and you win.'], at: [{ k: [27], t: ['당신의 왕', 'Your king'] }, { k: [2], t: ['잡거나 들어가면 승리', 'Take it or get here'] }], arrow: [[27], [2]] },
  ],
  duel: [
    { say: ['둘 다 1부터 9까지 한 장씩. 짝수는 검정, 홀수는 흰색이야.', 'We each hold tiles 1 to 9. Even tiles are black, odd tiles are white.'], at: [{ k: seq(0, 8), t: ['당신의 타일', 'Your tiles'] }, { k: DUEL.foe, t: ['에타노르 타일. 색만 보인다', "Eth'anor's tiles. Colour only"] }] },
    { say: ['선이 한 장을 엎어서 내면, 상대는 그 색만 보고 한 장을 내.', 'The leader plays a tile face down. The other sees only its colour and answers with one tile.'], at: [{ k: [4], t: ['타일을 골라', 'Pick a tile'] }, { k: DUEL.lane, t: ['여기에 엎어 낸다', 'and play it face down'] }], arrow: [[4], DUEL.lane] },
    { say: ['숫자가 큰 쪽이 이겨. 단, 1은 9를 이겨. 진 쪽이 그 줄의 잔을 비워.', 'The higher number wins. Except that 1 beats 9. The loser empties the glass in that column.'], at: [{ k: [0, 8], each: 1, t: ['1은 9를 이긴다', '1 beats 9'] }] },
    { say: ['숫자는 끝까지 안 보여 줘. 누가 이겼는지만 알려 주지. 아홉 판 중에 더 많이 이기면 승리야.', 'Numbers stay hidden to the end. You only learn who won. Win more of the nine rounds and the match is yours.'], at: [{ k: DUEL.foe, t: ['남은 색으로 짐작한다', 'Guess from the colours left'] }] },
  ],
  fade: [
    { say: ['먼저 0부터 9까지 얼음 중 일곱 개를 골라 잔에 넣어. 같은 숫자는 두 개까지, 합은 30 이하.', 'First pick seven ice cubes from 0 to 9 for your glasses. At most two of a number, and a total of 30 or less.'], at: [{ k: FADE.mat, t: ['시작하면 여기서 얼음을 고른다', 'You pick the ice here'] }, { k: seq(0, 6), t: ['당신의 잔 일곱 개', 'Your seven glasses'] }] },
    { say: ['얼음은 왼쪽부터 작은 순서로 들어가. 그래서 잔 색이 힌트야. 검은 잔은 가장 작거나 가장 큰 수, 흰 잔은 가운데 수.', 'Ice goes in from smallest on the left. So colour is a clue: black holds the lowest or the highest, white holds the middle.'], at: [{ k: [0], t: ['가장 작은 수', 'Lowest'] }, { k: [3], t: ['가운데 수', 'Middle'] }, { k: [6], t: ['가장 큰 수', 'Highest'] }] },
    { say: ['앞사람이 잔 하나를 내면, 상대는 색만 보고 잔 하나로 맞서. 그다음 둘 다 숫자를 공개해.', 'The leader plays a glass. The other sees only its colour and answers with a glass. Then both numbers are shown.'], at: [{ k: FADE.foe, t: ['에타노르 잔. 색만 보인다', "Eth'anor's glasses. Colour only"] }, { k: FADE.mat, t: ['제출한 잔이 놓이는 곳', 'Played glasses go here'] }] },
    { say: ['큰 쪽이 1점. 작은 쪽은 그 잔을 마셔. 일곱 판에서 점수가 많으면 이겨.', 'Higher number scores a point. Lower number drinks that glass. Most points after seven rounds wins.'], at: [{ k: seq(0, 6), t: ['큰 수를 언제 낼지가 승부', 'When to spend the high ones'] }] },
  ],
  rack: [
    { say: ['술은 세 가지. 최고급 3g이 3개, 중급 2g이 10개, 싸구려 1g이 20개. 샷은 30잔으로 시작해.', 'Three liquors: 3 top shelf at 3g, 10 mid at 2g, 20 rotgut at 1g. You start with 30 shots.'], at: [{ k: ['m0', 'p0', 'm1', 'p1', 'm2', 'p2'], t: ['당신의 술. 빼기와 더하기로 고른다', 'Your liquor. Use minus and plus'] }, { k: RACK.shots, t: ['가진 샷', 'Your shots'] }] },
    { say: ['앞사람이 술을 섞어 12g까지 저울에 올려. 뒷사람은 그 무게에서 2g 안쪽으로 맞춰 올려. 서로 무게만 보고 짐작하는거야.', 'The leader mixes up to 12g on the scale. The other must come within 2g of it. Each sees only the weight and guesses.'], at: [{ k: RACK.mine, t: ['당신의 저울', 'Your scale'] }, { k: RACK.foe, t: ['에타노르 저울', "Eth'anor's scale"] }] },
    { say: ['각자 샷 3잔을 걸고 시작해. 그다음 올리거나, 맞추거나, 접어.', 'We each put in 3 shots. Then you raise, call, or fold.'], at: [{ k: ['fold', 'call', 'raise'], t: ['걸 때 여기에 접기, 맞추기, 올리기가 나온다', 'Fold, call and raise appear here'] }] },
    { say: ['맞추면 공개해. 무게가 아니라 최고급이 많은 쪽이 이겨. 같으면 중급을 비교하고, 그마저도 없다면 싸구려 수를 보는거야.', 'On a call we show our mixes. Weight does not matter: more top shelf wins. If tied, compare mid, and if that ties too, count the rotgut.'], at: [{ k: RACK.medal, t: ['최고급, 중급, 싸구려 개수', 'Top shelf, mid, rotgut counts'] }] },
    { say: ['포기하면 뭘 섞었는지는 안 보여 줄거야. 올린 술은 안 돌아오니까, 포기하기 전에 내 표정을 잘 봐. 나는 거짓말도 하니까.', 'Fold and I will not show what I mixed. Liquor you poured never comes back, so watch my face before you fold. I do lie.'], at: [] },
  ],
  insh: [
    { say: ['먼저 잔 다섯 개씩, 선이 만나는 빈 점에 번갈아 놓아.', 'First we take turns placing five glasses each on empty points where the lines meet.'], at: [{ k: [42], t: ['빈 점에 잔을 놓는다', 'Place a glass on a point'] }] },
    { say: ['네 차례에는 잔 하나를 골라 곧은 선을 따라 옮겨. 떠난 자리에는 네 색 병뚜껑이 남아.', 'On your turn, slide one glass along a straight line. It leaves a bottle cap of your colour behind.'], at: [{ k: [42], t: ['떠난 자리에 병뚜껑', 'A cap is left here'] }, { k: [46], t: ['곧은 선으로 옮긴다', 'Slide in a straight line'] }], arrow: [[42], [46]] },
    { say: ['병뚜껑을 만나면 이어진 만큼 넘어서 바로 뒤 빈 점에 착지해. 넘은 뚜껑은 누구 것이든 뒤집혀서 색이 바뀌어.', 'Meet caps and you jump the whole run, landing on the first empty point. Every cap you jump flips colour, whoever owns it.'], at: [{ k: [40, 41, 42, 43, 44], t: ['넘은 뚜껑은 뒤집힌다', 'Jumped caps flip'] }] },
    { say: ['네 색깔의 뚜껑 다섯 개가 곧게 이어지면 그 줄을 걷어 내고, 네 잔 하나를 나한테 먹여. 세 잔을 먼저 먹이면 승리야.', 'Five caps of your colour in a straight row: clear them and make me drink one of your glasses. First to serve three wins.'], at: [{ k: [40, 41, 42, 43, 44], t: ['다섯 개 한 줄', 'Five in a row'] }] },
  ],
  rail: [
    { say: ['가운데가 역이야. 선로 타일 16개를 둘이 같이 써.', 'The station sits in the middle. We share the same 16 track tiles.'], at: [{ k: [90, 91], t: ['역', 'Station'] }, { k: RAIL.pile, t: ['남은 타일', 'Tiles left'] }] },
    { say: ['한 차례에 타일을 1개에서 3개. 이미 놓인 타일 옆에 붙여서, 여러 개면 한 줄로 나란히 놓아.', 'One to three tiles a turn. They must touch a tile already down, and several go side by side in one line.'], at: [{ k: [92, 93, 94], t: ['1~3개를 한 줄로', '1 to 3 in one line'] }] },
    { say: ['역에서 나가 역으로 돌아오는 순환선을 완성하면 이겨. 놓인 타일이 전부 그 선에 들어 있어야 해.', 'Finish a loop that leaves the station and comes back, and you win. Every tile on the board must be part of it.'], at: [{ k: [90, 91], t: ['나가서 다시 돌아온다', 'Out and back again'] }] },
    { say: ['남은 타일로는 절대 못 잇겠다 싶으면 불가능을 선언해. 정말 길이 없으면 선언한 쪽이 이기고, 길이 있으면 상대가 완성해 보이고 이겨.', 'If the tiles left can never close the loop, declare it impossible. If that is true you win. If not, the other finishes it and wins.'], at: [{ k: ['no'], t: ['불가능 선언', 'Declare impossible'] }] },
  ],
  wall: [
    { say: ['원형 잔 두 개는 미리 놓인 채로 시작해. 먼저 사각 잔을 하나씩 빈칸에 놓자.', 'The round glasses start on the board. First we each place our square glasses on empty squares.'], at: [{ k: [36, 12], each: 1, t: ['당신의 원형 잔', 'Your round glasses'] }] },
    { say: ['네 차례에는 잔 하나를 옮기고, 옮긴 잔의 위아래나 양옆 중 한 곳에 벽을 꼭 세워.', 'On your turn, move one glass, then you must build a wall on one side of it.'], at: [{ k: [36], t: ['이 잔을', 'This glass'] }, { k: [29], t: ['옮긴 뒤 옆에 벽 하나', 'moves, then one wall beside it'] }], arrow: [[36], [29]] },
    { say: ['사각 잔은 한 방향으로 1칸이나 2칸. 원형 잔은 한 칸 가고, 옆으로 꺾어 한 칸 더 갈 수 있어. 벽과 잔은 못 지나가.', 'Square glasses go 1 or 2 squares in a line. Round glasses go one square, then may turn for one more. Walls and glasses block the way.'], at: [{ k: [36], t: ['원형 잔', 'Round glass'] }, { k: [30], t: ['한 칸, 꺾어서 한 칸', 'One step, turn, one more'] }], arrow: [[36], [30]] },
    { say: ['벽으로 구역이 나뉘어서 초록과 분홍이 한 구역에 같이 남지 않으면 끝이야. 네 잔이 있는 구역의 칸 수가 많으면 이겨.', 'When walls leave no region holding both colours, it ends. Count the squares in the regions your glasses stand in. More wins.'], at: [{ k: seq(0, 48), t: ['넓은 구역을 차지한 쪽이 승리', 'The bigger territory wins'] }] },
  ],
  road: [
    { say: ['네 말이 맞은편 끝줄에 먼저 닿으면 이겨. 너는 위로, 나는 아래로 가.', 'Reach the far row first and you win. You walk up, I walk down.'], at: [{ k: [45], t: ['너', 'You'] }, { k: seq(0, 6), t: ['여기에 닿으면 승리', 'Reach this row to win'] }], arrow: [[45], [24]] },
    { say: ['차례마다 한 칸 걷거나, 벽을 하나 세워. 이동은 위아래와 양옆만 가능해.', 'Each turn, walk one square or build one wall. You walk up, down or sideways.'], at: [{ k: [38], t: ['한 칸 걷기', 'Walk one square'] }, { k: [75], t: ['칸 사이 모서리를 눌러 벽 세우기', 'Tap a corner to build a wall'] }] },
    { say: ['벽은 두 칸 길이고, 한번 세우면 못 치워. 남은 벽은 여기 보이지?', 'A wall is two squares long and stays for good. Your walls left are shown here.'], at: [{ k: ROAD.mine, t: ['당신의 남은 벽', 'Your walls left'] }, { k: ROAD.foe, t: ['에타노르의 남은 벽', "Eth'anor's walls left"] }] },
    { say: ['길을 완전히 막는 벽은 못 세워. 끝줄로 가는 길 하나는 남겨야 해. 말끼리 맞닿으면 뛰어넘을 수도 있어.', 'You may not wall someone in completely. One path to the far row must stay open. When we stand face to face, you can jump over me.'], at: [{ k: [3], t: ['맞닿으면 뛰어넘는다', 'Face to face, you can jump'] }] },
  ],
};

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const hit = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
const edge = ([x, y, w, h], [tx, ty]) => {                         // 네모 가운데에서 (tx, ty) 쪽으로 나가다 테두리와 만나는 점
  const cx = x + w / 2, cy = y + h / 2, dx = tx - cx, dy = ty - cy; if (!dx && !dy) return [cx, cy];
  const k = Math.min(dx ? w / 2 / Math.abs(dx) : 9e9, dy ? h / 2 / Math.abs(dy) : 9e9); return [cx + dx * k, cy + dy * k];
};

/** layer: 그릴 곳(화면 전체를 덮는 div), view: 게임 캔버스, find(키): 그 자리의 장면 좌표, size(): 장면 너비, floor(): 대화창 윗선의 화면 y */
export function createTour({ layer, view, find, size, floor, wide }) {
  let now = null;
  const scene = (k) => {
    if (!Array.isArray(k)) return k[wide ? 'w' : 't'] || null;
    const l = k.map(find).filter((a) => a && a[2] > 0); if (!l.length) return null;
    const x = Math.min(...l.map((a) => a[0])), y = Math.min(...l.map((a) => a[1])); return [x, y, Math.max(...l.map((a) => a[0] + a[2])) - x, Math.max(...l.map((a) => a[1] + a[3])) - y];
  };
  function draw(step) {
    now = step; layer.replaceChildren(); if (!step) return;
    const r = view.getBoundingClientRect(), s = r.width / size(), vw = innerWidth, bottom = floor(), pad = 4;
    const px = (a) => a && [r.left + a[0] * s - pad, r.top + a[1] * s - pad, a[2] * s + pad * 2, a[3] * s + pad * 2];
    const marks = step.at.map((m) => ({ ...m, boxes: (m.each ? m.k.map((k) => [k]) : [m.k]).map((k) => px(scene(k))).filter(Boolean) })).filter((m) => m.boxes.length);
    const rings = marks.flatMap((m) => m.boxes), svg = el('svg', { width: vw, height: innerHeight, viewBox: `0 0 ${vw} ${innerHeight}`, 'aria-hidden': 'true' });
    svg.innerHTML = '<defs><marker id="tourHead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff09a" stroke="#0f090c" stroke-width="1.2" stroke-linejoin="round"/></marker></defs>';
    if (rings.length) svg.append(el('path', { class: 'dim', 'fill-rule': 'evenodd', d: `M0 0H${vw}V${innerHeight}H0Z` + rings.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join('') }));
    for (const [x, y, w, h] of rings) svg.append(el('rect', { class: 'ring', x, y, width: w, height: h, rx: 8 }));
    const line = (a, b, cls) => { for (const c of ['under', cls]) svg.append(el('line', { class: c, x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...(c === 'under' ? {} : { 'marker-end': 'url(#tourHead)' }) })); };
    if (step.arrow) { const a = px(scene(step.arrow[0])), b = px(scene(step.arrow[1])); if (a && b) { const ca = [a[0] + a[2] / 2, a[1] + a[3] / 2], cb = [b[0] + b[2] / 2, b[1] + b[3] / 2], p = edge([a[0] + a[2] * .2, a[1] + a[3] * .2, a[2] * .6, a[3] * .6], cb), q = edge([b[0] + b[2] * .3, b[1] + b[3] * .3, b[2] * .4, b[3] * .4], ca); line(p, q, 'move'); } }
    layer.append(svg);
    const area = [8, 8, vw - 16, bottom - 16], placed = [], keep = [...layer.parentNode.querySelectorAll('#taleExit, #taleSkip')].map((b) => { const q = b.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; });
    for (const m of marks) {
      if (!m.t) continue;
      const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = tr(...m.t); tip.style.maxWidth = Math.min(260, vw * .56) + 'px'; layer.append(tip);
      const w = tip.offsetWidth, h = tip.offsetHeight, [x, y, bw, bh] = m.boxes[0], gap = 22, cx = x + bw / 2 - w / 2, cy = y + bh / 2 - h / 2;
      const fit = ([a, b]) => [Math.max(area[0], Math.min(a, area[0] + area[2] - w)), Math.max(area[1], Math.min(b, area[1] + area[3] - h)), w, h];
      let best = null;
      let n = 0; for (const c of [[cx, y - gap - h], [cx, y + bh + gap], [x + bw + gap, cy], [x - gap - w, cy], [x + bw + gap, y - h], [x - gap - w, y - h], [x + bw + gap, y + bh], [x - gap - w, y + bh]]) {
        const f = fit(c), cost = [...rings, ...placed, ...keep, ...keep, ...keep].reduce((n, o) => n + hit(f, o), 0) * 4 + (Math.abs(f[0] - c[0]) + Math.abs(f[1] - c[1])) * .5 + n++ * 14;
        if (!best || cost < best.cost - .5) best = { f, cost };
      }
      const f = best.f; placed.push(f); Object.assign(tip.style, { left: f[0] + 'px', top: f[1] + 'px' });
      const from = edge(f, [x + bw / 2, y + bh / 2]), to = edge(m.boxes[0], [f[0] + w / 2, f[1] + h / 2]); if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 8) line(from, to, 'lead');
    }
  }
  addEventListener('resize', () => { if (now) setTimeout(() => now && draw(now), 80); });
  return { draw, clear: () => draw(null) };
}
