const { execSync } = require('child_process');

const PORT_API = 3000;
const PORT_METRO = 8081;
const PORTS = [PORT_API, PORT_METRO];
let lastError = null;

function setupTunnel() {
  try {
    const output = execSync('adb reverse --list', { encoding: 'utf8' });

    for (const port of PORTS) {
      const mapping = `tcp:${port} tcp:${port}`;
      const isForwarded = output
        .split(/\r?\n/)
        .some((line) => line.trim().endsWith(mapping));

      if (!isForwarded) {
        console.log(`🔄 Tunnel for port ${port} is missing! Re-establishing...`);
        execSync(`adb reverse tcp:${port} tcp:${port}`, { stdio: 'inherit' });
        console.log(`✅ Tunnel for port ${port} restored.`);
      }
    }

    lastError = null;
  } catch (error) {
    const message = error.message || String(error);
    if (message !== lastError) {
      console.error('⚠️ ADB tunnel check failed; will retry:', message);
      lastError = message;
    }
  }
}

console.log('🛡️ Starting ADB Tunnel Watchdog...');
setupTunnel();
setInterval(setupTunnel, 5000);
