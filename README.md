# Bunker 13 · 塔科夫军械轮盘

非官方玩家自制工具，面向好友组排开黑。抽一套塔科夫真实配装 + 一张挑战卡；失败后抽罚单。

## 宣传视频

- 浅色版（当前 UI 风格，推荐）：[Bunker13-promo-light-1080p.mp4](./Bunker13-promo-light-1080p.mp4)（1920×1080 / 30 fps / 52.8 秒，含原创配乐与音效）
- 浅色版封面：[Bunker13-promo-light-cover.jpg](./Bunker13-promo-light-cover.jpg)
- 旧暗色版：[Bunker13-promo-1080p.mp4](./Bunker13-promo-1080p.mp4) / 封面：[Bunker13-promo-cover.jpg](./Bunker13-promo-cover.jpg)
- 风格：浅色版匹配当前浅色蓝白档案 UI——白卡片、圆角、蓝色主操作、衬线大字和浅蓝 HUD；旧版保留暗场琥珀视觉。
- 配乐为原创合成器 / 鼓组 / 音效，不含参考视频音频或外部采样；制作源码在 `promo/`。

> 与 Battlestate Games 无关；不商用。物品名称、描述与原版图标来自 Escape from Tarkov（通过 tarkov.dev 数据接口获取）。

## 内容

- **483 件真实塔科夫物品**：主武器、副武器、头盔、防弹衣、普通胸挂、插板胸挂、背包、耳机，共 8 个物品池。
- **17 份行动档案**：16 份原创风格 + **雷霆配装**（高价突击步枪 + 2 级防弹衣，45% 概率不戴头盔）。
- **36 张挑战卡**：24 常规 + 12 隐藏；隐藏挑战触发概率约 12%。
- **护甲规则**：普通胸挂可与防弹衣共存；插板胸挂会替代防弹衣位，二者不同时出现。
- **失败罚单**：常规挑战失败抽 1 张，隐藏挑战失败抽 2 张（不重复）；含下一局罚单与当局 **OBD 针剂**（Obdolbos 原版）。
- **耳机兼容**：抽卡时按当前游戏物品数据自动匹配头盔与耳机（`ConflictingItems` 双向冲突 + 耳机槽屏蔽 + 头盔挂载槽）。全防护头盔只会配 TEP-300 / ProFlex 等耳塞式耳机；**TW EXFIL 系列只适配 EXFIL 头盔，RAC 只适配 FAST MT / LZSh / TK Fast MT**；安全帽等屏蔽耳机槽的头盔显示“无法佩戴”。兼容表生成脚本：`node scripts/build-compat.mjs`，原始数据来自 `json.tarkov.dev/regular/items`。
- **分享**：配装码、导入配装码 / 链接、分享海报 PNG（海报图标内嵌，离线也能导出）。
- **物品详情**：点击结果里的物品查看中文名、英文名、类别、护甲等级、重量、中文简介，以及 eftarkov 中文资料链接。
- **操作音效**：拉杆、滚轮、揭晓、隐藏挑战提示音；右上角一键静音并记住设置。没有 BGM、没有旁白。
- 配装不再抽取医疗品；医疗品只会作为部分挑战/罚单（OBD 针剂）的文字条款出现。
- **自适应**：桌面浏览器、手机浏览器和 Windows 桌面端。
- **界面**：浅色蓝白档案 / 仪表盘风格（slate 底、白卡片、蓝色主操作、衬线标题），保留雷达 HUD 与粘性顶栏；海报导出仍是暗色琥珀视觉，宣传片已同步浅色版。部分组件参考了 [Uiverse Galaxy](https://github.com/uiverse-io/galaxy)（MIT），详见 `CREDITS.md`。
- 界面做了一轮 AI 审美检查：参考 Taste Skill 的排版/层次原则，并用 Impeccable 检测器清掉了侧边条、彩色辉光阴影、重复条纹等通用 AI 页面痕迹。
- 设计系统精修：参考 EduAIGuard 的令牌、组件状态和指标卡层级，补了语义 token、粘性顶栏、衬线标题/档案头、指标卡、跳过导航、键盘焦点环、`aria-pressed` / `aria-busy` / `aria-live`。

## 运行

### 网页版

GitHub Pages（推荐，长期地址）：

**https://lyr1c-666.github.io/Bunker13/**

BrewPage 镜像（免费托管有效期至 2027-01-24）：**https://yxdqaivtx9.brewpage.app/**

在线版是 224px 内嵌图标的单文件页面，适合手机/分享；本地 `dist/` 仍保留 512px 清晰图标。

离线单文件包在 [Releases](https://github.com/Lyr1c-666/Bunker13/releases/latest) 的 `Bunker13-1.0.0-web.zip`。

直接双击 `dist/index.html` 即可使用（单文件 HTML，物品图片在 `dist/items/`，请保持整个 `dist` 文件夹完整）。

GitHub Pages 从 `gh-pages` 分支发布；`main` 只保存源码和文档。重新构建网页后，把 `dist-online/index.html` 和 `favicon.svg` 更新到 `gh-pages` 分支即可更新线上版本。

分享链接仅在 `http(s)` 网站模式下出现；本地 `file://` 打开时用配装码手动分享。

### Windows 桌面版

从 [最新 Release](https://github.com/Lyr1c-666/Bunker13/releases/latest) 下载 `Bunker13-1.0.0-portable.exe` 后双击。便携版，无需安装、无需 Node。

- 程序未代码签名，首次运行可能在 Windows SmartScreen 弹“Windows 已保护你的电脑”：点 **更多信息 → 仍要运行**。
- 桌面版不依赖网站，可离线使用。

## 开发 / 构建

需要 Node.js 20+ 和 pnpm（本项目使用 Node 24）。

```powershell
pnpm install
pnpm test
pnpm build          # 生成 dist/index.html（单文件）和 dist/items
pnpm desktop:pack   # 生成 release/Bunker13-1.0.0-portable.exe
node scripts/build-compat.mjs  # 需要时重新抓取头盔/耳机兼容表
```

数据来源：

- 物品：`https://json.tarkov.dev/regular/items`、`items_zh`、`items_en`
- 物品渲染图：`https://assets.tarkov.dev/...-512.webp`；武器/副武器使用默认游戏预设（`properties.default`）的完整枪渲染图，避免基础物品只有机匣。
- 海报使用 64px 原版图标内嵌为 data URL，避免 `file://` 下 canvas 被污染导致无法导出。

如果开发时遇到 `ELECTRON_RUN_AS_NODE=1` 环境变量，需要在运行 Electron 前移除它。Windows 沙箱里如果 Electron 因文件低完整性标签崩溃，可对 `node_modules/electron/dist` 执行 `icacls ... /setintegritylevel (OI)(CI)M /T`。

## 数据与已知限制

- 原版图标全部来自 tarkov.dev，未重绘；全量 512px 图标约 65MB，页面使用 `loading="lazy"` 按需加载。
- `eftarkov.com` 链接按塔科夫物品 ID 拼接为 `https://www.eftarkov.com/item/<物品ID>`；开发环境无法访问该站，实际以用户网络为准。如果路径不对，可改为该站主页或调整地址。
- 挑战是否完成、罚单是否执行全靠好友自觉；程序不监听语音、不读取游戏。
- 只有当前一次结果与结算，不做战绩、历史、排行榜、房间、账号等。
- 罚单池里的“换枪 / 加试 / 雷霆配装”等下一局罚单以文字条款呈现，需要玩家手动执行；OBD 是当局条款，若结算发生在战局结束后则自行按下一条规则执行。

## 免责声明

这是非商业、非官方的同人工具。Escape from Tarkov 及相关物品、图标、名称的版权归 Battlestate Games 所有。若公开传播，请保留非官方说明；如权利方要求，应下架或替换素材。
