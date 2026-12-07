const { applySigning } = require('./with-android-release-signing');

const TEMPLATE = `
android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled true
        }
    }
}
`;

describe('with-android-release-signing', () => {
  it('adds a release signing config and uses it only for release builds', () => {
    const out = applySigning(TEMPLATE);
    expect(out).toContain("if (project.hasProperty('PRESENCE_UPLOAD_STORE_FILE'))");
    const [debugBlock, releaseBlock] = out.split(/^\s+release \{$/m);
    expect(debugBlock).toContain('signingConfig signingConfigs.debug');
    expect(releaseBlock).toContain(
      "signingConfig project.hasProperty('PRESENCE_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
  });

  it('is idempotent', () => {
    const once = applySigning(TEMPLATE);
    expect(applySigning(once)).toBe(once);
  });

  it('fails loudly if the Gradle template changes shape', () => {
    expect(() => applySigning('android {}')).toThrow(/signingConfigs block not found/);
  });
});
