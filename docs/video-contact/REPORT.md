# VINAXO video & contact QR — 2026-12-14

## Implementation

- Four videos from one persistent Git CMS file: two verified YouTube titles and two supplied MP4 files. Both public pages use the same component and data.
- Homepage section before news, also available if news is disabled; video archive on `/news`.
- Two columns on desktop, one on mobile; 16:9 players; thumbnails and Play; player created only on click; fullscreen and external fallback links.
- First YouTube video uses `start=317`. MP4 files encoded H.264/AAC with faststart, preserving the complete video and audio. Optimized sizes: 16,424,180 and 27,700,836 bytes (originals: 43,415,034 and 53,267,517 bytes).
- `/admin/videos`: create, edit, remove, localized titles/descriptions, source, thumbnail picker/upload, start, sort order, visibility, preview, save and publish via existing authenticated settings/publish handlers.
- Company settings hold QR metadata. Contact, Footer, floating B2B hub share that data; QR dialogs support Escape, focus trapping and focus restoration.
- Original QR images retained byte for byte. Display crops hide excess background through CSS, with more than four QR modules of white margin. Replacing a QR clears the crop and verification flag.
- VI, EN, KO, ZH labels and video metadata. CSP permits YouTube privacy embeds and HTTPS media.

## Validation

- PASS production build, TypeScript frontend/server, 615 translation keys for each of four languages.
- PASS 42 public browser checks: four language views, desktop/mobile, lazy player creation, start URL, both MP4 files actually decoding and playing, QR dialogs, focus restoration, fallback links, floating hub, no uncaught JavaScript errors. See `browser-results.json`.
- PASS 14 API checks using the existing isolated GitHub mock: video CRUD/publish, reload persistence, QR settings/publish, authentication, invalid URL/start rejection. See `api-results.json`.
- PASS Admin browser: login, list, add/delete, save/publish, reload, QR editor. See `admin-browser-results.json`.
- PASS existing Admin security/integration suite: 23/23.
- PASS Zalo original QR decoded independently with OpenCV and ZXing: `http://zaloapp.com/qr/p/wx4tz2gh63v5`, redirects to HTTPS with HTTP 200. Visible contact name matches the supplied source image.
- PASS Zalo decoded again from the actual 390px mobile browser rendering (`zalo-rendered-mobile.png`). SHA-256 checks confirm both published QR image files are identical to the supplied originals.
- NOT VERIFIED WhatsApp scan: both decoders fail; ZXing reports checksum errors. Image remains unmodified and visible, with no guessed direct QR link. The user confirmed there is no replacement source image.
- YouTube titles were read from the original YouTube oEmbed metadata. Privacy iframe URL, start parameter and fallback tested; actual external YouTube playback remains subject to network/provider access and must be confirmed on production.
- CMS API tests use an isolated mock repository, not production mutations. Existing CMS saves directly to the configured Git branch and publish records trigger the existing deployment process; this behavior is preserved.

## Changed files

- `content/settings/{videos,company}.json`
- `src/shared/schemas/{videoSchema,settingsSchema}.ts`
- `src/data/videos.ts`
- `src/components/media/{VideoSection.tsx,media.css}`
- `src/components/contact/ContactQR.tsx`
- `src/components/layout/{Footer,MainLayout}.tsx`
- `src/pages/{Home,PressMedia,Contact}.tsx`
- `src/admin/pages/{AdminVideos,AdminSettings}.tsx`
- `src/admin/components/{ContactQREditor,AdminLayout}.tsx`
- `src/App.tsx`
- `server/admin/{settings,publish}.ts` and generated `api/admin/{settings,publish}.mjs`
- `vercel.json`
- `public/videos/*`, `public/uploads/contact/*`
- `scripts/test-e2e-server.mjs`, `scripts/qa-video-contact.py`, `scripts/qa-video-contact-api.py`, `scripts/qa-video-admin-browser.py`
- This report and browser/API evidence in `docs/video-contact/`.

## Deployment

Target repository: `SONAI-TECHNOLOGY-COMPANY-LIMITED/VINAXO`, branch `main`.
Production verification is recorded separately in `production-results.json` after pushing. A successful local build or push alone is not evidence of a successful production deployment.
