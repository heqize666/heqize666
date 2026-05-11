"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MaterialPickerDialog, type FlowMaterial } from "@/components/material-cert-flow/material-picker-dialog"
import { mockProjects } from "@/lib/ebom-types"
import { type EBOMRecord } from "@/lib/ebom-types"

interface CreateEBOMDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (data: Omit<EBOMRecord, 'id' | 'createDate' | 'updateDate' | 'bomStatus' | 'checkoutStatus' | 'checkoutBy'>) => void
}

const EMPTY_FORM = {
  materialCode: '',
  materialName: '',
  specModel: '',
  brand: '',
  material: '',
  surfaceTreatment: '',
  heatTreatment: '',
  oldMaterialCode: '',
  erpVersion: '',
  revisionVersion: 'V01',
  processVersion: 'V1.0',
  isEffective: true,
  remark: '',
  linkedProjectCode: '',
  linkedProjectName: '',
}

export function CreateEBOMDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateEBOMDialogProps) {
  const [formData, setFormData] = useState({ ...EMPTY_FORM })
  const [showMaterialPicker, setShowMaterialPicker] = useState(false)

  const handleMaterialConfirm = (items: FlowMaterial[]) => {
    if (items.length === 0) return
    const m = items[0]
    setFormData(prev => ({
      ...prev,
      materialCode: m.code,
      materialName: m.name,
      specModel: m.spec || prev.specModel,
    }))
  }

  const handleProjectChange = (projectCode: string) => {
    if (projectCode === '__none__') {
      setFormData(prev => ({ ...prev, linkedProjectCode: '', linkedProjectName: '' }))
      return
    }
    const proj = mockProjects.find(p => p.projectCode === projectCode)
    setFormData(prev => ({
      ...prev,
      linkedProjectCode: proj?.projectCode ?? '',
      linkedProjectName: proj?.projectName ?? '',
    }))
  }

  const handleSubmit = () => {
    if (!formData.materialCode || !formData.materialName) return
    onCreate(formData)
    setFormData({ ...EMPTY_FORM })
    onOpenChange(false)
  }

  const handleCancel = () => {
    setFormData({ ...EMPTY_FORM })
    onOpenChange(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b border-[#e5e9ef] pb-3">
            <DialogTitle>新增EBOM</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-3">
            {/* 基本信息 */}
            <section className="space-y-4">
              <h3 className="text-sm font-medium text-[#333] border-l-2 border-[#4a90d9] pl-2">基本信息</h3>

              {/* 物料编码 + 物料名称 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-[#666] block mb-1">
                    物料编码 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1.5">
                    <Input
                      placeholder="请输入物料编码"
                      value={formData.materialCode}
                      onChange={e => setFormData(prev => ({ ...prev, materialCode: e.target.value }))}
                      className="h-9 flex-1"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 px-2.5 border-[#d9d9d9] text-[#555] hover:bg-[#f5f5f5] shrink-0"
                      onClick={() => setShowMaterialPicker(true)}
                      title="从物料库选择"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">
                    物料名称 <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="请输入物料名称"
                    value={formData.materialName}
                    onChange={e => setFormData(prev => ({ ...prev, materialName: e.target.value }))}
                    className="h-9"
                  />
                </div>
              </div>

              {/* 规格型号 + 品牌 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-[#666] block mb-1">规格型号</label>
                  <Input
                    placeholder="请输入规格型号"
                    value={formData.specModel}
                    onChange={e => setFormData(prev => ({ ...prev, specModel: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">品牌</label>
                  <Input
                    placeholder="请输入品牌"
                    value={formData.brand}
                    onChange={e => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                    className="h-9"
                  />
                </div>
              </div>

              {/* 材质 + 表面处理 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-[#666] block mb-1">材质</label>
                  <Input
                    placeholder="请输入材质"
                    value={formData.material}
                    onChange={e => setFormData(prev => ({ ...prev, material: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">表面处理</label>
                  <Input
                    placeholder="请输入表面处理"
                    value={formData.surfaceTreatment}
                    onChange={e => setFormData(prev => ({ ...prev, surfaceTreatment: e.target.value }))}
                    className="h-9"
                  />
                </div>
              </div>

              {/* 热处理 + 旧物料编码 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-[#666] block mb-1">热处理</label>
                  <Input
                    placeholder="请输入热处理"
                    value={formData.heatTreatment}
                    onChange={e => setFormData(prev => ({ ...prev, heatTreatment: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">旧物料编码</label>
                  <Input
                    placeholder="请输入旧物料编码"
                    value={formData.oldMaterialCode}
                    onChange={e => setFormData(prev => ({ ...prev, oldMaterialCode: e.target.value }))}
                    className="h-9"
                  />
                </div>
              </div>

              {/* 关联项目 */}
              <div>
                <label className="text-sm text-[#666] block mb-1">关联项目</label>
                <Select
                  value={formData.linkedProjectCode || '__none__'}
                  onValueChange={handleProjectChange}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="请选择关联项目（可选）" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-[#aaa]">— 不关联项目 —</SelectItem>
                    {mockProjects.map(p => (
                      <SelectItem key={p.id} value={p.projectCode}>
                        <span className="font-mono text-[#1677ff] mr-2">{p.projectCode}</span>
                        <span className="text-[#333]">{p.projectName}</span>
                        <span className={
                          "ml-2 text-[11px] " +
                          (p.status === '进行中' ? 'text-green-600' : p.status === '已完成' ? 'text-[#999]' : 'text-amber-600')
                        }>
                          {p.status}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.linkedProjectCode && (
                  <p className="mt-1 text-xs text-[#888]">
                    已关联：{formData.linkedProjectName}（{formData.linkedProjectCode}）
                    — 若表格中存在与该项目绑定的 EBOM，将自动作为子节点挂载到新建 EBOM 下。
                  </p>
                )}
              </div>
            </section>

            {/* 版本信息 */}
            <section className="space-y-4 pt-1">
              <h3 className="text-sm font-medium text-[#333] border-l-2 border-[#4a90d9] pl-2">版本信息</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-[#666] block mb-1">ERP版本号</label>
                  <Input
                    placeholder="请输入ERP版本号"
                    value={formData.erpVersion}
                    onChange={e => setFormData(prev => ({ ...prev, erpVersion: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">修订版</label>
                  <Input
                    placeholder="V01"
                    value={formData.revisionVersion}
                    onChange={e => setFormData(prev => ({ ...prev, revisionVersion: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="text-sm text-[#666] block mb-1">过程版</label>
                  <Input
                    placeholder="V1.0"
                    value={formData.processVersion}
                    onChange={e => setFormData(prev => ({ ...prev, processVersion: e.target.value }))}
                    className="h-9"
                  />
                </div>
              </div>
            </section>

            {/* 备注 */}
            <div className="space-y-1.5 pt-1">
              <label className="text-sm text-[#666] block">备注</label>
              <Textarea
                placeholder="请输入备注"
                value={formData.remark}
                onChange={e => setFormData(prev => ({ ...prev, remark: e.target.value }))}
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#e5e9ef] pt-4">
            <Button variant="outline" onClick={handleCancel} className="px-6">取消</Button>
            <Button
              onClick={handleSubmit}
              className="px-6 bg-[#4a90d9] hover:bg-[#3a7bc8]"
              disabled={!formData.materialCode || !formData.materialName}
            >
              确定
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 物料编码选择弹窗 */}
      <MaterialPickerDialog
        open={showMaterialPicker}
        onOpenChange={setShowMaterialPicker}
        onConfirm={handleMaterialConfirm}
      />
    </>
  )
}
