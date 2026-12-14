# iOS 빌드: GitHub Actions(macOS) + Xcode, Expo 계정 없이

이 박스(리눅스)와 사용자 PC(Windows)에는 Xcode가 없어서, GitHub의 macOS 러너에서 Xcode로 빌드해요.
워크플로: `.github/workflows/ios-testflight.yml` (수동 실행만)

흐름: `npm ci` → `tsc` → `expo prebuild -p ios`(네이티브 프로젝트 생성) → `pod install` →
`xcodebuild archive`(App Store Connect API 키로 자동 서명, 인증서·프로필 자동 생성) →
`xcodebuild -exportArchive`(destination=upload → TestFlight 업로드, 또는 export → .ipa 아티팩트)

## 사용자가 한 번 해야 할 일
1. GitHub에 저장소 만들기(예: didalscjf96-netizen/junggo-app) 후 이 폴더를 push
   - private 저장소: macOS 러너는 무료 분(월 2,000분)을 10배로 소모 → 1회 빌드 약 15~25분 = 150~250분
   - public 저장소: 무료·무제한(코드에 비밀값이 없어서 공개해도 됨)
2. App Store Connect → 앱 → 새로운 앱: 플랫폼 iOS, 이름 `중고중고`, 기본 언어 한국어, 번들 ID `com.junggojunggo.app`, SKU 아무거나
   - 번들 ID가 목록에 없으면 developer.apple.com → Identifiers에서 먼저 등록(Push Notifications 체크)
3. App Store Connect → 사용자 및 액세스 → 통합 → App Store Connect API → 팀 키 생성(**역할: 관리(Admin)**) → .p8 다운로드, 키 ID·Issuer ID 복사
4. GitHub 저장소 → Settings → Secrets and variables → Actions → New repository secret:
   - `APPLE_TEAM_ID` (developer.apple.com → Membership의 Team ID)
   - `ASC_KEY_ID`, `ASC_ISSUER_ID`
   - `ASC_KEY_P8_BASE64` = p8 파일을 base64로 (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXX.p8"))`)
5. Actions 탭 → iOS TestFlight → Run workflow (upload 체크)
6. App Store Connect → TestFlight에서 빌드 처리 완료 후(10~30분) 내부 테스터 추가 → 아이폰 TestFlight 앱으로 설치
7. 심사 제출 전: 개인정보처리방침 URL `https://junggo-junggo.vercel.app/privacy`, 앱 개인정보(기기 ID·푸시 토큰, 계정 없음), 스크린샷

빌드 번호는 GitHub 실행 번호(run_number)가 자동으로 들어가요.
