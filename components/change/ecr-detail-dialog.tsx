"use client"

import { useState } from "react"
import { X, FileText, Download, Link2, Clock, Package, Search, Pencil, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  type ChangeRequest, 
  statusMap, 
  priorityMap,
} from "@/lib/change-types"

interface ECRDetailDialogProps {
  open: boolean
  item: ChangeRequest | null
  onClose: () => void
  onEdit?: (item: ChangeRequest) => void
  /** 嵌入模式：不渲染弹窗外框，直接输出内容区 */
  embedded?: boolean
}

export function ECRDetailDialog({ open, item, onClose, onEdit, embedded }: ECRDetailDialogProps) {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set())

  if (!item) return null

  const status = statusMap[item.status]

  const toggleProductExpand = (key: string) => {
    setExpandedProducts(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  // 内容区（头部 + Tabs），供嵌入和弹窗两种模式共用
  const content = (
    <div className="flex flex-col h-full overflow-hidden">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e8e8] bg-[#fafafa] shrink-0 h-[60px]">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-medium text-[#262626]">工程变更ECR申请单</h2>
            <div className="flex items-center gap-2 text-[#8c8c8c]">
              <Link2 className="h-4 w-4" />
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs border-[#d9d9d9] text-[#595959] hover:border-[#1890ff] hover:text-[#1890ff]"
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
              onClick={(e) => {
                e.stopPropagation()
                onClose()
              }}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* 内容区域 */}
        <Tabs defaultValue="application" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start px-6 pt-4 pb-0 bg-transparent border-b border-[#e8e8e8] rounded-none h-[52px] gap-0 shrink-0">
            <TabsTrigger 
              value="application" 
              className="px-6 py-3 text-sm data-[state=active]:text-[#1890ff] data-[state=active]:border-b-2 data-[state=active]:border-[#1890ff] data-[state=active]:bg-transparent rounded-none bg-transparent"
            >
              申请信息
            </TabsTrigger>
            <TabsTrigger 
              value="impact" 
              className="px-6 py-3 text-sm data-[state=active]:text-[#1890ff] data-[state=active]:border-b-2 data-[state=active]:border-[#1890ff] data-[state=active]:bg-transparent rounded-none bg-transparent"
            >
              影响分析
            </TabsTrigger>
            <TabsTrigger 
              value="flow" 
              className="px-6 py-3 text-sm data-[state=active]:text-[#1890ff] data-[state=active]:border-b-2 data-[state=active]:border-[#1890ff] data-[state=active]:bg-transparent rounded-none bg-transparent"
            >
              流转信息
            </TabsTrigger>
            <TabsTrigger 
              value="tracking" 
              className="px-6 py-3 text-sm data-[state=active]:text-[#1890ff] data-[state=active]:border-b-2 data-[state=active]:border-[#1890ff] data-[state=active]:bg-transparent rounded-none bg-transparent"
            >
              流程跟踪
            </TabsTrigger>
          </TabsList>

            {/* 申请信息 Tab */}
          <TabsContent value="application" className="flex-1 overflow-auto m-0 p-6" style={{ height: 'calc(90vh - 60px - 52px)' }}>
              <div className="space-y-6">
                {/* 流水号和附件 */}
                <div className="space-y-4">
                  <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                    <span className="text-sm text-[#8c8c8c] text-right">流水号:</span>
                    <span className="text-sm text-[#262626]">{item.changeNo}</span>
                  </div>
                  <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                    <span className="text-sm text-[#8c8c8c] text-right">流程支持文件:</span>
                    <div className="flex items-center gap-2">
                      {item.attachments && item.attachments.length > 0 ? (
                        item.attachments.map((file, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <span className="text-sm text-[#1890ff]">{file.name}</span>
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-[#1890ff]">
                              <Download className="h-3 w-3 mr-1" />
                              下载
                            </Button>
                          </div>
                        ))
                      ) : (
                        <span className="text-sm text-[#999]">暂无附件</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 基础信息 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">基础信息</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                      <span className="text-sm text-[#8c8c8c] text-right">流程标题:</span>
                      <span className="text-sm text-[#262626]">{item.title}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">申请人:</span>
                        <span className="text-sm text-[#262626]">{item.requestor}</span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">申请日期:</span>
                        <span className="text-sm text-[#262626]">{item.createDate}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">申请人工号:</span>
                        <span className="text-sm text-[#262626]">{item.employeeId || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">申请人岗位:</span>
                        <span className="text-sm text-[#262626]">{item.position || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">所属公司:</span>
                        <span className="text-sm text-[#262626]">{item.company || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">所属部门:</span>
                        <span className="text-sm text-[#262626]">{item.department}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 业务信息 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">业务信息</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">业务所属组织:</span>
                        <span className="text-sm text-[#262626]">{item.businessOrg || item.company || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更需求（ECR）类型:</span>
                        <span className="text-sm text-[#262626]">{item.ecrType || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更需求的原因-一级分类:</span>
                        <span className="text-sm text-[#262626]">{item.reasonLevel1 || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更需求的原因-二级分类:</span>
                        <span className="text-sm text-[#262626]">{item.reasonLevel2 || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-[180px_1fr] items-start gap-4">
                      <span className="text-sm text-[#8c8c8c] text-right">变更需求的原因-原因简述:</span>
                      <span className="text-sm text-[#262626] whitespace-pre-wrap">{item.reasonDescription || item.description || '-'}</span>
                    </div>
                    <div className="grid grid-cols-[180px_1fr] items-start gap-4">
                      <span className="text-sm text-[#8c8c8c] text-right">变更需求的原因补充说明:</span>
                      <span className="text-sm text-[#262626]">{item.reasonSupplementary || '-'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更影响设备类别:</span>
                        <span className="text-sm text-[#262626]">{item.affectedEquipment || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更所涉及的产品线（预估）:</span>
                        <span className="text-sm text-[#262626]">{item.productLine || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更所负责的项目经理:</span>
                        <span className="text-sm text-[#262626]">{item.projectManager || '-'}</span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">变更发生地:</span>
                        <span className="text-sm text-[#262626]">{item.changeLocation || '-'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 分组1 - 附表 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">分组1</h3>
                  <div className="space-y-4">
                    <div className="text-sm text-[#8c8c8c]">附表:</div>
                    <div className="border border-[#e8e8e8] rounded overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-[#fafafa]">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-12 whitespace-nowrap">#</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">项目号</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题编号</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题名称</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">基地名称</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">机型</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">机台数量</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">部位</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">模块</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">涉及到的物料编码</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">变更需求类型</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">变更需求信息来源</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员所属部门</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员职务</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题描述影响</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">紧急程度</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">附图</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">要求关闭时间</th>
                          </tr>
                        </thead>
                        <tbody>
                          {item.detailTable && item.detailTable.length > 0 ? (
                            item.detailTable.map((row, index) => (
                              <tr key={index} className="hover:bg-[#fafafa]">
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{index + 1}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.projectNo || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#1677ff] font-medium">{row.issueNo || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.issueName || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.baseName || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.machineType || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.machineCount || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.position || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.module || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#1890ff]">{row.materialCode || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.changeReqType || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.infoSource || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.feedbackDept || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.feedbackPosition || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.feedbackPerson || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.issueImpact || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.urgency || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.attachment || '-'}</td>
                                <td className="px-3 py-2 border-b border-[#f0f0f0] text-[#333]">{row.closeDeadline || '-'}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={9} className="px-3 py-6 text-center text-[#999]">暂无数据</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 分组 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">分组</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">是否执行变更:</span>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-1.5 text-sm text-[#333]">
                            <input 
                              type="radio" 
                              name="executeChange" 
                              checked={item.executeChange === false} 
                              readOnly
                              className="w-4 h-4"
                            />
                            否
                          </label>
                          <label className="flex items-center gap-1.5 text-sm text-[#333]">
                            <input 
                              type="radio" 
                              name="executeChange" 
                              checked={item.executeChange === true} 
                              readOnly
                              className="w-4 h-4"
                            />
                            是
                          </label>
                        </div>
                      </div>
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <span className="text-sm text-[#8c8c8c] text-right">评审会议纪要:</span>
                        <span className="text-sm text-[#262626]">{item.meetingMinutes || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                      <span className="text-sm text-[#8c8c8c] text-right">变更需求所涉及的产品线:</span>
                      <span className="text-sm text-[#262626]">{item.productLineInvolved || '请选择 变更需求所涉及的产品线'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* 影响分析 Tab */}
            <TabsContent value="impact" className="flex-1 overflow-auto m-0 p-6 space-y-4" style={{ height: 'calc(90vh - 60px - 52px)' }}>

              {/* 影响物料：优先用 affectedMaterialsList，不足时从附表 detailTable 补充去重的物料编码 */}
              {(() => {
                const fromList = item.affectedMaterialsList || []
                // 从附表中提取，过滤掉已在 affectedMaterialsList 中存在的物料编码
                const listCodes = new Set(fromList.map(m => m.materialCode))
                const fromDetail = (item.detailTable || [])
                  .filter(r => r.materialCode && !listCodes.has(r.materialCode))
                  .reduce<{ materialCode: string }[]>((acc, r) => {
                    if (!acc.find(x => x.materialCode === r.materialCode)) acc.push({ materialCode: r.materialCode })
                    return acc
                  }, [])

                const hasMaterials = fromList.length > 0 || fromDetail.length > 0

                return (
                  <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-3 bg-[#fafafa] border-b border-[#e8e8e8]">
                      <Package className="h-4 w-4 text-[#1890ff]" />
                      <span className="text-sm font-medium text-[#262626]">影响物料</span>
                    </div>
                    {hasMaterials ? (
                      <table className="w-full text-xs">
                        <thead className="bg-[#f5f5f5]">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-8">#</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">物料编码</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">物料名称</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">规��型号</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">类别</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">版本</th>
                            <th className="px-3 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8]">来源</th>
                          </tr>
                        </thead>
                        <tbody>
                          {fromList.map((mat, i) => (
                            <tr key={mat.id} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                              <td className="px-3 py-2 text-[#8c8c8c]">{i + 1}</td>
                              <td className="px-3 py-2 text-[#1890ff] font-medium">{mat.materialCode}</td>
                              <td className="px-3 py-2 text-[#333]">{mat.materialName}</td>
                              <td className="px-3 py-2 text-[#666]">{mat.specModel}</td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 bg-[#e6f7ff] text-[#1890ff] rounded">{mat.category}</span>
                              </td>
                              <td className="px-3 py-2 text-[#666]">{mat.version}</td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 bg-[#f6ffed] text-[#52c41a] rounded text-[10px]">影响分析</span>
                              </td>
                            </tr>
                          ))}
                          {fromDetail.map((row, i) => (
                            <tr key={`detail-${row.materialCode}`} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                              <td className="px-3 py-2 text-[#8c8c8c]">{fromList.length + i + 1}</td>
                              <td className="px-3 py-2 text-[#1890ff] font-medium">{row.materialCode}</td>
                              <td className="px-3 py-2 text-[#999]">-</td>
                              <td className="px-3 py-2 text-[#999]">-</td>
                              <td className="px-3 py-2 text-[#999]">-</td>
                              <td className="px-3 py-2 text-[#999]">-</td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 bg-[#fff7e6] text-[#fa8c16] rounded text-[10px]">附表</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-center py-8 text-[#999]">
                        <Package className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" />
                        <p className="text-xs">暂无影响物料数据</p>
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* 变更组件所属成品（项目/机台信息）—— 读 impactMachineRows，按项目分组可折叠 */}
              {(() => {
                const rows = item.impactMachineRows || []

                // 按 projectNo 分组
                const groups = rows.reduce<Record<string, { projectNo: string; baseName: string; machineCount: number; machines: typeof rows }>>((acc, row) => {
                  if (!acc[row.projectNo]) {
                    acc[row.projectNo] = { projectNo: row.projectNo, baseName: row.baseName, machineCount: row.machineCount, machines: [] }
                  }
                  acc[row.projectNo].machines.push(row)
                  return acc
                }, {})
                const groupList = Object.values(groups)

                return (
                  <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#fafafa] border-b border-[#e8e8e8]">
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-[#1890ff]" />
                        <span className="text-sm font-medium text-[#262626]">变更组件所属成品（项目 / 机台信息）</span>
                      </div>
                      {groupList.length > 0 && (
                        <span className="text-xs text-[#8c8c8c]">共 {groupList.length} 个项目 · {rows.length} 台机台</span>
                      )}
                    </div>

                    {groupList.length > 0 ? (
                      <div className="divide-y divide-[#f0f0f0]">
                        {groupList.map((group) => {
                          const key = group.projectNo
                          const isExpanded = expandedProducts.has(key)
                          const selectedCount = group.machines.length
                          return (
                            <div key={key}>
                              {/* 项目头部 — 点击展开/折叠 */}
                              <div
                                className={`flex items-center gap-2.5 px-4 py-2.5 cursor-pointer select-none transition-colors hover:bg-[#f5f5f5] ${isExpanded ? 'bg-[#f0f8ff]' : 'bg-white'}`}
                                onClick={() => toggleProductExpand(key)}
                              >
                                <ChevronRight className={`w-3.5 h-3.5 text-[#8c8c8c] transition-transform shrink-0 ${isExpanded ? 'rotate-90' : ''}`} />
                                <span className={`text-xs font-semibold px-1.5 py-0.5 rounded shrink-0 ${isExpanded ? 'bg-[#1890ff] text-white' : 'bg-[#e6f7ff] text-[#1890ff]'}`}>
                                  {group.projectNo}
                                </span>
                                <span className="text-xs text-[#333] font-medium">{group.baseName}</span>
                                <span className="text-[11px] text-[#8c8c8c]">·</span>
                                <span className="text-[11px] text-[#8c8c8c]">机台总数 {group.machineCount} 台</span>
                                <span className="ml-auto text-[11px] text-[#8c8c8c]">{selectedCount} 条记录</span>
                              </div>

                              {/* 展开的机台明细 */}
                              {isExpanded && (
                                <div className="border-t border-[#e8e8e8]">
                                  <table className="w-full text-xs">
                                    <thead className="bg-[#f5f5f5]">
                                      <tr>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] w-8">#</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">机台编号</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">机型</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">部位</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">模块</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">物料编码</th>
                                        <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">变更类型</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {group.machines.map((row, mi) => (
                                        <tr key={mi} className="border-t border-[#f0f0f0] hover:bg-[#fafafa]">
                                          <td className="px-3 py-1.5 text-[#bfbfbf]">{mi + 1}</td>
                                          <td className="px-3 py-1.5 font-medium text-[#262626]">{row.machineNo || '-'}</td>
                                          <td className="px-3 py-1.5 text-[#595959]">{row.machineType || '-'}</td>
                                          <td className="px-3 py-1.5 text-[#666]">{row.position || '-'}</td>
                                          <td className="px-3 py-1.5 text-[#666]">{row.module || '-'}</td>
                                          <td className="px-3 py-1.5 text-[#1890ff]">{row.materialCode || '-'}</td>
                                          <td className="px-3 py-1.5">
                                            <span className="px-1.5 py-0.5 bg-[#fff7e6] text-[#fa8c16] rounded">{row.changeType || '-'}</span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-[#999]">
                        <Search className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" />
                        <p className="text-xs">暂无项目 / 机台关联数据</p>
                      </div>
                    )}
                  </div>
                )
              })()}
            </TabsContent>

            {/* 流转信息 Tab */}
            <TabsContent value="flow" className="flex-1 overflow-auto m-0 p-6" style={{ height: 'calc(90vh - 60px - 52px)' }}>
              {item.flowRecords && item.flowRecords.length > 0 ? (
                <div className="relative pl-6">
                  {/* 时间线 */}
                  <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-[#e8e8e8]" />
                  
                  <div className="space-y-6">
                    {item.flowRecords.map((record, index) => (
                      <div key={record.id} className="relative">
                        {/* 时间线节点 */}
                        <div className="absolute -left-6 top-0 w-4 h-4 rounded-full bg-[#faad14] border-2 border-white shadow-sm" />
                        
                        {/* 时间戳 */}
                        <div className="text-sm text-[#8c8c8c] mb-2">{record.timestamp}</div>
                        
                        {/* 内容卡片 */}
                        <div className="bg-white border border-[#e8e8e8] rounded p-4 ml-2 max-w-[600px]">
                          <div className="text-sm text-[#1890ff]">
                            {record.operator} 在 [{record.startTime}] 开始处理 [{record.stepName}] 环节
                          </div>
                          {record.duration && (
                            <div className="text-sm text-[#262626] mt-1">
                              任务历时 [{record.duration}]
                            </div>
                          )}
                          {record.endTime && (
                            <div className="text-sm text-[#262626] mt-1">
                              结束时间: [{record.endTime}]
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-[#8c8c8c]">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-[#d9d9d9]" />
                  <p>暂无流转信息</p>
                </div>
              )}
            </TabsContent>

            {/* 流程跟踪 Tab */}
            <TabsContent value="tracking" className="flex-1 overflow-auto m-0 p-6" style={{ height: 'calc(90vh - 60px - 52px)' }}>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-[#f6ffed] border border-[#b7eb8f] rounded">
                  <div className="w-8 h-8 rounded-full bg-[#52c41a] flex items-center justify-center text-white text-sm">1</div>
                  <div>
                    <div className="text-sm font-medium text-[#262626]">{item.currentStep}</div>
                    <div className="text-xs text-[#8c8c8c]">当前步骤 - 进度 {item.progress}%</div>
                  </div>
                  <div className="ml-auto">
                    <span 
                      className="px-2 py-1 rounded text-xs"
                      style={{ color: status.color, backgroundColor: status.bgColor }}
                    >
                      {status.label}
                    </span>
                  </div>
                </div>
              </div>
            </TabsContent>
        </Tabs>
    </div>
  )

  if (embedded) {
    return content
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] h-[90vh] max-w-none sm:max-w-none p-0 gap-0 overflow-hidden flex flex-col" showCloseButton={false}>
        {content}
      </DialogContent>
    </Dialog>
  )
}
