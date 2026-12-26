// Plain http is switched on ONLY when asked for by name (ALLOW_HTTP=1, a test APK against your laptop).
// It must not be guessed from .env: prebuild reads the development .env and once shipped it into a store build.
module.exports = ({ config }) => ({
  ...config,
  plugins: [...config.plugins, ['expo-build-properties', { android: { usesCleartextTraffic: process.env.ALLOW_HTTP === '1' } }]],
})
