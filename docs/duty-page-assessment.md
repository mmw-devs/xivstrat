# 副本攻略页面的工程性评估

本文用同一套维度抽查 6 个副本的阶段页面或机制组件，目的是找出「格式各不相同」之外、对重构真正有影响的工程问题。评估基于静态阅读与脚本统计，没有运行 `astro check`（本机未安装依赖）。

## 评估维度

| 维度 | 看什么 | 为什么算工程性 |
| --- | --- | --- |
| 结构与可预测性 | 页面是否沿用 `Layout → DutyLayout → DutyStratLayout` 骨架，正文是否由 `section/` 共享组件拼装，机制内容是否放在 `_mechanics` | 决定能否批量迁移、批量替换和自动生成 |
| 数据与展示分离 | 时间、伤害、文案、翻译是否外置为常量或 `_translations`，页面里是否只有结构 | 决定内容能否被编辑器/校验器处理 |
| 复杂度与内聚 | 单文件行数、页面内联 `<script>` 的行数与职责、是否直接操作 DOM 或 Pixi | 决定改动的影响半径和测试难度 |
| 一致性 | import 是否重复/自引用、命名是否统一、是否有未使用导入或空壳区块 | 决定阅读和自动重构的成本 |
| 内容完备性 | 占位符（`xxxxxx`）、草稿标记、TODO、存疑文案 | 决定哪些页面还不能当作格式样本 |

说明：「页面格式各不相同」本身不是缺陷；上面的维度不评价视觉格式，只评价职责边界和耦合。

## 抽查样本

| 样本 | 文件规模 | 关键事实 |
| --- | --- | --- |
| `src/pages/07/m12s/p1.astro` + `_mechanics/MortalSlayer.astro` | 101 行 / 103 行 | 最新副本；正文大量使用组件，但存在占位伤害 `damage="xxxxxx"`（`MortalSlayer.astro:43`、`_components/MortalSlayerActivate.astro:30`）、翻译表大量未翻译英文占位、`PoisonResistance`/`PoisonResistanceDown` 重复导入同一模块、`p1.astro` 直接用 `'../m12s/_data/reference'` 自引用、Act2/Act3 之后只有空 `SeparatorSection` |
| `src/pages/07/m5s/_mechanics/ArcadyNightFever.astro` | 846 行 | 文件内嵌约 278 行 `<script>`，直接操作 PixiJS（`Application`、`Role`、标点、按键监听 `listenKeys($stratBoards)`），并维护硬编码的弧度映射和职业映射表 |
| `src/pages/07/m6s/_mechanics/Layer4.astro` | 514 行 | 整页是平铺的 `CastSection`/`AttackSection`/`EventSection`，大量字面时间戳；同时包含 `start`、`duration`、`adjustedDuration` 等计算常量和 `map` 生成的重复行，数据与叙述混在同一文件 |
| `src/pages/07/m8s1/_mechanics/MillennialDecay.astro` | 648 行 | 页面内嵌约 20 行 `<script>`，通过 `getElementById`/`classList` 按固定 DOM id（`millennial-decay-solution-th-dps-toggle` 等）切换两座塔的网格显示；这是交互逻辑直接依赖文档结构 |
| `src/pages/07/necron/p3.astro` | 533 行 | 含 `DraftWarning`、多处「似乎」「存疑，待确定」「不保证100%正确性」和 TODO；机制块用内联 `<div id="specter-of-death">` 做锚点 |
| `src/pages/07/doomtrain/p1.astro` | 231 行 | 结构最简单，但没有 `_translations`，中文直接写死（如 `ability="超增压"`），依赖相对路径的 COS 图片和外部文档链接 |

## 逐项结论

### 1. 结构骨架统一，正文表达不统一

6 个样本都走同一套布局与阶段页路由，正文也都使用 `section/` 组件（`MechanicSection`、`CastSection`、`AttackSection` 等），这一点是可复用的资产。差异集中在正文内部：

- 有的页面整页平铺组件序列（m6s `Layer4`、doomtrain `p1`）；
- 有的把大段内容拆进 `_mechanics` 再拼装（m12s、m5s）；
- 有的页面同时包含页面级 `<script>`（m5s、m8s1）；
- 个别页面用裸 `<div id>` 充当机制锚点（necron `p3`）。

这意味着重构时不能按「一种页面模板」迁移，只能按「共享组件 + 页面级逻辑」分层处理。

### 2. 内容数据与展示的分离程度差异最大

- **差**：m5s 把动画参数、映射表、Pixi 逻辑和正文放在同一个 846 行文件里；m6s 把时间、伤害、正文写在一起；doomtrain 没有翻译表。
- **中**：m8s1 有 `translations` 常量，但交互脚本仍写死 DOM id；necron 有 `cn/en/index/jp` 翻译表，但正文含大量存疑措辞。
- **好但未完成**：m12s 的机制有独立文件和 `_translations`，但翻译表里许多值还是英文占位，伤害字段是 `xxxxxx`，说明数据契约尚未落地。

高风险点：m5s 和 m6s 的单文件都在 500–850 行区间，任何格式调整都需要逐页人工确认。

### 3. 交互逻辑的位置是主要耦合源

项目已有 `StratBoard`/`$stratBoards` 这套场地示意图设施，但副本页面仍自行写 `<script>`：

- m5s 的脚本直接创建/操作 PixiJS 对象并订阅 store，和页面内容强绑定；
- m8s1 的脚本直接按 DOM id 切换 class，页面结构一改脚本就失效；
- 这两类脚本无法被静态检查，也无法被编辑器生成的 JSON 描述。

如果重构目标是让内容可被编辑器/校验器处理，页面内脚本和 DOM id 约定是首先需要收口的对象。

### 4. 一致性问题集中在机械细节

抽查中发现重复导入同一模块、用两个名字导入同一符号、用 `../m12s/...` 这种绕回自身的相对路径（m12s `p1.astro`）、未使用导入、空 `SeparatorSection`、单双引号混用、缩进不统一。这些问题不影响页面展示，但会增加 diff 噪声，并干扰自动替换工具。

### 5. 内容完备性

m12s 存在明确占位符和未翻译文案；necron `p3` 有草稿警告、待补充 TODO 和大量存疑表述。它们可以作为「草稿态」样本，但不适合作为重构后的目标格式样例，说明部分内容仍在迭代中，格式尚未稳定。

## 横向对比

| 样本 | 骨架复用 | 数据/展示分离 | 复杂度控制 | 一致性 | 完备性 |
| --- | --- | --- | --- | --- | --- |
| m12s `p1` + `MortalSlayer` | 中 | 差（占位翻译与伤害） | 高（文件小、逻辑少） | 差（重复导入、自引用、空区块） | 差（草稿） |
| m5s `ArcadyNightFever` | 中 | 差（脚本+映射表混写） | 差（846 行、278 行脚本） | 中 | 中 |
| m6s `Layer4` | 中 | 差（字面数据与正文混合） | 中 | 中 | 中 |
| m8s1 `MillennialDecay` | 中 | 中（有翻译常量） | 差（脚本按 DOM id 操作） | 中 | 中 |
| necron `p3` | 中 | 中（有翻译表） | 中 | 中 | 差（草稿、待确认） |
| doomtrain `p1` | 中 | 差（无翻译表） | 高（短、无脚本） | 中 | 中 |

（「高/中/差」是对该维度的定性评级，不是分数。）

## 对重构的启示

1. 可复用的是**布局链、共享 `section/` 组件、数据集合与锚点约定**；不可直接复用的是页面内部的叙述方式和页面级脚本。
2. 需要优先定义边界的三类东西：时间轴/伤害等结构化数据、翻译与文案、交互增强（Pixi、DOM 脚本）。它们目前都可以出现在同一个 `.astro` 文件里。
3. 重构不应追求所有副本「长得一样」，而应让每页只负责「把数据交给共享组件」；副本特例应作为显式配置或独立岛存在，而不是散落在页面脚本里。
4. m12s/necron 这类未完成内容在迁移时应以「草稿容忍」处理，不能拿它们当格式基准。
