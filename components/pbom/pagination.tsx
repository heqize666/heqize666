"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

interface PaginationProps {
  total: number
  pageSize?: number
  currentPage?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
}

export function Pagination({
  total,
  pageSize = 20,
  currentPage = 1,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const [jumpPage, setJumpPage] = useState("")
  const totalPages = Math.ceil(total / pageSize)

  const handlePageClick = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      onPageChange?.(page)
    }
  }

  const handleJump = () => {
    const page = parseInt(jumpPage)
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      onPageChange?.(page)
      setJumpPage("")
    }
  }

  const renderPageNumbers = () => {
    const pages: (number | string)[] = []
    
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      pages.push(1)
      if (currentPage > 4) {
        pages.push("...")
      }
      
      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)
      
      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) {
          pages.push(i)
        }
      }
      
      if (currentPage < totalPages - 3) {
        pages.push("...")
      }
      pages.push(totalPages)
    }
    
    return pages
  }

  return (
    <div className="h-10 bg-white border-t border-[#e5e9ef] px-4 flex items-center justify-between text-xs">
      <div className="text-[#666]">
        共 {total.toLocaleString()} 条
      </div>
      
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-[#666] hover:bg-[#f0f0f0]"
          disabled={currentPage === 1}
          onClick={() => handlePageClick(currentPage - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        
        {renderPageNumbers().map((page, index) => (
          <Button
            key={index}
            variant="ghost"
            size="sm"
            className={cn(
              "h-7 min-w-7 px-1.5 text-xs",
              page === currentPage && "bg-[#4a90d9] text-white hover:bg-[#3a7fc8]",
              page !== currentPage && page !== "..." && "text-[#333] hover:bg-[#f0f0f0]",
              page === "..." && "cursor-default hover:bg-transparent text-[#666]"
            )}
            disabled={page === "..."}
            onClick={() => typeof page === "number" && handlePageClick(page)}
          >
            {page}
          </Button>
        ))}
        
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-[#666] hover:bg-[#f0f0f0]"
          disabled={currentPage === totalPages}
          onClick={() => handlePageClick(currentPage + 1)}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
      
      <div className="flex items-center gap-1.5">
        <Select
          value={String(pageSize)}
          onValueChange={(value) => onPageSizeChange?.(parseInt(value))}
        >
          <SelectTrigger className="w-20 h-7 text-xs border-[#d9d9d9]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10" className="text-xs">10 条/页</SelectItem>
            <SelectItem value="20" className="text-xs">20 条/页</SelectItem>
            <SelectItem value="50" className="text-xs">50 条/页</SelectItem>
            <SelectItem value="100" className="text-xs">100 条/页</SelectItem>
          </SelectContent>
        </Select>
        
        <span className="text-[#666]">跳至</span>
        <Input
          type="text"
          value={jumpPage}
          onChange={(e) => setJumpPage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleJump()}
          className="w-12 h-7 text-center text-xs border-[#d9d9d9]"
        />
        <span className="text-[#666]">页</span>
      </div>
    </div>
  )
}
