"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Search, Trash2 } from "lucide-react"

export interface IssueItem {
  id: string
  reformNo: string       // 整改单号
  ecrNo: string          // ECR单号
  ecrOwner: string       // ECR负责人
  issueStatus: string    // 问题状态
  sourceNo: string       // 来源单号
  issueSource: string    // 问题来源
  initiator: string      // 发起人
  projectBase: string    // 项目基地
  projectNo: string      // 项目号
  machineCode: string    // 机台编码
  machineCount: number   // 机台数量
  issueCategory: string  // 问题大类
  issueSubCategory: string // 问题小类
  issueName?: string     // 问题名称
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  "ECR创建中": { label: "ECR创建中", bg: "bg-[#e6f7ff]", text: "text-[#1677ff]" },
  "ECR处理中": { label: "ECR处理中", bg: "bg-[#e6f7ff]", text: "text-[#1677ff]" },
  "ECR审核中": { label: "ECR审核中", bg: "bg-[#f0e6ff]", text: "text-[#722ed1]" },
  "ECN处理中": { label: "ECN处理中", bg: "bg-[#fce6ff]", text: "text-[#c41d7f]" },
  "问题已完成": { label: "问题已完成", bg: "bg-[#f6ffed]", text: "text-[#389e0d]" },
}

const SOURCE_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  "售后整机": { label: "售后整机", bg: "bg-[#fff2e8]", text: "text-[#d46b08]" },
  "生产现场": { label: "生产现场", bg: "bg-[#e6fffb]", text: "text-[#08979c]" },
  "内部发现": { label: "内部发现", bg: "bg-[#f0f5ff]", text: "text-[#2f54eb]" },
}

const MOCK_ISSUES: IssueItem[] = [
  { id: "1",  reformNo: "ZD20250629001", ecrNo: "ECR-2025-0003", ecrOwner: "李强", issueStatus: "ECR创建中",  sourceNo: "SHWTTB-20250624-1528",  issueSource: "售后整机", initiator: "王明", projectBase: "晶科表花一期", projectNo: "OX012-00201G", machineCode: "OX012(005L1)",  machineCount: 26, issueCategory: "设计问题", issueSubCategory: "结构问题",   issueName: "电机支架断裂" },
  { id: "2",  reformNo: "ZD20250628002", ecrNo: "ECR-2025-0007", ecrOwner: "刘军", issueStatus: "ECR审核中",  sourceNo: "PROD-20250627-009",        issueSource: "生产现场", initiator: "张伟", projectBase: "上海基地",     projectNo: "OX013-00101G", machineCode: "OX013(006L2)",  machineCount: 12, issueCategory: "工艺问题", issueSubCategory: "装配不规范", issueName: "装配顺序错误" },
  { id: "3",  reformNo: "ZD20250626004", ecrNo: "ECN-2025-0012", ecrOwner: "孙伟", issueStatus: "ECN处理中",  sourceNo: "TEST-20250625-021",         issueSource: "内部发现", initiator: "赵凯", projectBase: "总部机房",     projectNo: "SYS-001",      machineCode: "SERVER-001",    machineCount: 1,  issueCategory: "系统问题", issueSubCategory: "日志异常",   issueName: "日志写入失败" },
  { id: "4",  reformNo: "ZD20250625005", ecrNo: "ECR-2025-0001", ecrOwner: "郑浩", issueStatus: "问题已完成", sourceNo: "SHWTTB-20250624-099",       issueSource: "售后整机", initiator: "吴浩", projectBase: "北京基地",     projectNo: "OX020-00501G", machineCode: "OX020(010L1)", machineCount: 8,  issueCategory: "硬件问题", issueSubCategory: "模块异常",   issueName: "功率模块过热" },
  { id: "5",  reformNo: "ZD20250624006", ecrNo: "ECR-2025-0009", ecrOwner: "黄鑫", issueStatus: "ECR创建中",  sourceNo: "PROD-20250623-102",         issueSource: "生产现场", initiator: "刘鹏", projectBase: "广州基地",     projectNo: "OX011-00101G", machineCode: "OX011(003L1)", machineCount: 18, issueCategory: "硬件问题", issueSubCategory: "传感异常",   issueName: "温度传感器失效" },
  { id: "6",  reformNo: "ZD20250621009", ecrNo: "ECR-2025-0002", ecrOwner: "钱浩", issueStatus: "问题已完成", sourceNo: "TEST-20250620-051",         issueSource: "内部发现", initiator: "赵阳", projectBase: "总部机房",     projectNo: "SYS-003",      machineCode: "SERVER-002",    machineCount: 1,  issueCategory: "系统问题", issueSubCategory: "权限异常",   issueName: "用户权限越界" },
  { id: "7",  reformNo: "ZD20250620010", ecrNo: "ECR-2025-0008", ecrOwner: "陈明", issueStatus: "ECR审核中",  sourceNo: "SHWTTB-20250619-121",       issueSource: "售后整机", initiator: "王浩", projectBase: "成都基地",     projectNo: "OX017-00201G", machineCode: "OX017(007L1)", machineCount: 15, issueCategory: "设计问题", issueSubCategory: "功耗异常",   issueName: "待机功耗偏高" },
  { id: "8",  reformNo: "ZD20250626004", ecrNo: "ECN-2025-0012", ecrOwner: "孙伟", issueStatus: "ECN处理中",  sourceNo: "TEST-20250625-021",         issueSource: "内部发现", initiator: "赵凯", projectBase: "总部机房",     projectNo: "SYS-001",      machineCode: "SERVER-001",    machineCount: 1,  issueCategory: "系统问题", issueSubCategory: "日志异常",   issueName: "系统启动异常" },
  { id: "9",  reformNo: "ZD20250625005", ecrNo: "ECR-2025-0001", ecrOwner: "郑浩", issueStatus: "问题已完成", sourceNo: "SHWTTB-20250624-099",       issueSource: "售后整机", initiator: "吴浩", projectBase: "北京基地",     projectNo: "OX020-00501G", machineCode: "OX020(010L1)", machineCount: 8,  issueCategory: "硬件问题", issueSubCategory: "模块异常",   issueName: "IGBT击穿" },
  { id: "10", reformNo: "ZD20250624006", ecrNo: "ECR-2025-0009", ecrOwner: "黄鑫", issueStatus: "ECR创建中",  sourceNo: "PROD-20250623-102",         issueSource: "生产现场", initiator: "刘鹏", projectBase: "广州基地",     projectNo: "OX011-00101G", machineCode: "OX011(003L1)", machineCount: 18, issueCategory: "硬件问题", issueSubCategory: "传感异常",   issueName: "电流采样偏差" },
]

interface IssueSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (issue: IssueItem) => void
}

export function IssueSelectDialog({ open, onOpenChange, onConfirm }: IssueSelectDialogProps) {
  const [searchNo, setSearchNo] = useState("")
  const [searchName, setSearchName] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return MOCK_ISSUES.filter(item => {
      const matchNo = !searchNo || item.reformNo.toLowerCase().includes(searchNo.toLowerCase()) || item.ecrNo.toLowerCase().includes(searchNo.toLowerCase())
      const matchName = !searchName || (item.issueName || "").includes(searchName)
      return matchNo && matchName
    })
  }, [searchNo, searchName])

  const handleClear = () => {
    setSearchNo("")
    setSearchName("")
  }

  const handleConfirm = () => {
    const found = filtered.find(i => i.id === selectedId)
    if (found) {
      onConfirm(found)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col"
        style={{
          width: "80vw",
          maxWidth: "80vw",
          minWidth: "480px",
          height: "90vh",
          maxHeight: "90vh",
          minHeight: "300px",
          resize: "both",
          overflow: "auto",
        }}
      >
        <DialogHeader className="px-6 pt-5 pb-0">
          <DialogTitle className="text-base font-semibold text-[#262626]">请选择 问题</DialogTitle>
        </DialogHeader>

        {/* 搜索����� */}
        <div className="px-6 py-4 border-b border-[#f0f0f0] bg-[#fafafa]">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">整改单号/ECR单号：</span>
              <input
                className="border border-[#d9d9d9] rounded px-3 py-1.5 text-xs w-48 focus:border-[#1677ff] outline-none bg-white"
                placeholder="请输入单号"
                value={searchNo}
                onChange={e => setSearchNo(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">问题名称：</span>
              <input
                className="border border-[#d9d9d9] rounded px-3 py-1.5 text-xs w-44 focus:border-[#1677ff] outline-none bg-white"
                placeholder="请输入问题名称"
                value={searchName}
                onChange={e => setSearchName(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" className="h-7 px-4 text-xs bg-[#1677ff] hover:bg-[#0958d9]">
                <Search className="w-3.5 h-3.5 mr-1" />
                搜索
              </Button>
              <Button size="sm" variant="outline" className="h-7 px-4 text-xs" onClick={handleClear}>
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                清空
              </Button>
            </div>
          </div>
        </div>

        {/* 表格 */}
        <div className="overflow-auto px-6 py-3 flex-1">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#f5f7fa] sticky top-0 z-10">
              <tr className="border-b border-[#e8e8e8]">
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap w-10">序号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">整改单号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">ECR单号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">ECR负责人</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">问题状态</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">来源单号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">问题来源</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">发起人</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">项目基地</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">项目号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">机台编码</th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap">机台数量</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">问题大类</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">问题小类</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-3 py-10 text-center text-[#bfbfbf]">暂无数据</td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const isSelected = selectedId === item.id
                  const statusCfg = STATUS_CONFIG[item.issueStatus] || { label: item.issueStatus, bg: "bg-[#f5f5f5]", text: "text-[#595959]" }
                  const sourceCfg = SOURCE_CONFIG[item.issueSource] || { label: item.issueSource, bg: "bg-[#f5f5f5]", text: "text-[#595959]" }
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${isSelected ? "bg-[#e6f4ff]" : "hover:bg-[#f5f9ff]"}`}
                    >
                      <td className="px-3 py-2.5 text-center text-[#8c8c8c]">{idx + 1}</td>
                      <td className="px-3 py-2.5 text-[#1677ff] font-medium whitespace-nowrap">{item.reformNo}</td>
                      <td className="px-3 py-2.5 text-[#1677ff] whitespace-nowrap">{item.ecrNo}</td>
                      <td className="px-3 py-2.5 text-[#262626]">{item.ecrOwner}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${statusCfg.bg} ${statusCfg.text}`}>
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.sourceNo}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${sourceCfg.bg} ${sourceCfg.text}`}>
                          {sourceCfg.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#262626]">{item.initiator}</td>
                      <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{item.projectBase}</td>
                      <td className="px-3 py-2.5 text-[#1677ff] whitespace-nowrap">{item.projectNo}</td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.machineCode}</td>
                      <td className="px-3 py-2.5 text-center text-[#262626]">{item.machineCount}</td>
                      <td className="px-3 py-2.5 text-[#595959]">{item.issueCategory}</td>
                      <td className="px-3 py-2.5 text-[#595959]">{item.issueSubCategory}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[#f0f0f0] bg-white">
          <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            size="sm"
            className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9]"
            disabled={!selectedId}
            onClick={handleConfirm}
          >
            确定
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
