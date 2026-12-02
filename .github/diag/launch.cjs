const { execFile } = require('node:child_process');
const path = require('node:path');
const root = process.env.SystemRoot || 'C:\Windows';
const ps = path.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toLowerCase() !== 'psmodulepath'));
const A = ['-NoProfile', '-NonInteractive', '-InputFormat', 'None', '-Command'];

function run(name, args, env) {
  return new Promise((resolve) => {
    const t = Date.now();
    execFile(ps, [...A, ...args], { encoding: 'utf8', timeout: 60000, env }, (e, out) => {
      console.log(`--- ${name}: ${((Date.now() - t) / 1000).toFixed(1)}s killed=${e ? e.killed : false} out=${String(out).trim().slice(0, 80).replace(/\r?\n/g, ' ')}`);
      resolve();
    });
  });
}

(async () => {
  console.log(`node ${process.version} ${process.arch}`);
  await run('unset PSModulePath, command 1+1', ['1+1'], base);
  await run('unset PSModulePath, Get-Date (module-free cmdlet)', ['(Get-Date).Year'], base);
  await run('unset PSModulePath, ConvertTo-Json', ['"a" | ConvertTo-Json'], base);
  await run('empty PSModulePath, ConvertTo-Json', ['"a" | ConvertTo-Json'], { ...base, PSModulePath: '' });
  const dirs = {
    system32: 'C:\Windows\system32\WindowsPowerShell\v1.0\Modules',
    programfiles: 'C:\Program Files\WindowsPowerShell\Modules',
    sql: 'C:\Program Files\Microsoft SQL Server\130\Tools\PowerShell\Modules\',
    az: 'C:\Modules\az_15.6.1',
  };
  for (const [k, v] of Object.entries(dirs)) {
    await run(`PSModulePath=${k} only, ConvertTo-Json`, ['"a" | ConvertTo-Json'], { ...base, PSModulePath: v });
  }
  await run('PSModulePath: stderr trace of module path', ['$env:PSModulePath'], base);
})();
