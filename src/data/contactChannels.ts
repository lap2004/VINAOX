import { COMPANY_INFO } from './company';
import type { CompanySettings } from '../shared/schemas/settingsSchema';

export type ContactChannel = 'whatsapp' | 'zalo';
export type ContactDialogChannel = ContactChannel | 'hotline';
const modules = import.meta.glob('/content/settings/company.json', { eager: true, import: 'default' });
const company = Object.values(modules)[0] as CompanySettings | undefined;
export const contactChannels = (['whatsapp', 'zalo'] as const).map(id => ({
  id,
  name: id === 'whatsapp' ? 'WhatsApp' : 'Zalo',
  qr: company?.contact_qr?.[id]?.enabled ? company.contact_qr[id] : undefined,
  existingUrl: COMPANY_INFO.contacts[id],
  existingPhone: COMPANY_INFO.contacts.phoneDisplay,
}));
export const contactQR = contactChannels.flatMap(c => c.qr?.image ? [[c.id, c.qr] as const] : []);
