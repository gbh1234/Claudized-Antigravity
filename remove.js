// Undo the patch: stop the --watch daemon (if any), then strip the injected
// <style> and marker attributes from every open Antigravity window.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { PID_FILE, readPort, listPages, CdpSession, REMOVE_EXPRESSION } = require('./cdp');
const { readConfig } = require('./i18n');
const { closeGeminiWindow } = require('./gemini-dock');

function stopWatcher() {
  let pid;
  try {
    pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
  } catch {
    return;
  }
  const unlinkPid = () => {
    try {
      fs.unlinkSync(PID_FILE);
    } catch {}
  };
  if (!Number.isInteger(pid) || pid <= 0) {
    unlinkPid();
    return;
  }
  let alive = false;
  try {
    process.kill(pid, 0);
    alive = true;
  } catch {}
  if (!alive) {
    unlinkPid();
    return;
  }
  if (process.platform === 'win32') {
    try {
      execFileSync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-File', path.join(__dirname, 'stop-outdated.ps1'), String(pid)],
        { windowsHide: true, timeout: 10000 }
      );
      console.log(`[✓] 已停止守护进程 (PID ${pid})`);
    } catch {
      console.log(`[!] 跳过停止 PID ${pid}（非本目录守护进程），仅清理过期 PID 文件`);
    }
    unlinkPid();
    return;
  }
  try {
    const cmd = execFileSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8', timeout: 5000 });
    if (cmd.includes(path.join(__dirname, 'inject.js')) && cmd.includes('--watch')) {
      process.kill(pid);
      console.log(`[✓] 已停止守护进程 (PID ${pid})`);
    } else {
      console.log(`[!] 跳过停止 PID ${pid}（非本目录守护进程），仅清理过期 PID 文件`);
    }
  } catch {
    console.log(`[!] 跳过停止 PID ${pid}（无法校验进程身份），仅清理过期 PID 文件`);
  }
  unlinkPid();
}

async function remove() {
  // Stop the daemon first, otherwise it would re-inject on the next reload.
  stopWatcher();

  // Close the docked Gemini (Edge) window gracefully, so Edge saves its
  // profile; the Google login stays for next time. --keep-gemini skips this
  // (useful when only restarting the watcher).
  if (!process.argv.includes('--keep-gemini') && closeGeminiWindow(readConfig())) {
    console.log('[✓] 已关闭 Gemini 窗口（登录状态保留在独立配置中）');
  }

  const port = readPort();
  let pages;
  try {
    pages = port ? await listPages(port) : [];
  } catch {
    pages = [];
  }
  if (pages.length === 0) {
    console.log('[i] Antigravity 未运行：样式只存在于运行时，重启后本就不会保留。');
    return;
  }

  for (const page of pages) {
    const session = await CdpSession.connect(page.webSocketDebuggerUrl);
    try {
      const res = await session.evaluate(REMOVE_EXPRESSION);
      console.log(`[✓] ${page.title}  (移除 ${res.removed} 个样式节点)`);
    } finally {
      session.close();
    }
  }
}

remove()
  .then(() => console.log('\n[✓] 已撤销 Antigravity 界面补丁，恢复原生状态。'))
  .catch((err) => {
    console.error('[!] 撤销失败:', err.message);
    process.exit(1);
  });
