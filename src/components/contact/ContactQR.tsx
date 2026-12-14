import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ContactQRSettings } from '../../shared/schemas/settingsSchema';
import '../media/media.css';

const modules = import.meta.glob('/content/settings/company.json', { eager: true, import: 'default' });
const company = Object.values(modules)[0] as { contact_qr?: Record<string, ContactQRSettings> };
export const contactQR = Object.entries(company?.contact_qr || {}).filter(([, q]) => q.enabled && q.image);

export function QRImage({ qr, alt }: { qr: ContactQRSettings; alt: string }) {
  const c = qr.crop;
  return c ? <div className="qr-image-window" style={{ position: 'relative', aspectRatio: '1', maxWidth: 300, width: '100%', margin: '16px auto', overflow: 'hidden', background: 'white' }}>
    <img src={qr.image} alt={alt} loading="lazy" style={{ position: 'absolute', width: `${c.width / c.size * 100}%`, height: `${c.height / c.size * 100}%`, left: `${-c.x / c.size * 100}%`, top: `${-c.y / c.size * 100}%`, maxWidth: 'none', maxHeight: 'none', margin: 0 }} />
  </div> : <img src={qr.image} alt={alt} loading="lazy" />;
}

function QRCard({ channel, qr }: { channel: string; qr: ContactQRSettings }) {
  const { pick } = useLanguage();
  return <div className="qr-card"><h3>{channel === 'whatsapp' ? 'WhatsApp' : 'Zalo'}</h3><p>{qr.name}</p>
    <QRImage qr={qr} alt={`${channel === 'whatsapp' ? 'WhatsApp' : 'Zalo'} QR — ${qr.name}`} />
    <p>{pick({ vi: 'Quét mã QR bằng ứng dụng để liên hệ trực tiếp.', en: 'Scan the QR code in the app to contact us.', ko: '앱에서 QR 코드를 스캔하여 문의하세요.', zh: '使用应用扫描二维码直接联系我们。' })}</p>
    {qr.verified && qr.url && <a className="btn btn-primary" href={qr.url} target="_blank" rel="noopener noreferrer">{pick({ vi: 'Liên hệ trực tiếp', en: 'Contact directly', ko: '바로 문의하기', zh: '直接联系' })}</a>}
  </div>;
}

function QRModal({ channel, qr, onClose }: { channel: string; qr: ContactQRSettings; onClose: () => void }) {
  const { pick } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('button')?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const nodes = ref.current?.querySelectorAll<HTMLElement>('button,a[href]');
        if (!nodes?.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', handler); previous?.focus(); };
  }, [onClose]);
  return createPortal(<div className="qr-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${channel} — ${qr.name}`} className="qr-dialog">
      <button type="button" className="qr-close" onClick={onClose} aria-label={pick({ vi: 'Đóng', en: 'Close', ko: '닫기', zh: '关闭' })}><X /></button>
      <QRCard channel={channel} qr={qr} />
    </div>
  </div>, document.body);
}

export function ContactQRButtons({ floating = false }: { floating?: boolean }) {
  const [selected, setSelected] = useState<string | null>(null);
  const item = contactQR.find(([key]) => key === selected);
  return <div className={floating ? '' : 'qr-actions'}>{contactQR.map(([channel, qr]) => <button key={channel} type="button" className={floating ? 'floating-menu-item' : ''} onClick={() => setSelected(channel)} aria-haspopup="dialog"><MessageCircle size={18} aria-hidden="true" /><span>{channel === 'whatsapp' ? 'WhatsApp' : 'Zalo'} · {qr.name}</span></button>)}
    {item && <QRModal channel={item[0]} qr={item[1]} onClose={() => setSelected(null)} />}
  </div>;
}

export function ContactQRSection() {
  const { pick } = useLanguage();
  if (!contactQR.length) return null;
  return <section className="section section-white" id="direct-contact"><div className="container"><h2 className="section-title">{pick({ vi: 'Kết nối trực tiếp với VINAXO', en: 'Connect directly with VINAXO', ko: 'VINAXO에 직접 문의하기', zh: '直接联系 VINAXO' })}</h2><div className="qr-grid">{contactQR.map(([channel, qr]) => <QRCard key={channel} channel={channel} qr={qr} />)}</div></div></section>;
}
