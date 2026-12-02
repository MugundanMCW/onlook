const { execFile } = require('node:child_process');
const path = require('node:path');

const root = process.env.SystemRoot || 'C:\\Windows';
const cmd = path.join(root, 'System32', 'cmd.exe');
const ps = path.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const target = ps;
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => k.toLowerCase() !== 'psmodulepath'),
);
env.ONLOOK_UPDATE_FILE = target;

const sig = "Get-AuthenticodeSignature -LiteralPath $env:ONLOOK_UPDATE_FILE | ConvertTo-Json -Compress";
const variants = {
  'product exact (cmd, chcp, verbatim)': {
    file: cmd,
    args: ['/d', '/s', '/c', `chcp 65001 >NUL & "${ps}" -NoProfile -NonInteractive -InputFormat None -Command "${sig}"`],
    opts: { windowsVerbatimArguments: true, env },
  },
  'cmd without chcp': {
    file: cmd,
    args: ['/d', '/s', '/c', `"${ps}" -NoProfile -NonInteractive -InputFormat None -Command "${sig}"`],
    opts: { windowsVerbatimArguments: true, env },
  },
  'cmd + chcp, trivial command (no Authenticode)': {
    file: cmd,
    args: ['/d', '/s', '/c', `chcp 65001 >NUL & "${ps}" -NoProfile -NonInteractive -InputFormat None -Command "Get-Date | ConvertTo-Json -Compress"`],
    opts: { windowsVerbatimArguments: true, env },
  },
  'powershell directly, empty PSModulePath': {
    file: ps,
    args: ['-NoProfile', '-NonInteractive', '-InputFormat', 'None', '-Command', sig],
    opts: { env: { ...process.env, PSModulePath: '', ONLOOK_UPDATE_FILE: target } },
  },
  'powershell directly, inherited PSModulePath': {
    file: ps,
    args: ['-NoProfile', '-NonInteractive', '-InputFormat', 'None', '-Command', sig],
    opts: { env: { ...process.env, ONLOOK_UPDATE_FILE: target } },
  },
};

function run(name, v) {
  return new Promise((resolve) => {
    const started = Date.now();
    execFile(v.file, v.args, { encoding: 'utf8', timeout: 40000, shell: false, ...v.opts }, (error, stdout, stderr) => {
      const secs = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`--- ${name}: ${secs}s killed=${error ? error.killed : false} code=${error ? error.code : 0}`);
      console.log(`stdout: ${String(stdout).slice(0, 160).replace(/\r?\n/g, ' ')}`);
      console.log(`stderr: ${String(stderr).slice(0, 300).replace(/\r?\n/g, ' ')}`);
      resolve();
    });
  });
}

(async () => {
  console.log(`node ${process.version} ${process.arch}`);
  for (const [name, v] of Object.entries(variants)) await run(name, v);
})();
