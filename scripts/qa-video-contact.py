"""Browser checks for the VINAXO video and QR integration."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.environ.get('QA_BASE_URL', 'http://127.0.0.1:4173')
out = Path('docs/video-contact')
out.mkdir(parents=True, exist_ok=True)
results = []
errors = []

def check(name, condition):
    results.append({'test': name, 'pass': bool(condition)})
    print(('PASS ' if condition else 'FAIL ') + name)

with sync_playwright() as p:
    executable = os.environ.get('QA_CHROME', str(Path(os.environ['LOCALAPPDATA']) / 'ms-playwright/chromium-1243/chrome-win64/chrome.exe'))
    browser = p.chromium.launch(headless=True, executable_path=executable if Path(executable).exists() else None)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    page.on('pageerror', lambda e: errors.append(str(e)))
    for lang in ['vi', 'en', 'ko', 'zh-CN']:
        page.goto(base + '/?lang=' + lang)
        page.locator('#vinaxo-in-motion').wait_for()
        check(lang + ': four video cards', page.locator('.motion-card').count() == 4)
        check(lang + ': localized heading', bool(page.locator('#motion-heading').inner_text()) and '?' not in page.locator('#motion-heading').inner_text())
        check(lang + ': no player before click', page.locator('.motion-player iframe,.motion-player video').count() == 0)
        check(lang + ': before news', page.evaluate("document.getElementById('vinaxo-in-motion').compareDocumentPosition(document.getElementById('news')) === 4"))
    page.locator('#vinaxo-in-motion').scroll_into_view_if_needed()
    check('desktop: two video columns', page.locator('.motion-card').nth(0).bounding_box()['y'] == page.locator('.motion-card').nth(1).bounding_box()['y'])
    page.locator('.motion-cover').first.click()
    frame = page.locator('.motion-player iframe').first
    check('YouTube privacy player starts at 317 seconds', 'youtube-nocookie.com/embed/tGo8_eb2acg?start=317' in frame.get_attribute('src'))
    page.screenshot(path=str(out / 'desktop.png'), full_page=False)
    for index in [2, 3]:
        card = page.locator('.motion-card').nth(index)
        card.locator('button').click()
        video = card.locator('video')
        video.evaluate('(v) => v.play().catch(() => {})')
        page.wait_for_timeout(2000)
        status = video.evaluate('(v) => ({duration:v.duration,time:v.currentTime,error:v.error?.message})')
        check(f'MP4 {index-1}: decoded and playing', status['duration'] > 200 and status['time'] > 0 and not status.get('error'))
        video.evaluate('(v) => v.pause()')
    for width in [1440, 390]:
        page.set_viewport_size({'width': width, 'height': 900})
        page.goto(base + '/contact')
        page.locator('#direct-contact').wait_for()
        check(f'{width}: two contact QR cards', page.locator('#direct-contact .qr-card').count() == 2)
        check(f'{width}: no horizontal overflow', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        for channel in ['WhatsApp', 'Zalo']:
            button = page.locator('footer .qr-actions button').filter(has_text=channel)
            button.click()
            dialog = page.get_by_role('dialog')
            dialog.wait_for()
            qr_image = dialog.locator('.qr-image-window img')
            check(f'{width}: {channel} modal', qr_image.count() == 1 and channel.lower() in qr_image.get_attribute('src'))
            if channel == 'WhatsApp':
                check('WhatsApp: existing link preserved without guessed QR URL', dialog.locator('a').count() == 1 and dialog.locator('a').get_attribute('href') == 'https://wa.me/84984815016')
            else:
                check('Zalo: verified QR URL', dialog.locator('.contact-channel-links > a').get_attribute('href') == 'https://zaloapp.com/qr/p/wx4tz2gh63v5')
            page.keyboard.press('Escape')
            check(f'{width}: modal closes and restores focus', page.get_by_role('dialog').count() == 0 and button.evaluate('(b) => document.activeElement === b'))
        page.locator('#direct-contact').scroll_into_view_if_needed()
        page.screenshot(path=str(out / f'contact-{width}.png'))
        page.goto(base + '/news')
        page.locator('.motion-card').first.wait_for()
        check(f'{width}: news video list', page.locator('.motion-card').count() == 4)
        if width == 390:
            check('mobile: video cards stack', page.locator('.motion-card').nth(0).bounding_box()['y'] < page.locator('.motion-card').nth(1).bounding_box()['y'])
        page.goto(base + '/')
        page.locator('.floating-contact-trigger').click()
        page.locator('#b2b-quick-contact-panel button').filter(has_text='WhatsApp').click()
        check(f'{width}: floating hub opens QR', page.get_by_role('dialog').count() == 1)
        page.keyboard.press('Escape')
    check('no uncaught browser errors', not errors)
    browser.close()

(out / 'browser-results.json').write_text(json.dumps({'base': base, 'results': results, 'errors': errors}, indent=2), encoding='utf-8')
raise SystemExit(0 if all(r['pass'] for r in results) else 1)
