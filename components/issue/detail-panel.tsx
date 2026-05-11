"use client"

import { useState } from "react"
import { X, GitBranch, Paperclip, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  type Issue,
  issueStatusMap,
  issueSourceMap,
  issueMajorCategoryMap,
  issueMinorCategoryMap,
} from "@/lib/issue-types"

interface IssueDetailPanelProps {
  issue: Issue
  onClose: () => void
  onConvertToECR: (issue: Issue) => void
}

export function IssueDetailPanel({ issue, onClose, onConvertToECR }: IssueDetailPanelProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const statusInfo = issueStatusMap[issue.status]
  const sourceInfo = issueSourceMap[issue.source]

  const toggleSection = (key: string) =>
    setCollapsed(prev => ({ ...prev, [key]: !prev[key] }))

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-hidden">
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e8e8e8] bg-[#fafafa] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[#262626]">{issue.issueNo}</span>
          <span
            className="px-2 py-0.5 rounded text-[11px]"
            style={{ color: statusInfo.color, backgroundColor: statusInfo.bgColor }}
          >
            {statusInfo.label}
          </span>
          <span
            className="px-2 py-0.5 rounded text-[11px]"
            style={{ color: sourceInfo.color, backgroundColor: `${sourceInfo.color}18` }}
          >
            {sourceInfo.label}
          </span>
        </div>
        <button onClick={onClose} className="text-[#8c8c8c] hover:text-[#595959]">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto">

        {/* ── 基本信息区 ── */}
        <Section title="基本信息" sectionKey="basic" collapsed={collapsed} onToggle={toggleSection}>
          <FormGrid>
            <Field label="整改单号" value={issue.issueNo} span={1} />
            <Field label="问题来源" value={issueSourceMap[issue.source]?.label} span={1} />
            <Field label="来源单号" value={issue.sourceOrderNo} span={1} />
            <Field label="发生日期" value={issue.occurrenceDate ?? issue.reportDate} span={1} />

            <Field label="发起人" value={issue.initiator ?? issue.reporter} span={1} />
            <Field label="机台编码" value={issue.machineCode} span={1} />
            <Field label="项目号" value={issue.projectNo} span={1} />
            <Field label="项目基地" value={issue.projectBase} span={1} />

            <Field label="缺陷等级" value={issue.defectLevel ?? issue.severity} span={1} />
            <Field label="验证周期" value={issue.verificationCycle} span={1} />
            <Field label="整改计划回复时间" value={issue.correctivePlanDate} span={1} />
            <Field label="整改时间" value={issue.correctionDate ?? issue.resolveDate} span={1} />

            <Field label="问题大类" value={issue.majorCategory ? issueMajorCategoryMap[issue.majorCategory] : undefined} span={1} />
            <Field label="问题小类" value={issue.minorCategory ? issueMinorCategoryMap[issue.minorCategory] : undefined} span={1} />
            <Field label="机台数量" value={issue.machineCount?.toString()} span={1} />
            <Field label="异常频次" value={issue.abnormalFrequency} span={1} />
          </FormGrid>
        </Section>

        {/* ── 现场信息区 ── */}
        <Section title="现场信息" sectionKey="field" collapsed={collapsed} onToggle={toggleSection}>
          <FormGrid>
            <FieldTextarea label="现场处理过程" value={issue.fieldProcess} span={2} />
            <FieldTextarea label="现场临时措施" value={issue.fieldTempMeasure} span={1} />
            <FieldTextarea label="初步原因分析" value={issue.initialRootCause} span={1} />
          </FormGrid>
          <div className="px-4 pb-3">
            <div className="text-[11px] text-[#8c8c8c] mb-1">问题性质</div>
            <div className="text-xs text-[#262626] bg-[#fafafa] border border-[#e8e8e8] rounded px-2 py-1.5 min-h-[28px]">
              {issue.issueNatureField ?? '-'}
            </div>
          </div>
        </Section>

        {/* ── 异常图片 & 不良描述 ── */}
        <Section title="异常图片 / 不良描述" sectionKey="attach" collapsed={collapsed} onToggle={toggleSection}>
          {issue.anomalyImages && issue.anomalyImages.length > 0 ? (
            <div className="px-4 pb-2 flex flex-wrap gap-2">
              {issue.anomalyImages.map((img, i) => (
                <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-[#f5f5f5] rounded border border-[#e8e8e8]">
                  <Paperclip className="w-3 h-3 text-[#8c8c8c]" />
                  <span className="text-[11px] text-[#1890ff]">{img}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 pb-2 text-[11px] text-[#bfbfbf]">暂无异常图片</div>
          )}
          <div className="px-4 pb-3">
            <div className="text-[11px] text-[#8c8c8c] mb-1">不良描述</div>
            <div className="text-xs text-[#262626] bg-[#fafafa] border border-[#e8e8e8] rounded px-2 py-1.5 min-h-[40px] whitespace-pre-wrap">
              {issue.defectDescription ?? issue.description ?? '-'}
            </div>
          </div>
        </Section>

        {/* ── 原因分析 ── */}
        <Section title="原因分析" sectionKey="rootcause" collapsed={collapsed} onToggle={toggleSection}>
          <div className="px-4 pb-3">
            <div className="text-xs text-[#262626] bg-[#fafafa] border border-[#e8e8e8] rounded px-2 py-2 min-h-[60px] whitespace-pre-wrap">
              {issue.rootCause ?? '-'}
            </div>
          </div>
        </Section>

        {/* ── 临时改善措施 ── */}
        <Section title="临时改善措施" sectionKey="temp" collapsed={collapsed} onToggle={toggleSection}>
          <div className="px-4 pb-2">
            <div className="text-xs text-[#262626] bg-[#fafafa] border border-[#e8e8e8] rounded px-2 py-2 min-h-[60px] whitespace-pre-wrap">
              {issue.temporarySolution ?? '-'}
            </div>
          </div>
          <FormGrid>
            <Field label="临时完成时间" value={issue.tempDueDate} span={1} />
            <Field label="临时责任人" value={issue.tempResponsible} span={1} />
            <Field label="临时整改部门" value={issue.tempDept} span={2} />
          </FormGrid>
        </Section>

        {/* ── 长期改善措施 ── */}
        <Section title="长期改善措施" sectionKey="longterm" collapsed={collapsed} onToggle={toggleSection}>
          <div className="px-4 pb-2">
            <div className="text-xs text-[#262626] bg-[#fafafa] border border-[#e8e8e8] rounded px-2 py-2 min-h-[60px] whitespace-pre-wrap">
              {issue.longTermMeasure ?? issue.permanentSolution ?? '-'}
            </div>
          </div>
          <FormGrid>
            <Field label="长期完成时间" value={issue.longTermDueDate} span={1} />
            <Field label="长期责任人" value={issue.longTermResponsible} span={1} />
            <Field label="长期整改部门" value={issue.longTermDept} span={2} />
          </FormGrid>
        </Section>

        {/* ── 实施情况 ── */}
        <Section title="实施情况" sectionKey="impl" collapsed={collapsed} onToggle={toggleSection}>
          <FormGrid>
            <Field label="8D改善报告" value={issue.report8D} span={2} />
            <Field label="方案实施" value={issue.solutionImplemented} span={1} />
            <Field label="实施备注" value={issue.implementRemark} span={1} />
          </FormGrid>
        </Section>

        {/* ── ECR关联 ── */}
        {(issue.ecrNo || issue.linkedECRNo) && (
          <Section title="ECR关联信息" sectionKey="ecr" collapsed={collapsed} onToggle={toggleSection}>
            <FormGrid>
              <Field label="ECR单号" value={issue.ecrNo ?? issue.linkedECRNo} highlight span={1} />
              <Field label="ECR当前负责人" value={issue.ecrResponsible} span={1} />
            </FormGrid>
          </Section>
        )}

        <div className="h-4" />
      </div>

      {/* 底部操作 */}
      {issue.status === 'no_ecr' && !issue.linkedECRId && (
        <div className="px-4 py-3 border-t border-[#e8e8e8] bg-[#fafafa] shrink-0">
          <Button
            className="w-full h-8 text-xs bg-[#1890ff] hover:bg-[#096dd9]"
            onClick={() => onConvertToECR(issue)}
          >
            <GitBranch className="h-3.5 w-3.5 mr-1" />
            转为ECR变更请求
          </Button>
        </div>
      )}
    </div>
  )
}

// ── 子组件 ────────────────────────────────────────────────────

function Section({
  title,
  sectionKey,
  collapsed,
  onToggle,
  children,
}: {
  title: string
  sectionKey: string
  collapsed: Record<string, boolean>
  onToggle: (k: string) => void
  children: React.ReactNode
}) {
  const isCollapsed = collapsed[sectionKey]
  return (
    <div className="border-b border-[#f0f0f0]">
      <button
        className="w-full flex items-center justify-between px-4 py-2 bg-[#fafafa] hover:bg-[#f5f5f5] transition-colors"
        onClick={() => onToggle(sectionKey)}
      >
        <span className="text-[11px] font-semibold text-[#595959] tracking-wide">{title}</span>
        {isCollapsed
          ? <ChevronDown className="w-3.5 h-3.5 text-[#8c8c8c]" />
          : <ChevronUp className="w-3.5 h-3.5 text-[#8c8c8c]" />
        }
      </button>
      {!isCollapsed && <div className="pt-2">{children}</div>}
    </div>
  )
}

function FormGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-4 gap-x-4 gap-y-3 px-4 pb-3">
      {children}
    </div>
  )
}

function Field({
  label,
  value,
  span = 1,
  highlight,
}: {
  label: string
  value?: string | null
  span?: 1 | 2 | 3 | 4
  highlight?: boolean
}) {
  const spanClass = span === 1 ? 'col-span-1' : span === 2 ? 'col-span-2' : span === 3 ? 'col-span-3' : 'col-span-4'
  return (
    <div className={cn(spanClass)}>
      <div className="text-[10px] text-[#8c8c8c] mb-0.5 truncate">{label}：</div>
      <div className={cn(
        "text-[11px] truncate",
        highlight ? "text-[#1890ff] font-medium" : "text-[#262626]"
      )}>
        {value || <span className="text-[#d9d9d9]">-</span>}
      </div>
    </div>
  )
}

function FieldTextarea({
  label,
  value,
  span = 1,
}: {
  label: string
  value?: string | null
  span?: 1 | 2 | 3 | 4
}) {
  const spanClass = span === 1 ? 'col-span-1' : span === 2 ? 'col-span-2' : span === 3 ? 'col-span-3' : 'col-span-4'
  return (
    <div className={cn(spanClass)}>
      <div className="text-[10px] text-[#8c8c8c] mb-0.5">{label}：</div>
      <div className="text-[11px] text-[#262626] bg-[#fafafa] border border-[#f0f0f0] rounded px-1.5 py-1 min-h-[40px] whitespace-pre-wrap leading-4">
        {value || <span className="text-[#d9d9d9]">-</span>}
      </div>
    </div>
  )
}
