/**
 * TAB CẢNH BÁO — danh sách cảnh báo NPP/NVBH dạng card.
 * API DMS sử dụng:
 *   • get_canhbao             (PKG_DASHBOARD) → danh sách cảnh báo
 *   • get_canhbao_detail_npp  (PKG_DASHBOARD) → chi tiết khi bấm cảnh báo NPP
 *   • get_canhbao_detail_nv   (PKG_DASHBOARD) → chi tiết khi bấm cảnh báo NVBH
 *   • get_canhbao_detail_all  (PKG_DASHBOARD) → các cảnh báo chi tiết kèm theo
 * (Handler gọi API: handleAlertDetailClick ở Dashboard.jsx.)
 */
import {  Users, Package, 
  TrendingUp, AlertOctagon, 
  Lock, X, } from 'lucide-react';
import { AlertBadge } from '../AlertBadge.jsx';
import { CallButton } from '../CallButton.jsx';
import {
  NO_DATA_LABEL,
} from '../dashboard/chartFormat.js';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function AlertsTab() {
  const {    alertsForCards, 
    handleAlertDetailClick, } = useDashboard();

  return (
            <div className="space-y-6">
              <div className="bg-rose-50 border border-rose-200 p-6 rounded-xl flex items-start gap-4">
                <div className="p-3 bg-rose-100 rounded-full text-rose-600"><AlertOctagon className="w-8 h-8" /></div>
                <div>
                  <h3 className="text-xl font-bold text-rose-800 mb-1">Trung tâm Cảnh báo Rủi ro</h3>
                  <p className="text-rose-700 text-sm">
                    {alertsForCards.length > 0
                      ? `Phát hiện ${alertsForCards.length} vấn đề cần xử lý ngay liên quan đến Tồn kho, Doanh số và Nhân sự.`
                      : 'Dữ liệu cảnh báo theo tháng đang chọn.'}
                  </p>
                </div>
              </div>

              {alertsForCards.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center p-12 text-center min-h-[320px]">
                  <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                    <Lock className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-700 mb-2">Không có dữ liệu</h3>
                  <p className="text-sm text-slate-500">{NO_DATA_LABEL}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {alertsForCards.map((alert, index) => (
                    <div key={index} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${alert.level === 'critical' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                          {alert.type === 'inventory' ? <Package className="w-5 h-5" /> : alert.type === 'sales' ? <TrendingUp className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <AlertBadge type={alert.type} />
                            <span className="text-xs font-bold text-slate-400 uppercase">{alert.level === 'critical' ? 'Nghiêm trọng' : 'Cảnh báo'}</span>
                          </div>
                          <div className="text-sm font-bold text-slate-800">{alert.message}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAlertDetailClick(alert)}
                          className="text-sm font-bold text-slate-600 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors border border-slate-200">
                          Chi tiết
                        </button>
                        {alert.id ? (
                          <CallButton phone={alert.id} label="Xử lý ngay" className="bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200" />
                        ) : (
                          <span className="text-xs font-medium text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">không có SĐT</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
  );
}
