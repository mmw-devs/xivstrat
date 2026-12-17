# M3 新站渲染器 MVP 验收记录

日期：2026-12-18
范围：在 `mmw-devs/xivstrat-site` 中实现能读取站点目录与 M11S 内容包的静态页面渲染器，完成构建期检查、旧站外链在线检查、对照页面与性能/可访问性基线。

## 1. 交付物与位置

| 交付物 | 位置 |
| --- | --- |
| 新站渲染器实现 | `mmw-devs/xivstrat-site` 提交 `de5acdd`（`src/`、`styles/site.css`、`scripts/check-links.mjs`） |
| 站点运行目录 | `xivstrat-site/site/groups.json`、`site/duties/*.json`（保留 M0 草案，1 个重构条目 + 11 个旧站外链） |
| 使用说明 | `xivstrat-site/README.md` |
| 性能与可访问性基线 | `xivstrat-site/docs/baseline.md`（提交 `de5acdd`） |
| M11S 内容包 | 本仓库 `content/m11s/`（`strategy.json`、`guide.css`、`assets/`、`build-preview.mjs`、`README.md`） |
| M1 转换核对记录 | [m11s-conversion-review.md](m11s-conversion-review.md)、[m11s-alt-checklist.md](m11s-alt-checklist.md) |

构建命令（在 `xivstrat-site` 仓库根目录、同机有 `../xivstrat/content` 时）：

```bash
node src/build.mjs --site site --content ../../content --out dist
node scripts/check-links.mjs --site site --content ../../content
node --test test/
```

## 2. 自动化验证结果

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 渲染器单元/集成测试 | `xv-site`：`node --test test/` | 17 个测试全部通过 |
| 真实 M11S 构建 | `xv-site`：`node src/build.mjs --site site --content ../../content --out dist` | 退出 0；3 个页面（首页、`/07/m11s/`、对照页）；1 个内容包；11 个旧站外链条目；复制 45 个素材 |
| 内容格式与引用校验 | `xivstrat`：`node scripts/content-check.mjs content/m11s docs/content-package-template` | M11S 与模板均通过；M11S 64 个节点、11 个样式类、45 个资源 |
| 本项目完整基线 | `xivstrat`：`node scripts/check-baseline.mjs` | 13 个步骤全部通过（素材目录、百科目录、冻结/规范/M11S 校验、预览生成与一致性） |
| 外部链接在线检查 | `xv-site`：`node scripts/check-links.mjs --site site --content ../../content` | 13 个唯一 URL 全部 HTTP 200：11 个旧站外链 + 腾讯文档 + B 站视频 |

构建期检查覆盖：结构 ID、父子关系与排序、阶段必须有正文、解法组必须有方案、未知/缺失/未使用素材、缺少样式类、未定义样式变量、正文颜色字面量、HTML 白名单标签/属性/容器、图片 `data-asset` 与 `alt`、重复或缺失锚点、站内链接目标、推荐方案冲突、站点目录范围与旧站 URL 格式。写页后再检查生成的 stylesheet、`a`、`img` 和页内锚点。

失败处理：检查失败时构建/链接检查返回非零退出码并带路径定位；在线检查可用 `--allow-failures` 只记录不阻断。当前 13 个外部 URL 全部成功，没有需要记录的失败结果。

## 3. M11S 页面内容与旧页面对照

新站页面地址：`/07/m11s/`（输出 `07/m11s/index.html`）。页面顶部有“跳到正文”链接、站点页头、带 `aria-label` 的阶段与机制导航、面包屑、副本标题/描述/状态/日期/文档链接/横幅；正文为“战前准备”加 P1、P2 两个阶段。

| 对照项 | 旧页面 | 新站 M11S 页面 |
| --- | --- | --- |
| 页面数量与路由 | 两个 Astro 页面 `p1.astro`、`p2.astro` | 单个路由 `/07/m11s/`，阶段在页内导航 |
| 阶段 | 2 | 2（`P1`、`P2`） |
| 机制 | 18 个（P1 12、P2 6） | 18 个，结构 ID 为锚点 |
| 说明 / 解法组 / 解法 | 18 个机制正文；12 个解法段落 | 18 个 `desc01`；12 个解法组；13 个解法节点（星轨链拆成“通用跑法”“近战跑法”） |
| 标题层级 | 29 个 `T` | 1 个 h1、3 个 h2、18 个 h3（机制）、11 个 h4（正文小标题/解法标题） |
| 文档链接 | P1、P2 各出现一次，正文内链接 | 只在副本节点 `docLink` 保留一次，显示在页头；正文不再重复 |
| 图片 | 24 个 `ImgRow`，2 个页面共 45 个图片引用 | 46 个 `img`（45 个正文/横幅素材引用，其中 1 张重复使用；45 个登记素材） |
| 锚点 | 旧页面由组件 id 与锚点生成 | 64 个节点结构 ID 全部生成锚点，页面共 65 个唯一 id，21 个页内链接全部可解析 |
| 样式 | Tailwind 类与组件内联样式分散在页面 | `styles/site.css`（站点主题）+ `strategy.css`（tokens 变量、tokens 引用类、`guide.css` 限定在 `.strategy-content`） |
| 旧站外链 | 旧站自己导航 | 新站首页列出 11 个旧站外链；M11S 不在旧站外链清单中；FRU 无条目 |

可见正文核对依据 [m11s-conversion-review.md](m11s-conversion-review.md)：旧页面合并可见文本 4,022 字符，新包正文与节点标题可见文本 4,123 字符；差异来自文档链接文字移入 `docLink` 字段、重复链接收拢、节点标题与解法标题从正文进入节点 `title`，以及旧 `T` 标签直接拼接造成的跨段合并现象。未发现实质正文丢失。节点数量、标题归属、图片引用和导航顺序的逐项核对见该记录。

## 4. 与旧页面的人工/结构差异

以下差异均已在 M1 转换说明或本条记录中登记，不是悄悄补齐或删除：

1. **图片行容器暂缓**：按用户决定，`div.guide-media-row` 不在本仓库实现，留给上游 `mmw-review-system` issue #83；M11S 保持当前规范允许的独立 `figure` 表达，旧页面按行并排的分组关系未严格保留。（后续更新：D11 已关闭 #83，改由站点自动识别连续图片成组，内容 JSON 不变。）
2. **图片替代文字**：46 个 `img` 全部有 `alt`，其中 25 个仍是转换兜底“机制示意图”，由 [m11s-alt-checklist.md](m11s-alt-checklist.md) 跟踪；正式验收前需作者补充并清零。
3. **阶段标题**：新格式阶段节点只有一个标题，采用导航用 `P1`/`P2`；旧 metadata 中的 `Phase 1`/`Phase 2` 长标题未单独保留。
4. **结构判断**：彗星雨独立成 P1 的第 4 个机制；星轨链拆成一个解法组下的两个解法（“通用跑法”“近战跑法”）；这两个判断已在转换核对记录中列明并待内容作者确认。
5. **交互与时序**：旧页面/计划中的时间轴、折叠块、阅读设置、提示组件等不在 M3 范围，未出现于新页面；按计划留给 M5 或独立模块。

## 5. 性能与可访问性基线摘要

完整记录见 `xivstrat-site/docs/baseline.md`：

- 构建耗时：3 次为 30.7 ms、22.0 ms、24.9 ms；
- 输出 97 个文件、约 22 MB（45 个素材在副本目录和对照页各复制一份；素材源约 11 MB）；
- M11S HTML 29,755 B（gzip 7,647 B），首页 5,907 B（gzip 1,117 B），`strategy.css` 2,093 B，`site.css` 9,979 B；
- 无运行时 JavaScript、无阻塞渲染的外部请求；
- 语义与可访问性：`lang="zh-CN"`、唯一 `h1`、标题层级完整、页头/主内容/页脚、skip link、导航与解法区 `aria-label`、65 个唯一 id、21 个页内链接可解析、46 个 `img` 全部有 `alt`、对照页 iframe 有 title、`:focus-visible` 与 `prefers-reduced-motion`。

尚未覆盖的基线项：LCP/CLS 与真实浏览器键盘顺序、200% 缩放、对比度人工检查；M3 记录的是静态体积与语义检查基线，部署环境补测后作为 M4 阈值依据。

## 6. 结论与遗留项

M3 渲染器 MVP 的核心读取链路、站点壳层、资源与样式、站点目录、构建期检查、外链在线检查、M11S 对照页面和静态性能/语义基线均已完成并验证。进入 M4 前保留的遗留项：

- 25 个兜底 `alt` 待作者补充（阻断 M11S 正式验收）；
- 上游 issue #83 已按 D11 关闭；M11S 图片分组差异改由站点侧连续图片自动识别处理，当前仍保持登记状态；
- 真实浏览器中的 LCP/CLS、键盘可达性与对比度检查待部署预览环境补测；
- 交互模块、提示组件、阅读设置等按计划归入 M5。
