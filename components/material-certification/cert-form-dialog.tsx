"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Trash2, Upload, X, FileText } from "lucide-react"
import type { CertificationRecord } from "./index"
import { MaterialSelectDialog, type MaterialOption } from "./material-select-dialog"

// ——— 业务信息行类型 ———
interface BusinessRow {
  id: string
  accumulatedCount: string
  needSpecialApproval: string
  projectGroup: string
  supplierName: string
  importReasons: string[]
  importReasonDetail: string
  productDesc: string
  funcRequirement: string
  substituteRelation: string
  substituteCode: string
  substituteName: string
  substituteSpec: string
  substituteBrand: string
  // 物料明细字段（来自 image1 表格）
  materialCode: string
  materialName: string
  importValuePct: string
  supplierCode: string
  supplierType: string
  supplierStatus: string
  manufacturerName: string
  manufacturerCert: string
  manufacturerTable: string
  manufacturerSpec: string
}

const IMPORT_REASON_OPTIONS = [
  '降本增效', '破坏供给', '创新方案',
  '客户指定', '扩充产能', '提升质量',
  '国外品牌转国产化', '其他',
]

const EMPTY_BUSINESS_ROW = (): BusinessRow => ({
  id: Date.now().toString(),
  accumulatedCount: '',
  needSpecialApproval: '是',
  projectGroup: '',
  supplierName: '',
  importReasons: ['其他'],
  importReasonDetail: '',
  productDesc: '',
  funcRequirement: '',
  substituteRelation: '无',
  substituteCode: '',
  substituteName: '',
  substituteSpec: '',
  substituteBrand: '',
  materialCode: '',
  materialName: '',
  importValuePct: '',
  supplierCode: '',
  supplierType: '生产商',
  supplierStatus: '',
  manufacturerName: '',
  manufacturerCert: '',
  manufacturerTable: '',
  manufacturerSpec: '',
})

const MOCK_BUSINESS_ROWS: BusinessRow[] = [
  {
    id: 'b1',
    accumulatedCount: '',
    needSpecialApproval: '是',
    projectGroup: 'LPD308-84601PD',
    supplierName: '',
    importReasons: ['其他'],
    importReasonDetail: '',
    productDesc: '海外项目客户新增需求',
    funcRequirement: '扩散机型使用',
    substituteRelation: '无',
    substituteCode: '',
    substituteName: 'DSG-750kVA 0.48/0.38',
    substituteSpec: '',
    substituteBrand: '',
    materialCode: '530104000043',
    materialName: '三相T式隔离变压器',
    importValuePct: '',
    supplierCode: 'VEN19950',
    supplierType: '生产商',
    supplierStatus: '',
    manufacturerName: '北京泰恒达电气设备有限公司',
    manufacturerCert: 'CE认证(2).pdf',
    manufacturerTable: '',
    manufacturerSpec: 'DSG-750kVA 0.48-0.38变压器技术规范书(2)(1)(3).pdf',
  },
]

// ——— 物料明细行类型 ———
interface MaterialRow {
  id: string
  materialCode: string
  materialName: string
  importReason: string
  importReasonDetail: string
  importValue: string
  importValuePct: string
  supplierCode: string
  supplierType: string
  supplierStatus: string
  manufacturerName: string
  manufacturerCert: string
  manufacturerTable: string
  manufacturerSpec: string
}

const EMPTY_MATERIAL: MaterialRow = {
  id: "",
  materialCode: "",
  materialName: "",
  importReason: "",
  importReasonDetail: "",
  importValue: "",
  importValuePct: "",
  supplierCode: "",
  supplierType: "生产商",
  supplierStatus: "",
  manufacturerName: "",
  manufacturerCert: "",
  manufacturerTable: "",
  manufacturerSpec: "",
}

const MOCK_MATERIALS: MaterialRow[] = [
  {
    id: "m1",
    materialCode: "530104000043",
    materialName: "三相T式隔离变压器",
    importReason: "供应新需求",
    importReasonDetail: "客户指定需求",
    importValue: "",
    importValuePct: "",
    supplierCode: "VEN19950",
    supplierType: "生产商",
    supplierStatus: "",
    manufacturerName: "北京泰恒达电气设备有限公司",
    manufacturerCert: "CE认证2(2).pdf",
    manufacturerTable: "253K",
    manufacturerSpec: "DSG-750kVA 0.48-0.38变压器技术规范书(2)(1)(3).pdf",
  },
]

// ——— 节点说明块 ———
interface NodeBlockProps {
  title: string
  children: React.ReactNode
  highlight?: boolean
}
function NodeBlock({ title, children, highlight }: NodeBlockProps) {
  return (
    <div className={`border-b border-[#e8e8e8] pb-4 mb-4 ${highlight ? "bg-[#fffbe6] -mx-6 px-6 py-4 mb-0" : ""}`}>
      <h3 className="text-sm font-semibold text-[#d46b08] mb-2">{title}</h3>
      <div className="text-xs text-[#595959] leading-relaxed">{children}</div>
    </div>
  )
}

// ——— 表单字段行 ———
function FormRow({ label, required, children, half }: {
  label: string
  required?: boolean
  children: React.ReactNode
  half?: boolean
}) {
  return (
    <div className={`flex items-start gap-2 ${half ? "w-1/2" : "w-full"}`}>
      <label className="text-xs text-[#595959] whitespace-nowrap pt-1.5 w-28 flex-shrink-0">
        {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}
        {label}：
      </label>
      <div className="flex-1">{children}</div>
    </div>
  )
}

// ——— 物料明细表格 ———
function MaterialTable({
  rows,
  onChange,
  readOnly,
}: {
  rows: MaterialRow[]
  onChange: (rows: MaterialRow[]) => void
  readOnly?: boolean
}) {
  const [showMaterialDialog, setShowMaterialDialog] = useState(false)

  const addRow = () => {
    onChange([...rows, { ...EMPTY_MATERIAL, id: Date.now().toString() }])
  }
  const removeRow = (id: string) => {
    onChange(rows.filter(r => r.id !== id))
  }
  const updateRow = (id: string, key: keyof MaterialRow, val: string) => {
    onChange(rows.map(r => r.id === id ? { ...r, [key]: val } : r))
  }

  const handleMaterialConfirm = (selected: MaterialOption[]) => {
    const newRows = selected.map(m => ({
      ...EMPTY_MATERIAL,
      id: Date.now().toString() + Math.random(),
      materialCode: m.code,
      materialName: m.name,
    }))
    onChange([...rows, ...newRows])
  }

  return (
    <div className="border border-[#e8e8e8] rounded overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-max">
          <thead className="bg-[#f5f7fa]">
            <tr className="border-b border-[#e8e8e8]">
              {!readOnly && <th className="px-2 py-2 w-8 text-center"><Checkbox className="h-3.5 w-3.5" /></th>}
              <th className="px-2 py-2 text-center text-[#595959] font-medium whitespace-nowrap w-8">序号</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">物料编码</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">物料名称</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">导入原因</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">导入原因详细说明</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap w-28">导入价值<br/>(本土化例%)</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">供应商编码</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">供应商类型</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">供应商状态</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">生产商名称</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">生产商资质证明</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">生产商查表</th>
              <th className="px-2 py-2 text-left text-[#595959] font-medium whitespace-nowrap">生产商产品规格书/图纸</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={readOnly ? 13 : 14} className="px-3 py-6 text-center text-[#bfbfbf]">暂无物料</td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={row.id} className="border-b border-[#f0f0f0] hover:bg-[#f5f9ff]">
                  {!readOnly && (
                    <td className="px-2 py-1.5 text-center">
                      <Checkbox className="h-3.5 w-3.5" />
                    </td>
                  )}
                  <td className="px-2 py-1.5 text-center text-[#8c8c8c]">{idx + 1}</td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.materialCode}</span>
                      : <Input className="h-6 text-xs w-28" value={row.materialCode} onChange={e => updateRow(row.id, 'materialCode', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626] whitespace-nowrap">{row.materialName}</span>
                      : <Input className="h-6 text-xs w-28" value={row.materialName} onChange={e => updateRow(row.id, 'materialName', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.importReason}</span>
                      : <Input className="h-6 text-xs w-24" value={row.importReason} onChange={e => updateRow(row.id, 'importReason', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.importReasonDetail}</span>
                      : <Input className="h-6 text-xs w-32" value={row.importReasonDetail} onChange={e => updateRow(row.id, 'importReasonDetail', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.importValuePct ? `${row.importValuePct}%` : '-'}</span>
                      : <div className="flex items-center gap-1"><Input className="h-6 text-xs w-16" value={row.importValuePct} onChange={e => updateRow(row.id, 'importValuePct', e.target.value)} /><span className="text-xs text-[#8c8c8c]">%</span></div>}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#1677ff] font-medium">{row.supplierCode}</span>
                      : <Input className="h-6 text-xs w-24" value={row.supplierCode} onChange={e => updateRow(row.id, 'supplierCode', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.supplierType}</span> : (
                      <select className="h-6 text-xs border border-[#d9d9d9] rounded px-1 bg-white" value={row.supplierType} onChange={e => updateRow(row.id, 'supplierType', e.target.value)}>
                        <option value="生产商">生产商</option>
                        <option value="代理商">代理商</option>
                        <option value="经销商">经销商</option>
                      </select>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626]">{row.supplierStatus || '-'}</span>
                      : <Input className="h-6 text-xs w-20" value={row.supplierStatus} onChange={e => updateRow(row.id, 'supplierStatus', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {readOnly ? <span className="text-[#262626] whitespace-nowrap">{row.manufacturerName}</span>
                      : <Input className="h-6 text-xs w-36" value={row.manufacturerName} onChange={e => updateRow(row.id, 'manufacturerName', e.target.value)} />}
                  </td>
                  <td className="px-2 py-1.5">
                    {row.manufacturerCert ? (
                      <a className="flex items-center gap-1 text-[#1677ff] text-xs hover:underline whitespace-nowrap">
                        <FileText className="w-3 h-3 text-[#ff4d4f]" />
                        {row.manufacturerCert}
                      </a>
                    ) : readOnly ? <span className="text-[#bfbfbf]">-</span> : (
                      <button className="flex items-center gap-1 text-xs text-[#1677ff] border border-dashed border-[#d9d9d9] rounded px-2 py-0.5 hover:border-[#1677ff]">
                        <Upload className="w-3 h-3" />上传
                      </button>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-[#595959] text-xs">{row.manufacturerTable || '-'}</td>
                  <td className="px-2 py-1.5">
                    {row.manufacturerSpec ? (
                      <a className="flex items-center gap-1 text-[#1677ff] text-xs hover:underline whitespace-nowrap">
                        <FileText className="w-3 h-3 text-[#ff4d4f]" />
                        {row.manufacturerSpec}
                      </a>
                    ) : readOnly ? <span className="text-[#bfbfbf]">-</span> : (
                      <button className="flex items-center gap-1 text-xs text-[#1677ff] border border-dashed border-[#d9d9d9] rounded px-2 py-0.5 hover:border-[#1677ff]">
                        <Upload className="w-3 h-3" />上传
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!readOnly && (
        <div className="border-t border-[#e8e8e8] px-3 py-1.5 flex items-center gap-3">
          <button onClick={() => setShowMaterialDialog(true)} className="flex items-center gap-1 text-xs text-[#1677ff] hover:text-[#0958d9]">
            <Plus className="w-3.5 h-3.5" />新增物料
          </button>
          <button className="flex items-center gap-1 text-xs text-[#595959] hover:text-[#262626]">
            <Upload className="w-3.5 h-3.5" />批量导入
          </button>
          <span className="ml-auto text-xs text-[#8c8c8c]">共 {rows.length} 条</span>
        </div>
      )}

      <MaterialSelectDialog
        open={showMaterialDialog}
        onOpenChange={setShowMaterialDialog}
        onConfirm={handleMaterialConfirm}
      />
    </div>
  )
}

// ——— 主弹窗 ———
interface CertFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  mode: 'create' | 'edit' | 'view'
  record?: CertificationRecord
  onSave?: (data: Partial<CertificationRecord>) => void
}

export function CertFormDialog({ open, onOpenChange, mode, record, onSave }: CertFormDialogProps) {
  const isReadOnly = mode === 'view'
  const title = mode === 'create' ? '新建物料认证申请' : mode === 'edit' ? '修改物料认证申请' : '物料认证申请详情'

  const [form, setForm] = useState<Partial<CertificationRecord>>({
    serialNo: record?.serialNo || '',
    title: record?.title || '',
    applicant: record?.applicant || '王星星',
    applyDate: record?.applyDate || new Date().toISOString().slice(0, 10),
    company: record?.company || '拉普拉斯集团',
    purchaseReason: record?.purchaseReason || '',
    deliveryAddress: record?.deliveryAddress || '',
    contactPerson: record?.contactPerson || '',
    rdEngineer: record?.rdEngineer || '',
    purchaseEngineer: record?.purchaseEngineer || '',
    mcEngineer: record?.mcEngineer || '',
  })

  const [businessRows, setBusinessRows] = useState<BusinessRow[]>(
    mode === 'create' ? [EMPTY_BUSINESS_ROW()] : MOCK_BUSINESS_ROWS
  )
  const [showMaterialSelectDialog, setShowMaterialSelectDialog] = useState(false)



  const setField = (key: keyof CertificationRecord, val: string) => {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  const inputCls = `h-7 text-xs ${isReadOnly ? 'bg-[#f5f5f5] text-[#595959] border-transparent pointer-events-none' : ''}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col"
        style={{ width: "90vw", maxWidth: "90vw", height: "92vh", maxHeight: "92vh" }}
      >
        {/* 标题栏 */}
        <DialogHeader className="px-6 py-4 border-b border-[#e8e8e8] bg-white flex-shrink-0">
          <DialogTitle className="text-base font-semibold text-[#262626]">{title}</DialogTitle>
        </DialogHeader>

        {/* 内容区 */}
        <div className="flex-1 overflow-y-auto bg-white">

          {/* 顶部标题行 */}
          <div className="px-8 pt-5 pb-2 border-b border-[#e8e8e8]">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-bold text-[#262626] tracking-wide">YF02 新物料导入样品测试申请单</h2>
              <span className="text-xs text-[#595959]">流水号：<span className="font-medium text-[#262626]">{form.serialNo || '（保存后自动生成）'}</span></span>
            </div>
          </div>

          {/* OA流程文件行 */}
          <div className="border-b border-[#e8e8e8]">
            <div className="grid grid-cols-3 divide-x divide-[#e8e8e8] text-xs">
              <div className="px-6 py-2 text-center text-[#595959] font-medium">OA流程支持文件</div>
              <div className="px-6 py-2 text-center">
                <a className="text-[#1677ff] hover:underline cursor-pointer">《2.2.2.2 新物料导入样品测试管理流程》</a>
              </div>
              <div className="px-6 py-2 text-center">
                <a className="text-[#1677ff] hover:underline cursor-pointer">LPLS-LC-RD-004 A0 2.7.2.2 新物料导入样品测试管理流程</a>
              </div>
            </div>
          </div>

          <div className="px-8 py-4">
            {/* 说明 */}
            <div className="mb-4 text-xs text-[#ff4d4f] leading-relaxed">
              <p className="font-medium mb-0.5">说明：</p>
              <p>①由研发或采购工程师发起此流程；</p>
              <p>②负责填写基本信息，确保信息的真实性、准确性。</p>
            </div>

            {/* 节点1 标题 */}
            <div className="border-b border-[#e8e8e8] mb-3 pb-1">
              <span className="text-sm font-semibold text-[#d46b08]">节点1: 申请人（审核时限：/H）</span>
            </div>

            {/* 基本信息 表格式双列布局 */}
            <div className="mb-1">
              <p className="text-sm font-semibold text-[#262626] mb-2">基本信息</p>
            </div>
            <table className="w-full text-xs border border-[#e8e8e8] border-collapse mb-5">
              <colgroup>
                <col style={{ width: '140px' }} />
                <col />
                <col style={{ width: '140px' }} />
                <col />
              </colgroup>
              <tbody>
                {/* 流水号 / 紧急程度 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap"></td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8] text-[#262626]">{form.serialNo || '（保存后自动生成）'}</td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">紧急程度</td>
                  <td className="px-3 py-2 text-[#262626]">
                    {isReadOnly ? (form.purchaseReason || '变合') : (
                      <select className="h-6 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white w-full" value={form.purchaseReason || ''} onChange={e => setField('purchaseReason', e.target.value)}>
                        <option value="">请选择</option>
                        <option value="变合">变合</option>
                        <option value="紧急">紧急</option>
                        <option value="正常">正常</option>
                      </select>
                    )}
                  </td>
                </tr>
                {/* 标题 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">
                    <span className="text-[#ff4d4f] mr-0.5">*</span>标题
                  </td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8]" colSpan={3}>
                    {isReadOnly ? (
                      <span className="text-[#262626]">{form.title || '-'}</span>
                    ) : (
                      <Input className="h-6 text-xs w-full" placeholder={'自动生成，生成规则为"流程名称+申请单创建人+年月日"'} value={form.title || ''} onChange={e => setField('title', e.target.value)} />
                    )}
                  </td>
                </tr>
                {/* 申请人 / 申请日期 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">申请人</td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8] text-[#1677ff] font-medium">{form.applicant || '王星星'}</td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">申请日期</td>
                  <td className="px-3 py-2 text-[#262626]">
                    {isReadOnly ? (form.applyDate || '-') : (
                      <Input className="h-6 text-xs w-full" type="date" value={form.applyDate || ''} onChange={e => setField('applyDate', e.target.value)} />
                    )}
                  </td>
                </tr>
                {/* 所属工号 / 所属岗位 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">所属工号</td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8] text-[#262626]">SZ4408</td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">所属岗位</td>
                  <td className="px-3 py-2 text-[#262626]">采购发主管</td>
                </tr>
                {/* 所属公司 / 所属部门 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">所属公司</td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8] text-[#1677ff] font-medium">{form.company || '光伏事业部'}</td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">所属部门</td>
                  <td className="px-3 py-2 text-[#1677ff] font-medium">光伏计划采购中心/光伏战略采购部/光伏标准战略采购组</td>
                </tr>
                {/* 来源流程名称 / 来源流程单号 */}
                <tr className="border-b border-[#e8e8e8]">
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">来源流程名称</td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8]">
                    {isReadOnly ? <span className="text-[#262626]">-</span> : (
                      <Input className="h-6 text-xs w-full" placeholder="请输入来源流程名称" value={form.deliveryAddress || ''} onChange={e => setField('deliveryAddress', e.target.value)} />
                    )}
                  </td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">来源流程单号</td>
                  <td className="px-3 py-2">
                    {isReadOnly ? <span className="text-[#262626]">-</span> : (
                      <div>
                        <Input className="h-6 text-xs w-full" placeholder="请输入来源流程单号" value={form.contactPerson || ''} onChange={e => setField('contactPerson', e.target.value)} />
                        <p className="text-[10px] text-[#ff4d4f] mt-0.5">法人实体用于指定需对接的ERP 组织主体</p>
                      </div>
                    )}
                  </td>
                </tr>
                {/* 申请提出部门 / 法人实体 */}
                <tr>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">申请提出部门</td>
                  <td className="px-3 py-2 border-r border-[#e8e8e8] text-[#262626]">采购部门</td>
                  <td className="bg-[#fafafa] px-3 py-2 text-[#595959] font-medium border-r border-[#e8e8e8] whitespace-nowrap">法人实体</td>
                  <td className="px-3 py-2 text-[#262626]">光伏事业部</td>
                </tr>
              </tbody>
            </table>

            {/* 业务信息 标题 */}
            <div className="border-b border-[#e8e8e8] mb-4 pb-1">
              <span className="text-sm font-semibold text-[#262626]">业务信息</span>
            </div>

            {/* 业务信息说明 */}
            <div className="mb-3 text-xs text-[#ff4d4f] leading-relaxed">
              <p className="font-medium mb-0.5">说明：</p>
              <p>①此单为触发发单时，发起人需根据栏位【物料编码文本（触发）】选择【*物料编码】，带出物料其他信息；</p>
              <p>②此单为手动创建时，发起人根据需要选择【*物料编码】，带出物料其他信息。</p>
              <p>③栏位【是/否需要申请特批】系统判定结果为"是"时，需要发起OA【新物料特批申请单】，申请修改ERP平台的【物料申请上限】，否则会影响PR单的下达。</p>
            </div>

            {/* 业务信息表格 */}
            <div className="overflow-x-auto mb-2">
              <table className="w-full text-xs border border-[#e8e8e8] border-collapse" style={{ minWidth: '1400px' }}>
                <thead>
                  <tr className="bg-[#fafafa]">
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium w-8 whitespace-nowrap">序号</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">【累计申请数量】</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">是/否需要申请特批</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">归集项目（由研发工程师填写）</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">供应商名称</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">导入原因</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">导入原因详细说明</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">产品说明及使用场景与环境</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">功能/性能要求</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">替代料关系</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">可替物料编码</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">可替物料名称</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">可替代物料规格型号</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">可替代物料品牌</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">物料编码</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">物料名称</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">导入价值<br/>(本土化例%)</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">供应商编码</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">供应商类型</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">供应商状态</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">生产商名称</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">生产商资质证明</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">生产商查表</th>
                    <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium whitespace-nowrap">生产商产品规格书/图纸</th>
                    {!isReadOnly && (
                      <th className="px-2 py-2 border border-[#e8e8e8] text-center text-[#595959] font-medium w-10">操作</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {businessRows.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-[#f5f9ff]">
                      <td className="px-2 py-2 border border-[#e8e8e8] text-center text-[#8c8c8c]">{idx + 1}</td>
                      {/* 累计申请数量 */}
                      <td className="px-2 py-2 border border-[#e8e8e8] text-center">
                        {isReadOnly ? <span>{row.accumulatedCount || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.accumulatedCount}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, accumulatedCount: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 是/否需要申请特批 */}
                      <td className="px-2 py-2 border border-[#e8e8e8] text-center">
                        {isReadOnly ? <span>{row.needSpecialApproval}</span> : (
                          <select className="border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs bg-white outline-none w-full"
                            value={row.needSpecialApproval}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, needSpecialApproval: e.target.value } : r))}>
                            <option value="是">是</option>
                            <option value="否">否</option>
                          </select>
                        )}
                      </td>
                      {/* 归集项目 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span className="text-[#1677ff]">{row.projectGroup || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.projectGroup}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, projectGroup: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 供应商名称 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.supplierName || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.supplierName}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, supplierName: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 导入原因（多选框） */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                          {IMPORT_REASON_OPTIONS.map(opt => (
                            <label key={opt} className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                              <input
                                type="checkbox"
                                disabled={isReadOnly}
                                checked={row.importReasons.includes(opt)}
                                onChange={e => {
                                  const next = e.target.checked
                                    ? [...row.importReasons, opt]
                                    : row.importReasons.filter(r => r !== opt)
                                  setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, importReasons: next } : r))
                                }}
                                className="h-3 w-3 accent-[#1677ff]"
                              />
                              <span className="text-[11px] text-[#262626]">{opt}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                      {/* 导入原因详细说明 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.importReasonDetail || '-'}</span> : (
                          <textarea className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff] resize-none" rows={2} value={row.importReasonDetail}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, importReasonDetail: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 产品说明及使用场景与环境 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.productDesc || '-'}</span> : (
                          <textarea className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff] resize-none" rows={2} value={row.productDesc}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, productDesc: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 功能/性能要求 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.funcRequirement || '-'}</span> : (
                          <textarea className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff] resize-none" rows={2} value={row.funcRequirement}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, funcRequirement: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 替代料关系 有/无 */}
                      <td className="px-2 py-2 border border-[#e8e8e8] text-center">
                        <div className="flex flex-col gap-1 items-start">
                          {['有', '无'].map(opt => (
                            <label key={opt} className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                disabled={isReadOnly}
                                checked={row.substituteRelation === opt}
                                onChange={() => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, substituteRelation: opt } : r))}
                                className="h-3 w-3 accent-[#1677ff]"
                              />
                              <span className="text-[11px]">{opt}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                      {/* 可替物料编码 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.substituteCode || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.substituteCode}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, substituteCode: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 可替物料名称 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.substituteName || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.substituteName}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, substituteName: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 可替代物料规格型号 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.substituteSpec || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.substituteSpec}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, substituteSpec: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 可替代物料品牌 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.substituteBrand || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.substituteBrand}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, substituteBrand: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 物料编码 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span className="text-[#1677ff]">{row.materialCode || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.materialCode}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, materialCode: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 物料名称 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.materialName || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.materialName}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, materialName: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 导入价值(本土化例%) */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.importValuePct ? `${row.importValuePct}%` : '-'}</span> : (
                          <div className="flex items-center gap-0.5">
                            <input className="w-14 border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.importValuePct}
                              onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, importValuePct: e.target.value } : r))} />
                            <span className="text-xs text-[#595959]">%</span>
                          </div>
                        )}
                      </td>
                      {/* 供应商编码 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.supplierCode || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.supplierCode}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, supplierCode: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 供应商类型 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.supplierType || '-'}</span> : (
                          <select className="border border-[#d9d9d9] rounded px-1 py-0.5 text-xs bg-white outline-none w-full"
                            value={row.supplierType}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, supplierType: e.target.value } : r))}>
                            <option value="生产商">生产商</option>
                            <option value="代理商">代理商</option>
                            <option value="经销商">经销商</option>
                          </select>
                        )}
                      </td>
                      {/* 供应商状态 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.supplierStatus || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.supplierStatus}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, supplierStatus: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 生产商名称 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? <span>{row.manufacturerName || '-'}</span> : (
                          <input className="w-full border border-[#d9d9d9] rounded px-1.5 py-0.5 text-xs outline-none focus:border-[#1890ff]" value={row.manufacturerName}
                            onChange={e => setBusinessRows(prev => prev.map(r => r.id === row.id ? { ...r, manufacturerName: e.target.value } : r))} />
                        )}
                      </td>
                      {/* 生产商资质证明 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? (
                          row.manufacturerCert ? <a className="text-[#1677ff] text-xs hover:underline cursor-pointer">{row.manufacturerCert}</a> : <span>-</span>
                        ) : (
                          <button className="flex items-center gap-1 text-xs text-[#1677ff] border border-dashed border-[#d9d9d9] rounded px-2 py-0.5 hover:border-[#1677ff] whitespace-nowrap">
                            <Upload className="w-3 h-3" />上传
                          </button>
                        )}
                      </td>
                      {/* 生产商查表 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? (
                          row.manufacturerTable ? <a className="text-[#1677ff] text-xs hover:underline cursor-pointer">{row.manufacturerTable}</a> : <span>-</span>
                        ) : (
                          <button className="flex items-center gap-1 text-xs text-[#1677ff] border border-dashed border-[#d9d9d9] rounded px-2 py-0.5 hover:border-[#1677ff] whitespace-nowrap">
                            <Upload className="w-3 h-3" />上传
                          </button>
                        )}
                      </td>
                      {/* 生产商产品规格书/图纸 */}
                      <td className="px-2 py-2 border border-[#e8e8e8]">
                        {isReadOnly ? (
                          row.manufacturerSpec ? <a className="text-[#1677ff] text-xs hover:underline cursor-pointer">{row.manufacturerSpec}</a> : <span>-</span>
                        ) : (
                          <button className="flex items-center gap-1 text-xs text-[#1677ff] border border-dashed border-[#d9d9d9] rounded px-2 py-0.5 hover:border-[#1677ff] whitespace-nowrap">
                            <Upload className="w-3 h-3" />上传
                          </button>
                        )}
                      </td>
                      {!isReadOnly && (
                        <td className="px-2 py-2 border border-[#e8e8e8] text-center">
                          <button onClick={() => setBusinessRows(prev => prev.filter(r => r.id !== row.id))}
                            className="text-[#ff4d4f] hover:text-[#cf1322] p-0.5">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 底部操作按钮 */}
            {!isReadOnly && (
              <div className="flex items-center gap-3 mt-1 mb-2">
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1"
                  onClick={() => setBusinessRows(prev => [...prev, EMPTY_BUSINESS_ROW()])}>
                  <Plus className="h-3.5 w-3.5" /> 新增行
                </Button>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1 text-[#1677ff] border-[#1677ff] hover:bg-[#e6f4ff]"
                  onClick={() => setShowMaterialSelectDialog(true)}>
                  <Plus className="h-3.5 w-3.5" /> 新增物料
                </Button>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                  <Upload className="h-3.5 w-3.5" /> 批量导入
                </Button>
                <span className="ml-auto text-xs text-[#8c8c8c]">共 {businessRows.length} 条</span>
              </div>
            )}

            <MaterialSelectDialog
              open={showMaterialSelectDialog}
              onOpenChange={setShowMaterialSelectDialog}
              onConfirm={(selected) => {
                const newRows = selected.map(m => ({
                  ...EMPTY_BUSINESS_ROW(),
                  id: Date.now().toString() + Math.random(),
                  materialCode: m.code,
                  materialName: m.name,
                }))
                setBusinessRows(prev => [...prev, ...newRows])
              }}
            />
          </div>

        </div>

        {/* 底部按钮 */}
        <div className="flex-shrink-0 border-t border-[#e8e8e8] bg-white px-6 py-3 flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="h-8 px-4 text-xs" onClick={() => onOpenChange(false)}>
            {isReadOnly ? '关闭' : '取消'}
          </Button>
          {!isReadOnly && (
            <Button size="sm" className="h-8 px-4 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
              onClick={() => onSave?.({ ...form, status: '审核中' })}>
              提交审核
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
