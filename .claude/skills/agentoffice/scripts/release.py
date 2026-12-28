#!/usr/bin/env python3
"""A frozen copy before a release, and the proof afterwards that exactly this copy is online. For this skill and for any page made of files.

  python3 release.py freeze TO [--from FOLDER] [--before OLD]
        copies FOLDER (without it: this skill) to the new folder TO. OLD is the copy of the last release: then TO.files lists only what has changed, one "sha256  path" for each file
  python3 release.py compare TO LISTING
        LISTING: the answer of list_files for the page, saved as a file. Every file must be online with the same sha256. What counts is TO/app, or all of TO when there is no app in it
"""
import argparse, hashlib, json, shutil, sys
from pathlib import Path

SKILL, SKIP = Path(__file__).resolve().parent.parent, shutil.ignore_patterns('__pycache__', '*.pyc', '.DS_Store', '*.wip.js')


def sums(root):
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(root.rglob('*')) if p.is_file()}


def page(root):
    return root/'app' if (root/'app').is_dir() else root


def freeze(to, source=SKILL, before=None):
    if to.exists():
        sys.exit(f'{to} is there already. A frozen copy is never written over: choose a new name')
    shutil.copytree(source, to, ignore=SKIP)
    now, was = sums(page(to)), sums(page(before)) if before else {}
    changed = {p: h for p, h in now.items() if was.get(p) != h}
    Path(f'{to}.files').write_text(''.join(f'{h}  {p}\n' for p, h in changed.items()))
    print(f'{len(now)} files, {sum(f.stat().st_size for f in page(to).rglob("*") if f.is_file())/1048576:.1f} MB in {page(to)}. {len(changed)} to upload, see {to}.files')
    gone = sorted(set(was)-set(now))
    if gone:
        print('no longer there, to be removed from the page:', *gone)


def files_in(d):
    """The entries with a path, wherever the saved answer has them."""
    if isinstance(d, dict):
        if isinstance(d.get('path'), str):
            yield d
        for v in d.values():
            yield from files_in(v)
    elif isinstance(d, list):
        for v in d:
            yield from files_in(v)
    elif isinstance(d, str) and d.lstrip()[:1] in ('{', '['):
        try:
            yield from files_in(json.loads(d))
        except ValueError:
            pass


def compare(to, listing):
    here, there = sums(page(to)), {f['path']: f.get('sha256') for f in files_in(listing.read_text())}
    if not there:
        sys.exit(f'{listing} has no files in it. Save the whole answer of list_files')
    bad = [f'missing online: {p}' for p in here if p not in there] + [f'no sha256 in the listing: {p}' for p in here if p in there and not there[p]] + [f'different online: {p}' for p in here if there.get(p) and there[p] != here[p]]
    more = sorted(set(there)-set(here))
    print(*bad, *(f'only online: {p}' for p in more), sep='\n')
    print(f'{len(here)-len(bad)} of {len(here)} files are the same online')
    return 1 if bad else 0


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    does = p.add_subparsers(dest='does', required=True)
    f = does.add_parser('freeze')
    f.add_argument('to', type=Path)
    f.add_argument('--from', dest='source', type=Path, default=SKILL)
    f.add_argument('--before', type=Path)
    c = does.add_parser('compare')
    c.add_argument('to', type=Path)
    c.add_argument('listing', type=Path)
    a = p.parse_args()
    for q in (a.source, a.before) if a.does == 'freeze' else (a.to, a.listing):
        if q and not q.exists():
            sys.exit(f'{q} is not there')
    return freeze(a.to.resolve(), a.source.resolve(), a.before and a.before.resolve()) if a.does == 'freeze' else compare(a.to, a.listing)


if __name__ == '__main__':
    sys.exit(main())
