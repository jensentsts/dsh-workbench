// The desktop shell determines order and localization. Keep its rows, including
// native pages, in the same order so a sidebar button can be verified by label.
export const HOME = 'local.plugin-settings'
const native = new Set([HOME, 'account', 'general', 'models', 'agent-presets', 'plugins', 'remote-connection'])
const builtIn = /^@deepseek-ai\/dsh-client-(?:ui-settings(?:-|$)|ui-agent-preset$|remote-connection$)/

export function readSections(entries) {
  return entries.map(({options, module}) => {
    let title
    try { title = typeof options.label === 'function' ? options.label() : options.label } catch { /* leave the native row visible */ }
    const label = typeof title === 'string' ? title.trim() : ''
    const id = options.id
    const source = typeof module === 'string' ? module : ''
    const plugin = typeof id === 'string' && !!id.trim() && !!label && !native.has(id) && !builtIn.test(source)
    return { id, label, source, plugin, order: options.order ?? 0 }
  }).sort((a,b) => a.order - b.order)
}

// Use the title and section key before the package name. A package can expose
// several pages, and an unrelated plugin still gets a searchable entry.
const categories = [
  ['automation', 'workflow', /工作流|自动化|定时任务|任务编排|流程编排|work[\s._-]*flows?|automat(?:ion|e)|scheduler|(?:^|\W)cron\b/i],
  ['devices', 'chat', /消息|聊天|通信|远程|邮箱|设备|飞书|钉钉|微信|telegram|discord|webhook|slack|wecom|feishu|messaging|(?:^|\W)chat\b/i],
  ['media', 'wave', /语音|音频|视频|图像|图片|播客|字幕|音乐|audio|video|voice|image|music|speech|(?:^|\W)tts\b/i],
  ['maintenance', 'chart', /用量|费用|计费|统计|备份|日志|主题|皮肤|billing|usage|backup|theme|diagnostics/i],
]
function category(row) {
  const find = s => categories.find(([, , pattern]) => pattern.test(s))
  return find(row.label) || find(row.id) || find(row.source) || ['other', 'grid']
}

export function buildSections(rows, groups, tr) {
  const available = new Map()
  const titles = new Map()
  for (const row of rows) {
    if (!row.plugin || available.has(row.id)) continue
    available.set(row.id, row)
    if (!titles.has(row.label)) titles.set(row.label, {count:0, sources:new Set()})
    const title = titles.get(row.label)
    title.count++
    title.sources.add(row.source)
  }
  const sections = new Map()
  for (const [key, zh, en, presets] of groups) {
    const items = []
    sections.set(key, {title:tr(zh,en), terms:zh+' '+en, items})
    for (const [id,glyph,cn,eng,words] of presets) {
      const row = available.get(id)
      if (!row) continue
      items.push({id, glyph, title:row.label, sub:tr(cn,eng), words:[cn,eng,words,id,row.source].join(' ')})
      available.delete(id)
    }
  }
  for (const row of available.values()) {
    const [key,glyph] = category(row)
    const group = sections.get(key)
    const {count,sources} = titles.get(row.label)
    const sub = count > 1 ? (row.source && sources.size === count ? row.source : row.id) : ''
    group.items.push({id:row.id, glyph, title:row.label, sub, words:[row.id,row.source,group.terms].join(' ')})
  }
  return Array.from(sections.values()).filter(group => group.items.length)
}
