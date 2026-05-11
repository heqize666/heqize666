"use client"

import { useState } from "react"
import { X, Download, FileText, Clock, Link2, Pencil, Plus, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { type ChangeRequest } from "@/lib/change-types"

interface ECNDetailDialogProps {
  open: boolean
  item: ChangeRequest | null
  onClose: () => void
  onEdit?: (item: ChangeRequest) => void
}

// ---- 共用小组件 ----
function FieldRow({ label, value, wide = false }: { label: string; value?: string | null; wide?: boolean }) {
  return (
    <div className={cn("grid items-center gap-3", wide ? "grid-cols-[160px_1fr]" : "grid-cols-[140px_1fr]")}>
      <span className="text-xs text-[#8c8c8c] text-right shrink-0">{label}：</span>
      <span className="text-xs text-[#262626]">{value || '-'}</span>
    </div>
  )
}

function TwoCol({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-10 gap-y-3">{children}</div>
}

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="border-b border-[#e8e8e8] pb-2 mb-4">
      <span className="text-sm font-medium text-[#262626]">{title}</span>
      {sub && <span className="ml-2 text-xs text-[#8c8c8c]">{sub}</span>}
    </div>
  )
}

function NodeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-[#e8e8e8] rounded-md overflow-hidden mb-6">
      <div className="px-4 py-2.5 bg-[#fafafa] border-b border-[#e8e8e8] text-sm font-medium text-[#262626]">{title}</div>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </div>
  )
}

function NoteText({ lines }: { lines: string[] }) {
  return (
    <div className="bg-[#fffbe6] border border-[#ffe58f] rounded px-3 py-2 mb-3">
      <p className="text-xs font-medium text-[#595959] mb-1">说明：</p>
      {lines.map((line, i) => (
        <p key={i} className="text-xs text-[#d4380d] leading-relaxed">{i + 1}. {line}</p>
      ))}
    </div>
  )
}

function SelectPlaceholder({ label }: { label: string }) {
  return (
    <span className="text-xs text-[#bfbfbf]">请选择 {label}</span>
  )
}

function RadioGroup({ name, value, options }: { name: string; value?: string; options: string[] }) {
  return (
    <div className="flex items-center gap-4">
      {options.map(opt => (
        <label key={opt} className="flex items-center gap-1.5 text-xs text-[#333] cursor-pointer">
          <input type="radio" name={name} defaultChecked={value === opt} readOnly className="w-3.5 h-3.5 accent-[#1677ff]" />
          {opt}
        </label>
      ))}
    </div>
  )
}

// ---- EBOM 明细附表 mock 数据 ----
const MOCK_EBOM_ROWS = [
  {
    op: '变更前', reformCode: '', gatherProject: 'GZD048-00103PD',
    childCode: '530606001448', childName: '步进电机动力线·C...', childAttr: '外购', childSpec: 'CABLEM-RZ5M0',
    parentCode: '300301036652', parentName: '南邻M2花盖下料...', parentSpec: 'LXA-9SW-FLAG-A...', parentAttr: '自制',
    numerator: '2.0', stdQty: 'OE-10', transit: 184, wip: 184,
    inStock: 306, transitDisposal: '无', stockDisposal: '无', wipDisposal: '无', returnDisposal: '无',
    reformType: '', machineCode: 'GZD048(001N)',
  },
  {
    op: '变更后', reformCode: '', gatherProject: 'GZD048-00103PD',
    childCode: '530606001448', childName: '步进电机动力线·C...', childAttr: '外购', childSpec: 'CABLEM-RZ5M0',
    parentCode: '300301036652', parentName: '南邻M2花盖下料...', parentSpec: 'LXA-9SW-FLAG-A...', parentAttr: '自制',
    numerator: '3.0', stdQty: 'OE-10', transit: 184, wip: 184,
    inStock: 306, transitDisposal: '无', stockDisposal: '无', wipDisposal: '无', returnDisposal: '无',
    reformType: '', machineCode: 'GZD048(001N)',
  },
  {
    op: '新增', reformCode: '', gatherProject: 'GZD048-00103PD',
    childCode: '510505000169', childName: '二合一步进驱动器...', childAttr: '外购', childSpec: '2CL3-EC507T',
    parentCode: '300301036652', parentName: '南邻M2花盖下料...', parentSpec: 'LXA-9SW-FLAG-A...', parentAttr: '自制',
    numerator: '1.0', stdQty: '', transit: 0, wip: 132,
    inStock: 132, transitDisposal: '无', stockDisposal: '无', wipDisposal: '无', returnDisposal: '无',
    reformType: '', machineCode: 'GZD048(001N)',
  },
  {
    op: '变更前', reformCode: '', gatherProject: 'GZD048-00103PD',
    childCode: '13.07.06.0001', childName: '步进电机编码线...', childAttr: '外购', childSpec: 'CABLEM-BM5M0',
    parentCode: '300301036652', parentName: '南邻M2花盖下料...', parentSpec: 'LXA-9SW-FLAG-A...', parentAttr: '自制',
    numerator: '1.0', stdQty: 'OE-10', transit: 141, wip: 141,
    inStock: 186, transitDisposal: '无', stockDisposal: '无', wipDisposal: '无', returnDisposal: '无',
    reformType: '', machineCode: 'GZD048(001N)',
  },
  {
    op: '变更后', reformCode: '', gatherProject: 'GZD048-00103PD',
    childCode: '13.07.06.0001', childName: '步进电机编码线...', childAttr: '外购', childSpec: 'CABLEM-BM5M0',
    parentCode: '300301036652', parentName: '南邻M2花盖下料...', parentSpec: 'LXA-9SW-FLAG-A...', parentAttr: '自制',
    numerator: '2.0', stdQty: 'OE-10', transit: 141, wip: 141,
    inStock: 186, transitDisposal: '无', stockDisposal: '无', wipDisposal: '无', returnDisposal: '无',
    reformType: '', machineCode: 'GZD048(001N)',
  },
]

const OP_COLOR: Record<string, { text: string; bg: string }> = {
  '变更前': { text: '#595959', bg: '#f5f5f5' },
  '变更后': { text: '#1677ff', bg: '#e6f4ff' },
  '新增':   { text: '#52c41a', bg: '#f6ffed' },
  '删除':   { text: '#f5222d', bg: '#fff1f0' },
}

// 处置方式下拉选项
const DISPOSAL_OPTIONS = ['无', '报废', '退货', '让步接收', '使用完毕']

function DisposalSelect({ value }: { value: string }) {
  return (
    <select
      defaultValue={value}
      className="text-xs border border-[#d9d9d9] rounded px-1.5 py-1 text-[#595959] bg-white min-w-[70px] focus:outline-none focus:border-[#1677ff]"
    >
      {DISPOSAL_OPTIONS.map(o => <option key={o}>{o}</option>)}
    </select>
  )
}

export function ECNDetailDialog({ open, item, onClose, onEdit }: ECNDetailDialogProps) {
  const [ebomTab, setEbomTab] = useState<'ebom' | 'pbom' | 'auxiliary'>('ebom')
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())

  if (!item) return null

  const isECN = item.changeType === 'ECN'

  const toggleRow = (i: number) => {
    setSelectedRows(prev => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  // 附表信息内联区块（嵌入申请信息底部）
  const attachInlineBlock = (
    <div className="mt-2">
      {/* 区块标题 */}
      <div className="border-b border-[#e8e8e8] pb-2 mb-3">
        <span className="text-sm font-medium text-[#262626]">附表信息</span>
      </div>

      {/* 子 Tab 切换 */}
      <div className="flex gap-0 border-b border-[#e8e8e8] mb-0">
        {(['ebom', 'pbom', 'auxiliary'] as const).map((t) => {
          const labels: Record<string, string> = { ebom: 'EBOM明细附表', pbom: 'PBOM附表', auxiliary: '辅料清单附表' }
          return (
            <button
              key={t}
              onClick={() => setEbomTab(t)}
              className={cn(
                "px-5 py-2.5 text-xs border-b-2 -mb-px transition-colors",
                ebomTab === t
                  ? "border-[#1677ff] text-[#1677ff] font-medium"
                  : "border-transparent text-[#595959] hover:text-[#262626]"
              )}
            >
              {labels[t]}
            </button>
          )
        })}
      </div>

      {/* EBOM明细附表 */}
      {ebomTab === 'ebom' && (
        <div>
          <div className="px-0 py-2 bg-[#f6f6f6] border-b border-[#e8e8e8] text-xs text-[#595959]">
            选择归集项目后会自动携带项目中所有机台，若需要调整变更的机台信息，请在右侧 选择机台 中进行调整
          </div>
          <div className="flex items-center gap-2 py-2.5 border-b border-[#e8e8e8]">
            <Button size="sm" variant="outline" className="h-7 text-xs border-[#d9d9d9] text-[#595959] gap-1 px-3">批量设置归集项目</Button>
            <Button size="sm" variant="outline" className="h-7 text-xs text-[#fa8c16] border-[#fa8c16] hover:bg-[#fff7e6] gap-1 px-3">
              <Plus className="h-3 w-3" />创建关联关系
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs border-[#d9d9d9] text-[#595959] gap-1 px-3">
              <Upload className="h-3 w-3" />导出
            </Button>
            <button className="ml-auto w-7 h-7 flex items-center justify-center border border-[#d9d9d9] rounded text-[#595959] hover:bg-[#f5f5f5] text-sm">⟳</button>
          </div>
          <div className="overflow-x-auto">
            <table className="border-collapse text-xs w-full" style={{ minWidth: 1800 }}>
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="border border-[#e8e8e8] px-2 py-2 w-8">
                    <input type="checkbox" className="w-3.5 h-3.5 accent-[#1677ff]" />
                  </th>
                  {[
                    '变更操作/行标识','改制编码','归集项目','子项物料编码','子项物料名称','子项物料属性',
                    '子规格型号','父项物料编码','父项物料名称','父项规格型号','父项物料属性',
                    '用量分子','标准用量','在途数量','在制数量','在库数量',
                    '在途处理方式','在库处理方式','在制处理方式','退料处理方式',
                    '改制类型','机台编码','操作',
                  ].map(col => (
                    <th key={col} className="border border-[#e8e8e8] px-2 py-2 text-left font-medium text-[#595959] whitespace-nowrap"
                      style={{ minWidth: col === '操作' ? 120 : col.includes('名称') || col.includes('型号') ? 130 : 100 }}>
                      {col.includes('处理方式') ? <span className="flex items-center gap-1">{col} <span className="text-[#bfbfbf]">⌄</span></span> : col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MOCK_EBOM_ROWS.map((row, i) => {
                  const opStyle = OP_COLOR[row.op] || { text: '#595959', bg: 'transparent' }
                  return (
                    <tr key={i} className={cn("hover:bg-[#fafafa]", selectedRows.has(i) ? 'bg-[#e6f4ff]' : '')}>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-center">
                        <input type="checkbox" checked={selectedRows.has(i)} onChange={() => toggleRow(i)} className="w-3.5 h-3.5 accent-[#1677ff]" />
                      </td>
                      <td className="border border-[#f0f0f0] px-2 py-2 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium" style={{ color: opStyle.text, backgroundColor: opStyle.bg }}>{row.op}</span>
                      </td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959]">{row.reformCode || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#1677ff] cursor-pointer whitespace-nowrap">{row.gatherProject}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.childCode}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 max-w-[130px]"><span className="block truncate" title={row.childName}>{row.childName}</span></td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.childAttr}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.childSpec}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.parentCode}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 max-w-[130px]"><span className="block truncate" title={row.parentName}>{row.parentName}</span></td>
                      <td className="border border-[#f0f0f0] px-2 py-2 max-w-[130px]"><span className="block truncate" title={row.parentSpec}>{row.parentSpec}</span></td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.parentAttr}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] text-center">{row.numerator}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] text-center">{row.stdQty || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] text-center">{row.transit || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] text-center">{row.wip || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] text-center">{row.inStock || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-1"><DisposalSelect value={row.transitDisposal} /></td>
                      <td className="border border-[#f0f0f0] px-2 py-1"><DisposalSelect value={row.stockDisposal} /></td>
                      <td className="border border-[#f0f0f0] px-2 py-1"><DisposalSelect value={row.wipDisposal} /></td>
                      <td className="border border-[#f0f0f0] px-2 py-1"><DisposalSelect value={row.returnDisposal} /></td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.reformType || '-'}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 text-[#595959] whitespace-nowrap">{row.machineCode}</td>
                      <td className="border border-[#f0f0f0] px-2 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button className="flex items-center gap-0.5 text-[11px] text-[#1677ff] hover:underline">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>编辑
                          </button>
                          <button className="flex items-center gap-0.5 text-[11px] text-[#1677ff] hover:underline">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>选择机台
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {ebomTab === 'pbom' && (
        <div className="py-12 flex items-center justify-center text-[#8c8c8c]">
          <div className="text-center"><FileText className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" /><p className="text-sm">暂无PBOM附表数据</p></div>
        </div>
      )}
      {ebomTab === 'auxiliary' && (
        <div className="py-12 flex items-center justify-center text-[#8c8c8c]">
          <div className="text-center"><FileText className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" /><p className="text-sm">暂无辅料清单附表数据</p></div>
        </div>
      )}
    </div>
  )

  // 申请信息 Tab 内容
  const applicationContent = (
    <div className="p-6 space-y-6 overflow-auto h-full">
      {/* 流水号 + 流程支持文件 */}
      <div className="space-y-3">
        <FieldRow label="流水号" value={item.flowCode || item.changeNo} />
        <div className="grid grid-cols-[140px_1fr] items-center gap-3">
          <span className="text-xs text-[#8c8c8c] text-right shrink-0">流程支持文件：</span>
          <div className="flex flex-wrap gap-3">
            {(item.flowSupportFiles || []).length > 0 ? (
              (item.flowSupportFiles || []).map((f, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#1677ff]" />
                  <span className="text-xs text-[#1677ff] cursor-pointer hover:underline">{f.name}</span>
                  <button className="flex items-center gap-0.5 text-[10px] text-[#1677ff] hover:underline">
                    <Download className="h-3 w-3" /> 下载
                  </button>
                </div>
              ))
            ) : (
              <span className="text-xs text-[#999]">暂无文件</span>
            )}
          </div>
        </div>
      </div>

      {/* 基础信息 */}
      <div>
        <SectionTitle title="基础信息" />
        <div className="space-y-3">
          <FieldRow label="流程标题" value={item.title} />
          <TwoCol>
            <FieldRow label="变更方案_研发工程师" value={item.changeSchemeEngineer || item.requestor} wide />
            <FieldRow label="版本升级" value={(item as any).versionUpgrade || '否'} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="归属项目经理" value={item.projectManagerOwner || item.projectManager} />
            <FieldRow label="申请日期" value={item.createDate} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="申请工号" value={item.employeeId} />
            <FieldRow label="申请人岗位" value={item.applicantPosition || item.position} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="所属公司" value={item.company} />
            <FieldRow label="所属部门" value={item.applicantDept || item.department} />
          </TwoCol>
          <TwoCol>
            <div className="grid grid-cols-[140px_1fr] items-center gap-3">
              <span className="text-xs text-[#8c8c8c] text-right shrink-0">对应工程变更ECR编号：</span>
              <span className="text-xs text-[#1677ff] cursor-pointer hover:underline">{item.linkedECRNo || <SelectPlaceholder label="对应工程变更ECR编号" />}</span>
            </div>
            <FieldRow label="PLM流程编码" value={item.plmCode || item.bomMaterialCode} />
          </TwoCol>
        </div>
      </div>

      {/* 业务信息 */}
      <div>
        <SectionTitle title="业务信息" />
        <div className="space-y-3">
          <TwoCol>
            <FieldRow label="变更类型" value={item.ecrChangeType || item.ecrType} />
            <FieldRow label="紧急程度" value={item.changeDegree || item.priority} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="影响程度" value={item.changeImpact} />
            <FieldRow label="变更影响设备类别" value={item.groupRdSample} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="ECN评估预分配产品线" value={item.ecnProductLine} wide />
            <FieldRow label="变更方式" value={item.changeMethod} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="需求类型" value={item.demandType} />
            <FieldRow label="影响分类" value={item.impactCategory} />
          </TwoCol>
          <TwoCol>
            <FieldRow label="变更需求的原因一级分类" value={(item as any).reasonLevel1} wide />
            <FieldRow label="变更需求的原因二级分类" value={(item as any).reasonLevel2} wide />
          </TwoCol>
          <div className="grid grid-cols-[140px_1fr] items-start gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0 pt-0.5">变更需求的原因原因描述：</span>
            <span className="text-xs text-[#262626] whitespace-pre-wrap leading-relaxed">{(item as any).reasonDescription || item.description || '-'}</span>
          </div>
        </div>
      </div>

      {/* 节点0 项目经理审核 */}
      <NodeSection title="节点0 项目经理审核">
        <NoteText lines={['确认变更计划涉及机台数量。']} />
        <div className="text-xs text-[#8c8c8c]">EBOM明细附表与项目机台信息：</div>
        <div className="h-6" />
      </NodeSection>

      {/* 节点1.1 MC工程师审核 */}
      <NodeSection title="节点1.1 MC工程师审核">
        <NoteText lines={[
          '审批变更计划执行情况，附页【变更流程_EBOM明细】中归集项目、机台编码；',
          '机台状态、数量；',
          '确认厂内/外设备上电情况MC着到已上电就在场外执行ECN变更；MC看到上电就在厂内执行ECN变更；',
          '确认附页【变更流程_变更影响单据】信息是否完整、正确及后续是否继续执行。',
        ]} />
        <div className="text-xs text-[#8c8c8c]">EBOM明细附表与项目机台信息：</div>
        <div className="h-6" />
      </NodeSection>

      {/* 节点1.2 PE工程师审核 */}
      <NodeSection title="节点1.2 PE工程师审核-确认生产制造可执行">
        <NoteText lines={[
          '提交PBOM变更明细、辅料清单变更变更对���明细；确认EBOM变更明细中"改制类型"字段是否可行；如不可行请回研发做修改；如可行，请对应修改。',
        ]} />
        <TwoCol>
          <div className="grid grid-cols-[140px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">制造工艺成本影响：</span>
            <SelectPlaceholder label="制造工艺成本影响" />
          </div>
          <FieldRow label="工艺成本说明" value={item.processCoastNote} />
        </TwoCol>
        <TwoCol>
          <FieldRow label="可执行性说明" value={item.executabilityNote} />
          <FieldRow label="单台标准工时" value={item.standardWorkHours} />
        </TwoCol>
      </NodeSection>

      {/* 节点3.2 PE工程师-上传PBOM变更明细 */}
      <NodeSection title="节点3.2 PE工程师-上传PBOM变更明细">
        <NoteText lines={['提交PBOM变更明细、辅料清单变更变更对比明细。']} />
        <div className="text-xs text-[#8c8c8c] mb-1">PBOM附表：</div>
        <div className="h-4" />
        <div className="text-xs text-[#8c8c8c] mb-1">辅料清单附表：</div>
        <div className="h-4" />
      </NodeSection>

      {/* 节点4.1 MC工程师执行 */}
      <NodeSection title="节点4.1 MC工程师执行">
        <NoteText lines={[
          '在ERP上根据项目厂内未出机台已上电、机台未上电、厂外已出机情况，将工程变更涉及及物料更新到对应的机台工单中；',
          '当工程变更涉及及增加物料时，系统运算MRP，并在ERP上适时追加采购申请单；',
          '当工程变更涉及及减少物料时，如采购申请单对应采购订单已在途，线下及时通知采购取消召回在途物料；如果在途物料供应商回复已生产无法取消，应该提供照片等证明；如采购申请单还未转换成采购订单，ERP上及时取消采购申请单；',
          '当工程变更涉及及改制时，如需追供应商改制，则在ERP系统当中下达委外工单；如需厂内生产自己改制的不产生费用的，则在ECR中下达自制作返工单。',
        ]} />
        <TwoCol>
          <div className="grid grid-cols-[130px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">变更执行地点：</span>
            <SelectPlaceholder label="变更执行地点" />
          </div>
          <FieldRow label="执行地点补充说明" value={item.executeLocationNote} />
        </TwoCol>
        <TwoCol>
          <div className="grid grid-cols-[130px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">减少物料处置方式：</span>
            <SelectPlaceholder label="减少物料处置方式" />
          </div>
          <FieldRow label="减少物料采购需求单号" value={item.reduceMaterialPoNo} />
        </TwoCol>
        <TwoCol>
          <div className="grid grid-cols-[130px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">新增物料处置方式：</span>
            <span className="text-xs text-[#262626]">新增采购需求单</span>
          </div>
          <FieldRow label="新增物料处置_补充说明" value={item.addMaterialDisposalNote} />
        </TwoCol>
        <TwoCol>
          <div className="grid grid-cols-[130px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">改制处置方式：</span>
            <SelectPlaceholder label="改制处置方式" />
          </div>
          <FieldRow label="改制处置方式_补充说明" value={item.reformDisposalNote} />
        </TwoCol>
      </NodeSection>

      {/* 节点4.2 售后工程师 */}
      <NodeSection title="节点4.2 售后工程师">
        <NoteText lines={['评估确认受影响模块对调试进度的影响。']} />
        <TwoCol>
          <div className="grid grid-cols-[160px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">受影响模块是否影响调试进度：</span>
            <RadioGroup name="debugProgress" value={item.affectsDebugProgress} options={['否', '是']} />
          </div>
          <FieldRow label="调试进度影响说明" value={item.debugProgressNote} />
        </TwoCol>
        <TwoCol>
          <div className="grid grid-cols-[160px_1fr] items-center gap-3">
            <span className="text-xs text-[#8c8c8c] text-right shrink-0">受影响模块是否需售后返工：</span>
            <RadioGroup name="aftersales" value={item.needsAfterSalesRework} options={['否', '是']} />
          </div>
          <FieldRow label="领退料说明" value={item.materialReturnNote} />
        </TwoCol>
      </NodeSection>

      {/* 附表信息 - 内联嵌入，位于节点4.2之后 */}
      {attachInlineBlock}
    </div>
  )



  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="w-[98vw] h-[95vh] max-w-none sm:max-w-none p-0 gap-0 overflow-hidden flex flex-col"
        showCloseButton={false}
      >
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#e8e8e8] bg-[#fafafa] shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-medium text-[#262626]">工程变更ECO评审单</h2>
            <div className="flex items-center gap-2 text-[#bfbfbf]">
              <Link2 className="h-4 w-4 cursor-pointer hover:text-[#1677ff]" />
              <Clock className="h-4 w-4 cursor-pointer hover:text-[#1677ff]" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs border-[#d9d9d9] text-[#595959] hover:border-[#1677ff] hover:text-[#1677ff]"
                onClick={() => onEdit(item)}
              >
                <Pencil className="h-3.5 w-3.5 mr-1" />
                编辑内容
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-[#8c8c8c] hover:text-[#262626]"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* 主 Tab 区域 */}
        <Tabs defaultValue="application" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start px-6 pt-3 pb-0 bg-white border-b border-[#e8e8e8] rounded-none h-auto gap-0 shrink-0">
            {[
              { value: 'application', label: '申请信息' },
              { value: 'flow', label: '流转信息' },
              { value: 'tracking', label: '流程跟踪' },
            ].map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="px-6 py-2.5 text-sm data-[state=active]:text-[#1677ff] data-[state=active]:border-b-2 data-[state=active]:border-[#1677ff] data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none bg-transparent"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* 申请信息 - 单一滚动区，附表信息内联在底部 */}
          <TabsContent value="application" className="flex-1 overflow-auto m-0">
            {applicationContent}
          </TabsContent>

          {/* 流转信息 */}
          <TabsContent value="flow" className="flex-1 overflow-auto m-0 p-6">
            {item.flowRecords && item.flowRecords.length > 0 ? (
              <div className="relative pl-6">
                <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-[#e8e8e8]" />
                <div className="space-y-6">
                  {item.flowRecords.map((record) => (
                    <div key={record.id} className="relative">
                      <div className="absolute -left-6 top-0 w-4 h-4 rounded-full bg-[#faad14] border-2 border-white shadow-sm" />
                      <div className="text-sm text-[#8c8c8c] mb-2">{record.timestamp}</div>
                      <div className="bg-white border border-[#e8e8e8] rounded p-4 ml-2 max-w-[600px]">
                        <div className="text-sm text-[#1677ff]">
                          {record.operator} 在 [{record.startTime}] 开始处理 [{record.stepName}] 环节
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-[#8c8c8c]">
                <FileText className="h-12 w-12 mx-auto mb-4 text-[#d9d9d9]" />
                <p className="text-sm">暂无流转信息</p>
              </div>
            )}
          </TabsContent>

          {/* 流程跟踪 */}
          <TabsContent value="tracking" className="flex-1 overflow-auto m-0 p-6">
            <div className="border border-[#e8e8e8] rounded p-4 bg-[#f6ffed]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#52c41a] flex items-center justify-center text-white text-sm font-medium">1</div>
                <div>
                  <div className="text-sm font-medium text-[#262626]">{item.currentNodeName || item.currentStep || '待开始'}</div>
                  <div className="text-xs text-[#8c8c8c]">当前节点 · {item.flowStatus || '未发起'}</div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
