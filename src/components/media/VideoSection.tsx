import { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { videos } from '../../data/videos';
import { VideoItem, youtubeId } from '../../shared/schemas/videoSchema';
import './media.css';

export function VideoCard({ video }: { video: VideoItem }) {
  const { pick } = useLanguage();
  const [active, setActive] = useState(false);
  const title = pick(video.title);
  const play = pick({ vi: 'Phát video', en: 'Play video', ko: '동영상 재생', zh: '播放视频' });
  const id = youtubeId(video.url);
  return <article className="motion-card">
    <div className="motion-player">
      {active ? video.type === 'youtube' && id ?
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?start=${video.start}&autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> :
        <video src={video.url} poster={video.thumbnail || undefined} controls autoPlay playsInline preload="none" onLoadedMetadata={e => { e.currentTarget.currentTime = Math.min(video.start, Math.max(0, e.currentTarget.duration - 0.1)); }}>{title}</video> :
        <button type="button" className="motion-cover" onClick={() => setActive(true)} aria-label={`${play}: ${title}`}>
          {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" width="960" height="540" />}
          <span className="motion-play"><Play size={30} aria-hidden="true" /></span>
        </button>}
    </div>
    <div className="motion-copy"><h3>{title}</h3><p>{pick(video.description)}</p>
      <a href={video.type === 'youtube' && id ? `https://www.youtube.com/watch?v=${id}&t=${video.start}s` : video.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> {video.type === 'youtube' ? pick({ vi: 'Xem trên YouTube', en: 'Watch on YouTube', ko: 'YouTube에서 보기', zh: '在 YouTube 观看' }) : pick({ vi: 'Mở video', en: 'Open video', ko: '동영상 열기', zh: '打开视频' })}</a>
    </div>
  </article>;
}

export function VideoSection() {
  const { pick } = useLanguage();
  const visible = videos.filter(v => v.visible).sort((a, b) => a.sortOrder - b.sortOrder);
  if (!visible.length) return null;
  return <section className="section section-white" id="vinaxo-in-motion" aria-labelledby="motion-heading"><div className="container">
    <span className="section-label">VINAXO IN MOTION</span>
    <h2 className="section-title" id="motion-heading">{pick({ vi: 'VINAXO qua ống kính', en: 'VINAXO in Motion', ko: '영상으로 만나는 VINAXO', zh: '镜头中的 VINAXO' })}</h2>
    <div className="motion-grid">{visible.map(v => <VideoCard key={v.id} video={v} />)}</div>
  </div></section>;
}
