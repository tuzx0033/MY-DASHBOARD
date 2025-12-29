import { PhoneCall } from 'lucide-react';

export const CallButton = ({ phone, label = "Gọi", className = "" }) => (
  <button 
    onClick={(e) => {
      e.stopPropagation();
      alert(`Đang gọi ${phone}...`);
    }}
    className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all shadow-sm active:scale-95 ${className}`}
  >
    <PhoneCall className="w-3.5 h-3.5" />
    {label}
  </button>
);

