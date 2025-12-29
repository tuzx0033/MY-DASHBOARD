import { distributorData, managementHierarchy } from '../data/constants.js';

// Helper function to generate alerts
export const generateAlerts = () => {
  const alerts = [];
  distributorData.forEach(npp => {
    if (npp.stockDays > 45) alerts.push({ type: 'inventory', level: 'warning', message: `NPP ${npp.name}: Tồn kho cao (${npp.stockDays} ngày)`, id: npp.phone });
    if (npp.stockDays < 15) alerts.push({ type: 'inventory', level: 'critical', message: `NPP ${npp.name}: Nguy cơ đứt hàng (${npp.stockDays} ngày)`, id: npp.phone });
    if (npp.progress < 50) alerts.push({ type: 'sales', level: 'critical', message: `NPP ${npp.name}: Doanh số báo động (${npp.progress}%)`, id: npp.phone });
  });
  managementHierarchy.forEach(rsm => rsm.subordinates?.forEach(asm => asm.subordinates?.forEach(sup => sup.subordinates?.forEach(nv => {
    if (nv.progress < 50) alerts.push({ type: 'staff', level: 'critical', message: `NVBH ${nv.name} (Team ${sup.name}): DS thấp (${nv.progress}%)`, id: nv.phone });
    if (nv.aso < 30) alerts.push({ type: 'staff', level: 'warning', message: `NVBH ${nv.name}: ASO quá thấp (${nv.aso}%)`, id: nv.phone });
    if (nv.visits && nv.visits < 20) alerts.push({ type: 'staff', level: 'warning', message: `NVBH ${nv.name}: Viếng thăm kém (${nv.visits}/26)`, id: nv.phone });
  }))));
  return alerts;
};

// Helper function to flatten staff data from hierarchy
export const getAllStaff = () => {
  let staff = [];
  managementHierarchy.forEach(rsm => {
    rsm.subordinates?.forEach(asm => {
      asm.subordinates?.forEach(sup => {
        sup.subordinates?.forEach(nv => {
          staff.push({
            ...nv,
            rsmName: rsm.name.split('(')[0],
            asmName: asm.name.split('(')[0],
            supName: sup.name,
            status: nv.progress >= 90 ? 'Excellent' : (nv.progress >= 70 ? 'Good' : (nv.progress >= 50 ? 'Warning' : 'Critical')),
            activityStatus: nv.visits >= 24 ? 'Active' : (nv.visits >= 20 ? 'Warning' : 'Inactive')
          });
        });
      });
    });
  });
  return staff;
};

// Format currency for chart axis
export const formatCurrencyAxis = (value) => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)} Tỷ`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(0)} Tr`;
  return value;
};

