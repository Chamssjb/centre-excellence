"""Centre l'Excellence — Synchronisation Local (data.db) <-> En ligne (Vercel).
Usage:
  python sync_local.py pull   # Télécharge toutes les données en ligne dans data.db local
  python sync_local.py push   # Envoie toutes les données locales data.db vers le site en ligne
"""
import http.cookiejar, json, os, sys, urllib.request
import server

REMOTE = os.environ.get('REMOTE_URL', 'https://centre-excellence.vercel.app').rstrip('/')
EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@excellence.tn')
PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')


def make_client():
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

    def req(path, method='GET', body=None):
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(REMOTE + '/api/' + path, data=data, method=method, headers={'Content-Type': 'application/json'})
        with op.open(r) as resp:
            return json.loads(resp.read().decode())

    req('login', 'POST', {'email': EMAIL, 'password': PASSWORD})
    return req


def main():
    mode = (sys.argv[1] if len(sys.argv) > 1 else 'pull').lower()
    req = make_client()
    if mode == 'pull':
        snap = req('backup/export')
        server.restore_snapshot(snap)
        with open(os.path.join(server.BASE, 'backup-local.json'), 'w', encoding='utf-8') as f:
            json.dump(snap, f, ensure_ascii=False, indent=2)
        print(f"OK PULL: données en ligne ({REMOTE}) enregistrées dans data.db et backup-local.json !")
    elif mode == 'push':
        snap = server.export_snapshot()
        req('backup/restore', 'POST', snap)
        print(f"OK PUSH: données locales (data.db) envoyées vers {REMOTE} !")
    else:
        print("Usage: python sync_local.py [pull|push]")


if __name__ == '__main__':
    main()
