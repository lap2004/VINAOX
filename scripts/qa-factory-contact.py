"""Responsive image coverage and grouped contact checks, local or production."""
import json
import os
from pathlib import Path
import cv2
import zxingcpp
from playwright.sync_api import sync_playwright

base = os.environ.get('QA_BASE_URL', 'http://127.0.0.1:4174')
out = Path('docs/ui-contact-factory') / ('production' if base.startswith('https:') else 'local')
out.mkdir(parents=True, exist_ok=True)
company = json.loads(Path('content/settings/company.json').read_text(encoding='utf-8'))
results, errors, image_audit, console_errors = [], [], [], []

def check(name, condition):
    results.append({'test': name, 'pass': bool(condition)})
    if not condition:
        print('FAIL ' + name, flush=True)

coverage = '''f => {
  const img = f.querySelector('picture > img'), p = f.querySelector('picture');
  const r = f.getBoundingClientRect(), i = img.getBoundingClientRect(), q = p.getBoundingClientRect();
  return {loaded: img.complete && img.naturalWidth > 0, fit: getComputedStyle(img).objectFit,
    gap: Math.max(Math.abs(i.width-f.clientWidth),Math.abs(i.height-f.clientHeight)),
    pictureGap: Math.max(Math.abs(q.width-f.clientWidth),Math.abs(q.height-f.clientHeight)),
    width:r.width,height:r.height,leftHeight:f.previousElementSibling?.getBoundingClientRect().height};
}'''

with sync_playwright() as p:
    exe = str(Path(os.environ['LOCALAPPDATA']) / 'ms-playwright/chromium-1243/chrome-win64/chrome.exe')
    browser = p.chromium.launch(headless=True, executable_path=exe)
    page = browser.new_page(viewport={'width':1440,'height':1000})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: console_errors.append({'text':m.text,'location':m.location}) if m.type=='error' else None)
    for width in [375,390,768,1024,1440,1920]:
        page.set_viewport_size({'width':width,'height':1000})
        for lang in ['vi','en','ko','zh-CN']:
            key = f'{width}/{lang}'
            page.goto(base + '/?lang=' + lang, wait_until='domcontentloaded')
            factory = page.locator('.home-production-image')
            factory.scroll_into_view_if_needed()
            factory.locator('img').evaluate('(i)=>i.decode()')
            c = factory.evaluate(coverage)
            check(key + ' factory image covers entire frame', c['loaded'] and c['fit']=='cover' and c['gap']<1 and c['pictureGap']<1)
            check(key + ' factory height balanced', abs(c['height']-c['leftHeight'])<2 if width>=900 else abs(c['width']/c['height']-1.6)<.02)
            check(key + ' no page overflow', page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            if lang=='vi':
                page.screenshot(path=str(out / f'factory-{width}.png'))
            page.evaluate('window.scrollTo(0,0)')
            page.locator('.floating-contact-trigger').click()
            menu = page.locator('#b2b-quick-contact-panel')
            check(key + ' exactly four menu items', menu.locator('.floating-menu-item').count()==4)
            names = menu.locator('.floating-menu-item').all_text_contents()
            check(key + ' grouped channel labels', names[1:3]==['WhatsApp','Zalo'])
            row_sizes = menu.locator('.floating-menu-item').evaluate_all('(items)=>items.map(i=>i.getBoundingClientRect().height)')
            check(key + ' consistent row heights', max(row_sizes)-min(row_sizes)<1)
            if lang=='vi':
                page.screenshot(path=str(out / f'menu-{width}.png'))
            qr_sizes=[]
            for channel in ['whatsapp','zalo','hotline']:
                index = {'whatsapp':1,'zalo':2,'hotline':3}[channel]
                trigger = menu.locator('.floating-menu-item').nth(index)
                trigger.click()
                dialog = page.locator('.qr-dialog')
                dialog.wait_for()
                box = dialog.bounding_box()
                check(key + ' '+channel+' compact dialog', box['width']<=360 and box['x']>=0 and box['x']+box['width']<=width+1)
                links = dialog.locator('a').evaluate_all('(items)=>items.map(i=>i.getAttribute("href"))')
                if channel=='hotline':
                    check(key + ' both click-to-call numbers', links==['tel:+84984815016','tel:+84907494177'])
                else:
                    q = company['contact_qr'][channel]
                    check(key + ' '+channel+' brand icons have consistent dimensions', dialog.locator('.contact-brand-icon').evaluate_all('(items)=>items.every(i=>i.getBoundingClientRect().width===20 && i.getBoundingClientRect().height===20 && i.complete && i.naturalWidth>0)'))
                    check(key + ' '+channel+' correct contact name', q['name'] in dialog.inner_text())
                    check(key + ' '+channel+' original direct channel preserved', company[channel] in links)
                    check(key + ' '+channel+' no repeated links', len(links)==len(set(links)))
                    if q['verified']:
                        check(key + ' '+channel+' verified QR link', q['url'] in links)
                    qr = dialog.locator('.qr-image-window')
                    qr_sizes.append(qr.bounding_box()['width'])
                    check(key + ' '+channel+' square QR frame', abs(qr.bounding_box()['width']-qr.bounding_box()['height'])<1)
                    if width==390 and lang=='vi':
                        qr.locator('img').evaluate('(i)=>i.decode()')
                        qr.screenshot(path=str(out / f'{channel}-qr.png'))
                        dialog.screenshot(path=str(out / f'{channel}-dialog.png'))
                if channel=='whatsapp':
                    page.keyboard.press('Escape')
                elif channel=='zalo':
                    page.locator('.qr-overlay').click(position={'x':2,'y':2})
                else:
                    dialog.locator('.qr-close').click()
                check(key+' '+channel+' closes and restores focus', page.locator('.qr-dialog').count()==0 and trigger.evaluate('(b)=>document.activeElement===b'))
            check(key + ' same QR display size', len(qr_sizes)==2 and abs(qr_sizes[0]-qr_sizes[1])<1)
            menu.locator('.floating-menu-item').first.click()
            page.locator('.modal-backdrop[role=dialog]').wait_for()
            check(key + ' existing quotation form opens', page.locator('.modal-backdrop form').count()==1)
            page.keyboard.press('Escape')
        print(f'Checked {width}px / four languages', flush=True)

    # Audit picture frames on the rest of the site at every requested width.
    for width in [375,390,768,1024,1440,1920]:
        page.set_viewport_size({'width':width,'height':1000})
        for route in ['/','/about','/products','/quality','/markets','/news','/brochure','/contact']:
            page.goto(base+route, wait_until='domcontentloaded')
            page.locator('main').first.wait_for()
            page.wait_for_timeout(200)
            frames = page.locator('.cover-media-frame')
            for i in range(frames.count()):
                frame=frames.nth(i)
                if not frame.is_visible():
                    continue
                frame.scroll_into_view_if_needed()
                frame.locator('img').first.evaluate('(i)=>i.decode()')
                c=frame.evaluate(coverage)
                check(f'{width}{route} cover frame {i}',c['gap']<1 and c['pictureGap']<1 and c['loaded'])
            observations=page.locator('picture').evaluate_all('''ps=>ps.flatMap(p=>{
              const f=p.parentElement,i=p.querySelector('img'); if(!i) return [];
              const r=f.getBoundingClientRect(),q=i.getBoundingClientRect(),s=getComputedStyle(f);
              if(getComputedStyle(i).objectFit!=='cover'||r.width<80||r.height<80) return [];
              if(s.overflow!=='hidden'||(s.aspectRatio==='auto'&&!f.classList.contains('about-visual-card'))) return [];
              return q.height<r.height-8 ? [{frame:f.className, image:i.currentSrc,frameHeight:r.height,imageHeight:q.height}] : [];
            })''')
            image_audit.append({'width':width,'route':route,'unfilled_frames':observations})
            check(f'{width}{route} picture audit',not observations)
        page.goto(base+'/products', wait_until='domcontentloaded')
        page.locator('[data-detail-product-slug]').first.click()
        product_frame=page.locator('.product-modal-top-grid .cover-media-frame')
        product_frame.wait_for()
        # The dialog scales in; compare geometry after the entrance animation.
        page.wait_for_timeout(500)
        check(f'{width} product detail image fills frame',product_frame.evaluate(coverage)['gap']<1)
        print(f'Audited all public routes at {width}px',flush=True)

    for channel in ['whatsapp','zalo']:
        decoded=zxingcpp.read_barcodes(cv2.imread(str(out/f'{channel}-qr.png')))
        print(channel+' QR decoded: '+str([r.text for r in decoded]),flush=True)
        if channel=='zalo':
            check('rendered Zalo QR scans',any(r.text=='http://zaloapp.com/qr/p/wx4tz2gh63v5' for r in decoded))
    check('no uncaught JavaScript errors',not errors)
    check('no first-party console errors',not [e for e in console_errors if e['location'].get('url','').startswith(base)])
    browser.close()

report={'base':base,'passed':sum(r['pass'] for r in results),'total':len(results),'results':results,'errors':errors,'console_errors':console_errors,'picture_audit':image_audit,'whatsapp_qr':'Original still fails checksum validation; no direct QR URL guessed.'}
(out/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(f"RESULT {report['passed']}/{report['total']}",flush=True)
raise SystemExit(0 if all(r['pass'] for r in results) else 1)
