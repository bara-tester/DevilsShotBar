// 실행: npm run build → dist/ (이 폴더를 통째로 올린다. 시작은 index.html). python3에 fonttools, brotli가 있어야 한다
import esbuild from 'esbuild'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import os from 'node:os'; import path from 'node:path';
const dir = import.meta.dirname;
const o = { bundle: true, minify: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none' };
// 글꼴과 워커는 글자로 넣는다. 격리된 iframe에서는 따로 둔 글꼴과 워커 파일이 막힌다
const pack = async (entry, format, plugins = []) => (await esbuild.build({ ...o, entryPoints: [dir + entry], format, plugins })).outputFiles[0].text;
const wk = await pack('/src/worker.js', 'iife'), inline = { name: 'w', setup(b) {
  b.onResolve({ filter: /^worker-source$/ }, () => ({ path: 'w', namespace: 'w' })); b.onLoad({ filter: /.*/, namespace: 'w' }, () => ({ contents: wk, loader: 'text' })); } };
const out = dir + '/dist'; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
// 모듈 스크립트는 file://에서 막힌다. 더블클릭으로도 열리게 일반 스크립트로 감싼다
fs.writeFileSync(out + '/main.js', `(async()=>{${await pack('/src/main.js', 'esm', [inline])}})();\n`);
const html = fs.readFileSync(dir + '/index.html', 'utf8').replace('__VERSION__', JSON.parse(fs.readFileSync(dir + '/package.json', 'utf8')).version);   // 첫 화면의 버전 표시
const chars = [...new Set([...html, ...fs.readdirSync(dir + '/src', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(dir + '/src/' + f, 'utf8')).join('')])].join('').replace(/\s/g, '') + ' ';
const tmp = fs.mkdtempSync(os.tmpdir() + '/dsb-'); fs.writeFileSync(tmp + '/t.txt', chars);
const css = [['GothicA1-Medium', 500, 'Gothic A1'], ['GothicA1-ExtraBold', 800, 'Gothic A1'], ['BlackHanSans-Regular', 400, 'Black Han Sans']].map(([f, w, name]) => { execFileSync('python3', ['-m', 'fontTools.subset', `${dir}/vendor/${f}.ttf`, `--text-file=${tmp}/t.txt`, '--flavor=woff2', `--output-file=${tmp}/${f}.woff2`]);
  return `@font-face{font-family:"${name}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${tmp}/${f}.woff2`).toString('base64')}) format("woff2")}\n`; }).join('');
fs.writeFileSync(out + '/fonts.css', css);
fs.rmSync(tmp, { recursive: true });
fs.writeFileSync(out + '/index.html', html); fs.cpSync(dir + '/bgm', out + '/bgm', { recursive: true });
fs.cpSync(dir + '/icon', out + '/icon', { recursive: true }); fs.copyFileSync(dir + '/config.js', out + '/config.js');
for (const f of ['ganeum-vitals.js', 'CNAME', 'privacy.html']) fs.copyFileSync(dir + '/' + f, out + '/' + f);   // 사이트 분석 기록 도구, GitHub Pages 도메인, 개인정보 처리방침
fs.mkdirSync(out + '/art'); for (const f of ['mascot.webp', 'devil.webp', 'taunt.webp', 'taunt-peep.webp', 'taunt-tongue.webp', 'taunt-beckon.webp', 'green.webp', 'pink.webp', 'prints.webp', 'faces.webp', 'bar.webp', 'alley.webp', 'cut.webp', 'props.webp', 'pawns.webp', 'faces2.webp', 'wall.webp', 'flip.webp', 'mend.webp', 'out.webp', 'duo.webp', 'tab.webp', 'morning.webp', 'leave.webp', 'stay.webp']) fs.copyFileSync(dir + '/art/' + f, out + '/art/' + f);
fs.writeFileSync(out + '/LICENSES.txt', ['BlackHanSans', 'GothicA1'].map((f) => fs.readFileSync(`${dir}/vendor/${f}_OFL.txt`, 'utf8').trim()).join('\n\n----\n\n') + '\n');
for (const f of fs.readdirSync(out, { recursive: true })) { const s = fs.statSync(out + '/' + f); if (s.isFile()) console.log(f, (s.size / 1024).toFixed(0) + ' KB'); }
