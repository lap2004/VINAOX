import { LocalizedText } from './aboutSchema.js';

export interface VideoItem {
  id: string;
  type: 'youtube' | 'file';
  url: string;
  title: LocalizedText;
  description: LocalizedText;
  thumbnail: string;
  start: number;
  sortOrder: number;
  visible: boolean;
}

export function youtubeId(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '');
    const id = host === 'youtu.be' ? url.pathname.slice(1) :
      ['youtube.com', 'youtube-nocookie.com', 'm.youtube.com'].includes(host)
        ? url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1] : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

export function safeMediaUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value || /[\\\s<>]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('..')) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export function validateVideos(input: unknown): { valid: boolean; errors: string[]; data: { videos: VideoItem[] } } {
  const errors: string[] = [];
  const raw = (input as { videos?: unknown })?.videos;
  const videos: VideoItem[] = [];
  if (!Array.isArray(raw) || raw.length > 100) return { valid: false, errors: ['Danh sách video không hợp lệ (tối đa 100).'], data: { videos } };
  const ids = new Set<string>();
  raw.forEach((v, i) => {
    if (!v || typeof v !== 'object') { errors.push(`Video ${i + 1} không hợp lệ.`); return; }
    const text = (value: any): LocalizedText => Object.fromEntries(['vi', 'en', 'ko', 'zh'].map(k => [k, typeof value?.[k] === 'string' ? value[k].trim().slice(0, 2000) : ''])) as unknown as LocalizedText;
    const title = text(v.title);
    if (!/^[\w-]{1,100}$/.test(v.id) || ids.has(v.id)) errors.push(`Video ${i + 1}: ID không hợp lệ hoặc trùng.`);
    ids.add(v.id);
    if (!title.vi || !title.en) errors.push(`Video ${i + 1}: cần tiêu đề VI và EN.`);
    if (v.type !== 'youtube' && v.type !== 'file') errors.push(`Video ${i + 1}: loại không hợp lệ.`);
    if (v.type === 'youtube' ? !youtubeId(v.url) : !safeMediaUrl(v.url) || !/\.mp4$/i.test(v.url)) errors.push(`Video ${i + 1}: URL không hợp lệ.`);
    if (v.thumbnail && !safeMediaUrl(v.thumbnail)) errors.push(`Video ${i + 1}: thumbnail không hợp lệ.`);
    if (!Number.isInteger(v.start) || v.start < 0 || v.start > 86400) errors.push(`Video ${i + 1}: thời điểm phát không hợp lệ.`);
    if (!Number.isFinite(v.sortOrder)) errors.push(`Video ${i + 1}: thứ tự không hợp lệ.`);
    videos.push({ id: v.id, type: v.type, url: v.url, title, description: text(v.description), thumbnail: v.thumbnail || '', start: v.start, sortOrder: v.sortOrder, visible: v.visible !== false });
  });
  return { valid: !errors.length, errors, data: { videos } };
}
