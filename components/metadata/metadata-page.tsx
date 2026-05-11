"use client"

import { useState, useMemo } from "react"
import {
  Plus, Trash2, X, Search, ChevronRight,
  Tag, ListFilter, PenLine, Check, Info,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useMetadataStore,
  ALL_CATEGORIES,
  type AttributeDefinition,
  type AttributeValueOption,
} from "@/lib/metadata-store"

// ── 新建/编辑属性弹窗 ─────────────────────────────────────────────

interface AttrDefFormProps {
  initial?: Partial<AttributeDefinition>
  onSave: (data: Omit<AttributeDefinition, "id">) => void
  onClose: () => void
}

function AttrDefForm({ initial, onSave, onClose }: AttrDefFormProps) {
  const [key, setKey] = useState(initial?.key ?? "")
  const [category, setCategory] = useState(initial?.category ?? ALL_CATEGORIES[0] ?? "")
  const [customCategory, setCustomCategory] = useState("")
  const [valueType, setValueType] = useState<"enum" | "free">(initial?.valueType ?? "enum")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [newVal, setNewVal] = useState("")
  const [values, setValues] = useState<AttributeValueOption[]>(initial?.values ?? [])

  const effectiveCategory = category === "__new__" ? customCategory : category

  const handleAddValue = () => {
    const v = newVal.trim()
    if (!v || values.some(x => x.value === v)) return
    setValues(prev => [...prev, { id: `val-new-${Date.now()}`, value: v, sortOrder: prev.length + 1 }])
    setNewVal("")
  }
  const handleRemoveValue = (id: string) => setValues(prev => prev.filter(v => v.id !== id))

  const handleSave = () => {
    if (!key.trim()) return
    onSave({
      key: key.trim(),
      category: effectiveCategory,
      valueType,
      values,
      description,
      isActive: true,
      sortOrder: initial?.sortOrder ?? 999,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-xl shadow-2xl w-[520px] max-h-[90vh] flex flex-col overflow-hidden border border-[#e8eaed]">
        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0f0f0]">
          <div>
            <h3 className="text-[14px] font-semibold text-[#1a1a1a]">
              {initial?.id ? "编辑属性定义" : "新建属性定义"}
            </h3>
            <p className="text-[12px] text-[#8c8c8c] mt-0.5">定义属性键和枚举值集合，供超级BOM选配使用</p>
          </div>
          <button onClick={onClose} className="text-[#bbb] hover:text-[#595959] transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 表单内容 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* 属性键名 */}
          <div>
            <label className="block text-[12px] font-medium text-[#595959] mb-1.5">
              属性键名 <span className="text-[#ff4d4f]">*</span>
            </label>
            <input
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder="如：材质、品牌、电压"
              className="w-full h-8 text-[13px] border border-[#d9d9d9] rounded-md px-3 outline-none focus:border-[#1677ff] focus:ring-1 focus:ring-[#1677ff]/20"
            />
          </div>

          {/* 分类 */}
          <div>
            <label className="block text-[12px] font-medium text-[#595959] mb-1.5">所属分类</label>
            <div className="flex gap-2">
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="flex-1 h-8 text-[13px] border border-[#d9d9d9] rounded-md px-2 outline-none focus:border-[#1677ff] bg-white"
              >
                {ALL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                <option value="__new__">+ 新增分类</option>
              </select>
              {category === "__new__" && (
                <input
                  value={customCategory}
                  onChange={e => setCustomCategory(e.target.value)}
                  placeholder="分类名称"
                  className="flex-1 h-8 text-[13px] border border-[#1677ff] rounded-md px-3 outline-none ring-1 ring-[#1677ff]/20"
                />
              )}
            </div>
          </div>

          {/* 值类型 */}
          <div>
            <label className="block text-[12px] font-medium text-[#595959] mb-1.5">值类型</label>
            <div className="flex gap-3">
              {(["enum", "free"] as const).map(t => (
                <label key={t} className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors text-[12px]",
                  valueType === t ? "border-[#1677ff] bg-[#e6f4ff] text-[#1677ff]" : "border-[#e8e8e8] text-[#595959] hover:border-[#91caff]"
                )}>
                  <input type="radio" className="hidden" checked={valueType === t} onChange={() => setValueType(t)} />
                  <div className={cn(
                    "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center",
                    valueType === t ? "border-[#1677ff] bg-[#1677ff]" : "border-[#d9d9d9]"
                  )}>
                    {valueType === t && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  {t === "enum" ? "枚举值（下拉选择）" : "自由输入"}
                </label>
              ))}
            </div>
          </div>

          {/* 枚举值列表 */}
          {valueType === "enum" && (
            <div>
              <label className="block text-[12px] font-medium text-[#595959] mb-1.5">
                枚举值集合
                <span className="text-[11px] text-[#8c8c8c] ml-2 font-normal">共 {values.length} 个值</span>
              </label>
              <div className="flex flex-wrap gap-1.5 p-3 bg-[#fafafa] rounded-lg border border-[#f0f0f0] min-h-[52px] mb-2">
                {values.length === 0 && (
                  <span className="text-[11px] text-[#bbb] self-center">暂无枚举值，请在下方添加</span>
                )}
                {values.map(v => (
                  <span key={v.id} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#e6f4ff] border border-[#91caff] text-[11px] text-[#1677ff]">
                    {v.value}
                    <button onClick={() => handleRemoveValue(v.id)} className="text-[#91caff] hover:text-[#1677ff]">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newVal}
                  onChange={e => setNewVal(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAddValue()}
                  placeholder="输入枚举值，回车添加"
                  className="flex-1 h-7 text-[12px] border border-[#d9d9d9] rounded px-2.5 outline-none focus:border-[#1677ff]"
                />
                <button
                  onClick={handleAddValue}
                  className="h-7 px-3 text-[11px] bg-[#1677ff] text-white rounded hover:bg-[#0958d9] flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" />添加
                </button>
              </div>
            </div>
          )}

          {/* 描述 */}
          <div>
            <label className="block text-[12px] font-medium text-[#595959] mb-1.5">说明（可选）</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              placeholder="描述此属性的含义或使用场景"
              className="w-full text-[12px] border border-[#d9d9d9] rounded-md px-3 py-2 outline-none focus:border-[#1677ff] resize-none"
            />
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#f0f0f0] bg-[#fafafa]">
          <button onClick={onClose} className="h-8 px-4 text-[12px] border border-[#d9d9d9] text-[#595959] rounded-md hover:border-[#1677ff] hover:text-[#1677ff] transition-colors">
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={!key.trim()}
            className={cn(
              "h-8 px-4 text-[12px] rounded-md font-medium transition-colors",
              key.trim() ? "bg-[#1677ff] text-white hover:bg-[#0958d9]" : "bg-[#f0f0f0] text-[#bbb] cursor-not-allowed"
            )}
          >
            保存属性定义
          </button>
        </div>
      </div>
    </div>
  )
}

// ── 枚举值快速编辑（行内） ────────────────────────────────────────

function InlineValueEditor({ def }: { def: AttributeDefinition }) {
  const { addValue, deleteValue } = useMetadataStore()
  const [input, setInput] = useState("")
  const [adding, setAdding] = useState(false)

  const handleAdd = () => {
    const v = input.trim()
    if (!v || def.values.some(x => x.value === v)) return
    addValue(def.id, v)
    setInput("")
    setAdding(false)
  }

  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {def.values.map(v => (
        <span key={v.id} className="group inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f0f7ff] border border-[#c3dcff] text-[11px] text-[#1677ff]">
          {v.value}
          <button
            onClick={() => deleteValue(def.id, v.id)}
            className="text-[#c3dcff] hover:text-[#ff4d4f] opacity-0 group-hover:opacity-100 transition-all"
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </span>
      ))}
      {adding ? (
        <div className="flex items-center gap-1">
          <input
            autoFocus
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleAdd(); if (e.key === "Escape") setAdding(false) }}
            className="h-5 w-20 text-[11px] border border-[#1677ff] rounded-full px-2 outline-none"
          />
          <button onClick={handleAdd} className="text-[#1677ff] hover:text-[#0958d9]"><Check className="h-3 w-3" /></button>
          <button onClick={() => setAdding(false)} className="text-[#bbb] hover:text-[#ff4d4f]"><X className="h-3 w-3" /></button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-0.5 h-5 px-2 rounded-full border border-dashed border-[#91caff] text-[10px] text-[#1677ff] hover:bg-[#e6f4ff] transition-colors"
        >
          <Plus className="h-2.5 w-2.5" />值
        </button>
      )}
    </div>
  )
}

// ── 主页面 ────────────────────────────────────────────────────────

export function MetadataPage() {
  const { definitions, addDefinition, updateDefinition, deleteDefinition } = useMetadataStore()

  const [activeCategory, setActiveCategory] = useState<string>("all")
  const [searchKeyword, setSearchKeyword] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingDef, setEditingDef] = useState<AttributeDefinition | null>(null)

  // 统计各分类数量
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const d of definitions) {
      map[d.category] = (map[d.category] ?? 0) + 1
    }
    return map
  }, [definitions])

  const categories = useMemo(() => {
    return Array.from(new Set(definitions.map(d => d.category))).sort()
  }, [definitions])

  const filtered = useMemo(() => {
    let list = definitions
    if (activeCategory !== "all") list = list.filter(d => d.category === activeCategory)
    if (searchKeyword.trim()) {
      const q = searchKeyword.trim().toLowerCase()
      list = list.filter(d =>
        d.key.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.values.some(v => v.value.toLowerCase().includes(q))
      )
    }
    return list.sort((a, b) => a.sortOrder - b.sortOrder)
  }, [definitions, activeCategory, searchKeyword])

  const handleSave = (data: Omit<AttributeDefinition, "id">) => {
    if (editingDef) {
      updateDefinition(editingDef.id, data)
    } else {
      addDefinition(data)
    }
    setShowForm(false)
    setEditingDef(null)
  }

  return (
    <div className="flex flex-1 overflow-hidden bg-[#f5f7fa]">
      {/* 左侧分类栏 */}
      <aside className="w-[200px] shrink-0 bg-white border-r border-[#e8eaed] flex flex-col overflow-y-auto">
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <p className="text-[11px] font-semibold text-[#8c8c8c] uppercase tracking-wider">属性分类</p>
        </div>
        <nav className="flex-1 py-2 px-2">
          <button
            onClick={() => setActiveCategory("all")}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12px] transition-colors mb-0.5",
              activeCategory === "all"
                ? "bg-[#e6f4ff] text-[#1677ff] font-medium"
                : "text-[#595959] hover:bg-[#f5f5f5]"
            )}
          >
            <span className="flex items-center gap-2">
              <ListFilter className="h-3.5 w-3.5 shrink-0" />
              全部属性
            </span>
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
              activeCategory === "all" ? "bg-[#1677ff] text-white" : "bg-[#f0f0f0] text-[#8c8c8c]"
            )}>
              {definitions.length}
            </span>
          </button>

          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12px] transition-colors mb-0.5",
                activeCategory === cat
                  ? "bg-[#e6f4ff] text-[#1677ff] font-medium"
                  : "text-[#595959] hover:bg-[#f5f5f5]"
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{cat}</span>
              </span>
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0",
                activeCategory === cat ? "bg-[#1677ff] text-white" : "bg-[#f0f0f0] text-[#8c8c8c]"
              )}>
                {categoryCounts[cat] ?? 0}
              </span>
            </button>
          ))}
        </nav>
      </aside>

      {/* 右侧主内容区 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部工具栏 */}
        <div className="shrink-0 flex items-center justify-between px-5 py-3 bg-white border-b border-[#e8eaed]">
          <div className="flex items-center gap-3">
            <h2 className="text-[14px] font-semibold text-[#1a1a1a]">标准元数据管理</h2>
            <span className="text-[11px] text-[#8c8c8c] px-2 py-0.5 bg-[#f5f5f5] rounded-full">
              {filtered.length} 个属性定义
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* 搜索框 */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#bbb]" />
              <input
                value={searchKeyword}
                onChange={e => setSearchKeyword(e.target.value)}
                placeholder="搜索属性键或枚举值"
                className="h-8 pl-8 pr-3 w-[200px] text-[12px] border border-[#e0e4ec] rounded-lg outline-none focus:border-[#1677ff] focus:w-[240px] transition-all bg-[#fafafa] focus:bg-white"
              />
            </div>
            <button
              onClick={() => { setEditingDef(null); setShowForm(true) }}
              className="flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-[#1677ff] text-white rounded-lg hover:bg-[#0958d9] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              新建属性
            </button>
          </div>
        </div>

        {/* 表格区 */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* 说明卡片 */}
          <div className="flex items-start gap-2 bg-[#e6f7ff] border border-[#91caff] rounded-lg px-4 py-2.5 mb-4">
            <Info className="h-3.5 w-3.5 text-[#1677ff] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#1677ff] leading-relaxed">
              此处维护的属性键和枚举值会同步到超级BOM的选配料件编辑界面，
              为属性键名提供下拉选择，为属性值提供枚举集合。
              <strong className="ml-1">自由输入</strong>类型的属性支持在BOM中手动填写。
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-[#bbb]">
              <Tag className="h-10 w-10 mb-3 text-[#e0e0e0]" />
              <p className="text-[13px]">暂无属性定义</p>
              <p className="text-[11px] mt-1">点击右上角"新建属性"创建第一个属性</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-[#e8eaed] overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#fafafa] border-b border-[#f0f0f0]">
                    <th className="text-left text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5 w-[110px]">属性键名</th>
                    <th className="text-left text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5 w-[110px]">所属分类</th>
                    <th className="text-left text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5 w-[80px]">值类型</th>
                    <th className="text-left text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5">枚举值集合</th>
                    <th className="text-left text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5 w-[80px]">状态</th>
                    <th className="text-right text-[11px] font-semibold text-[#8c8c8c] px-4 py-2.5 w-[100px]">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((def, idx) => (
                    <tr
                      key={def.id}
                      className={cn(
                        "border-b border-[#f5f5f5] group hover:bg-[#fafcff] transition-colors",
                        idx === filtered.length - 1 && "border-b-0"
                      )}
                    >
                      {/* 属性键名 */}
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-semibold text-[#1a1a1a]">{def.key}</span>
                        </div>
                        {def.description && (
                          <p className="text-[10px] text-[#8c8c8c] mt-0.5 leading-relaxed line-clamp-2">{def.description}</p>
                        )}
                      </td>

                      {/* 分类 */}
                      <td className="px-4 py-3 align-top">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f5f5f5] text-[11px] text-[#595959]">
                          <Tag className="h-2.5 w-2.5 shrink-0" />
                          {def.category}
                        </span>
                      </td>

                      {/* 值类型 */}
                      <td className="px-4 py-3 align-top">
                        <span className={cn(
                          "text-[10px] px-2 py-0.5 rounded-full border font-medium",
                          def.valueType === "enum"
                            ? "bg-[#f0f7ff] border-[#91caff] text-[#1677ff]"
                            : "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d]"
                        )}>
                          {def.valueType === "enum" ? "枚举" : "自由"}
                        </span>
                      </td>

                      {/* 枚举值集合（可行内添加/删除） */}
                      <td className="px-4 py-3 align-top">
                        {def.valueType === "enum" ? (
                          <InlineValueEditor def={def} />
                        ) : (
                          <span className="text-[11px] text-[#bbb] italic">自由输入，无枚举限制</span>
                        )}
                      </td>

                      {/* 状态 */}
                      <td className="px-4 py-3 align-top">
                        <button
                          onClick={() => updateDefinition(def.id, { isActive: !def.isActive })}
                          className={cn(
                            "text-[10px] px-2 py-0.5 rounded-full border font-medium transition-colors",
                            def.isActive
                              ? "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d] hover:bg-[#fafafa] hover:border-[#d9d9d9] hover:text-[#8c8c8c]"
                              : "bg-[#fff1f0] border-[#ffa39e] text-[#cf1322] hover:bg-[#f6ffed] hover:border-[#b7eb8f] hover:text-[#389e0d]"
                          )}
                        >
                          {def.isActive ? "启用" : "停用"}
                        </button>
                      </td>

                      {/* 操作 */}
                      <td className="px-4 py-3 align-top text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          <button
                            onClick={() => { setEditingDef(def); setShowForm(true) }}
                            className="h-6 w-6 flex items-center justify-center rounded text-[#8c8c8c] hover:text-[#1677ff] hover:bg-[#e6f4ff] transition-colors"
                            title="编辑"
                          >
                            <PenLine className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteDefinition(def.id)}
                            className="h-6 w-6 flex items-center justify-center rounded text-[#8c8c8c] hover:text-[#ff4d4f] hover:bg-[#fff1f0] transition-colors"
                            title="删除"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 新建/编辑弹窗 */}
      {showForm && (
        <AttrDefForm
          initial={editingDef ?? undefined}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingDef(null) }}
        />
      )}
    </div>
  )
}
