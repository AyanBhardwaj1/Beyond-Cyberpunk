#!/usr/bin/env python3
"""One browser at a time on this computer, in a fixed order.

  python3 turn.py 2 node scripts/floors.test.cjs    wait for a turn, run it, give its exit code back. The lowest waiting number goes first
  python3 turn.py list                              who runs and who waits
  python3 turn.py hold "why"                        nobody starts any more, whoever runs goes on
  python3 turn.py open                              go on

A browser with a 3D page needs about 1 GB and all processor cores. Two at once make both too slow and tests fail that are fine.
Whoever ends, also by being stopped, gives the turn back by itself: a turn is a lock on a file, and the system lets go of it. TURN_DIR is another folder for the files.
"""
import fcntl, os, signal, subprocess, sys, tempfile, time
from pathlib import Path

DIR = Path(os.environ.get('TURN_DIR') or Path(tempfile.gettempdir())/f'agentoffice-turns-{os.getuid()}')


def lock(path, wait=False):
    f = open(path, 'a+')
    try:
        fcntl.flock(f, fcntl.LOCK_EX | (0 if wait else fcntl.LOCK_NB))
        return f
    except OSError:
        f.close()


def waiting():
    """Names of the marks of everybody who really waits, first in line first. A mark nobody holds a lock on is from somebody who has gone."""
    found = []
    for m in DIR.glob('wait.*'):
        f = lock(m)
        if f:
            m.unlink(missing_ok=True)
            f.close()
        else:
            found.append(m)
    return sorted(found, key=lambda m: m.name)


def run(number, command):
    new = DIR/f'new.{os.getpid()}'
    mark = lock(new)                                    # locked first and named afterwards, so that nobody takes it for a left one
    name = DIR/f'wait.{number:03d}.{time.time_ns()}.{os.getpid()}'
    mark.write(' '.join(command))
    mark.flush()
    new.rename(name)
    told = ''
    try:
        while True:
            line = [m for m in waiting() if m != name and m.name < name.name]
            busy = DIR/'hold'
            why = busy.read_text().strip() if busy.exists() else None
            turn = lock(DIR/'turn') if why is None and not line else None
            if turn:
                break
            say = f'on hold: {why}' if why is not None else f'{len(line)} before this one' if line else 'one is running'
            if say != told:
                print(f'turn {number}: waiting, {say}', file=sys.stderr, flush=True)
                told = say
            time.sleep(.5)
    finally:
        name.unlink(missing_ok=True)
        mark.close()
    turn.truncate(0)
    turn.write(f'{number} {" ".join(command)}')
    turn.flush()
    child = subprocess.Popen(command)
    for s in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP):
        signal.signal(s, lambda n, _: child.send_signal(n))
    code = child.wait()
    turn.truncate(0)
    return code if code >= 0 else 128-code


def show():
    if (DIR/'hold').exists():
        print('on hold:', (DIR/'hold').read_text().strip())
    f = lock(DIR/'turn')
    if f:
        f.close()
        print('nobody runs')
    else:
        print('runs:', (DIR/'turn').read_text())
    for m in waiting():
        print('waits:', int(m.name.split('.')[1]), m.read_text())


def main(a):
    DIR.mkdir(parents=True, exist_ok=True)
    if a[:1] == ['list']:
        show()
    elif a[:1] == ['hold']:
        (DIR/'hold').write_text(' '.join(a[1:]) or 'no reason given')
    elif a[:1] == ['open']:
        (DIR/'hold').unlink(missing_ok=True)
    elif len(a) > 1 and a[0].isdigit():
        return run(int(a[0]), a[1:])
    else:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    sys.exit(main(sys.argv[1:]))
