const { spawnSync } = require('node:child_process');

const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' };
const link = process.env.WINDOWS_CSC_LINK;
const password = process.env.WINDOWS_CSC_KEY_PASSWORD;

if (link && password) {
  env.CSC_LINK = link;
  env.CSC_KEY_PASSWORD = password;
  console.log('Подпись кода: используется сертификат из WINDOWS_CSC_LINK / WINDOWS_CSC_KEY_PASSWORD.');
} else {
  console.log('Секреты подписи (WINDOWS_CSC_LINK / WINDOWS_CSC_KEY_PASSWORD) не заданы — сборка без подписи кода.');
}

const result = spawnSync('npx electron-builder --win --x64 --publish never', {
  stdio: 'inherit',
  env,
  shell: true,
});

process.exit(result.status ?? 1);
