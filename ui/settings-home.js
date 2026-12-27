import { HOME, readSections, buildSections } from './settings-catalog.js';

// Settings navigation is local to the desktop UI. Every panel keeps its own
// native section, form, validation and persistence. No plugin loads another.
export function installPluginSettings(ctx, React) {
  if (!['entries','getVersion','subscribe'].every(method => typeof ctx.slots[method] === 'function')) return;
  const h = React.createElement;
  const QQ = 'qq-bridge-001', REMOTE = 'dsh-remote.devices';
  const SECTION = 'settings.section', PREF = 'dsh.plugin-settings.show-separate.v1';
  const groups = [
    ['devices', '消息与设备', 'Messages & devices', [
      [QQ, 'chat', '连接、群聊与人设', 'Connection, groups & persona', 'qq onebot napcat snow luma 桥接 好友 私信 私聊 机器人'],
      [REMOTE, 'device', '连接电脑、手机与中继', 'Computers, phones & relay', 'remote dshm frp 远程互联 设备 主机'],
      ['independent.super-agent-io.monitor', 'route', '查看消息流向与回执', 'Delivery & receipts', 'sa io super agent 消息路由 回执 监控 渠道'],
      ['wechat', 'chat', '微信连接与消息', 'WeChat connection', '微信 wechat'],
      ['local.resource-picker', 'folder', '预览会话、选择文件', 'Preview chats & files', 'picker 工作区 对话 资源选择 workspace session']
    ]],
    ['automation', '工作流与自动化', 'Workflows & automation', []],
    ['media', '声音与内容', 'Voice & media', [
      ['dsh-voice', 'wave', '语音生成与播放', 'Speech & playback', '语音 声音 朗读 tts voice'],
      ['voice-mode', 'mic', '语音输入与通话', 'Input & calls', '麦克风 语音 聊天 通话 voice call'],
      ['memes', 'smile', '管理表情与图片', 'Stickers & images', '表情包 贴图 meme'],
      ['dsh-bili-eyes', 'video', '视频、分镜与字幕', 'Frames & subtitles', 'b站 哔哩哔哩 bilibili 视频 逐帧 cc 字幕'],
      ['dsh-bubble-conversation', 'chat', '头像和消息外观', 'Chat appearance', '头像 气泡 bubble']
    ]],
    ['maintenance', '用量与维护', 'Usage & maintenance', [
      ['cost-meter', 'chart', '计费与显示', 'Billing & display', '计费 费用 消耗 cost meter'],
      ['cost-meter-usage', 'chart', '查看历史用量', 'Usage history', '统计 消费 用量 缓存 cache token usage'],
      ['subscriptions', 'key', '订阅与服务', 'Subscriptions', '订阅 subscription'],
      ['skin-market', 'grid', '主题和界面外观', 'Themes & appearance', '主题 皮肤 外观 skin theme'],
      ['dsh-plugin', 'grid', '查找和管理插件', 'Find & manage plugins', '插件市场 market 安装 更新']
    ]],
    ['other', '其他插件', 'Other plugins', []]
  ];
  const links = [
    [QQ, 'recoverQQ', '检测并恢复', 'Check connection', '离线 断线 重连 恢复连接 连不上 onebot 启用'],
    [QQ, 'atOnly', '仅 @ 或戳一戳', 'Mentions & pokes', '群聊 触发 仅at 艾特 只在@ 被@回应 只回 提及 仅@回复 仅@触发 只@ 群聊回复 戳一戳'],
    [QQ, 'defaultPersona', '默认人设', 'Default persona', '角色卡 人格 提示词 prompt 性格'],
    [REMOTE, 'client', '远程设备', 'Remote devices', 'remote 客户端 配对 连接 手机 主机'],
    [QQ, 'connection', '连接 QQ', 'Connect QQ', 'onebot 账号 配置 端口 地址 http token napcat snow 认证'],
    [QQ, 'bindings', '聊天绑定', 'Bind chats', '工作区 群聊 私聊 会话 选择对话 绑定 人设'],
    [QQ, 'messages', '回复规则', 'Reply rules', '消息 频率 概率 分条 插话 峰谷 触发 打字 待发箱'],
    [QQ, 'media', '图片与语音', 'Images & voice', '表情包 唱歌 文件 附件 多媒体 tts'],
    [QQ, 'model', '模型与推理', 'Model & effort', '额度 耗尽 欠费 后备 备用 切换 推理强度'],
    [QQ, 'security', '权限与安全', 'Permissions', '主机 授权 访问 网络 安全 白名单 管理员'],
    [QQ, 'schedules', '定时任务', 'Schedules', '提醒 时钟 定时 计划 任务'],
    [QQ, 'tests', '收发测试', 'Send & receive test', '测试 消息 联调'],
    [QQ, 'diagnostics', '连接诊断', 'Diagnostics', '日志 状态 排查 历史记录'],
    [REMOTE, 'server', '接收连接', 'Accept connections', '服务端 授权 信任 监听 端口 远端'],
    [REMOTE, 'mesh', '中继网络', 'Relay network', '互联 中心节点 网络 拓扑 路由 跨设备 mesh']
  ];
  const icons = {
    workflow:'M3 3h6v6H3z M15 15h6v6h-6z M9 6h6q3 0 3 3v3 M15 18H9q-3 0-3-3v-3',
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    chat:'M7 18l-4 3V7q0-4 4-4h10q4 0 4 4v7q0 4-4 4z M8 9h8 M8 13h5',
    device:'M14 17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13q2 0 2 2v1 M10 17v3 M6 20h7 M16 10h6v11h-6z',
    route:'M3 7h17l-4-4 M21 17H4l4 4 M20 7l-4 4 M4 17l4-4',
    folder:'M2 7V5h7l3 3h10v11H2z M2 10h20',
    wave:'M3 10v4 M8 5v14 M13 2v20 M18 7v10 M22 10v4',
    mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4',
    smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 10h.5 M15.5 10h.5 M8 14q4 5 8 0',
    video:'M3 5h18v14H3z M10 9l5 3-5 3z',
    chart:'M4 4v16h17 M9 15v-3 M14 15V5 M19 15V9',
    key:'M13 5a5 5 0 1 1 1 8l-3 3H8v3H5v2H2v-4l9-9q0-2 2-3z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 16l5 5',
    right:'M9 6l6 6-6 6', back:'M20 12H4m7-7-7 7 7 7'
  };
  const icon = (name, size = 17, ref) => h('svg', { ref, width:size, height:size, viewBox:'0 0 24 24',
    fill:'none', stroke:'currentColor', strokeWidth:1.75, strokeLinecap:'round', strokeLinejoin:'round',
    'aria-hidden':true }, h('path', {d:icons[name]}));
  const isZh = () => ctx.locale.getSnapshot().active?.startsWith('zh') ?? true;
  const subscribe = notify => {
    const offSections = ctx.slots.subscribe(SECTION, notify);
    const offLocale = ctx.locale.subscribe(notify);
    return () => { offSections(); offLocale(); };
  };
  const version = () => ctx.slots.getVersion(SECTION) + '/' + ctx.locale.getSnapshot().revision;
  function useRows() {
    const revision = React.useSyncExternalStore(subscribe, version);
    return React.useMemo(() => readSections(ctx.slots.entries(SECTION)), [revision]);
  }

  // The shell owns selection, scrolling, deep links and the active panel.
  // Map only verified native buttons. Leave unknown layouts and extra rows alone.
  const watchers = new Set();
  let separate = false;
  try { separate = localStorage.getItem(PREF) === '1'; } catch { /* session only */ }
  const watch = cb => { watchers.add(cb); return () => watchers.delete(cb); };
  const useSeparate = () => React.useSyncExternalStore(watch, () => separate);
  function toggleSeparate() {
    separate = !separate;
    try { localStorage.setItem(PREF, separate ? '1' : '0'); } catch { /* session only */ }
    watchers.forEach(cb => cb());
  }
  const navMaps = new WeakMap();
  // Windows keeps the desktop grid even in a narrow window. Give its rail a
  // separate row only while this index or one of its members is selected.
  const groupedPanel = '[data-shortcut-modal="settings"]:has(>nav button:is([data-dsh-home],[data-dsh-grouped])[aria-current="true"])';
  const rails = `
    [data-shortcut-modal="settings"] nav button[data-dsh-grouped]:not([aria-current="true"]){display:none!important}
    @media(max-width:685px){
      ${groupedPanel}{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto minmax(0,1fr);grid-template-areas:"title header" "nav nav" "options options"}
      ${groupedPanel}>nav{padding:0 12px 14px}
      ${groupedPanel}>nav>div{flex-direction:row;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}
      ${groupedPanel}>nav>div>button{white-space:nowrap;flex:none}
      ${groupedPanel}>div:last-child{padding:0 14px 16px}
    }
  `;
  function NavIcon() {
    const ref = React.useRef(null), rows = useRows(), expanded = useSeparate();
    const [back, setBack] = React.useState(false);
    React.useLayoutEffect(() => {
      const self = ref.current?.closest('button'), nav = self?.closest('nav');
      const panel = nav?.closest('[data-shortcut-modal="settings"]');
      if (!panel) return;
      const style = nav.ownerDocument.createElement('style');
      style.textContent = rails;
      nav.ownerDocument.head.append(style);
      const map = new Map();
      navMaps.set(panel, map);
      self.setAttribute('data-dsh-home','');
      function reset() {
        for (const button of map.values()) button.removeAttribute('data-dsh-grouped');
        map.clear();
      }
      function revealActive() {
        const rail = self.parentElement;
        if (!rail || rail.scrollWidth <= rail.clientWidth) return;
        const selected = rail.querySelector('button[aria-current="true"]');
        if (selected === self || selected?.hasAttribute('data-dsh-grouped')) {
          selected.scrollIntoView?.({block:'nearest', inline:'nearest'});
        }
      }
      function sync() {
        reset();
        const buttons = Array.from(self.parentElement.children).filter(node => node.tagName === 'BUTTON');
        if (buttons.length !== rows.length || buttons[rows.findIndex(row => row.id === HOME)] !== self) {
          setBack(false);
          return;
        }
        const selected = buttons.find(button => button.getAttribute('aria-current') === 'true');
        const hint = panel.dataset.dshPluginTarget;
        if (hint && selected && rows[buttons.indexOf(selected)].id !== hint.split('/')[0]) delete panel.dataset.dshPluginTarget;
        let inside = false;
        rows.forEach(({id,label,plugin}, i) => {
          const button = buttons[i];
          if (!plugin || button.lastElementChild?.textContent?.trim() !== label || map.has(id)) return;
          map.set(id, button);
          if (!expanded) button.setAttribute('data-dsh-grouped','');
          if (button.getAttribute('aria-current') === 'true') inside = true;
        });
        setBack(!expanded && inside);
        revealActive();
      }
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(nav, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['aria-current']});
      const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(revealActive) : null;
      resize?.observe(nav);
      return () => {
        observer.disconnect(); resize?.disconnect(); reset(); style.remove();
        self.removeAttribute('data-dsh-home'); navMaps.delete(panel);
      };
    }, [rows, expanded]);
    return icon(back ? 'back' : 'grid', 16, ref);
  }

  const sheet = `
    .dsh-home{font:inherit;color:inherit;min-width:0;container-type:inline-size;--line:color-mix(in srgb,currentColor 13%,transparent);--faint:color-mix(in srgb,currentColor 5%,transparent);--accent:var(--dsw-alias-label-link,light-dark(#255ec1,#9ebeff));padding-block-end:12px}
    .dsh-home *{box-sizing:border-box}
    .dsh-home h2,.dsh-home h3,.dsh-home p{margin:0}
    .dsh-home .dh-head,.dsh-home .dh-find,.dsh-home button{display:flex;align-items:center;gap:9px}
    .dsh-home .dh-head{justify-content:space-between;margin-bottom:13px;flex-wrap:wrap}
    .dsh-home h2{font-size:19px;font-weight:650;line-height:1.4}
    .dsh-home button,.dsh-home input{font:inherit;color:inherit;border:0;background:none;min-width:0;margin:0;border-radius:7px;box-shadow:none;padding:0}
    .dsh-home button{cursor:pointer;text-align:start;line-height:1.4}
    .dsh-home button:hover{background:var(--faint)}
    .dsh-home button:focus-visible,.dsh-home .dh-find:focus-within{outline:2px solid var(--accent);outline-offset:1px}
    .dsh-home .dh-pref,.dsh-home .dh-clear{font-size:12px;opacity:.8;padding:5px 7px}
    .dsh-home .dh-find{padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--faint)}
    .dsh-home .dh-find svg{opacity:.62}
    .dsh-home .dh-find input{height:37px;flex:1;outline:none;background:transparent;font-size:14px}
    .dsh-home .dh-find input::placeholder{color:inherit;opacity:.54}
    .dsh-home h3{font-size:12px;line-height:1.5;font-weight:550;opacity:.7;margin-bottom:6px}
    .dsh-home .dh-set{margin-top:15px}
    .dsh-home .dh-set+.dh-set{border-top:1px solid var(--line);padding-top:12px;margin-top:10px}
    .dsh-home .dh-quick{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}
    .dsh-home .dh-quick button{border:1px solid var(--line);padding:6px 10px;font-size:13px;gap:6px;background:color-mix(in srgb,var(--accent) 5%,transparent)}
    .dsh-home .dh-quick button:hover{background:color-mix(in srgb,var(--accent) 13%,transparent)}
    .dsh-home .dh-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 12px}
    .dsh-home .dh-item{width:100%;padding:9px 6px;gap:11px}
    .dsh-home svg{flex-shrink:0}
    .dsh-home .dh-item>svg:first-child,.dsh-home .dh-quick svg{color:var(--accent)}
    .dsh-home .dh-item>svg:last-child{opacity:.42;margin-inline-start:auto}
    .dsh-home .dh-item span{min-width:0;overflow-wrap:anywhere}
    .dsh-home .dh-item strong,.dsh-home .dh-item small{display:block}
    .dsh-home .dh-item strong{font-size:14px;font-weight:550}
    .dsh-home .dh-item small{font-size:12px;opacity:.68;margin-top:2px}
    .dsh-home .dh-empty{opacity:.75;margin:16px 0;line-height:1.65}
    @container(max-width:425px){.dsh-home .dh-grid{grid-template-columns:minmax(0,1fr)}.dsh-home .dh-item{padding:8px 3px}}
  `;
  const compact = s => s.normalize('NFKC').toLowerCase().replace(/[\s·、，.\-_]/gu,'');
  function Home() {
    const rows = useRows(), expanded = useSeparate();
    const root = React.useRef(null), input = React.useRef(null);
    const [query, setQuery] = React.useState('');
    const [miss, setMiss] = React.useState(false);
    const tr = (zh, en) => isZh() ? zh : en;
    const sections = React.useMemo(() => buildSections(rows, groups, tr), [rows]);
    const labels = new Map(sections.flatMap(g => g.items.map(item => [item.id, item.title])));
    function go({id, target}) {
      const panel = root.current?.closest('[data-shortcut-modal="settings"]');
      const button = navMaps.get(panel)?.get(id);
      if (!button?.isConnected) {
        const navigation = ctx.get?.('settingsNavigation');
        if (typeof navigation?.open === 'function' && labels.has(id)) {
          if (target && panel) panel.dataset.dshPluginTarget = id + '/' + target;
          navigation.open({section:id});
          return;
        }
        setMiss(true);
        return;
      }
      // One navigation hint, consumed by the destination. Never execute the control.
      if (target) panel.dataset.dshPluginTarget = id + '/' + target;
      else delete panel.dataset.dshPluginTarget;
      button.click();
      button.focus({preventScroll:true});
      button.scrollIntoView?.({block:'nearest', inline:'nearest'});
    }
    const actions = links.filter(([id]) => labels.has(id)).map(([id,target,zh,en,words]) => ({
      id, target, title:tr(zh,en), glyph:id === QQ ? 'chat' : 'device', sub:labels.get(id),
      words:zh+' '+en+' '+words+' '+(id === QQ ? 'qq' : 'remote')
    }));
    const terms = query.trim().replace(/^(qq|remote)(?=[\u3400-\u9fff@＠])/iu, '$1 ').split(/\s+/u).map(compact).filter(Boolean);
    const searching = terms.length > 0;
    const matches = !searching ? [] : [...actions, ...sections.flatMap(g => g.items)].map(item => {
      const title = compact(item.title), sub = compact(item.sub), words = compact(item.words);
      const scores = terms.map(term => title === term ? 8 : title.includes(term) ? 5 : words.includes(term) ? 3 : sub.includes(term) ? 1 : 0);
      return {item, rank:scores.includes(0) ? 0 : scores.reduce((a,b) => a+b,0)};
    }).filter(v => v.rank).sort((a,b) => b.rank-a.rank).map(v => v.item);
    function reset() { setQuery(''); input.current?.focus(); }
    function list(title, items) {
      return h('section', {key:title, className:'dh-set'}, h('h3', null, title),
        h('div', {className:'dh-grid'}, items.map(item => h('button', {
          type:'button', key:item.id+'/'+(item.target ?? ''), className:'dh-item', onClick:() => go(item)
        }, icon(item.glyph,19), h('span', null, h('strong',null,item.title), item.sub && h('small',null,item.sub)), icon('right',14)))));
    }
    const quick = actions.filter(item => ['recoverQQ','atOnly','defaultPersona','client'].includes(item.target));
    const placeholder = tr('搜索插件或设置项', 'Search plugins and settings');
    return h('section', {className:'dsh-home', ref:root},
      h('style',null,sheet),
      h('div',{className:'dh-head'}, h('h2',null,tr('插件设置','Plugin settings')),
        h('button',{type:'button', className:'dh-pref',onClick:toggleSeparate},
          expanded ? tr('收起独立入口','Group sidebar entries') : tr('显示独立入口','Show separate entries'))),
      h('div',{className:'dh-find'},icon('search',18),
        h('input',{ref:input,value:query,'aria-label':placeholder,
          placeholder:labels.has(QQ) ? tr('搜插件名或设置，如「人设」「仅 @」','Search plugins and settings, e.g. persona, @') : placeholder,
          onChange:event => setQuery(event.target.value), onKeyDown:event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && query) { event.preventDefault(); event.stopPropagation(); reset(); }
            if (event.key === 'Enter' && matches.length) { event.preventDefault(); go(matches[0]); }
          }}),
        query && h('button',{type:'button',className:'dh-clear',onClick:reset},tr('清空','Clear'))),
      miss && h('p',{role:'status',className:'dh-empty'},tr('请在 DSH 设置窗口里打开此项，或点「显示独立入口」。','Open this in Settings or show separate entries.')),
      searching ? matches.length ? list(tr('搜索结果','Results'),matches) :
        h('p',{role:'status',className:'dh-empty'},tr('没有匹配的设置页。可试试插件名，或在「插件」中查看插件提供的功能。','No matching settings page. Try a plugin name, or check its features in Plugins.')) :
        h(React.Fragment,null,
          quick.length > 0 && h('div',{className:'dh-quick'}, quick.map(item =>
            h('button',{type:'button',key:item.target,title:item.sub,onClick:() => go(item)},item.id === REMOTE && icon('device',15),item.title))),
          sections.map(g => list(g.title,g.items))));
  }
  ctx.slots.inject(SECTION, () => ctx.slots.register({
    name:SECTION, id:HOME, order:23, label:() => isZh() ? '插件设置' : 'Plugin settings'
  }, Home));
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name:'settings.section.icon', id:HOME
  }, NavIcon));
}
