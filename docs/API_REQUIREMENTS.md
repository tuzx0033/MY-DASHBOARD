# Tài liệu API Requirements cho Dashboard Điều hành

## 📊 Tổng quan

Dashboard Điều hành (Executive View - 3 phút) cần các dữ liệu sau để hiển thị đầy đủ:

---

## 1. Executive Dashboard Data (Màn hình chính)

### Endpoint: `GET /api/dashboard/executive`

**Response mẫu:**
```json
{
  "currentDate": 28,
  "daysInMonth": 31,
  "remainingDays": 3,
  "monthlyTarget": 22000,
  "monthlyActual": 19800,
  "gap": 2200,
  "requiredDaily": 733,
  "currentAvgDaily": 707,
  "score": 90,
  "status": "CHƯA ĐẠT",
  "color": "bg-rose-500"
}
```

**Các trường:**
- `currentDate`: Ngày hiện tại trong tháng (1-31)
- `daysInMonth`: Tổng số ngày trong tháng
- `remainingDays`: Số ngày còn lại = daysInMonth - currentDate
- `monthlyTarget`: Mục tiêu doanh số tháng (đơn vị: triệu đồng)
- `monthlyActual`: Doanh số thực đạt tháng (đơn vị: triệu đồng)
- `gap`: Chênh lệch = monthlyTarget - monthlyActual
- `requiredDaily`: Cần chạy mỗi ngày = gap / remainingDays
- `currentAvgDaily`: Trung bình đang chạy = monthlyActual / currentDate
- `score`: Phần trăm đạt = (monthlyActual / monthlyTarget) * 100
- `status`: "CHƯA ĐẠT" hoặc "ĐẠT"
- `color`: Màu hiển thị ("bg-rose-500" hoặc "bg-emerald-500")

---

## 2. NPP Hotspots (Điểm nóng NPP)

### Endpoint: `GET /api/dashboard/executive/hotspots/npp`

**Response mẫu:**
```json
[
  {
    "id": "NPP04",
    "name": "HOÀNG ĐẠT",
    "region": "Hà Tĩnh",
    "phone": "0977.888.999",
    "owner": "ASM Bình",
    "progress": 48,
    "stockDays": 52,
    "stockVal": 600,
    "target": 310,
    "actual": 150,
    "status": "Warning",
    "issues": ["Tồn kho cao (>45 ngày)", "Doanh số giảm 50%"]
  },
  {
    "id": "NPP06",
    "name": "QUANG MINH",
    "region": "Thanh Hóa",
    "phone": "0911.222.333",
    "owner": "ASM Tuấn",
    "progress": 40,
    "stockDays": 10,
    "stockVal": 50,
    "target": 300,
    "actual": 120,
    "status": "Critical",
    "issues": ["ASO thấp (<30%)", "Nợ quá hạn"]
  }
]
```

**Điều kiện lọc NPP có vấn đề:**
- `progress < 70` HOẶC
- `stockDays > 45` HOẶC
- `stockDays < 15`

**Các trường cần thiết:**
- `id`: Mã NPP
- `name`: Tên NPP
- `region`: Khu vực
- `phone`: Số điện thoại
- `owner`: Người phụ trách (ASM)
- `progress`: % hoàn thành chỉ tiêu
- `stockDays`: Số ngày tồn kho
- `stockVal`: Giá trị tồn kho (triệu đồng)
- `target`: Mục tiêu (triệu đồng)
- `actual`: Thực đạt (triệu đồng)
- `status`: Trạng thái (Active/Warning/Critical)
- `issues`: Mảng các vấn đề

---

## 3. Staff Hotspots (Nhân sự yếu kém)

### Endpoint: `GET /api/dashboard/executive/hotspots/staff`

**Response mẫu:**
```json
[
  {
    "name": "NVBH Bùi H",
    "phone": "0906.111.111",
    "supName": "GSBH Mai",
    "rsmName": "RSM Kiên",
    "asmName": "ASM Hùng",
    "progress": 40,
    "aso": 25,
    "visits": 20,
    "mcp": 26,
    "sales": 30,
    "target": 75,
    "orders": 5,
    "issue": "ASO Thấp (<30%)"
  },
  {
    "name": "NVBH Đinh K",
    "phone": "0906.222.333",
    "supName": "GSBH Mai",
    "rsmName": "RSM Kiên",
    "asmName": "ASM Hùng",
    "progress": 35,
    "aso": 40,
    "visits": 10,
    "mcp": 26,
    "sales": 25,
    "target": 70,
    "orders": 8,
    "issue": "Bỏ tuyến (MCP < 50%)"
  }
]
```

**Điều kiện lọc nhân sự yếu kém:**
- `progress < 60` HOẶC
- `aso < 40`

**Các trường cần thiết:**
- `name`: Tên nhân viên
- `phone`: Số điện thoại
- `supName`: Tên Giám sát bán hàng (SUP)
- `rsmName`: Tên RSM
- `asmName`: Tên ASM
- `progress`: % hoàn thành chỉ tiêu
- `aso`: ASO rate (%)
- `visits`: Số lần viếng thăm
- `mcp`: MCP (số công việc trong tháng, thường là 26)
- `sales`: Doanh số thực đạt (triệu đồng)
- `target`: Chỉ tiêu (triệu đồng)
- `orders`: Số đơn hàng
- `issue`: Vấn đề (nếu có)

---

## 4. Product Daily Trend (Biểu đồ sản phẩm)

### Endpoint: `GET /api/dashboard/product-trend?productId=CHAO_YEN&month=12&year=2025`

**Response mẫu:**
```json
[
  { "day": "1", "target": 700, "actual": 680 },
  { "day": "5", "target": 3500, "actual": 3400 },
  { "day": "10", "target": 7000, "actual": 6900 },
  { "day": "15", "target": 10500, "actual": 9800 },
  { "day": "20", "target": 14000, "actual": 12500 },
  { "day": "25", "target": 17500, "actual": 16800 },
  { "day": "28", "target": 19600, "actual": 19800 }
]
```

**Các trường:**
- `day`: Ngày trong tháng (string hoặc number)
- `target`: Mục tiêu tích lũy đến ngày đó (triệu đồng)
- `actual`: Thực đạt tích lũy đến ngày đó (triệu đồng)

**Query Parameters:**
- `productId`: Mã sản phẩm (ví dụ: "CHAO_YEN")
- `month`: Tháng (1-12)
- `year`: Năm

---

## 5. Tổng hợp API Endpoints

### Tất cả endpoints cần thiết:

1. **Executive Dashboard Summary**
   ```
   GET /api/dashboard/executive
   ```
   - Trả về: Tổng quan tháng (target, actual, gap, score, etc.)

2. **NPP Hotspots**
   ```
   GET /api/dashboard/executive/hotspots/npp
   ```
   - Trả về: Danh sách NPP có vấn đề

3. **Staff Hotspots**
   ```
   GET /api/dashboard/executive/hotspots/staff
   ```
   - Trả về: Danh sách nhân sự yếu kém

4. **Product Trend**
   ```
   GET /api/dashboard/product-trend?productId={id}&month={m}&year={y}
   ```
   - Trả về: Dữ liệu biểu đồ sản phẩm theo ngày

---

## 6. Cấu trúc Response tổng hợp (Optional)

Nếu muốn gộp tất cả vào 1 endpoint:

### Endpoint: `GET /api/dashboard/executive/full`

**Response mẫu:**
```json
{
  "summary": {
    "currentDate": 28,
    "remainingDays": 3,
    "monthlyTarget": 22000,
    "monthlyActual": 19800,
    "gap": 2200,
    "requiredDaily": 733,
    "currentAvgDaily": 707,
    "score": 90,
    "status": "CHƯA ĐẠT"
  },
  "hotspots": {
    "npp": [...],
    "staff": [...]
  },
  "productTrend": [...]
}
```

---

## 7. Lưu ý quan trọng

### Tính toán phía Backend:
- **GAP** = monthlyTarget - monthlyActual
- **REQUIRED_DAILY** = gap / remainingDays
- **CURRENT_AVG_DAILY** = monthlyActual / currentDate
- **SCORE** = (monthlyActual / monthlyTarget) * 100

### Filtering Logic:
- **NPP Hotspots**: Filter NPP có `progress < 70` HOẶC `stockDays > 45` HOẶC `stockDays < 15`
- **Staff Hotspots**: Filter staff có `progress < 60` HOẶC `aso < 40`

### Performance:
- Nên cache dữ liệu executive dashboard (update mỗi 5-10 phút)
- Hotspots có thể real-time hơn (update mỗi 1-2 phút)
- Product trend có thể cache theo ngày

---

## 8. Error Handling

**Response khi có lỗi:**
```json
{
  "error": true,
  "message": "Không thể tải dữ liệu",
  "code": "EXECUTIVE_DATA_ERROR"
}
```

**HTTP Status Codes:**
- `200`: Success
- `400`: Bad Request
- `401`: Unauthorized
- `500`: Server Error

---

## 9. Authentication (Nếu cần)

Nếu API cần authentication, thêm header:
```
Authorization: Bearer {token}
```

---

## 10. Ví dụ sử dụng trong Frontend

```javascript
// Fetch executive data
const response = await fetch('/api/dashboard/executive', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
const data = await response.json();

// Sử dụng data
const { monthlyTarget, monthlyActual, gap, score } = data;
```

