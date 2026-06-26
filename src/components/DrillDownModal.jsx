import { AlertTriangle, Crown, X, Package, Users, ThumbsDown, ThumbsUp, AlertCircle, MessageCircle } from 'lucide-react';
import { CallButton } from './CallButton.jsx';

export const DrillDownModal = ({ isOpen, onClose, title, data, type }) => {
  if (!isOpen || !data) return null;
  const isGood = (data.progress || 0) >= 80;
  const passedStaff = data.subordinates ? data.subordinates.filter(s => s.progress >= 80) : [];
  const failedStaff = data.subordinates ? data.subordinates.filter(s => s.progress < 80) : [];
  
  const allIssues = [];
  if (data.issue) allIssues.push(data.issue);
  if (data.issues && Array.isArray(data.issues)) allIssues.push(...data.issues);
  const isNPP = type === 'NPP';
  const detailAlerts = Array.isArray(data.detailAlerts) ? data.detailAlerts : [];
  const detailAlertsFiltered = detailAlerts.filter((a) => (a.strStatus || '').trim() && (a.strStatus || '').trim() !== '0%');

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="modal-mobile-full bg-white w-full max-w-2xl sm:rounded-2xl shadow-2xl flex flex-col h-full sm:h-auto sm:max-h-[90vh] animate-in zoom-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`p-4 sm:p-5 text-white flex justify-between items-center safe-top ${isGood ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-rose-500 to-orange-600'}`}>
           <div className="min-w-0 flex-1 pr-3">
             <div className="text-xs font-bold opacity-90 uppercase flex items-center gap-1">
               {isGood ? <Crown className="w-3 h-3 shrink-0" /> : <AlertTriangle className="w-3 h-3 shrink-0" />} <span className="truncate">{type === 'NPP' ? 'Nhà Phân Phối' : 'Thông Tin Chi Tiết'}</span>
             </div>
             <h3 className="text-lg sm:text-xl font-bold truncate">{data.name}</h3>
           </div>
           <button onClick={onClose} aria-label="Đóng" className="inline-flex items-center justify-center w-10 h-10 bg-white/20 rounded-full hover:bg-white/30 active:bg-white/40 shrink-0"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto touch-scroll bg-slate-50 flex-1 space-y-5 sm:space-y-6 safe-bottom">
           {/* Quick Stats Grid */}
           <div className="grid grid-cols-3 gap-2 sm:gap-3">
             <div className="bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 text-center shadow-sm">
               <div className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase">Mục tiêu</div>
               <div className="text-base sm:text-lg font-bold text-slate-800">{data.target || 0} Tr</div>
             </div>
             <div className="bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 text-center shadow-sm">
               <div className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase">Thực đạt</div>
               <div className={`text-base sm:text-lg font-bold ${isGood ? 'text-emerald-600' : 'text-rose-600'}`}>{data.actual || (data.sales || 0)} Tr</div>
             </div>
             <div className="bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 text-center shadow-sm">
               <div className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase">Tiến độ</div>
               <div className={`text-base sm:text-lg font-bold ${isGood ? 'text-emerald-600' : 'text-rose-600'}`}>{data.progress || 0}%</div>
             </div>
           </div>

           {/* Call Actions for Main Entity — buttons tap-friendly 44px+ */}
           <div className="flex gap-2 sm:gap-3">
              <CallButton phone={data.phone} label={`Gọi ${type === 'NPP' ? 'NPP' : 'Nhân Sự'}`} className="flex-1 min-h-11 bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 active:bg-emerald-100" />
              <button className="flex-1 min-h-11 py-2 bg-white border border-slate-200 rounded-lg shadow-sm font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 active:bg-blue-50 flex items-center justify-center gap-2">
                 <MessageCircle className="w-4 h-4" /> Zalo
              </button>
           </div>

           {/* Cảnh báo trong chi tiết (từ get_canhbao_detail_all) – banner đỏ */}
           {detailAlertsFiltered.length > 0 && (
             <div className="space-y-2">
               {detailAlertsFiltered.map((item, idx) => (
                 <div key={idx} className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-rose-700">
                   <div className="flex-shrink-0 w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center">
                     <AlertCircle className="w-4 h-4 text-rose-600" />
                   </div>
                   <span className="font-bold text-sm">
                     {item.strStatus.trim()}
                     {item.phanTram != null && item.phanTram > 0 && item.phanTram < 100 && ` (${item.phanTram}%)`}
                     {item.phanTram != null && item.phanTram >= 100 && ` (${item.phanTram} ngày)`}
                   </span>
                 </div>
               ))}
             </div>
           )}

           {/* NPP Inventory Specifics */}
           {isNPP && (
             <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2"><Package className="w-4 h-4 text-blue-500"/> Tình trạng Kho & Cảnh báo</h4>
                <div className="grid grid-cols-2 gap-4">
                   <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <span className="text-sm text-slate-500">Giá trị tồn</span>
                      <span className="font-bold text-slate-800">{data.stockVal || 0} Tr</span>
                   </div>
                   <div className={`flex items-center justify-between p-3 rounded-lg ${(data.stockDays > 45 || data.stockDays < 15) ? 'bg-orange-50 text-orange-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      <span className="text-sm">Số ngày tồn</span>
                      <span className="font-bold">{data.stockDays || 0} Ngày</span>
                   </div>
                </div>
                {allIssues.length > 0 && (
                  <div className="mt-3 space-y-2">
                     {allIssues.map((iss, i) => (
                       <div key={i} className="flex items-center gap-2 text-xs font-bold text-rose-600 bg-rose-50 p-2 rounded border border-rose-100">
                         <AlertCircle className="w-3 h-3" /> {iss}
                       </div>
                     ))}
                  </div>
                )}
             </div>
           )}

           {/* SUP Staff List (Detailed) - Only show if subordinates exist */}
           {!isNPP && data.subordinates && data.subordinates.length > 0 && (
             <div className="space-y-4">
               <div className="flex items-center justify-between">
                 <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2"><Users className="w-4 h-4" /> Chi tiết Nhân viên ({data.subordinates.length})</h4>
                 <div className="text-xs text-slate-400 italic">MCP: 26 công/tháng</div>
               </div>
               
               {failedStaff.length > 0 && (
                 <div className="bg-white rounded-xl border border-rose-200 overflow-hidden shadow-sm">
                   <div className="bg-rose-50 px-4 py-2 border-b border-rose-100 flex items-center justify-between">
                     <span className="text-sm font-bold text-rose-700 flex items-center gap-2"><ThumbsDown className="w-4 h-4" /> Cần cải thiện ({failedStaff.length})</span>
                   </div>
                   <div className="divide-y divide-rose-50">
                     {failedStaff.map((sub, idx) => (
                       <div key={idx} className="p-3 hover:bg-rose-50/30 transition-colors">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                {sub.name}
                                {sub.issue && <span className="text-[10px] bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded border border-rose-200">{sub.issue}</span>}
                              </div>
                              <div className="text-xs text-slate-400">DS: {sub.sales}/{sub.target} Tr</div>
                            </div>
                            <div className="text-right flex flex-col items-end gap-1">
                              <div className="text-sm font-bold text-rose-600">{sub.progress}%</div>
                              <CallButton phone={sub.phone} label="Gọi" className="text-[10px] py-1 px-2 bg-white border border-blue-200 text-blue-600 hover:bg-blue-50" />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-[10px] bg-white/50 p-1.5 rounded">
                             <div className="flex flex-col items-center">
                               <span className="text-slate-400">Viếng thăm</span>
                               <span className={`font-bold ${(sub.visits || 0) < 20 ? 'text-rose-500' : 'text-slate-700'}`}>{sub.visits || 0}/{sub.mcp || 26}</span>
                             </div>
                             <div className="flex flex-col items-center border-l border-r border-slate-200">
                               <span className="text-slate-400">Đơn hàng</span>
                               <span className="font-bold text-slate-700">{sub.orders || 0}</span>
                             </div>
                             <div className="flex flex-col items-center">
                               <span className="text-slate-400">ASO</span>
                               <span className={`font-bold ${(sub.aso || 0) < 50 ? 'text-rose-500' : 'text-slate-700'}`}>{sub.aso || 0}%</span>
                             </div>
                          </div>
                       </div>
                     ))}
                   </div>
                 </div>
               )}

               {passedStaff.length > 0 && (
                 <div className="bg-white rounded-xl border border-emerald-200 overflow-hidden shadow-sm">
                   <div className="bg-emerald-50 px-4 py-2 border-b border-emerald-100 flex items-center justify-between">
                     <span className="text-sm font-bold text-emerald-700 flex items-center gap-2"><ThumbsUp className="w-4 h-4" /> Đạt chỉ tiêu ({passedStaff.length})</span>
                   </div>
                   <div className="divide-y divide-emerald-50">
                     {passedStaff.map((sub, idx) => (
                       <div key={idx} className="p-3 hover:bg-emerald-50/30 transition-colors">
                          <div className="flex justify-between items-center mb-1">
                            <div>
                              <div className="text-sm font-bold text-slate-800">{sub.name}</div>
                              <div className="text-xs text-slate-400">DS: {sub.sales}/{sub.target} Tr</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-sm font-bold text-emerald-600">{sub.progress}%</div>
                              <CallButton phone={sub.phone} label="Gọi" className="text-[10px] py-1 px-2 bg-white border border-blue-200 text-blue-600 hover:bg-blue-50" />
                            </div>
                          </div>
                          <div className="flex gap-4 text-[10px] text-slate-500 mt-1">
                             <span>Viếng thăm: <b>{sub.visits}/{sub.mcp}</b></span>
                             <span>ASO: <b>{sub.aso}%</b></span>
                          </div>
                       </div>
                     ))}
                   </div>
                 </div>
               )}
             </div>
           )}
           
           {/* Fallback for Staff/Single Entity without subordinates */}
        </div>
      </div>
    </div>
  );
};

