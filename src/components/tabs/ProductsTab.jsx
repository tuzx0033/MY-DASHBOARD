/**
 * TAB NGÀNH HÀNG — KPI Sell-in/out chọn nhiều tháng + cơ cấu ngành hàng gộp.
 * API DMS sử dụng:
 *   • get_tongquan_nganhhang  (PKG_TEST) → cơ cấu ngành hàng chi tiết theo NPP/tháng (categoryProductsApi)
 *   (KPI Sell-in/out nhiều tháng: SellInOutKpiPanel — có bộ chọn tháng riêng)
 * (Data fetch ở Dashboard.jsx → vào tab qua DashboardContext.)
 */
import {  Lock, } from 'lucide-react';
import SellInOutKpiPanel from '../SellInOutKpiPanel.jsx';
import ShopTreeSelect from '../ShopTreeSelect.jsx';
import {
  CategoryHorizontalBarChart,
} from '../dashboard/chartHelpers.jsx';
import {
  NO_DATA_LABEL,
} from '../dashboard/chartFormat.js';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function ProductsTab() {
  const {    productsMonths, categoryProductsApi, 
    selectedShopNode, 
    setProductsMonths, 
    setSelectedShopNode, } = useDashboard();

  return (
            <div className="space-y-4">
              {/* Bộ chọn nhiều tháng + bộ lọc ĐƠN VỊ (chung hàng, bên phải) + 2 thẻ SELL-IN/SELL-OUT */}
              <SellInOutKpiPanel
                months={productsMonths}
                onMonthsChange={setProductsMonths}
                shopCode={selectedShopNode?.shopCode || ''}
                filterSlot={
                  <ShopTreeSelect
                    value={selectedShopNode}
                    onChange={setSelectedShopNode}
                  />
                }
              />

              {/* Fallback khi chưa có dữ liệu API */}
              {(!categoryProductsApi || categoryProductsApi.length === 0) ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center p-12 text-center min-h-[320px]">
                  <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                    <Lock className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-700 mb-2">Không có dữ liệu</h3>
                  <p className="text-sm text-slate-500">{NO_DATA_LABEL}</p>
                </div>
              ) : (
                <CategoryHorizontalBarChart data={categoryProductsApi} />
              )}
            </div>
  );
}
