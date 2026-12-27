# DSH 工作台

一份安装包提供插件设置、工作区与会话引用、资源选择、消息路由、插话合并和会话音频。适配 DeepSeek Harness 0.4.0-rc.1。

## 安装

从 DSH 的「插件 → 安装第三方插件」粘贴以下 GitHub 地址。仓库内含浏览器构建产物。

```text
https://github.com/jensentsts/dsh-workbench/archive/refs/heads/main.tar.gz
```

重开 DSH，进入「设置 → 插件设置」。可搜索「人设」「仅 @」「恢复连接」「远程设备」等关键词，结果随已加载的插件变化。右上角可恢复各插件的独立入口。

第三方插件通过 DSH 的 `settings.section` 注册设置页后，工作台会自动收纳。比如 Workflow 会进入「工作流与自动化」，中英文名和包名都能搜索。类别未知的页面归入「其他插件」。插件停用或卸载后，页面随 DSH 注销而移除。仅提供命令、工具或独立窗口的插件沿用各自入口。

| 使用场景 | 安装项 |
| --- | --- |
| 会话与工作区、消息路由、插话、播放音频 | DSH 工作台 |
| QQ 群聊和私信 | 工作台 + [QQ 桥接](https://github.com/jensentsts/dsh-qq-bridge) |
| 单独连接远端主机 | [DSH Remote](https://github.com/jensentsts/dsh-remote-plugin) |
| 统一管理 QQ 和远端设备 | 工作台 + QQ 桥接 + Remote |

新安装的消息路由默认关闭。需要收发时，在工作台的消息路由配置中启用 `enabled` 和 `sendEnabled`，再配置 QQ 的 OneBot 连接、绑定和权限。主动续聊独立控制。Remote 单独管理主机授权与密钥。

## 从旧版迁移

先备份桌面配置和会话，在 DSH 完全退出后替换旧的安装项。保留下表中的配置 ID。若用户覆盖层还写着旧包名，同步改成右侧的入口名。每个模块只加载一次。

| 原安装项 | 保留的配置 ID | 新入口 |
| --- | --- | --- |
| dsh-workspace-reference | workspace-reference | dsh-workbench/workspaces |
| @local/dsh-resource-picker | local-resource-picker | dsh-workbench/picker |
| dsh-super-agent-io | independent-super-agent-io | dsh-workbench/router |
| dsh-steer-merge | dsh-steer-merge | dsh-workbench/steering |
| dsh-conversation-audio | independent-conversation-audio | dsh-workbench/audio |

旧版基础扩展需要特定 DSH 内核，气泡界面依赖该扩展，两者留在原仓库。工作台使用 DSH 原生组件。在缺少文件系统别名接口的宿主上，工作区仍可提供补全、资源解析和会话路由，普通文件工具请使用实际路径。

## 模块边界

- `ui/` 负责设置目录和浏览器模块的装配。每个功能按各自的宿主服务加载。
- `modules/workspaces` 解析引用和路由，`modules/picker` 处理选择与预览。
- `modules/router` 管理外部通道、会话投递与回执。QQ 通过公开服务注册，账号逻辑留在 QQ 桥接内。
- `modules/steering` 在插话进入模型前合并处理，保留原始消息。
- `modules/audio` 管理会话音频播放和语音工具。

源码开发使用 Node 24.9 或更高版本。在仓库内运行 `npm install`、`npm run build`，然后提交生成的 `client.js`。发布包使用 DSH 提供的宿主依赖。

[插件目录和版本索引](https://github.com/jensentsts/dsh-independent-plugins) · [MIT License](LICENSE)
