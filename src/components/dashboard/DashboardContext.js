import { createContext, useContext } from 'react';

// Chia sẻ toàn bộ state/handler của Dashboard cho các tab con
// (tránh kéo hàng trăm props qua từng tab).
export const DashboardContext = createContext(null);

export const useDashboard = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard phải dùng bên trong <DashboardContext.Provider>');
  return ctx;
};
