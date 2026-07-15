import { spawnSync } from 'node:child_process'

export default function globalSetup() {
  const command = process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'pnpm'
  const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'pnpm.cmd supabase:reset'] : ['supabase:reset']
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: 'inherit',
  })

  if (result.status !== 0) {
    throw new Error('端到端测试无法重置本地 Supabase 数据库')
  }
}
