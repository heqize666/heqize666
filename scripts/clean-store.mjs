import { readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'

// 相对于此脚本的路径
const filePath = resolve(process.cwd(), 'lib/super-bom-store.ts')
console.log('[clean] Processing:', filePath)

const content = readFileSync(filePath, 'utf-8')
const lines = content.split('\n')
console.log('[clean] Total lines:', lines.length)

// 找到垃圾段的起始标志（_DEAD_CODE_BLOCK 那行）和结束标志（"dead block end" 那行）
let startIdx = -1
let endIdx = -1

for (let i = 0; i < lines.length; i++) {
  if (startIdx === -1 && lines[i].includes('_DEAD_CODE_BLOCK')) {
    // 包括前面的 eslint-disable 注释行
    startIdx = lines[i - 1]?.includes('eslint-disable') ? i - 1 : i
    console.log('[clean] Dead block start at line:', startIdx + 1, '->', JSON.stringify(lines[startIdx]))
  }
  if (endIdx === -1 && lines[i].includes('dead block end')) {
    endIdx = i
    console.log('[clean] Dead block end at line:', endIdx + 1, '->', JSON.stringify(lines[endIdx]))
  }
}

if (startIdx === -1 || endIdx === -1) {
  console.error('[clean] ERROR: Could not find dead block boundaries')
  console.log('[clean] Searching for nearby lines...')
  lines.forEach((l, i) => {
    if (l.includes('DEAD') || l.includes('dead block')) {
      console.log(`  ${i + 1}: ${JSON.stringify(l)}`)
    }
  })
  process.exit(1)
}

// 删除 startIdx ~ endIdx（含）
const kept = [...lines.slice(0, startIdx), ...lines.slice(endIdx + 1)]
console.log('[clean] Removed lines:', endIdx - startIdx + 1)
console.log('[clean] Remaining lines:', kept.length)
console.log('[clean] Line after removal (was', endIdx + 2, '):', JSON.stringify(kept[startIdx]))

writeFileSync(filePath, kept.join('\n'), 'utf-8')
console.log('[clean] Done!')
