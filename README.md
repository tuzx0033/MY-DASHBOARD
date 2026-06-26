# Dashboard Management System

Hệ thống dashboard quản trị với React + Vite + Tailwind CSS.

## 🚀 Bắt đầu nhanh

### Cài đặt dependencies
```bash
npm install
```

### Chạy development server
```bash
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`

### Build production
```bash
npm run build
```

## 📚 Hướng dẫn chi tiết

Xem file [docs/HUONG_DAN.md](./docs/HUONG_DAN.md) để biết hướng dẫn đầy đủ về cách chạy và deploy dự án. Toàn bộ tài liệu kỹ thuật (API, spec backend) nằm trong thư mục [`docs/`](./docs).

## 🛠️ Công nghệ sử dụng

- **React 19** - UI Framework
- **Vite 7** - Build tool
- **Tailwind CSS 4** - Styling
- **Recharts** - Data visualization
- **Lucide React** - Icons

## 📝 Scripts

- `npm run dev` - Chạy development server
- `npm run build` - Build production
- `npm run preview` - Preview production build
- `npm run lint` - Kiểm tra lỗi code

## 📁 Cấu trúc dự án

```
src/
├── App.jsx          # Component chính
├── main.jsx         # Entry point
├── index.css        # Tailwind CSS
└── assets/          # Static assets
```

## API DMS và vị trí giao diện

Tài liệu này map **MESSAGE Oracle** (package `DMS.PKG_DASHBOARD`) với **hàm gọi trong code** và **khu vực UI** trong `src/components/Dashboard.jsx`.

### Cách gọi chung

| Môi trường | Cách gửi |
|------------|----------|
| **Development** (`import.meta.env.DEV`) | `POST /webresources/ios`, body JSON string: `{ MESSAGE, PARAMS: [{ p1, p2, p3, p4, ... }] }` |
| **Production** | `POST ./dms-call-api.php` trong thư mục **`dist/`** (upload cùng `index.html`), body JSON: `{ action: 'callAPI', message, param }` — file: `dist/dms-call-api.php` |

**Tham số thường gặp**

- `p1`: `shopid` (mặc định từ query URL hoặc `"1"`)
- `p2`: `staffid` / `userid`
- `p3`: `role`
- `p4`: ngày tham chiếu tháng, dạng `d/M/yyyy` (ví dụ `1/5/2026`) — ứng với tháng đang chọn trên date picker

Các API bổ sung có thêm `p5`, `p6`… (xem cột “Ghi chú”).

### Bảng API → giao diện

| MESSAGE (`DMS.PKG_DASHBOARD.*`) | Hàm trong `src/services/api.js` | Tab / khối UI |
|----------------------------------|-----------------------------------|---------------|
| `get_targer_month` | `getTargetMonth` | **Điều hành**: % đạt lớn, khoảng trống (gap), chỉ tiêu/thực đạt tháng (hero) |
| `get_targer_days` | `getTargetDays` | **Điều hành**: thời gian còn lại (đã chỉnh theo lịch trong `resolveExecutiveRemainingDays`), chỉ tiêu/ngày, số shop & staff (header phụ) |
| `get_targer_npp` | `getTargetNpp` | **Điều hành**: cột **Điểm nóng NPP** |
| `get_targer_nv` | `getTargetNv` | **Điều hành**: danh sách NV yếu kém (ghép chi tiết); **số trên thẻ** «Nhân sự yếu kém» lấy **`TONG_NV`** từ `get_nvbh_tonghop` khi có, không thì fallback `get_targer_days` / đếm danh sách |
| `get_targer_main` | `getTargetMain` | **Hàng KPI** (SELL-IN, SELL-OUT, NPP ACTIVE, ASO RATE, NHÂN SỰ): hiển thị khi **không** ở tab Điều hành (`activeTab !== 'executive'`) |
| `get_sp_trongtam` | `getSpTrongTam` | **Điều hành**: biểu đồ **Diễn biến sản phẩm trọng tâm** (có thêm tham số mã SP, ví dụ `"1727"`) |
| `get_nvbh_detail` | `getNvbhDetail` | **Đội ngũ NVBH**: scatter **Ma trận năng lực** |
| `DMS.PKG_TEST.get_nvbh_tonghop` | `getNvbhTongHop` | **Đội ngũ NVBH**: `TONG_NV`, `TONG_DAT`, `TOP`/`WARN`/`CRIT` (tỷ lệ 0–1); thiếu / lỗi thì FE tính từ `get_nvbh_detail` |
| `get_canhbao` | `getCanhBao` | **Cảnh báo**: danh sách cảnh báo + badge số lượng trên menu |
| `get_canhbao_detail_all` | `getCanhBaoDetailAll` | **Cảnh báo**: khi bấm **Chi tiết** — danh sách cảnh báo chi tiết trong modal (kèm các loại khác) |
| `get_canhbao_detail_npp` | `getCanhBaoDetailNpp` | **Cảnh báo**: chi tiết drill-down **NPP** (status 1, 3) → `DrillDownModal` |
| `get_canhbao_detail_nv` | `getCanhBaoDetailNv` | **Cảnh báo**: chi tiết drill-down **NVBH** (status 4, 5) → modal |
| `get_tongquan_top_npp` | `getTongQuanTopNpp` | **Tổng quan**: biểu đồ **Hiệu suất NPP Top 8** (`p5` = số lượng, ví dụ `'8'`) |
| `get_tongquan_nganhhang` | `getTongQuanNganhHang` | **Tổng quan**: **Cơ cấu ngành hàng** (pie + legend); **Ngành hàng**: danh sách thẻ theo `categoryApi` |
| `get_xuhuong_year` | `getXuhuongYear` | **Xu hướng**: chế độ **Theo Quý** (Sell-In vs Sell-Out + % tăng trưởng) |
| `get_xuhuong_month` | `getXuhuongMonth` | **Xu hướng**: chế độ **Theo Tháng** |
| `get_quanly` | `getQuanLy` | **Quản lý**: 3 biểu đồ **RSM / ASM / GS** — `p5`: `'1'` RSM, `'2'` ASM, `'3'` GS |
| `get_quanly_nv` | `getQuanLyNv` | **Quản lý**: bảng **NVBH** khi bấm cột GS; `p5` = mã GS |

### Ghi chú

- Toàn bộ gọi API dashboard hiện tập trung trong `Dashboard.jsx` (một `useEffect` theo `selectedMonth` / `selectedYear`).
- Tên procedure trong backend dùng chính tả `get_targer_*` (không phải `target`) — giữ nguyên khi đối chiếu với DMS.
- Khi API trả rỗng, UI có thể hiển thị empty state (không dùng dữ liệu mẫu) tùy từng tab — xem `NO_DATA_LABEL` trong `Dashboard.jsx`.
