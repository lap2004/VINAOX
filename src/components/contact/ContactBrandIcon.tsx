import type { ContactChannel } from '../../data/contactChannels';

export function ContactBrandIcon({ channel }: { channel: ContactChannel }) {
  return <img className="contact-brand-icon" src={`/assets/icons/${channel}.svg`} width="20" height="20" alt="" aria-hidden="true" />;
}
