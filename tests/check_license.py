# SPDX-FileCopyrightText: 2026 Shivam Dutt (@shivam-developer-star)
# SPDX-License-Identifier: MIT
"""Check attribution in the unpacked extension and optional release ZIPs."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OWNER = 'Shivam Dutt (@shivam-developer-star)'
LICENSE = (ROOT / 'LICENSE').read_text(encoding='utf-8')


def check(read):
    if read('LICENSE.txt').replace('\r\n', '\n') != LICENSE:
        raise ValueError('LICENSE.txt must match the repository LICENSE')
    if 'Copyright (c) 2026 ' + OWNER not in LICENSE:
        raise ValueError('Missing copyright notice')
    if json.loads(read('manifest.json'))['author'] != OWNER:
        raise ValueError('Unexpected extension author')
    if 'href="LICENSE.txt"' not in read('shot.html'):
        raise ValueError('Missing offline license link')


if __name__ == '__main__':
    check(lambda name: (ROOT / 'extension' / name).read_text(encoding='utf-8'))
    for path in sys.argv[1:]:
        with ZipFile(path) as archive:
            check(lambda name: archive.read(name).decode('utf-8'))
    print('License check passed for the extension and', len(sys.argv) - 1, 'ZIP files.')
