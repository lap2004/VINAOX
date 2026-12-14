import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Phone, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ContactQRSettings } from '../../shared/schemas/settingsSchema';
import { COMPANY_INFO } from '../../data/company';
import { contactChannels, contactQR, type ContactChannel, type ContactDialogChannel } from '../../data/contactChannels';
import { ContactBrandIcon } from './ContactBrandIcon';
import '../media/media.css';

export { contactQR } from '../../data/contactChannels';

export function QRImage({ qr, alt }: { qr: ContactQRSettings; alt: string }) {
  const c = qr.crop;
  return <div className="qr-image-window">
    <img src={qr.image} alt={alt} loading="lazy" style={c ? {
      position: 'absolute', width: `${c.width / c.size * 100}%`, height: `${c.height / c.size * 100}%`,
      left: `${-c.x / c.size * 100}%`, top: `${-c.y / c.size * 100}%`, maxWidth: 'none', maxHeight: 'none', margin: 0,
    } : undefined} />
  </div>;
}

function ChannelLinks({ channel }: { channel: ContactChannel }) {
  const { pick } = useLanguage();
  const data = contactChannels.find(c => c.id === channel)!;
  const verifiedUrl = data.qr?.verified ? data.qr.url : '';
  const openLabel = channel === 'whatsapp'
    ? pick({ vi: 'Mở WhatsApp', en: 'Open WhatsApp', ko: 'WhatsApp 열기', zh: '打开 WhatsApp' })
    : pick({ vi: 'Mở Zalo', en: 'Open Zalo', ko: 'Zalo 열기', zh: '打开 Zalo' });
  return <div className="contact-channel-links">
    {verifiedUrl && <a className="btn btn-primary" href={verifiedUrl} target="_blank" rel="noopener noreferrer"><ContactBrandIcon channel={channel} />{openLabel}</a>}
    {data.existingUrl && data.existingUrl !== verifiedUrl && <div className={data.qr ? 'contact-existing-channel' : ''}>
      {data.qr && <p className="contact-existing-label">{pick({ vi: 'Kênh liên hệ hiện có', en: 'Existing contact channel', ko: '기존 연락 채널', zh: '现有联系渠道' })}</p>}
      <a className={verifiedUrl ? 'btn btn-secondary' : 'btn btn-primary'} href={data.existingUrl} target="_blank" rel="noopener noreferrer"><ContactBrandIcon channel={channel} /><span>{openLabel}<small>{data.existingPhone}</small></span></a>
    </div>}
  </div>;
}

function QRCard({ channel }: { channel: ContactChannel }) {
  const { pick } = useLanguage();
  const data = contactChannels.find(c => c.id === channel)!;
  return <div className="qr-card">
    <h3><ContactBrandIcon channel={channel} />{data.name}</h3>
    {data.qr?.image && <><p className="qr-contact-name">{data.qr.name}</p>
      <QRImage qr={data.qr} alt={`${data.name} QR — ${data.qr.name}`} />
      <p className="qr-scan-hint">{pick({ vi: 'Quét mã bằng ứng dụng để liên hệ.', en: 'Scan with the app to get in touch.', ko: '앱으로 QR 코드를 스캔하세요.', zh: '使用应用扫码联系。' })}</p>
    </>}
    <ChannelLinks channel={channel} />
  </div>;
}

function HotlineCard() {
  const { pick } = useLanguage();
  return <div className="hotline-card"><h3>{pick({ vi: 'Hotline', en: 'Hotline', ko: '전화 문의', zh: '联系热线' })}</h3>
    <a href={`tel:${COMPANY_INFO.contacts.hotline}`}><Phone size={20} aria-hidden="true" /><span>{pick({ vi: 'Hotline', en: 'Hotline', ko: '대표 전화', zh: '服务热线' })}<strong>{COMPANY_INFO.contacts.phoneDisplay}</strong></span></a>
    {COMPANY_INFO.contacts.secondaryPhoneDisplay && <a href={`tel:${COMPANY_INFO.contacts.secondaryHotline}`}><Phone size={20} aria-hidden="true" /><span>{pick({ vi: 'Chị Thảo', en: 'Ms. Thao', ko: '타오 담당자', zh: 'Thao 女士' })}<strong>{COMPANY_INFO.contacts.secondaryPhoneDisplay}</strong></span></a>}
  </div>;
}

function ContactDialog({ channel, onClose }: { channel: ContactDialogChannel; onClose: () => void }) {
  const { pick } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('button')?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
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
  const label = channel === 'hotline' ? pick({ vi: 'Hotline', en: 'Hotline', ko: '전화 문의', zh: '联系热线' }) : contactChannels.find(c => c.id === channel)!.name;
  return createPortal(<div className="qr-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} className="qr-dialog">
      <button type="button" className="qr-close" onClick={onClose} aria-label={pick({ vi: 'Đóng', en: 'Close', ko: '닫기', zh: '关闭' })}><X size={20} /></button>
      {channel === 'hotline' ? <HotlineCard /> : <QRCard channel={channel} />}
    </div>
  </div>, document.body);
}

export function ContactQRButtons({ floating = false }: { floating?: boolean }) {
  const { pick } = useLanguage();
  const [selected, setSelected] = useState<ContactDialogChannel | null>(null);
  const close = useCallback(() => setSelected(null), []);
  return <div className={floating ? 'floating-contact-channels' : 'qr-actions'}>
    {contactChannels.map(c => <button key={c.id} type="button" className={floating ? 'floating-menu-item' : ''} onClick={() => setSelected(c.id)} aria-haspopup="dialog"><ContactBrandIcon channel={c.id} /><span>{c.name}</span></button>)}
    {floating && <button type="button" className="floating-menu-item" onClick={() => setSelected('hotline')} aria-haspopup="dialog"><Phone size={20} aria-hidden="true" /><span>{pick({ vi: 'Hotline', en: 'Hotline', ko: '전화 문의', zh: '联系热线' })}</span></button>}
    {selected && <ContactDialog channel={selected} onClose={close} />}
  </div>;
}

export function ContactQRSection() {
  const { pick } = useLanguage();
  if (!contactQR.length) return null;
  return <section className="section section-white" id="direct-contact"><div className="container"><h2 className="section-title">{pick({ vi: 'Kết nối trực tiếp với VINAXO', en: 'Connect directly with VINAXO', ko: 'VINAXO에 직접 문의하기', zh: '直接联系 VINAXO' })}</h2><div className="qr-grid">{contactQR.map(([channel]) => <QRCard key={channel} channel={channel} />)}</div></div></section>;
}
