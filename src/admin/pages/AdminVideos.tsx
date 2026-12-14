import { useEffect, useState } from 'react';
import { adminFetch } from '../lib/adminFetch';
import { MediaPicker } from '../components/MediaPicker';
import { VideoItem, validateVideos } from '../../shared/schemas/videoSchema';
import { VideoCard } from '../../components/media/VideoSection';

const emptyText = () => ({ vi: '', en: '', ko: '', zh: '' });
export default function AdminVideos() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [sha, setSha] = useState<string>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [picker, setPicker] = useState<string>();
  const [preview, setPreview] = useState<string>();
  useEffect(() => { adminFetch('/api/admin/settings?section=videos').then(async r => {
    const j = await r.json(); if (!r.ok) throw new Error(j.error);
    setVideos(j.data.videos || []); setSha(j.sha); setReady(true);
  }).catch(e => setMessage(String(e))); }, []);
  const update = (id: string, patch: Partial<VideoItem>) => setVideos(v => v.map(item => item.id === id ? { ...item, ...patch } : item));
  const save = async (publish = false) => {
    const result = validateVideos({ videos });
    if (!result.valid) { setMessage(result.errors.join(' ')); return; }
    setBusy(true); setMessage('');
    try {
      const r = await adminFetch('/api/admin/settings?section=videos', { method: 'POST', body: JSON.stringify({ ...result.data, sha }) });
      const j = await r.json(); if (!r.ok || !j.ok) throw new Error(j.error || 'Không thể lưu video.');
      setSha(j.result?.sha); setVideos(j.data.videos);
      if (publish) {
        const p = await adminFetch('/api/admin/publish', { method: 'POST', body: JSON.stringify({ module: 'videos' }) });
        const pj = await p.json(); if (!p.ok || !pj.ok) throw new Error(pj.error || 'Không thể xuất bản.');
        setMessage(pj.message);
      } else setMessage('Đã lưu video vào CMS.');
    } catch (e) { setMessage(String(e)); } finally { setBusy(false); }
  };
  return <div className="video-admin"><h1>Quản lý video</h1><p>Video dùng chung trên Trang chủ và Báo chí & Tin tức. MP4 sử dụng đường dẫn tệp đã triển khai hoặc URL HTTPS; ảnh bìa chọn từ thư viện.</p>
    <div role="status">{message}</div>
    <div className="qr-actions"><button disabled={!ready || busy} onClick={() => setVideos(v => [...v, { id: `video-${crypto.randomUUID()}`, type: 'youtube', url: '', title: emptyText(), description: emptyText(), thumbnail: '', start: 0, sortOrder: v.length, visible: true }])}>Thêm video</button><button disabled={!ready || busy} onClick={() => save()}>Lưu video</button><button disabled={!ready || busy} onClick={() => save(true)}>Lưu & xuất bản video</button></div>
    {videos.map(v => <article key={v.id}><div className="admin-fields"><label>Loại video<select value={v.type} onChange={e => update(v.id, { type: e.target.value as VideoItem['type'] })}><option value="youtube">YouTube</option><option value="file">MP4</option></select></label>
      <label>URL video<input value={v.url} onChange={e => update(v.id, { url: e.target.value })} /></label>
      <label>Bắt đầu phát (giây)<input type="number" min="0" max="86400" value={v.start} onChange={e => update(v.id, { start: Number(e.target.value) })} /></label>
      <label>Thứ tự<input type="number" value={v.sortOrder} onChange={e => update(v.id, { sortOrder: Number(e.target.value) })} /></label>
      {(['vi', 'en', 'ko', 'zh'] as const).map(lang => <div key={lang}><label>Tiêu đề ({lang.toUpperCase()})<input value={v.title[lang]} onChange={e => update(v.id, { title: { ...v.title, [lang]: e.target.value } })} /></label><label>Mô tả ({lang.toUpperCase()})<textarea value={v.description[lang]} onChange={e => update(v.id, { description: { ...v.description, [lang]: e.target.value } })} /></label></div>)}
      <label>Thumbnail<input value={v.thumbnail} onChange={e => update(v.id, { thumbnail: e.target.value })} /></label>
    </div><div className="qr-actions"><button onClick={() => setPicker(v.id)}>Chọn / tải ảnh bìa</button><label><input type="checkbox" checked={v.visible} onChange={e => update(v.id, { visible: e.target.checked })} /> Hiển thị</label><button onClick={() => setPreview(preview === v.id ? undefined : v.id)}>Xem trước</button><button onClick={() => { if (window.confirm('Xóa video này?')) setVideos(items => items.filter(i => i.id !== v.id)); }}>Xóa video</button></div>
      {preview === v.id && validateVideos({ videos: [v] }).valid && <VideoCard key={JSON.stringify(v)} video={v} />}
    </article>)}
    {picker && <MediaPicker isOpen title="Chọn thumbnail video" onClose={() => setPicker(undefined)} onSelect={url => { update(picker, { thumbnail: url }); setPicker(undefined); }} />}
  </div>;
}
