/**
 * TAB QUẢN LÝ — drill-down ASM → GS → NVBH.
 * API DMS sử dụng:
 *   • get_quanly     (<QUANLY_PKG>, p5='3')   → danh sách ASM; bấm ASM → GS theo ASM
 *   • get_quanly_nv  (<QUANLY_PKG>, p5=mã GS) → danh sách NVBH theo GS
 *   (QUANLY_PKG = DMS.PKG_TEST khi USE_PKG_TEST_QUANLY=true, ngược lại PKG_DASHBOARD)
 * (Handler gọi API: handleAsmQuanLyClick / handleGsQuanLyClick ở Dashboard.jsx.)
 */
import {  Users, 
  Activity, Briefcase, Medal,
  X, } from 'lucide-react';
import {
  QuanLyProgressBarChart,
} from '../dashboard/chartHelpers.jsx';
import {
  NO_DATA_LABEL, PERF_THUC_DAT_BAR_DEFAULT, PERF_THUC_DAT_BAR_SELECTED,
} from '../dashboard/chartFormat.js';
import { useDashboard } from '../dashboard/DashboardContext.js';
import { getUserRole } from '../../services/api.js';

export default function LeadershipTab() {
  const {    quanLyAsmList, quanLyGsList, selectedQuanLyAsm, quanLyGsLoading, quanLyNvPanel,
    selectedMonth,
    setQuanLyNvPanel,
    formatMillion1Decimal,
    handleAsmQuanLyClick, handleGsQuanLyClick,} = useDashboard();

  // Role GS chỉ quản lý trong phạm vi của mình → ẩn chart cấp khu vực (ASM).
  const isGsRole = getUserRole() === 'GS';

  return (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {!isGsRole && (
                <div className="bg-white p-3 sm:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col min-h-[22rem] h-[22rem] sm:min-h-[26rem] sm:h-[26rem]">
                  <h3 className="font-bold text-slate-700 mb-2 flex items-center gap-2 shrink-0">
                    <Medal className="w-4 h-4 text-sky-500" />Hiệu suất Sell out cấp khu vực (ASM)
                    <span className="ml-auto text-xs font-normal text-slate-400">{quanLyAsmList.length} ASM</span>
                  </h3>
                  <p className="text-xs text-slate-500 mb-2 shrink-0">Bấm cột ASM để xem GS thuộc khu vực.</p>
                  {quanLyAsmList.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                      {NO_DATA_LABEL}
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0">
                      <QuanLyProgressBarChart
                        key={`quanly-asm-sellout-${selectedMonth}`}
                        data={quanLyAsmList}
                        tooltipLevel="ASM"
                        tooltipHint="Bấm để xem GSBH"
                        onBarClick={handleAsmQuanLyClick}
                        getCellFill={(entry) =>
                          selectedQuanLyAsm?.code === entry.code
                            ? PERF_THUC_DAT_BAR_SELECTED
                            : PERF_THUC_DAT_BAR_DEFAULT
                          // Cũ: chọn → #0284c7, mặc định #0ea5e9 — gần tông nhau; legend lệch màu cột.
                        }
                      />
                    </div>
                  )}
                </div>
                )}
                <div className={`bg-white p-3 sm:p-5 rounded-xl border shadow-sm flex flex-col min-h-[22rem] h-[22rem] sm:min-h-[26rem] sm:h-[26rem] transition-all ${selectedQuanLyAsm ? 'border-slate-200' : 'border-slate-100'} ${isGsRole ? 'lg:col-span-2' : ''}`}>
                  <h3 className="font-bold text-slate-700 mb-2 flex items-center gap-2 shrink-0">
                    <Briefcase className="w-4 h-4 text-emerald-500" />
                    <span className="truncate">
                      Hiệu suất Sell out GSBH
                      {selectedQuanLyAsm && (
                        <> - (ASM {selectedQuanLyAsm.name})</>
                      )}
                    </span>
                    <span className="ml-auto text-xs font-normal text-slate-400 shrink-0">{quanLyGsList.length} GS</span>
                  </h3>
                  {quanLyGsLoading ? (
                    <div className="flex flex-1 items-center justify-center text-sm text-slate-400 gap-2">
                      <Activity className="w-4 h-4 animate-spin" /> Đang tải GS…
                    </div>
                  ) : quanLyGsList.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center text-sm text-slate-400 text-center px-4">
                      {selectedQuanLyAsm
                        ? `Không có GS nào thuộc ${selectedQuanLyAsm.name}.`
                        : isGsRole
                          ? NO_DATA_LABEL
                          : 'Bấm vào 1 cột ASM bên trái để xem danh sách GS.'}
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0">
                      <QuanLyProgressBarChart
                        key={`quanly-gs-sellout-${selectedMonth}-${selectedQuanLyAsm?.code ?? 'none'}`}
                        data={quanLyGsList}
                        tooltipLevel="GS"
                        tooltipHint="Bấm để xem NVBH"
                        onBarClick={handleGsQuanLyClick}
                        getCellFill={(entry) =>
                          quanLyNvPanel?.qlCode === entry.code
                            ? PERF_THUC_DAT_BAR_SELECTED
                            : PERF_THUC_DAT_BAR_DEFAULT
                          // Cũ: chọn → #0284c7, mặc định #0ea5e9
                        }
                      />
                    </div>
                  )}
                </div>
              </div>

              {quanLyNvPanel && (
                <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
                  {/* Header */}
                  <div className="px-5 py-3 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-amber-900 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Hiệu suất Sell out NVBH - <span className="text-indigo-700">GSBH {quanLyNvPanel.qlName}</span>
                        <span className="text-xs font-normal text-amber-600">({quanLyNvPanel.qlCode})</span>
                      </h3>
                      {!quanLyNvPanel.loading && (
                        <p className="text-xs text-amber-700 mt-0.5">{quanLyNvPanel.nvList.length} nhân viên</p>
                      )}
                    </div>
                    <button
                      onClick={() => setQuanLyNvPanel(null)}
                      className="p-1.5 rounded-full hover:bg-amber-100 text-amber-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Loading */}
                  {quanLyNvPanel.loading && (
                    <div className="flex items-center justify-center py-12 text-slate-400 text-sm gap-2">
                      <Activity className="w-4 h-4 animate-spin" /> Đang tải danh sách NVBH...
                    </div>
                  )}

                  {/* Table */}
                  {!quanLyNvPanel.loading && quanLyNvPanel.nvList.length === 0 && (
                    <div className="flex items-center justify-center py-12 text-slate-400 text-sm">
                      Không có dữ liệu nhân viên cho quản lý này.
                    </div>
                  )}

                  {!quanLyNvPanel.loading && quanLyNvPanel.nvList.length > 0 && (() => {
                    // Schema: [NVCODE, NVNAME, CHITIEU, THUCHIEN, PHANTRAM]; cột 5–6 tùy PKG (ASO%, Viếng thăm).
                    // Status derive từ progressPct (api.js).
                    const statusBadgeClass = (status) => {
                      switch (status) {
                        case 'Excellent': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
                        case 'Good':      return 'bg-blue-100 text-blue-700 border-blue-200';
                        case 'Warning':   return 'bg-orange-100 text-orange-700 border-orange-200';
                        case 'Critical':  return 'bg-rose-100 text-rose-700 border-rose-200';
                        default:          return 'bg-slate-100 text-slate-600 border-slate-200'; // Chưa có chỉ tiêu
                      }
                    };
                    const progressBarClass = (pct) =>
                      pct >= 90 ? 'bg-emerald-500' : pct >= 70 ? 'bg-blue-500' : pct >= 50 ? 'bg-orange-400' : 'bg-rose-500';
                    const progressTextClass = (pct) =>
                      pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-blue-600' : pct >= 50 ? 'text-orange-500' : 'text-rose-600';
                    const total = quanLyNvPanel.nvList.total;
                    const showExtraNvCols = quanLyNvPanel.nvList.some(
                      (nv) =>
                        (nv.asoPct != null && nv.asoPct !== '') ||
                        (nv.visits != null && nv.visits !== '')
                    );
                    return (
                      <>
                        {/* Mobile (<md): thẻ từng NVBH — không cần scroll ngang; API mới 5 cột (+ total). Nếu sau này có ASO/Viếng thăm → hiện khi có dữ liệu. */}
                        <div className="md:hidden px-3 py-3 space-y-3 max-h-[min(72vh,560px)] overflow-y-auto overscroll-y-contain touch-pan-y">
                          {quanLyNvPanel.nvList.map((nv, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                            >
                              <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-100 flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-slate-900 text-sm leading-snug">{nv.nvName}</div>
                                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">{nv.nvCode}</div>
                                </div>
                                <span
                                  className={`inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold border shrink-0 ${statusBadgeClass(nv.status)}`}
                                >
                                  {nv.status}
                                </span>
                              </div>
                              <dl className="divide-y divide-slate-100 text-xs">
                                <div className="flex justify-between gap-3 px-3 py-2">
                                  <dt className="text-slate-500 shrink-0">Chỉ tiêu (tr)</dt>
                                  <dd className="font-semibold text-slate-800 tabular-nums text-right">
                                    {formatMillion1Decimal(nv.target)}
                                  </dd>
                                </div>
                                <div className="flex justify-between gap-3 px-3 py-2">
                                  <dt className="text-slate-500 shrink-0">Thực hiện (tr)</dt>
                                  <dd className="font-bold text-slate-900 tabular-nums text-right">
                                    {formatMillion1Decimal(nv.actual)}
                                  </dd>
                                </div>
                                {(showExtraNvCols || (nv.asoPct != null && nv.asoPct !== '') || (nv.visits != null && nv.visits !== '')) ? (
                                  <>
                                    {(showExtraNvCols || (nv.asoPct != null && nv.asoPct !== '')) ? (
                                      <div className="flex justify-between gap-3 px-3 py-2">
                                        <dt className="text-slate-500 shrink-0">ASO%</dt>
                                        <dd className="font-semibold text-slate-800 tabular-nums text-right">
                                          {nv.asoPct != null && nv.asoPct !== '' ? nv.asoPct : '—'}
                                        </dd>
                                      </div>
                                    ) : null}
                                    {(showExtraNvCols || (nv.visits != null && nv.visits !== '')) ? (
                                      <div className="flex justify-between gap-3 px-3 py-2">
                                        <dt className="text-slate-500 shrink-0">Viếng thăm</dt>
                                        <dd className="font-semibold text-slate-800 tabular-nums text-right">
                                          {nv.visits != null && nv.visits !== '' ? nv.visits : '—'}
                                        </dd>
                                      </div>
                                    ) : null}
                                  </>
                                ) : null}
                                <div className="px-3 py-2.5 bg-slate-50/80">
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <dt className="text-slate-600 font-bold">% Đạt</dt>
                                    <dd className={`text-sm font-bold tabular-nums ${progressTextClass(nv.progressPct)}`}>
                                      {nv.progressPct}%
                                    </dd>
                                  </div>
                                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${progressBarClass(nv.progressPct)}`}
                                      style={{ width: `${Math.min(nv.progressPct, 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </dl>
                            </div>
                          ))}
                          {total && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/90 shadow-sm p-3 sticky bottom-0">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-amber-950 text-sm uppercase tracking-wide">Tổng cộng</span>
                                <span className={`text-sm font-bold ${progressTextClass(total.progressPct)}`}>
                                  {total.progressPct}%
                                </span>
                              </div>
                              <div className="flex justify-between text-xs gap-2">
                                <span className="text-amber-900">
                                  CT: <b className="tabular-nums">{formatMillion1Decimal(total.target)}</b> tr
                                </span>
                                <span className="text-amber-900">
                                  TH: <b className="tabular-nums">{formatMillion1Decimal(total.actual)}</b> tr
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                        {/* Tablet/Desktop (≥md): table */}
                        <div className="hidden md:block scroll-hint-x overflow-x-auto overflow-y-auto max-h-[420px]">
                          <table className="w-full text-sm text-left min-w-[560px]">
                            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[11px] tracking-wider sticky top-0 z-10">
                              <tr>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3">Mã NV</th>
                                <th className="px-4 py-3">Tên nhân viên</th>
                                <th className="px-4 py-3 text-right">Chỉ tiêu</th>
                                <th className="px-4 py-3 text-right">Thực hiện</th>
                                <th className="px-4 py-3 text-center">% Đạt</th>
                                {showExtraNvCols ? (
                                  <>
                                    <th className="px-4 py-3 text-center">ASO%</th>
                                    <th className="px-4 py-3 text-right">Viếng thăm</th>
                                  </>
                                ) : null}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {quanLyNvPanel.nvList.map((nv, idx) => (
                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-4 py-2.5">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadgeClass(nv.status)}`}>{nv.status}</span>
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-slate-500 font-mono">{nv.nvCode}</td>
                                  <td className="px-4 py-2.5 font-semibold text-slate-800">{nv.nvName}</td>
                                  <td className="px-4 py-2.5 text-right text-slate-600 text-xs">{formatMillion1Decimal(nv.target)}</td>
                                  <td className="px-4 py-2.5 text-right font-bold text-slate-800 text-xs">{formatMillion1Decimal(nv.actual)}</td>
                                  <td className="px-4 py-2.5">
                                    <div className="flex items-center gap-1.5 justify-center">
                                      <div className="w-14 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                        <div className={`h-full rounded-full ${progressBarClass(nv.progressPct)}`} style={{ width: `${Math.min(nv.progressPct, 100)}%` }} />
                                      </div>
                                      <span className={`text-xs font-bold w-12 text-right ${progressTextClass(nv.progressPct)}`}>{nv.progressPct}%</span>
                                    </div>
                                  </td>
                                  {showExtraNvCols ? (
                                    <>
                                      <td className="px-4 py-2.5 text-center text-xs text-slate-600 tabular-nums">
                                        {nv.asoPct != null && nv.asoPct !== '' ? nv.asoPct : '—'}
                                      </td>
                                      <td className="px-4 py-2.5 text-right text-xs text-slate-600 tabular-nums">
                                        {nv.visits != null && nv.visits !== '' ? nv.visits : '—'}
                                      </td>
                                    </>
                                  ) : null}
                                </tr>
                              ))}
                            </tbody>
                            {total && (
                              <tfoot className="bg-amber-50 sticky bottom-0 z-10">
                                <tr className="font-bold text-amber-900">
                                  <td className="px-4 py-2.5 text-[11px] uppercase" colSpan={3}>Tổng cộng ({quanLyNvPanel.nvList.length} nhân viên)</td>
                                  <td className="px-4 py-2.5 text-right text-xs">{formatMillion1Decimal(total.target)}</td>
                                  <td className="px-4 py-2.5 text-right text-xs">{formatMillion1Decimal(total.actual)}</td>
                                  <td className="px-4 py-2.5 text-center text-xs">
                                    <div className="flex items-center gap-1.5 justify-center">
                                      <div className="w-14 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                        <div className={`h-full rounded-full ${progressBarClass(total.progressPct)}`} style={{ width: `${Math.min(total.progressPct, 100)}%` }} />
                                      </div>
                                      <span className={`text-xs font-bold w-12 text-right ${progressTextClass(total.progressPct)}`}>{total.progressPct}%</span>
                                    </div>
                                  </td>
                                  {showExtraNvCols ? (
                                    <>
                                      <td className="px-4 py-2.5 text-center text-xs text-slate-400">—</td>
                                      <td className="px-4 py-2.5 text-right text-xs text-slate-400">—</td>
                                    </>
                                  ) : null}
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
  );
}
