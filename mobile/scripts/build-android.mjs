import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, '..');
const androidDir = path.join(mobileDir, 'android');
const mode = process.argv[2] || 'debug';

if (!fs.existsSync(androidDir)) {
  console.error('[mobile:android] Android project not found. Run `npm --prefix mobile exec -- cap add android` first.');
  process.exit(1);
}

// Auto-detect Android SDK path on Windows/macOS/Linux if ANDROID_HOME is unset
const candidateSdks = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : null,
  process.env.HOME ? path.join(process.env.HOME, 'Library', 'Android', 'sdk') : null,
  process.env.HOME ? path.join(process.env.HOME, 'Android', 'Sdk') : null
].filter(Boolean);

const sdkPath = candidateSdks.find((p) => p && fs.existsSync(p));
if (!sdkPath) {
  console.error('[mobile:android] Android SDK not found. Set ANDROID_HOME or install Android Studio SDK.');
  process.exit(1);
}

// Ensure android/local.properties points cleanly to the detected SDK
const escapedSdk = sdkPath.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
fs.writeFileSync(path.join(androidDir, 'local.properties'), `sdk.dir=${escapedSdk}\n`, 'utf8');

const gradleTask =
  mode === 'release-aab'
    ? 'bundleRelease'
    : mode === 'release-apk'
    ? 'assembleRelease'
    : 'assembleDebug';

const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
console.log(`[mobile:android] Running ${gradlew} ${gradleTask} (SDK: ${sdkPath})...`);

const result = spawnSync(gradlew, [gradleTask, '--no-daemon'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    ANDROID_HOME: sdkPath,
    ANDROID_SDK_ROOT: sdkPath
  }
});

if (result.status !== 0) {
  process.exit(result.status || 1);
}

const artifactHint =
  mode === 'release-aab'
    ? path.join(androidDir, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab')
    : mode === 'release-apk'
    ? path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk')
    : path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');

console.log(`[mobile:android] Build completed successfully. Output: ${artifactHint}`);
