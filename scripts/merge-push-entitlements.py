import plistlib
import sys

signed_path, src_path, out_path = sys.argv[1:4]


def load(path):
    try:
        with open(path, 'rb') as f:
            data = f.read()
        start = data.find(b'<?xml')
        if start < 0:
            start = data.find(b'<plist')
        if start < 0:
            start = data.find(b'bplist')
        if start > 0:
            data = data[start:]
        if not data.strip():
            return {}
        return plistlib.loads(data)
    except Exception as e:
        print('plist read failed', path, e)
        return {}


ent = load(signed_path)
src = load(src_path)
if not isinstance(ent, dict) or not ent:
    raise SystemExit('signed entitlements could not be read; refusing to replace them')
if not isinstance(src, dict):
    src = {}
ent['aps-environment'] = src.get('aps-environment') or 'production'
with open(out_path, 'wb') as f:
    plistlib.dump(ent, f)
print('merged entitlement keys:', ', '.join(sorted(ent)))
