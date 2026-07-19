# Hướng dẫn chạy dự án Dashboard

## Yêu cầu hệ thống

- **Node.js**: phiên bản 18 trở lên
- **npm**: đi kèm với Node.js

Kiểm tra phiên bản:
```bash
node --version
npm --version
```

## Cài đặt

### 1. Cài đặt dependencies

```bash
npm install
```

Lệnh này sẽ cài đặt tất cả các package cần thiết từ `package.json`.

## Chạy dự án

### Development Mode (Chế độ phát triển)

Chạy server development với Hot Module Replacement (HMR):

```bash
npm run dev
```

Sau khi chạy, mở trình duyệt và truy cập:
- **URL**: `http://localhost:5173` (hoặc port khác nếu 5173 đã được sử dụng)

Server sẽ tự động reload khi bạn thay đổi code.

### Build Production (Tạo bản build)

Tạo bản build tối ưu cho production:

```bash
npm run build
```

File build sẽ được tạo trong thư mục `dist/`.

### Preview Production Build (Xem trước bản build)

Xem trước bản build production trên local:

```bash
npm run preview
```

## Các lệnh khác

### Lint code (Kiểm tra lỗi code)

```bash
npm run lint
```

## Cấu trúc thư mục

```
my-dashboard/
├── src/
│   ├── App.jsx          # Component chính
│   ├── main.jsx         # Entry point
│   ├── index.css        # CSS chính (Tailwind.css)
│   └── ...
├── public/              # Static files
├── dist/               # Build output (sau khi chạy npm run build)
├── package.json        # Dependencies và scripts
├── vite.config.js      # Cấu hình Vite
├── tailwind.config.js  # Cấu hình Tailwind CSS
└── postcss.config.js   # Cấu hình PostCSS
```

## Troubleshooting (Xử lý lỗi)

### Lỗi: Port đã được sử dụng

Nếu port 5173 đã được sử dụng, Vite sẽ tự động chọn port khác. Kiểm tra terminal để xem port mới.

Hoặc kill process đang dùng port:
```bash
# macOS/Linux
lsof -ti:5173 | xargs kill -9

# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Lỗi: Module not found

Xóa `node_modules` và cài lại:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Lỗi: CSS không hiển thị

1. Đảm bảo đã cài đặt đầy đủ dependencies: `npm install`
2. Kiểm tra file `src/index.css` có import Tailwind: `@import "tailwindcss";`
3. Restart dev server
Nếu gặp vấn đề, kiểm tra:
1. Node.js version (cần >= 18)
2. Đã chạy `npm install` chưa
3. Port có bị conflict không
4. Console trong browser có lỗi gì không

