# XivStrat 项目构成说明

这套代码产出的是一个静态攻略站：每个副本的每个阶段对应一个 Astro 页面文件，页面由一组通用文章组件拼成，Astro 在构建时把它们渲染成 HTML。浏览器打开页面后，侧边目录、设置面板、折叠块、图标悬浮提示等交互部分以 Vue 或 React 的「岛」（只有这块区域会单独加载并激活的组件）运行；用户偏好存在浏览器本地存储里，页面内脚本根据偏好增删 DOM 的 CSS class 来切换显示方式。场地示意图由浏览器中的 PixiJS 画布渲染，图片素材从外部对象存储（下文按环境变量名称为 COS，`https://cos.xivstrat.cn`）加载。账号相关页面只包含前端表单，登录、注册、重置密码的请求发往外部认证服务（`https://elysia.xivstrat.cn`）。

## 1. 技术栈与运行入口

| 项 | 内容 |
| --- | --- |
| 构建框架 | Astro 6（`astro.config.mts`），同时集成 Vue 和 React |
| 页面内交互 | Vue 3（侧边栏、设置、折叠、Buff 提示）与 React 19（账号页面、shadcn 风格的界面组件）并存的岛 |
| 样式 | TailwindCSS 4（`@tailwindcss/vite`），主题变量在 `src/styles/global.css` |
| 图形渲染 | PixiJS 8 + `pixi-filters`，以浏览器自定义元素 `strat-board` 挂载画布 |
| 全局状态 | nanostores（`src/stores`），使用 `@nanostores/persistent` 持久化到 localStorage |
| 认证 | better-auth 浏览器客户端，三套包装（通用 / React / Vue），统一带中文语言包 |
| 校验 | zod 4（账号表单、时间字符串解析） |
| 部署 | EdgeOne Pages 适配器 `@edgeone/astro`；响应头 CSP 配置在 `edgeone.json` |
| 质量工具 | Biome（格式化与 lint，CI 跑 `biome ci`）；lefthook 在提交前执行 Biome |
| 运行时 | Node >= 24，pnpm 10 |

常用命令（`package.json`）：

- `pnpm dev` / `pnpm build` / `pnpm preview`
- `pnpm build` 之前会自动执行 `astro check`（`prebuild` 脚本）
- `pnpm lint`、`pnpm lint:fix`、`pnpm format`

## 2. 顶层目录职责

| 目录/文件 | 职责 |
| --- | --- |
| `src/pages/` | 文件路由。首页、关于、账户、重置密码、404，以及 `07/<副本代号>/` 下每个副本的阶段页面 |
| `src/layouts/` | 页面骨架：全局 HTML 外壳 `Layout`，副本页公共外壳 `DutyLayout`，副本首页 `DutyHomeLayout`，正文页 `DutyStratLayout`，账号页 `AuthLayout` |
| `src/components/` | 共享展示组件。`section/` 是文章行组件，`buff/` 是具体减益图标，`action/` 是技能图标，`navigator/` 是全站导航，`typography/` 是排版小件，`shadcn-vue/` 与 `shadcn-react/` 是两套界面原语 |
| `src/data/` | Astro 内容集合的 JSON 数据与类型：`duties/07/*.json` 记录副本信息、阶段与机制锚点；`dutyGroups.json` 按版本分组副本；`developers/`、`dev-groups/` 是成员与团队信息 |
| `src/lib/` | 类型和纯函数：职业与职能定义（`job.ts`、`role.ts`）、文字配色枚举（`variant.ts`）、时间解析与格式化、`cn` 类名合并、`splitDamage` 等 |
| `src/stores/` | 三个全局 store：主题 `theme.ts`、攻略阅读设置 `stratSettings.ts`、Pixi 画布实例表 `stratBoards.ts` |
| `src/hooks/` | Vue 或组件里复用的逻辑：目录滚动高亮 `anchor.ts`、主题订阅 `useTheme.ts`、场地标点加载 `waymark.ts` |
| `src/pixi/` | PixiJS 图形类与工具：图标/组合图标、职能图标、标点、缩放换算；`manifest.json` 描述从 COS 加载的资源包 |
| `src/auth/` | better-auth 客户端包装、会话与用户类型、zod 表单校验规则 |
| `src/svg/` | 直接引入为组件的 SVG 图标（通过 `vite-svg-loader`） |
| `src/styles/` | 全局 CSS 与设计令牌 |
| `src/public_scripts/` | 页面渲染前设置明暗主题的小脚本，避免切换时闪白 |
| `docs/` | 项目文档（本文件） |

## 3. 路由与页面骨架

路由完全由 `src/pages` 的文件路径决定：

- `/` 首页：`index.astro` 读取 `dutyGroups`，倒序展示各版本分组的副本卡片（`DutyGroup` → `DutyCard`）。
- `/about` 关于页：读取 `developers`，按拼音排序展示成员卡片。
- `/dashboard` 账户页、`/reset-password` 重置密码页：壳是 `AuthLayout`，内容用 `client:only="react"` 加载 React 组件。
- `404.astro`。
- `/07/<副本>/` 副本首页（多数副本有，`index.astro`），以及 `/07/<副本>/p1`、`p2`……正文页。每个副本阶段页是独立 `.astro` 文件，而非统一动态模板；当前整个 `src/pages` 下有 409 个 `.astro` 文件。

副本页的布局嵌套链：

```
Layout（全局 HTML、导航、Toaster、全局样式）
└── DutyLayout（按 dutyId 从 duties 集合读取信息，渲染 StratHeader 顶栏；决定任务标题与阶段后缀）
    ├── DutyHomeLayout（副本首页：正文 + 右侧 StratHomeAside 目录 + 上下篇）
    └── DutyStratLayout（阶段正文：左侧正文 + 右侧 StratAside 机制目录 + StratSettings 设置入口）
```

`Layout` 还会在构建时根据 `dutyGroups` 和每个任务的 `navigationInfo`、`phases` 拼出全站导航树，交给 `navigator/Navigation.vue` 浮动菜单使用。

## 4. 内容数据的组织方式

内容集合由 `src/content.config.ts` 定义，共四个：

1. **`duties`**：从 `src/data/duties/**/[^_]*.json` 加载。每个 JSON 描述一个副本：`name`、`type`（raid/ultimate/trial）、`title`、`description`、`banner`、`date`、`href`、`status`（upcoming/live/new/done）、`indexAvailable`、可选 `spoilerFree` 与名称、文档/视频链接，以及 `phases` 数组。每个阶段有 `href`、`title`、`subtitle`、`name` 和 `mechanics` 数组；每个机制只含锚点 `href`（如 `#color-riot`）与显示名。这些锚点同时驱动顶栏阶段导航和正文右侧的机制目录（`StratAside`）。
2. **`dutyGroups`**：`src/data/dutyGroups.json`，把副本按版本（如 Patch 7.2、7.3、7.4）分组，并引用 duties。
3. **`developers`**：`src/data/developers/**/*.json`，成员信息（姓名、游戏名、头像、链接）。
4. **`devGroups`**：`src/data/dev-groups/**/*.json`，协作团队信息与图标。

每个副本页面目录内部采用一致的约定（以 `src/pages/07/m6s/` 为例）：

| 子目录/文件 | 作用 |
| --- | --- |
| `index.astro` | 副本首页：小抄速览、场地标点、宏、简易时间轴、参考资料、鸣谢 |
| `p1.astro` … | 每个阶段一个页面，按时间顺序把事件行、攻击行、机制块排成文章 |
| `_mechanics/*.astro` | 单个机制的完整说明（机制 / 解法 / 说明块） |
| `_components/*.astro` | 该副本专用的行内小部件：技能读条、怪物名、状态图标、角色动作等（多数只是拼装共享组件或图片） |
| `_data/` | 该副本的宏文本、参考资料列表、鸣谢名单，以及少数原始日志 |
| `_translations/` | 机制名等文案的多语言表，通常 `cn.ts` 为默认导出，另有 `en.ts` |
| `_stores/` | 少数副本专用状态，如 `07/m5s` 里随机打乱职能顺序的 nanostores |

Astro 的下划线目录不会被当成路由，所以 `_mechanics`、`_components` 等只是被阶段页面 import 的普通组件文件。

## 5. 文章组件体系

正文不是 Markdown 渲染，而是手写 Astro 组件树。共享的行组件位于 `src/components/section/`：

| 组件 | 用途 |
| --- | --- |
| `Section.astro` | 行骨架：两列网格（左列时间/图标、右列正文），可选锚点 `id` |
| `EventSection.astro` | 带时间的普通事件行 |
| `AttackSection.astro` | 攻击行，默认套用 Boss 攻击一仇的句式，带伤害值；默认隐藏，由设置面板控制是否显示 |
| `CastSection.astro` | 读条行：起止时间、技能名、来源、目标、伤害类型，带时长条 |
| `MechanicSection.astro` | 黄色虚线框的机制说明块 |
| `SolutionSection.astro` | 绿色虚线框的解法块 |
| `NoteSection.astro` | 青色虚线框的补充说明块 |
| `SeparatorSection.astro` | 分割线/标题行，常用来给机制加锚点 |
| `CollapseSection.astro` | 折叠区（自定义元素 `collapse-section`，带展开/折叠脚本） |
| `ContentSection.astro` | 单列内容容器，供上面几种块复用 |
| `MultiSolutionSection.vue` | 多解法标签页，支持通过 URL hash 定位 |

行内积木包括：`RoleIcon`（职能图标+标签，标准和简洁模式各一份 DOM）、`Boss`、`EntityIcon` / `EntityText`（怪物名称与图标）、`Span.vue`（按 `VariantType` 着色高亮文字）、`DamageInfo`、`StratTime`、`StratInterval`、`StratLink`、`WaymarkBox`、`AreaBox`、`Action.astro`、`LimitBreak.astro`、`Icon`、`CombinedIcon`、`JobIcon` 等。

另外：

- `src/components/buff/` 收录 21 个具体减益图标组件（如 `DamageDown.astro`、`VulnerabilityUp.astro`），都包装了 `Buff.astro`；`Buff.astro` 根据 `hover` 决定是否用 Vue 的悬浮提示组件，并裁剪 COS 图片尺寸。
- `src/components/typography/` 是排版组件（`P`、`T`、`Quote`、`Hint`、`ImgWrapper`、`ImgRow`、`ImgGrid`），README 说明是为将来 Markdown/MDX 内容准备的。
- `src/components/thanks/` 与 `draft-warning/` 分别用于鸣谢卡片和草稿提示。
- `src/components/shadcn-vue/`、`src/components/shadcn-react/` 是按 shadcn 风格复制进仓库的界面原语（基于 reka-ui / Base UI / Radix 等），两套并存。

## 6. 客户端交互与状态

### 6.1 岛（islands）

页面默认是静态 HTML。只有显式加 `client:*` 指令的组件才会在浏览器激活：全仓库 93 处 `client:idle`、1 处 `client:load`、6 处 `client:only`。典型用法：

- `StratAside`、`StratSettings`、`StratHomeAside`、`MultiSolutionSection`、`CollapsibleBox`、`Buff`、`HoverBuff` 等使用 `client:idle`；
- 账号页整体 `client:only="react"`；
- 全站浮动导航 `navigator/Navigation.vue` 在 `Layout` 里用 `client:load` 立即激活。

### 6.2  nanostores

- `src/stores/theme.ts`：`$theme` 持久化主题（dark/light/system），`$resolvedTheme` 合并系统偏好；`init()` 监听变化并触发 View Transition 切换 `html.dark`。
- `src/stores/stratSettings.ts`：`persistentMap` 保存攻略阅读偏好，键前缀 `stratSettings:`，字段：
  `viewMode`（default / solution / timeline / damage）、`readMode`（standard / minimal）、`readModeRefresh`、`attackEvent`（hide / show / only）、`timelineOrigin`、`timeFormat`、`damageFormat`（split / full）、`pixijsApiPreference`（webgpu / webgl）。
- `src/stores/stratBoards.ts`：`map` 保存每个 `strat-board` 的 PixiJS `Application` 实例，供 `useWaymark` 等逻辑按 key 取用。

### 6.3 用脚本操作 DOM class

`DutyStratLayout.astro` 内联了一段客户端脚本，订阅 `$stratSettings` 的 `viewMode`、`readMode`、`attackEvent`、`damageFormat`，直接查询页面里的 `.strat-section`、`.attack-section`、`.mechanic-section`、`.note-section`、`.solution-section`、`.damage-info`、`collapse-section` 等节点并切换 `hidden`/`grid` 和颜色 class，实现「默认/仅解法/仅时间轴/仅伤害」视图、简洁阅读模式和伤害数字拆分显示。这是当前项目里内容组件与设置状态的耦合点：组件输出带特定 class 的 DOM，脚本按 class 查找。

目录高亮由 `hooks/anchor.ts` 的 `useAnchorObserver` 完成：记录各锚点位置，以视口 40% 线判断当前机制，支持点击平滑滚动与回退。

## 7. 场地示意图（PixiJS）

- `src/components/StratBoard.astro` 输出 `<strat-board data-key>` 和一个 `<canvas>`，并在页面脚本里注册同名自定义元素。元素创建时初始化 `PixiJS Assets`（资源清单来自 `src/pixi/manifest.json`，`basePath` 指向 `${PUBLIC_COS_BASE_URL}/pixi`），根据设备与设置选择分辨率、WebGPU/WebGL 偏好，创建 `Application` 并存入 `$stratBoards`。
- `src/pixi/` 提供图形类：`Icon`、`CombinedIcon`、`Role`、`CombinedRole`、`Waymark`（带底图与前景图的标点），以及 `getScale` 尺寸换算、`setWaymark` 批量摆放标点。
- `hooks/waymark.ts` 的 `useWaymark` 监听 `$stratBoards`，某块画布就绪后加载地板图并摆上标点。
- 当前使用 Pixi 的机制页面包括 `07/m5s` 的 `FunkyFloor`、`ArcadyNightFever`、`DiscoInfernalP2`，`07/m6s/_mechanics/Layer3`，`07/m7s/_mechanics/Sporesplosion`。

## 8. 账号与认证

- 三个客户端包装（`client.ts`、`reactClient.ts`、`vueClient.ts`）都用 `createAuthClient`，`baseURL` 取 `import.meta.env.PUBLIC_SERVER_URL`，加载 `better-auth-localization` 中文。
- `schema.ts` 定义 `User`、`Session` 类型和 zod 校验（邮箱格式，密码 8–32 位）；`SignUp` / `SignIn` / `Account` / `Form` / `RequestPasswordReset` / `ResetPasswordForm` 都在 `src/pages/dashboard/_components` 与 `src/pages/reset-password/_components`，是 React 组件。
- `TurnstileCaptcha.tsx` 接入 Cloudflare Turnstile，站点密钥来自 `PUBLIC_TURNSTILE_SITE_KEY`。
- 本仓库没有服务端认证代码；认证逻辑、数据库均在外部 `PUBLIC_SERVER_URL` 指向的服务中。

## 9. 资源与配置

- `CosImage.astro` 把所有图片路径解析到 `PUBLIC_COS_BASE_URL`（`https://cos.xivstrat.cn`），也可直接传完整 URL；支持从 URL 查询参数 `width`/`height` 读取尺寸并透传给 `<img>`。图片不经过 Astro 图片优化（适配器不支持，配置里用 `passthroughImageService`）。
- 环境变量（`.env`）：`PUBLIC_SITE_URL`、`PUBLIC_SERVER_URL`、`PUBLIC_COS_BASE_URL`、`PUBLIC_TURNSTILE_SITE_KEY`。
- `astro.config.mts`：配置了 Vue、React 集成（`experimentalReactChildren`）、Tailwind Vite 插件、SVG loader；按依赖拆分手动 chunk（auth、motion、pinyin、pixi、react、shadcn、vue、zod）；只允许 `https://**.xivstrat.cn` 远程图片模式。
- `edgeone.json`：全站 CSP，允许内联脚本、Turnstile、`*.xivstrat.cn`、xivapi、xivcdn、data/blob 等。
- `src/public_scripts/initTheme.ts`：在页面加载和 `astro:after-swap` 时根据 localStorage 设置 `dark` class，防止主题闪烁。
- 样式设计令牌集中在 `src/styles/global.css`（亮/暗两套 oklch 变量），`@theme inline` 映射到 Tailwind 颜色；语义颜色通过 `VariantType`（`src/lib/variant.ts`）约定：红=团灭/死刑，黄=普通技能/中等威胁，绿=解法/治疗，青=说明，紫=高威胁，粉=常用高亮等。

## 10. 构建、检查与提交

- CI（`.github/workflows/code-quality.yml`）在 push/PR 到 main 时只跑 Biome 检查。
- `lefthook.yml` 在 pre-commit 对暂存的 js/ts/astro/vue/css/json 文件执行 Biome 并自动写回。
- `pnpm build` 先跑 `astro check`（类型检查），再执行 `astro build`，部署产物由 EdgeOne 适配器输出。
- 仓库没有自动化测试（未配置测试框架）。

## 11. 重构时值得留意的既有约定和耦合

1. **三种渲染方式并存**：静态 Astro 文章组件、Vue 岛、React 岛，且有两套 shadcn 组件库副本；界面原语和行为在不同框架里各自实现。
2. **设置与 DOM 结构耦合**：阅读模式依赖 `DutyStratLayout` 的全局查询脚本和组件输出的约定 class（`.strat-section`、`.attack-section`、`.mechanic-section`、`data-icon="standard-icon"` / `"minimal-icon"` 等），改动文章组件的 DOM 或 class 会直接影响设置功能。
3. **内容按副本复制**：每个副本的 `_components`、`_mechanics`、`_translations`、`_data` 独立，存在大量结构相似的小组件（约 400 个 Astro 文件），内容页面是手写而非模板生成。
4. **内容与元数据双写**：机制标题同时在 duties JSON 的 `mechanics` 锚点列表和 `_translations` 里，锚点 `id` 需要与页面里的 `SeparatorSection id` 对齐。
5. **外部依赖边界**：图片与 Pixi 资源都在外部 COS，认证在外部服务，本地无法完整离线开发；CSP 与远程图片模式也限定了可加载的域名。
6. **各副本进度不一致**：如 `07/m9s`、`07/m10s` 只有部分阶段页面，没有 `index.astro`，首页和导航以 duties JSON 的 `status`、`indexAvailable`、`phases` 为准。

## 12. 本仓库之外的相关系统

- **攻略编辑器与审核平台**：`https://github.com/mmw-devs/xivstrat-platform`，仓库描述为「XivStrat editor and reviewer」。这是一个独立项目，面向攻略作者的结构化编辑器，支持元数据/参考/宏/阶段与机制编辑、富文本正文（Tiptap）、全文校对、预览校验，以及通过 GitHub Submission 创建审核 PR。当前该仓库只实现了编辑器，独立审核平台尚未实现。本仓库 `src/auth` 与 `/dashboard` 只负责账号本身，不包含编辑器页面。
- **外置战术板**：页面右上角的画板图标链接到 `https://plan.xivstrat.cn`，其标题为「最终幻想14外置战术板」，支持与游戏内战术板互导，是独立的排板工具（相关开源仓库为 `mogworks/xivplan`），不是攻略编辑器。
- **认证后端**：本仓库只调用 `PUBLIC_SERVER_URL`（`https://elysia.xivstrat.cn`）上的 better-auth 服务，服务端代码不在本仓库中。

## 13. 本期重构（SSOT）的仓库分工与基线

本期只重构 M11S（`07/m11s`）一个副本；其余旧站副本继续由旧站维护，只在新站提供最小外链。计划与验收见 [project-optimization-plan.md](project-optimization-plan.md) 与 [m0-acceptance.md](m0-acceptance.md)；M3 渲染器验收见 [m3-acceptance.md](m3-acceptance.md)。

- **新站仓库**：`https://github.com/mmw-devs/xivstrat-site`，承载攻略页面渲染器；其 `site/` 目录是站点运行数据层，包含 `site/groups.json` 和每个副本一份 `site/duties/<id>.json`（M11S 为重构条目，其余 11 个为带旧站绝对地址的外链条目，不含阶段/机制信息）。
- **旧站仓库（本仓库）**：继续维护旧页面与 `content/m11s/` 转换基线；`content/m11s/strategy.json`、`guide.css` 和 `assets/` 是 M11S 的内容包，不负责新站页面外壳。
- **素材目录与百科目录**：本仓库 `packages/game-assets`（游戏素材目录，`@xivstrat/game-assets`）与 `packages/encyclopedia`（游戏百科词条，`@xivstrat/encyclopedia`）分别是素材元数据和词条的共享包；已加入根工作区 `packages/*`。
- **规范的唯一事实来源**：过渡期为 `mmw-review-system` 的锁定提交（见 [spec-lock.json](spec-lock.json)），本仓库不复制独立规范/校验器；校验通过 `scripts/check-m11s.ts` 调用锁定 `validateStrategyJsonText`。共享规范包 `@xivstrat/strategy-schema` 在后续阶段抽取。
- **内容驱动分界**：攻略页面 `strategy.json` 负责节点顺序、标题、正文、素材引用与分组；站点目录、路由、页面外壳、导航、图片 URL 解析属于新站运行层；`guide.css` 与 tokens 属于呈现层。M11S 旧页面的三个源文件由 [m11s-freeze.json](m11s-freeze.json) 冻结，改动按 [冻结通知](m11s-freeze-notice.md) 处理。
- **检查入口**：`node scripts/check-baseline.ts`（素材目录、百科目录、M11S 冻结/规范/内容校验、预览生成）；`node scripts/check-m11s.ts` 只检查 M11S 基线；CI 草案在 `docs/ci-baseline-draft.yml`，尚未启用。
- **新站渲染器（M3 起）**：`xivstrat-site` 提交 `de5acdd` 起建立零依赖 Node 静态渲染器作为 M3 验收入口；提交 `8a66823` 起旧自研渲染器退役，生产构建唯一链路改为 `scripts/astro-build.ts` → Astro 页面/组件 → `scripts/check-generated.ts`，内容包仍由 `src/modules/guide` 读取/校验，站点目录、预算、外链、发布脚本均改为面向 Astro 输出。命令与限制见其 `README.md`，性能与可访问性基线见其 `docs/baseline.md`；本仓库验收记录为 [m3-acceptance.md](m3-acceptance.md)。
- **数据域与内容工具（M2）**：`packages/game-assets` 提供稳定查询/标识 API、数据缺口报告与自检，`packages/encyclopedia` 提供 114 条词条（其中 22 条手写真实词条）、引用解析数据形态与未解析/循环引用校验；统一内容校验由 `scripts/check-content.ts` 承担，详见 [data-gaps-report.md](data-gaps-report.md)。
- **交互扩展（M5）**：`xivstrat-site` 提交 `2f749da`、`8089193`、`44667de` 提供交互契约、阅读设置、百科悬停提示（仅悬停）、百科引用站点侧自动识别、交互自动识别（连续图片行/场地示意图/折叠块/时间轴占位）、性能与静态可访问性预算和发布脚本；契约见其 `docs/interaction-contract.md`，本仓库进展见 [m5-progress.md](m5-progress.md)。按 D10，百科引用标记与交互模块挂载由站点统一识别内容后自动生成，不纳入攻略 JSON 规范，上游 issue #84、#85 已关闭；按 D11，图片行容器 `div.guide-media-row` 不进入攻略 JSON，上游 issue #83 已关闭，连续图片由站点自动分组成媒体行。
- **作者与维护文档**：作者流程见 [author-workflow.md](author-workflow.md)，维护、排障与迁移见 [maintenance-and-troubleshooting.md](maintenance-and-troubleshooting.md)，计划关闭状态与遗留项见 [plan-closing-report.md](plan-closing-report.md)（当前尚未满足关闭条件：25 个兜底 alt 待作者补充、M4 作者验收与浏览器人工检查、CI 启用与部署目标待定）。

