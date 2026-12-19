// 배포 설정. 다시 묶지 않고 이 파일만 고쳐도 된다. 이 파일은 누구나 볼 수 있으니 비밀 키(서비스 계정 등)는 절대 넣지 않는다
window.DSB_CONFIG = {
  ga4: '',           // GA4 측정 ID 'G-...'. 비어 있으면 아무것도 보내지 않는다
  firebase: {       // Firebase 웹 앱 설정(공개돼도 되는 값). 있으면 Google 로그인과 랭킹이 켜지고, null이면 공개 주소에서는 '준비 중'(src/firebase.js)
    apiKey: 'AIzaSyANoC6n0hkBB4rRVOJoqHuXMxhXHpyBN7U',
    authDomain: 'devils-shot-bar.firebaseapp.com',
    projectId: 'devils-shot-bar',
    appId: '1:416386713866:web:533dd2bd5de1e5d958d2f3',
  },
};
