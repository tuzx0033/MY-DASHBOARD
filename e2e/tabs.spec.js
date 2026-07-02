import { test, expect } from '@playwright/test';

/**
 * Smoke test 9 tab: mở từng tab qua sidebar, khẳng định nội dung đặc trưng render
 * và KHÔNG có uncaught exception (lazy chunk lỗi, undefined component, v.v.).
 * Lỗi network/API bị bỏ qua có chủ đích — backend DMS không có ở môi trường test,
 * các tab phải tự hiển thị empty state thay vì crash.
 */

// [tiêu đề nút sidebar, text đặc trưng phải thấy trong tab]
const TABS = [
  ['Báo cáo lũy tiến', /SELL-IN|SELL-OUT|Sell/i],
  ['Điều hành (3 Phút)', /Điều hành|KẾT LUẬN|Chỉ tiêu/i],
  ['Đội ngũ NVBH', /NVBH/i],
  [/^Cảnh báo/, /Cảnh báo/i],
  ['Tổng quan', /Tổng quan|NPP|Không có dữ liệu/i],
  ['Xu hướng', /Xu hướng|Sell/i],
  ['Quản lý', /ASM|Quản lý|Không có dữ liệu/i],
  ['Ngành hàng', /Ngành hàng|SELL|Không có dữ liệu/i],
  ['Độ phủ', /Độ phủ/i],
];

test('shell dashboard render + điều hướng đủ 9 tab không crash', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('/');
  // Mặc định mở tab Điều hành (sidebar desktop mặc định thu gọn — chỉ icon, label lg:hidden)
  await expect(page.locator('h2')).toContainText('Điều hành');

  for (const [buttonTitle, expectedText] of TABS) {
    await page.getByRole('button', { name: buttonTitle }).click();
    // Đợi nội dung tab (lazy chunk tải xong). Scope vào <main> — tránh khớp nhầm
    // label trong sidebar (bị lg:hidden khi thu gọn nhưng vẫn nằm trong DOM).
    await expect(page.locator('main').getByText(expectedText).first()).toBeVisible({ timeout: 10_000 });
  }

  expect(pageErrors, `Uncaught exception khi điều hướng tab:\n${pageErrors.join('\n')}`).toEqual([]);
});

test('sidebar thu gọn / mở rộng hoạt động', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /Mở rộng menu|Thu gọn menu/ });
  await expect(toggle).toBeVisible();
  await toggle.click(); // mặc định collapsed → mở rộng
  await expect(page.getByRole('button', { name: 'Thu gọn menu' })).toBeVisible();
});

test('mobile: drawer sidebar mở qua hamburger, đóng qua overlay', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await expect(page.getByText('DMS BI')).toBeVisible();
  // Drawer (300px) che nút hamburger bên dưới → người dùng đóng bằng cách chạm overlay tối.
  // Drawer đóng bằng translate-x (vẫn trong DOM, ngoài viewport) → assert overlay biến mất.
  const overlay = page.locator('div.fixed.inset-0.z-20');
  await expect(overlay).toBeVisible();
  await page.mouse.click(350, 400);
  await expect(overlay).toBeHidden();
});
