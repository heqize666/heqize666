"use client"

import { ArrowRight, ExternalLink, Link2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { 
  type ChangeRequest, 
  typeMap,
  statusMap,
} from "@/lib/change-types"
import { useChangeStore } from "@/lib/change-store"

interface RelationPanelProps {
  item: ChangeRequest
  onViewRelated: (changeNo: string) => void
}

export function RelationPanel({ item, onViewRelated }: RelationPanelProps) {
  const { relations, changes } = useChangeStore()
  
  // 获取相关的变更单
  const relatedChanges = relations.filter(
    r => r.sourceNo === item.changeNo || r.targetNo === item.changeNo
  )

  if (relatedChanges.length === 0) {
    return (
      <div className="p-4">
        <div className="text-xs text-[#666] mb-3 flex items-center gap-1">
          <Link2 className="h-3.5 w-3.5" />
          关联变更单
        </div>
        <div className="text-xs text-[#999] py-6 text-center border border-dashed border-[#e5e9ef] rounded">
          暂无关联的变更单
        </div>
        <Button 
          variant="outline" 
          className="w-full h-8 text-xs border-dashed mt-3"
        >
          <Link2 className="h-3.5 w-3.5 mr-1" />
          添加关联
        </Button>
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="text-xs text-[#666] mb-3 flex items-center gap-1">
        <Link2 className="h-3.5 w-3.5" />
        关联变更单 ({relatedChanges.length})
      </div>
      
      <div className="space-y-2">
        {relatedChanges.map((relation) => {
          const isSource = relation.sourceNo === item.changeNo
          const relatedNo = isSource ? relation.targetNo : relation.sourceNo
          const relatedType = isSource ? relation.targetType : relation.sourceType
          const relatedItem = changes.find(c => c.changeNo === relatedNo)
          
          return (
            <div 
              key={relation.id}
              className="p-3 bg-[#fafbfc] rounded border border-[#e5e9ef]"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isSource ? (
                    <span className="text-[10px] text-[#52c41a] bg-[#f6ffed] px-1.5 py-0.5 rounded">
                      已转换至
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#1890ff] bg-[#e6f7ff] px-1.5 py-0.5 rounded">
                      转换自
                    </span>
                  )}
                  <span 
                    className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                    style={{ 
                      color: typeMap[relatedType].color, 
                      backgroundColor: `${typeMap[relatedType].color}15` 
                    }}
                  >
                    {typeMap[relatedType].label}
                  </span>
                </div>
                <button 
                  onClick={() => onViewRelated(relatedNo)}
                  className="p-1 text-[#4a90d9] hover:bg-[#e6f7ff] rounded"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
              
              <div 
                className="text-xs text-[#4a90d9] cursor-pointer hover:underline mb-1"
                onClick={() => onViewRelated(relatedNo)}
              >
                {relatedNo}
              </div>
              
              {relatedItem && (
                <>
                  <div className="text-xs text-[#333] mb-1">{relatedItem.title}</div>
                  <div className="flex items-center gap-2">
                    <span 
                      className="px-1.5 py-0.5 rounded text-[10px]"
                      style={{ 
                        color: statusMap[relatedItem.status].color, 
                        backgroundColor: statusMap[relatedItem.status].bgColor 
                      }}
                    >
                      {statusMap[relatedItem.status].label}
                    </span>
                    <span className="text-[10px] text-[#999]">
                      {relation.createDate}
                    </span>
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* 变更链路图 */}
      <div className="mt-4 p-3 bg-white rounded border border-[#e5e9ef]">
        <div className="text-[10px] text-[#666] mb-2">变更链路</div>
        <div className="flex items-center justify-center gap-2 py-2">
          {/* 示例链路: ECR -> ECN -> ECO */}
          <div className="flex flex-col items-center">
            <span 
              className="px-2 py-1 rounded text-[10px] font-medium"
              style={{ 
                color: typeMap.ECR.color, 
                backgroundColor: `${typeMap.ECR.color}15` 
              }}
            >
              ECR
            </span>
            <span className="text-[8px] text-[#999] mt-0.5">请求</span>
          </div>
          <ArrowRight className="h-3 w-3 text-[#d9d9d9]" />
          <div className="flex flex-col items-center">
            <span 
              className="px-2 py-1 rounded text-[10px] font-medium border-2 border-[#4a90d9]"
              style={{ 
                color: typeMap.ECN.color, 
                backgroundColor: `${typeMap.ECN.color}15` 
              }}
            >
              ECN
            </span>
            <span className="text-[8px] text-[#4a90d9] mt-0.5">当前</span>
          </div>
          <ArrowRight className="h-3 w-3 text-[#d9d9d9]" />
          <div className="flex flex-col items-center">
            <span 
              className="px-2 py-1 rounded text-[10px] font-medium"
              style={{ 
                color: typeMap.ECO.color, 
                backgroundColor: `${typeMap.ECO.color}15` 
              }}
            >
              ECO
            </span>
            <span className="text-[8px] text-[#999] mt-0.5">执行</span>
          </div>
        </div>
      </div>

      <Button 
        variant="outline" 
        className="w-full h-8 text-xs border-dashed mt-3"
      >
        <Link2 className="h-3.5 w-3.5 mr-1" />
        添加关联
      </Button>
    </div>
  )
}
