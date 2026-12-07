const { execSync } = require('child_process');

try {
  console.log('🔌 Setting up adb reverse tunnel...');
  execSync('adb reverse tcp:3000 tcp:3000', { stdio: 'inherit' });
  execSync('adb reverse tcp:8081 tcp:8081', { stdio: 'inherit' });
  console.log('✅ Tunnel established successfully!');
} catch (error) {
  console.error('❌ Failed to set up adb tunnel. Is the phone connected?');
  process.exitCode = 1;
}
