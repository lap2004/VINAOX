import { useState } from 'react';
import { MediaPicker } from './MediaPicker';
import { ContactQRSettings } from '../../shared/schemas/settingsSchema';
import { QRImage } from '../../components/contact/ContactQR';
import '../../components/media/media.css';

export function ContactQREditor({ value, onChange }: { value: Partial<Record<'whatsapp' | 'zalo', ContactQRSettings>>; onChange: (value: Partial<Record<'whatsapp' | 'zalo', ContactQRSettings>>) => void }) {
  const [picker, setPicker] = useState<'whatsapp' | 'zalo'>();
  const get = (key: 'whatsapp' | 'zalo'): ContactQRSettings => value[key] || { image: '', name: '', url: '', verified: false, enabled: false };
  const update = (key: 'whatsapp' | 'zalo', patch: Partial<ContactQRSettings>) => onChange({ ...value, [key]: { ...get(key), ...patch } });
  return <div className="video-admin"><h3>QR liên hệ WhatsApp & Zalo</h3><p>Dùng ảnh QR gốc. Chỉ xác nhận đường dẫn sau khi quét QR và kiểm tra đúng tài khoản. Thay ảnh hoặc URL sẽ hủy xác nhận trước đó.</p><div className="admin-fields">{(['whatsapp', 'zalo'] as const).map(key => {
    const q = get(key);
    return <article key={key}><h4>{key === 'whatsapp' ? 'WhatsApp' : 'Zalo'}</h4>
      <label>Tên người liên hệ<input value={q.name} onChange={e => update(key, { name: e.target.value })} /></label>
      <label>Ảnh QR<input value={q.image} onChange={e => update(key, { image: e.target.value, verified: false, crop: undefined })} /></label>
      <button type="button" className="btn btn-secondary" onClick={() => setPicker(key)}>Chọn / tải ảnh QR</button>
      {q.image && <QRImage qr={q} alt={`QR ${key}`} />}
      <label>Đường dẫn từ mã QR<input type="url" value={q.url} onChange={e => update(key, { url: e.target.value, verified: false })} /></label>
      <label><span><input type="checkbox" checked={q.verified} onChange={e => update(key, { verified: e.target.checked })} /> Đã quét và xác thực đúng tài khoản</span></label>
      <label><span><input type="checkbox" checked={q.enabled} onChange={e => update(key, { enabled: e.target.checked })} /> Hiển thị QR</span></label>
    </article>;
  })}</div>{picker && <MediaPicker isOpen title="Chọn ảnh QR gốc" onClose={() => setPicker(undefined)} onSelect={url => { update(picker, { image: url, verified: false, crop: undefined }); setPicker(undefined); }} />}</div>;
}
