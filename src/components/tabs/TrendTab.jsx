/**
 * TAB XU HƯỚNG — biểu đồ xu hướng doanh số theo quý/tháng.
 * API DMS sử dụng:
 *   • get_xuhuong_year   (PKG_DASHBOARD) → xu hướng theo quý (trendQuarterlyApi)
 *   • get_xuhuong_month  (PKG_DASHBOARD) → xu hướng theo tháng (trendMonthlyApi)
 * (Data fetch ở Dashboard.jsx → vào tab qua DashboardContext.)
 */
import {  Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Line, LabelList} from 'recharts';
import {  formatCurrencyAxis, computeNiceAxisDomain,} from '../../utils/helpers.js';
import {
  NO_DATA_LABEL,
} from '../dashboard/chartFormat.js';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function TrendTab() {
  const {    trendQuarterlyApi, 
    trendView, 
    setTrendView, 
    trendMonthlyPadded,} = useDashboard();

  return (
            <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 sm:mb-6">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-800">
                    <span className="truncate">Xu hướng doanh số (Sell-In và Sell-Out)</span>
                  </h3>
                  {/* Cũ: tiêu đề «Phân tích Tăng trưởng…» + đoạn dài về năm / bộ lọc tháng — user bỏ đoạn sau em dash, đổi title. */}
                  <p className="text-xs sm:text-sm text-slate-500">So sánh hiệu suất qua các thời kỳ.</p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg shrink-0">
                  <button onClick={() => setTrendView('Quarter')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all min-h-10 ${trendView === 'Quarter' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 active:bg-slate-200'}`}>Theo Quý</button>
                  <button onClick={() => setTrendView('Month')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all min-h-10 ${trendView === 'Month' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 active:bg-slate-200'}`}>Theo Tháng</button>
                </div>
              </div>
              <div className="h-72 sm:h-96">
                {(() => {
                  const trendChartData = (trendView === 'Quarter' ? trendQuarterlyApi : trendMonthlyPadded) || [];
                  const trendMax = trendChartData.reduce((m, d) => Math.max(m, d.sellIn || 0, d.sellOut || 0), 0);
                  const trendAxis = computeNiceAxisDomain(trendMax);
                  return trendChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={trendChartData}
                      margin={{ top: 28, right: 16, bottom: 8, left: 0 }}
                      barCategoryGap={trendView === 'Quarter' ? '25%' : '10%'}
                      barGap={2}
                    >
                      {/* Cũ: <CartesianGrid strokeDasharray="3 3" vertical={false} /> — user xoá đường kẻ ngang nét đứt */}
                      {/* interval={0} ép hiện đủ tick (Tháng 01..Tháng 12); monthly xoay -35° để 12 label "Tháng XX" không đè nhau trên mobile */}
                      <XAxis
                        dataKey="name"
                        interval={0}
                        tick={{ fontSize: 11 }}
                        angle={trendView === 'Month' ? -35 : 0}
                        textAnchor={trendView === 'Month' ? 'end' : 'middle'}
                        height={trendView === 'Month' ? 60 : 30}
                      />
                      <YAxis yAxisId="left" tickFormatter={formatCurrencyAxis} width={60} domain={trendAxis.domain} ticks={trendAxis.ticks} />
                      <Tooltip formatter={(val) => [`${(val / 1000000000).toFixed(2)} Tỷ`]} />
                      <Legend />
                      {/* barSize tăng 20→32→64 (Theo Tháng) cho cột dày gấp 2; Quarter giữ 40.
                          barCategoryGap 10% để thu hẹp khoảng trắng giữa các tháng.
                          Cũ: có <Line> "% Tăng trưởng" vàng #f59e0b + YAxis right — user bỏ đi cho chart gọn. */}
                      <Bar yAxisId="left" dataKey="sellIn" name="Sell-In" fill="#3b82f6" barSize={trendView === 'Quarter' ? 40 : 64} radius={[4, 4, 0, 0]}>
                        <LabelList
                          dataKey="sellIn"
                          position="top"
                          formatter={(v) => `${(Number(v) / 1_000_000_000).toFixed(1)} Tỷ`}
                          style={{ fontSize: 10, fontWeight: 700, fill: '#1e40af' }}
                        />
                      </Bar>
                      <Bar yAxisId="left" dataKey="sellOut" name="Sell-Out" fill="#10b981" barSize={trendView === 'Quarter' ? 40 : 64} radius={[4, 4, 0, 0]}>
                        <LabelList
                          dataKey="sellOut"
                          position="top"
                          formatter={(v) => `${(Number(v) / 1_000_000_000).toFixed(1)} Tỷ`}
                          style={{ fontSize: 10, fontWeight: 700, fill: '#065f46' }}
                        />
                      </Bar>
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">{NO_DATA_LABEL}</div>
                );
                })()}
              </div>
            </div>
  );
}
