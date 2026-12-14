"""Exercise CMS handlers through the existing isolated GitHub mock server."""
import copy
import json
from pathlib import Path
import requests

base = 'http://127.0.0.1:4174'
s = requests.Session()
s.headers.update({'Origin': base, 'X-Requested-With': 'XMLHttpRequest'})
results = []
def check(name, ok):
    results.append({'test': name, 'pass': bool(ok)})
    print(('PASS ' if ok else 'FAIL ') + name)

r = s.post(base + '/api/admin/login', json={'username': 'admin', 'password': 'VinaxoE2ETest_2026!'})
assert r.status_code == 200, r.text
s.headers['X-CSRF-Token'] = r.json()['csrfToken']
url = base + '/api/admin/settings?section=videos'
original = s.get(url).json()
data = copy.deepcopy(original['data'])
check('load four persisted videos', len(data['videos']) == 4)
v = copy.deepcopy(data['videos'][0]); v['id'] = 'qa-created-video'; v['sortOrder'] = -1
data['videos'].append(v)
def save(payload):
    current = s.get(url).json()
    return s.post(url, json={**payload, 'sha': current['sha']})
r = save(data)
check('create video', r.status_code == 200 and len(r.json()['data']['videos']) == 5)
data['videos'][-1]['title']['en'] = 'Updated test title'
data['videos'][-1]['visible'] = False
data['videos'][-1]['start'] = 42
r = save(data)
check('edit title/start/order/visibility', r.status_code == 200 and s.get(url).json()['data']['videos'][-1]['start'] == 42)
bad = copy.deepcopy(data); bad['videos'][-1]['url'] = 'javascript:alert(1)'
check('reject unsafe video URL', save(bad).status_code == 400)
bad = copy.deepcopy(data); bad['videos'][-1]['start'] = -1
check('reject invalid video start', save(bad).status_code == 400)
data['videos'].pop()
check('delete video', save(data).status_code == 200 and len(s.get(url).json()['data']['videos']) == 4)
r = s.post(base + '/api/admin/publish', json={'module': 'videos'})
check('publish videos through existing CMS', r.status_code == 200 and r.json().get('module') == 'videos')
company_url = base + '/api/admin/settings?section=company'
company = s.get(company_url).json()
payload = copy.deepcopy(company['data'])
payload['contact_qr']['whatsapp']['name'] = 'JENNY VINAXO QA'
payload['contact_qr']['zalo']['enabled'] = False
r = s.post(company_url, json={**payload, 'sha': company['sha']})
check('edit QR contact settings', r.status_code == 200 and r.json()['data']['contact_qr']['zalo']['enabled'] is False)
current = s.get(company_url).json()
check('QR settings survive reload', current['data']['contact_qr']['whatsapp']['name'] == 'JENNY VINAXO QA')
payload['contact_qr']['zalo']['url'] = 'https://evil.example/qr'
r = s.post(company_url, json={**payload, 'sha': current['sha']})
check('reject mismatched contact domain', r.status_code == 400)
r = s.post(company_url, json={**company['data'], 'sha': current['sha']})
check('restore QR settings in mock repository', r.status_code == 200)
r = s.post(base + '/api/admin/publish', json={'module': 'company'})
check('publish QR company module', r.status_code == 200 and r.json().get('module') == 'company')
r = requests.post(url, json=data)
check('unauthenticated write blocked', r.status_code == 401)
audit = s.get(base + '/__e2e__/git-audit').json()['commits']
check('changes stored through Git CMS', len(audit) >= 7)
Path('docs/video-contact/api-results.json').write_text(json.dumps({'environment': 'isolated local GitHub mock', 'results': results}, indent=2), encoding='utf-8')
raise SystemExit(0 if all(r['pass'] for r in results) else 1)
