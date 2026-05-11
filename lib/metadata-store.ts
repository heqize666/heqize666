"use client"

import { create } from "zustand"

// ── 类型定义 ──────────────────────────────────────────────────────

export interface AttributeValueOption {
  id: string
  value: string      // 枚举值，如 "S304"
  label?: string     // 可选的显示名称
  sortOrder: number  // 排序
}

export interface AttributeDefinition {
  id: string
  key: string                    // 属性键名，如 "材质"
  label?: string                 // 显示名（默认同 key）
  category: string               // 所属分类，如 "物理特性"、"电气参数"
  valueType: "enum" | "free"    // enum=枚举值，free=自由输入
  values: AttributeValueOption[] // 枚举值列表（free 时忽略）
  description?: string
  isActive: boolean
  sortOrder: number
}

// ── Mock 初始数据 ─────────────────────────────────────────────────

const INITIAL_DEFINITIONS: AttributeDefinition[] = [
  // ── 物理特性 ──────────────────────────────────────────────────
  {
    id: "attr-cai-zhi",
    key: "材质", category: "物理特性", valueType: "enum",
    isActive: true, sortOrder: 1,
    values: [
      { id: "cz-001", value: "S304",      sortOrder: 1 },
      { id: "cz-002", value: "S316",      sortOrder: 2 },
      { id: "cz-003", value: "Cr20Ni80",  sortOrder: 3 },
      { id: "cz-004", value: "1260纤维",  sortOrder: 4 },
      { id: "cz-005", value: "1350纤维",  sortOrder: 5 },
      { id: "cz-006", value: "莫来石",    sortOrder: 6 },
    ],
  },
  {
    id: "attr-pin-pai",
    key: "品牌", category: "供应商信息", valueType: "enum",
    isActive: true, sortOrder: 2,
    values: [
      { id: "pp-001", value: "505",   sortOrder: 1 },
      { id: "pp-002", value: "110",   sortOrder: 2 },
      { id: "pp-003", value: "东方",  sortOrder: 3 },
      { id: "pp-004", value: "铁姆肯", sortOrder: 4 },
      { id: "pp-005", value: "NSK",   sortOrder: 5 },
      { id: "pp-006", value: "SKF",   sortOrder: 6 },
    ],
  },
  {
    id: "attr-dian-ya",
    key: "电压", category: "电气参数", valueType: "enum",
    isActive: true, sortOrder: 3,
    values: [
      { id: "dy-001", value: "220V",  sortOrder: 1 },
      { id: "dy-002", value: "380V",  sortOrder: 2 },
      { id: "dy-003", value: "660V",  sortOrder: 3 },
      { id: "dy-004", value: "48V",   sortOrder: 4 },
      { id: "dy-005", value: "24V",   sortOrder: 5 },
    ],
  },
  {
    id: "attr-gong-lv",
    key: "功率", category: "电气参数", valueType: "enum",
    isActive: true, sortOrder: 4,
    values: [
      { id: "gl-001", value: "高功率",   sortOrder: 1 },
      { id: "gl-002", value: "标准功率", sortOrder: 2 },
      { id: "gl-003", value: "低功率",   sortOrder: 3 },
      { id: "gl-004", value: "380W",    sortOrder: 4 },
      { id: "gl-005", value: "550W",    sortOrder: 5 },
      { id: "gl-006", value: "750W",    sortOrder: 6 },
    ],
  },
  {
    id: "attr-hou-du",
    key: "厚度", category: "尺寸规格", valueType: "enum",
    isActive: true, sortOrder: 5,
    values: [
      { id: "hd-001", value: "T80",  sortOrder: 1 },
      { id: "hd-002", value: "T15",  sortOrder: 2 },
      { id: "hd-003", value: "T50",  sortOrder: 3 },
      { id: "hd-004", value: "T100", sortOrder: 4 },
    ],
  },
  {
    id: "attr-mi-du",
    key: "密度等级", category: "物理特性", valueType: "enum",
    isActive: true, sortOrder: 6,
    values: [
      { id: "md-001", value: "标准",   sortOrder: 1 },
      { id: "md-002", value: "高密度", sortOrder: 2 },
      { id: "md-003", value: "轻质",   sortOrder: 3 },
    ],
  },
  {
    id: "attr-yong-tu",
    key: "用途", category: "应用场景", valueType: "enum",
    isActive: true, sortOrder: 7,
    values: [
      { id: "yt-001", value: "大垫块", sortOrder: 1 },
      { id: "yt-002", value: "小垫块", sortOrder: 2 },
      { id: "yt-003", value: "高温炉", sortOrder: 3 },
      { id: "yt-004", value: "通用",   sortOrder: 4 },
    ],
  },
  {
    id: "attr-gong-ying-shang",
    key: "供应商", category: "供应商信息", valueType: "enum",
    isActive: true, sortOrder: 8,
    values: [
      { id: "gys-001", value: "鲁阳",  sortOrder: 1 },
      { id: "gys-002", value: "华耀",  sortOrder: 2 },
      { id: "gys-003", value: "山东华耀", sortOrder: 3 },
      { id: "gys-004", value: "烟台万隆", sortOrder: 4 },
    ],
  },
  {
    id: "attr-chui-jian",
    key: "垫块类型", category: "应用场景", valueType: "enum",
    isActive: true, sortOrder: 9,
    values: [
      { id: "dk-001", value: "大垫块", sortOrder: 1 },
      { id: "dk-002", value: "小垫块", sortOrder: 2 },
      { id: "dk-003", value: "异形垫块", sortOrder: 3 },
    ],
  },
  {
    id: "attr-ying-du",
    key: "硬度等级", category: "物理特性", valueType: "enum",
    isActive: true, sortOrder: 10,
    values: [
      { id: "yd-001", value: "标准", sortOrder: 1 },
      { id: "yd-002", value: "轻质", sortOrder: 2 },
      { id: "yd-003", value: "硬质", sortOrder: 3 },
    ],
  },
  {
    id: "attr-lu-xing",
    key: "炉型", category: "应用场景", valueType: "free",
    isActive: true, sortOrder: 11,
    values: [],
    description: "炉型编号，如 1350-400，自由输入",
  },
  {
    id: "attr-gui-ge",
    key: "规格", category: "尺寸规格", valueType: "free",
    isActive: true, sortOrder: 12,
    values: [],
    description: "产品规格尺寸，自由输入",
  },
  {
    id: "attr-gong-yi",
    key: "工艺", category: "工艺参数", valueType: "enum",
    isActive: true, sortOrder: 13,
    values: [
      { id: "gy-001", value: "XT-S",   sortOrder: 1 },
      { id: "gy-002", value: "XT-H",   sortOrder: 2 },
      { id: "gy-003", value: "标准工艺", sortOrder: 3 },
    ],
  },
  {
    id: "attr-shao-jie",
    key: "煅烧温度", category: "工艺参数", valueType: "enum",
    isActive: true, sortOrder: 14,
    values: [
      { id: "sj-001", value: "1000°C", sortOrder: 1 },
      { id: "sj-002", value: "1100°C", sortOrder: 2 },
      { id: "sj-003", value: "1200°C", sortOrder: 3 },
      { id: "sj-004", value: "1350°C", sortOrder: 4 },
    ],
  },
]

export const ALL_CATEGORIES = Array.from(
  new Set(INITIAL_DEFINITIONS.map(d => d.category))
).sort()

// ── Store ─────────────────────────────────────────────────────────

interface MetadataStore {
  definitions: AttributeDefinition[]

  // 查询
  getDefinition: (key: string) => AttributeDefinition | undefined
  getValuesForKey: (key: string) => AttributeValueOption[]
  getAllKeys: () => string[]
  getKeysByCategory: (category: string) => AttributeDefinition[]

  // 增删改
  addDefinition: (def: Omit<AttributeDefinition, "id">) => void
  updateDefinition: (id: string, patch: Partial<AttributeDefinition>) => void
  deleteDefinition: (id: string) => void

  // 枚举值操作
  addValue: (defId: string, value: string) => void
  updateValue: (defId: string, valueId: string, patch: Partial<AttributeValueOption>) => void
  deleteValue: (defId: string, valueId: string) => void
  reorderValues: (defId: string, orderedIds: string[]) => void
}

export const useMetadataStore = create<MetadataStore>((set, get) => ({
  definitions: INITIAL_DEFINITIONS,

  getDefinition: (key) => get().definitions.find(d => d.key === key),
  getValuesForKey: (key) => get().definitions.find(d => d.key === key)?.values ?? [],
  getAllKeys: () => get().definitions.filter(d => d.isActive).map(d => d.key),
  getKeysByCategory: (cat) => get().definitions.filter(d => d.category === cat),

  addDefinition: (def) => {
    const id = `attr-${Date.now()}`
    set(s => ({ definitions: [...s.definitions, { ...def, id }] }))
  },

  updateDefinition: (id, patch) => {
    set(s => ({
      definitions: s.definitions.map(d => d.id === id ? { ...d, ...patch } : d),
    }))
  },

  deleteDefinition: (id) => {
    set(s => ({ definitions: s.definitions.filter(d => d.id !== id) }))
  },

  addValue: (defId, value) => {
    const id = `val-${Date.now()}`
    set(s => ({
      definitions: s.definitions.map(d => {
        if (d.id !== defId) return d
        const sortOrder = (d.values[d.values.length - 1]?.sortOrder ?? 0) + 1
        return { ...d, values: [...d.values, { id, value, sortOrder }] }
      }),
    }))
  },

  updateValue: (defId, valueId, patch) => {
    set(s => ({
      definitions: s.definitions.map(d => {
        if (d.id !== defId) return d
        return { ...d, values: d.values.map(v => v.id === valueId ? { ...v, ...patch } : v) }
      }),
    }))
  },

  deleteValue: (defId, valueId) => {
    set(s => ({
      definitions: s.definitions.map(d => {
        if (d.id !== defId) return d
        return { ...d, values: d.values.filter(v => v.id !== valueId) }
      }),
    }))
  },

  reorderValues: (defId, orderedIds) => {
    set(s => ({
      definitions: s.definitions.map(d => {
        if (d.id !== defId) return d
        const sorted = orderedIds
          .map((vid, i) => {
            const v = d.values.find(x => x.id === vid)
            return v ? { ...v, sortOrder: i + 1 } : null
          })
          .filter(Boolean) as AttributeValueOption[]
        return { ...d, values: sorted }
      }),
    }))
  },
}))
