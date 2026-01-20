# stopmotion-maker

프롬프트를 입력하면 **스톱모션용 종이 인쇄물(PDF/PNG)** 을 생성하는 웹/앱 프로젝트입니다.

## 구조

- `apps/web`: Next.js (App Router) 웹 앱
- `apps/mobile`: Expo(React Native) 모바일 앱 스켈레톤
- `packages/*`: 웹/앱 공용 타입/클라이언트(추가 예정)

## 로컬 실행(웹)

1) 환경변수 설정

- `apps/web/.env.local` 생성 후 `apps/web/env.example` 참고

2) 설치/실행

```bash
cd /Users/lawbotinc/DEV/stopmotion-maker
npm install
npm run dev:web
```

## 참고

- 모바일(Expo)은 현재 생성된 템플릿이 Node 버전 요구사항 경고가 있어, 실행 시 문제가 나오면 Node 업그레이드 또는 Expo SDK 다운그레이드로 정리합니다.


