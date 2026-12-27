import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import vm from 'node:vm'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..')
const read = file => readFileSync(resolve(root, file), 'utf8')
const pkg = JSON.parse(read('package.json'))
test('one browser registration, one host entry for each existing settings id', () => {
  const patch = read('cordis.patch.yml')
  const rows = [...patch.matchAll(/- id: ([\w-]+)\s+name: ([\w/-]+)/g)]
  assert.deepEqual(rows.map(row => row[1]), [
    'dsh-workbench', 'workspace-reference', 'local-resource-picker',
    'independent-super-agent-io', 'dsh-steer-merge', 'independent-conversation-audio',
  ])
  const keys = rows.map(row => row[2].replace(/^dsh-workbench/, '.'))
  for (const key of keys) assert.ok(existsSync(resolve(root, pkg.exports[key])), key)
  assert.equal(new Set(keys).size, rows.length)
  const clients = []
  vm.runInNewContext(read('client.js'), { window: { __ModuleLoader__: { load: client => clients.push(client) } } })
  assert.deepEqual(clients.map(client => client.id), [pkg.name])
})
test('default profile leaves external delivery under owner control', () => {
  const router = read('cordis.patch.yml').split('id: independent-super-agent-io')[1].split('- id:')[0]
  assert.match(router, /enabled: false/)
  assert.match(router, /sendEnabled: false/)
  assert.doesNotMatch(read('cordis.patch.yml'), /dsh-qq-bridge|dsh-remote|@deepseek-ai\//)
})
