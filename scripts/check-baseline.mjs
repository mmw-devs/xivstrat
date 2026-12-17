#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const includeOnline = process.argv.includes('--online')

function testArgs(packageRelative) {
  const testDir = path.join(root, packageRelative, 'test')
  const files = fs.readdirSync(testDir)
    .filter((name) => name.endsWith('.test.ts'))
    .sort()
    .map((name) => path.join('test', name))
  if (!files.length) throw new Error(`没有测试文件：${packageRelative}/test`)
  return ['--test', ...files]
}

const steps = [
  { name: '素材目录检查（game-assets）', cwd: 'packages/game-assets', args: ['scripts/check.ts'] },
  ...(includeOnline
    ? [{
        name: '素材图标地址在线检查（game-assets）',
        cwd: 'packages/game-assets',
        args: ['scripts/check.ts', '--online'],
      }]
    : []),
  { name: '素材目录测试（game-assets）', cwd: 'packages/game-assets', args: testArgs('packages/game-assets') },
  { name: '素材目录浏览页生成', cwd: 'packages/game-assets', args: ['scripts/build-preview.ts'] },
  {
    name: '素材目录浏览页一致性检查',
    cwd: 'packages/game-assets',
    args: ['scripts/build-preview.ts', '--check'],
  },
  { name: '百科目录检查（encyclopedia）', cwd: 'packages/encyclopedia', args: ['scripts/check.ts'] },
  { name: '百科目录测试（encyclopedia）', cwd: 'packages/encyclopedia', args: testArgs('packages/encyclopedia') },
  { name: '百科数据生成', cwd: 'packages/encyclopedia', args: ['scripts/build-data.ts'] },
  {
    name: '百科数据一致性检查',
    cwd: 'packages/encyclopedia',
    args: ['scripts/build-data.ts', '--check'],
  },
  { name: '百科数据浏览页生成', cwd: 'packages/encyclopedia', args: ['scripts/build-preview.ts'] },
  {
    name: '百科数据浏览页一致性检查',
    cwd: 'packages/encyclopedia',
    args: ['scripts/build-preview.ts', '--check'],
  },
  { name: 'M11S 冻结、规范与内容校验', cwd: '.', args: ['scripts/check-m11s.mjs'] },
  { name: 'M11S 预览生成', cwd: '.', args: ['content/m11s/build-preview.mjs'] },
  {
    name: 'M11S 预览一致性检查',
    cwd: '.',
    args: ['content/m11s/build-preview.mjs', '--check'],
  },
]

let failed = 0
for (const step of steps) {
  console.log(`\n=== ${step.name} ===`)
  const result = spawnSync(process.execPath, step.args, {
    cwd: path.join(root, step.cwd),
    stdio: 'inherit',
    env: process.env,
  })
  if (result.status !== 0) {
    failed += 1
    console.error(`失败：${step.name}（退出码 ${result.status ?? '未知'}）`)
  }
}

const generatedFiles = [
  'content/m11s/preview.html',
  'packages/game-assets/catalog.html',
  'packages/encyclopedia/encyclopedia.html',
  'packages/encyclopedia/dist/encyclopedia.json',
]
for (const relative of generatedFiles) {
  const absolute = path.join(root, relative)
  if (!fs.existsSync(absolute) || fs.statSync(absolute).size === 0) {
    failed += 1
    console.error(`失败：生成物不存在或为空 ${relative}`)
  }
}

if (failed) {
  console.error(`\n基线检查失败：${failed} 个步骤失败。`)
  process.exitCode = 1
} else {
  console.log(
    `\n基线检查通过：${steps.length} 个步骤全部成功，生成物已重新生成（生成物不入库）。`,
  )
}
