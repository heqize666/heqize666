#!/usr/bin/env python3
"""删除 super-bom-store.ts 第 2745~3103 行（0-indexed: 2744~3102）的垃圾代码。"""
import os, glob as g

candidates = g.glob("/*/super-bom-store.ts") + g.glob("/*/*/super-bom-store.ts") + \
             g.glob("/*/*/*/super-bom-store.ts") + g.glob("/*/*/*/*/super-bom-store.ts")

f = None
for c in candidates:
    if os.path.exists(c):
        f = c
        break

if not f:
    print("NOT FOUND. Trying find...")
    import subprocess
    r = subprocess.run(['find', '/', '-name', 'super-bom-store.ts', '-not', '-path', '*/node_modules/*'], 
                      capture_output=True, text=True, timeout=10)
    lines_found = r.stdout.strip().split('\n')
    for l in lines_found:
        if l and os.path.exists(l):
            f = l
            break

if not f:
    raise FileNotFoundError("super-bom-store.ts not found")

print(f"Found: {f}")
with open(f, 'r', encoding='utf-8') as fh:
    lines = fh.readlines()

print(f"Total lines: {len(lines)}")
print(f"Line 2744 (0-indexed): {lines[2744].rstrip()!r}")
print(f"Line 3103 (0-indexed): {lines[3103].rstrip()!r}")

# Keep lines 0~2744 and 3103~end
kept = lines[:2745] + lines[3103:]
print(f"After removal: {len(kept)} lines (removed {len(lines)-len(kept)})")

with open(f, 'w', encoding='utf-8') as fh:
    fh.writelines(kept)
print("Done!")
