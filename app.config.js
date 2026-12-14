// CI(GitHub Actions)에서 빌드 번호와 팀 ID를 넣어요. 값이 없으면 app.json 그대로.
module.exports = ({ config }) => ({
  ...config,
  ios: {
    ...config.ios,
    buildNumber: process.env.IOS_BUILD_NUMBER || config.ios.buildNumber,
    ...(process.env.APPLE_TEAM_ID ? { appleTeamId: process.env.APPLE_TEAM_ID } : {}),
  },
});
