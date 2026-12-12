// Prepara o banco local: migrations + seed de exemplo (idempotente).
import { execSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const apiDir = join(root, 'apps', 'api')

// .dev.vars local (gitignored) com chave só de desenvolvimento.
const devVars = join(apiDir, '.dev.vars')
if (!existsSync(devVars)) {
  writeFileSync(
    devVars,
    'JWT_SECRET=chave-local-de-desenvolvimento-troque-ao-publicar\nFRONT_URL=http://localhost:5173\n',
  )
  console.log('Criado apps/api/.dev.vars (chave local de desenvolvimento).')
}

const run = (cmd) => execSync(cmd, { cwd: apiDir, stdio: 'inherit' })
run('npx wrangler d1 migrations apply crm-imobiliario-saas --local')
run('npx wrangler d1 execute crm-imobiliario-saas --local --file=./drizzle/seed.sql')
console.log('Banco local pronto (migrations + seed de exemplo).')
