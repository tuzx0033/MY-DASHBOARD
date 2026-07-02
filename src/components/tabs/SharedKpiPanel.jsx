/**
 * PANEL 5 KPI DÙNG CHUNG — hiển thị ở mọi tab TRỪ Điều hành / Báo cáo lũy tiến / Ngành hàng.
 * API DMS sử dụng:
 *   • get_targer_main  (PKG_DASHBOARD) → 5 KPI: Sell-in, Sell-out, NPP active, ASO, Nhân sự (mainTargetApi)
 * (Data fetch ở Dashboard.jsx → vào panel qua DashboardContext.)
 */
import {  Package, MapPin, ShoppingCart, UserCheck,
  DollarSign, 
  Target,} from 'lucide-react';
import {  kpiData, } from '../../data/constants.js';
import { KPICard } from '../KPICard.jsx';
import SellInOutKpiPanel from '../SellInOutKpiPanel.jsx';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function SharedKpiPanel() {
  const {    mainTargetApi,} = useDashboard();

  return (
            <>
              {/* Sell-in/out chọn nhiều tháng trong tab Báo cáo lũy tiến + tab Ngành hàng (SellInOutKpiPanel). Các tab khác: 5 KPI theo tháng Điều hành — get_targer_main. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
              <KPICard
                data={{
                  label: 'SELL-IN',
                  value: mainTargetApi?.sellIn
                    ? String(mainTargetApi.sellIn.value ?? '').trim()
                    : kpiData.sellIn.value,
                  sub: mainTargetApi?.sellIn
                    ? `${String(mainTargetApi.sellIn.pct ?? '').trim()} Target`
                    : kpiData.sellIn.sub,
                  trend: mainTargetApi?.sellIn
                    ? String(mainTargetApi.sellIn.growth ?? '').trim()
                    : kpiData.sellIn.trend,
                  pos: mainTargetApi?.sellIn
                    ? !String(mainTargetApi.sellIn.growth ?? '').includes('-')
                    : kpiData.sellIn.pos,
                  pct: mainTargetApi?.sellIn
                    ? parseFloat(String(mainTargetApi.sellIn.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.sellIn.pct,
                }}
                icon={DollarSign}
                color={{ bg: 'bg-blue-100', text: 'text-blue-600', bar: 'bg-blue-500' }}
              />
                        <KPICard
                data={{
                  label: 'SELL-OUT',
                  value: mainTargetApi?.sellOut
                    ? String(mainTargetApi.sellOut.value ?? '').trim()
                    : kpiData.sellOut.value,
                  sub: mainTargetApi?.sellOut
                    ? `${String(mainTargetApi.sellOut.pct ?? '').trim()} Target`
                    : kpiData.sellOut.sub,
                  trend: mainTargetApi?.sellOut
                    ? String(mainTargetApi.sellOut.growth ?? '').trim()
                    : kpiData.sellOut.trend,
                  pos: mainTargetApi?.sellOut
                    ? !String(mainTargetApi.sellOut.growth ?? '').includes('-')
                    : kpiData.sellOut.pos,
                  pct: mainTargetApi?.sellOut
                    ? parseFloat(String(mainTargetApi.sellOut.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.sellOut.pct,
                }}
                icon={Package}
                color={{ bg: 'bg-indigo-100', text: 'text-indigo-600', bar: 'bg-indigo-500' }}
              />
              <KPICard
                data={{
                  label: 'NPP ACTIVE',
                  value: mainTargetApi?.npp
                    ? String(mainTargetApi.npp.active ?? '').trim()
                    : kpiData.activeNPP.value,
                  sub: mainTargetApi?.npp
                    ? `${String(mainTargetApi.npp.pct ?? '').trim()} Target`
                    : kpiData.activeNPP.sub,
                  trend: mainTargetApi?.npp
                    ? String(mainTargetApi.npp.pct ?? '').trim()
                    : kpiData.activeNPP.trend,
                  pos: mainTargetApi?.npp
                    ? (parseFloat(String(mainTargetApi.npp.pct ?? '').replace('%', '').replace(',', '.')) || 0) >= 80
                    : kpiData.activeNPP.pos,
                  pct: mainTargetApi?.npp
                    ? parseFloat(String(mainTargetApi.npp.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.activeNPP.pct,
                }}
                icon={MapPin}
                color={{ bg: 'bg-amber-100', text: 'text-amber-600', bar: 'bg-amber-500' }}
              />
              <KPICard
                data={{
                  label: 'ASO RATE',
                  value: mainTargetApi?.aso
                    ? String(mainTargetApi.aso.target ?? '').trim()
                    : kpiData.aso.value,
                  sub: mainTargetApi?.aso ? 'Target hệ thống' : kpiData.aso.sub,
                  trend: mainTargetApi?.aso
                    ? String(mainTargetApi.aso.target ?? '').trim()
                    : kpiData.aso.trend,
                  pos: mainTargetApi?.aso
                    ? (parseFloat(String(mainTargetApi.aso.target ?? '').replace('%', '').replace(',', '.')) || 0) >= 70
                    : kpiData.aso.pos,
                  pct: mainTargetApi?.aso
                    ? parseFloat(String(mainTargetApi.aso.target ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.aso.pct,
                }}
                icon={ShoppingCart}
                color={{ bg: 'bg-emerald-100', text: 'text-emerald-600', bar: 'bg-emerald-500' }}
              />
              <KPICard
                data={{
                  label: 'NHÂN SỰ',
                  value: mainTargetApi?.staff
                    ? String(mainTargetApi.staff.active ?? '').trim()
                    : kpiData.activeNV.value,
                  sub: mainTargetApi?.staff
                    ? `${String(mainTargetApi.staff.pct ?? '').trim()} Target`
                    : kpiData.activeNV.sub,
                  trend: mainTargetApi?.staff
                    ? String(mainTargetApi.staff.pct ?? '').trim()
                    : kpiData.activeNV.trend,
                  pos: mainTargetApi?.staff
                    ? (parseFloat(String(mainTargetApi.staff.pct ?? '').replace('%', '').replace(',', '.')) || 0) >= 80
                    : kpiData.activeNV.pos,
                  pct: mainTargetApi?.staff
                    ? parseFloat(String(mainTargetApi.staff.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.activeNV.pct,
                }}
                icon={UserCheck}
                color={{ bg: 'bg-violet-100', text: 'text-violet-600', bar: 'bg-violet-500' }}
              />
         
    
            </div>
            </>
  );
}
