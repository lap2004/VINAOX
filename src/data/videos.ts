import { validateVideos } from '../shared/schemas/videoSchema';
const modules = import.meta.glob('/content/settings/videos.json', { eager: true, import: 'default' });
export const videos = validateVideos(Object.values(modules)[0]).data.videos;
