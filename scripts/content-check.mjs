#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaultSpecLockPath = path.join(root, 'docs/spec-lock.json')

export function extractCssClasses(css) {
  const classes = new Set()
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//gu, '')
  for (const match of withoutComments.matchAll(/\.(-?[_a-zA-Z][_a-zA-Z0-9-]*)/gu)) classes.add(match[1])
  return classes
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...listFiles(absolute))
    else if (entry.isFile()) files.push(absolute)
  }
  return files
}

function toPosix(value) {
  return value.split(path.sep).join('/')
}

function runValidator({ reviewRoot, specLock, strategyPath, classes }) {
  const validatorEntry = specLock.validator?.entry
  const validatorExport = specLock.validator?.export ?? 'validateStrategyJsonText'
  if (!validatorEntry) return { issues: [{ code: 'validator-missing', path: '', message: 'spec-lock.json 没有配置 validator.entry' }] }
  const validatorUrl = pathToFileURL(path.join(reviewRoot, validatorEntry)).href
  const tsxLoader = path.join(reviewRoot, 'node_modules/tsx/dist/loader.mjs')
  if (!fs.existsSync(tsxLoader)) {
    return { issues: [{ code: 'validator-missing', path: '', message: `规范仓库缺少 tsx 校验依赖：${tsxLoader}（请在该仓库安装 npm 依赖）` }] }
  }
  const helper = `
import fs from 'node:fs'
const module = await import(process.env.VALIDATOR_URL)
const validate = module[process.env.VALIDATOR_EXPORT]
if (typeof validate !== 'function') throw new Error('校验器导出不存在：' + process.env.VALIDATOR_EXPORT)
const text = fs.readFileSync(process.env.STRATEGY_PATH, 'utf8')
const classes = new Set(JSON.parse(process.env.CLASSES_JSON))
const result = validate(text, { classes })
console.log(JSON.stringify(result.issues))
`
  const result = spawnSync(
    process.execPath,
    ['--import', pathToFileURL(tsxLoader).href, '--input-type=module', '--eval', helper],
    {
      env: {
        ...process.env,
        VALIDATOR_URL: validatorUrl,
        VALIDATOR_EXPORT: validatorExport,
        STRATEGY_PATH: strategyPath,
        CLASSES_JSON: JSON.stringify([...classes]),
      },
      encoding: 'utf8',
    },
  )
  if (result.status !== 0) {
    return {
      issues: [{
        code: 'validator-failed',
        path: '',
        message: `调用规范校验器失败：${(result.stderr || result.stdout || '').trim().slice(0, 2000)}`,
      }],
    }
  }
  try {
    const lines = result.stdout.trim().split('\n')
    return { issues: JSON.parse(lines[lines.length - 1]) }
  } catch {
    return {
      issues: [{
        code: 'validator-failed',
        path: '',
        message: `规范校验器返回无法解析：${result.stdout.slice(0, 1000)}`,
      }],
    }
  }
}

/**
 * 检查一个内容包目录：guide.css 类提取、上游规范校验、素材清单与文件核对。
 * 返回 { ok, errors, ...统计 }，不直接退出进程。
 */
export function checkContentPackage(contentDir, options = {}) {
  const dir = path.resolve(contentDir)
  const errors = []
  const add = (message) => errors.push(message)
  const specLockPath = options.specLockPath ?? defaultSpecLockPath
  const reviewRoot = path.resolve(
    options.reviewRoot ?? process.env.MMW_REVIEW_SYSTEM_DIR ?? path.resolve(root, '..', 'mmw-review-system'),
  )
  const strategyPath = path.join(dir, 'strategy.json')
  const cssPath = path.join(dir, 'guide.css')

  if (!fs.existsSync(strategyPath)) {
    add(`缺少 strategy.json：${strategyPath}`)
    return { ok: false, errors, dir }
  }
  if (!fs.existsSync(cssPath)) add(`缺少 guide.css：${cssPath}`)

  let specLock
  try {
    specLock = JSON.parse(fs.readFileSync(specLockPath, 'utf8'))
  } catch (error) {
    add(`无法读取规范锁 ${specLockPath}：${error instanceof Error ? error.message : String(error)}`)
    return { ok: false, errors, dir }
  }
  if (!fs.existsSync(reviewRoot)) {
    add(`找不到规范仓库：${reviewRoot}（可通过 MMW_REVIEW_SYSTEM_DIR 指定）`)
    return { ok: false, errors, dir }
  }

  let strategy
  try {
    strategy = JSON.parse(fs.readFileSync(strategyPath, 'utf8'))
  } catch (error) {
    add(`strategy.json 不是合法 JSON：${error instanceof Error ? error.message : String(error)}`)
    return { ok: false, errors, dir }
  }

  const classes = fs.existsSync(cssPath) ? extractCssClasses(fs.readFileSync(cssPath, 'utf8')) : new Set()
  const schemaVersion = specLock.schemaVersion
  if (schemaVersion && strategy.schema_version !== schemaVersion) {
    add(`内容包 schema_version=${strategy.schema_version}，锁定规范版本=${schemaVersion}`)
  }

  const validation = runValidator({ reviewRoot, specLock, strategyPath, classes })
  for (const issue of validation.issues ?? []) {
    add(`规范校验失败 ${issue.code} ${issue.path || ''}：${issue.message}`)
  }

  const assets = strategy.assets && typeof strategy.assets === 'object' ? strategy.assets : {}
  const registeredPaths = new Map()
  for (const [id, asset] of Object.entries(assets)) {
    const assetPath = asset?.path
    if (typeof assetPath !== 'string' || assetPath === '') {
      add(`素材 ${id} 缺少 path`)
      continue
    }
    const normalized = toPosix(path.posix.normalize(assetPath))
    if (registeredPaths.has(normalized)) {
      add(`素材 ${id} 与 ${registeredPaths.get(normalized)} 指向同一文件：${assetPath}`)
    } else {
      registeredPaths.set(normalized, id)
    }
    const file = path.join(dir, assetPath)
    if (!fs.existsSync(file)) {
      add(`资源文件缺失：${id} -> ${assetPath}`)
    } else if (!fs.statSync(file).isFile() || fs.statSync(file).size === 0) {
      add(`资源文件为空或不是普通文件：${id} -> ${assetPath}`)
    }
  }

  const assetDir = path.join(dir, 'assets')
  const actualFiles = listFiles(assetDir).map((file) => toPosix(path.relative(dir, file)))
  const extras = actualFiles.filter((file) => !registeredPaths.has(file))
  if (extras.length) add(`assets 目录存在未登记文件：${extras.join(', ')}`)
  const missingOnDisk = [...registeredPaths.keys()].filter((file) => !actualFiles.includes(file) && !fs.existsSync(path.join(dir, file)))
  // 已在上面的逐个素材检查中报告缺失，这里只保留用于统计的集合，避免重复报错。
  void missingOnDisk

  const nodeCount = strategy.nodes && typeof strategy.nodes === 'object' ? Object.keys(strategy.nodes).length : 0
  return {
    ok: errors.length === 0,
    errors,
    dir,
    schemaVersion,
    nodeCount,
    classCount: classes.size,
    assetCount: Object.keys(assets).length,
    actualAssetCount: actualFiles.length,
  }
}

function findDefaultContentDirs() {
  const contentRoot = path.join(root, 'content')
  if (!fs.existsSync(contentRoot)) return []
  return fs.readdirSync(contentRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(contentRoot, entry.name))
    .filter((dir) => fs.existsSync(path.join(dir, 'strategy.json')))
    .sort()
}

function main() {
  const args = process.argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`用法：node scripts/content-check.mjs [内容包目录 ...]

不传目录时检查 content/ 下所有包含 strategy.json 的内容包。
每个内容包需要 strategy.json 与 guide.css；检查会：
  1. 从 guide.css 提取样式类并调用锁定版本的上游规范校验器；
  2. 核对 schema_version 与 docs/spec-lock.json 一致；
  3. 核对 assets 登记文件存在且非空，assets 目录没有未登记文件。`)
    return
  }
  const requested = args.filter((arg) => !arg.startsWith('-'))
  const dirs = requested.length ? requested : findDefaultContentDirs()
  if (!dirs.length) {
    console.error('没有找到可检查的内容包（需要 content/<副本>/strategy.json）')
    process.exitCode = 1
    return
  }
  let failed = 0
  for (const dir of dirs) {
    const result = checkContentPackage(dir)
    const label = path.relative(process.cwd(), result.dir) || result.dir
    if (result.ok) {
      console.log(`[${label}] 内容校验通过：schema_version=${result.schemaVersion}，${result.nodeCount} 个节点，${result.classCount} 个样式类；资源核对通过：${result.assetCount} 个登记资源全部存在且无未登记文件。`)
    } else {
      failed += 1
      console.error(`[${label}] 内容校验失败（${result.errors.length} 项）：`)
      for (const error of result.errors) console.error(`  - ${error}`)
    }
  }
  if (failed) process.exitCode = 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
