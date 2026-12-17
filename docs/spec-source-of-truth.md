# 内容格式规范的唯一事实来源与版本锁定

## 结论

在独立规范包建立之前，**攻略内容格式（`schema_version: "1.0.0"`）的规范、校验器和示例的唯一可写来源是 `mmw-review-system` 仓库**，具体目录和文件以 [spec-lock.json](spec-lock.json) 锁定的内容为准：

- 仓库：`mmw-devs/mmw-review-system`（https://github.com/mmw-devs/mmw-review-system）
- 锁定提交：`2ac3031d72773b950d61586b6968e9274b86d5e7`
- 规范文档：`docs/strategy-json-format.md`
- 示例：`docs/examples/strategy.v1.json`
- 校验实现：`src/content/strategy-validation.ts` 的 `validateStrategyJsonText`，以及 `strategy-schema.ts`、`validate-html.ts`、`structural-id.ts`

本仓库不复制一份独立维护的规范或校验器，也不修改 `mmw-review-system` 里的规范来实现本仓库的页面。未来的共享包 `@xivstrat/strategy-schema` 建立后，才把唯一来源迁移过去，并同步更新这里的锁定位置。

## 规范引用关系的规则

1. **版本一致。** 内容包的 `schema_version` 必须等于 `docs/spec-lock.json` 的 `schemaVersion`，本仓库的校验必须通过锁定提交的 `validateStrategyJsonText`。
2. **固定到提交。** `spec-lock.json` 记录仓库、提交、分支名（仅作锁定时参考）和每个规范文件的 SHA-256。仅写分支名不算锁定，因为分支会移动。
3. **变更先到上游。** 需要改字段、层级、HTML 标签、令牌或校验语义时，先在 `mmw-review-system` 提出并完成格式变更（带版本号、迁移说明、校验器和示例更新），再更新本仓库的 `spec-lock.json` 与基线检查；不得在本仓库另写一套“兼容”校验绕过上游。
4. **校验器不自建分叉。** 本仓库的 `scripts/check-m11s.mjs` 通过 `MMW_REVIEW_SYSTEM_DIR`（默认工作区兄弟目录 `../mmw-review-system`）调用锁定的 `validateStrategyJsonText`。它不复制校验器逻辑，只用 `guide.css` 提取类名集合传给校验器。
5. **变更留记录。** 更新 `spec-lock.json` 时同步在计划书或决策记录中写明：旧提交、新提交、是否兼容、是否需要迁移 M11S 内容包或新站渲染器。若只是同步文档/示例而不改语义，也要记录。

## 当前锁定内容

`spec-lock.json` 当前锁定六个文件的哈希：

- `docs/strategy-json-format.md`
- `docs/examples/strategy.v1.json`
- `src/content/strategy-schema.ts`
- `src/content/strategy-validation.ts`
- `src/content/validate-html.ts`
- `src/content/structural-id.ts`

`scripts/check-m11s.mjs` 会先核对这六个文件在本地兄弟仓库中的 SHA-256，再调用锁定校验器校验 `content/m11s/strategy.json`。如果兄弟仓库切换了分支或更新了文件，而 `spec-lock.json` 没有更新，检查会失败并列出不一致的文件；此时先确认上游变更是否应被接受，再更新锁定文件并重跑基线，而不是跳过检查。

## 相关位置

- 规范与校验：`../mmw-review-system/docs/strategy-json-format.md`、`../mmw-review-system/src/content/strategy-validation.ts`
- 锁定文件：[spec-lock.json](spec-lock.json)
- M11S 内容包：`content/m11s/strategy.json`
- 基线入口：`node scripts/check-baseline.mjs`
- CI 草案：[ci-baseline-draft.yml](ci-baseline-draft.yml)
