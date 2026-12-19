import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(currentDir, '..', '..', '..')
const logsDir = resolve(repoRoot, 'logs')
const pidFile = resolve(logsDir, 'frontend.pid')
const port = 80

function wait(ms) {
  return new Promise((resolveWait) => setTimeout(resolveWait, ms))
}

async function waitFor(predicate, message, timeoutMs = 10000, intervalMs = 200) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await predicate()) {
      return
    }
    await wait(intervalMs)
  }
  throw new Error(message)
}

function getWindowsListenerPid(targetPort) {
  const result = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `(Get-NetTCPConnection -State Listen -LocalPort ${targetPort} -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)`
    ],
    { cwd: repoRoot, encoding: 'utf8' }
  )

  if (result.status !== 0) {
    return ''
  }

  return result.stdout.trim()
}

function isAlive(pid) {
  if (!pid) {
    return false
  }

  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function killProcessTree(pid) {
  if (!pid || !isAlive(pid)) {
    return
  }

  spawnSync(
    'cmd.exe',
    ['/c', 'taskkill', '/PID', String(pid), '/T', '/F'],
    { cwd: repoRoot, stdio: 'ignore' }
  )
}

function startTempServer() {
  const child = spawn(
    process.execPath,
    [
      '-e',
      `
        const http = require('node:http');
        const server = http.createServer((_, response) => response.end('ok'));
        server.on('error', (error) => {
          console.error(error && error.stack ? error.stack : String(error));
          process.exit(1);
        });
        server.listen(${port}, '127.0.0.1', () => {
          console.log('ready');
        });
      `
    ],
    {
      cwd: repoRoot,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    }
  )

  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  return child
}

test('scripts/frontend.sh stop 应在 Windows 宿主 shell 中终止前端监听进程', async (t) => {
  if (process.platform !== 'win32') {
    t.skip('仅在 Windows 环境验证前端停止脚本')
    return
  }

  const existingPid = getWindowsListenerPid(port)
  if (existingPid) {
    t.skip(`端口 ${port} 已被占用，当前 PID: ${existingPid}`)
    return
  }

  mkdirSync(logsDir, { recursive: true })
  const child = startTempServer()
  let stdout = ''
  let stderr = ''

  child.stdout.on('data', (chunk) => {
    stdout += chunk
  })
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })

  try {
    await waitFor(
      () => stdout.includes('ready') || child.exitCode !== null,
      '临时前端监听进程未能启动',
      5000
    )

    assert.equal(child.exitCode, null, `临时前端监听进程启动失败: ${stderr || stdout}`)
    writeFileSync(pidFile, `${child.pid}\n`, 'utf8')

    const stopResult = spawnSync(
      'bash',
      ['scripts/frontend.sh', 'stop'],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: 30000
      }
    )

    assert.equal(
      stopResult.status,
      0,
      `前端停止脚本执行失败:\nstdout:\n${stopResult.stdout}\nstderr:\n${stopResult.stderr}`
    )

    await waitFor(
      () => !isAlive(child.pid) && !getWindowsListenerPid(port),
      `前端停止脚本未终止监听进程。\nstdout:\n${stopResult.stdout}\nstderr:\n${stopResult.stderr}`,
      10000,
      250
    )
  } finally {
    rmSync(pidFile, { force: true })
    killProcessTree(child.pid)
  }
})
