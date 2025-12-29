import { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, Scatter, ScatterChart, ReferenceLine, ComposedChart, Line
} from 'recharts';
import { 
  AlertTriangle, Users, Package, MapPin, 
  Activity, DollarSign, Layers, Briefcase, 
  ShoppingCart, UserCheck, Crown, Medal, 
  ChevronRight, TrendingUp, AlertOctagon,
  Filter, ArrowDownRight, LayoutGrid, Globe
} from 'lucide-react';
import { 
  trendDataQuarterly, trendDataMonthly, categoryData, distributorData, 
  managementHierarchy, kpiData 
} from '../data/constants.js';
import { generateAlerts, getAllStaff, formatCurrencyAxis } from '../utils/helpers.js';
import { AlertBadge } from './AlertBadge.jsx';
import { CallButton } from './CallButton.jsx';
import { KPICard } from './KPICard.jsx';
import { DrillDownModal } from './DrillDownModal.jsx';

const allAlerts = generateAlerts();
const allStaffList = getAllStaff();

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('staff_matrix');
  const [selectedRSM, setSelectedRSM] = useState(null);
  const [selectedASM, setSelectedASM] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [modalType, setModalType] = useState('');
  const [trendView, setTrendView] = useState('Quarter');

  const currentASMData = selectedRSM ? selectedRSM.subordinates : [];
  const currentSUPData = selectedASM ? selectedASM.subordinates : [];

  const handleBarClick = (data, type) => {
    if (!data || !data.activePayload) return;
    const payload = data.activePayload[0].payload;
    if (type === 'RSM') { setSelectedRSM(payload); setSelectedASM(null); }
    else if (type === 'ASM') { setSelectedASM(payload); }
    else if (type === 'SUP' || type === 'NPP') { setModalData(payload); setModalType(type); }
  };

  return (
    <div className="flex h-screen w-full bg-[#f1f5f9] font-sans text-slate-800 overflow-hidden">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 z-20">
        <div className="h-16 flex items-center px-6 border-b border-slate-100">
           <div className="bg-blue-600 p-1.5 rounded-lg mr-3"><Activity className="w-5 h-5 text-white" /></div>
           <span className="font-extrabold text-lg text-slate-800">DMS PRO</span>
        </div>
        <div className="p-4 space-y-1">
          <button onClick={() => setActiveTab('staff_matrix')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'staff_matrix' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><LayoutGrid className="w-5 h-5" /> Đội ngũ NVBH (Matrix)</button>
          <button onClick={() => setActiveTab('alerts')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'alerts' ? 'bg-rose-50 text-rose-700' : 'text-slate-500 hover:bg-slate-50'}`}><AlertOctagon className="w-5 h-5" /> Cảnh báo ({allAlerts.length})</button>
          <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'overview' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}><Layers className="w-5 h-5" /> Tổng quan</button>
          <button onClick={() => setActiveTab('trend')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'trend' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}><TrendingUp className="w-5 h-5" /> Xu hướng</button>
          <button onClick={() => setActiveTab('leadership')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'leadership' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}><Crown className="w-5 h-5" /> Quản lý</button>
          <button onClick={() => setActiveTab('products')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'products' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}><Package className="w-5 h-5" /> Ngành hàng</button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
           <h2 className="text-lg font-bold text-slate-800">Dashboard Quản trị</h2>
           <div className="flex items-center gap-3"><span className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-full">Quý 4/2025</span></div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
           <div className="grid grid-cols-5 gap-4">
             <KPICard data={kpiData.sellIn} icon={DollarSign} color={{bg:'bg-blue-100', text:'text-blue-600', bar:'bg-blue-500'}} />
             <KPICard data={kpiData.sellOut} icon={Package} color={{bg:'bg-indigo-100', text:'text-indigo-600', bar:'bg-indigo-500'}} />
             <KPICard data={kpiData.activeNPP} icon={MapPin} color={{bg:'bg-teal-100', text:'text-teal-600', bar:'bg-teal-500'}} />
             <KPICard data={kpiData.aso} icon={ShoppingCart} color={{bg:'bg-orange-100', text:'text-orange-600', bar:'bg-orange-500'}} />
             <KPICard data={kpiData.activeNV} icon={UserCheck} color={{bg:'bg-purple-100', text:'text-purple-600', bar:'bg-purple-500'}} />
           </div>

           {/* STAFF MATRIX TAB */}
           {activeTab === 'staff_matrix' && (
             <div className="space-y-6">
               <div className="flex gap-6">
                  <div className="flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                     <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-indigo-600"/> Ma trận Năng lực NVBH (Scatter)</h3>
                     <p className="text-sm text-slate-500 mb-6">Trục X: % Đạt chỉ tiêu | Trục Y: Doanh số thực đạt (Tr)</p>
                     <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" dataKey="progress" name="% Đạt" unit="%" domain={[0, 120]} />
                            <YAxis type="number" dataKey="sales" name="Doanh số" unit=" Tr" />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const d = payload[0].payload;
                                  return (
                                    <div className="bg-white p-2 border border-slate-200 shadow-lg rounded text-xs">
                                      <p className="font-bold">{d.name}</p>
                                      <p>DS: {d.sales} Tr ({d.progress}%)</p>
                                      <p className="italic text-slate-500">{d.supName}</p>
                                    </div>
                                  );
                                }
                                return null;
                            }} />
                            <ReferenceLine x={80} stroke="#10b981" strokeDasharray="3 3" label={{ position: 'top',  value: 'KPI Đạt (80%)', fill: '#10b981', fontSize: 10 }} />
                            <ReferenceLine y={100} stroke="#3b82f6" strokeDasharray="3 3" label={{ position: 'right', value: 'Avg Sales', fill: '#3b82f6', fontSize: 10 }} />
                            <Scatter name="Staff" data={allStaffList} fill="#8884d8">
                              {allStaffList.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.progress >= 90 ? '#10b981' : (entry.progress >= 50 ? '#f59e0b' : '#ef4444')} />
                              ))}
                            </Scatter>
                          </ScatterChart>
                        </ResponsiveContainer>
                     </div>
                  </div>
                  
                  <div className="w-72 space-y-4">
                     <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                        <h4 className="font-bold text-emerald-800 text-sm mb-1">Excellent (Top Performance)</h4>
                        <div className="text-2xl font-black text-emerald-600">{allStaffList.filter(s => s.status === 'Excellent').length} <span className="text-sm font-normal text-emerald-700">nhân sự</span></div>
                        <p className="text-xs text-emerald-600 mt-1">Đạt {`>`} 90% chỉ tiêu</p>
                     </div>
                     <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                        <h4 className="font-bold text-orange-800 text-sm mb-1">Cần cải thiện (Warning)</h4>
                        <div className="text-2xl font-black text-orange-600">{allStaffList.filter(s => s.status === 'Warning').length} <span className="text-sm font-normal text-orange-700">nhân sự</span></div>
                        <p className="text-xs text-orange-600 mt-1">Đạt 50% - 70% chỉ tiêu</p>
                     </div>
                     <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
                        <h4 className="font-bold text-rose-800 text-sm mb-1">Yếu kém (Critical)</h4>
                        <div className="text-2xl font-black text-rose-600">{allStaffList.filter(s => s.status === 'Critical').length} <span className="text-sm font-normal text-rose-700">nhân sự</span></div>
                        <p className="text-xs text-rose-600 mt-1">Đạt &lt; 50% chỉ tiêu</p>
                     </div>
                  </div>
               </div>

               <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="font-bold text-slate-800">Chi tiết Hồ sơ NVBH</h3>
                    <div className="flex gap-2">
                       <button className="p-2 bg-white border border-slate-200 rounded hover:bg-slate-50"><Filter className="w-4 h-4 text-slate-500"/></button>
                       <button className="p-2 bg-white border border-slate-200 rounded hover:bg-slate-50"><ArrowDownRight className="w-4 h-4 text-slate-500"/></button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
                        <tr>
                          <th className="px-6 py-3">Nhân viên</th>
                          <th className="px-6 py-3">Quản lý trực tiếp (SUP)</th>
                          <th className="px-6 py-3 text-center">Trạng thái</th>
                          <th className="px-6 py-3 text-right">Chỉ tiêu (Tr)</th>
                          <th className="px-6 py-3 text-right">Thực đạt (Tr)</th>
                          <th className="px-6 py-3 text-center">% Hoàn thành</th>
                          <th className="px-6 py-3 text-center">Hoạt động</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {allStaffList.map((staff, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-2">
                                <CallButton phone={staff.phone} label="" className="p-1.5 border-blue-100 text-blue-600 bg-blue-50" />
                                <div>
                                  <div className="font-bold text-slate-700">{staff.name}</div>
                                  <div className="text-xs text-slate-400">{staff.phone}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-3 text-slate-600">
                               <div className="font-medium">{staff.supName}</div>
                               <div className="text-[10px] text-slate-400">{staff.asmName}</div>
                            </td>
                            <td className="px-6 py-3 text-center">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                                staff.status === 'Excellent' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                                staff.status === 'Good' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                staff.status === 'Warning' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                'bg-rose-100 text-rose-700 border-rose-200'
                              }`}>
                                {staff.status}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-right font-medium text-slate-600">{staff.target}</td>
                            <td className="px-6 py-3 text-right font-bold text-slate-800">{staff.sales}</td>
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                  <div className={`h-full rounded-full ${
                                    staff.progress >= 90 ? 'bg-emerald-500' : 
                                    staff.progress >= 50 ? 'bg-orange-500' : 'bg-rose-500'
                                  }`} style={{width: `${Math.min(staff.progress, 100)}%`}}></div>
                                </div>
                                <span className="text-xs font-bold w-8 text-right">{staff.progress}%</span>
                              </div>
                            </td>
                            <td className="px-6 py-3 text-center">
                               <div className="flex justify-center gap-2 text-[10px] text-slate-500">
                                  <div className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200" title="Viếng thăm">V: <b>{staff.visits}</b></div>
                                  <div className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200" title="ASO">A: <b>{staff.aso}%</b></div>
                               </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </div>
             </div>
           )}

           {/* ALERTS TAB */}
           {activeTab === 'alerts' && (
             <div className="space-y-6">
               <div className="bg-rose-50 border border-rose-200 p-6 rounded-xl flex items-start gap-4">
                 <div className="p-3 bg-rose-100 rounded-full text-rose-600"><AlertOctagon className="w-8 h-8"/></div>
                 <div>
                   <h3 className="text-xl font-bold text-rose-800 mb-1">Trung tâm Cảnh báo Rủi ro</h3>
                   <p className="text-rose-700 text-sm">Phát hiện {allAlerts.length} vấn đề cần xử lý ngay liên quan đến Tồn kho, Doanh số và Nhân sự.</p>
                 </div>
               </div>

               <div className="grid grid-cols-1 gap-4">
                 {allAlerts.map((alert, index) => (
                   <div key={index} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${alert.level === 'critical' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                          {alert.type === 'inventory' ? <Package className="w-5 h-5"/> : alert.type === 'sales' ? <TrendingUp className="w-5 h-5"/> : <Users className="w-5 h-5"/>}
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
                        <button className="text-sm font-bold text-slate-600 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors border border-slate-200">Chi tiết</button>
                        <CallButton phone={alert.id} label="Xử lý ngay" className="bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200" />
                      </div>
                   </div>
                 ))}
               </div>
             </div>
           )}

           {activeTab === 'overview' && (
             <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-80">
                  <h3 className="font-bold text-slate-700 mb-4">Hiệu suất Nhà Phân Phối (Top 8)</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distributorData} onClick={(d) => handleBarClick(d, 'NPP')}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontSize: 10}} tickFormatter={(val) => val.split(' ').pop()} />
                      <YAxis />
                      <Tooltip cursor={{fill: 'transparent'}} />
                      <Bar dataKey="actual" name="Thực đạt" fill="#3b82f6" radius={[4,4,0,0]} cursor="pointer" />
                      <Bar dataKey="target" name="Mục tiêu" fill="#e2e8f0" radius={[4,4,0,0]} cursor="pointer" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-80">
                  <h3 className="font-bold text-slate-700 mb-4">Cơ cấu Ngành hàng (%)</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="percent">
                        {categoryData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
             </div>
           )}

           {activeTab === 'trend' && (
             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                   <div>
                     <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-blue-600" /> Phân tích Tăng trưởng (Sell-In vs Sell-Out)</h3>
                     <p className="text-sm text-slate-500">So sánh hiệu suất qua các thời kỳ</p>
                   </div>
                   <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button onClick={() => setTrendView('Quarter')} className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${trendView === 'Quarter' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Theo Quý</button>
                      <button onClick={() => setTrendView('Month')} className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${trendView === 'Month' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Theo Tháng</button>
                   </div>
                </div>
                <div className="h-96">
                   <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={trendView === 'Quarter' ? trendDataQuarterly : trendDataMonthly}>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} />
                         <XAxis dataKey="name" />
                         <YAxis yAxisId="left" tickFormatter={formatCurrencyAxis} width={60} />
                         <YAxis yAxisId="right" orientation="right" />
                         <Tooltip formatter={(val, name) => [name === '% Tăng trưởng' ? `${val}%` : `${(val/1000000000).toFixed(2)} Tỷ`, name]} />
                         <Legend />
                         <Bar yAxisId="left" dataKey="sellIn" name="Sell-In" fill="#3b82f6" barSize={trendView === 'Quarter' ? 40 : 20} radius={[4,4,0,0]} />
                         <Bar yAxisId="left" dataKey="sellOut" name="Sell-Out" fill="#10b981" barSize={trendView === 'Quarter' ? 40 : 20} radius={[4,4,0,0]} />
                         {trendView === 'Quarter' && <Line yAxisId="right" type="monotone" dataKey="growth" name="% Tăng trưởng" stroke="#f59e0b" strokeWidth={3} dot={{r:4}} />}
                      </ComposedChart>
                   </ResponsiveContainer>
                </div>
             </div>
           )}

           {activeTab === 'leadership' && (
             <div className="space-y-6">
               <div className="flex items-center gap-2 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                  <button onClick={() => {setSelectedRSM(null); setSelectedASM(null);}} className={`text-sm font-bold ${!selectedRSM ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'}`}>Toàn Quốc (RSM)</button>
                  {selectedRSM && <ChevronRight className="w-4 h-4 text-slate-300" />}
                  {selectedRSM && <button onClick={() => setSelectedASM(null)} className={`text-sm font-bold ${!selectedASM ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'}`}>{selectedRSM.name.split('(')[0]}</button>}
                  {selectedASM && <ChevronRight className="w-4 h-4 text-slate-300" />}
                  {selectedASM && <span className="text-sm font-bold text-blue-600">{selectedASM.name.split('(')[0]}</span>}
               </div>
               <div className="grid grid-cols-3 gap-6">
                 <div className={`bg-white p-5 rounded-xl border h-72 ${!selectedRSM ? 'border-blue-400 shadow-md' : 'border-slate-200 opacity-60'}`}>
                   <h3 className="font-bold text-slate-700 mb-2 flex gap-2"><Globe className="w-4 h-4" /> Cấp Vùng (RSM)</h3>
                   <ResponsiveContainer width="100%" height="90%">
                     <BarChart data={managementHierarchy} onClick={(d) => handleBarClick(d, 'RSM')}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} />
                       <XAxis dataKey="name" tick={{fontSize: 9}} tickFormatter={(val) => val.split('(')[0]} />
                       <Tooltip cursor={{fill: 'transparent'}} />
                       <Bar dataKey="progress" name="Tiến độ %" fill={!selectedRSM ? "#4f46e5" : "#94a3b8"} radius={[4,4,0,0]} cursor="pointer" />
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
                 <div className={`bg-white p-5 rounded-xl border h-72 ${selectedRSM && !selectedASM ? 'border-blue-400 shadow-md' : 'border-slate-200'} relative`}>
                   {!selectedRSM && <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center text-slate-400 text-sm">Chọn RSM để xem</div>}
                   <h3 className="font-bold text-slate-700 mb-2 flex gap-2"><Medal className="w-4 h-4" /> Cấp Khu Vực (ASM)</h3>
                   <ResponsiveContainer width="100%" height="90%">
                     <BarChart data={currentASMData} onClick={(d) => handleBarClick(d, 'ASM')}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} />
                       <XAxis dataKey="name" tick={{fontSize: 9}} tickFormatter={(val) => val.split('(')[0]} />
                       <Tooltip cursor={{fill: 'transparent'}} />
                       <Bar dataKey="progress" name="Tiến độ %" fill={selectedRSM && !selectedASM ? "#0ea5e9" : "#94a3b8"} radius={[4,4,0,0]} cursor="pointer" />
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
                 <div className={`bg-white p-5 rounded-xl border h-72 ${selectedASM ? 'border-blue-400 shadow-md' : 'border-slate-200'} relative`}>
                   {!selectedASM && <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center text-slate-400 text-sm">Chọn ASM để xem</div>}
                   <h3 className="font-bold text-slate-700 mb-2 flex gap-2"><Briefcase className="w-4 h-4" /> Cấp Giám Sát (SUP)</h3>
                   <ResponsiveContainer width="100%" height="90%">
                     <BarChart data={currentSUPData} onClick={(d) => handleBarClick(d, 'SUP')}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} />
                       <XAxis dataKey="name" tick={{fontSize: 9}} />
                       <Tooltip cursor={{fill: 'transparent'}} />
                       <Bar dataKey="progress" name="Tiến độ %" fill="#10b981" radius={[4,4,0,0]} cursor="pointer" />
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>
           )}

           {activeTab === 'products' && (
             <div className="grid grid-cols-2 gap-6">
                {categoryData.map((cat, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-xl border border-slate-200">
                    <div className="flex justify-between mb-2">
                      <span className="font-bold text-slate-700">{cat.name}</span>
                      <span className={`font-bold ${cat.stock < cat.minStock ? 'text-rose-500' : 'text-slate-500'}`}>
                        Kho: {cat.stock} (Min: {cat.minStock})
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden relative">
                       <div className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10" style={{left: `${(cat.minStock/3000)*100}%`}}></div>
                       <div className="h-full rounded-full transition-all" style={{width: `${(cat.stock/3000)*100}%`, backgroundColor: cat.color}}></div>
                    </div>
                  </div>
                ))}
             </div>
           )}
        </div>
      </main>

      <DrillDownModal isOpen={!!modalData} onClose={() => setModalData(null)} title={modalType} data={modalData} type={modalType} />
    </div>
  );
}

