# 百科词条

这个包维护攻略正文里可以悬停查看解释的**百科词条**，并负责两件事：

- 把游戏素材目录里的素材自动生成为基础词条；
- 手工补充或新增词条，并检查词条里的引用是否有效。

它和游戏素材目录的分工是：

- **游戏素材目录**（`@xivstrat/game-assets`）保存游戏对象的事实和图标，保持精简；
- **百科词条**（本包）保存解释性内容。一条词条可以关联目录里的一个素材，也可以是完全独立的概念；
- **站点提示组件**（`xivstrat-site`）负责把攻略正文里的词条识别并渲染成悬停内容，已实现；本包提供词条数据、编译与校验。

## 词条结构

```ts
interface Entry {
  id: string
  title: string
  aliases: readonly string[]
  asset?: { kind: AssetKind; id: string } // 关联的素材，可省略
  body: readonly Paragraph[] // 正文，段落由文字节点和引用节点组成
  origin: 'catalog' | 'authored'
}

type InlineNode =
  | { type: 'text'; text: string }
  | { type: 'ref'; target: string; label?: string }

type Paragraph = readonly InlineNode[]
```

- `id` 是稳定标识。素材词条用「类别:标识」，例如 `buff:215520`；独立概念建议用 `concept:` 前缀，例如 `concept:damage-formula`。
- `body` 是结构化的段落数组，词条正文内部的其他词条通过 `type: 'ref'` 节点显式引用。攻略正文中词条标题/别名的自动识别由站点增强层完成，不改写词条正文的引用关系；站点侧可以用 `termOverrides` 处理重复词、`stopWords` 停用自动匹配。
- `label` 是显示在正文里的文字；省略时由渲染方使用目标词条的标题。
- 可以用 `src/helpers.ts` 导出的 `text`、`ref`、`paragraph` 手工构造正文。

## 自动生成基础词条

调用 `compileEntries` 时传入素材目录的全部素材（`listAllAssets()`），会为每条**名称非空**的素材生成一条基础词条：

- 词条标识为 `素材类别:素材标识`（由 `assetEntryId` 生成）；
- 标题取素材名称；
- 正文取素材的说明文字；没有说明时正文为空；
- 来源标记为 `origin: 'catalog'`。

名称为空的素材不会自动生成词条。当前目录里有 4 条这样的素材：`role:boss`、`role:enemy_level1`、`entity:061712`、`entity:061707`；如果以后要给它们写解释，需要在手工词条里提供标题。

## 手工词条与补充

手工词条维护在 `src/data/entries.ts` 的 `authoredEntries` 数组里，类型是 `EntryDraft`：

- `id` 与某条基础词条相同（例如 `buff:215520`）时，就是给那条词条补充内容：提供了 `title`、`aliases`、`body` 就覆盖对应字段；省略 `body` 时继续使用素材说明生成的正文；来源改为 `authored`。
- `id` 不与素材词条对应时，就是一条独立词条，必须提供非空 `title`。
- `asset` 可以省略：如果 `id` 正好是某条素材的词条标识（例如 `entity:061712`），会自动关联那条素材。独立概念也可以用 `asset` 主动关联一条素材。显式填写的素材必须存在，且不能与同名的素材词条指向不同素材。
- `aliases` 会去掉空白和重复项，并参与站点增强层的攻略正文自动匹配（标题优先于别名，重复词由站点配置消歧）。

示例：

```ts
import { paragraph, ref, text } from '@xivstrat/encyclopedia'

export const authoredEntries = [
  {
    id: 'buff:215520',
    aliases: ['伤害下降'],
    body: [
      paragraph(
        text('这个状态会降低'),
        ref('concept:damage-formula', '伤害计算'),
        text('的结果。'),
      ),
    ],
  },
  {
    id: 'concept:damage-formula',
    title: '伤害计算',
    body: [paragraph(text('伤害由攻击力与倍率共同决定。'))],
  },
]
```

这个示例只说明写法，不代表真实游戏数据。

### 当前收录的真实词条

`src/data/entries.ts` 目前有 22 条人工词条：

- 3 条状态补充说明：`buff:215020`（受伤加重）、`buff:215053`（物理受伤加重）、`buff:215057`（魔法受伤加重）；
- 19 条通用概念：受到的伤害、物理伤害、魔法伤害、减伤、无敌、一仇、死刑、点名、引导、分摊、踩塔（别名“塔”）、读条、狂暴、直线范围攻击、环形范围攻击（别名“月环”）、圆形范围攻击（别名“钢铁”）、分散、连线（别名“拉线”）、击飞（别名“击退”）。

与素材目录自动生成的 92 条词条合计 114 条；当前素材目录中 4 条空名称素材没有词条（`role:boss`、`role:enemy_level1`、`entity:061712`、`entity:061707`）。素材目录的说明是事实唯一来源，自动词条的正文是从目录说明编译出的快照；手工词条只补充解释和关联，不另写一份素材事实。`docs/data-gaps-report.md` 记录缺口和降级/阻断规则。

## 编译与校验

```ts
import { listAllAssets } from '@xivstrat/game-assets'
import {
  authoredEntries,
  compileEntries,
  createEntryIndex,
} from '@xivstrat/encyclopedia'

const { entries, issues } = compileEntries({
  assets: listAllAssets(),
  drafts: authoredEntries,
})

const index = createEntryIndex(entries)
const entry = index.get('buff:215520')
```

`compileEntries` 返回：

- `entries`：编译后的词条列表（基础词条 + 手工词条，补充已有词条时会覆盖同标识的基础词条）；
- `issues`：发现的问题，每项带严重级别、代码、词条标识与说明。

会报告的错误：

- 词条标识为空或重复；
- 词条标题为空；
- 手工词条声明的素材不存在，或与同标识素材词条指向的素材不一致；
- 正文节点结构错误、文字为空、引用目标为空；
- 正文引用了不存在的词条；
- 正文引用形成循环（包括词条引用自己）。循环按环报告一次，并列出完整的引用链。

被拒绝的手工草稿不会进入 `entries`，它们对应的标识会继续由基础词条（如果有）提供。已经存在的词条如果正文里有未解析引用或循环，仍然会保留在 `entries` 中，同时报告错误，方便一次性看到全部问题。

## 解析正文引用与输出数据

提示组件已实现；攻略正文不写词条引用标记，由站点增强层按标题/别名自动生成，内容作者不需要也不应该手写引用标记。渲染器的数据入口由本包提供：

```ts
import { createEntryIndex, resolveBody, resolveParagraph } from '@xivstrat/encyclopedia'

const index = createEntryIndex(entries)
const resolved = resolveParagraph(entry.body[0], index)
// [{ type: 'text', text } | { type: 'ref', target: Entry, label: string }]
// 有引用目标不存在时返回 undefined
```

- `resolveParagraph` / `resolveBody` 把 `InlineNode` 中的 `ref` 解析为目标词条对象，显示文字取节点 `label`，没有 `label` 时取目标词条 `title`。
- `compileEntries` 已经对未解析引用和循环引用报错误；`resolveBody` 在目标缺失时返回 `undefined`，调用方不能假设一定能渲染出完整正文。
- 需要给提示组件消费的数据由 `scripts/build-data.ts` 生成到 `dist/encyclopedia.json`，类型是 `CompiledEncyclopediaData`（`formatVersion: 1`，包含生成器标记和完整词条）。
- 攻略正文如何使用词条标识、何时可以写引用、缺失词条如何降级，统一见 `docs/data-gaps-report.md`、`docs/content-package-manual.md` 与站点的 `docs/interaction-contract.md`。攻略正文只写普通文字，不写引用标记。

## 检查与测试

在包目录里运行：

```bash
# 编译并检查当前词条
node scripts/check.ts

# 生成给渲染器/提示组件消费的数据（写入 dist/encyclopedia.json）
node scripts/build-data.ts

# 校验既有数据文件与源数据重新生成的结果一致
node scripts/build-data.ts --check

# 生成可浏览的百科数据页（写入 encyclopedia.html）
node scripts/build-preview.ts

# 校验既有浏览页与源数据重新生成的结果一致
node scripts/build-preview.ts --check

# 运行测试（会先执行检查）
node --test test/*.test.ts
```

`scripts/check.ts` 使用 `listAllAssets()` 读取当前素材目录和 `authoredEntries`，打印词条数量、尚未生成词条的素材、全部错误与提醒；有错误时以非零退出码结束。测试覆盖基础词条生成、手工补充、素材关联、节点与引用校验、循环检测、正文引用解析、生成数据的可序列化形态，以及和当前素材目录的集成。`dist/encyclopedia.json` 与 `encyclopedia.html` 都不入库，带生成标记，不能手改；`--check` 在文件缺失或不一致时以非零退出码结束。
