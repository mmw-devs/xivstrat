# 攻略内容作者工作流

这份说明面向攻略作者和维护者：一份副本攻略如何从文字/图片变成一个可校验、可预览、可发布的内容包。系统里主要有四样东西：**内容包**（`content/<副本>/` 下的 `strategy.json`、`guide.css`、`assets/`，保存作者写的结构、正文、样式和图片）、**规范与校验器**（上游 `mmw-review-system` 的攻略 JSON 规范）、**新站渲染器**（`xivstrat-site`，读取内容包与站点目录生成页面）、**站点目录**（`site/groups.json` 与 `site/duties/*.json`，决定副本在站内如何出现、新站还是旧站外链）。作者只编辑内容包，规范由上游维护，站点目录与渲染器由站点维护者维护；站点会自动给正文加百科提示标记、连续图片行和交互挂载声明，作者不需要也不应该在内容包里手写这些标记。

本期只重构 M11S；其他旧站副本不迁移、不转换，只在站点目录里保留旧站外链。以下流程适用于 M11S 以及未来单独决定纳入重构的副本。

## 1. 准备与获取模板

1. 先阅读规范版本：本仓库的 `docs/spec-lock.json` 固定了规范来源提交与文件哈希，说明见 `docs/spec-source-of-truth.md`。
2. 新副本从 `docs/content-package-template/` 复制到 `content/<副本标识>/`，副本标识只能使用小写字母、数字、`-`、`_`，并且必须与 `strategy.json` 里所有节点标识的前缀一致。
3. 目录约定固定为：

```text
content/<副本标识>/
  strategy.json     内容节点、tokens、素材表
  guide.css         正文用到的样式类（不能写颜色字面量）
  assets/           图片等素材文件
  build-preview.ts 可选的本地预览工具（M11S 有；生成物 preview.html 不入库）
```

模板自带的 `README.md` 可以删掉或改写；`assets/placeholder.png` 只是占位图。

## 2. 编辑内容包

- **结构**：节点标识按规范的结构化 ID 规则从副本、阶段、机制、说明/解法组/解法、正文块逐级生成；父节点必须先于子节点出现，同一父节点下的子节点按规范顺序排列。不要在正文 HTML 里写站点外壳、导航或阶段/机制目录，它们由渲染器根据节点标题生成。
- **标题**：节点标题会成为页面标题、导航和锚点显示文字；正文内的小标题留在 `content` 的 HTML 里。阶段只有一个 `title`，按当前约定用导航短标题（如 `P1`、`P2`）。
- **正文 HTML**：只使用规范允许的标签和属性；图片用 `<img data-asset="素材ID" alt="...">` 引用 `assets` 表，外层可用 `figure`/`figcaption`；样式类必须在 `guide.css` 中定义，token 类（`guide-color-*`、`guide-background-*`、`guide-border-*`、`guide-font-size-*`）由站点按 `tokens` 自动生成，正文用到颜色时使用这些类或在 `guide.css` 中引用变量，不要在 `guide.css` 写十六进制/RGB 颜色字面值。
- **图片与替代文字**：每张正文图片都要有 `alt`；有旧图注时优先用图注，没有图注时由作者补一句描述画面（例如站位、机制、结果）的替代文字。转换期自动生成的“机制示意图”只是兜底，必须在正式验收前清零，清单见 `docs/m11s-alt-checklist.md`。
- **素材**：素材 ID 只能用规范允许的本地标识；路径放在 `assets/` 下且文件名唯一、无未登记/未引用文件；M11S 现有约定是横幅 `banner` → `assets/banner.webp`、标点图 `waymark` → `assets/waymark.webp`、正文截图 `img-<10位内容哈希>` → `assets/img-<哈希>.webp`。新素材沿用同一模式，避免重名；图片文件本身是内容资产，不要提交生成预览。
- **百科词条与交互**：内容包只写普通正文；站点构建时会按百科词条的标题/别名自动生成提示引用，按站点规则识别连续图片行、场地示意图、折叠块与时间轴占位。作者不需要在 JSON 里增加引用标记或挂载字段。
- **副本级文档链接**：链接地址放副本节点 `docLink` 字段一次即可，正文不要重复生成同样的“MMW 文档链接”段落，避免同一信息在页面出现两次。

可直接参考已完成的样本 `content/m11s/`、其转换说明 `docs/m11s-conversion-review.md`，以及上游解释见 `docs/spec-source-of-truth.md`。

## 3. 本地校验

在仓库根目录（`xivstrat`）运行：

```bash
# 只校验某个内容包：格式、HTML、样式类、素材、锚点、链接、推荐方案
node scripts/check-content.ts content/m11s

# M11S 固定基线（冻结指纹、规范锁定、内容校验）
node scripts/check-m11s.ts

# 全仓库基线（素材目录、百科目录、M11S 与预览生成）
node scripts/check-baseline.ts

# 需要时加联网图标检查
node scripts/check-baseline.ts --online
```

校验失败时命令以非零状态退出并给出字段/节点/文件位置；先修内容，不要绕过检查。生成物检查（`--check` 模式）只确认生成的结果与当前源数据一致，不要手工修改被忽略的生成文件（如 `preview.html`、`catalog.html`、`encyclopedia.html`、`dist/`）。

## 4. 本地预览

内容包预览：

```bash
node content/m11s/build-preview.ts          # 生成 content/m11s/preview.html
node content/m11s/build-preview.ts --check  # 检查生成物是否与源数据一致
```

新站预览（需要同级的 `xivstrat-site` 仓库；如使用临时检出目录，按实际路径替换 `../xivstrat-site`）：

```bash
node packages/encyclopedia/scripts/build-data.ts  # 在 xivstrat 根目录生成 packages/encyclopedia/dist/encyclopedia.json
cd ../xivstrat-site
npm run build -- --site site --content ../content --out dist \
  --encyclopedia ../packages/encyclopedia/dist/encyclopedia.json
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

浏览器打开 `http://127.0.0.1:4173/07/m11s/`，首页为 `/`，新旧对照页为 `/compare/m11s/`。预览服务器只在本地临时使用，不需要提交 `dist/`。站点预算检查、外链检查和发布命令见 `docs/maintenance-and-troubleshooting.md` 第 2 节。

## 5. 与编辑器平台对接的契约

编辑器或转换工具与本项目的接口只有一个：**产出的内容包必须符合锁定版本的规范并通过 `node scripts/check-content.ts content/<副本标识>`**。内容包中的字段、HTML 白名单、素材清单、`guide.css` 校验和 `strategy.json` 的 `schema_version` 都由规范决定；本项目不复制编辑器逻辑，也不要求编辑器了解站点渲染细节。若格式需要变化，先按 `docs/spec-source-of-truth.md` 在上游提 issue/PR，合并后再更新本仓库的锁定并运行 `node scripts/check-content.ts` 回归。

## 6. 提交前检查清单

1. `node scripts/check-content.ts content/<副本标识>` 退出码为 0（0 个格式/引用错误）；
2. `node scripts/check-m11s.ts` 与 `node scripts/check-baseline.ts` 通过；
3. 预览页在本地可打开，正文、图片图注、列表、小标题、阶段/机制导航顺序与旧页面逐项核对，差异记录到 `docs/m11s-conversion-review.md`（其他副本另建记录）；
4. 所有图片 `alt` 是作者/维护者可解释的文字，没有兜底“机制示意图”；
5. 不在内容包里手写百科标记、交互挂载字段或站点导航；不在 `guide.css` 写颜色字面值；
6. 不提交任何被忽略的生成物；发布通过站点仓库的 `scripts/release.ts` 或 CI 流水线完成。
