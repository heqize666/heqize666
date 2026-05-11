// ─── 订单BOM类型定义 ───────────────────────────────────────────────

export type OrderBOMStatus = "草稿" | "审批中" | "已发布" | "已作废"

/** 选配特征项的一条选择记录 */
export interface FeatureSelection {
  featureId: string       // 特征节点 id
  featureName: string     // 特征节点名称
  featureCode: string     // 特征节点编码
  selectedItemId: string  // 选中的料件 id
  selectedItemCode: string
  selectedItemName: string
  selectedItemSpec?: string
  qty: number
  unit: string
}

/** 订单BOM结构节点（扁平化，带层级） */
export interface OrderBOMItem {
  id: string
  parentId: string | null
  level: number
  materialCode: string
  materialName: string
  specification?: string
  qty: number
  unit: string
  materialAttr: string
  /** 来源：固定件 / 选配件 */
  source: "固定" | "选配"
  remark?: string
}

/** 订单BOM主记录（对应 ZMM_ORDER_BOM） */
export interface OrderBOMRecord {
  id: string
  /** 订单BOM编号（系统生成） */
  orderBomNo: string
  /** 所属超级BOM id */
  superBomId: string
  superBomName: string
  /** 顶级节点编码 = 项目号 */
  projectNo: string
  /** 订单号 */
  orderNo: string
  /** 产品分类 */
  categoryId: string
  categoryName: string
  /** 顶级物料编码 */
  topMaterialCode: string
  topMaterialName: string
  /** 发布状态 */
  status: OrderBOMStatus
  /** 选配记录 */
  featureSelections: FeatureSelection[]
  /** 生成的BOM条目 */
  bomItems: OrderBOMItem[]
  /** 创建人 */
  createdBy: string
  createdAt: string
  /** 审批人 */
  approvedBy?: string
  approvedAt?: string
  /** 事业部 */
  businessUnit: string
  remark?: string
}

// ─── Mock 数据 ─────────────────────────────────────────────────────

const DEMO_FEATURE_SELECTIONS_001: FeatureSelection[] = [
  {
    featureId: "feat-001-mem",
    featureName: "内存配置",
    featureCode: "FEAT-20260101-001",
    selectedItemId: "item-1-2",
    selectedItemCode: "MEM-16G",
    selectedItemName: "内存条 16G DDR5",
    selectedItemSpec: "DDR5 4800MHz",
    qty: 1,
    unit: "个",
  },
  {
    featureId: "feat-001-ssd",
    featureName: "固态硬盘配置",
    featureCode: "FEAT-20260101-002",
    selectedItemId: "item-2-2",
    selectedItemCode: "SSD-512G",
    selectedItemName: "固态硬盘 512G NVMe",
    selectedItemSpec: "M.2 PCIe4.0",
    qty: 1,
    unit: "个",
  },
]

const DEMO_BOM_ITEMS_001: OrderBOMItem[] = [
  { id: "obi-1", parentId: null, level: 0, materialCode: "PRJ-2026-001", materialName: "光伏逆变器-定制系列（项目机）", specification: "", qty: 1, unit: "台", materialAttr: "配置类", source: "固定" },
  { id: "obi-2", parentId: "obi-1", level: 1, materialCode: "MEM-16G", materialName: "内存条 16G DDR5", specification: "DDR5 4800MHz", qty: 1, unit: "个", materialAttr: "外购", source: "选配" },
  { id: "obi-3", parentId: "obi-1", level: 1, materialCode: "SSD-512G", materialName: "固态硬盘 512G NVMe", specification: "M.2 PCIe4.0", qty: 1, unit: "个", materialAttr: "外购", source: "选配" },
  { id: "obi-4", parentId: "obi-1", level: 1, materialCode: "KB-STD", materialName: "标准键盘", specification: "USB有线，104键", qty: 1, unit: "个", materialAttr: "外购", source: "固定" },
  { id: "obi-5", parentId: "obi-1", level: 1, materialCode: "MS-STD", materialName: "标准鼠标", specification: "USB有线光电鼠标", qty: 1, unit: "个", materialAttr: "外购", source: "固定" },
]

export const MOCK_ORDER_BOMS: OrderBOMRecord[] = [
  {
    id: "obom-001",
    orderBomNo: "OBOM-2026-00001",
    superBomId: "sbom-001",
    superBomName: "光伏逆变器-定制系列",
    projectNo: "PRJ-2026-001",
    orderNo: "SO-2026-10001",
    categoryId: "cat-1-1",
    categoryName: "逆变器",
    topMaterialCode: "OPT-001-CFG",
    topMaterialName: "光伏逆变器-配置类",
    status: "已发布",
    featureSelections: DEMO_FEATURE_SELECTIONS_001,
    bomItems: DEMO_BOM_ITEMS_001,
    createdBy: "张工",
    createdAt: "2026-04-10",
    approvedBy: "李工",
    approvedAt: "2026-04-11",
    businessUnit: "光伏事业部",
    remark: "客户定制：16G内存+512G固态",
  },
  {
    id: "obom-002",
    orderBomNo: "OBOM-2026-00002",
    superBomId: "sbom-001",
    superBomName: "光伏逆变器-定制系列",
    projectNo: "PRJ-2026-002",
    orderNo: "SO-2026-10002",
    categoryId: "cat-1-1",
    categoryName: "逆变器",
    topMaterialCode: "OPT-001-CFG",
    topMaterialName: "光伏逆变器-配置类",
    status: "审批中",
    featureSelections: [
      { featureId: "feat-001-mem", featureName: "内存配置", featureCode: "FEAT-20260101-001", selectedItemId: "item-1-3", selectedItemCode: "MEM-32G", selectedItemName: "内存条 32G DDR5", selectedItemSpec: "DDR5 4800MHz", qty: 1, unit: "个" },
      { featureId: "feat-001-ssd", featureName: "固态硬盘配置", featureCode: "FEAT-20260101-002", selectedItemId: "item-2-3", selectedItemCode: "SSD-1T", selectedItemName: "固态硬盘 1T NVMe", selectedItemSpec: "M.2 PCIe4.0", qty: 1, unit: "个" },
    ],
    bomItems: [],
    createdBy: "王工",
    createdAt: "2026-04-20",
    businessUnit: "光伏事业部",
  },
  {
    id: "obom-003",
    orderBomNo: "OBOM-2026-00003",
    superBomId: "sbom-002",
    superBomName: "光伏储能系统-标准系列",
    projectNo: "PRJ-2026-003",
    orderNo: "SO-2026-10003",
    categoryId: "cat-1-2",
    categoryName: "储能系统",
    topMaterialCode: "SOL-002-CFG",
    topMaterialName: "储能系统-配置类",
    status: "草稿",
    featureSelections: [],
    bomItems: [],
    createdBy: "李工",
    createdAt: "2026-04-25",
    businessUnit: "储能事业部",
  },
]
