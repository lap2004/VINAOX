"""Read-only production checks: verify actual asset types, not SPA fallback status."""
import datetime
import json
import re
import subprocess
from pathlib import Path
import requests

base = 'https://www.vinaxo.net'
results = {'checked_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'commit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(), 'base': base, 'assets': []}
home = requests.get(base + '/', timeout=30)
results['homepage_status'] = home.status_code
results['homepage_scripts'] = re.findall(r'<script[^>]*src="([^"]+)"', home.text)
for path in ['/videos/vinaxo-video.mp4', '/videos/vinaxo-video1.mp4', '/uploads/contact/whatsapp-jenny.jpg', '/uploads/contact/zalo-thao.jpg']:
    r = requests.get(base + path, headers={'Range': 'bytes=0-63'}, stream=True, timeout=30)
    body = next(r.iter_content(64), b'')
    video = path.endswith('.mp4')
    valid = b'ftyp' in body[:32] if video else body.startswith(b'\xff\xd8\xff')
    results['assets'].append({'path': path, 'status': r.status_code, 'content_type': r.headers.get('Content-Type'), 'expected_file_signature': valid})
    r.close()
results['new_release_assets_available'] = all(x['expected_file_signature'] for x in results['assets'])
results['deployment'] = 'assets verified; full browser audit required' if results['new_release_assets_available'] else 'not deployed: new assets return old SPA HTML fallback'
Path('docs/video-contact/production-results.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
print(json.dumps(results, indent=2))
