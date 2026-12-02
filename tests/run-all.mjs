// Corre todas las pruebas y falla si alguna marca FAIL o registra errores en la página
import { spawnSync } from 'child_process';
import path from 'path';
const html = path.resolve('../index.html');
const tests = ['report', 'banner', 'archive', 'sync', 'multi', 'ux', 'anim', 'cal', 'plans', 'cel', 'timer', 'docs', 'tasks', 'meds', 'members', 'qa'];
const benign = /Failed to load resource|version\.json|ERR_FAILED|net::/;
let failed = 0;
for (const t of tests) {
  const r = spawnSync('node', [`${t}.mjs`, html], { encoding: 'utf8', timeout: 300000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const lines = out.split('\n');
  const problems = [];
  if (r.status !== 0) problems.push(`terminó con código ${r.status}`);
  lines.forEach((l, i) => {
    if (/^FAIL /.test(l)) problems.push(l);
    if (/XSS ejecutados: \[(?!\])/.test(l)) problems.push(l);
    if (/overflow: (?!ninguno)/.test(l)) problems.push(l);
    if (/\berrors\b/i.test(l) && /\[\s*$|\[\s*["'][^\]]/.test(l)) {
      const chunk = lines.slice(i, i + 12).join('\n');
      const body = chunk.slice(chunk.indexOf('['), chunk.indexOf(']') + 1);
      const items = body.split(/",|',/).filter(x => x.trim().length > 3 && !benign.test(x));
      if (items.length) problems.push(chunk.split('\n').slice(0, 5).join(' | '));
    }
  });
  if (problems.length) { failed++; console.log(`✗ ${t}\n  ${problems.slice(0, 6).join('\n  ')}`); }
  else console.log(`✓ ${t}`);
}
console.log(failed ? `\n${failed} prueba(s) con problemas` : '\nTodo bien');
process.exit(failed ? 1 : 0);
