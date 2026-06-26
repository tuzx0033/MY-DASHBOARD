// --- DỮ LIỆU MÔ PHỎNG (SCENARIO DATA) ---

// Giả lập bối cảnh: Ngày 28/12, Cuối Quý 4. Áp lực chốt số.
export const CURRENT_DATE = 28;
export const DAYS_IN_MONTH = 31;
export const REMAINING_DAYS = DAYS_IN_MONTH - CURRENT_DATE;

// Dữ liệu mục tiêu tháng (Quy đổi từ Quý)
export const MONTHLY_TARGET = 22000; // 22 Tỷ
export const MONTHLY_ACTUAL = 0; // 19.8 Tỷ (Đang đạt 90%)
export const GAP = MONTHLY_TARGET - MONTHLY_ACTUAL; // Còn thiếu 2.2 Tỷ
export const REQUIRED_DAILY = GAP / (REMAINING_DAYS || 1); // Cần chạy 733tr/ngày
export const CURRENT_AVG_DAILY = MONTHLY_ACTUAL / CURRENT_DATE; // Trung bình đang chạy 707tr/ngày

// Dữ liệu biểu đồ Daily Sales cho Cháo Tổ Yến
export const productDailyTrend = [
  { day: '1', target: 700, actual: 680 }, { day: '5', target: 3500, actual: 3400 },
  { day: '10', target: 7000, actual: 6900 }, { day: '15', target: 10500, actual: 9800 },
  { day: '20', target: 14000, actual: 12500 }, { day: '25', target: 17500, actual: 16800 },
  { day: '28', target: 19600, actual: 19800 }, // Hôm nay
];

// --- DỮ LIỆU CỐ ĐỊNH KHÁC ---

export const trendDataQuarterly = [
  { name: 'Quý 2', sellIn: 16500000000, sellOut: 14200000000, growth: 0 }, 
  { name: 'Quý 3', sellIn: 18200000000, sellOut: 16500000000, growth: 10.3 }, 
  { name: 'Quý 4', sellIn: 21500000000, sellOut: 19100000000, growth: 18.1 }, 
];

export const trendDataMonthly = [
  { name: 'T10', sellIn: 6800000000, sellOut: 6100000000 }, 
  { name: 'T11', sellIn: 7200000000, sellOut: 6500000000 }, 
  { name: 'T12', sellIn: 7500000000, sellOut: 6500000000 },
];

export const categoryDataRaw = [
  { name: 'Cháo Ăn Liền', value: 4200, target: 4000, stock: 800, minStock: 500, color: '#3b82f6' },
  { name: 'Yến Hũ', value: 3100, target: 3500, stock: 1200, minStock: 600, color: '#10b981' },
  { name: 'Yến Lon', value: 850, target: 1500, stock: 2100, minStock: 400, color: '#f59e0b' }, 
  { name: 'Bột Ngũ Cốc', value: 450, target: 1100, stock: 150, minStock: 300, color: '#ef4444' }, 
];

const totalCatVal = categoryDataRaw.reduce((acc, cur) => acc + cur.value, 0);
export const categoryData = categoryDataRaw.map(cat => ({
  ...cat,
  percent: parseFloat(((cat.value / totalCatVal) * 100).toFixed(1))
}));

// Tự động tính toán progress cho NPP
export const rawDistributorData = [
  { id: 'NPP01', name: 'HƯƠNG TÙNG', region: 'Ninh Bình', target: 600, actual: 520, status: 'Active', phone: '0912.345.678', stockDays: 22, stockVal: 450, owner: 'ASM Tuấn' },
  { id: 'NPP02', name: 'HÙNG DUYÊN', region: 'Thanh Hóa', target: 480, actual: 410, status: 'Active', phone: '0909.123.456', stockDays: 28, stockVal: 380, owner: 'ASM Tuấn' },
  { id: 'NPP03', name: 'TRẦN VĂN KHƯƠNG', region: 'Nghệ An', target: 320, actual: 305, status: 'Active', phone: '0988.777.666', stockDays: 15, stockVal: 120, owner: 'ASM Bình' },
  { id: 'NPP04', name: 'HOÀNG ĐẠT', region: 'Hà Tĩnh', target: 310, actual: 150, progress: 48, status: 'Warning', issues: ['Tồn kho cao (>45 ngày)', 'Doanh số giảm 50%'], phone: '0977.888.999', stockDays: 52, stockVal: 600, owner: 'ASM Bình' },
  { id: 'NPP05', name: 'TRUNG TUYẾN', region: 'Quảng Bình', target: 300, actual: 280, status: 'Active', phone: '0933.444.555', stockDays: 20, stockVal: 180, owner: 'ASM Bình' },
  { id: 'NPP06', name: 'QUANG MINH', region: 'Thanh Hóa', target: 300, actual: 120, progress: 40, status: 'Critical', issues: ['ASO thấp (<30%)', 'Nợ quá hạn'], phone: '0911.222.333', stockDays: 10, stockVal: 50, owner: 'ASM Tuấn' },
  { id: 'NPP07', name: 'QUỲNH YẾN', region: 'Hà Nam', target: 270, actual: 260, status: 'Active', phone: '0944.555.666', stockDays: 25, stockVal: 200, owner: 'ASM Tuấn' },
  { id: 'NPP08', name: 'NGUYỄN ĐỨC LỢI', region: 'Nghệ An', target: 270, actual: 180, progress: 66, status: 'Warning', issues: ['Chưa phủ MCP', 'Thiếu SKU chủ lực'], phone: '0966.777.888', stockDays: 35, stockVal: 250, owner: 'ASM Bình' },
];

export const distributorData = rawDistributorData.map(npp => ({
  ...npp,
  progress: npp.progress || (npp.target ? Math.round((npp.actual / npp.target) * 100) : 0)
}));

export const managementHierarchy = [
  {
    id: "RSM01", name: "RSM Hoàng (Miền Bắc 1)", role: "RSM", target: 15.0, actual: 14.2, progress: 94, phone: '0999.888.111',
    subordinates: [
      { 
        id: "ASM01", name: "ASM Tuấn (Hà Nội)", role: "ASM", target: 5.2, actual: 4.8, progress: 92, phone: '0999.777.222',
        subordinates: [
           { id: "SUP01", name: "GSBH Tùng", role: "SUP", target: 1.5, actual: 1.4, progress: 93, phone: '0999.666.333', subordinates: [
             { name: "NVBH Nguyễn Văn A", progress: 95, phone: "0901.111.111", sales: 150, target: 158, mcp: 26, aso: 85, visits: 25, orders: 22 }, 
             { name: "NVBH Trần Văn B", progress: 90, phone: "0901.222.222", sales: 120, target: 133, mcp: 26, aso: 70, visits: 24, orders: 18 }
           ] },
           { id: "SUP02", name: "GSBH Cúc", role: "SUP", target: 1.2, actual: 1.1, progress: 91, phone: '0999.555.444', subordinates: [
             { name: "NVBH Lê Thị C", progress: 105, phone: "0902.111.111", sales: 200, target: 190, mcp: 26, aso: 95, visits: 26, orders: 25 },
             { name: "NVBH Phạm D", progress: 75, phone: "0902.222.222", sales: 80, target: 106, issue: "Nghỉ ốm", mcp: 26, aso: 60, visits: 18, orders: 12 }
           ] }
        ]
      },
      { 
        id: "ASM02", name: "ASM Lan (Duyên Hải)", role: "ASM", target: 4.5, actual: 4.6, progress: 102, phone: '0999.444.555',
        subordinates: [
           { id: "SUP04", name: "GSBH Trúc", role: "SUP", target: 1.8, actual: 1.9, progress: 105, phone: '0999.333.666', subordinates: [
              { name: "NVBH Đỗ F", progress: 110, phone: "0904.111.111", sales: 300, target: 270, mcp: 26, aso: 98, visits: 26, orders: 26 }
           ] }
        ]
      }
    ]
  },
  {
    id: "RSM02", name: "RSM Kiên (Miền Bắc 2)", role: "RSM", target: 12.0, actual: 9.5, progress: 79, phone: '0999.222.777',
    subordinates: [
      { 
        id: "ASM03", name: "ASM Hùng (Tây Bắc)", role: "ASM", target: 3.8, actual: 2.9, progress: 76, phone: '0999.111.888',
        subordinates: [
           { id: "SUP06", name: "GSBH Mai", role: "SUP", target: 1.0, actual: 0.6, progress: 60, issue: "Hiệu suất thấp", phone: "0909.111.999", subordinates: [
             { name: "NVBH Bùi H", progress: 40, issue: "ASO Thấp (<30%)", phone: "0906.111.111", sales: 30, target: 75, mcp: 26, aso: 25, visits: 20, orders: 5 },
             { name: "NVBH Đinh K", progress: 35, issue: "Bỏ tuyến (MCP < 50%)", phone: "0906.222.333", sales: 25, target: 70, mcp: 26, aso: 40, visits: 10, orders: 8 }
           ] }
        ]
      }
    ]
  },
  {
    id: "RSM03", name: "RSM Tuấn (MT-TN)", role: "RSM", target: 10.0, actual: 8.5, progress: 85, phone: '0988.111.222',
    subordinates: [
      { 
        id: "ASM05", name: "ASM Bình (Đà Nẵng)", role: "ASM", target: 4.0, actual: 3.8, progress: 95, phone: '0988.222.333',
        subordinates: [
           { id: "SUP09", name: "GSBH Hải", role: "SUP", target: 1.5, actual: 1.4, progress: 93, phone: '0988.333.444', subordinates: [
             { name: "NVBH Hồ M", progress: 98, phone: "0909.111.111", sales: 200, target: 204, mcp: 26, aso: 90, visits: 26, orders: 24 }
           ] }
        ]
      }
    ]
  },
  {
    id: "RSM04", name: "RSM Hùng (Miền Đông)", role: "RSM", target: 14.0, actual: 13.5, progress: 96, phone: '0988.444.555',
    subordinates: [
      { 
        id: "ASM07", name: "ASM Cường (Đồng Nai)", role: "ASM", target: 6.0, actual: 5.9, progress: 98, phone: '0988.555.666',
        subordinates: [
           { id: "SUP12", name: "GSBH Thịnh", role: "SUP", target: 2.5, actual: 2.4, progress: 96, phone: '0988.666.777', subordinates: [
             { name: "NVBH Cao P", progress: 100, phone: "0912.111.111", sales: 300, target: 300, mcp: 26, aso: 95, visits: 26, orders: 25 }
           ] }
        ]
      }
    ]
  },
  {
    id: "RSM05", name: "RSM Linh (Mekong)", role: "RSM", target: 11.0, actual: 9.0, progress: 81, phone: '0988.777.888',
    subordinates: [
      { 
        id: "ASM09", name: "ASM Phước (Cần Thơ)", role: "ASM", target: 4.5, actual: 4.0, progress: 88, phone: '0988.888.999',
        subordinates: [
           { id: "SUP15", name: "GSBH Út", role: "SUP", target: 1.5, actual: 1.3, progress: 86, phone: '0988.999.000', subordinates: [
             { name: "NVBH Lâm S", progress: 86, phone: "0915.111.111", sales: 130, target: 151, mcp: 26, aso: 80, visits: 24, orders: 20 }
           ] }
        ]
      }
    ]
  }
];

export const kpiData = {
  sellIn: { value: "21.5 Tỷ", label: "SELL-IN (Q4)", sub: "100% Target", trend: "+18%", pos: true, pct: 100 },
  sellOut: { value: "19.1 Tỷ", label: "SELL-OUT (Q4)", sub: "95% Target", trend: "+12%", pos: true, pct: 95 },
  activeNPP: { value: "38/40", label: "NPP ACTIVE", sub: "Ổn định", trend: "95%", pos: true, pct: 95 },
  aso: { value: "65%", label: "ASO RATE", sub: "Target 70%", trend: "-5%", pos: false, pct: 65 },
  activeNV: { value: "92/98", label: "NHÂN SỰ", sub: "Active", trend: "94%", pos: true, pct: 94 },
};





