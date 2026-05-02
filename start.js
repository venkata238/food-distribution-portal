const { spawn } = require('child_process');
const path = require('path');

console.log('Starting NourishShare servers...\n');

// Start backend server
const backendPath = path.join(__dirname, 'backend');
const backendProcess = spawn('npm', ['start'], {
  cwd: backendPath,
  stdio: 'inherit',
  shell: true
});

backendProcess.on('error', (err) => {
  console.error('Failed to start backend:', err);
});

// Wait a moment then start frontend
setTimeout(() => {
  const frontendPath = path.join(__dirname, 'frontend');
  const frontendProcess = spawn('npm', ['run', 'dev'], {
    cwd: frontendPath,
    stdio: 'inherit',
    shell: true
  });

  frontendProcess.on('error', (err) => {
    console.error('Failed to start frontend:', err);
  });

  console.log('✓ Backend server starting on http://localhost:5000');
  console.log('✓ Frontend server starting on http://localhost:5173');
  console.log('\nPress Ctrl+C to stop both servers\n');
}, 2000);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nShutting down servers...');
  backendProcess.kill();
  process.exit(0);
});