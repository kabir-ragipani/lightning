// Deploy dist/ to the gh-pages branch (GitHub Pages legacy branch deploy).
// SAFETY: refuses to run unless origin is the lightning repo.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });
if (!fs.existsSync('dist/apps/console/index.html')) {
  console.error('dist/ missing — run npm run build first');
  process.exit(1);
}
const remote = execSync('git remote get-url origin').toString().trim();
if (!/kabir-ragipani\/lightning(\.git)?$/.test(remote)) {
  console.error(`REFUSING to deploy: origin is ${remote}, expected kabir-ragipani/lightning`);
  process.exit(1);
}
const tmp = fs.mkdtempSync(path.join(process.cwd(), '.deploy-'));
fs.cpSync('dist', tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
run('git init -q -b gh-pages', tmp);
run('git add -A', tmp);
run(
  'git -c user.name="Kabir Ragipani" -c user.email="kabirragipani@gmail.com" ' +
    'commit -q -m "Deploy LIGHTNING to GitHub Pages"',
  tmp,
);
run(`git push -f ${remote} gh-pages`, tmp);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Deployed dist/ -> gh-pages branch');
