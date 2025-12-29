export const AlertBadge = ({ type }) => {
  const styles = {
    inventory: 'bg-orange-100 text-orange-700 border-orange-200',
    sales: 'bg-rose-100 text-rose-700 border-rose-200',
    staff: 'bg-blue-100 text-blue-700 border-blue-200'
  };
  const labels = { inventory: 'Kho', sales: 'Số', staff: 'NV' };
  return <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${styles[type] || styles.staff}`}>{labels[type]}</span>;
}

