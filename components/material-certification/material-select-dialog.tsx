"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Trash2 } from "lucide-react"

export interface MaterialOption {
  code: string
  name: string
  spec: string
  specDesc: string
  // 关联成品
  finishedProducts?: { code: string; name: string; spec: string }[]
  // 关联项目
  relatedProjects?: { projectNo: string; projectName: string; phase: string; pm: string }[]
}

const MATERIAL_OPTIONS: MaterialOption[] = [
  {
    code: "MAT-001", name: "铝合金支架", spec: "AL6061-T6", specDesc: "厚度2mm，表面阳极氧化处理",
    finishedProducts: [
      { code: "FP-A001", name: "光伏组件支撑系统", spec: "PVSS-2026" },
      { code: "FP-A002", name: "地面支架总成", spec: "GMS-100KW" },
    ],
    relatedProjects: [
      { projectNo: "OX012-00201G", projectName: "晶科表花一期", phase: "量产", pm: "王明" },
      { projectNo: "OX013-00101G", projectName: "上海基地扩建", phase: "测试", pm: "张伟" },
    ],
  },
  {
    code: "MAT-002", name: "光伏组件框架", spec: "SZ-FR-001", specDesc: "宽40mm，壁厚1.5mm",
    finishedProducts: [
      { code: "FP-B001", name: "光伏组件总成", spec: "550W-HM" },
    ],
    relatedProjects: [
      { projectNo: "OX013-00101G", projectName: "上海基地扩建", phase: "测试", pm: "张伟" },
    ],
  },
  {
    code: "MAT-003", name: "连接螺栓M8", spec: "M8×30-8.8", specDesc: "不锈钢304，镀锌处理",
    finishedProducts: [
      { code: "FP-C001", name: "连接件组合包", spec: "CJ-2026-STD" },
    ],
    relatedProjects: [
      { projectNo: "SYS-001", projectName: "总部机房改造", phase: "验收", pm: "赵凯" },
    ],
  },
  { code: "MAT-004", name: "密封胶条",   spec: "EPDM-5×8",  specDesc: "EPDM橡胶，耐候性好", finishedProducts: [], relatedProjects: [] },
  {
    code: "MAT-005", name: "汇流箱外壳", spec: "HLX-A300", specDesc: "IP65防护等级",
    finishedProducts: [
      { code: "FP-D001", name: "直流汇流箱", spec: "HLX-16P-1000V" },
    ],
    relatedProjects: [
      { projectNo: "OX020-00501G", projectName: "北京基地一期", phase: "量产", pm: "吴浩" },
    ],
  },
  { code: "MAT-006", name: "光伏电缆4mm²", spec: "PV1-F-4",  specDesc: "TUV认证，双绝缘", finishedProducts: [], relatedProjects: [] },
  { code: "MAT-007", name: "MC4连接器",    spec: "MC4-30A",  specDesc: "额定电流30A，IP67", finishedProducts: [], relatedProjects: [] },
  { code: "MAT-008", name: "防水接线盒",   spec: "JX-IP67",  specDesc: "ABS材质，IP67防护", finishedProducts: [], relatedProjects: [] },
  {
    code: "MAT-009", name: "太阳能玻璃",   spec: "GL-3.2T",  specDesc: "超白压花玻璃，透光率91%",
    finishedProducts: [
      { code: "FP-E001", name: "双玻光伏组件", spec: "DG-550W" },
    ],
    relatedProjects: [
      { projectNo: "OX017-00201G", projectName: "成都基地扩建", phase: "样品", pm: "王浩" },
    ],
  },
  { code: "MAT-010", name: "背板材料",     spec: "KPF-0.35", specDesc: "三层复合结构，耐候等级I", finishedProducts: [], relatedProjects: [] },
  { code: "MAT-011", name: "EVA封装胶膜",  spec: "EVA-0.5",  specDesc: "透光率≥90%，交联度≥75%", finishedProducts: [], relatedProjects: [] },
  { code: "MAT-012", name: "焊带",         spec: "HZD-0.35", specDesc: "宽1.5mm，镀锡铜带",       finishedProducts: [], relatedProjects: [] },
]

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (selected: MaterialOption[]) => void
}

export function MaterialSelectDialog({ open, onOpenChange, onConfirm }: Props) {
  const [codeQ, setCodeQ]   = useState("")
  const [nameQ, setNameQ]   = useState("")
  const [inputCode, setInputCode] = useState("")
  const [inputName, setInputName] = useState("")
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])

  const filtered = useMemo(() => {
    return MATERIAL_OPTIONS.filter(m => {
      const matchCode = codeQ ? m.code.toLowerCase().includes(codeQ.toLowerCase()) : true
      const matchName = nameQ ? m.name.includes(nameQ) : true
      return matchCode && matchName
    })
  }, [codeQ, nameQ])

  const allChecked  = filtered.length > 0 && filtered.every(m => selectedCodes.includes(m.code))
  const someChecked = filtered.some(m => selectedCodes.includes(m.code)) && !allChecked

  const toggleAll = () => {
    if (allChecked) {
      setSelectedCodes(prev => prev.filter(c => !filtered.map(m => m.code).includes(c)))
    } else {
      setSelectedCodes(prev => Array.from(new Set([...prev, ...filtered.map(m => m.code)])))
    }
  }

  const toggleOne = (code: string) => {
    setSelectedCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    )
  }

  const handleSearch = () => {
    setCodeQ(inputCode)
    setNameQ(inputName)
  }

  const handleClear = () => {
    setInputCode("")
    setInputName("")
    setCodeQ("")
    setNameQ("")
  }

  const handleConfirm = () => {
    const selected = MATERIAL_OPTIONS.filter(m => selectedCodes.includes(m.code))
    onConfirm(selected)
    setSelectedCodes([])
    handleClear()
    onOpenChange(false)
  }

  const handleCancel = () => {
    setSelectedCodes([])
    handleClear()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col"
        style={{ width: "780px", maxWidth: "90vw", height: "720px", maxHeight: "92vh" }}
      >
        <DialogHeader className="px-5 pt-4 pb-3 border-b border-[#e8e8e8]">
          <DialogTitle className="text-sm font-semibold text-[#262626]">请选择 物料</DialogTitle>
        </DialogHeader>

        {/* 搜索区 */}
        <div className="px-5 pt-4 pb-3 space-y-2.5 border-b border-[#e8e8e8]">
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#595959] whitespace-nowrap w-16 text-right flex-shrink-0">物料编码：</span>
            <Input
              className="h-7 text-xs flex-1"
              placeholder="请输入物料编码"
              value={inputCode}
              onChange={e => setInputCode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#595959] whitespace-nowrap w-16 text-right flex-shrink-0">物料名称：</span>
            <Input
              className="h-7 text-xs flex-1"
              placeholder="请输入物料名称"
              value={inputName}
              onChange={e => setInputName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <div className="flex items-center gap-2 pl-[76px]">
            <Button size="sm" className="h-7 text-xs px-4 bg-[#1677ff] hover:bg-[#0958d9] gap-1.5" onClick={handleSearch}>
              <Search className="h-3.5 w-3.5" /> 搜索
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs px-4 gap-1.5" onClick={handleClear}>
              <Trash2 className="h-3.5 w-3.5" /> 清空
            </Button>
          </div>
        </div>

        {/* 已选提示 */}
        {selectedCodes.length > 0 && (
          <div className="px-5 py-1.5 bg-[#e6f4ff] border-b border-[#bae0ff] text-xs text-[#1677ff]">
            已选择 {selectedCodes.length} 条
          </div>
        )}

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#f5f7fa] sticky top-0 z-10">
              <tr className="border-b border-[#e8e8e8]">
                <th className="px-3 py-2.5 w-10 text-center">
                  <Checkbox
                    checked={allChecked}
                    ref={(el) => {
                      if (el) (el as HTMLButtonElement & { indeterminate?: boolean }).indeterminate = someChecked
                    }}
                    onCheckedChange={toggleAll}
                    className="h-3.5 w-3.5"
                  />
                </th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] w-8">#</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">物料编码</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">物料名称</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">规格型号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959]">规格说明</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-[#bfbfbf]">暂无数据</td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const checked = selectedCodes.includes(item.code)
                  return (
                    <tr
                      key={item.code}
                      onClick={() => toggleOne(item.code)}
                      className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                        checked
                          ? "bg-[#e6f4ff]"
                          : idx % 2 === 0 ? "bg-white hover:bg-[#f5f9ff]" : "bg-[#fafafa] hover:bg-[#f5f9ff]"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-center" onClick={e => e.stopPropagation()}>
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleOne(item.code)}
                          className="h-3.5 w-3.5"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center text-[#8c8c8c]">{idx + 1}</td>
                      <td className="px-3 py-2.5 text-[#1677ff] font-medium whitespace-nowrap">{item.code}</td>
                      <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{item.name}</td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.spec}</td>
                      <td className="px-3 py-2.5 text-[#595959]">
                        <span className="line-clamp-1">{item.specDesc}</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 关联成品 & 项目信息展示区 */}
        {selectedCodes.length > 0 && (() => {
          const selectedItems = MATERIAL_OPTIONS.filter(m => selectedCodes.includes(m.code))
          const allFinished = selectedItems.flatMap(m => (m.finishedProducts ?? []).map(fp => ({ ...fp, fromCode: m.code })))
          const allProjects = selectedItems.flatMap(m => (m.relatedProjects ?? []).map(p  => ({ ...p,  fromCode: m.code })))
          const hasFinished = allFinished.length > 0
          const hasProjects = allProjects.length > 0
          if (!hasFinished && !hasProjects) return null
          return (
            <div className="border-t border-[#e8e8e8] bg-[#fafafa] px-5 py-3 space-y-3 max-h-[220px] overflow-y-auto flex-shrink-0">
              {hasFinished && (
                <div>
                  <p className="text-xs font-semibold text-[#262626] mb-1.5">关联成品</p>
                  <table className="w-full text-xs border border-[#e8e8e8] border-collapse bg-white rounded overflow-hidden">
                    <thead className="bg-[#f0f5ff]">
                      <tr>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">来源物料</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">成品编码</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">成品名称</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">规格型号</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allFinished.map((fp, i) => (
                        <tr key={i} className="border-b border-[#f0f0f0] last:border-0">
                          <td className="px-3 py-1.5 text-[#1677ff]">{fp.fromCode}</td>
                          <td className="px-3 py-1.5 text-[#1677ff] font-medium">{fp.code}</td>
                          <td className="px-3 py-1.5 text-[#262626]">{fp.name}</td>
                          <td className="px-3 py-1.5 text-[#595959]">{fp.spec}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {hasProjects && (
                <div>
                  <p className="text-xs font-semibold text-[#262626] mb-1.5">关联项目</p>
                  <table className="w-full text-xs border border-[#e8e8e8] border-collapse bg-white rounded overflow-hidden">
                    <thead className="bg-[#f6ffed]">
                      <tr>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">来源物料</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">项目号</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">项目名称</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">阶段</th>
                        <th className="px-3 py-1.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">PM</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allProjects.map((p, i) => (
                        <tr key={i} className="border-b border-[#f0f0f0] last:border-0">
                          <td className="px-3 py-1.5 text-[#1677ff]">{p.fromCode}</td>
                          <td className="px-3 py-1.5 text-[#1677ff] font-medium">{p.projectNo}</td>
                          <td className="px-3 py-1.5 text-[#262626]">{p.projectName}</td>
                          <td className="px-3 py-1.5">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              p.phase === '量产' ? 'bg-[#e6fffb] text-[#13c2c2]' :
                              p.phase === '测试' ? 'bg-[#fff7e6] text-[#fa8c16]' :
                              p.phase === '样品' ? 'bg-[#f0f5ff] text-[#2f54eb]' :
                              'bg-[#f9f0ff] text-[#722ed1]'
                            }`}>{p.phase}</span>
                          </td>
                          <td className="px-3 py-1.5 text-[#595959]">{p.pm}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })()}

        {/* 底部按钮 */}
        <div className="px-5 py-3 border-t border-[#e8e8e8] flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="h-7 text-xs px-5" onClick={handleCancel}>取消</Button>
          <Button size="sm" className="h-7 text-xs px-5 bg-[#1677ff] hover:bg-[#0958d9]" onClick={handleConfirm}>确定</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
