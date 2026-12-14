# 중고중고 iOS 앱 (Expo SDK 58 · expo-router)

중고 버전 폴센트: 찜한 매물 가격·상태 추적 + 관심 물건 시세 그래프와 알림.

- 디자인 토큰: `src/lib/theme.ts` (색·글자 28/20/17/15/13·간격 4/8/12/16/24·카드·버튼). 화면은 토큰만 써요.
- 공통 컴포넌트: `src/components/ui.tsx` (T, Row, Card, Button, Segmented, Sheet, Field, ListItem, Option …)
- API: `src/lib/api.ts` 한 파일 (검색, /api/watch/*)
- 빌드: `docs/IOS_BUILD.md` (GitHub Actions macOS + Xcode, Expo 계정 불필요)
- 푸시: `docs/PUSH_APNS.md` (APNs 기기 토큰, 서버가 .p8 키로 직접 발송)

확인: `npm install && npx tsc --noEmit && npx expo-doctor && npx expo export --platform ios`
