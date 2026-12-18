# 内容包转换与维护手册

这份手册说明本仓库里一个副本内容包（下文叫“内容包”）应该如何组织、从旧页面转换、校验和交付。

一个内容包由三部分组成：`strategy.json` 保存节点树与正文，`guide.css` 保存正文可用的样式类，`assets/` 保存图片文件。页面怎么排布、标题和目录怎么画、图片地址怎么解析由新站 `xivstrat-site` 负责，不在内容包里。内容格式的最终定义在上游仓库 `mmw-review-system` 的攻略 JSON 规范里（下文叫“上游规范”），本手册只说明本仓库如何使用它，不复制规范正文。

## 1. 目录约定

每个副本一个目录：

```
content/<dutyId>/
├── strategy.json      # 必需：节点树、正文、样式 token、素材表
├── guide.css          # 必需：正文中引用到的样式类
├── assets/            # 必需：strategy.json 中登记的全部素材文件
└── build-preview.mjs  # 可选：本地预览生成脚本（测试工具，不算内容）
```

- `<dutyId>` 只能使用小写字母、数字、`-`、`_`，并以字母或数字开头；例如 M11S 的目录名和节点前缀都是 `m11s`。
- 一个 `content/<dutyId>/` 只能有一个副本节点，节点标识必须等于 `<dutyId>`。
- 可选的 `preview.html` 是 `build-preview.mjs` 生成物，只能用于本地查看，**不要提交到 Git**；`.gitignore` 已忽略 `content/*/preview.html`。
- 模板见 `docs/content-package-template/`，结构是从 M11S 转换中抽出的最小可校验样例。

## 2. 标识与命名规则

### 节点标识

节点标识遵循上游规范的结构化标识：`<dutyId>-p<序号>-m<序号>-g<序号>-s<序号>` 以及 `-desc<序号>`。本题材内新建节点时按这个格式继续编号，不要使用中文或标题作为标识；显示名放在节点的 `title` 字段。具体格式与校验以 `docs/spec-lock.json` 锁定的上游 `structural-id.ts` 为准。

### 素材标识与文件

- 素材标识只使用小写字母、数字、`-`、`_`，例如 `banner`、`waymark`、`img-3f0a9c21d4`；对应的 `path` 必须位于 `assets/` 下，格式符合上游规范的素材路径规则。
- 同一来源地址只登记一次；多个正文位置引用同一张图时复用同一个素材标识，不重复登记路径。
- M11S 当前约定：
  - 副本横幅：标识 `banner`，文件 `assets/banner.webp`；
  - 准备阶段的标点图：标识 `waymark`，文件 `assets/waymark.webp`；
  - 正文截图：标识为 `img-` 加来源地址 SHA-1 的前 10 位十六进制，文件同名 `.webp`（例如 `assets/img-3f0a9c21d4.webp`）。
- 正文图片下载后统一保存为本地 PNG 或 WebP 文件；文件必须存在、非空，`assets/` 下不能出现未登记的额外文件。
- `strategy.json` 的 `assets` 表只记录素材标识到文件路径的映射；不要在正文中直接写入远程图片 URL。

### 生成物标记

- `content/<dutyId>/preview.html`：由预览脚本生成，不提交，不手工修改。
- 模板中的 `README.md` 只用于说明模板用法，复制到真实内容包时删除。
- 旧页面冻结文件、规范锁和转换核对文档属于本仓库文档，不属于内容包，不随内容包一起被站点直接服务。

## 3. 从旧页面转换的操作步骤

1. **冻结旧页面**：确认旧页面文件未变化（M11S 见 `docs/m11s-freeze.json`）；如果旧页面有经确认的阻断修复，先按 `docs/m11s-freeze-notice.md` 更新冻结核对。
2. **建立内容包目录**：在 `content/<dutyId>/` 下准备 `strategy.json`、`guide.css`、`assets/`。
3. **逐段对照旧页面**：按旧页面的阶段、机制、解法顺序生成节点；`SeparatorSection`/机制标题进入机制节点，`MechanicSection` 正文进入 `desc`，`SolutionSection` 进入解法组与解法。
4. **处理结构差异**：
   - 当前规范下阶段只有一个 `title`。M11S 选择旧 metadata 中导航用的 `P1`/`P2`，旧的长标题 `Phase 1`/`Phase 2` 不另存。
   - 同一机制必须在自己的 `desc` 之后才出现解法组。遇到夹在机制之间的新机制块（如 M11S 的“彗星雨”）时，把它拆成新的机制节点，不塞进前一个机制的解法里。
   - 同一解法节里用标题区分多种跑法时（如 M11S“星轨链”的“通用跑法”/“近战跑法”），拆成同一解法组下的多个解法节点，标题进入解法 `title`。
   - 副本级重复链接只保留一次：M11S 的 MMW 文档链接保存在副本 `docLink` 字段，正文 HTML 不再重复生成链接。
5. **处理正文**：把 `P`、`T`、`Skill`、`ListDot`、`Span`、`Quote`、`StratLink`、`ImgRow` 转成上游规范允许的 HTML。只使用上游规范列出的标签和属性，只使用 `guide.css` 中定义的类；正文内部小标题用 `h4`，列表用 `ul`/`li`，提示框用 `aside`，图注用 `figure`/`figcaption`。
6. **落素材**：按第 2 节的命名规则把所有图片放到 `assets/`，并在 `strategy.json` 的 `assets` 中登记；不要留下未登记文件。
7. **写替代文字**：优先使用原图注作为 `alt`；没有图注的按第 5 节的策略补写，不能用自动兜底文字进入正式验收。
8. **校验与预览**：运行第 6 节的命令，修复全部错误；预览页只用于核对结构、文本、图片和顺序，不作为外观验收标准。
9. **写核对记录**：逐项记录节点、可见文本、图片和导航顺序的覆盖结果及未覆盖项、决定与责任人，示例见 `docs/m11s-conversion-review.md`。

## 4. 正文写作约定

- 正文 HTML 只用上游规范白名单中的标签；不要为了样式自由新增 `div`、`style`、`script` 或未定义类名。
- `class` 只使用 `guide.css` 中出现的类；颜色、字号 token 的用法遵循上游规范和 `guide.css` 的约定。
- 图题放 `figcaption`，替代文字放 `img` 的 `alt`；两者不要互相替代。
- 图片行不采用内容 JSON 的显式容器。按 D11（取代 D4 第 1 项），上游 issue #83 已关闭；M11S 和模板保持连续 `figure`，不写 `div.guide-media-row`；旧页面按行并排的分组由站点自动识别图片结构后生成站点侧展示，内容格式不增加字段。
- 正文引用素材目录中的图标或状态信息时，使用统一的 `类别:标识` 约定（例如 `buff:215520`）；策略 JSON 内的图片引用仍使用内容包自己的 `data-asset="<素材标识>"`，不要写远程 URL。
- 泛用概念的解释放到百科词条，不复制进内容包正文；内容包正文只写某个机制的攻略步骤。攻略正文仍然只写普通文字，不写仓库自创的引用标记，也不要把百科词条 ID 当作 HTML 属性或标签使用。
- 站点构建会按百科词条的标题/别名自动识别并生成悬停提示（按 D10，引用标记不进入攻略 JSON）；词条正文内部的引用只使用百科自己的结构化 `ref` 节点。手工维护词条推荐用本地图形化编辑器（`node packages/encyclopedia/editor/server.ts`，默认 `http://127.0.0.1:4310`），详细说明见 `packages/encyclopedia/README.md`。
- 素材目录的缺口处理规则（哪些允许降级显示、哪些必须阻断、未收录技能不猜 ID 等）见 `docs/data-gaps-report.md`。

## 5. 图片替代文字策略

- **有图注/图题的图片**：用图注或图题作为 `alt`，M11S 现有 20 张已按此处理。
- **没有图注的图片**：由攻略作者根据图片内容写一句替代文字；维护者可先按上下文起草，但需要作者确认。描述重点是站位、机制或结果，不写“图片”“示意图”这类空话。
- `机制示意图` 只是转换期的兜底，不能用于正式验收。M11S 待补的 25 张见 `docs/m11s-alt-checklist.md`，必须在 M11S 正式验收前清零。
- 横幅和标点图这类有固定角色、非正文截图的素材不使用该兜底值。

## 6. 校验与预览命令

在仓库根目录运行：

```bash
# 通用内容包检查：CSS 类提取 + 上游规范校验 + schema_version + 素材清单与文件核对
node scripts/content-check.mjs content/m11s

# 一次检查多个目录
node scripts/content-check.mjs content/m11s docs/content-package-template

# 不传目录时检查 content/ 下所有内容包
node scripts/content-check.mjs

# M11S 专用基线：先检查旧页面冻结与规范锁，再调用通用内容检查
node scripts/check-m11s.mjs

# 本地打开百科词条图形化编辑器（仅本机 127.0.0.1，写回 authored-entries.json）
node packages/encyclopedia/editor/server.ts

# 整套基线（素材目录、百科目录、M11S、全部生成物重建与一致性检查）
node scripts/check-baseline.mjs

# 同上，并额外检查素材图标地址在线可达性（需要联网）
node scripts/check-baseline.mjs --online

# 单独校验某个内容包的预览生成物
node content/m11s/build-preview.mjs --check
```

- 内容包检查需要本机存在锁定的上游仓库，默认路径是 `../mmw-review-system`，可用环境变量 `MMW_REVIEW_SYSTEM_DIR` 指定；上游依赖需要用 `npm ci` 安装。
- `content-check.mjs` 不修改文件；校验失败时退出码非 0，并逐条输出错误。
- 预览生成只用于本地查看，生成的 `preview.html` 不会入库；生成脚本带生成标记并支持 `--check` 比较既有产物，整套基线每次会现场生成并检查一致性。
- 素材目录的浏览页、百科数据与百科浏览页都由各自脚本生成，不入库、不手改；校验与生成命令见对应包 README。

## 7. 规范与流程约束

- 上游规范、schema、校验器的唯一来源是 `mmw-review-system`，锁定版本见 `docs/spec-lock.json`；不要在本仓库另写一套字段规则。
- 规范需要变更时，先在上游提 issue 并按上游正常 PR 流程合并；合并后再更新 `docs/spec-lock.json` 和本仓库内容包。
- `div.guide-media-row` 不再纳入内容格式：上游 issue [#83](https://github.com/mmw-devs/mmw-review-system/issues/83) 已按 D11 关闭；内容包保持连续 `figure`，图片行分组由站点侧自动识别规则负责，本仓库不修改上游文件、不伪造容器支持，也不改 M11S 的图片行写法。
- 新增其他副本试点不在本期 M1 范围；其他旧站副本只通过 `xivstrat-site` 的站点目录外链指向旧站可用页面，具体依据 `docs/m0-scope-and-legacy-links.md`。
