# M0 验收记录：范围收敛、基线冻结与站点目录草案

- 日期：2026-12-18
- 范围：计划中的 M0 阶段（仅 M11S 重构；其他旧站副本只保留最小外链）
- 依据：[项目优化计划](project-optimization-plan.md)（v1.2，含 D1–D9）、[M0 范围收敛与旧站副本外链要求](m0-scope-and-legacy-links.md)

## 验收项与结果

| 验收项 | 交付物 | 核对结果 | 状态 |
| --- | --- | --- | --- |
| 重构范围收敛 | [m0-scope-and-legacy-links.md](m0-scope-and-legacy-links.md) | 本期只重构 M11S；列出 11 个有实际旧站页面的外链目标；FRU 状态 `upcoming` 且无 `/07/fru` 页面文件，不建外链；旧站不整体下线 | 通过 |
| M11S 旧页面冻结 | [m11s-freeze.json](m11s-freeze.json)、[冻结通知](m11s-freeze-notice.md)、[变更记录](m11s-freeze-changelog.md) | 3 个源文件的 SHA-256 已登记；基线检查核对通过；例外仅限阻断问题并需记录 | 通过 |
| 规范版本锁定 | [spec-lock.json](spec-lock.json)、[规范唯一来源说明](spec-source-of-truth.md) | 锁定 `mmw-review-system` 提交 `2ac3031d72773b950d61586b6968e9274b86d5e7` 与 6 个规范文件哈希；`schema_version:1.0.0` 与校验器一致 | 通过 |
| M11S 内容包校验 | `content/m11s/strategy.json`、`content/m11s/guide.css`、`content/m11s/assets/` | 使用锁定 `validateStrategyJsonText` 校验：64 个节点、11 个样式类，无校验问题；45 个登记资源存在且无未登记文件 | 通过 |
| 自动化基线检查 | [check-baseline.mjs](../scripts/check-baseline.mjs)、[check-m11s.mjs](../scripts/check-m11s.mjs)、根 `package.json` 的 `check:baseline` / `check:m11s` | 2026-12-18 本地执行 `node scripts/check-baseline.mjs` 退出码 0：素材目录 99 条、0 错误、6 提醒 + 11 个测试通过；百科目录 95 条词条、0 错误 + 16 个测试通过；M11S 冻结/规范/资源核对通过；预览生成 21043 字符 | 通过（离线基线） |
| 生成物不入库 | `.gitignore` | 已忽略 `content/*/preview.html` 与 `packages/game-assets/catalog.html`（D6） | 通过 |
| CI 基线工作流草案 | [ci-baseline-draft.yml](ci-baseline-draft.yml) | 草案已写好但未放入 `.github/workflows`，不是当前生效工作流；启用前需配置 `MMW_REVIEW_SYSTEM_TOKEN` 并评审 | 草案完成，待启用 |
| 新站站点目录草案 | `mmw-devs/xivstrat-site` 提交 `13b76c0b1497171a7caf656b1e89febad4523cc3` 的 `site/` | 1 个 M11S 重构条目 + 11 个旧站外链条目（共 12 个），3 个分组；FRU 无条目；11 个外链目标与旧站实际页面文件逐一核对一致；M11S 不携带旧站 URL | 通过（草案） |
| 架构文档更新 | [architecture.md](architecture.md) 第 13 节 | 已记录本期 SSOT 分工、新站仓库、M11S 内容包、规范锁定、站点目录草案与检查入口 | 通过 |

## 基线检查的实际结果摘要

执行命令与工作目录：

```bash
cd /Users/minxuwei/Developer/mmw-devs/xivstrat
node scripts/check-baseline.mjs
```

结果：

- 素材目录（game-assets）：99 条素材，0 错误，6 提醒；覆盖核对角色 17/17、职业 27/27、状态 52/52、技能 1/1、敌人 2/2；11 个测试通过。
- 百科目录（encyclopedia）：95 条词条（素材生成 95，人工 0），4 条无名素材不自动生成；0 错误，0 提醒；16 个测试通过。
- M11S：冻结核对 3 个旧 M11S 源文件通过；锁定规范校验 64 个节点、11 个样式类通过；45 个资源存在且无未登记文件；基线检查通过。
- M11S 预览生成：`wrote preview.html (21043 chars)`。
- 总退出码：0（6 个步骤全部成功）。

说明：该检查依赖工作区兄弟目录中的 `mmw-review-system` 仓库；规范仓库需安装依赖以提供 `node_modules/tsx/dist/loader.mjs`。不在本地检查范围内的事项包括安装依赖、运行旧站 `pnpm build` 和访问旧站线上页面。

## 遗留事项与后续处理

1. **CI 工作流尚未启用。** `docs/ci-baseline-draft.yml` 需要评审后迁移到 `.github/workflows/`，并配置可只读访问 `mmw-devs/mmw-review-system` 的 `MMW_REVIEW_SYSTEM_TOKEN`；在启用前以本地基线命令为准。
2. **规范仍由独立仓库提供。** 当前通过 `MMW_REVIEW_SYSTEM_DIR`（默认同级目录）读取锁定提交的规范与校验器；共享包 `@xivstrat/strategy-schema` 的抽取属于后续 M1，完成前不得在本仓库自建校验器。
3. **旧站外链只验证了源文件存在性。** 11 个外链目标与旧站页面文件对应关系已在仓库内核对；线上可访问性抽检安排在发布前（M4）执行并记录结果。
4. **站点目录字段为草案。** `route`、`date` 的格式和 `homepage` 开关在新站实现（M3）前可评审；`site/duties/*.json` 不包含旧站阶段与机制信息。
5. **预览与素材目录页为生成物。** 本地保留用于检查，但已按 D6 加入忽略规则，不提交进版本库。

## 验收结论

M0 计划中要求的范围收敛、M11S 旧页面基线冻结、规范位置确认、基线检查命令、CI 草案、新站站点目录草案和验收记录均已完成；CI 启用和共享规范包抽取分别留给后续步骤处理。下一步进入 M1（规范唯一来源整理/抽取相关步骤）。
