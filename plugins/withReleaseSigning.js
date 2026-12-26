/**
 * Keeps the release signing config in android/app/build.gradle across prebuilds.
 *
 * `android/` is gitignored and `expo prebuild --clean` regenerates it from the
 * template, which signs release builds with the debug keystore. This plugin
 * re-applies a real signing config on every prebuild.
 *
 * Credentials are NOT stored here. They are read from Gradle properties, which
 * live in ~/.gradle/gradle.properties (outside the repo):
 *   DEILAR_UPLOAD_STORE_FILE, DEILAR_UPLOAD_KEY_ALIAS,
 *   DEILAR_UPLOAD_STORE_PASSWORD, DEILAR_UPLOAD_KEY_PASSWORD
 *
 * When those properties are absent the build falls back to the debug keystore,
 * so local test builds keep working on a machine without the release key.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const HAS_KEY = "project.hasProperty('DEILAR_UPLOAD_STORE_FILE')";

const RELEASE_BLOCK = `
        release {
            if (${HAS_KEY}) {
                storeFile file(DEILAR_UPLOAD_STORE_FILE)
                storePassword DEILAR_UPLOAD_STORE_PASSWORD
                keyAlias DEILAR_UPLOAD_KEY_ALIAS
                keyPassword DEILAR_UPLOAD_KEY_PASSWORD
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;

    // Add the release signingConfig alongside the template's debug one.
    if (!src.includes('DEILAR_UPLOAD_STORE_FILE')) {
      const anchor = /(signingConfigs\s*\{)/;
      if (!anchor.test(src)) {
        throw new Error('withReleaseSigning: signingConfigs block not found');
      }
      src = src.replace(anchor, `$1${RELEASE_BLOCK}`);
    }

    // Point the release buildType at it, falling back to debug when unset.
    const chooser = `signingConfig ${HAS_KEY} ? signingConfigs.release : signingConfigs.debug`;
    if (!src.includes(chooser)) {
      const before = src;
      src = src.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
        `$1${chooser}`
      );
      if (src === before) {
        throw new Error('withReleaseSigning: release buildType signingConfig not found');
      }
    }

    cfg.modResults.contents = src;
    return cfg;
  });
};
