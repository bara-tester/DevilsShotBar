// 배포 설정. 다시 묶지 않고 이 파일만 고쳐도 된다. 이 파일은 누구나 볼 수 있으니 비밀 키(서비스 계정 등)는 절대 넣지 않는다
window.DSB_CONFIG = {
  ga4: '',           // GA4 측정 ID 'G-...'. 비어 있으면 아무것도 보내지 않는다
  firebase: null,    // Firebase 웹 앱 설정 객체 { apiKey, authDomain, projectId, appId }. 있으면 Google 로그인과 랭킹이 켜진다(src/firebase.js). 비어 있으면 공개 주소에서는 '준비 중'
};
