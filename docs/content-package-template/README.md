# 内容包模板

这是 `docs/content-package-manual.md` 配套的最小可校验内容包示例，用来复制出新副本的内容包。示例里的副本标识是 `demo`、节点标题和正文都是占位文字；复制到 `content/<副本>/` 后请整体替换为实际内容。

## 文件

- `strategy.json`：内容节点、样式 token、素材表；
- `guide.css`：正文用到的样式类；
- `assets/placeholder.png`：示例素材，替换为实际图片；
- 本说明。

## 使用步骤

1. 将本目录复制为 `content/<dutyId>/`，其中 `<dutyId>` 只能是小写字母、数字、`-`、`_`，且与节点标识前缀一致。
2. 把 `strategy.json` 中所有 `demo` 替换为新的 `dutyId`，替换标题、正文、素材和样式。
3. 删除模板说明和示例素材，放入真实图片并按 `docs/content-package-manual.md` 命名。
4. 在仓库根目录运行 `node scripts/content-check.mjs content/<dutyId>`，再运行 `node scripts/check-m11s.mjs` 检查基线约束。
5. 生成预览（如该副本保留 `build-preview.mjs` 或由站点预览器生成）只能作为测试产物，不要提交生成的预览文件。

格式规范以上游 `mmw-review-system` 的 `docs/strategy-json-format.md` 为准，具体版本见 `docs/spec-lock.json` 和 `docs/spec-source-of-truth.md`。
