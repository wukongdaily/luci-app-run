#!/usr/bin/env python3
# po2lmo-compatible compiler (layout per openwrt/luci modules/luci-base/src/lib/lmo.c):
#   [data: msgstr bytes, 4-byte aligned][index: n*{key_id,val_id,offset,length} BE, sorted]
#   [idx_offset: uint32 BE]
# key_id = sfh_hash(msgid_utf8, init=len)  (== lmo_canon_hash for plain msgids)
import struct, sys

M = 0xFFFFFFFF

def sfh_hash(d: bytes, init=None):
    ln = len(d)
    if ln <= 0:
        return 0
    h = (ln if init is None else init) & M
    rem = ln & 3
    q = ln >> 2
    p = 0
    g16 = lambda i: d[i] | (d[i + 1] << 8)
    for _ in range(q):
        h = (h + g16(p)) & M
        t = ((g16(p + 2) << 11) ^ h) & M
        h = ((h << 16) ^ t) & M
        p += 4
        h = (h + (h >> 11)) & M
    if rem == 3:
        h = (h + g16(p)) & M
        h = (h ^ (h << 16)) & M
        b = d[p + 2] - 256 if d[p + 2] >= 128 else d[p + 2]
        h = (h ^ ((b << 18) & M)) & M
        h = (h + (h >> 11)) & M
    elif rem == 2:
        h = (h + g16(p)) & M
        h = (h ^ (h << 11)) & M
        h = (h + (h >> 17)) & M
    elif rem == 1:
        b = d[p] - 256 if d[p] >= 128 else d[p]
        h = (h + b) & M
        h = (h ^ (h << 10)) & M
        h = (h + (h >> 1)) & M
    h = (h ^ (h << 3)) & M
    h = (h + (h >> 5)) & M
    h = (h ^ (h << 4)) & M
    h = (h + (h >> 17)) & M
    h = (h ^ (h << 25)) & M
    h = (h + (h >> 6)) & M
    return h

def compile_lmo(pairs, out_path):
    data = bytearray()
    entries = []
    # metadata header entry (key_id 0), same as po2lmo
    meta = b'nplurals=1; plural=0;'
    entries.append((0, 0, len(data), len(meta)))
    data += meta
    data += b'\0' * ((4 - (len(meta) % 4)) % 4)
    for k, v in pairs:
        kb, vb = k.encode('utf-8'), v.encode('utf-8')
        entries.append((sfh_hash(kb, len(kb)), 1, len(data), len(vb)))
        data += vb
        data += b'\0' * ((4 - (len(vb) % 4)) % 4)
    entries.sort(key=lambda e: e[0])
    with open(out_path, 'wb') as f:
        f.write(data)
        for e in entries:
            f.write(struct.pack('>IIII', *e))
        f.write(struct.pack('>I', len(data)))

if __name__ == '__main__':
    compile_lmo([('\u8f6f\u4ef6\u5b89\u88c5\u5668', 'Software Installer')], sys.argv[1])
