'use strict';
/**
 * تصدير الموقع الثابت ورفعه على GitHub (الفرع الرئيسي، مجلد docs/).
 * الاستخدام:  GH_TOKEN=ghp_xxx npm run publish
 * التوكن لازم يكون عنده صلاحية public_repo على المستودع.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const OWNER = process.env.GH_OWNER || 'omarabdelaziz2040-ops';
const REPO = process.env.GH_REPO || 'elshamy-motors';
const BRANCH = process.env.GH_BRANCH || 'main';
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { stdio: 'pipe', encoding: 'utf8', ...opts });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function main() {
  if (!TOKEN) {
    console.error('لازم تحدد التوكن: GH_TOKEN=... npm run publish');
    process.exit(1);
  }

  console.log('1/4 بناء القشرة الثابتة...');
  run(process.execPath, [path.join(ROOT, 'scripts', 'build-shell.js')], { cwd: ROOT, stdio: 'inherit' });

  console.log('2/4 سحب بيانات العربيات والصور من التطبيق...');
  run(process.execPath, [path.join(ROOT, 'scripts', 'snapshot.js')], { cwd: ROOT, stdio: 'inherit' });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'elshamy-publish-'));
  const url = `https://x-access-token:${TOKEN}@github.com/${OWNER}/${REPO}.git`;
  console.log('3/4 تنزيل المستودع...');
  run('git', ['clone', '--depth', '1', '--branch', BRANCH, url, tmp]);

  console.log('4/4 نسخ الملفات ورفعها...');
  fs.rmSync(path.join(tmp, 'docs'), { recursive: true, force: true });
  copyDir(DOCS, path.join(tmp, 'docs'));

  // كود التطبيق نفسه (اللي بيشتغل على Render) يفضل متزامن مع المستودع
  for (const file of ['server.js', 'package.json', 'README.md', '.gitignore']) {
    const src = path.join(ROOT, file);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(tmp, file));
  }
  for (const dir of ['src', 'public', 'scripts', 'uploads']) {
    const src = path.join(ROOT, dir);
    if (!fs.existsSync(src)) continue;
    fs.rmSync(path.join(tmp, dir), { recursive: true, force: true });
    copyDir(src, path.join(tmp, dir));
  }

  run('git', ['-C', tmp, 'config', 'user.email', 'site@elshamy-motors.local']);
  run('git', ['-C', tmp, 'config', 'user.name', 'El Shamy site build']);
  run('git', ['-C', tmp, 'add', '-A']);
  const status = run('git', ['-C', tmp, 'status', '--porcelain']);
  if (!status.trim()) {
    console.log('مفيش تغييرات — الموقع الثابت محدّث بالفعل.');
    fs.rmSync(tmp, { recursive: true, force: true });
    return;
  }
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  run('git', ['-C', tmp, 'commit', '-m', `Static public site rebuild ${stamp}`]);
  run('git', ['-C', tmp, 'push', 'origin', `HEAD:${BRANCH}`]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('تم الرفع. GitHub Pages هيحدّث الموقع في خلال دقيقة تقريبًا.');
}

main();
