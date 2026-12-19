# Dear Dane

실시간 대기실 + 음성 통화 + 역할 배정 서버 (Node.js, Socket.IO).

## 내 컴퓨터에서 실행
    npm install
    npm start        # http://localhost:3000

## 무료 배포 (Render 예시)
1. 이 폴더를 GitHub 저장소에 올립니다.
2. render.com 에서 New > Web Service > 저장소 선택.
3. Build Command: `npm install` / Start Command: `npm start` / Plan: Free
4. 배포가 끝나면 나오는 https 주소를 친구들에게 보냅니다. (마이크는 https에서만 동작)

## 참고
- 계정(실명)과 기록(악의·승리·킬·플레이 시간)은 `accounts.json`에 저장됩니다. 무료 플랜은 재배포/재시작 시 파일이 사라질 수 있어요.
  유지하려면 유료 디스크를 붙이고 환경변수 `DATA_DIR`에 그 경로를 지정하세요.
- 개발자 권한(AI 봇 추가/제거, 강제 사망, 최소 인원 무시 시작, 모든 방 관리)은 실명 `이세진` 계정만 가집니다.
  이 계정으로 로그인할 때는 개발자 키(`claude`, 코드에 고정)가 필요합니다.
- 방장은 시작/모드 선택/강퇴/위임/음소거 같은 일반 방장 권한만 가집니다.
- 위치 공유(미니맵)는 브라우저의 위치 권한이 필요하고 https 에서만 동작합니다.
- 일부 통신망에서는 음성이 연결되지 않을 수 있어 TURN 서버(coturn 등)가 필요할 수 있습니다.
