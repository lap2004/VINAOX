import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(Path(os.environ['LOCALAPPDATA']) / 'ms-playwright/chromium-1243/chrome-win64/chrome.exe'))
    page = browser.new_page(viewport={'width': 1366, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4174/admin/login')
    page.locator('input[type=text]').fill('admin')
    page.locator('input[type=password]').fill('VinaxoE2ETest_2026!')
    page.locator('button[type=submit]').click()
    page.wait_for_url('**/admin/dashboard')
    page.goto('http://127.0.0.1:4174/admin/videos')
    page.get_by_role('button', name='Thêm video', exact=True).wait_for()
    page.wait_for_function("document.querySelectorAll('.video-admin article').length === 4")
    page.get_by_role('button', name='Thêm video', exact=True).click()
    assert page.locator('.video-admin > article').count() == 5
    page.once('dialog', lambda d: d.accept())
    page.locator('.video-admin > article').last.get_by_role('button', name='Xóa video', exact=True).click()
    assert page.locator('.video-admin > article').count() == 4
    page.get_by_role('button', name='Lưu & xuất bản video', exact=True).click()
    page.wait_for_function("document.querySelector('[role=status]').innerText.includes('Vercel')")
    page.reload()
    page.wait_for_function("document.querySelectorAll('.video-admin > article').length === 4")
    page.screenshot(path='docs/video-contact/admin-videos.png', full_page=True)
    page.goto('http://127.0.0.1:4174/admin/settings')
    page.get_by_role('heading', name='QR liên hệ WhatsApp & Zalo').wait_for()
    assert page.locator('input[value="JENNY VINAXO"]').count() == 1
    page.screenshot(path='docs/video-contact/admin-qr.png', full_page=True)
    assert not errors, errors
    browser.close()
Path('docs/video-contact/admin-browser-results.json').write_text(json.dumps({'pass': True, 'environment': 'local mock CMS', 'checks': ['login', 'video load', 'create', 'delete', 'save and publish', 'reload persistence', 'QR editor load'], 'errors': errors}, indent=2), encoding='utf-8')
print('PASS Admin browser: login, video create/delete/save/publish/reload, QR editor, no uncaught errors')
