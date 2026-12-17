#!/usr/bin/env node
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkContentPackage } from './content-check.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const freezePath = path.join(root, 'docs/m11s-freeze.json')
const specLockPath = path.join(root, 'docs/spec-lock.json')
const contentDir = path.join(root, 'content/m11s')

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

function fail(message) {
  console.error(`[M11S 基线] ${message}`)
  process.exitCode = 1
}

function checkFreeze() {
  const freeze = JSON.parse(fs.readFileSync(freezePath, 'utf8'))
  let ok = true
  for (const [relativePath, expected] of Object.entries(freeze.files ?? {})) {
    const file = path.join(root, relativePath)
    if (!fs.existsSync(file)) {
      fail(`冻结对象不存在：${relativePath}`)
      ok = false
      continue
    }
    const actual = sha256(file)
    if (actual !== expected) {
      fail(`旧 M11S 页面已变化：${relativePath}\n  期望 ${expected}\n  实际 ${actual}\n  如果属于已确认的阻断修复，请更新 docs/m11s-freeze.json 并在 docs/m11s-freeze-changelog.md 记录。`)
      ok = false
    }
  }
  if (!Object.keys(freeze.files ?? {}).length) {
    fail('docs/m11s-freeze.json 没有登记任何冻结文件')
    return false
  }
  if (ok) console.log(`冻结核对通过：${Object.keys(freeze.files).length} 个旧 M11S 源文件未变化。`)
  return ok
}

function checkSpecAndContent() {
  const specLock = JSON.parse(fs.readFileSync(specLockPath, 'utf8'))
  const reviewRoot = path.resolve(process.env.MMW_REVIEW_SYSTEM_DIR ?? path.resolve(root, '..', 'mmw-review-system'))
  if (!fs.existsSync(reviewRoot)) {
    fail(`找不到规范仓库：${reviewRoot}（可通过 MMW_REVIEW_SYSTEM_DIR 指定）`)
    return false
  }

  let ok = true
  for (const [relativePath, expected] of Object.entries(specLock.files ?? {})) {
    const file = path.join(reviewRoot, relativePath)
    if (!fs.existsSync(file)) {
      fail(`规范仓库缺少锁定文件：${relativePath}`)
      ok = false
      continue
    }
    const actual = sha256(file)
    if (actual !== expected) {
      fail(`规范文件与锁定版本不一致：${relativePath}\n  期望 ${expected}\n  实际 ${actual}\n  请确认上游变更后更新 docs/spec-lock.json，并重跑基线。`)
      ok = false
    }
  }

  const result = checkContentPackage(contentDir, { specLockPath, reviewRoot })
  if (!result.ok) {
    for (const error of result.errors) fail(error)
    return false
  }
  console.log(`规范校验通过：schema_version=${result.schemaVersion}，${result.nodeCount} 个节点，${result.classCount} 个样式类。`)
  console.log(`资源核对通过：${result.assetCount} 个登记资源全部存在且无未登记文件。`)
  return ok
}

let ok = true
try {
  if (!checkFreeze()) ok = false
  if (!checkSpecAndContent()) ok = false
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
  ok = false
}
if (!ok) {
  process.exitCode = 1
  console.error('M11S 基线检查失败。')
} else {
  console.log('M11S 基线检查通过。')
}
