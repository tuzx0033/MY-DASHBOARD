import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient dùng chung cho toàn app.
 * Mặc định phù hợp dashboard đọc-nhiều (không phải app realtime):
 *  - staleTime 5 phút: đổi tab / quay lại tháng đã xem → dùng cache, không gọi lại API.
 *  - gcTime 30 phút: giữ cache lâu để điều hướng qua lại mượt.
 *  - refetchOnWindowFocus false: tránh refetch bất ngờ khi người dùng chuyển cửa sổ.
 *  - retry 1: DMS thỉnh thoảng chập chờn, thử lại 1 lần rồi mới báo lỗi.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
