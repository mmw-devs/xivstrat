# M5 交互扩展进展记录

本记录对应计划 M5 的当前进度：站点侧基础设施与第一批站点级模块已完成。根据 D10（2026-12-18 确认），百科引用标记与交互模块挂载改为由站点统一识别内容后自动生成，不纳入攻略 JSON 规范；上游 issue #84、#85 已关闭，后续接入改为站点侧规则实现，不再等待上游格式字段。

## 已完成

- 在新站仓库 `xivstrat-site` 新增 `docs/interaction-contract.md`，定义交互模块注册表、挂载声明、节点/素材引用、阅读设置与百科悬停提示契约；契约同时界定了游戏素材目录（事实与图标）、百科词条（解释）和攻略内容包（副本说明）的边界。
- 站点侧百科引用自动识别已实现：`xivstrat-site/src/enhance.ts` 按编译后百科词条的标题与别名匹配正文文本，生成站点内部的 `data-encyclopedia-ref` 标记；`src/enhancement-config.ts` 提供最短词长、单字词放行、停用词和重复词消歧配置。构建在提供 `--encyclopedia` 时加载并校验百科数据，输出 `encyclopedia-stats.json`，并检查生成页面里的每个百科引用都能在提供的数据中解析；没有提供百科数据时不生成标记、不复制数据。M11S 实测 114 个词条、113 个可用词先生成 165 处引用（重复词 8 个、过短词 1 个跳过，停用 0 个），词表与配置可在站点侧调整。
- 实现客户端运行时 `src/client/`：
  - `interaction-registry.ts`：模块注册、站点级挂载与内容级挂载声明（`before`/`after`/`prepend`/`append`/`replace`），包含错误定位、销毁清理与 `host` 容器约定；
  - `reading-settings.ts`：主题（跟随系统/浅色/深色）与字号（标准/大），写入 `localStorage` 的 `xivstrat:reading-settings`，应用到 `data-theme` 与 `data-font-scale`；
  - `encyclopedia-tooltip.ts`：只启用悬停入口（`mouseenter`/`mouseleave`），读取编译后的百科词条数据，展示标题、别名、正文与相关词条；键盘/触摸入口通过 `triggers` 预留；未解析词条不展示提示；
  - `site.ts`：按页面情况挂载阅读设置与百科提示，支持页面卸载清理。
- 渲染器页头加入阅读设置控件与 `/scripts/site.ts` 模块脚本；构建复制 `src/client` 为 `/scripts/`，并支持 `--encyclopedia` 复制编译后的百科数据为 `/encyclopedia.json`。
- 样式增加显式主题与字号选择器、页头控件样式及百科提示浮层样式；继续通过站点主题变量区分内容包样式。
- 站点侧交互自动识别已实现首版：`xivstrat-site/src/interactions.ts` 按站点规则分析内容包与正文 HTML，生成 `field-diagram`、`collapsible`、`timeline` 模块声明，不向内容包 JSON 写字段；`src/interaction-config.ts` 可配置媒体行 `minFigures`、`maxFigures`、场地示意图素材 ID/图注词、折叠最小字符数和时间轴模式。连续 `figure` 在两图以上时包装为 `strategy-media-row`（D11）；超过 `maxFigures`（默认 3）的连续图片按均衡块切分（6→3+3、7→3+2+2、4→2+2），避免把相邻旧行合并成过宽的一行。M11S 实测生成 1 条 `field-diagram` 声明（`waymark`，目标 `m11s-preparation`）、16 个媒体行包裹 37 张图，另有 8 张单图保持原样；折叠默认阈值 600 字，M11S 当前没有触发；时间轴默认关闭，启用时只生成占位挂载点。构建把声明以 `interaction-data` 嵌入页面并写出 `interaction-stats.json`；客户端 `site.ts` 读取声明挂载模块并注入 `resolveAsset`。
- 性能与可访问性预算、发布自动化已实现：
  - `xivstrat-site/src/budget-config.ts` 定义发布预算（构建耗时、首页/副本页 HTML、CSS、JS、素材大小、外部阻塞资源、静态可访问性要求）；
  - `src/budget.ts` 收集构建指标并执行静态可访问性审计（`lang`、标题/描述、唯一 `h1`、标题层级、唯一 `id`、页内锚点、图片 `alt`、`iframe title`、`nav aria-label`、地标与跳到正文、`:focus-visible`、`prefers-reduced-motion`）；脚手架阶段仍使用“机制示意图”的 `alt` 仅报告不阻断；
  - `scripts/check-budget.ts` 构建到临时目录并检查预算；M11S 实测构建 30–45 ms、页面 47,337 B/gzip 9,328 B、CSS 15,777 B/gzip 4,052 B、JS 23,649 B/gzip 8,462 B、素材 11,143,824 B，0 违规、1 提醒（25 张兜底 `alt`）；
  - `scripts/release.ts` 串联构建、预算检查、在线外链检查、`release-manifest.json`、`tar.gz` 与 `.sha256`，失败默认阻断；实测发布包 22,262,505 B，外链 13 个全部通过；
  - `xivstrat-site/docs/ci-release-draft.yml` 是尚未启用的 CI/发布流水线草案，包含工作区依赖安装、百科数据生成、测试、预算/外链检查与产物上传，部署步骤待目标确定后补充。
- 测试：`xivstrat-site` 45 个测试全部通过，覆盖注册表校验/挂载/销毁与 replace 回滚、阅读设置解析与本地存储应用、百科索引与提示内容/仅悬停触发/销毁、客户端脚本复制与可选百科数据复制，词表匹配、重复词消歧、停用词、单字词放行、最长匹配、跳过标签、引用统计与构建期未解析引用阻断，连续图片分组、场地示意图识别、折叠/时间轴声明和内容交互模块生命周期，以及预算静态审计/超限阻断和发布包/清单/外链失败处理。
- 阶段拆页与旧版视觉回归（提交 `e0c3313`）：副本页按内容包结构 ID 中的阶段编号拆成 `/07/m11s/p1/`、`/07/m11s/p2/`，`/07/m11s/` 只保留跳转；页头恢复旧版三栏结构（站名、黄色副本名与阶段标签、阅读设置），正文与右侧“阶段跳转 / 机制跳转”目录并排，阶段与机制只从当前页正文与 JSON 节点标题生成；主题色对齐旧站（浅/深色 `oklch` 变量）、恢复说明/机制/解法虚线卡片与压在边框上的标签，首页仍由站点目录渲染。站点测试 45 个全部通过，M11S 构建通过，预算检查 0 违规（25 个兜底 alt 仍为提醒），页面为 P1 26,580 B/gzip 6,327 B、P2 18,036 B/gzip 4,836 B，构建 23.8 ms。预览：<http://127.0.0.1:4173/07/m11s/p1/>、<http://127.0.0.1:4173/07/m11s/p2/>。
- TypeScript 迁移与旧版壳层/样式恢复（提交 `13c5cc1`）：`xivstrat-site` 全部脚本迁移为 TypeScript，采用与上游 `mmw-review-system` 一致的 npm、Node ≥24、`tsc` strict、`tsx` 与 `esbuild` 环境（`npm run typecheck` 0 错误，45 个测试通过）；客户端由 esbuild 打包成单个 `scripts/site.js`，构建时压缩站点与内容包 CSS。页面补回旧版三栏页头（Logo 三态、黄色副本标题、阶段标签、GitHub/战术板/B 站/账户图标链接与深浅色切换）、左下角“页面设置”对话框、右侧带边框阴影内边距的目录卡片与无机制时的“待更新”、无背景章节标签、`ml-64` 正文偏移和阶段底部分页。最新实测：首页 13,447 B/gzip 3,574 B，P1 44,667 B/gzip 10,465 B，P2 34,834 B/gzip 8,923 B，CSS 19,046 B/gzip 4,327 B，JS 24,045 B/gzip 6,214 B，构建约 37.8 ms，预算 0 违规（25 个兜底 alt 仍为提醒）。
- 页面标签与旧版章节卡片视觉已补回：副本页按节点/字段类型显示“说明 / 机制 / 解法”标签，采用旧版虚线边框卡片和标签压在边框左上角的样式；机制前保留分隔线，解法组以“解法”卡片承载多个解法；M11S 内容包恢复 `introduction` 中的“MMW文档链接：腾讯文档”，`docLink` 字段继续保留，站点在正文已有 `introduction` 时不重复生成“查看文档”按钮。
- 已提交并推送 `xivstrat-site` 提交 `2f749da`（`feat: add reading settings and encyclopedia tooltip foundation`）。
- 上游 issue #84（攻略 JSON 显式百科引用标记）与 #85（攻略 JSON 交互模块挂载声明）已按 D10 关闭，不在攻略 JSON 规范中增加字段；`xivstrat-site` 提交 `b6e8c7f` 更新了交互契约与代码注释，明确百科引用与交互挂载由站点自动识别生成。
- 站点自动识别与 D11 图片行提交为 `8089193`；预算、静态可访问性、发布脚本与 CI/发布草案提交为 `44667de`。
- 内容作者工作流、维护/排障/迁移手册与计划关闭报告：见 `author-workflow.md`、`maintenance-and-troubleshooting.md`、`plan-closing-report.md`。

## 待站点侧实现的部分

- **站点侧百科引用自动生成**：已完成首版，规则与阈值见 `xivstrat-site/docs/interaction-contract.md` 第 6 节；后续按 M11S 实际阅读效果调整 `src/enhancement-config.ts` 的停用词与消歧表。
- **站点侧交互自动识别（替代等待 #85）**：首版已完成，规则与配置见 `xivstrat-site/docs/interaction-contract.md` 第 3 节；连续图片行、场地示意图、折叠块与时间轴占位已接入。后续按真实内容补充样式与识别规则细节（例如更复杂的图片组/折叠区域），时间轴仍只预留接口/挂载点。
- **M11S 验收与作者输入**：25 个兜底 `alt`“机制示意图”需要作者补充；M11S 转换差异与作者确认、M4 验收/发布回滚记录仍待处理。

## 复现命令（xivstrat-site）

```bash
node --test test/
node src/build.ts --site site --content ../../content --out dist \
  --encyclopedia ../../packages/encyclopedia/dist/encyclopedia.json
npm run check:links -- --site site --content ../../content
npm run check:budget -- --site site --content ../../content \
  --encyclopedia ../../packages/encyclopedia/dist/encyclopedia.json
npm run release -- --site site --content ../../content --out dist \
  --encyclopedia ../../packages/encyclopedia/dist/encyclopedia.json \
  --artifact ../../dist/xivstrat-site.tar.gz
```

## 下一步

1. 在 `xivstrat-site` 继续调整百科自动引用词表与停用词配置，按 M11S 实际阅读效果检查自动引用密度与误伤。
2. 在 `xivstrat-site` 回归站点侧交互自动识别与阅读模块的实际页面效果，补齐样式与规则测试；时间轴仅接口/挂载点。
3. 图片行容器 #83 已按 D11 关闭，连续 `figure` 的站点侧图片行/分组已实现；M11S 25 个兜底 alt 与 M4 验收/发布记录继续待作者/验收处理。
4. 剩余人工项：真实浏览器中的键盘 Tab 顺序、200% 缩放、对比度与 LCP 检查（自动 Chromium 视觉/交互回归与 CLS 测量已完成），M4 作者验收与 25 个 `alt` 清零，CI 草案启用与部署目标确定。

## 旧站技术栈迁移进展（2026-12-18）

- 用户决定：新站改用旧站的 Astro + Vue/React + Tailwind 技术栈，但保留 SSOT 数据边界；页面壳层、样式、设置、公共组件直接复用旧站实现，不再维护基于字符串拼接的自定义页面壳层。
- 已完成：`xivstrat-site` 引入 Astro 6.1.5 / Vue 3.5.32 / React 19.2.5 / Tailwind 4.2.2 / reka-ui / shadcn-vue / nanostores 等旧站依赖；新增 `astro.config.mts`、`src/pages/index.astro`、`src/pages/[...slug].astro`、`src/pages/07/m11s/index.astro`、`Layout.astro`、`DutyStratLayout.astro`、`PhaseContent.astro`；从旧站复制 `global.css`、`Span`/`Skill`/`T`/`P`/`ListDot`/`Quote`/`ImgRow` 等排版组件、`StratHeader`/`StratAside`/`StratSettings`/`FooterPagination`/`LinkIcons`/`Footer`/`Logo*`/`CosImage`、`section/*` 组件、stores/theme、设置对话框与 SVG 资源；`npm run build` 已生成首页与 M11S p1/p2 共 4 个静态页面，`npm run typecheck` 通过，旧 45 个测试通过。
- 迁移客户端：新增 `src/client/migrated.ts`，在 Astro 壳层加载，继续挂载百科悬停提示与内容交互自动识别模块（`interaction-data` 嵌入页面）；后续阶段/阅读设置交互由旧站 `StratAside`/`StratSettings` 接管。
- 已收敛（提交 `8a66823`）：删除旧 `src/build.ts`/`render.ts`/`shell.ts` 与旧客户端入口；新增 `scripts/astro-build.ts`、`scripts/check-generated.ts`，构建/预算/发布/测试全部面向 Astro `dist/`；内容包 `guide.css` 与站点 `guide-legacy.css` 去除重复定义，tokens 与旧站视觉由内容包样式负责；站点目录改用 `site/scope.json`，`route` 与内容显示名校验加入；阶段标签统一读取内容节点标题，`docLink` 统一生成一次；41 个测试全部通过，真实 M11S 预算通过（0 违规，2 个兜底 alt 提醒）。
- 图片样式与旧站组件清理（站点仓库提交 `d764b53`）：修复 `DutyStratLayout` 未向 `Layout` 转发 `head` 插槽导致内容包 `guide.css` 未注入的问题；`.guide-figure` 宽度上限对齐旧站 `max-w-90/100/120/150`（22.5/25/30/37.5rem），图片改为自适应宽度，连续图片行恢复旧站单行不换行收缩（`gap: 1rem`、子项 `min-width: 0`）；删除未使用的旧组件（ListDot/StratLink/ImgGrid/ImgRow/ImgWrapper/P/Quote）、旧模块样式副本、未用 SVG 及 React/pixi.js 依赖；修复 duty `introduction`/`preparation` 缺少 DOM id 导致 field-diagram 挂载失败（`PhaseContent.astro` 增加 `m11s-preparation` 等目标 id，集成测试校验所有交互声明目标存在）；站点测试 41 个通过（含内容样式注入、图片宽度与交互目标断言），预算 0 违规、2 条兜底 alt 提醒。
- 自动浏览器回归与主题/设置修复（2026-12-18）：`Layout.astro` 增加本地 favicon 与首屏内联主题脚本（读取 `localStorage.theme`，默认深色）；`src/stores/theme.ts` 移除 View Transition，改为同步切换 `html.dark`；`DutyStratLayout.astro` 订阅 `$stratSettings`，恢复旧站简洁/标准、默认/解法/伤害/攻击与伤害格式行为。预览环境 headless Chromium（1440×1000、减弱动效）自动回归通过：P1 27 张图片（8 个不换行媒体行，CLS 0）、P2 18 张图片全部加载，图片尺寸与旧站一致；设置、主题、侧栏、百科悬停、场地示意图展开均正常，无控制台/页面/网络错误。
- 图片尺寸稳定（2026-12-18）：内容包 `guide.css` 移除图片 `width: auto`，站点从 PNG/GIF/WebP 文件头读取原始宽高并写入 `<img width height>`，使懒加载图片加载前即占据正确空间；`.guide-figure` 宽度上限已对齐旧站 `max-w-90/100/120/150`（22.5/25/30/37.5rem），连续图片行按 D11 自动分组并单行不换行收缩。
- 站点修复与复核：`scripts/check-generated.ts` 默认读取构建产物或 `XIVSTRAT_ENCYCLOPEDIA_DATA`/`ENCYCLOPEDIA_DATA`，`npm run check:generated` 通过（4 页面、45 素材）；`npm test` 41 个测试串行通过；`npm run typecheck` 0 错误；外链 13 个全部通过；预算检查 0 违规、2 个兜底 alt 提醒（构建 5,752.9 ms；首页 27,615 B/gzip 7,036 B；P1 80,473 B/gzip 16,390 B；P2 63,097 B/gzip 14,665 B；CSS 57,049 B/gzip 10,961 B；JS 386,400 B/gzip 129,764 B）。
- 尚未完成：真实浏览器人工键盘 Tab 顺序、200% 缩放、对比度与 LCP 检查；M11S 25 个兜底 `alt` 与作者验收；CI 启用与部署目标。

## SSOT 二次收尾（2026-12-18）

- `xivstrat-site` 删除旧自研渲染器遗留的阅读设置重复实现（`reading-settings-schema.ts`、`client/reading-settings.ts` 及其导出/测试），页面设置沿用旧站 `StratSettings.vue` 与 `$stratSettings`，主题沿用 `theme` store 与 `Layout.astro` 内联初始化。
- 站点目录：重构副本不再保存 `displayName`，显示名由内容包 `duty.short ?? duty.name` 派生；旧站外链条目保留 `displayName`。删除 `site/scope.json`，重构/旧站范围由条目 `kind` 唯一决定，目录校验同步移除范围双写检查。
- 百科数据新鲜度：站点同步/生成检查会调用百科包 `scripts/build-data.ts --check` 并比较站点实际使用的百科文件与最新生成结果，过期数据阻断构建；新增对应测试。
- 验证：站点 `npm test` 42 项通过、`npm run typecheck` 0 错误、`npm run build` 4 页面成功、`npm run check:generated` 通过（4 页面、45 素材）、外链 13 个通过、预算 0 违规 2 提醒（构建 6,350.6 ms）；页面视觉与交互不变。

## 百科悬停锁定与维护说明（2026-12-18）

- 站点提示框右下角新增环形进度条，悬停时在 400 ms 内从空环走到满环，进度由站点 CSS 变量 `--encyclopedia-pin-duration` 控制；提示框隐藏时一起隐藏。
- 站点提示模块 `xivstrat-site/src/modules/encyclopedia/client/encyclopedia-tooltip.ts` 已支持悬停锁定：悬停触发元素立即显示提示，持续 400 ms 后锁定（`data-pinned="true"`），之后鼠标可移入提示框；提示框内行内引用与相关词条带 `data-encyclopedia-ref`，可继续悬停展开子级提示。锁定后离开触发元素及全部子级提示 120 ms 后关闭，未锁定离开立即关闭。
- 样式 `xivstrat-site/src/styles/guide-legacy.css` 调整提示框 pointer-events 与引用标记样式；`xivstrat-site/test/client.test.ts` 覆盖锁定、子级提示与销毁清理。
- 维护百科：修改 `packages/encyclopedia/src/data/authored-entries.json`（手工词条/概念，推荐用本地图形化编辑器 `node packages/encyclopedia/editor/server.ts` 或 `pnpm encyclopedia:editor`，默认 `http://127.0.0.1:4310`）或 `@xivstrat/game-assets`（事实与素材）后，在仓库根目录运行 `node packages/encyclopedia/scripts/check.ts`、`node packages/encyclopedia/scripts/build-data.ts` 生成 `packages/encyclopedia/dist/encyclopedia.json`（可选 `build-preview.ts` 生成浏览页）；站点构建会校验生成数据与源一致，不一致即阻断。`dist/` 与 `encyclopedia.html` 不入库，不手改。站点自动按词条标题/别名匹配攻略正文；重复词在 `xivstrat-site/src/modules/encyclopedia/enhancement-config.ts` 的 `termOverrides` 消歧，停用词用 `stopWords`，单字词用 `allowedShortTerms` 放行。
- 验证：站点 typecheck 0 错误、42 个测试通过、构建 4 页面、`check:generated` 4 页面/45 素材通过、外链 13 个通过、预算 0 违规 2 个兜底 alt 提醒（构建 5,489.3 ms；P1 81,159 B/gzip 16,602 B，P2 63,783 B/gzip 14,876 B，JS 388,762 B/gzip 130,596 B）。
