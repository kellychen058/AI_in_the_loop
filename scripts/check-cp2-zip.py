#!/usr/bin/env python3
"""Check and extract a CP2 ZIP; structural checks do not certify human evidence."""
import argparse
import pathlib
import stat
import tempfile
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('archive', type=pathlib.Path)
args = parser.parse_args()
with zipfile.ZipFile(args.archive) as archive:
    entries = archive.infolist()
    names = [pathlib.PurePosixPath(info.filename) for info in entries]
    forbidden = []
    for info, path in zip(entries, names):
        if path.is_absolute() or '..' in path.parts or '\\' in info.filename:
            forbidden.append(info.filename)
        if stat.S_ISLNK(info.external_attr >> 16):
            forbidden.append(info.filename)
        if any(part in ('node_modules', '.next', '.git', '.DS_Store') for part in path.parts):
            forbidden.append(info.filename)
        if any(part.startswith('.env') and part != '.env.example' for part in path.parts):
            forbidden.append(info.filename)
        if path.parts[-2:] == ('data', 'db.json'):
            forbidden.append(info.filename)
    files = [path for info, path in zip(entries, names) if not info.is_dir()]
    required = ['README.md', 'repository.txt', 'design-rationale.md', 'evaluation-report.md',
                'CLAUDE.md', 'PROMPT_CARD.md', 'AI-usage-guildline.md', 'DECISIONS.md']
    missing = [name for name in required if not any(path.name == name for path in files)]
    if not any('prototype' in path.parts and path.name == 'package.json' for path in files):
        missing.append('prototype/package.json (or adapt validator to the agreed prototype folder)')
    for folder in ['user-testing', 'prompt-tests', 'collaboration']:
        if not any(folder in path.parent.parts for path in files):
            missing.append(folder + '/ with evidence files (or adapt to the README index)')
    if forbidden:
        print('FAIL forbidden/unsafe paths:', *sorted(set(forbidden)), sep='\n  ')
    if missing:
        print('FAIL missing expected materials:', *missing, sep='\n  ')
    if forbidden or missing:
        raise SystemExit(1)
    damaged = archive.testzip()
    if damaged:
        raise SystemExit('FAIL CRC: ' + damaged)
    destination = pathlib.Path(tempfile.mkdtemp(prefix='group11-cp2-unpacked-'))
    archive.extractall(destination)
    print(f'PASS: CRC, expected file groups, no excluded environment/build folders; {len(files)} files')
    print(f'Extracted for human inspection: {destination}')
    print('Still inspect README links, final commit, two independent external sessions,')
    print('10+ prompt cases/results, per-member merged PR/approval/steward evidence,')
    print('and actual walking-skeleton/merge-day records. This is not E3 submission proof.')
