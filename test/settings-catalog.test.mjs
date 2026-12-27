import test from 'node:test'
import assert from 'node:assert/strict'
import { HOME, readSections, buildSections } from '../ui/settings-catalog.js'

const groups = [
  ['devices', '消息与设备', 'Messages', [['known','chat','已配置','Known','custom']]],
  ['automation', '工作流与自动化', 'Workflows & automation', []],
  ['media', '声音与内容', 'Media', []],
  ['maintenance', '用量与维护', 'Maintenance', []],
  ['other', '其他插件', 'Other plugins', []],
]
const section = (id,label,module,order) => ({options:{id,label,order},module})
const project = (entries,language=0) => buildSections(readSections(entries),groups,(...titles)=>titles[language])

test('registered pages enter and leave the catalog while native and invalid pages stay on the rail', () => {
  const native = ['account','general','models','agent-presets','remote-connection','plugins',HOME].map(id=>section(id,id))
  native.push(section('future-native','New core settings','@deepseek-ai/dsh-client-ui-settings-new'))
  native.push(section('empty',''),section('broken',()=>{throw Error('loading')}))
  const entries = [...native,section('known','已知插件')]
  const initial = project(entries)
  assert.equal(initial.length,1)
  assert.deepEqual(initial[0].items.map(i=>i.id),['known'])
  assert.equal(initial[0].items[0].sub,'已配置')
  let title = 'Workflow'
  const added = section('flow-editor',()=>title,'@example/dsh-workflow',-12)
  entries.push(added)
  const updated = project(entries)
  assert.equal(updated[1].title,'工作流与自动化')
  assert.match(updated[1].items[0].words, /@example\/dsh-workflow/)
  assert.match(updated[1].items[0].words, /工作流/)
  title = '编排'
  assert.equal(project(entries,1)[1].items[0].title,'编排')
  entries.pop()
  assert.deepEqual(project(entries),initial)
})

test('unknown plugins, multiple pages and same titles keep distinct destinations', () => {
  const entries = [
    section('beta','面板','dsh-experimental',50),
    section('alpha','面板','@example/addon',4),
    section('alpha','shadowed','@example/secondary',5),
    section('alpha.advanced','更多设置','@example/addon',45),
    section('no-module','来自其他插件'),
    section('jobs','定时任务'),
    section('file-tools','文件操作','@example/dsh-workflow'),
  ]
  const [automation,other] = project(entries)
  assert.deepEqual(automation.items.map(i=>i.id),['jobs','file-tools'])
  assert.deepEqual(other.items.map(i=>i.id),['no-module','alpha','alpha.advanced','beta'])
  assert.deepEqual(other.items.filter(i=>i.title==='面板').map(i=>i.sub),['@example/addon','dsh-experimental'])
  assert.deepEqual(project([section('a','配置','same'),section('b','配置','same')])[0].items.map(i=>i.sub),['a','b'])
})
