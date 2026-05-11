import { create } from "zustand"
import type {
  SuperBOMRecord,
  SuperBOMStatus,
  SuperBOMVersion,
  SuperBOMChangeRecord,
  BOMChildItem,
  ConfigConstraint,
  SuperBOMApprovalRecord,
  ProductCategory,
  AttributeConstraint,
} from "./super-bom-types"

// 产品分类树 mock 数据
export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: "cat-1", code: "RES", name: "耐热材料产品",
    children: [
      { id: "cat-1-1", code: "RES-FUR", name: "工业炉热场" },
      { id: "cat-1-2", code: "RES-FIB", name: "纤维制品" },
      { id: "cat-1-3", code: "RES-PAD", name: "垫块配方" },
    ],
  },
  {
    id: "cat-2", code: "CHE", name: "化学材料",
    children: [
      { id: "cat-2-1", code: "CHE-SIL", name: "硅基材料" },
      { id: "cat-2-2", code: "CHE-ALU", name: "氧化铝材料" },
    ],
  },
  {
    id: "cat-3", code: "ASM", name: "装配组件",
    children: [
      { id: "cat-3-1", code: "ASM-FUR", name: "炉胆装配" },
      { id: "cat-3-2", code: "ASM-STR", name: "支撑结构" },
    ],
  },
]

// ── 595-9A 热场 BOM 物料子项 ──────────────────────────────────────────
// 特征类1：炉胆配方选型（大垫块配方 vs 小垫块配方）
const feat_padFormula: BOMChildItem = {
  id: "feat-pad-formula",
  materialCode: "FEAT-PAD",
  materialName: "配置垫块配方",
  materialAttr: "特征类",
  specification: "根据炉型选择",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "二选一：大垫块配方 / 小垫块配方",
  subItems: [
    {
      id: "sub-pad-large",
      materialCode: "YY22-04-08-02",
      materialName: "1350-400大垫块",
      materialAttr: "自制",
      specification: "15*77*80",
      unit: "件",
      quantity: 4,
      configAttr: "可替换",
      remark: "标准用量4件",
      attributes: [
        { key: "垫块类型", value: "大垫块" },
        { key: "规格", value: "15*77*80" },
        { key: "炉型", value: "1350-400" },
        { key: "材质", value: "1260纤维" },
        { key: "供应商", value: "华耀" },
        { key: "硬度等级", value: "标准" },
      ],
    },
    {
      id: "sub-pad-small",
      materialCode: "YY22-03-17-01",
      materialName: "1350-400小垫块",
      materialAttr: "自制",
      specification: "80*15*15",
      unit: "件",
      quantity: 112,
      configAttr: "可替换",
      remark: "标准用量112件",
      attributes: [
        { key: "垫块类型", value: "小垫块" },
        { key: "规格", value: "80*15*15" },
        { key: "炉型", value: "1350-400" },
        { key: "材质", value: "1260纤维" },
        { key: "供应商", value: "华耀" },
        { key: "硬度等级", value: "轻质" },
      ],
    },
  ],
}

// 特征类2：纤维板选型（T80 vs T15）
const feat_fiberboard: BOMChildItem = {
  id: "feat-fiberboard",
  materialCode: "FEAT-FIB",
  materialName: "配置纤维板",
  materialAttr: "特征类",
  specification: "根据工艺选择",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "二选一：T80纤维板 / T15纤维板",
  subItems: [
    {
      id: "sub-fib-t80",
      materialCode: "YY22-03-17-04",
      materialName: "1350-400纤维板",
      materialAttr: "自制",
      specification: "1000*600*T80",
      unit: "件",
      quantity: 0.024,
      configAttr: "可替换",
      remark: "标准用量0.024件",
      attributes: [
        { key: "厚度", value: "T80" },
        { key: "规格", value: "1000*600" },
        { key: "炉型", value: "1350-400" },
        { key: "密度等级", value: "标准" },
        { key: "供应商", value: "鲁阳" },
        { key: "用途", value: "大垫块" },
      ],
    },
    {
      id: "sub-fib-t15",
      materialCode: "YY22-03-17-01",
      materialName: "1350-400纤维板",
      materialAttr: "自制",
      specification: "1000*600*T15",
      unit: "件",
      quantity: 0.2576,
      configAttr: "可替换",
      remark: "标准用量0.2576件",
      attributes: [
        { key: "厚度", value: "T15" },
        { key: "规格", value: "1000*600" },
        { key: "炉型", value: "1350-400" },
        { key: "密度等级", value: "轻质" },
        { key: "供应商", value: "鲁阳" },
        { key: "用途", value: "小垫块" },
      ],
    },
  ],
}

// 特征类3：纤维棉选型（高温煅烧XT-S / 标准XT-S）
const feat_fiberCotton: BOMChildItem = {
  id: "feat-fiber-cotton",
  materialCode: "FEAT-FCT",
  materialName: "配置1260纤维棉",
  materialAttr: "特征类",
  specification: "XT-S工艺",
  unit: "千克",
  quantity: 1,
  configAttr: "可选择",
  remark: "多选一：大垫块用量 / 小垫块用量",
  subItems: [
    {
      id: "sub-fct-large",
      materialCode: "15.02.05.0193",
      materialName: "1260纤维棉（大垫块）",
      materialAttr: "自制",
      specification: "XT-S（1100°C煅烧，粉碎&过筛）",
      unit: "千克",
      quantity: 0.2729,
      configAttr: "可替换",
      remark: "大垫块配方用量",
      attributes: [
        { key: "用途", value: "大垫块" },
        { key: "工艺", value: "XT-S" },
        { key: "煅烧温度", value: "1100°C" },
        { key: "处理", value: "粉碎过筛" },
      ],
    },
    {
      id: "sub-fct-small",
      materialCode: "15.02.05.0193",
      materialName: "1260纤维棉（小垫块）",
      materialAttr: "自制",
      specification: "XT-S（1100°C煅烧，粉碎&过筛）",
      unit: "千克",
      quantity: 0.8114,
      configAttr: "可替换",
      remark: "小垫块配方用量",
      attributes: [
        { key: "用途", value: "小垫块" },
        { key: "工艺", value: "XT-S" },
        { key: "煅烧温度", value: "1100°C" },
        { key: "处理", value: "粉碎过筛" },
      ],
    },
    {
      id: "sub-fct-form",
      materialCode: "200502000512",
      materialName: "1260纤维棉（炉配方）",
      materialAttr: "自制",
      specification: "JG-38-2-20 XT-S（粉碎，过筛一次）",
      unit: "千克",
      quantity: 28.476,
      configAttr: "可替换",
      remark: "炉胆成型配方用量",
      attributes: [
        { key: "用途", value: "炉配方" },
        { key: "工艺", value: "JG-38-2-20" },
        { key: "处理", value: "粉碎过筛一次" },
        { key: "密度等级", value: "标准" },
      ],
    },
  ],
}

// 特征类4：纤维毯选型
const feat_fiberBlanket: BOMChildItem = {
  id: "feat-fiber-blanket",
  materialCode: "FEAT-FBK",
  materialName: "配置1260纤维毯",
  materialAttr: "特征类",
  specification: "7200*620*卷状",
  unit: "千克",
  quantity: 1,
  configAttr: "可选择",
  remark: "多选一：大垫块用 / 小垫块用 / 炉用",
  subItems: [
    {
      id: "sub-fbk-large",
      materialCode: "550104000008",
      materialName: "1260纤维毯（大垫块）",
      materialAttr: "外购",
      specification: "7200*620*卷状",
      unit: "千克",
      quantity: 0.307,
      configAttr: "可����换",
      remark: "大垫块配方用量",
      attributes: [
        { key: "用途", value: "大垫块" },
        { key: "规格", value: "7200*620" },
        { key: "形态", value: "卷状" },
        { key: "密度等级", value: "标准" },
      ],
    },
    {
      id: "sub-fbk-small",
      materialCode: "550104000008",
      materialName: "1260纤维毯（小垫块）",
      materialAttr: "外购",
      specification: "7200*620*卷状",
      unit: "千克",
      quantity: 0.913,
      configAttr: "可替换",
      remark: "小垫块配方用量",
      attributes: [
        { key: "用途", value: "小垫块" },
        { key: "规格", value: "7200*620" },
        { key: "形态", value: "卷状" },
        { key: "密度等级", value: "标准" },
      ],
    },
    {
      id: "sub-fbk-form",
      materialCode: "550104000005",
      materialName: "1260纤维毯（炉用）",
      materialAttr: "外购",
      specification: "7200*625*卷状",
      unit: "千克",
      quantity: 28.59,
      configAttr: "可替换",
      remark: "炉胆成型配方",
      attributes: [
        { key: "用途", value: "炉配方" },
        { key: "规格", value: "7200*625" },
        { key: "形态", value: "卷状" },
        { key: "密度等级", value: "高密度" },
      ],
    },
  ],
}

// 特征类5：电热丝选配（多物料多属性，用于级联测试）
const feat_heaterWire: BOMChildItem = {
  id: "feat-heater-wire",
  materialCode: "FEAT-HTW",
  materialName: "配置电热丝",
  materialAttr: "特征类",
  specification: "根据材质、品牌、电压、功率选配",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "多属性级联选配示例：材质→品牌→电压→功率逐步缩窄",
  subItems: [
    {
      id: "sub-htw-001",
      materialCode: "400409000152",
      materialName: "595-9A电热丝（380-1）",
      materialAttr: "外购",
      specification: "YY23-09-26-10",
      unit: "件",
      quantity: 2,
      configAttr: "可替换",
      remark: "S304材质 / 505品牌 / 380V / 高功率",
      attributes: [
        { key: "材质", value: "S304" },
        { key: "品牌", value: "505" },
        { key: "电压", value: "380V" },
        { key: "功率", value: "高功率" },
      ],
    },
    {
      id: "sub-htw-002",
      materialCode: "400409000153",
      materialName: "595-9A电热丝（380-2）",
      materialAttr: "外购",
      specification: "YY23-09-26-11",
      unit: "件",
      quantity: 2,
      configAttr: "可替换",
      remark: "S304材质 / 110品牌 / 380V / 标准功率",
      attributes: [
        { key: "材质", value: "S304" },
        { key: "品牌", value: "110" },
        { key: "电压", value: "380V" },
        { key: "功率", value: "标准功率" },
      ],
    },
    {
      id: "sub-htw-003",
      materialCode: "400409000154",
      materialName: "595-9A电热丝（220-1）",
      materialAttr: "外购",
      specification: "YY23-09-26-12",
      unit: "件",
      quantity: 4,
      configAttr: "可替换",
      remark: "S316材质 / 505品牌 / 220V / 高功率",
      attributes: [
        { key: "材质", value: "S316" },
        { key: "品牌", value: "505" },
        { key: "电压", value: "220V" },
        { key: "功率", value: "高功率" },
      ],
    },
    {
      id: "sub-htw-004",
      materialCode: "400409000155",
      materialName: "595-9A电热丝（220-2）",
      materialAttr: "外购",
      specification: "YY23-09-26-13",
      unit: "件",
      quantity: 4,
      configAttr: "可替换",
      remark: "S316材质 / 东方品牌 / 220V / 标准功率",
      attributes: [
        { key: "材质", value: "S316" },
        { key: "品牌", value: "东方" },
        { key: "电压", value: "220V" },
        { key: "功率", value: "标准功率" },
      ],
    },
    {
      id: "sub-htw-005",
      materialCode: "400409000156",
      materialName: "595-9A电热丝（660-1）",
      materialAttr: "外购",
      specification: "YY23-09-26-14",
      unit: "件",
      quantity: 2,
      configAttr: "可替换",
      remark: "S316材质 / 东方品牌 / 660V / 高功率",
      attributes: [
        { key: "材质", value: "S316" },
        { key: "品牌", value: "东方" },
        { key: "电压", value: "660V" },
        { key: "功率", value: "高功率" },
      ],
    },
    {
      id: "sub-htw-006",
      materialCode: "400409000157",
      materialName: "595-9A电热丝（660-2）",
      materialAttr: "外购",
      specification: "YY23-09-26-15",
      unit: "件",
      quantity: 2,
      configAttr: "可替换",
      remark: "Cr20Ni80材质 / 铁姆肯品牌 / 660V / 高功率",
      attributes: [
        { key: "材质", value: "Cr20Ni80" },
        { key: "品牌", value: "铁姆肯" },
        { key: "电压", value: "660V" },
        { key: "功率", value: "高功率" },
      ],
    },
    {
      id: "sub-htw-007",
      materialCode: "400409000158",
      materialName: "595-9A电热丝（660-3）",
      materialAttr: "外购",
      specification: "YY23-09-26-16",
      unit: "件",
      quantity: 2,
      configAttr: "可替换",
      remark: "Cr20Ni80材质 / 铁姆肯品牌 / 660V / 标准功率",
      attributes: [
        { key: "材质", value: "Cr20Ni80" },
        { key: "品牌", value: "铁姆肯" },
        { key: "电压", value: "660V" },
        { key: "功率", value: "标准功率" },
      ],
    },
    {
      id: "sub-htw-008",
      materialCode: "400409000159",
      materialName: "595-9A电热丝（380-3）",
      materialAttr: "外购",
      specification: "YY23-09-26-17",
      unit: "件",
      quantity: 4,
      configAttr: "可替换",
      remark: "Cr20Ni80材质 / 505品牌 / 380V / 标准功率",
      attributes: [
        { key: "材质", value: "Cr20Ni80" },
        { key: "品牌", value: "505" },
        { key: "电压", value: "380V" },
        { key: "功率", value: "标准功率" },
      ],
    },
  ],
}

// 固定子项集合
const fixedItems: BOMChildItem[] = [
  {
    id: "fixed-furnace-asm",
    materialCode: "300201012466",
    materialName: "595-9A炉胆装配组件",
    materialAttr: "自制",
    specification: "YY23-09-25-05",
    unit: "件",
    quantity: 1,
    configAttr: "固定",
    remark: "已审核，标准件，变动",
  },
  {
    id: "fixed-furnace-h410",
    materialCode: "200502000113",
    materialName: "595-9A成型炉胆H410",
    materialAttr: "自制",
    specification: "YY23-09-25-01",
    unit: "件",
    quantity: 2,
    configAttr: "固定",
    remark: "炉胆主体成型件",
  },
  {
    id: "fixed-heater-380-1",
    materialCode: "400409000152",
    materialName: "595-9A电热丝（380-1）",
    materialAttr: "选配料件",
    specification: "YY23-09-26-10",
    unit: "件",
    quantity: 2,
    configAttr: "选配",
    remark: "电热丝，S304材质505品牌",
    attributes: [
      { key: "材质", value: "S304" },
      { key: "品牌", value: "505" },
      { key: "电压", value: "380V" },
      { key: "功率", value: "高功率" },
    ],
  },
  {
    id: "fixed-heater-380-2",
    materialCode: "400409000153",
    materialName: "595-9A电热丝（380-2）",
    materialAttr: "选配料件",
    specification: "YY23-09-26-11",
    unit: "件",
    quantity: 2,
    configAttr: "选配",
    remark: "电热丝，S304材质110品牌",
    attributes: [
      { key: "材质", value: "S304" },
      { key: "品牌", value: "110" },
      { key: "电压", value: "380V" },
      { key: "功率", value: "标准功率" },
    ],
  },
  {
    id: "fixed-silica-sol",
    materialCode: "15.02.05.0188",
    materialName: "白刚玉粉",
    materialAttr: "外购",
    specification: "GY-200F/（25kg/袋）",
    unit: "千克",
    quantity: 0.091,
    configAttr: "固定",
    remark: "大垫块固化用",
  },
  {
    id: "fixed-silica-gel",
    materialCode: "15.02.05.0185",
    materialName: "硅溶胶",
    materialAttr: "外购",
    specification: "钠型/JN30",
    unit: "千克",
    quantity: 0.1092,
    configAttr: "固定",
    remark: "固化用，标准件",
  },
  {
    id: "fixed-starch",
    materialCode: "15.02.05.0190",
    materialName: "淀粉",
    materialAttr: "外购",
    specification: "阳离子淀粉（Y-CD）/变性淀粉",
    unit: "千克",
    quantity: 0.0262,
    configAttr: "固定",
    remark: "固化辅料",
  },
  {
    id: "fixed-binder-large",
    materialCode: "300201002896",
    materialName: "单个大垫块固化用硅溶胶",
    materialAttr: "虚项",
    specification: "YY23-04-25-00",
    unit: "件",
    quantity: 4,
    configAttr: "固定",
    remark: "虚拟配方，BOM版本3002010028",
  },
  {
    id: "fixed-rj-ja30",
    materialCode: "550201000058",
    materialName: "55E-RJ-JA30",
    materialAttr: "外购",
    specification: "JA-30-11  JA-表示碱性氨型；30-表示固含量",
    unit: "千克",
    quantity: 0.044,
    configAttr: "固定",
    remark: "外购辅料",
  },
  {
    id: "fixed-lp-formula",
    materialCode: "200502000516",
    materialName: "1260LP-300成型配方",
    materialAttr: "自制",
    specification: "JG-38-02-31",
    unit: "件",
    quantity: 0.226,
    configAttr: "固定",
    remark: "BOM版本2005020005",
  },
  {
    id: "fixed-binder-small",
    materialCode: "300201002895",
    materialName: "单个小垫块固化用硅溶胶",
    materialAttr: "虚项",
    specification: "YY23-04-24-00",
    unit: "件",
    quantity: 112,
    configAttr: "固定",
    remark: "虚拟配方",
  },
  {
    id: "fixed-furnace-binder",
    materialCode: "300200100057",
    materialName: "595系列单个炉胆固化用硅溶胶",
    materialAttr: "虚项",
    specification: "钠型/JN30/YY23-02-10-00",
    unit: "件",
    quantity: 2,
    configAttr: "固定",
    remark: "炉胆固化虚拟配方",
  },
]

// 汇总：595-9A热场所有BOM子项
const items_595_9A: BOMChildItem[] = [
  feat_padFormula,
  feat_fiberboard,
  feat_fiberCotton,
  feat_fiberBlanket,
  feat_heaterWire,
  ...fixedItems,
]

// ── 1350-400大垫块：电热丝选配特征类 ────────────────────────────────
const feat_largepad_heater: BOMChildItem = {
  id: "feat-lp-heater",
  materialCode: "FEAT-20260507-X85",
  materialName: "选配电热丝",
  materialAttr: "特征类",
  specification: "根据材质、品牌、电压选配电热丝",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "自动生成",
  subItems: [
    {
      id: "lp-htw-001",
      materialCode: "400409000152",
      materialName: "595-9A电热丝（380-1）",
      materialAttr: "选配料件",
      specification: "YY23-09-26-10",
      unit: "件",
      quantity: 2,
      configAttr: "选配",
      remark: "S304 / 505品牌 / 380V",
      attributes: [
        { key: "材质", value: "S304" },
        { key: "品牌", value: "505" },
        { key: "电压", value: "380V" },
        { key: "功率等级", value: "高功率" },
      ],
    },
    {
      id: "lp-htw-002",
      materialCode: "400409000153",
      materialName: "595-9A电热丝（380-2）",
      materialAttr: "选配料件",
      specification: "YY23-09-26-11",
      unit: "件",
      quantity: 2,
      configAttr: "选配",
      remark: "S304 / 110品牌 / 380V",
      attributes: [
        { key: "材质", value: "S304" },
        { key: "品牌", value: "110" },
        { key: "电压", value: "380V" },
        { key: "功率等级", value: "标准功率" },
      ],
    },
    {
      id: "lp-htw-003",
      materialCode: "400409000160",
      materialName: "595-9A电热丝（220-1）",
      materialAttr: "选配料件",
      specification: "YY23-09-26-20",
      unit: "件",
      quantity: 4,
      configAttr: "选配",
      remark: "S316 / 东方品牌 / 220V",
      attributes: [
        { key: "材质", value: "S316" },
        { key: "品牌", value: "东方" },
        { key: "电压", value: "220V" },
        { key: "功率等级", value: "标准功率" },
      ],
    },
    {
      id: "lp-htw-004",
      materialCode: "400409000161",
      materialName: "595-9A电热丝（660-1）",
      materialAttr: "选配料件",
      specification: "YY23-09-26-21",
      unit: "件",
      quantity: 2,
      configAttr: "选配",
      remark: "Cr20Ni80 / 铁姆肯 / 660V",
      attributes: [
        { key: "材质", value: "Cr20Ni80" },
        { key: "品牌", value: "铁姆肯" },
        { key: "电压", value: "660V" },
        { key: "功率等级", value: "高功率" },
      ],
    },
  ],
}

// ── 1350-400大垫块：纤维板规格选配特征类 ────────────────────────────
const feat_largepad_fiberboard: BOMChildItem = {
  id: "feat-lp-fiberboard",
  materialCode: "FEAT-20260507-9CL",
  materialName: "选配纤维板",
  materialAttr: "特征类",
  specification: "按厚度、密度等级、用途选配对应纤维板",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "自动生成",
  subItems: [
    {
      id: "lp-fb-t80-std",
      materialCode: "550104000008",
      materialName: "1260纤维毯",
      materialAttr: "选配料件",
      specification: "1000*600*T80",
      unit: "千克",
      quantity: 1.124,
      configAttr: "选配",
      remark: "标准密度T80，大垫块用",
      attributes: [
        { key: "厚度", value: "T80" },
        { key: "密度等级", value: "标准" },
        { key: "用途", value: "大垫块" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
    {
      id: "lp-fb-t80-hd",
      materialCode: "550104000009",
      materialName: "1260纤维毯（高密）",
      materialAttr: "选配料件",
      specification: "1000*600*T80-HD",
      unit: "千克",
      quantity: 1.124,
      configAttr: "选配",
      remark: "高密度T80，高温炉用",
      attributes: [
        { key: "厚度", value: "T80" },
        { key: "密度等级", value: "高密度" },
        { key: "用途", value: "高温炉" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
    {
      id: "lp-fb-t15-light",
      materialCode: "550104000010",
      materialName: "1260纤维毯（轻质）",
      materialAttr: "选配料件",
      specification: "1000*600*T15",
      unit: "千克",
      quantity: 0.913,
      configAttr: "选配",
      remark: "轻质T15，小垫块用",
      attributes: [
        { key: "厚度", value: "T15" },
        { key: "密度等级", value: "轻质" },
        { key: "用途", value: "小垫块" },
        { key: "供应商", value: "华耀" },
      ],
    },
    {
      id: "lp-fb-t15-std",
      materialCode: "550104000011",
      materialName: "1260纤维毯（T15标准）",
      materialAttr: "选配料件",
      specification: "1000*600*T15-STD",
      unit: "千克",
      quantity: 0.913,
      configAttr: "选配",
      remark: "标准密度T15",
      attributes: [
        { key: "厚度", value: "T15" },
        { key: "密度等级", value: "标准" },
        { key: "用途", value: "小垫块" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
  ],
}

// ── 1350-400大垫块配方 BOM 物料子项 ──────────────────────────────────
const items_largepad: BOMChildItem[] = [
  feat_largepad_heater,
  feat_largepad_fiberboard,
  {
    id: "lp-fct",
    materialCode: "15.02.05.0193",
    materialName: "1260纤维棉",
    materialAttr: "自制",
    specification: "XT-S（1100°C煅烧，粉碎&过筛）",
    unit: "千克",
    quantity: 30.0,
    configAttr: "固定",
    remark: "标准用量30kg，已审核",
  },
  {
    id: "lp-fct2",
    materialCode: "15.02.05.0194",
    materialName: "1260纤维棉",
    materialAttr: "自制",
    specification: "XT-S（1100°C煅烧，粉碎&过筛）",
    unit: "千克",
    quantity: 20.0,
    configAttr: "固定",
    remark: "辅助用量",
  },
  {
    id: "lp-alu",
    materialCode: "15.02.05.0188",
    materialName: "白刚玉粉",
    materialAttr: "外购",
    specification: "GY-200F/（25kg/袋）",
    unit: "千克",
    quantity: 10.0,
    configAttr: "固定",
    remark: "",
  },
  {
    id: "lp-sil",
    materialCode: "15.02.05.0185",
    materialName: "硅溶胶",
    materialAttr: "外购",
    specification: "钠型/JN30",
    unit: "千克",
    quantity: 12.0,
    configAttr: "固定",
    remark: "",
  },
  {
    id: "lp-starch",
    materialCode: "15.02.05.0190",
    materialName: "淀粉",
    materialAttr: "外购",
    specification: "阳离子淀粉（Y-CD）/变性淀粉",
    unit: "千克",
    quantity: 2.88,
    configAttr: "固定",
    remark: "",
  },
  {
    id: "lp-rj",
    materialCode: "550201000058",
    materialName: "55E-RJ-JA30",
    materialAttr: "外购",
    specification: "JA-30-11  碱性氨型",
    unit: "千克",
    quantity: 0.011,
    configAttr: "固定",
    remark: "标准用量0.044kg",
  },
]

// ── 纤维板配方选配特征类（厚度/密度选配）──
const feat_fiberboard_type: BOMChildItem = {
  id: "feat-ff-type",
  materialCode: "FEAT-FFB-TYPE",
  materialName: "配置纤维板规格",
  materialAttr: "特征类",
  specification: "按厚度、密度等级选配对应纤维板",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "自动生成",
  subItems: [
    {
      id: "ff-board-t80-std",
      materialCode: "YY22-03-17-04",
      materialName: "1350-400纤维板 T80标准",
      materialAttr: "选配料件",
      specification: "1000*600*T80",
      unit: "件",
      quantity: 0.02,
      configAttr: "选配",
      remark: "标准密度，大垫块用",
      attributes: [
        { key: "厚度", value: "T80" },
        { key: "密度等级", value: "标准" },
        { key: "用途", value: "大垫块" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
    {
      id: "ff-board-t80-heavy",
      materialCode: "YY22-03-17-05",
      materialName: "1350-400纤维板 T80高密",
      materialAttr: "选配料件",
      specification: "1000*600*T80-HD",
      unit: "件",
      quantity: 0.02,
      configAttr: "选配",
      remark: "高密度，高温炉用",
      attributes: [
        { key: "厚度", value: "T80" },
        { key: "密度等级", value: "高密度" },
        { key: "用途", value: "高温炉" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
    {
      id: "ff-board-t15-light",
      materialCode: "YY22-03-17-06",
      materialName: "1350-400纤维板 T15轻质",
      materialAttr: "选配料件",
      specification: "1000*600*T15",
      unit: "件",
      quantity: 0.2576,
      configAttr: "选配",
      remark: "轻质，小垫块用",
      attributes: [
        { key: "厚度", value: "T15" },
        { key: "密度等级", value: "轻质" },
        { key: "用途", value: "小垫块" },
        { key: "供应商", value: "华耀" },
      ],
    },
    {
      id: "ff-board-t15-std",
      materialCode: "YY22-03-17-07",
      materialName: "1350-400纤维板 T15标准",
      materialAttr: "选配料件",
      specification: "1000*600*T15-STD",
      unit: "件",
      quantity: 0.2576,
      configAttr: "选配",
      remark: "标准密度T15",
      attributes: [
        { key: "厚度", value: "T15" },
        { key: "密度等级", value: "标准" },
        { key: "用途", value: "小垫块" },
        { key: "供应商", value: "鲁阳" },
      ],
    },
  ],
}

// ── 纤维板配方 BOM 物料子项（1350-400配方）──
const items_fiberboard_formula: BOMChildItem[] = [
  feat_fiberboard_type,
  {
    id: "ff-fct",
    materialCode: "15.02.05.0193",
    materialName: "1260纤维棉",
    materialAttr: "自制",
    specification: "XT-S（1100°C煅烧，粉碎&过筛）",
    unit: "千克",
    quantity: 30.0,
    configAttr: "固定",
    remark: "主料",
    attributes: [
      { key: "工艺", value: "XT-S" },
      { key: "煅烧温度", value: "1100°C" },
      { key: "粒度", value: "200目" },
    ],
  },
  {
    id: "ff-fbk",
    materialCode: "550104000008",
    materialName: "1260纤维毯",
    materialAttr: "外购",
    specification: "7200*620*卷状",
    unit: "千克",
    quantity: 1.124,
    configAttr: "固定",
    remark: "辅料",
    attributes: [
      { key: "规格", value: "7200*620" },
      { key: "密度等级", value: "标准" },
    ],
  },
  {
    id: "ff-formula",
    materialCode: "300201127647",
    materialName: "1350-400 纤维板配方",
    materialAttr: "自制",
    specification: "YY25-09-27-00",
    unit: "件",
    quantity: 0.379,
    configAttr: "固定",
    remark: "BOM版本300201127",
    attributes: [
      { key: "版本", value: "YY25-09-27-00" },
      { key: "适用炉型", value: "1350-400" },
    ],
  },
]

// ══════════════════════════════════════════════════════════════════════════════
// 记录5：工业变压器整机 — 多层嵌套演示数据
// 正确结构：bomItems 顶层放配置类节点 + 固定物料（固定物料无 subItems）
//           配置类.subItems → 特征节点（特征类，只有选配时才有 subItems）
//           特征类.subItems → 选配料件（外购/自制，带 attributes，无 subItems）
// ══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// 配置类 A：铁芯系统
//   特征节点 A1：铁芯材质选配   → 选配料件×3（取向硅钢 / 非晶合金 / 纳米晶）
//   特征节点 A2：铁芯结构选配   → 选配料件×3（叠片式 / 卷铁芯 / 三维卷铁芯）
//   特征节点 A3：铁芯截面选配   → 选配料件×3（圆形截面 / 方形截面 / D形截面）
// ────────────────────────────────────────────────�����─���──────────────────────────

// A1：铁芯材质选配
const feat_core_material: BOMChildItem = {
  id: "d5-feat-core-mat",
  materialCode: "FEAT-CORE-MAT",
  materialName: "铁芯材质选配",
  materialAttr: "特征类",
  specification: "根据损耗等级和频率要求选配",
  unit: "千克",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：取向硅钢 / 非晶合金 / 纳米晶",
  subItems: [
    {
      id: "d5-sub-mat-si",
      materialCode: "MTL-CORE-CGO-30Q120",
      materialName: "取向硅钢片 30Q120",
      materialAttr: "外购",
      specification: "30Q120，厚0.30mm，B₈≥1.88T",
      unit: "千克",
      quantity: 850,
      configAttr: "选配",
      remark: "标准工频变压器首选，损耗1.2W/kg",
      attributes: [
        { key: "材质类型", value: "取向硅钢" },
        { key: "牌号", value: "30Q120" },
        { key: "铁损（W/kg）", value: "1.20" },
      ],
    },
    {
      id: "d5-sub-mat-amorphous",
      materialCode: "MTL-CORE-AMORPHOUS-SA1",
      materialName: "非晶合金带材 SA1",
      materialAttr: "外购",
      specification: "SA1，厚0.025mm，Fe基",
      unit: "千克",
      quantity: 720,
      configAttr: "选配",
      remark: "节能型变压器，损耗较取向硅钢降低70%",
      attributes: [
        { key: "材质类型", value: "非晶合金" },
        { key: "牌号", value: "SA1" },
        { key: "铁损（W/kg）", value: "0.20" },
      ],
    },
    {
      id: "d5-sub-mat-nano",
      materialCode: "MTL-CORE-NANO-1K107",
      materialName: "纳米晶合金带材 1K107",
      materialAttr: "外购",
      specification: "1K107，厚0.018mm，Fe基纳米晶",
      unit: "千克",
      quantity: 600,
      configAttr: "选配",
      remark: "高频变压器/电感，损耗极低，≤50kHz",
      attributes: [
        { key: "材质类型", value: "纳米晶" },
        { key: "牌号", value: "1K107" },
        { key: "铁损（W/kg）", value: "0.08" },
      ],
    },
  ],
}

// A2：铁芯结构选配
const feat_core_structure: BOMChildItem = {
  id: "d5-feat-core-str",
  materialCode: "FEAT-CORE-STR",
  materialName: "铁芯结构选配",
  materialAttr: "特征类",
  specification: "根据容量和制造工艺选配铁芯结构",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：叠片式 / 卷铁芯 / 三维卷铁芯",
  subItems: [
    {
      id: "d5-sub-str-laminated",
      materialCode: "CORE-STR-LAMI-STD",
      materialName: "叠片式铁芯组件",
      materialAttr: "自制",
      specification: "45°斜切，多级阶梯接缝，标准叠压",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "适用500kVA以下，工艺成熟",
      attributes: [
        { key: "结构类型", value: "叠片式" },
        { key: "叠压系数", value: "≥0.97" },
        { key: "适用容量", value: "≤500kVA" },
      ],
    },
    {
      id: "d5-sub-str-wound",
      materialCode: "CORE-STR-WOUND-CR",
      materialName: "卷铁芯组件",
      materialAttr: "自制",
      specification: "连续卷绕，无接缝，步进式退火",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "空载损耗低10~15%，噪音小",
      attributes: [
        { key: "结构类型", value: "卷铁芯" },
        { key: "叠压系数", value: "≥0.99" },
        { key: "适用容量", value: "≤200kVA" },
      ],
    },
    {
      id: "d5-sub-str-3d",
      materialCode: "CORE-STR-3D-WOUND",
      materialName: "三维卷铁芯组件",
      materialAttr: "自制",
      specification: "三柱三维立体卷绕，磁路对称",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "三相磁路完全对称，空载损耗最低",
      attributes: [
        { key: "结构类型", value: "三维卷铁芯" },
        { key: "叠压系数", value: "≥0.99" },
        { key: "适用容量", value: "≤1000kVA" },
      ],
    },
  ],
}

// A3：铁芯截面选配
const feat_core_section: BOMChildItem = {
  id: "d5-feat-core-sec",
  materialCode: "FEAT-CORE-SEC",
  materialName: "铁芯截面形状选配",
  materialAttr: "特征类",
  specification: "根据绕组匹配和容量选配截面形状",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：圆形截面 / 方形截面 / D形截面",
  subItems: [
    {
      id: "d5-sub-sec-round",
      materialCode: "CORE-SEC-ROUND-STD",
      materialName: "圆形截面铁芯",
      materialAttr: "自制",
      specification: "多级阶梯圆形截面，填充系数≥0.95",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "配圆形绕组，填充系数高",
      attributes: [
        { key: "截面形状", value: "圆形" },
        { key: "填充系数", value: "≥0.95" },
        { key: "适用容量", value: "全范围" },
      ],
    },
    {
      id: "d5-sub-sec-square",
      materialCode: "CORE-SEC-SQ-STD",
      materialName: "方形截面铁芯",
      materialAttr: "自制",
      specification: "矩形截面，填充系数≥0.93",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "配矩形绕组，散热好",
      attributes: [
        { key: "截面形状", value: "方形" },
        { key: "填充系数", value: "≥0.93" },
        { key: "适用容量", value: "≤315kVA" },
      ],
    },
    {
      id: "d5-sub-sec-d",
      materialCode: "CORE-SEC-DSHAPE",
      materialName: "D形截面铁芯",
      materialAttr: "自制",
      specification: "D形半圆截面，专用于卷铁芯",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "卷铁芯专用截面，工艺匹配性好",
      attributes: [
        { key: "截面形状", value: "D形" },
        { key: "填充系数", value: "≥0.97" },
        { key: "适用容量", value: "≤200kVA" },
      ],
    },
  ],
}

// 配置类 A 汇总（铁芯系统：3个特征节点）
const cfg_core_system: BOMChildItem = {
  id: "d5-cfg-core",
  materialCode: "CFG-TRANS-CORE",
  materialName: "铁芯系统",
  materialAttr: "配置类",
  specification: "铁芯材质 + 结构 + 截面三维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置类A：铁芯系统，下含3个特征节点",
  subItems: [
    feat_core_material,    // 特征节点A1
    feat_core_structure,   // 特征节点A2
    feat_core_section,     // 特征节点A3
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// 配置类 B：绕组系统
//   特征节点 B1：绕组导体材质选配  → 选配料件×3（铜导线 / 铝导线 / 铜包铝导线）
//   特征节点 B2：绕组结构型式选配  → 选配料件×3（圆筒式 / 饼式 / 箔式）
//   特征节点 B3：分接开关型式选配  → 选配料件×3（无励磁 / 有载调压 / 真空有载）
// ─────────────────────────────────────────────────────────────────────────────

// B1：绕组导体材质选配
const feat_winding_conductor: BOMChildItem = {
  id: "d5-feat-winding-cond",
  materialCode: "FEAT-WIND-COND",
  materialName: "绕组导体材质选配",
  materialAttr: "特征类",
  specification: "根据电导率和成本要求选配导体",
  unit: "千克",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：铜导线 / 铝导线 / 铜包铝导线",
  subItems: [
    {
      id: "d5-sub-cond-cu",
      materialCode: "COND-CU-RECT-TRE",
      materialName: "铜导线（漆包矩形）",
      materialAttr: "外购",
      specification: "T2纯铜，漆包矩形线，耐热等级H级",
      unit: "千克",
      quantity: 420,
      configAttr: "选配",
      remark: "导电性最优，体积最小",
      attributes: [
        { key: "导体材质", value: "铜" },
        { key: "耐热等级", value: "H级（180°C）" },
        { key: "电阻率（μΩ·m）", value: "0.017" },
      ],
    },
    {
      id: "d5-sub-cond-al",
      materialCode: "COND-AL-RECT-TRE",
      materialName: "铝导线（漆包矩形）",
      materialAttr: "外购",
      specification: "1060铝，漆包矩形线，耐热等级F级",
      unit: "千克",
      quantity: 160,
      configAttr: "选配",
      remark: "重量轻，成本低，常用于干式变",
      attributes: [
        { key: "导体材质", value: "铝" },
        { key: "耐热等级", value: "F级（155°C）" },
        { key: "电阻率（μΩ·m）", value: "0.028" },
      ],
    },
    {
      id: "d5-sub-cond-cca",
      materialCode: "COND-CCA-RECT-TRE",
      materialName: "铜包铝导线（CCA）",
      materialAttr: "外购",
      specification: "铜包铝复合，铜层厚≥10%",
      unit: "千克",
      quantity: 280,
      configAttr: "选配",
      remark: "兼顾导电性和成本，重量较纯铜轻40%",
      attributes: [
        { key: "导体材质", value: "铜包铝" },
        { key: "耐热等级", value: "F级（155°C）" },
        { key: "电阻率（μΩ·m）", value: "0.022" },
      ],
    },
  ],
}

// B2：绕组结构型式选配
const feat_winding_structure: BOMChildItem = {
  id: "d5-feat-winding-str",
  materialCode: "FEAT-WIND-STR",
  materialName: "绕组结构型式选配",
  materialAttr: "特征类",
  specification: "根据电压等级和容量选配绕组结构",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：圆筒式 / 饼式 / 箔式绕组",
  subItems: [
    {
      id: "d5-sub-wstr-cylinder",
      materialCode: "WIND-STR-CYL-STD",
      materialName: "圆筒式绕组",
      materialAttr: "自制",
      specification: "多层圆筒绕制，层间绝缘，适用低压大电流",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "低压侧常用，工艺简单，成本低",
      attributes: [
        { key: "绕组型式", value: "圆筒式" },
        { key: "适用电压", value: "≤10kV" },
        { key: "适用电流", value: "≤2000A" },
      ],
    },
    {
      id: "d5-sub-wstr-disc",
      materialCode: "WIND-STR-DISC-HV",
      materialName: "饼式绕组",
      materialAttr: "自制",
      specification: "交叉连续饼式，间隔油道，高压侧专用",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "高压侧标配，纵向绝缘强度高",
      attributes: [
        { key: "绕组型式", value: "饼式" },
        { key: "适用电压", value: "10~35kV" },
        { key: "适用电流", value: "≤500A" },
      ],
    },
    {
      id: "d5-sub-wstr-foil",
      materialCode: "WIND-STR-FOIL-DRY",
      materialName: "箔式绕组",
      materialAttr: "自制",
      specification: "铝箔/铜箔卷绕，单层大面积，干式变压器专用",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "干式变压器低压侧，短路阻抗均匀",
      attributes: [
        { key: "绕组型式", value: "箔式" },
        { key: "适用电压", value: "≤1kV" },
        { key: "适用电流", value: "≤5000A" },
      ],
    },
  ],
}

// B3：分接开关型式选配
const feat_tap_changer: BOMChildItem = {
  id: "d5-feat-tap",
  materialCode: "FEAT-TAP-TYPE",
  materialName: "分接开关型式选配",
  materialAttr: "特征类",
  specification: "根据调压方式和运行要求选配分接开关",
  unit: "台",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：无励磁 / 有载调压 / 真空有载",
  subItems: [
    {
      id: "d5-sub-tap-de",
      materialCode: "TAP-DE-5POS-STD",
      materialName: "无励磁分接开关",
      materialAttr: "外购",
      specification: "5位置，±2×2.5%，手动操作",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "停电操作，适用配网标准变压器",
      attributes: [
        { key: "开关类型", value: "无励磁" },
        { key: "调节范围", value: "±2×2.5%" },
        { key: "适用容量", value: "≤1600kVA" },
      ],
    },
    {
      id: "d5-sub-tap-oltc",
      materialCode: "TAP-OLTC-17POS-MR",
      materialName: "有载分接开关（MR型）",
      materialAttr: "外购",
      specification: "17位置，±8×1.25%，电动有载，MR品牌",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "带电调压，适用电网主变",
      attributes: [
        { key: "开关类型", value: "有载调压" },
        { key: "调节范围", value: "±8×1.25%" },
        { key: "适用容量", value: "≥5000kVA" },
      ],
    },
    {
      id: "d5-sub-tap-vacuum",
      materialCode: "TAP-VACUUM-OLTC-ABB",
      materialName: "真空有载分接开关（ABB型）",
      materialAttr: "外���",
      specification: "21位置，±10×1.5%，真空灭弧，ABB品牌",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "免维护，寿命长，适用220kV及以上主变",
      attributes: [
        { key: "开关类型", value: "真空有载" },
        { key: "调节范围", value: "±10×1.5%" },
        { key: "适用容量", value: "≥50000kVA" },
      ],
    },
  ],
}

// 配置类 B 汇总（绕组系统：3个特征节点）
const cfg_winding_system: BOMChildItem = {
  id: "d5-cfg-winding",
  materialCode: "CFG-TRANS-WIND",
  materialName: "绕组系统",
  materialAttr: "配置类",
  specification: "导体材质 + 绕组结构 + 分接开关三维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置类B：绕组系统，下含3个特征节点",
  subItems: [
    feat_winding_conductor,   // 特征节点B1
    feat_winding_structure,   // 特征节点B2
    feat_tap_changer,         // 特征节点B3
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// 配置类 C：绝缘系统
//   特征节点 C1：主绝缘介质选配   → 选配料件×3（矿物油 / 植物酯绝缘油 / 硅油）
//   特征节点 C2：固体绝缘材料选配 → 选配料件×3（普通绝缘纸板 / 热稳定纸板 / 芳纶纸板）
//   特征节点 C3：外绝缘套管选配   → 选配料件×3（瓷套 / 复合硅橡胶套 / 气体绝缘套）
// ─────────────────────────────────────────────────────────────────────────────

// C1：主绝缘介质选配
const feat_insulation_oil: BOMChildItem = {
  id: "d5-feat-ins-oil",
  materialCode: "FEAT-INS-OIL",
  materialName: "主绝缘介质（变压器油）选配",
  materialAttr: "特征类",
  specification: "根据环保等级和温升要求选配绝缘油",
  unit: "升",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：矿物油 / 植物酯绝缘油 / 硅油",
  subItems: [
    {
      id: "d5-sub-oil-mineral",
      materialCode: "OIL-MINERAL-25A",
      materialName: "矿物绝缘油 25#",
      materialAttr: "外购",
      specification: "GB 2536-25号，100°C运动粘度≤11mm²/s",
      unit: "升",
      quantity: 3200,
      configAttr: "选配",
      remark: "常规变压器标配，成本低",
      attributes: [
        { key: "油品类型", value: "矿物油" },
        { key: "击穿电压（kV）", value: "≥40" },
        { key: "环保等级", value: "普通" },
      ],
    },
    {
      id: "d5-sub-oil-ester",
      materialCode: "OIL-ESTER-BIOTEMP",
      materialName: "植物酯绝缘油（BIOTEMP）",
      materialAttr: "外购",
      specification: "天然酯，闪点≥300°C，可生物降解",
      unit: "升",
      quantity: 3200,
      configAttr: "选配",
      remark: "防火性能优，适用室内/地下变电站",
      attributes: [
        { key: "油品类型", value: "植物酯" },
        { key: "击穿电压（kV）", value: "≥50" },
        { key: "环保等级", value: "可生物降解" },
      ],
    },
    {
      id: "d5-sub-oil-silicone",
      materialCode: "OIL-SILICONE-DC561",
      materialName: "硅油 DC-561",
      materialAttr: "外购",
      specification: "道康宁DC561，宽温域，-60~200°C",
      unit: "升",
      quantity: 2800,
      configAttr: "选配",
      remark: "极端温度环境（高寒/高温），不燃",
      attributes: [
        { key: "油品类型", value: "硅油" },
        { key: "击穿电压（kV）", value: "≥35" },
        { key: "环保等级", value: "不燃" },
      ],
    },
  ],
}

// C2：固体绝缘材料选配
const feat_insulation_solid: BOMChildItem = {
  id: "d5-feat-ins-solid",
  materialCode: "FEAT-INS-SOLID",
  materialName: "固体绝缘材料选配",
  materialAttr: "特征类",
  specification: "根据耐热等级和绝缘强度选配纸板",
  unit: "千克",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：普通绝缘纸板 / 热稳定纸板 / 芳纶纸板",
  subItems: [
    {
      id: "d5-sub-solid-kraft",
      materialCode: "SOLID-KRAFT-STD",
      materialName: "普通绝缘纸板（克拉夫特）",
      materialAttr: "外购",
      specification: "克拉夫特纸板，A级105°C，密度≥1.20g/cm³",
      unit: "千克",
      quantity: 180,
      configAttr: "选配",
      remark: "标准配电变压器，A级绝缘",
      attributes: [
        { key: "材料类型", value: "克拉夫特纸板" },
        { key: "耐热等级", value: "A级（105°C）" },
        { key: "介电强度（kV/mm）", value: "≥10" },
      ],
    },
    {
      id: "d5-sub-solid-thermostable",
      materialCode: "SOLID-TS-120",
      materialName: "热稳定绝缘纸板",
      materialAttr: "外购",
      specification: "改性克拉夫特，F级155°C，热老化寿命提升3倍",
      unit: "千克",
      quantity: 180,
      configAttr: "选配",
      remark: "高过载能力变压器，F级绝缘",
      attributes: [
        { key: "材料类型", value: "热稳定纸板" },
        { key: "耐热等级", value: "F级（155°C）" },
        { key: "介电强度（kV/mm）", value: "≥12" },
      ],
    },
    {
      id: "d5-sub-solid-aramid",
      materialCode: "SOLID-ARAMID-NOMEX",
      materialName: "芳纶绝缘纸板（Nomex）",
      materialAttr: "外购",
      specification: "杜邦Nomex，H级180°C，耐弧性强",
      unit: "千克",
      quantity: 140,
      configAttr: "选配",
      remark: "高压/特种变压器，H级绝缘",
      attributes: [
        { key: "材料类型", value: "芳纶纸板（Nomex）" },
        { key: "耐热等级", value: "H级（180°C）" },
        { key: "介电强度（kV/mm）", value: "≥18" },
      ],
    },
  ],
}

// C3：外绝缘套管选配
const feat_bushing: BOMChildItem = {
  id: "d5-feat-bushing",
  materialCode: "FEAT-BUSH-TYPE",
  materialName: "外绝缘套管��配",
  materialAttr: "特征类",
  specification: "根据电压等级和安装环境选配套管",
  unit: "只",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：瓷套管 / 复合硅橡胶套管 / 气体绝缘套管",
  subItems: [
    {
      id: "d5-sub-bush-porcelain",
      materialCode: "BUSH-PORCELAIN-35KV",
      materialName: "瓷绝缘套管 35kV",
      materialAttr: "外购",
      specification: "35kV，干弧距离≥380mm，爬距≥1050mm",
      unit: "只",
      quantity: 6,
      configAttr: "选配",
      remark: "常规户外变压器，耐污等级III级",
      attributes: [
        { key: "套管类型", value: "瓷套管" },
        { key: "额定电压", value: "35kV" },
        { key: "耐污等级", value: "III级" },
      ],
    },
    {
      id: "d5-sub-bush-composite",
      materialCode: "BUSH-COMP-SILICONE-35KV",
      materialName: "复合硅橡胶套管 35kV",
      materialAttr: "外购",
      specification: "35kV，硅橡胶伞裙，爬距≥1400mm，IV级耐污",
      unit: "只",
      quantity: 6,
      configAttr: "选配",
      remark: "污秽/沿海地区，耐污等级IV级",
      attributes: [
        { key: "套管类型", value: "复合硅橡胶套管" },
        { key: "额定电压", value: "35kV" },
        { key: "耐污等级", value: "IV级" },
      ],
    },
    {
      id: "d5-sub-bush-gas",
      materialCode: "BUSH-GIS-110KV-SF6",
      materialName: "SF6气体绝缘套管 110kV",
      materialAttr: "外购",
      specification: "110kV，SF6气体，GIS接口，全封闭",
      unit: "只",
      quantity: 6,
      configAttr: "选配",
      remark: "GIS变电站配套，全封闭免维护",
      attributes: [
        { key: "套管类型", value: "气体绝缘套管" },
        { key: "额定电压", value: "110kV" },
        { key: "绝缘介质", value: "SF6" },
      ],
    },
  ],
}

// 配置类 C 汇总（绝缘系统：3个特征节点）
const cfg_insulation_system: BOMChildItem = {
  id: "d5-cfg-insulation",
  materialCode: "CFG-TRANS-INS",
  materialName: "绝缘系统",
  materialAttr: "配置类",
  specification: "绝缘油 + 固体绝缘 + 套管三维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置类C：绝缘系统，下含3个特征节点",
  subItems: [
    feat_insulation_oil,     // 特征节点C1
    feat_insulation_solid,   // 特征节点C2
    feat_bushing,            // 特征节点C3
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// 配置类 D：冷却系统
//   特征节点 D1：冷却方式选配     → 选配料件×3（ONAN自然冷却 / ONAF风冷 / OFAF强迫油冷）
//   特征节点 D2：散热器规格选配   → 选配料件×3（薄壁扁管 / 椭圆管 / 板式散热器）
//   特征节点 D3：温控保护方式选配 → 选配料件×3（双金属片温控 / 铂电阻测温 / 光纤测温）
// ─────────────────────────────────────────────────────────────────────────────

// D1：冷却方式选配
const feat_cooling_method: BOMChildItem = {
  id: "d5-feat-cool-method",
  materialCode: "FEAT-COOL-METHOD",
  materialName: "冷却方式选配",
  materialAttr: "特征类",
  specification: "根据容量和散热需求选配冷却方式",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：ONAN自然冷却 / ONAF风冷 / OFAF强迫油冷",
  subItems: [
    {
      id: "d5-sub-cool-onan",
      materialCode: "COOL-ONAN-STD",
      materialName: "ONAN自然冷却系统",
      materialAttr: "自制",
      specification: "油浸自然冷却，无风扇，散热片自然对流",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "无辅机，免维护，适用≤2500kVA",
      attributes: [
        { key: "冷却方式", value: "ONAN" },
        { key: "适用容量", value: "≤2500kVA" },
        { key: "维护难度", value: "低" },
      ],
    },
    {
      id: "d5-sub-cool-onaf",
      materialCode: "COOL-ONAF-FAN",
      materialName: "ONAF风冷系统",
      materialAttr: "自制",
      specification: "油浸风冷，散热片+冷却风扇，自动控制",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "在ONAN基础上提升30%散热能力",
      attributes: [
        { key: "冷却方式", value: "ONAF" },
        { key: "适用容量", value: "1000~10000kVA" },
        { key: "维护难度", value: "中" },
      ],
    },
    {
      id: "d5-sub-cool-ofaf",
      materialCode: "COOL-OFAF-PUMP",
      materialName: "OFAF强迫油冷系统",
      materialAttr: "自制",
      specification: "强迫油循环风冷，油泵+散热器+风扇",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "大型主变专用，散热能力最强",
      attributes: [
        { key: "冷却方式", value: "OFAF" },
        { key: "适用容量", value: "≥10000kVA" },
        { key: "维护难度", value: "高" },
      ],
    },
  ],
}

// D2：散热器规格选配
const feat_radiator_type: BOMChildItem = {
  id: "d5-feat-radiator",
  materialCode: "FEAT-RADIAT-TYPE",
  materialName: "散热器规格型式选配",
  materialAttr: "特征类",
  specification: "根据散热面积和安装空间选配散热器",
  unit: "组",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：薄壁扁管 / 椭圆管 / 板式散热器",
  subItems: [
    {
      id: "d5-sub-rad-flat",
      materialCode: "RAD-FLAT-TUBE-STD",
      materialName: "薄壁扁管散热器",
      materialAttr: "外购",
      specification: "冷轧钢，0.8mm管壁，翅片间距12mm，标准型",
      unit: "组",
      quantity: 8,
      configAttr: "选配",
      remark: "最常用，性价比高",
      attributes: [
        { key: "散热器类型", value: "薄壁扁管" },
        { key: "散热面积（m²/组）", value: "4.5" },
        { key: "耐压等级", value: "0.5MPa" },
      ],
    },
    {
      id: "d5-sub-rad-oval",
      materialCode: "RAD-OVAL-TUBE-STD",
      materialName: "椭圆管散热器",
      materialAttr: "外购",
      specification: "椭圆钢管，1.2mm管壁，散热效率高于扁管20%",
      unit: "组",
      quantity: 6,
      configAttr: "选配",
      remark: "散热效率高，风阻小",
      attributes: [
        { key: "散热器类型", value: "椭圆管" },
        { key: "散热面积（m²/组）", value: "6.0" },
        { key: "耐压等级", value: "0.6MPa" },
      ],
    },
    {
      id: "d5-sub-rad-plate",
      materialCode: "RAD-PLATE-COMPACT",
      materialName: "板式散热器（紧凑型）",
      materialAttr: "外购",
      specification: "波纹板片式，不锈钢，紧凑型，专用于OFAF",
      unit: "组",
      quantity: 4,
      configAttr: "选配",
      remark: "强迫油冷专用，体积小效率高",
      attributes: [
        { key: "散热器类型", value: "板式" },
        { key: "散热面积（m²/组）", value: "12.0" },
        { key: "耐压等级", value: "1.0MPa" },
      ],
    },
  ],
}

// D3：温控保护方式选配
const feat_temp_protection: BOMChildItem = {
  id: "d5-feat-temp-prot",
  materialCode: "FEAT-TEMP-PROT",
  materialName: "温控保护方式选配",
  materialAttr: "特征类",
  specification: "根据监测精度和响应速度选配温控保护",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：双金属片温控 / 铂电阻测温 / 光纤测温",
  subItems: [
    {
      id: "d5-sub-temp-bimetal",
      materialCode: "TEMP-BIMETAL-WTI",
      materialName: "绕组温度计（双金属片）",
      materialAttr: "外购",
      specification: "WTI型，±2°C精度，带报警/跳闸触点，量程0~160°C",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "配电变压器标配，成本低",
      attributes: [
        { key: "测温方式", value: "双金属片" },
        { key: "测温精度", value: "±2°C" },
        { key: "适用场合", value: "配电变" },
      ],
    },
    {
      id: "d5-sub-temp-pt100",
      materialCode: "TEMP-PT100-4CH",
      materialName: "铂电阻���温系统（PT100，4通道）",
      materialAttr: "外购",
      specification: "PT100，±0.5°C精度，4通道，4~20mA输出，RS485",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "主变标配，多点测温，通讯接口",
      attributes: [
        { key: "测温方式", value: "铂电阻PT100" },
        { key: "测温精度", value: "±0.5°C" },
        { key: "适用场合", value: "主变压器" },
      ],
    },
    {
      id: "d5-sub-temp-fiber",
      materialCode: "TEMP-FIBER-6CH-DTS",
      materialName: "分布式光纤测温系统（DTS）",
      materialAttr: "外购",
      specification: "BOTDR原理，6通道，±0.1°C精度，实时热点定位",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "超高压主变/GIS，实时热点精确定位",
      attributes: [
        { key: "测温方式", value: "分布式光纤" },
        { key: "测温精度", value: "±0.1°C" },
        { key: "适用场合", value: "超高压主变/GIS" },
      ],
    },
  ],
}

// 配置类 D 汇总（冷却系统：3个特征节点）
const cfg_cooling_system: BOMChildItem = {
  id: "d5-cfg-cooling",
  materialCode: "CFG-TRANS-COOL",
  materialName: "冷却系统",
  materialAttr: "配置类",
  specification: "冷却方式 + 散热器规格 + 温控保护三维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置类D：冷却系统，下含3个特征节点",
  subItems: [
    feat_cooling_method,     // 特征节点D1
    feat_radiator_type,      // 特征节点D2
    feat_temp_protection,    // 特征节点D3
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// 顶层 bomItems：纯配置类树结构
// 结构1：配置项 → 特征节点 → 选配料件
// 结构2：配置项 → 配置项 → 特征节点 → 选配料件
//
// 整机（顶层，bomItems 根）
//   ├── 铁芯系统（配置项）          ← 结构2第1层
//   │   ├── 铁芯材质选配（特征节点）→ 选配料件×3
//   │   └── 铁芯结构选配（特征节点）→ 选配料件×3
//   ├── 绕组系统（配置项）
//   │   ├── 导体材质选配（特征节点）→ 选配料件×3
//   │   └── 绕组结构型式选配（特征节点）→ 选配料件×3
//   ├── 绝缘系统（配置项）
//   │   ├── 绝缘介质选配（特征节点）→ 选配料件×3
//   │   └── 外绝缘套管选配（特征节点）→ 选配料件×3
//   └── 冷却系统（配置项）
//       ├── 冷却方式选配（特征节点）→ 选配料件×3
//       └── 温控保护方式选配（特征节点）→ 选配料件×3
// ─────────────────────────────────────────────────────────────────────────────

// 去掉 cfg_core_section（铁芯截面）和 cfg_tap_changer（分接开关），
// 每个配置类只保留 2 个特征节点，每个特征节点 3 个选配料件，结构更清晰
const cfg_core_system_slim: BOMChildItem = {
  id: "d5-cfg-core",
  materialCode: "CFG-TRANS-CORE",
  materialName: "铁芯系统",
  materialAttr: "配置类",
  specification: "铁芯材质 + 结构两维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "��置项→特征节点→选配料件 演示（第一层配置项）",
  subItems: [
    feat_core_material,    // 特征节点：铁芯材质选配 → 选配料件×3
    feat_core_structure,   // 特征节点：铁芯结构选配 → 选配料件×3
  ],
}

const cfg_winding_system_slim: BOMChildItem = {
  id: "d5-cfg-winding",
  materialCode: "CFG-TRANS-WIND",
  materialName: "绕组系统",
  materialAttr: "配置类",
  specification: "导体材质 + 绕组结构两维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置项→特征节点→选配料件 演示（第一层配置项）",
  subItems: [
    feat_winding_conductor,   // 特征节点：导体材质选配 → 选配料件×3
    feat_winding_structure,   // 特征节点：绕组结构型式选配 → 选配料件×3
  ],
}

const cfg_insulation_system_slim: BOMChildItem = {
  id: "d5-cfg-insulation",
  materialCode: "CFG-TRANS-INS",
  materialName: "绝缘系统",
  materialAttr: "配置类",
  specification: "绝缘油 + 套管两维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置项→特征节点→选配料件 演示（第一层配置项）",
  subItems: [
    feat_insulation_oil,   // 特征节点：绝缘介质选配 → 选配料件×3
    feat_bushing,          // 特征节点：外绝缘套管选配 → 选配料件×3
  ],
}

const cfg_cooling_system_slim: BOMChildItem = {
  id: "d5-cfg-cooling",
  materialCode: "CFG-TRANS-COOL",
  materialName: "冷却系统",
  materialAttr: "配置类",
  specification: "冷却方式 + 温控保护两维选配",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "配置项→特征节点→选配料件 演示（第一层配置项）",
  subItems: [
    feat_cooling_method,     // 特征节点：冷却方式选配 → 选配料件×3
    feat_temp_protection,    // 特征节点：温控保护方式选配 → 选配料件×3
  ],
}

// 顶层 bomItems：4个配置项，每个配置项下2个特征节点，每个特征节点下3个选配料件
// 结构：配置项 → 特征节点 → 选配料件（纯选配树，无固定物料）
const items_transformer: BOMChildItem[] = [
  cfg_core_system_slim,        // 配置项A：铁芯系统
  cfg_winding_system_slim,     // 配置项B：绕组系统
  cfg_insulation_system_slim,  // 配置项C：绝缘系统
  cfg_cooling_system_slim,     // 配置项D：冷却系统
]

/* ── 旧电炉数据占位开始（内容已注释化） ──
  id: "mdemo-feat-shell-mat",
  materialCode: "FEAT-SHELL-MAT",
  materialName: "炉壳材质选配",
  materialAttr: "特征类",
  specification: "按使用环境选配对应炉壳材质",
  unit: "件",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：Q235碳钢 / 304不锈钢 / 316L不锈钢",
  subItems: [
    {
      id: "mdemo-sub-shell-q235",
      materialCode: "MTL-SHELL-Q235",
      materialName: "炉壳板材 Q235碳钢",
      materialAttr: "选配料件",
      specification: "δ6mm，热轧，标准表面",
      unit: "千克",
      quantity: 320,
      configAttr: "选配",
      remark: "常温环境，经济型",
      attributes: [
        { key: "材质", value: "Q235" },
        { key: "厚度", value: "6mm" },
        { key: "表面处理", value: "热轧" },
        { key: "适用温度", value: "≤300°C" },
        { key: "等级", value: "经济型" },
      ],
    },
    {
      id: "mdemo-sub-shell-304",
      materialCode: "MTL-SHELL-304",
      materialName: "炉壳板材 304不锈钢",
      materialAttr: "选配料件",
      specification: "δ5mm，冷轧，2B面",
      unit: "千克",
      quantity: 280,
      configAttr: "选配",
      remark: "防腐蚀环境",
      attributes: [
        { key: "材质", value: "304" },
        { key: "厚度", value: "5mm" },
        { key: "表面处理", value: "2B冷轧" },
        { key: "适用温度", value: "≤600°C" },
        { key: "等级", value: "标准型" },
      ],
    },
    {
      id: "mdemo-sub-shell-316l",
      materialCode: "MTL-SHELL-316L",
      materialName: "炉壳板材 316L不锈钢",
      materialAttr: "选配料件",
      specification: "δ5mm，冷轧，BA面",
      unit: "千克",
      quantity: 280,
      configAttr: "选配",
      remark: "高腐蚀环境，含钼",
      attributes: [
        { key: "材质", value: "316L" },
        { key: "厚度", value: "5mm" },
        { key: "表面处理", value: "BA冷轧" },
        { key: "适用温度", value: "≤800°C" },
        { key: "等级", value: "高性能型" },
      ],
    },
  ],
}

// 特征节点 F1-2：炉门密封方式选配（选配料件：机械压紧 / 气动压紧 / 液压锁紧）
const feat_furnace_door_seal: BOMChildItem = {
  id: "mdemo-feat-door-seal",
  materialCode: "FEAT-DOOR-SEAL",
  materialName: "炉门密封方式选配",
  materialAttr: "特征类",
  specification: "根据气氛保护等级选配密封方式",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：机械压紧 / 气动压紧 / 液压锁紧",
  subItems: [
    {
      id: "mdemo-sub-seal-mech",
      materialCode: "SEAL-MECH-STD",
      materialName: "机械压紧密封组件",
      materialAttr: "选配料件",
      specification: "弹簧加压，标准气密",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "标准大气环境，成本低",
      attributes: [
        { key: "密封方式", value: "机械压紧" },
        { key: "气密等级", value: "标准" },
        { key: "驱动", value: "弹簧" },
        { key: "适用气氛", value: "空气" },
      ],
    },
    {
      id: "mdemo-sub-seal-pneu",
      materialCode: "SEAL-PNEU-PRO",
      materialName: "气动压紧密封组件",
      materialAttr: "选配料件",
      specification: "气缸驱动，强力密封",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "保护气氛炉，气动控制",
      attributes: [
        { key: "密封方式", value: "气动压紧" },
        { key: "气密等级", value: "高级" },
        { key: "驱动", value: "气缸" },
        { key: "适用气氛", value: "氮气/氩气" },
      ],
    },
    {
      id: "mdemo-sub-seal-hyd",
      materialCode: "SEAL-HYD-MAX",
      materialName: "液压锁紧密封组件",
      materialAttr: "选配料件",
      specification: "液压锁紧，真空级密封",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "真空炉/高压气淬炉专���",
      attributes: [
        { key: "密封方式", value: "液压锁紧" },
        { key: "气密等级", value: "真空级" },
        { key: "驱动", value: "液压缸" },
        { key: "适用气氛", value: "真空/高压氮气" },
      ],
    },
  ],
}

// 特征节点 F1-3：隔热层结构选配（选配料件：陶纤模块 / 浇注料整体 / 复合砖砌筑）
const feat_furnace_insulation: BOMChildItem = {
  id: "mdemo-feat-insulation",
  materialCode: "FEAT-INSUL-STR",
  materialName: "隔热层结构选配",
  materialAttr: "特征类",
  specification: "根据炉温等级选配隔热结构",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：陶纤模块 / 浇注料整体 / 复合砖砌筑",
  subItems: [
    {
      id: "mdemo-sub-insul-fiber",
      materialCode: "INSUL-FIBER-MOD",
      materialName: "陶纤模块隔热层",
      materialAttr: "选配料件",
      specification: "1260°C级，密度128kg/m³",
      unit: "m³",
      quantity: 2.4,
      configAttr: "选配",
      remark: "≤1200°C炉型，升温快",
      attributes: [
        { key: "结构类型", value: "陶纤模块" },
        { key: "耐温等级", value: "1260°C" },
        { key: "密度", value: "128kg/m³" },
        { key: "导热系数", value: "0.12W/mK" },
        { key: "施工方式", value: "粘贴" },
      ],
    },
    {
      id: "mdemo-sub-insul-cast",
      materialCode: "INSUL-CAST-HT",
      materialName: "浇注料整体隔热层",
      materialAttr: "选配料件",
      specification: "高铝浇注料，1450°C级",
      unit: "m³",
      quantity: 3.1,
      configAttr: "选配",
      remark: "≤1400°C炉型，整体性好",
      attributes: [
        { key: "结构类型", value: "浇注料整体" },
        { key: "耐温等级", value: "1450°C" },
        { key: "密度", value: "2100kg/m³" },
        { key: "导热系数", value: "0.45W/mK" },
        { key: "施工方式", value: "浇注" },
      ],
    },
    {
      id: "mdemo-sub-insul-brick",
      materialCode: "INSUL-BRICK-UHT",
      materialName: "复合砖砌筑隔热层",
      materialAttr: "选配料件",
      specification: "高铝砖+隔热砖复合，1600°C级",
      unit: "m³",
      quantity: 3.8,
      configAttr: "选配",
      remark: "≤1600°C超高温炉型",
      attributes: [
        { key: "结构类型", value: "复合砖砌筑" },
        { key: "耐温等级", value: "1600°C" },
        { key: "密度", value: "1800kg/m³" },
        { key: "导热系数", value: "0.35W/mK" },
        { key: "施工方式", value: "砌筑" },
      ],
    },
  ],
}

// ── 第二层：加热系统配置项下的特征节点 ─────────────────────────────────────
// 特征节点 F2-1：加热元件类型选配（选配料件：电热丝 / ���钼棒 / 碳化硅棒）
const feat_heating_element_type: BOMChildItem = {
  id: "mdemo-feat-heat-elem",
  materialCode: "FEAT-HEAT-ELEM",
  materialName: "加热元件类型选配",
  materialAttr: "特征类",
  specification: "根据最高炉温选配加热元件",
  unit: "根",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：电热丝组件 / 硅钼棒 / 碳化硅棒",
  subItems: [
    {
      id: "mdemo-sub-elem-wire",
      materialCode: "ELEM-WIRE-CR",
      materialName: "Cr20Ni80电热丝组件",
      materialAttr: "选配料件",
      specification: "Cr20Ni80合金，φ4mm",
      unit: "根",
      quantity: 24,
      configAttr: "选配",
      remark: "最高1100°C，经济实用",
      attributes: [
        { key: "元件类型", value: "电热丝" },
        { key: "材质", value: "Cr20Ni80" },
        { key: "最高使用温度", value: "1100°C" },
        { key: "直径", value: "φ4mm" },
        { key: "功率等级", value: "标准" },
      ],
    },
    {
      id: "mdemo-sub-elem-mosi",
      materialCode: "ELEM-MOSI2-HT",
      materialName: "硅钼棒加热元件",
      materialAttr: "选配料件",
      specification: "MoSi₂，φ9/18双端，1800°C级",
      unit: "根",
      quantity: 16,
      configAttr: "选配",
      remark: "最高1700°C，高温炉专用",
      attributes: [
        { key: "元件类型", value: "硅钼棒" },
        { key: "材质", value: "MoSi₂" },
        { key: "最高使用温度", value: "1700°C" },
        { key: "规格", value: "φ9/18双端" },
        { key: "功率等级", value: "高功率" },
      ],
    },
    {
      id: "mdemo-sub-elem-sic",
      materialCode: "ELEM-SIC-STD",
      materialName: "碳化硅棒加热元件",
      materialAttr: "选配料件",
      specification: "SiC，φ20，1400°C级",
      unit: "根",
      quantity: 20,
      configAttr: "选配",
      remark: "最高1450°C，性价比高",
      attributes: [
        { key: "元件类型", value: "碳化硅棒" },
        { key: "材质", value: "SiC" },
        { key: "最高使用温度", value: "1450°C" },
        { key: "规格", value: "φ20" },
        { key: "功率等级", value: "中功率" },
      ],
    },
  ],
}

// 特征节点 F2-2：温控仪表型号选配（选配料件：AI-808 / AI-516G / SL4848）
const feat_temp_controller: BOMChildItem = {
  id: "mdemo-feat-temp-ctrl",
  materialCode: "FEAT-TEMP-CTRL",
  materialName: "温控仪表型号选配",
  materialAttr: "特征类",
  specification: "根据控制精度和通讯需求选配仪表",
  unit: "台",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：AI-808 / AI-516G / SL4848",
  subItems: [
    {
      id: "mdemo-sub-ctrl-ai808",
      materialCode: "CTRL-AI808-STD",
      materialName: "宇电AI-808温控仪",
      materialAttr: "选配料件",
      specification: "AI-808，±0.3°C精度，RS485",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "标准精度，含RS485通讯",
      attributes: [
        { key: "品牌", value: "宇电" },
        { key: "型号", value: "AI-808" },
        { key: "控温精度", value: "±0.3°C" },
        { key: "通讯接口", value: "RS485" },
        { key: "程序段数", value: "30段" },
      ],
    },
    {
      id: "mdemo-sub-ctrl-ai516g",
      materialCode: "CTRL-AI516G-PRO",
      materialName: "宇电AI-516G程序温控仪",
      materialAttr: "选配料件",
      specification: "AI-516G，±0.1°C精度，Modbus",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "高精度程序控温，多段曲线",
      attributes: [
        { key: "品牌", value: "宇电" },
        { key: "型号", value: "AI-516G" },
        { key: "控温精度", value: "±0.1°C" },
        { key: "通讯接口", value: "Modbus TCP" },
        { key: "程序段数", value: "120段" },
      ],
    },
    {
      id: "mdemo-sub-ctrl-sl4848",
      materialCode: "CTRL-SL4848-OMRON",
      materialName: "欧姆龙SL4848温控仪",
      materialAttr: "选配料件",
      specification: "SL4848，±0.2°C精度，以太网",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "欧姆龙品牌，以太网通讯",
      attributes: [
        { key: "品牌", value: "欧姆龙" },
        { key: "型号", value: "SL4848" },
        { key: "控温精度", value: "±0.2°C" },
        { key: "通讯接口", value: "以太网" },
        { key: "程序段数", value: "64段" },
      ],
    },
  ],
}

// 特征节点 F2-3：变压器规格选配（选配料件：15kVA / 30kVA / 50kVA 干式变压器）
const feat_transformer_spec: BOMChildItem = {
  id: "mdemo-feat-transformer",
  materialCode: "FEAT-TRANS-SPEC",
  materialName: "变压器规格选配",
  materialAttr: "特征类",
  specification: "根据加热功率匹配变压器容量",
  unit: "台",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：15kVA / 30kVA / 50kVA",
  subItems: [
    {
      id: "mdemo-sub-trans-15",
      materialCode: "TRANS-DRY-15KVA",
      materialName: "干式变压器 15kVA",
      materialAttr: "选配料件",
      specification: "380V/220V，15kVA，IP20",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "小型炉，总功率≤12kW",
      attributes: [
        { key: "容量", value: "15kVA" },
        { key: "一次电压", value: "380V" },
        { key: "二次电压", value: "220V" },
        { key: "冷却方式", value: "自然冷却" },
        { key: "防护等级", value: "IP20" },
      ],
    },
    {
      id: "mdemo-sub-trans-30",
      materialCode: "TRANS-DRY-30KVA",
      materialName: "干式变压器 30kVA",
      materialAttr: "选配料件",
      specification: "380V/220V，30kVA，IP23",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "中型炉，总功率12~25kW",
      attributes: [
        { key: "容量", value: "30kVA" },
        { key: "一次电压", value: "380V" },
        { key: "二次电压", value: "220V" },
        { key: "冷却方式", value: "风冷" },
        { key: "防护等级", value: "IP23" },
      ],
    },
    {
      id: "mdemo-sub-trans-50",
      materialCode: "TRANS-DRY-50KVA",
      materialName: "干式变压器 50kVA",
      materialAttr: "选配料件",
      specification: "380V/220V，50kVA，IP44",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "大型炉，总功率25~45kW",
      attributes: [
        { key: "容量", value: "50kVA" },
        { key: "一次电压", value: "380V" },
        { key: "二次电压", value: "220V" },
        { key: "冷却方式", value: "强迫风冷" },
        { key: "防护等级", value: "IP44" },
      ],
    },
  ],
}

// ── 第三层：气氛控制系统配置项下的特征节点 ──────────────────────────────────
// 特征节点 F3-1：气氛介质选配（选配料件：氮气系统 / 氩气系统 / 氢气安全系统）
const feat_atmosphere_medium: BOMChildItem = {
  id: "mdemo-feat-atm-medium",
  materialCode: "FEAT-ATM-MED",
  materialName: "气氛介质管路选配",
  materialAttr: "特征类",
  specification: "根据工艺气氛需求选配管路组件",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：氮气管路系统 / 氩气管路系统 / 氢气安全系统",
  subItems: [
    {
      id: "mdemo-sub-atm-n2",
      materialCode: "ATM-N2-PIPE-SYS",
      materialName: "氮气管路系统",
      materialAttr: "选配料件",
      specification: "φ8不锈钢管，含减压阀+流量计+电磁阀",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "氮气保护气氛，防氧化",
      attributes: [
        { key: "气体介质", value: "氮气N₂" },
        { key: "管路材质", value: "304不锈钢" },
        { key: "工作压力", value: "0.1~0.6MPa" },
        { key: "流量范围", value: "0~10L/min" },
        { key: "安全等级", value: "普通" },
      ],
    },
    {
      id: "mdemo-sub-atm-ar",
      materialCode: "ATM-AR-PIPE-SYS",
      materialName: "氩气管路系统",
      materialAttr: "选配料件",
      specification: "φ8不锈钢管，含高纯减压阀+质量流量计+电磁阀",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "氩气惰性气氛，钛合金/特殊合金热处理",
      attributes: [
        { key: "气体介质", value: "氩气Ar" },
        { key: "管路材质", value: "316L不锈钢" },
        { key: "工作压力", value: "0.1~0.8MPa" },
        { key: "流量范围", value: "0~20L/min" },
        { key: "安全等级", value: "高纯级" },
      ],
    },
    {
      id: "mdemo-sub-atm-h2",
      materialCode: "ATM-H2-SAFE-SYS",
      materialName: "氢气安全管路系统",
      materialAttr: "选配料件",
      specification: "防爆管路，含H₂探测器+���急切断阀+放散管",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "氢气还原气氛，需防爆设计",
      attributes: [
        { key: "气体介质", value: "氢气H₂" },
        { key: "管路材质", value: "316L不锈钢" },
        { key: "工作压力", value: "0.05~0.3MPa" },
        { key: "流量范围", value: "0~5L/min" },
        { key: "安全等级", value: "防爆级" },
      ],
    },
  ],
}

// 特征节点 F3-2：气体流量控制方式选配（选配料件：手动调节 / 质量流量计 / MFC智能控制）
const feat_atmosphere_flowctrl: BOMChildItem = {
  id: "mdemo-feat-atm-flow",
  materialCode: "FEAT-ATM-FLOW",
  materialName: "气体流量控制方式选配",
  materialAttr: "特征类",
  specification: "根据气氛控制精度要求选配流量控制方式",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：手动调节阀 / 质量流量计 / MFC智能控���模块",
  subItems: [
    {
      id: "mdemo-sub-flow-manual",
      materialCode: "FLOW-MANUAL-VALVE",
      materialName: "手动针阀流量调节组件",
      materialAttr: "选配料件",
      specification: "不锈钢针阀，量程0~15L/min",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "简易流量调节，成本低",
      attributes: [
        { key: "控制方式", value: "手动调节" },
        { key: "调节精度", value: "±10%" },
        { key: "量程", value: "0~15L/min" },
        { key: "接口类型", value: "模拟" },
        { key: "成本等级", value: "低" },
      ],
    },
    {
      id: "mdemo-sub-flow-mfm",
      materialCode: "FLOW-MFM-DIGITAL",
      materialName: "数字式质量流量计",
      materialAttr: "选配料件",
      specification: "热式质量流量计，4~20mA输出，量程0~10L/min",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "精确计量，适合研究级应用",
      attributes: [
        { key: "控制方式", value: "质量流量计" },
        { key: "调节精度", value: "±1%" },
        { key: "量程", value: "0~10L/min" },
        { key: "接口类型", value: "4~20mA/RS485" },
        { key: "成本等级", value: "中" },
      ],
    },
    {
      id: "mdemo-sub-flow-mfc",
      materialCode: "FLOW-MFC-AUTO",
      materialName: "MFC智能质量流量控制器",
      materialAttr: "选配料件",
      specification: "Brooks/Alicat品牌，总线控制，量程0~5L/min",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "全自动配比控制，适合多路气氛",
      attributes: [
        { key: "控制方式", value: "MFC智能控制" },
        { key: "调节精度", value: "±0.5%" },
        { key: "量程", value: "0~5L/min" },
        { key: "接口类型", value: "DeviceNet/EtherCAT" },
        { key: "成本等级", value: "高" },
      ],
    },
  ],
}

// 特征节点 F3-3：尾气处理方式选配（选配料件：直排 / 催化燃烧 / 碱液吸收塔）
const feat_exhaust_treatment: BOMChildItem = {
  id: "mdemo-feat-exhaust",
  materialCode: "FEAT-EXHAUST-TRT",
  materialName: "尾气处理方式选配",
  materialAttr: "特征类",
  specification: "根据尾气成分及排放标准选配处理方式",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：直排 / 催化燃烧 / 碱液吸收塔",
  subItems: [
    {
      id: "mdemo-sub-exh-direct",
      materialCode: "EXH-DIRECT-PIPE",
      materialName: "直排排气管组件",
      materialAttr: "选配料件",
      specification: "φ50不锈钢排气管，含防雨帽",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "惰性气体（N₂/Ar）尾气直排",
      attributes: [
        { key: "处理方式", value: "直排" },
        { key: "适用气体", value: "N₂/Ar/空气" },
        { key: "排放标准", value: "无毒无害直排" },
        { key: "设备复杂度", value: "低" },
        { key: "运维成本", value: "低" },
      ],
    },
    {
      id: "mdemo-sub-exh-catalytic",
      materialCode: "EXH-CATALYTIC-BRN",
      materialName: "催化燃烧尾气处理装置",
      materialAttr: "选配料件",
      specification: "钯催化剂，处理量≤50L/min，含阻火器",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "氢气/CO尾气催化氧化处理",
      attributes: [
        { key: "处理方式", value: "催化燃烧" },
        { key: "适用气体", value: "H₂/CO/有机溶剂" },
        { key: "排放标准", value: "GB16297-2" },
        { key: "设备复杂度", value: "中" },
        { key: "运维成本", value: "中" },
      ],
    },
    {
      id: "mdemo-sub-exh-alkali",
      materialCode: "EXH-ALKALI-TOWER",
      materialName: "碱液吸收塔",
      materialAttr: "选配料件",
      specification: "PP材质吸收塔，NaOH溶液循环，处理量≤30L/min",
      unit: "套",
      quantity: 1,
      configAttr: "选配",
      remark: "酸性尾气（HCl/HF）碱液中和",
      attributes: [
        { key: "处理方式", value: "碱液吸收" },
        { key: "适用气体", value: "HCl/HF/SO₂" },
        { key: "排放标准", value: "GB16297-3" },
        { key: "设备复杂度", value: "高" },
        { key: "运维成本", value: "高" },
      ],
    },
  ],
}

// （以下旧电控特征节点已由新变压器demo替代，此处为占位注释，实际代码已删除）
// 旧的 feat_plc_model、feat_hmi_model、feat_drive_control 已不再使用
// 如需参考请查阅 git 历史
const _feat_plc_model_unused: BOMChildItem = {
  id: "mdemo-feat-plc-model",
  materialCode: "FEAT-PLC-MODEL",
  materialName: "PLC主控型号选配",
  materialAttr: "特征类",
  specification: "根据I/O点数和通讯需求选配PLC",
  unit: "台",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：西门子S7-1200 / S7-300 / 三菱FX5U",
  subItems: [
    {
      id: "mdemo-sub-plc-s71200",
      materialCode: "PLC-SIEMENS-S71200",
      materialName: "西门子 S7-1200 PLC",
      materialAttr: "选配料件",
      specification: "CPU 1214C DC/DC/DC，14DI/10DO，2AI",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "中小型炉，TIA Portal编程",
      attributes: [
        { key: "品牌", value: "西门子" },
        { key: "系列", value: "S7-1200" },
        { key: "I/O点数", value: "14DI/10DO/2AI" },
        { key: "通讯协议", value: "PROFINET/Modbus TCP" },
        { key: "编程软件", value: "TIA Portal V17" },
      ],
    },
    {
      id: "mdemo-sub-plc-s7300",
      materialCode: "PLC-SIEMENS-S7300",
      materialName: "西门子 S7-300 PLC",
      materialAttr: "选配料件",
      specification: "CPU 315-2DP，可扩展至256点I/O",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "大型炉，扩展性强",
      attributes: [
        { key: "品牌", value: "西门子" },
        { key: "系列", value: "S7-300" },
        { key: "I/O点数", value: "可扩至256点" },
        { key: "通讯协议", value: "PROFIBUS/PROFINET" },
        { key: "编程软件", value: "STEP 7 V5.7" },
      ],
    },
    {
      id: "mdemo-sub-plc-fx5u",
      materialCode: "PLC-MITSU-FX5U",
      materialName: "三菱 FX5U PLC",
      materialAttr: "选配料件",
      specification: "FX5U-32MT/ES，16DI/16DO，内置以太网",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "经济型，三菱生态",
      attributes: [
        { key: "品牌", value: "三菱" },
        { key: "系列", value: "FX5U" },
        { key: "I/O点数", value: "16DI/16DO" },
        { key: "通讯协议", value: "以太网/RS485" },
        { key: "编程软件", value: "GX Works3" },
      ],
    },
  ],
}

// 特征节点 F4-2：触摸屏/HMI选配
const feat_hmi_model: BOMChildItem = {
  id: "mdemo-feat-hmi-model",
  materialCode: "FEAT-HMI-MODEL",
  materialName: "触摸屏HMI型号选配",
  materialAttr: "特征类",
  specification: "根据画面复杂度和尺寸需求选配HMI",
  unit: "台",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：西门子KTP700 / 昆仑通泰TPC7072 / 威纶MT8071iE",
  subItems: [
    {
      id: "mdemo-sub-hmi-ktp700",
      materialCode: "HMI-SIEMENS-KTP700",
      materialName: "西门子 KTP700 触摸屏",
      materialAttr: "选配料件",
      specification: "7寸TFT，800×480，PROFINET，IP65",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "与S7-1200/S7-300配套使用",
      attributes: [
        { key: "品牌", value: "西门子" },
        { key: "型号", value: "KTP700 Basic" },
        { key: "屏幕尺寸", value: "7寸" },
        { key: "分辨率", value: "800×480" },
        { key: "通讯接口", value: "PROFINET" },
      ],
    },
    {
      id: "mdemo-sub-hmi-tpc7072",
      materialCode: "HMI-KUNLUN-TPC7072",
      materialName: "昆仑通泰 TPC7072Ti 触摸屏",
      materialAttr: "选配料件",
      specification: "7寸TFT，800×480，RS485/以太网，IP65",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "国产品牌，性价比高",
      attributes: [
        { key: "品牌", value: "昆仑通泰" },
        { key: "型号", value: "TPC7072Ti" },
        { key: "屏幕尺寸", value: "7寸" },
        { key: "分辨率", value: "800×480" },
        { key: "通讯接口", value: "RS485/以太网" },
      ],
    },
    {
      id: "mdemo-sub-hmi-mt8071",
      materialCode: "HMI-WEINVIEW-MT8071",
      materialName: "威纶 MT8071iE 触摸屏",
      materialAttr: "选配料件",
      specification: "7寸TFT，800×480，以太网，IP65",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "台湾品牌，稳定性好",
      attributes: [
        { key: "品牌", value: "威纶" },
        { key: "型号", value: "MT8071iE" },
        { key: "屏幕尺寸", value: "7寸" },
        { key: "分辨率", value: "800×480" },
        { key: "通讯接口", value: "以太网/RS485" },
      ],
    },
  ],
}

// 特征节点 F4-3：驱��控制方式选配（选配料件：固态继电器 / SCR可控硅 / 变频器）
const feat_drive_control: BOMChildItem = {
  id: "mdemo-feat-drive-ctrl",
  materialCode: "FEAT-DRIVE-CTRL",
  materialName: "加热驱动控制方式选配",
  materialAttr: "特征类",
  specification: "根据加热功率和控温精度选配驱动方式",
  unit: "套",
  quantity: 1,
  configAttr: "可选择",
  remark: "三选一：固态继电器SSR / SCR可控硅调功器 / 变频器+加热",
  subItems: [
    {
      id: "mdemo-sub-drv-ssr",
      materialCode: "DRV-SSR-40A",
      materialName: "固态继电器组件 40A",
      materialAttr: "选配料件",
      specification: "单相SSR，40A，零电压触发，配散热器",
      unit: "套",
      quantity: 3,
      configAttr: "选配",
      remark: "功率≤8kW，开关控制",
      attributes: [
        { key: "驱��方式", value: "固态继电器SSR" },
        { key: "额定电流", value: "40A" },
        { key: "控制方式", value: "开关量" },
        { key: "适用功率", value: "≤8kW" },
        { key: "控温精度", value: "±1°C" },
      ],
    },
    {
      id: "mdemo-sub-drv-scr",
      materialCode: "DRV-SCR-60KW",
      materialName: "SCR可控硅调功器 60kW",
      materialAttr: "选配料件",
      specification: "三相SCR调功器，60kW，4~20mA输入，过零触发",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "功率8~45kW，连续调节",
      attributes: [
        { key: "驱动方式", value: "SCR可控硅" },
        { key: "额定功率", value: "60kW" },
        { key: "控制方式", value: "模拟量连续调节" },
        { key: "适用功率", value: "8~45kW" },
        { key: "控温精度", value: "±0.5°C" },
      ],
    },
    {
      id: "mdemo-sub-drv-vfd",
      materialCode: "DRV-VFD-ABB-22KW",
      materialName: "ABB变频器 22kW",
      materialAttr: "选配料件",
      specification: "ABB ACS550，22kW，Modbus RTU，IP54",
      unit: "台",
      quantity: 1,
      configAttr: "选配",
      remark: "风机/泵类负载调速，配合循环风扇",
      attributes: [
        { key: "驱动方式", value: "变频器" },
        { key: "额定功率", value: "22kW" },
        { key: "控制方式", value: "频率调速" },
        { key: "适用功率", value: "5~22kW" },
        { key: "通讯协议", value: "Modbus RTU" },
      ],
    },
  ],
}

// ── 旧约束数据已删除，以下为多行注释包裹的死代码 ──
/* DEAD_CODE_START
      {
        id: "trans-c-02-placeholder",
        type: "必选",
        featureItemId: "d5-feat-winding-cond",
        featureItemName: "绕组导体材质选配",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "d5-feat-winding-cond",
        targetFeatureItemName: "绕组导体材质选配",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "绕组导体材质为必选项，三选一",
        isActive: true,
        priority: 2,
      },
      // 纳米晶铁芯依赖圆形截面（纳米晶只能做卷铁芯，卷铁芯只能做D形/圆形截面）
      {
        id: "trans-c-03",
        type: "依赖",
        featureItemId: "d5-feat-core-mat",
        featureItemName: "铁芯材质选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-03-1", key: "材质类型", value: "纳米晶", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-core-str",
        targetFeatureItemName: "铁芯结构选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-03-1", key: "结构类型", value: "卷铁芯", logic: "OR" },
          { id: "trans-tc-03-2", key: "结构类型", value: "三维卷铁芯", logic: "OR" },
        ],
        description: "纳米晶带材厚度极薄（0.018mm），只适合卷铁芯工艺，禁止叠片",
        isActive: true,
        priority: 3,
      },
      // 有载/真空有载开关互斥箔式绕组（箔式绕组电压≤1kV，不能配高压有载开关）
      {
        id: "trans-c-04",
        type: "互斥",
        featureItemId: "d5-feat-tap",
        featureItemName: "分接开关��式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-04-1", key: "开关类型", value: "有载调压", logic: "OR" },
          { id: "trans-sc-04-2", key: "开关类型", value: "真空有载", logic: "OR" },
        ],
        targetFeatureItemId: "d5-feat-winding-str",
        targetFeatureItemName: "绕组结构型式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-04-1", key: "绕组型式", value: "箔式", logic: "AND" },
        ],
        description: "箔式绕组仅适用≤1kV低压，与有载分接开关（高压侧）不兼容",
        isActive: true,
        priority: 4,
      },
      // 植物酯油依赖热稳定或芳纶纸板（植物酯油运行温度更高，须匹配更高耐热等级固体绝缘）
      {
        id: "trans-c-05",
        type: "依赖",
        featureItemId: "d5-feat-ins-oil",
        featureItemName: "主绝缘介质选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-05-1", key: "油品类型", value: "植物酯", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-ins-solid",
        targetFeatureItemName: "固体绝缘材料选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-05-1", key: "材料类型", value: "热稳定纸板", logic: "OR" },
          { id: "trans-tc-05-2", key: "材料类型", value: "芳纶纸板（Nomex）", logic: "OR" },
        ],
        description: "植物酯绝缘油闪点高、运行温度高，固体绝缘须选F级及以上材料",
        isActive: true,
        priority: 5,
      },
      // OFAF强迫油冷依赖板式散热器
      {
        id: "trans-c-06",
        type: "依赖",
        featureItemId: "d5-feat-cool-method",
        featureItemName: "冷却方式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-06-1", key: "冷却方式", value: "OFAF", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-radiator",
        targetFeatureItemName: "散热器规格型式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-06-1", key: "散热器类型", value: "板式", logic: "AND" },
        ],
        description: "OFAF强迫油冷须配板式散热器，扁管/椭圆管流量不足",
        isActive: true,
        priority: 6,
      },
      // 真空有载开关依赖光纤测温（110kV及以上主变须精确测温）
      {
        id: "trans-c-07",
        type: "依赖",
        featureItemId: "d5-feat-tap",
        featureItemName: "分接开关型式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-07-1", key: "开关类型", value: "真空有载", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-temp-prot",
        targetFeatureItemName: "温控保护方式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-07-1", key: "测温方式", value: "分布式光纤", logic: "AND" },
        ],
        description: "真空有载开关用于110kV及以上主变，须配光纤测温精确监控热点",
        isActive: true,
        priority: 7,
      },
    ],
    attributeConstraints: [
      {
        id: "trans-ac-01",
        name: "非晶/纳米晶铁芯禁止配普通克拉夫特纸板",
        isActive: true,
        conditions: [
          { id: "trans-ac-01-c1", featureId: "d5-feat-core-mat", featureCode: "FEAT-CORE-MAT", attrKey: "铁损（W/kg）", attrValue: "0.20" },
          { id: "trans-ac-01-c2", featureId: "d5-feat-core-mat", featureCode: "FEAT-CORE-MAT", attrKey: "铁损（W/kg）", attrValue: "0.08" },
        ],
        conditionLogic: "OR",
        effect: "禁止",
        targets: [
          { id: "trans-ac-01-t1", featureId: "d5-feat-ins-solid", featureCode: "FEAT-INS-SOLID", attrKey: "耐热等级", attrValue: "A级（105°C）" },
        ],
        description: "非晶/纳米晶变压器设计温升高，A级克拉夫特纸板耐热不足，禁止搭配",
      },
      {
        id: "trans-ac-02",
        name: "SF6气体绝缘套管仅限OFAF冷却",
        isActive: true,
        conditions: [
          { id: "trans-ac-02-c1", featureId: "d5-feat-bushing", featureCode: "FEAT-BUSH-TYPE", attrKey: "套管类型", attrValue: "气体绝缘套管" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "trans-ac-02-t1", featureId: "d5-feat-cool-method", featureCode: "FEAT-COOL-METHOD", attrKey: "冷却方式", attrValue: "OFAF" },
        ],
        description: "SF6气体绝缘套管用于110kV GIS主变，该容量级别须强迫油冷OFAF",
      },
      {
        id: "trans-ac-03",
        name: "铜包铝导线禁止配真空有载开关",
        isActive: true,
        conditions: [
          { id: "trans-ac-03-c1", featureId: "d5-feat-winding-cond", featureCode: "FEAT-WIND-COND", attrKey: "导体材质", attrValue: "铜包铝" },
        ],
        conditionLogic: "AND",
        effect: "禁止",
        targets: [
          { id: "trans-ac-03-t1", featureId: "d5-feat-tap", featureCode: "FEAT-TAP-TYPE", attrKey: "开关类型", attrValue: "真空有载" },
        ],
        description: "铜包铝导线用于中小容量变压器，与真空有载开关（超高压大容量）的容量范围不匹配",
      },
    ] as AttributeConstraint[],
    versions: [
      {
        version: "V1.0",
        status: "生效",
        createdAt: "2025-05-07",
        createdBy: "赵工",
        changeLog: "初始创建：工业变压器整机多层选配演示，4个配置类×12个��征节点×36种选配料件+5件固定物料；配置约束7条，属性约束3条",
        bomItems: items_transformer,
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2025-05-07",
    createdBy: "赵工",
    updatedAt: "2025-05-07",
    updatedBy: "赵工",
// 第二层：加热系统配置项的子项（已删除旧电炉变量，仅保留注释）
const items_heating_system_DELETED = null
  feat_heating_element_type,     // 特征节点：加热元件类型选配
  feat_temp_controller,          // 特征节点：温控仪表型号选配
  feat_transformer_spec,         // 特征节点：变压器规格选配
  {
    id: "mdemo-fixed-thermocouple",
    materialCode: "SENSOR-TC-K1300",
    materialName: "K型铠装热电偶",
    materialAttr: "外购",
    specification: "φ8，L=500mm，K型，1300°C级",
    unit: "支",
    quantity: 2,
    configAttr: "固定",
    remark: "炉温检测，标准配置",
  },
  {
    id: "mdemo-fixed-cable",
    materialCode: "ELEC-CABLE-HEAT",
    materialName: "高温补偿导线",
    materialAttr: "外购",
    specification: "K型补偿导线，2×0.75mm²��耐温200°C",
    unit: "米",
    quantity: 10,
    configAttr: "固定",
    remark: "热电偶延伸线，固定用量",
  },
]

// 第���层：气氛控制系统配置项的子项
const items_atmosphere_system: BOMChildItem[] = [
  feat_atmosphere_medium,        // 特征节点：气氛介质管路选配
  feat_atmosphere_flowctrl,      // 特征节点：气体流量控制方式选配
  feat_exhaust_treatment,        // 特征节点：尾气处理方式选配
  {
    id: "mdemo-fixed-pressure-gauge",
    materialCode: "INSTR-PRES-0006",
    materialName: "不锈钢耐震压力表",
    materialAttr: "外购",
    specification: "Y-100BF，0~0.6MPa，G1/2",
    unit: "只",
    quantity: 2,
    configAttr: "固定",
    remark: "管路压力监测，标准件",
  },
]

// 第四层：电控系统配置项的子项
const items_electrical_system: BOMChildItem[] = [
  feat_plc_model,                // 特征节点：PLC主控型号选配
  feat_hmi_model,                // 特征节点：触摸屏HMI型号选配
  feat_drive_control,            // 特征节点：加热驱动控制方式选配
  {
    id: "mdemo-fixed-breaker",
    materialCode: "ELEC-MCB-3P63A",
    materialName: "三相空气开关 63A",
    materialAttr: "外购",
    specification: "3P，63A，Icu=6kA，DZ47-63",
    unit: "只",
    quantity: 1,
    configAttr: "固定",
    remark: "主回路断路器，固定配置",
  },
  {
    id: "mdemo-fixed-cabinet",
    materialCode: "ELEC-CABINET-600",
    materialName: "电控柜柜体",
    materialAttr: "自制",
    specification: "600×400×250mm，冷轧钢板，IP54",
    unit: "件",
    quantity: 1,
    configAttr: "固定",
    remark: "电控柜本体，不参与选配",
  },
]
DEAD_CODE_END */

// ── 工具函数 ──────────────────────────────────────────────────────
function genId() {
  return `sbom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}
function genBomCode(name: string, ver: string) {
  const prefix = name.slice(0, 4).toUpperCase().replace(/\s/g, "")
  return `PZ-${prefix}-${ver}`
}
function genChangeNo() {
  return `ECO-BOM-${new Date().getFullYear()}${String(Date.now()).slice(-5)}`
}
function today() {
  return new Date().toISOString().split("T")[0]
}
function incVersion(ver: string) {
  const m = ver.match(/V(\d+)\.(\d+)/)
  if (!m) return "V1.1"
  return `V${m[1]}.${Number(m[2]) + 1}`
}

const DEMO_RECORDS: SuperBOMRecord[] = [
  // ── 记录1：595-9A热场（主体产品，已发布，含��整配置规则）────────────────
  {
    id: "sbom-001",
    bomCode: "PZ-595-9A-V1.2",
    productName: "595-9A热场",
    parentMaterialCode: "150101000033",
    parentMaterialName: "595-9A热场",
    parentMaterialAttr: "自制",
    categoryId: "cat-1-1",
    categoryName: "工业炉热场",
    department: "研发部",
    responsible: "李工",
    currentVersion: "V1.2",
    status: "已发布",
    hasOrderBOM: true,
    bomItems: items_595_9A,
    constraints: [
      {
        id: "c-01",
        type: "必选",
        featureItemId: "feat-pad-formula",
        featureItemName: "配置垫块配方",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "feat-pad-formula",
        targetFeatureItemName: "配置垫块配方",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "垫块配方为必选项，大垫块/小垫块二选一",
        isActive: true,
        priority: 1,
      },
      {
        id: "c-02",
        type: "必选",
        featureItemId: "feat-fiberboard",
        featureItemName: "配置纤维板",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "feat-fiberboard",
        targetFeatureItemName: "配置纤维板",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "纤维板为必选项，T80/T15二选一",
        isActive: true,
        priority: 2,
      },
      {
        id: "c-03",
        type: "互斥",
        featureItemId: "feat-pad-formula",
        featureItemName: "配置垫块配方",
        sourceMatchMode: "material",
        sourceItemId: "sub-pad-large",
        sourceItemName: "1350-400大垫块",
        sourceAttrConditions: [],
        targetFeatureItemId: "feat-pad-formula",
        targetFeatureItemName: "配置�����块配方",
        targetMatchMode: "material",
        targetItemId: "sub-pad-small",
        targetItemName: "1350-400小垫块",
        targetAttrConditions: [],
        description: "大垫块与小垫块互斥，只能选一种",
        isActive: true,
        priority: 3,
      },
      {
        id: "c-04",
        type: "依赖",
        featureItemId: "feat-pad-formula",
        featureItemName: "配置垫块配方",
        sourceMatchMode: "attribute",
        sourceItemId: "",
        sourceItemName: "",
        sourceAttrConditions: [
          { id: "sc-04-1", key: "垫块类型", value: "大垫块", logic: "AND" },
        ],
        targetFeatureItemId: "feat-fiber-cotton",
        targetFeatureItemName: "配置1260纤维棉",
        targetMatchMode: "attribute",
        targetItemId: "",
        targetItemName: "",
        targetAttrConditions: [
          { id: "tc-04-1", key: "用途", value: "大垫块", logic: "AND" },
        ],
        description: "选配大垫块时，纤维棉必须选大垫块用量规格",
        isActive: true,
        priority: 4,
      },
      {
        id: "c-05",
        type: "依赖",
        featureItemId: "feat-pad-formula",
        featureItemName: "配置垫块配方",
        sourceMatchMode: "attribute",
        sourceItemId: "",
        sourceItemName: "",
        sourceAttrConditions: [
          { id: "sc-05-1", key: "垫块类型", value: "小垫块", logic: "AND" },
        ],
        targetFeatureItemId: "feat-fiber-cotton",
        targetFeatureItemName: "配置1260纤维棉",
        targetMatchMode: "attribute",
        targetItemId: "",
        targetItemName: "",
        targetAttrConditions: [
          { id: "tc-05-1", key: "用途", value: "小垫块", logic: "AND" },
        ],
        description: "选配小垫块时，纤维棉必须选小垫块用量规格",
        isActive: true,
        priority: 5,
      },
      {
        id: "c-06",
        type: "互斥",
        featureItemId: "feat-fiberboard",
        featureItemName: "配置纤维板",
        sourceMatchMode: "attribute",
        sourceItemId: "",
        sourceItemName: "",
        sourceAttrConditions: [
          { id: "sc-06-1", key: "厚度", value: "T80", logic: "AND" },
        ],
        targetFeatureItemId: "feat-fiberboard",
        targetFeatureItemName: "配置纤维板",
        targetMatchMode: "attribute",
        targetItemId: "",
        targetItemName: "",
        targetAttrConditions: [
          { id: "tc-06-1", key: "厚度", value: "T15", logic: "AND" },
        ],
        description: "纤维板T80与T15互斥，不可同时选配",
        isActive: true,
        priority: 6,
      },
      {
        id: "c-07",
        type: "依赖",
        featureItemId: "feat-pad-formula",
        featureItemName: "配置垫块配方",
        sourceMatchMode: "attribute",
        sourceItemId: "",
        sourceItemName: "",
        sourceAttrConditions: [
          { id: "sc-07-1", key: "垫块类型", value: "大垫块", logic: "AND" },
          { id: "sc-07-2", key: "材质", value: "1260纤维", logic: "AND" },
        ],
        targetFeatureItemId: "feat-fiber-blanket",
        targetFeatureItemName: "配置1260纤维毯",
        targetMatchMode: "attribute",
        targetItemId: "",
        targetItemName: "",
        targetAttrConditions: [
          { id: "tc-07-1", key: "用途", value: "大垫块", logic: "AND" },
          { id: "tc-07-2", key: "密度等级", value: "标准", logic: "AND" },
        ],
        description: "1260纤维材质大垫块依赖标准密度大垫块用纤维毯（多属性AND条件示例）",
        isActive: true,
        priority: 7,
      },
    ],
    attributeConstraints: [
      {
        id: "ac-01",
        name: "大垫块禁止搭配T15纤维板",
        isActive: true,
        conditions: [
          { id: "ac-01-c1", featureId: "feat-pad-formula", featureCode: "FEAT-PAD", attrKey: "垫块类型", attrValue: "大垫块" },
        ],
        conditionLogic: "AND",
        effect: "禁止",
        targets: [
          { id: "ac-01-t1", featureId: "feat-fiberboard", featureCode: "FEAT-FIB", attrKey: "厚度", attrValue: "T15" },
        ],
        description: "大垫块配方不兼容T15轻质纤维板，需使用T80标准厚度",
      },
      {
        id: "ac-02",
        name: "小垫块仅允许T15纤维板",
        isActive: true,
        conditions: [
          { id: "ac-02-c1", featureId: "feat-pad-formula", featureCode: "FEAT-PAD", attrKey: "垫块类型", attrValue: "小垫块" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "ac-02-t1", featureId: "feat-fiberboard", featureCode: "FEAT-FIB", attrKey: "厚度", attrValue: "T15" },
        ],
        description: "小垫块配方对应较薄的T15纤维板，两者规格匹配",
      },
      {
        id: "ac-03",
        name: "炉配方纤维棉仅允许标准密度纤维毯",
        isActive: true,
        conditions: [
          { id: "ac-03-c1", featureId: "feat-fiber-cotton", featureCode: "FEAT-FCT", attrKey: "用途", attrValue: "炉配方" },
          { id: "ac-03-c2", featureId: "feat-fiber-cotton", featureCode: "FEAT-FCT", attrKey: "处理", attrValue: "粉碎过筛一次" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "ac-03-t1", featureId: "feat-fiber-blanket", featureCode: "FEAT-FBK", attrKey: "密度等级", attrValue: "高密度" },
        ],
        description: "炉配方用纤维棉（粉碎过筛一次工艺）必须搭配高��度纤维毯",
      },
    ] as AttributeConstraint[],
    versions: [
      {
        version: "V1.0",
        status: "归档",
        createdAt: "2025-01-15",
        createdBy: "李工",
        changeLog: "初始版本，炉胆装配组件、电热丝固定子项",
        bomItems: fixedItems.slice(0, 4),
        constraints: [],
      },
      {
        version: "V1.1",
        status: "归档",
        createdAt: "2025-03-01",
        createdBy: "李工",
        changeLog: "新增纤维棉、纤维毯、白刚玉粉等化学原料；增加垫块配方特征类",
        bomItems: items_595_9A.slice(0, 8),
        constraints: [],
      },
      {
        version: "V1.2",
        status: "生效",
        createdAt: "2025-04-20",
        createdBy: "李工",
        changeLog: "完善纤维板特征类；补充配置约束规则7条、属性约束3条；增加1260LP成型配方",
        bomItems: items_595_9A,
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2025-01-15",
    createdBy: "李工",
    updatedAt: "2025-04-20",
    updatedBy: "李工",
    remark: "595-9A热场超级BOM，含垫块配方、纤维板、纤维棉、纤维毯4个特征类选配，已内置7条基础约束和3条属性约束",
    syncStatus: "已同步",
    syncTime: "2025-04-20 09:15",
  },

  // ── 记录2：1350-400大垫块配方（已发布，含配置规则）────────────────────
  {
    id: "sbom-002",
    bomCode: "PZ-YY22-04-V1.0",
    productName: "1350-400大垫块",
    parentMaterialCode: "YY22-04-08-02",
    parentMaterialName: "1350-400大垫块",
    parentMaterialAttr: "自制",
    categoryId: "cat-1-3",
    categoryName: "垫块配方",
    department: "研发部",
    responsible: "王工",
    currentVersion: "V1.0",
    status: "已发布",
    hasOrderBOM: true,
    bomItems: items_largepad,
    constraints: [
      {
        id: "lp-c0",
        type: "必选",
        featureItemId: "feat-lp-fiberboard",
        featureItemName: "选配纤���板",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "feat-lp-fiberboard",
        targetFeatureItemName: "选配纤维板",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "纤维板为必选配置项",
        isActive: true,
        priority: 0,
      },
      {
        id: "lp-c1",
        type: "必选",
        featureItemId: "feat-lp-heater",
        featureItemName: "选配电热丝",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "feat-lp-heater",
        targetFeatureItemName: "选配电热丝",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "电热丝为必选配置项，不可为空",
        isActive: true,
        priority: 1,
      },
      {
        id: "lp-c2",
        type: "互斥",
        featureItemId: "feat-lp-heater",
        featureItemName: "选配电热丝",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "lp-sc-1", key: "电压", value: "380V", logic: "AND" },
        ],
        targetFeatureItemId: "feat-lp-heater",
        targetFeatureItemName: "选配电热丝",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "lp-tc-1", key: "电压", value: "220V", logic: "AND" },
        ],
        description: "380V与220V电压规格互斥，不可同时选配",
        isActive: true,
        priority: 2,
      },
      {
        id: "lp-c3",
        type: "互斥",
        featureItemId: "feat-lp-heater",
        featureItemName: "选配电热丝",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "lp-sc-2", key: "材质", value: "S304", logic: "AND" },
        ],
        targetFeatureItemId: "feat-lp-heater",
        targetFeatureItemName: "选配电热丝",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "lp-tc-2", key: "电压", value: "660V", logic: "AND" },
        ],
        description: "S304材质不适用660V高压，需使用Cr20Ni80或S316材质",
        isActive: true,
        priority: 3,
      },
    ],
    attributeConstraints: [
      {
        id: "lp-ac-1",
        name: "S304材质仅允许505或110品牌",
        isActive: true,
        conditions: [
          { id: "lp-ac-1-c1", featureId: "feat-lp-heater", featureCode: "FEAT-20260507-X85", attrKey: "材质", attrValue: "S304" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "lp-ac-1-t1", featureId: "feat-lp-heater", featureCode: "FEAT-20260507-X85", attrKey: "品牌", attrValue: "505" },
          { id: "lp-ac-1-t2", featureId: "feat-lp-heater", featureCode: "FEAT-20260507-X85", attrKey: "品牌", attrValue: "110" },
        ],
        description: "S304材质电热丝仅允许搭配505或110品牌",
      },
      {
        id: "lp-ac-2",
        name: "Cr20Ni80仅允许660V高压",
        isActive: true,
        conditions: [
          { id: "lp-ac-2-c1", featureId: "feat-lp-heater", featureCode: "FEAT-20260507-X85", attrKey: "材质", attrValue: "Cr20Ni80" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "lp-ac-2-t1", featureId: "feat-lp-heater", featureCode: "FEAT-20260507-X85", attrKey: "电压", attrValue: "660V" },
        ],
        description: "Cr20Ni80高温合金材质专用于660V高压场景",
      },
    ] as AttributeConstraint[],
    versions: [
      {
        version: "V1.0",
        status: "生效",
        createdAt: "2025-02-10",
        createdBy: "王工",
        changeLog: "初始版本，含纤维棉、纤维毯、白刚玉粉、硅溶胶等原料",
        bomItems: items_largepad,
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2025-02-10",
    createdBy: "王工",
    updatedAt: "2025-04-05",
    updatedBy: "王工",
    remark: "1350-400大垫块配方，标准件，已在595-9A热场超级BOM中引用",
    syncStatus: "已同步",
    syncTime: "2025-04-05 16:00",
  },

  // ── 记录3：1350-400纤维板配方（创建中，待完善）──────────────────────
  {
    id: "sbom-003",
    bomCode: "PZ-YY22-03-V1.0",
    productName: "1350-400纤维板配方",
    parentMaterialCode: "300201127647",
    parentMaterialName: "1350-400 纤维板配方",
    parentMaterialAttr: "自制",
    categoryId: "cat-1-2",
    categoryName: "纤维制品",
    department: "研发部",
    responsible: "张工",
    currentVersion: "V1.0",
    status: "创建中",
    hasOrderBOM: false,
    bomItems: items_fiberboard_formula,
    constraints: [
      {
        id: "ff-c1",
        type: "必选",
        featureItemId: "ff-fct",
        featureItemName: "1260纤维棉",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "ff-fct",
        targetFeatureItemName: "1260纤维棉",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "纤维棉为主料，必须配置",
        isActive: true,
        priority: 1,
      },
    ],
    attributeConstraints: [],
    versions: [
      {
        version: "V1.0",
        status: "生效",
        createdAt: "2025-04-01",
        createdBy: "张工",
        changeLog: "初始创建，录入基础原料",
        bomItems: items_fiberboard_formula,
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2025-04-01",
    createdBy: "张工",
    updatedAt: "2025-04-25",
    updatedBy: "张工",
    remark: "纤维板配方，T80/T15两种规格配方待补全约束规则后发布",
    syncStatus: "未同步",
  },

  // ── 记录4：595-9A成型炉胆H410（已禁用，老版本）──────────────────────
  {
    id: "sbom-004",
    bomCode: "PZ-200502-V2.1",
    productName: "595-9A成型炉胆H410",
    parentMaterialCode: "200502000113",
    parentMaterialName: "595-9A成型炉胆H410",
    parentMaterialAttr: "自���",
    categoryId: "cat-3-1",
    categoryName: "炉胆装配",
    department: "制造部",
    responsible: "陈工",
    currentVersion: "V2.1",
    status: "已禁用",
    hasOrderBOM: false,
    bomItems: [
      {
        id: "h410-feat-cotton",
        materialCode: "FEAT-H410-FCT",
        materialName: "配置成型用纤维棉",
        materialAttr: "特征类",
        specification: "JG工艺系列",
        unit: "千克",
        quantity: 1,
        configAttr: "可选择",
        remark: "多选一：JG-38-2-20 / JG-38-02-31",
        subItems: [
          {
            id: "h410-fct-jg1",
            materialCode: "200502000512",
            materialName: "1260纤维棉（炉配方）",
            materialAttr: "自制",
            specification: "JG-38-2-20 XT-S（粉碎，过筛一次）",
            unit: "千克",
            quantity: 28.476,
            configAttr: "可替换",
            remark: "BOM版本2005020005",
            attributes: [
              { key: "工艺代��", value: "JG-38-2-20" },
              { key: "处理", value: "粉碎过筛一次" },
              { key: "产品", value: "H410" },
            ],
          },
          {
            id: "h410-fct-jg2",
            materialCode: "200502000516",
            materialName: "1260LP-300成型配方",
            materialAttr: "自制",
            specification: "JG-38-02-31",
            unit: "件",
            quantity: 0.226,
            configAttr: "可替换",
            remark: "LP-300替代方案",
            attributes: [
              { key: "工艺代号", value: "JG-38-02-31" },
              { key: "处理", value: "LP工艺" },
              { key: "产品", value: "LP-300" },
            ],
          },
        ],
      },
      {
        id: "h410-fbk",
        materialCode: "550104000005",
        materialName: "1260纤维毯",
        materialAttr: "外购",
        specification: "7200*625*卷状",
        unit: "千克",
        quantity: 28.59,
        configAttr: "固定",
        remark: "标准用量28.59kg",
      },
      {
        id: "h410-binder",
        materialCode: "300200100057",
        materialName: "595系列单个炉胆固化用硅溶胶",
        materialAttr: "虚项",
        specification: "钠��/JN30/YY23-02-10-00",
        unit: "件",
        quantity: 2,
        configAttr: "固定",
        remark: "虚拟配方",
      },
    ],
    constraints: [
      {
        id: "h410-c1",
        type: "必选",
        featureItemId: "h410-feat-cotton",
        featureItemName: "配置成型用纤维棉",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "h410-feat-cotton",
        targetFeatureItemName: "配置成型用纤维棉",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "成型用纤维棉为必选，H410 / LP-300二选一",
        isActive: true,
        priority: 1,
      },
      {
        id: "h410-c2",
        type: "互斥",
        featureItemId: "h410-feat-cotton",
        featureItemName: "配置成型用纤维棉",
        sourceMatchMode: "attribute",
        sourceItemId: "",
        sourceItemName: "",
        sourceAttrConditions: [
          { id: "h410-sc-1", key: "工艺代号", value: "JG-38-2-20", logic: "AND" },
        ],
        targetFeatureItemId: "h410-feat-cotton",
        targetFeatureItemName: "配置成型用纤维棉",
        targetMatchMode: "attribute",
        targetItemId: "",
        targetItemName: "",
        targetAttrConditions: [
          { id: "h410-tc-1", key: "工艺代号", value: "JG-38-02-31", logic: "AND" },
        ],
        description: "JG-38-2-20与JG-38-02-31两种工艺配方互斥",
        isActive: false,
        priority: 2,
      },
    ],
    attributeConstraints: [],
    versions: [
      {
        version: "V2.0",
        status: "归档",
        createdAt: "2024-11-01",
        createdBy: "陈工",
        changeLog: "从V1.x升级，更新纤维棉工艺规格",
        bomItems: [],
        constraints: [],
      },
      {
        version: "V2.1",
        status: "生效",
        createdAt: "2025-01-20",
        createdBy: "陈工",
        changeLog: "新增LP-300替代方案，已禁用等待新版替代",
        bomItems: [],
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2024-11-01",
    createdBy: "陈工",
    updatedAt: "2025-03-15",
    updatedBy: "陈工",
    remark: "已禁用，被595-9A热场V1.2引用的新配方替代，待确认后废弃",
    syncStatus: "未同步",
  },

  // ── 记录5：工业变压器整机（多层嵌套演示）──
  // 结构：bomItems顶层 = 配置类节点 + 固定物料（固定物料无subItems）
  //       配置类.subItems = 特征节点（只含选配料件，不挂配置类）
  //       特征类.subItems = 选配料件（外购/自制，带attributes，无subItems）
  {
    id: "sbom-005",
    bomCode: "PZ-TRANS-V1.0",
    productName: "工业变压器整机（多层选配演示）",
    parentMaterialCode: "PROD-TRANS-STD",
    parentMaterialName: "工业变压器整机",
    parentMaterialAttr: "配置类",
    categoryId: "cat-3-1",
    categoryName: "炉胆装配",
    department: "研发部",
    responsible: "赵工",
    currentVersion: "V1.0",
    status: "创建中",
    hasOrderBOM: false,
    bomItems: items_transformer,
    constraints: [
      // 铁芯材质必选
      {
        id: "trans-c-01",
        type: "必选",
        featureItemId: "d5-feat-core-mat",
        featureItemName: "铁芯材质选配",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "d5-feat-core-mat",
        targetFeatureItemName: "铁芯材质选配",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "铁芯材质为必选项，三选一",
        isActive: true,
        priority: 1,
      },
      // 绕组导体材质必选
      {
        id: "trans-c-02",
        type: "必选",
        featureItemId: "d5-feat-winding-cond",
        featureItemName: "绕组导体材质选配",
        sourceMatchMode: "material",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [],
        targetFeatureItemId: "d5-feat-winding-cond",
        targetFeatureItemName: "绕组导体材质选配",
        targetMatchMode: "material",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [],
        description: "绕组导体材质为必选项，三选一",
        isActive: true,
        priority: 2,
      },
      // 纳米晶铁芯只能配卷铁芯结构
      {
        id: "trans-c-03",
        type: "依赖",
        featureItemId: "d5-feat-core-mat",
        featureItemName: "铁芯材质选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-03-1", key: "材质类型", value: "纳米晶", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-core-str",
        targetFeatureItemName: "铁芯结构选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-03-1", key: "结构类型", value: "卷铁芯", logic: "OR" },
          { id: "trans-tc-03-2", key: "结构类型", value: "三维卷铁芯", logic: "OR" },
        ],
        description: "纳米晶带材厚度极薄（0.018mm），只适合卷铁芯工艺",
        isActive: true,
        priority: 3,
      },
      // 有载开关互斥箔式绕组
      {
        id: "trans-c-04",
        type: "互斥",
        featureItemId: "d5-feat-tap",
        featureItemName: "分接开关型式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-04-1", key: "开关类型", value: "有载调压", logic: "OR" },
          { id: "trans-sc-04-2", key: "开关类型", value: "真空有载", logic: "OR" },
        ],
        targetFeatureItemId: "d5-feat-winding-str",
        targetFeatureItemName: "绕组结构型式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-04-1", key: "绕组型式", value: "箔式", logic: "AND" },
        ],
        description: "箔式绕组仅适用≤1kV低压，与有载分接开关不兼容",
        isActive: true,
        priority: 4,
      },
      // 植物酯油依赖热稳定或芳纶纸板
      {
        id: "trans-c-05",
        type: "依赖",
        featureItemId: "d5-feat-ins-oil",
        featureItemName: "主绝缘介质选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-05-1", key: "油品类型", value: "植物酯", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-ins-solid",
        targetFeatureItemName: "固体绝缘材料选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-05-1", key: "材料类型", value: "热稳定纸板", logic: "OR" },
          { id: "trans-tc-05-2", key: "材料类型", value: "芳纶纸板（Nomex）", logic: "OR" },
        ],
        description: "植物酯绝缘油运行温度高，固体绝缘须选F级及以上材料",
        isActive: true,
        priority: 5,
      },
      // OFAF强迫油冷依赖板式散热器
      {
        id: "trans-c-06",
        type: "依赖",
        featureItemId: "d5-feat-cool-method",
        featureItemName: "冷却方式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-06-1", key: "冷却方式", value: "OFAF", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-radiator",
        targetFeatureItemName: "散热器规格型式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-06-1", key: "散热器类型", value: "板式", logic: "AND" },
        ],
        description: "OFAF强迫油冷须配板式散热器",
        isActive: true,
        priority: 6,
      },
      // 真空有载开关依赖光纤测温
      {
        id: "trans-c-07",
        type: "依赖",
        featureItemId: "d5-feat-tap",
        featureItemName: "分接开关型式选配",
        sourceMatchMode: "attribute",
        sourceItemId: "", sourceItemName: "",
        sourceAttrConditions: [
          { id: "trans-sc-07-1", key: "开关类型", value: "真空有载", logic: "AND" },
        ],
        targetFeatureItemId: "d5-feat-temp-prot",
        targetFeatureItemName: "温控保护方式选配",
        targetMatchMode: "attribute",
        targetItemId: "", targetItemName: "",
        targetAttrConditions: [
          { id: "trans-tc-07-1", key: "测温方式", value: "分布式光纤", logic: "AND" },
        ],
        description: "真空有载开关用于110kV及以上主变，须配光纤测温",
        isActive: true,
        priority: 7,
      },
    ],
    attributeConstraints: [
      {
        id: "trans-ac-01",
        name: "非晶/纳米晶铁芯禁止配普通克拉夫特纸板",
        isActive: true,
        conditions: [
          { id: "trans-ac-01-c1", featureId: "d5-feat-core-mat", featureCode: "FEAT-CORE-MAT", attrKey: "铁损（W/kg）", attrValue: "0.20" },
          { id: "trans-ac-01-c2", featureId: "d5-feat-core-mat", featureCode: "FEAT-CORE-MAT", attrKey: "铁损（W/kg）", attrValue: "0.08" },
        ],
        conditionLogic: "OR",
        effect: "禁止",
        targets: [
          { id: "trans-ac-01-t1", featureId: "d5-feat-ins-solid", featureCode: "FEAT-INS-SOLID", attrKey: "耐热等级", attrValue: "A级（105°C）" },
        ],
        description: "非晶/纳米晶变压器设计温升高，A级克拉夫特纸板耐热不足",
      },
      {
        id: "trans-ac-02",
        name: "SF6气体绝缘套管仅限OFAF冷却",
        isActive: true,
        conditions: [
          { id: "trans-ac-02-c1", featureId: "d5-feat-bushing", featureCode: "FEAT-BUSH-TYPE", attrKey: "套管类型", attrValue: "气体绝缘套管" },
        ],
        conditionLogic: "AND",
        effect: "仅允许",
        targets: [
          { id: "trans-ac-02-t1", featureId: "d5-feat-cool-method", featureCode: "FEAT-COOL-METHOD", attrKey: "冷却方式", attrValue: "OFAF" },
        ],
        description: "SF6套管用于110kV GIS主变，该容量须强迫油冷OFAF",
      },
      {
        id: "trans-ac-03",
        name: "铜包铝导线禁止配真空有载开关",
        isActive: true,
        conditions: [
          { id: "trans-ac-03-c1", featureId: "d5-feat-winding-cond", featureCode: "FEAT-WIND-COND", attrKey: "导体材质", attrValue: "铜包铝" },
        ],
        conditionLogic: "AND",
        effect: "禁止",
        targets: [
          { id: "trans-ac-03-t1", featureId: "d5-feat-tap", featureCode: "FEAT-TAP-TYPE", attrKey: "开关类型", attrValue: "真空有载" },
        ],
        description: "铜包铝用于中小容量变压器，与真空有载（超高压大容量）不匹配",
      },
    ] as AttributeConstraint[],
    versions: [
      {
        version: "V1.0",
        status: "生效",
        createdAt: "2025-05-07",
        createdBy: "赵工",
        changeLog: "初始创建：工业变压器整机多层选配演示，4个配置类×12个特征节点×36种选配料件+5件固定物料",
        bomItems: items_transformer,
        constraints: [],
      },
    ],
    approvalRecords: [],
    createdAt: "2025-05-07",
    createdBy: "赵工",
    updatedAt: "2025-05-07",
    updatedBy: "赵工",
    remark: "多层嵌套演示BOM：配置类→特征节点→选配料件（固定物料无子项直挂顶层）。4个配置类×12个特征节点×36种选配料件+5件固定物料，7条配置约束+3条属性约束",
    syncStatus: "未同步",
  },
]

type PublishResult = { success: boolean; error?: string }

interface SuperBOMStore {
  records: SuperBOMRecord[]
  changeRecords: SuperBOMChangeRecord[]

  addRecord: (data: Omit<SuperBOMRecord, "id" | "bomCode" | "versions" | "approvalRecords" | "createdAt" | "updatedAt" | "syncStatus">) => SuperBOMRecord
  updateRecord: (id: string, data: Partial<SuperBOMRecord>) => void
  deleteRecord: (id: string) => void
  batchDeleteRecords: (ids: string[]) => void

  /** 发布模板（创建中 → 已发布，需先有约束关系） */
  publishRecord: (id: string) => PublishResult
  /** 禁用模板（已发布 → 已禁用） */
  disableRecord: (id: string) => void
  /** 取消禁用（已禁用 → 已发布） */
  enableRecord: (id: string) => void
  /** 废弃（已生成订单BOM的模板不能删除，只能废弃） */
  voidRecord: (id: string, reason: string) => void
  rollbackVersion: (id: string, targetVersion: string, applicant: string) => void
  createNewVersion: (id: string, changeLog: string, operator: string) => string | null

  // 保留兼容性（旧流程）
  submitForApproval: (id: string, submitter: string) => void
  approveVersion: (id: string, version: string, approver: string, comment: string) => void
  rejectVersion: (id: string, version: string, approver: string, comment: string) => void
  archiveRecord: (id: string) => void

  addChangeRecord: (data: Omit<SuperBOMChangeRecord, "id" | "changeNo" | "applyDate" | "status">) => void
  updateChangeRecord: (id: string, data: Partial<SuperBOMChangeRecord>) => void
}

export const useSuperBOMStore = create<SuperBOMStore>((set, get) => ({
  records: DEMO_RECORDS,
  changeRecords: [],

  addRecord: (data) => {
    const ver = "V1.0"
    const newRecord: SuperBOMRecord = {
      ...data,
      id: genId(),
      bomCode: genBomCode(data.parentMaterialName, ver),
      currentVersion: ver,
      status: "创建中",
      hasOrderBOM: false,
      versions: [
        {
          version: ver,
          status: "生效",
          createdAt: today(),
          createdBy: data.createdBy,
          changeLog: "初始版本创建",
          bomItems: data.bomItems,
          constraints: data.constraints,
        },
      ],
      approvalRecords: [],
      createdAt: today(),
      updatedAt: today(),
      syncStatus: "未同步",
    }
    set(s => ({ records: [newRecord, ...s.records] }))
    return newRecord
  },

  updateRecord: (id, data) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, ...data, updatedAt: today() } : r
      ),
    }))
  },

  deleteRecord: (id) => {
    set(s => ({ records: s.records.filter(r => r.id !== id) }))
  },

  batchDeleteRecords: (ids) => {
    set(s => ({ records: s.records.filter(r => !ids.includes(r.id)) }))
  },

  publishRecord: (id) => {
    const rec = get().records.find(r => r.id === id)
    if (!rec) return { success: false, error: "记录不存在" }
    if (rec.status !== "创建中") return { success: false, error: "仅创建中状态可发布" }
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已发布" as const, updatedAt: today() } : r
      ),
    }))
    return { success: true }
  },

  disableRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已禁用" as const, updatedAt: today() } : r
      ),
    }))
  },

  enableRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已发布" as const, updatedAt: today() } : r
      ),
    }))
  },

  submitForApproval: (id, submitter) => {
    const rec = get().records.find(r => r.id === id)
    if (!rec) return
    const approvalRecord: SuperBOMApprovalRecord = {
      version: rec.currentVersion,
      submittedAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      submittedBy: submitter,
      approvers: [
        { id: genId(), name: "李研发负责人", role: "研发负责人", status: "待审批" },
        { id: genId(), name: "王生产负责人", role: "生产负责人", status: "待���批" },
      ],
    }
    set(s => ({
      records: s.records.map(r =>
        r.id === id
          ? { ...r, status: "待审批", approvalRecords: [...r.approvalRecords, approvalRecord], updatedAt: today() }
          : r
      ),
    }))
  },

  approveVersion: (id, version, approver, comment) => {
    set(s => ({
      records: s.records.map(r => {
        if (r.id !== id) return r
        const newApprovalRecords = r.approvalRecords.map(ar => {
          if (ar.version !== version) return ar
          const newApprovers = ar.approvers.map(a =>
            a.role === approver ? { ...a, status: "已通过" as const, comment, approvedAt: new Date().toISOString().slice(0, 16) } : a
          )
          const allApproved = newApprovers.every(a => a.status === "已通过")
          return { ...ar, approvers: newApprovers, ...(allApproved ? { result: "已通过" as const, completedAt: new Date().toISOString().slice(0, 16) } : {}) }
        })
        const latestAr = newApprovalRecords.find(ar => ar.version === version)
        const fullyApproved = latestAr?.result === "已通过"
        return {
          ...r,
          approvalRecords: newApprovalRecords,
          status: fullyApproved ? "已审批" as const : r.status,
          updatedAt: today(),
        }
      }),
    }))
  },

  rejectVersion: (id, version, approver, comment) => {
    set(s => ({
      records: s.records.map(r => {
        if (r.id !== id) return r
        const newApprovalRecords = r.approvalRecords.map(ar =>
          ar.version === version
            ? {
                ...ar,
                approvers: ar.approvers.map(a =>
                  a.role === approver ? { ...a, status: "已驳回" as const, comment, approvedAt: new Date().toISOString().slice(0, 16) } : a
                ),
                result: "已驳回" as const,
                completedAt: new Date().toISOString().slice(0, 16),
              }
            : ar
        )
        return { ...r, approvalRecords: newApprovalRecords, status: "草稿", updatedAt: today() }
      }),
    }))
  },

  archiveRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已归档" as const, updatedAt: today() } : r
      ),
    }))
  },

  voidRecord: (id, _reason) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已作废" as const, updatedAt: today() } : r
      ),
    }))
  },

  rollbackVersion: (id, targetVersion, operator) => {
    const rec = get().records.find(r => r.id === id)
    if (!rec) return
    const target = rec.versions.find(v => v.version === targetVersion)
    if (!target) return
    set(s => ({
      records: s.records.map(r => {
        if (r.id !== id) return r
        const newVersions = r.versions.map(v =>
          v.version === r.currentVersion ? { ...v, status: "作废" as const } : v.version === targetVersion ? { ...v, status: "生效" as const } : v
        )
        return {
          ...r,
          currentVersion: targetVersion,
          bomItems: target.bomItems,
          constraints: target.constraints,
          versions: newVersions,
          status: "已审批" as const,
          updatedAt: today(),
          updatedBy: operator,
        }
      }),
    }))
  },

  createNewVersion: (id, changeLog, operator) => {
    const rec = get().records.find(r => r.id === id)
    if (!rec) return null
    const newVer = incVersion(rec.currentVersion)
    const newVersion: SuperBOMVersion = {
      version: newVer,
      status: "生效",
      createdAt: today(),
      createdBy: operator,
      changeLog,
      bomItems: rec.bomItems,
      constraints: rec.constraints,
    }
    set(s => ({
      records: s.records.map(r => {
        if (r.id !== id) return r
        const updatedVersions = r.versions.map(v =>
          v.version === r.currentVersion ? { ...v, status: "归档" as const } : v
        )
        return {
          ...r,
          currentVersion: newVer,
          status: "草稿" as const,
          versions: [...updatedVersions, newVersion],
          updatedAt: today(),
          updatedBy: operator,
        }
      }),
    }))
    return newVer
  },

  addChangeRecord: (data) => {
    const newRecord: SuperBOMChangeRecord = {
      ...data,
      id: genId(),
      changeNo: genChangeNo(),
      applyDate: today(),
      status: "草稿",
    }
    set(s => ({ changeRecords: [newRecord, ...s.changeRecords] }))
  },

  updateChangeRecord: (id, data) => {
    set(s => ({
      changeRecords: s.changeRecords.map(r => r.id === id ? { ...r, ...data } : r),
    }))
  },
}))
