import { PhoneCall } from 'lucide-react';
import { normalizePhoneForTel } from '../utils/helpers.js';

export const CallButton = ({ phone, label = 'Gọi', className = '', disabled: disabledProp = false }) => {
  const tel = normalizePhoneForTel(phone);
  const canCall = Boolean(tel) && !disabledProp;

  const baseClass =
    'flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap border';

  const telHref = `tel:${tel}`;

  const handleClick = (e) => {
    // Không chặn mặc định — trình duyệt mở tel: (Mac → FaceTime/Phone, mobile → Gọi)
    e.stopPropagation();
    if (!canCall) e.preventDefault();
  };

  if (!canCall) {
    return (
      <button
        type="button"
        disabled
        title={phone ? 'Số điện thoại không hợp lệ' : 'Chưa có số điện thoại'}
        className={`${baseClass} opacity-50 cursor-not-allowed ${className}`}
      >
        <PhoneCall className="w-3.5 h-3.5" />
        {label}
      </button>
    );
  }

  return (
    <a
      href={telHref}
      onClick={handleClick}
      title={`Gọi ${tel}`}
      className={`${baseClass} no-underline cursor-pointer ${className}`}
    >
      <PhoneCall className="w-3.5 h-3.5" />
      {label}
    </a>
  );
};
