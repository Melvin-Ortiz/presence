// Config plugin: sign Android release builds with a stable keystore.
// Values come from Gradle properties (passed with -P in CI), never from the repo:
//   PRESENCE_UPLOAD_STORE_FILE, PRESENCE_UPLOAD_STORE_PASSWORD,
//   PRESENCE_UPLOAD_KEY_ALIAS, PRESENCE_UPLOAD_KEY_PASSWORD
// Without them, release builds keep the debug signing (useful for local smoke tests).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// presence-release-signing';

const RELEASE_SIGNING_CONFIG = `
        release { ${MARKER}
            if (project.hasProperty('PRESENCE_UPLOAD_STORE_FILE')) {
                storeFile file(PRESENCE_UPLOAD_STORE_FILE)
                storePassword PRESENCE_UPLOAD_STORE_PASSWORD
                keyAlias PRESENCE_UPLOAD_KEY_ALIAS
                keyPassword PRESENCE_UPLOAD_KEY_PASSWORD
            }
        }`;

function applySigning(gradle) {
  if (gradle.includes(MARKER)) return gradle;

  const signingConfigsAnchor = /signingConfigs\s*\{/;
  if (!signingConfigsAnchor.test(gradle)) {
    throw new Error(
      'with-android-release-signing: signingConfigs block not found in app/build.gradle',
    );
  }
  let out = gradle.replace(signingConfigsAnchor, (m) => `${m}${RELEASE_SIGNING_CONFIG}`);

  // Inside buildTypes.release, switch from the debug signing to the release one when available.
  const releaseBuildType =
    /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (!releaseBuildType.test(out)) {
    throw new Error('with-android-release-signing: release build type signingConfig not found');
  }
  out = out.replace(
    releaseBuildType,
    `$1signingConfig project.hasProperty('PRESENCE_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`,
  );
  return out;
}

const withAndroidReleaseSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = applySigning(cfg.modResults.contents);
    return cfg;
  });

module.exports = withAndroidReleaseSigning;
module.exports.applySigning = applySigning;
