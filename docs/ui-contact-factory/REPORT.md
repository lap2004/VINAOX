# VINAXO factory images and grouped B2B contact UI

## Changes

- Production/OEM factory image now fills a definite media frame with `object-fit: cover`, centered on the production floor. Desktop grid stretches the image to match the content column. Below 900px the image stacks below the copy at 16:10. Original image files and rounded styling are preserved.
- Shared bounded `picture`/image rules also cover homepage OEM/category cards, About highlight/brochure, News featured image and product detail popup. All eight public routes were audited for similar gaps.
- Floating hub has exactly four main actions: quotation, WhatsApp, Zalo and Hotline. Existing quotation form is unchanged.
- WhatsApp/Zalo dialogs show the corresponding CMS contact name and original QR. Verified QR URLs and existing company links are grouped inside the same dialog, with duplicate URLs removed. The existing phone-based WhatsApp link is explicitly identified as an existing contact channel, rather than attributed to Jenny's unverified QR.
- Hotline dialog lists the existing main and Ms. Thao numbers as `tel:` links.
- Local WhatsApp/Zalo brand SVGs use consistent 20px boxes; branded glyphs sourced from Simple Icons. Dialogs are at most 360px wide, have equal square QR presentation, and close with X, Escape or outside click. Keyboard focus returns to the original control.
- Contact page, Footer and floating hub share `src/data/contactChannels.ts`; numbers and links still come from existing Company CMS JSON/COMPANY_INFO. No contact content or images were changed.
- New UI labels cover VI, EN, KO and ZH.
- Removed unused imports/constants in Admin API handlers flagged by Vercel's TypeScript check; strict server unused-symbol checking also passes. No handler behavior changed.

## Validation before deployment

| Check | Result |
| --- | --- |
| Production build, frontend/server TypeScript, four-language completeness | PASS |
| 375, 390, 768, 1024, 1440, 1920px × four languages, image coverage and contact interactions | PASS — 752/752 assertions, `local/results.json` |
| All eight public routes at all six sizes; additional picture-frame gap audit | PASS — no remaining findings |
| Existing video/contact browser regression | PASS — 42 checks |
| Existing Admin security/integration suite | PASS — 23/23 |
| Existing isolated CMS API regression | PASS — 14/14 |
| Existing Admin browser CRUD, publish/reload and QR editor | PASS |
| Zalo QR decoded from actual mobile browser screenshot | PASS |
| Both original QR file SHA-256 comparisons | PASS — files unchanged |
| WhatsApp QR decoding | NOT VERIFIED — supplied original still returns checksum errors; no QR URL inferred |

Screenshots are under `local/`; production browser evidence will be stored separately under `production/` after deployment. The browser test does not place real calls or send production inquiries. It checks link destinations and the existing quotation form.

## Files changed

- `src/data/contactChannels.ts`
- `src/components/contact/ContactQR.tsx`, `ContactBrandIcon.tsx`
- `src/components/layout/MainLayout.tsx`
- `src/components/media/media.css`
- `src/styles/global.css`
- `src/pages/Home.tsx`, `About.tsx`, `PressMedia.tsx`
- `src/components/products/ProductDetailModal.tsx`
- `public/assets/icons/whatsapp.svg`, `zalo.svg`
- `scripts/qa-factory-contact.py`, updated `scripts/qa-video-contact.py`
- Unused declarations only in `server/admin/settings.ts`, `products.ts`, `news.ts`
- This report and local browser evidence.

Deployment uses `main` on `lap2004/VINAOX` (the existing Vercel `vinaox` project), with the same commit also pushed to the origin organization repository. Production deployment and verification status are reported after the actual release.
