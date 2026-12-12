// `npm run dev`: prepara o banco local e sobe API (3001) + front (5173).
import { execSync, spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

execSync('npm run build --workspace=@crm/shared', { cwd: root, stdio: 'inherit' })
execSync('node scripts/db-setup.mjs', { cwd: root, stdio: 'inherit' })

const children = [
  spawn('npm', ['run', 'dev', '--workspace=@crm/api'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }),
  spawn('npm', ['run', 'dev', '--workspace=@crm/web'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }),
]

console.log('\nFront: http://localhost:5173  ·  API: http://localhost:3001/health')
console.log('Login de exemplo: admin@exemplo.com.br / admin123\n')

let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill('SIGTERM')
  setTimeout(() => process.exit(code), 300)
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
for (const child of children)
  child.on('exit', (code) => {
    if (!stopping && code !== 0) stop(code ?? 1)
  })
