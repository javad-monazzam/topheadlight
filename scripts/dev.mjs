// اجرای همزمان api و web — روی ویندوز هم کار می‌کند (برخلاف `&` در اسکریپت npm)
import { spawn } from 'node:child_process';

const procs = ['apps/api', 'apps/web'].map((ws) =>
  spawn(`npm run dev --workspace=${ws}`, { stdio: 'inherit', shell: true }),
);

const stop = () => procs.forEach((p) => p.kill());
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
procs.forEach((p) => p.on('exit', (code) => { if (code) { stop(); process.exit(code); } }));
