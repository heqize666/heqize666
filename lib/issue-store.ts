import { create } from 'zustand'
import { 
  type Issue, 
  type IssueStatus, 
  type IssueLog,
  mockIssues 
} from './issue-types'
import { useChangeStore } from './change-store'
import { useWorkflowStore } from './workflow-store'
import type { ChangeCategory, ChangePriority } from './change-types'

interface IssueStore {
  issues: Issue[]
  
  // CRUD操作
  addIssue: (issue: Omit<Issue, 'id' | 'issueNo' | 'logs' | 'attachments'>) => Issue
  updateIssue: (id: string, updates: Partial<Issue>) => void
  deleteIssue: (id: string) => void
  
  // 状态操作
  updateStatus: (id: string, status: IssueStatus, operator: string, comment: string) => void
  assignIssue: (id: string, assignee: string, assigneeDept: string, operator: string) => void
  
  // 分析操作
  submitAnalysis: (id: string, data: {
    rootCause: string
    impactAnalysis: string
    temporarySolution?: string
    permanentSolution?: string
    operator: string
  }) => void
  
  // 转ECR操作
  convertToECR: (id: string, ecrData: {
    title: string
    description: string
    category: ChangeCategory
    priority: ChangePriority
    requestor: string
    department: string
    dueDate: string
  }) => { ecrId: string; ecrNo: string } | null
  
  // 关闭/拒绝
  closeIssue: (id: string, operator: string, comment: string) => void
  rejectIssue: (id: string, operator: string, reason: string) => void
  
  // 查询
  getIssueById: (id: string) => Issue | undefined
  getIssuesByStatus: (status: IssueStatus) => Issue[]
  getIssuesByPart: (partNo: string) => Issue[]
  getPendingECRIssues: () => Issue[]
}

// 生成问题单号
const generateIssueNo = (): string => {
  const year = new Date().getFullYear()
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `PR-${year}-${random}`
}

export const useIssueStore = create<IssueStore>((set, get) => ({
  issues: mockIssues,
  
  // 添加问题
  addIssue: (issueData) => {
    const now = new Date().toISOString().split('T')[0]
    const newIssue: Issue = {
      ...issueData,
      id: `issue-${Date.now()}`,
      issueNo: generateIssueNo(),
      attachments: [],
      logs: [{
        id: `log-${Date.now()}`,
        action: '创建问题单',
        operator: issueData.reporter,
        date: `${now} ${new Date().toTimeString().slice(0, 5)}`,
        comment: '新建问题单',
        fromStatus: undefined,
        toStatus: 'open',
      }]
    }
    
    set({ issues: [newIssue, ...get().issues] })
    return newIssue
  },
  
  // 更新问题
  updateIssue: (id, updates) => {
    set({
      issues: get().issues.map(issue => 
        issue.id === id ? { ...issue, ...updates } : issue
      )
    })
  },
  
  // 删除问题
  deleteIssue: (id) => {
    set({ issues: get().issues.filter(issue => issue.id !== id) })
  },
  
  // 更新状态
  updateStatus: (id, status, operator, comment) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return
    
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '状态变更',
      operator,
      date: `${dateStr} ${timeStr}`,
      comment,
      fromStatus: issue.status,
      toStatus: status,
    }
    
    const updates: Partial<Issue> = {
      status,
      logs: [...issue.logs, newLog]
    }
    
    if (status === 'resolved') {
      updates.resolveDate = dateStr
    } else if (status === 'closed') {
      updates.closeDate = dateStr
    }
    
    set({
      issues: issues.map(i => i.id === id ? { ...i, ...updates } : i)
    })
  },
  
  // 分配责任人
  assignIssue: (id, assignee, assigneeDept, operator) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return
    
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '分配责任人',
      operator,
      date: `${dateStr} ${timeStr}`,
      comment: `分配给 ${assigneeDept} ${assignee} 处理`,
      fromStatus: issue.status,
      toStatus: 'analyzing',
    }
    
    set({
      issues: issues.map(i => i.id === id ? {
        ...i,
        assignee,
        assigneeDept,
        status: 'analyzing' as IssueStatus,
        logs: [...i.logs, newLog]
      } : i)
    })
  },
  
  // 提交分析结果
  submitAnalysis: (id, data) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return
    
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '提交分析结果',
      operator: data.operator,
      date: `${dateStr} ${timeStr}`,
      comment: `根因分析: ${data.rootCause}`,
      fromStatus: issue.status,
      toStatus: 'pending_ecr',
    }
    
    set({
      issues: issues.map(i => i.id === id ? {
        ...i,
        rootCause: data.rootCause,
        impactAnalysis: data.impactAnalysis,
        temporarySolution: data.temporarySolution,
        permanentSolution: data.permanentSolution,
        status: 'pending_ecr' as IssueStatus,
        logs: [...i.logs, newLog]
      } : i)
    })
  },
  
  // 转为ECR
  convertToECR: (id, ecrData) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return null
    
    // 创建ECR
    const changeStore = useChangeStore.getState()
    const ecr = changeStore.addChange({
      changeType: 'ECR',
      title: ecrData.title,
      description: `来源问题单: ${issue.issueNo}\n${ecrData.description}\n\n根因分析: ${issue.rootCause || '待分析'}\n影响分析: ${issue.impactAnalysis || '待分析'}`,
      category: ecrData.category,
      priority: ecrData.priority,
      requestor: ecrData.requestor,
      department: ecrData.department,
      dueDate: ecrData.dueDate,
      affectedParts: issue.affectedParts,
      reviewer: '',
      approver: '',
      implementor: '',
      // 将问题单的项目号、基地、机型等信息带入附表
      detailTable: issue.projectNo ? [{
        projectNo: issue.projectNo,
        baseName: issue.customerBase || '',
        machineType: issue.machineType || '',
        machineCount: 0,
        position: issue.location || '',
        module: issue.issueCategory || '',
        materialCode: (issue.affectedParts || []).join(', '),
        changeType: '问题驱动',
      }] : [],
    })
    
    // 添加受影响项
    issue.affectedParts.forEach(partNo => {
      changeStore.addAffectedItem(ecr.id, {
        partNo,
        partName: '',
        revision: 'A',
        changeContent: issue.title,
        beforeValue: '',
        afterValue: '',
      })
    })
    
    // 创建工作流实例
    const workflowStore = useWorkflowStore.getState()
    const workflow = workflowStore.createWorkflow({
      workflowType: 'issue_driven',
      title: `问题驱动变更: ${issue.title}`,
      description: `来源问题单: ${issue.issueNo}`,
      creator: ecrData.requestor,
      issueId: issue.id,
      diffItems: [],
    })
    
    // 关联ECR到工作流
    workflowStore.linkECR(workflow.id, ecr.id)
    
    // 更新问题单状态
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '转为ECR',
      operator: ecrData.requestor,
      date: `${dateStr} ${timeStr}`,
      comment: `已创建ECR: ${ecr.changeNo}`,
      fromStatus: issue.status,
      toStatus: 'ecr_created',
    }
    
    set({
      issues: issues.map(i => i.id === id ? {
        ...i,
        linkedECRId: ecr.id,
        linkedECRNo: ecr.changeNo,
        status: 'ecr_created' as IssueStatus,
        logs: [...i.logs, newLog]
      } : i)
    })
    
    return { ecrId: ecr.id, ecrNo: ecr.changeNo }
  },
  
  // 关闭问题
  closeIssue: (id, operator, comment) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return
    
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '关闭问题',
      operator,
      date: `${dateStr} ${timeStr}`,
      comment,
      fromStatus: issue.status,
      toStatus: 'closed',
    }
    
    set({
      issues: issues.map(i => i.id === id ? {
        ...i,
        status: 'closed' as IssueStatus,
        closeDate: dateStr,
        logs: [...i.logs, newLog]
      } : i)
    })
  },
  
  // 拒绝问题
  rejectIssue: (id, operator, reason) => {
    const { issues } = get()
    const issue = issues.find(i => i.id === id)
    if (!issue) return
    
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const timeStr = now.toTimeString().slice(0, 5)
    
    const newLog: IssueLog = {
      id: `log-${Date.now()}`,
      action: '拒绝问题',
      operator,
      date: `${dateStr} ${timeStr}`,
      comment: reason,
      fromStatus: issue.status,
      toStatus: 'rejected',
    }
    
    set({
      issues: issues.map(i => i.id === id ? {
        ...i,
        status: 'rejected' as IssueStatus,
        logs: [...i.logs, newLog]
      } : i)
    })
  },
  
  // 查询方法
  getIssueById: (id) => {
    return get().issues.find(i => i.id === id)
  },
  
  getIssuesByStatus: (status) => {
    return get().issues.filter(i => i.status === status)
  },
  
  getIssuesByPart: (partNo) => {
    return get().issues.filter(i => i.affectedParts.includes(partNo))
  },
  
  getPendingECRIssues: () => {
    return get().issues.filter(i => i.status === 'pending_ecr')
  },
}))
