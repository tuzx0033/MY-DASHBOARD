/**
 * TAB TỔNG QUAN — Hiệu suất Top NPP + cơ cấu ngành hàng.
 * API DMS sử dụng:
 *   • get_tongquan_top_npp    (PKG_DASHBOARD) → hiệu suất Top NPP (chart)
 *   • get_tongquan_nganhhang  (PKG_DASHBOARD) → cơ cấu ngành hàng (treemap)
 *   (5 KPI phía trên do SharedKpiPanel render — get_targer_main)
 * (Data fetch ở Dashboard.jsx → vào tab qua DashboardContext.)
 */
import {  Tooltip, ResponsiveContainer,
  Treemap} from 'recharts';
import {  Maximize2, X, } from 'lucide-react';
import {
  CategoryTreemapContent, TopNppComposedChart,
} from '../dashboard/chartHelpers.jsx';
import {
  NO_DATA_LABEL, formatThucHienTrDong, formatPctThucDat,
} from '../dashboard/chartFormat.js';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function OverviewTab() {
  const {    topNppApi, categoryApi, 
    expandedPanel, 
    closePanelFocus, 
    handleBarClick, 
    openPanelFocus,} = useDashboard();

  return (
            // grid cũ: "grid grid-cols-3 gap-6"
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* col-span cũ: "col-span-2" */}
              <div className={`lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-[28rem] ${expandedPanel === 'overview_top_npp' ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : '')}`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-700">Hiệu suất Nhà Phân Phối (Top 8)</h3>
                  <button
                    type="button"
                    onClick={() => expandedPanel === 'overview_top_npp' ? closePanelFocus() : openPanelFocus('overview_top_npp')}
                    className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                    title={expandedPanel === 'overview_top_npp' ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                  >
                    {expandedPanel === 'overview_top_npp' ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
                {Array.isArray(topNppApi) && topNppApi.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <TopNppComposedChart data={topNppApi} onBarClick={(d) => handleBarClick(d, 'NPP')} />
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[85%] flex items-center justify-center text-sm text-slate-500">{NO_DATA_LABEL}</div>
                )}
              </div>
              <div className={`bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-[28rem] flex flex-col ${expandedPanel === 'overview_category' ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : '')}`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-700">Cơ cấu Ngành hàng (%)</h3>
                  <button
                    type="button"
                    onClick={() => expandedPanel === 'overview_category' ? closePanelFocus() : openPanelFocus('overview_category')}
                    className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                    title={expandedPanel === 'overview_category' ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                  >
                    {expandedPanel === 'overview_category' ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
                {Array.isArray(categoryApi) && categoryApi.length > 0 ? (
                  <>
                    <div className="flex-1 min-h-[180px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <Treemap
                          data={categoryApi}
                          dataKey="percent"
                          nameKey="name"
                          aspectRatio={4 / 3}
                          stroke="#fff"
                          content={<CategoryTreemapContent />}
                        >
                          <Tooltip
                            formatter={(val, _name, props) => {
                              const p = props?.payload;
                              const thuc = p?.actual != null && Number(p.actual) > 0
                                ? formatThucHienTrDong(p.actual)
                                : null;
                              return [thuc ? `${thuc} (${val}%)` : `${val}%`, p?.name];
                            }}
                          />
                        </Treemap>
                      </ResponsiveContainer>
                    </div>
                    {(() => {
                      const list = categoryApi;
                      const visibleList = list;
                      return (
                        <div className="mt-4">
                          <div
                            className="flex flex-wrap justify-start gap-2 text-[9px] leading-tight max-h-40 overflow-y-auto pr-1"
                          >
                            {visibleList.map((cat, idx) => (
                              <div
                                key={cat.name || idx}
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-50 border border-slate-200 shadow-sm"
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: cat.color }}
                                />
                                <span className="font-medium text-slate-700 truncate max-w-[120px]" title={cat.name}>{cat.name}</span>
                                <span className="text-slate-400 font-semibold shrink-0">
                                  {cat.actual > 0
                                    ? `${formatThucHienTrDong(cat.actual)} (${formatPctThucDat(cat.percent)})`
                                    : formatPctThucDat(cat.percent)}
                                </span>
                              </div>
                            ))}
                          </div>
                          {/* {hasMore && (
                            <button type="button" onClick={() => setCategoryLegendExpanded((e) => !e)}>
                              Xem thêm ...
                            </button>
                          )} */}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-sm text-slate-500">{NO_DATA_LABEL}</div>
                )}
              </div>
            </div>
  );
}
