import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function getLocalIpAddresses() {
  const nets = os.networkInterfaces();
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        results.push(net.address);
      }
    }
  }
  return results;
}

const localIps = getLocalIpAddresses();
const primaryLanIp = localIps[0] || '127.0.0.1';

console.log('\n==========================================================');
console.log('  THEOLDVERSE PRODUCTIONS — COMPLETE OTT ECOSYSTEM');
console.log('==========================================================');
console.log(`  [1] Oldverse TV (Viewer Web):   http://localhost:3000`);
console.log(`      LAN Streaming:              http://${primaryLanIp}:3000`);
console.log(`  [2] Oldverse Studio (Admin CMS): http://localhost:3001/studio`);
console.log(`  [3] Backend API Gateway:        http://localhost:4000`);
console.log('==========================================================\n');

function runService(name, cwd, colorCode) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: path.resolve(__dirname, cwd),
    shell: true,
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  const prefix = `\x1b[${colorCode}m[${name}]\x1b[0m `;

  child.stdout.on('data', (data) => {
    const lines = data.toString().split('\n');
    for (const line of lines) {
      if (line.trim()) {
        console.log(`${prefix}${line}`);
      }
    }
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().split('\n');
    for (const line of lines) {
      if (line.trim()) {
        console.error(`${prefix}\x1b[31m${line}\x1b[0m`);
      }
    }
  });

  child.on('close', (code) => {
    console.log(`${prefix}exited with code ${code}`);
  });

  return child;
}

const backendProcess = runService('BACKEND', 'backend', '36'); // Cyan
const frontendProcess = runService('VIEWER_TV', 'frontend', '32'); // Green
const studioProcess = runService('STUDIO_ADMIN', 'oldverse-studio', '35'); // Magenta

function cleanExit() {
  console.log('\nStopping Oldverse Ecosystem services...');
  if (isWin) {
    if (backendProcess.pid) spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/T', '/F']);
    if (frontendProcess.pid) spawn('taskkill', ['/pid', frontendProcess.pid.toString(), '/T', '/F']);
    if (studioProcess.pid) spawn('taskkill', ['/pid', studioProcess.pid.toString(), '/T', '/F']);
  } else {
    backendProcess.kill('SIGTERM');
    frontendProcess.kill('SIGTERM');
    studioProcess.kill('SIGTERM');
  }
  process.exit(0);
}

process.on('SIGINT', cleanExit);
process.on('SIGTERM', cleanExit);
