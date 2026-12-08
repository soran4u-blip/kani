// Builds and runs the Android development build on a connected phone or emulator.
//
// - Points ANDROID_HOME at the default Android Studio SDK when it is not set.
// - Boots the first emulator (AVD) when no device is connected.
// - Forwards the API port (4000) so "localhost" on the device reaches this computer.
// - Then runs `expo run:android`, passing any extra arguments through.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import process from 'node:process';

const isWindows = process.platform === 'win32';
const exe = (name) => (isWindows ? `${name}.exe` : name);

const defaultSdk = isWindows
  ? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk')
  : join(process.env.HOME ?? '', process.platform === 'darwin' ? 'Library/Android/sdk' : 'Android/Sdk');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || defaultSdk;
if (!existsSync(sdk)) {
  console.error(`Android SDK not found at ${sdk}. Install Android Studio or set ANDROID_HOME.`);
  process.exit(1);
}
process.env.ANDROID_HOME = sdk;
process.env.PATH = [join(sdk, 'platform-tools'), join(sdk, 'emulator'), process.env.PATH].join(delimiter);

// React Native 0.79's Gradle needs JDK 17 or 21 (newer JDKs such as Android
// Studio's bundled 25 are not supported), so pick one when JAVA_HOME is unset.
if (!process.env.JAVA_HOME && isWindows) {
  const roots = ['C:\\Program Files\\Microsoft', 'C:\\Program Files\\Eclipse Adoptium', 'C:\\Program Files\\Java'];
  const jdk = roots
    .filter((r) => existsSync(r))
    .flatMap((r) => readdirSync(r).map((n) => join(r, n)))
    .filter((p) => /jdk-?(17|21)[.\-]/i.test(p) && existsSync(join(p, 'bin', 'java.exe')))
    .sort()
    .pop();
  if (jdk) {
    process.env.JAVA_HOME = jdk;
    console.log(`[android] Using JDK at ${jdk}`);
  }
}

// On some Windows machines Java's AF_UNIX sockets fail ("Unable to establish
// loopback connection"), which stops the Gradle daemon. Pointing their folder at
// a path that does not exist makes Java fall back to a TCP loopback pipe.
if (isWindows && !process.env.KAC_KEEP_JAVA_OPTIONS) {
  const fallback = '-Djdk.net.unixdomain.tmpdir=C:\\nonexistent-jdk-uds';
  const current = process.env.JAVA_TOOL_OPTIONS ?? '';
  if (!current.includes('jdk.net.unixdomain.tmpdir')) {
    process.env.JAVA_TOOL_OPTIONS = `${current} ${fallback}`.trim();
  }
}

const adb = join(sdk, 'platform-tools', exe('adb'));
const emulator = join(sdk, 'emulator', exe('emulator'));
const API_PORT = process.env.API_PORT ?? '4000';

const devices = () =>
  execFileSync(adb, ['devices'], { encoding: 'utf8' })
    .split('\n')
    .slice(1)
    .map((l) => l.trim().split(/\s+/))
    .filter(([id, state]) => id && state === 'device')
    .map(([id]) => id);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ensureDevice() {
  if (devices().length) return;
  const avds = execFileSync(emulator, ['-list-avds'], { encoding: 'utf8' })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!avds.length) {
    console.error('No device connected and no emulator found. Plug in a phone with USB debugging on, or create an AVD in Android Studio.');
    process.exit(1);
  }
  const avd = process.env.AVD ?? avds[0];
  console.log(`[android] No device connected; starting emulator "${avd}"...`);
  spawn(emulator, ['-avd', avd, '-netdelay', 'none', '-netspeed', 'full'], {
    detached: true,
    stdio: 'ignore',
  }).unref();
  for (let i = 0; i < 120; i++) {
    await sleep(2000);
    const [id] = devices();
    if (!id) continue;
    const booted = execFileSync(adb, ['-s', id, 'shell', 'getprop', 'sys.boot_completed'], { encoding: 'utf8' }).trim();
    if (booted === '1') return;
  }
  console.error('[android] Emulator did not finish booting within 4 minutes.');
  process.exit(1);
}

await ensureDevice();
for (const id of devices()) {
  execFileSync(adb, ['-s', id, 'reverse', `tcp:${API_PORT}`, `tcp:${API_PORT}`]);
  console.log(`[android] ${id}: API port ${API_PORT} forwarded to this computer`);
}

const child = spawn('npx', ['expo', 'run:android', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: isWindows,
  env: process.env,
});
child.on('exit', (code) => process.exit(code ?? 0));
