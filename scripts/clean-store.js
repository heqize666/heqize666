const fs = require('fs')
const path = require('path')

// Try multiple possible paths
const candidates = [
  '/vercel/share/v0-project/lib/super-bom-store.ts',
  path.resolve(process.cwd(), 'lib/super-bom-store.ts'),
  path.resolve(__dirname, '../lib/super-bom-store.ts'),
]
let filePath = null
for (const c of candidates) {
  if (fs.existsSync(c)) { filePath = c; break }
}
if (!filePath) { console.error('File not found in:', candidates); process.exit(1) }
console.log('[clean] Processing:', filePath)

const content = fs.readFileSync(filePath, 'utf-8')
const lines = content.split('\n')
console.log('[clean] Total lines:', lines.length)

let startIdx = -1
let endIdx = -1

for (let i = 0; i < lines.length; i++) {
  if (startIdx === -1 && lines[i].includes('_DEAD_CODE_BLOCK')) {
    startIdx = (lines[i - 1] && lines[i - 1].includes('eslint-disable')) ? i - 1 : i
    console.log('[clean] Dead block start at line:', startIdx + 1, '->', JSON.stringify(lines[startIdx].substring(0, 80)))
  }
  if (endIdx === -1 && lines[i].includes('dead block end')) {
    endIdx = i
    console.log('[clean] Dead block end at line:', endIdx + 1, '->', JSON.stringify(lines[endIdx].substring(0, 80)))
  }
}

if (startIdx === -1 || endIdx === -1) {
  console.error('[clean] ERROR: Could not find boundaries. Dumping relevant lines:')
  lines.forEach(function(l, i) {
    if (l.includes('DEAD') || l.includes('dead') || l.includes('genId')) {
      console.log('  ' + (i + 1) + ': ' + JSON.stringify(l.substring(0, 80)))
    }
  })
  process.exit(1)
}

var kept = lines.slice(0, startIdx).concat(lines.slice(endIdx + 1))
console.log('[clean] Removed:', endIdx - startIdx + 1, 'lines')
console.log('[clean] Remaining:', kept.length, 'lines')
if (kept[startIdx]) {
  console.log('[clean] First kept line after gap:', JSON.stringify(kept[startIdx].substring(0, 80)))
}

fs.writeFileSync(filePath, kept.join('\n'), 'utf-8')
console.log('[clean] Done!')
