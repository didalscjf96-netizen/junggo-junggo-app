# 푸시 알림: APNs 직접 발송 (Expo 계정 불필요)

앱은 `expo-notifications`의 `getDevicePushTokenAsync()`로 **APNs 기기 토큰(hex 문자열)** 을 받아 서버에 등록해요.
Expo 푸시 서비스(ExponentPushToken)는 쓰지 않아요.

## 앱 → 서버 등록
```
POST /api/watch/register
{ "deviceId": "ios-...", "platform": "ios",
  "push": { "type": "apns", "token": "<64자 hex>", "env": "production" | "sandbox", "bundleId": "com.junggojunggo.app" } }
```
- TestFlight·App Store 빌드 = `production` (api.push.apple.com)
- Xcode에서 직접 설치한 디버그 빌드 = `sandbox` (api.sandbox.push.apple.com)
- 알림 권한이 없으면 `push: null`

## 서버 → APNs 발송 (Vercel 함수 등)
1. Apple Developer → Certificates, IDs & Profiles → Keys → **Apple Push Notifications service (APNs)** 체크한 키 생성 → `AuthKey_<KEYID>.p8` 1회 다운로드
2. Vercel 환경변수(값은 코드에 넣지 않기): `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_KEY_P8`(p8 파일 내용), `APNS_BUNDLE_ID=com.junggojunggo.app`
3. ES256 JWT(헤더 kid=KEY_ID, 클레임 iss=TEAM_ID, iat=now)를 만들어 50분마다 재사용
4. HTTP/2 POST `https://api.push.apple.com/3/device/<token>` (sandbox면 api.sandbox.push.apple.com)
   - 헤더: `authorization: bearer <JWT>`, `apns-topic: com.junggojunggo.app`, `apns-push-type: alert`, `apns-priority: 10`
   - 본문 예: `{"aps":{"alert":{"title":"🎯 목표가 이하 매물: 아이폰 15 128GB","body":"580,000원 · 번개장터"},"sound":"default"},"watchId":"m_xxx","url":"https://m.bunjang.co.kr/products/..."}`
   - 앱은 `watchId`(m_로 시작하면 관심 물건 상세) 또는 `url`(매물 열기)로 이동해요.
5. 응답 410(Unregistered) 또는 400 BadDeviceToken이면 그 토큰을 지워요.

App Store Connect API 키(빌드용)와 APNs 키(푸시용)는 서로 다른 키예요. 같은 .p8를 쓰지 마세요.
