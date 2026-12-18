# 维护、排障与迁移手册

本手册面向维护新站渲染器、内容数据与发布流水线的团队成员。系统里有三块：`xivstrat` 仓库保存攻略内容包、游戏素材目录、百科词条、规范锁定与基线脚本；`xivstrat-site` 仓库保存站点目录、静态站点渲染器、客户端交互与发布脚本；上游 `mmw-review-system` 仓库定义攻略 JSON 规范与校验器。改动内容数据先在本仓库跑基线，站点行为改动在站点仓库跑测试与预算检查，发布以站点仓库的 `scripts/release.ts` 或 CI 流水线为准；规范变更只走上游 issue/PR，合并后才更新本仓库的 `docs/spec-lock.json`。

## 1. 本仓库常用命令

在 `xivstrat` 根目录运行：

| 命令 | 作用 |
| --- | --- |
| `node scripts/check-content.ts content/m11s` | 校验一个内容包的格式、HTML、样式类、素材、锚点、链接、推荐方案 |
| `node scripts/check-m11s.ts` | M11S 固定基线：旧页面冻结指纹、规范锁定、内容校验 |
| `node scripts/check-baseline.ts` | 全仓库基线：内容校验、素材目录检查、百科目录检查、M11S 检查、生成物一致性 |
| `node scripts/check-baseline.ts --online` | 额外检查全部图标地址可访问 |
| `node packages/game-assets/scripts/check.ts` | 游戏素材目录自检与旧项目覆盖核对 |
| `node packages/game-assets/scripts/build-preview.ts --check` | 检查 `catalog.html` 与源数据一致 |
| `node packages/encyclopedia/scripts/check.ts` | 百科词条自检（未解析/循环引用、v1 数据等） |
| `node packages/encyclopedia/scripts/build-data.ts --check` | 检查编译后的百科数据与源数据一致 |
| `node packages/encyclopedia/scripts/build-preview.ts --check` | 检查 `encyclopedia.html` 与源数据一致 |
| `node --test packages/game-assets/test/*.test.ts` | 素材目录单元测试 |
| `node --test packages/encyclopedia/test/*.test.ts` | 百科包单元测试 |
| `node content/m11s/build-preview.ts --check` | 检查 M11S 预览与源内容一致 |

注意：`packages/game-assets/scripts/check.ts` 等 TypeScript 脚本依赖工作区已安装的 `tsx`（`node_modules`）与 `node --experimental-strip-types` 的 Node 版本要求（当前环境 Node 26）；新环境先用 `pnpm install`。

## 2. 站点仓库常用命令

在 `xivstrat-site` 根目录运行（需要 Node.js 22 或更高，无第三方依赖）：

```bash
npm run check
npm run build -- --site site --content ../xivstrat/content --out dist \
  --encyclopedia ../xivstrat/packages/encyclopedia/dist/encyclopedia.json
node scripts/check-budget.ts --site site --content ../xivstrat/content \
  --encyclopedia ../xivstrat/packages/encyclopedia/dist/encyclopedia.json
node scripts/check-links.ts --site site --content ../xivstrat/content
npm run release -- --site site --content ../xivstrat/content --out dist \
  --encyclopedia ../xivstrat/packages/encyclopedia/dist/encyclopedia.json \
  --artifact release/xivstrat-site.tar.gz
```

集成测试会依次查找仓库相对路径与同级的 `xivstrat/content`，找不到时跳过该测试；可用 `XIVSTRAT_CONTENT_ROOT` 指定内容根目录。`release.ts` 默认做外链检查并失败阻断，离线/外链不稳定时用 `--allow-link-failures` 记录失败而不是阻断，或 `--skip-links` 完全跳过；发布产物包含 `release-manifest.json`、`tar.gz` 与 `.sha256`。

## 3. 数据维护流程

- **游戏素材目录**：改 `packages/game-assets/src/data/*.ts` 后运行 `node packages/game-assets/scripts/check.ts` 与 `node packages/game-assets/scripts/build-preview.ts --check`，并跑测试；`catalog.html` 是生成物（被忽略），不要手改。对外 API 说明见 `packages/game-assets/README.md`，缺口治理见 `docs/data-gaps-report.md`。
- **百科词条**：手工词条源是 `packages/encyclopedia/src/data/authored-entries.json`，可用本地图形化编辑器 `node packages/encyclopedia/editor/server.ts`（或 `pnpm encyclopedia:editor`，默认 `http://127.0.0.1:4310`）修改；也可直接编辑 JSON。改完或改自动基础词条后运行 `node packages/encyclopedia/scripts/check.ts`、`node packages/encyclopedia/scripts/build-data.ts`（生成 `dist/encyclopedia.json`）、`node packages/encyclopedia/scripts/build-preview.ts`；生成物不入库，CI 通过 `--check` 确认可重建。引用解析 API 与编辑器说明见 `packages/encyclopedia/README.md`。
- **攻略内容包**：作者流程见 `docs/author-workflow.md`；结构调整和样式改动后先跑 `node scripts/check-content.ts content/m11s`，再跑基线。内容包中的 `guide.css` 不得出现颜色字面量，颜色用 tokens 变量或站点主题变量。
- **规范锁定**：上游规范变更必须先在上游 issue/PR 完成并合并，之后才能更新 `docs/spec-lock.json` 与 `docs/m11s-freeze-changelog.md`；不要在本地绕过或修改上游规则。
- **站点目录**：`xivstrat-site/site/groups.json` 管分组顺序，`site/duties/*.json` 管条目；本期范围固定为 1 个重构条目（M11S）+ 11 个旧站外链条目，`src/site.ts` 会强制校验；新增/改条目后运行站点测试。

## 4. 生成物约定

被忽略、不得提交、由脚本生成的文件：

- `content/*/preview.html`
- `packages/game-assets/catalog.html`
- `packages/encyclopedia/encyclopedia.html`、`packages/encyclopedia/dist/`
- `xivstrat-site/dist/`、`release/`（归档与清单由发布脚本产出，按需归档）

规则来自计划决策 D6/A4：生成物只从源数据重建，CI 用 `--check` 或重新构建确认一致；不要手改生成物，也不要把它们当内容源。站点构建输出的 `release-manifest.json` 记录来源仓库提交与 dirty 状态，便于追溯。

## 5. 发布、回滚与副本迁移

- **发布**：由 `xivstrat-site` 执行 `scripts/release.ts`（或启用后的 `docs/ci-release-draft.yml`）。流程为构建 → 预算/可访问性检查 → 在线外链检查 → 写 `release-manifest.json` → 打包与校验值；任一步失败退出非零。CI 草案尚未启用，启用前需确认部署目标与只读拉取 `xivstrat` 的凭证。
- **M11S 回滚**：旧站 `https://xivstrat.cn/07/m11s/p1`、`p2` 页面保持可用，并作为新站对照与回滚入口保留；回滚时重新部署上一个通过验收的发布包（按 `release-manifest.json` 与 `.sha256` 核对），不要修改内容包来“回滚”。新站当前构建强制 M11S 为重构条目，若必须把 M11S 改回旧站外链，需要站点维护者修改 `src/site.ts` 的范围预期并发布，不通过手改生成页面完成。
- **未来新增副本迁移**：本期不做批量迁移。以后若某副本被单独纳入重构，按以下顺序：更新计划/范围与站点目录范围 → 在 `content/<副本>/` 新内容包（模板 + 作者工作流）→ 冻结旧页面指纹 → 转换与核对记录 → 加 `site/duties/<副本>.json` 的 `refactored` 条目并让 `src/site.ts` 的 `EXPECTED_REFACTORED_IDS` 包含它 → 运行内容/站点基线与外链检查 → 发布并保留旧站对照入口。旧站页面保持可用，不建阶段/机制重定向表，也不整体下线旧站。

## 6. 常见故障排查

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| `check-m11s` 报冻结文件哈希不一致 | 旧 M11S 源文件被改动 | 确认是否经批准的阻断性修复；不是则恢复旧文件，是则在 `m11s-freeze-changelog.md` 记录原因并重新冻结 |
| `spec-lock` 哈希不一致 | 上游规范文件已更新或本地工作区被改动 | 先与上游仓库比对；上游已合并则更新 `spec-lock.json` 与相关说明并重跑基线，未合并则不要自行改锁 |
| 内容校验报 `schema_version` 不匹配 | 内容包版本与锁定的规范版本不一致 | 查看 `spec-lock.json` 的 `schemaVersion` 与上游迁移规则；不要手改版本号绕过校验 |
| 内容校验报未知/缺失/未使用素材 | `assets` 表与正文 `data-asset` 或 `assets/` 文件不一致 | 补登记或补文件、删除未引用素材；确保没有未登记文件 |
| 内容校验报样式类未定义/变量未定义 | 正文用了 `guide.css` 未定义的类，或 `guide.css` 引用了不存在的 CSS 变量 | 在 `guide.css` 定义类；颜色用 `var(--guide-color-*)` token 变量或站点 `--site-*` 变量；补齐 `tokens` |
| 内容校验报颜色字面量 | `guide.css` 写了 `#hex`/`rgb()` 等颜色 | 改为 tokens/站点主题的 CSS 变量，站点会自动生成 `.guide-color-*` 等类 |
| 构建报 `data-encyclopedia-ref` 未解析 | 提供百科数据时页面里出现不在数据中的词条，或页面已有引用却没提供 `--encyclopedia` | 重新生成 `packages/encyclopedia/dist/encyclopedia.json`，检查站点 `enhancement-config.ts` 的停用词/消歧配置；补充缺失百科词条后重建 |
| 构建报交互声明或配置错误 | `src/interaction-config.ts` 配置非法（阈值、正则、未登记素材）或声明目标不存在 | 按报错定位配置字段；确认目标节点/素材存在 |
| `check-budget` 报违规 | 页面/样式/脚本/素材超预算、外部阻塞资源、静态可访问性问题 | 查看 `violations` 路径与指标；先修可访问性/外部资源问题，再评估是否调整 `budget-config.ts` 并记录到 `docs/baseline.md` |
| `check-links` 外链非 2xx/超时 | 旧站或外部文档/视频链接暂不可用 | 默认阻断；核对 URL 与目标页面是否存在，必要时用 `--allow-failures` 仅记录并在 M4 验收中登记处理结果 |
| 生成物 `--check` 失败 | 源数据变了但未重新生成，或手工改了生成物 | 按“数据维护流程”重新生成，不要手改生成物 |
| 测试跳过集成测试 | 找不到 `xivstrat/content` | 设置 `XIVSTRAT_CONTENT_ROOT` 或把两仓库放在同一工作区 |
| 在线图标检查失败 | 图片站点不可达、图标文件名/路径错误 | 先确认目标文件存在；离线环境跳过 `--online` 但发布前在联网环境重跑并记录 |

## 7. 验收与关闭条件

当前自动化检查已覆盖内容格式、CSS/素材、百科引用解析、生成物一致性、站点链接/外链、预算与静态可访问性；仍待人工/验收的项：25 个 M11S 兜底 `alt` 由作者补充并清零、M11S 作者验收与 M4 页面/导航/发布回滚记录、真实浏览器人工键盘/缩放/对比度/LCP 检查（自动 Chromium 视觉/交互回归与 CLS 测量已完成）、CI 草案启用与部署目标确定。这些项在 `docs/plan-closing-report.md` 中列明。
