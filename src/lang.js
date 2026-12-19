// 언어: 글마다 tr('한글', 'English')로 나란히 적는다. 게임 제목은 두 언어에서 같다
let lang = 'ko';
export const tr = (ko, en) => (lang === 'en' ? en : ko);
export const getLang = () => lang;
export const setLang = (v) => { lang = v === 'en' ? 'en' : 'ko'; };
