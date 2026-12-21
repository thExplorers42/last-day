#!/usr/bin/env python3
"""Prints the production manifest: app/manifest.yml without the development-only parts.

Removed: the development harness (webtrigger "dev-harness" and function "harness") and the user-event
recorder (trigger "user-events" and function "user-event"). Without the webtrigger the app has no way to
send data out, which keeps it eligible for Runs on Atlassian.

  scripts/prod_manifest.py > /tmp/manifest.yml       (scripts/deploy_prod.sh uses it)
"""
import re
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / 'app' / 'manifest.yml'
DEV_FUNCTIONS = {'harness', 'user-event'}
DEV_TRIGGERS = {'user-events'}


def blocks(lines, indent):
    """Splits lines into list items that start with '<indent>- ' (comments above an item stay with it)."""
    out, cur, pending = [], None, []
    for line in lines:
        if line.startswith(' ' * indent + '- '):
            if cur is not None:
                out.append(cur)
            cur = pending + [line]
            pending = []
        elif line.strip().startswith('#') and line.startswith(' ' * indent + '#'):
            pending.append(line)
        else:
            (cur if cur is not None else pending).append(line)
    if cur is not None:
        out.append(cur)
    return out, pending


def item_key(block):
    for line in block:
        m = re.match(r'\s*-?\s*key:\s*(\S+)', line)
        if m:
            return m.group(1)
    return None


def strip(text):
    lines = text.splitlines()
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        m = re.match(r'^  (webtrigger|trigger|function):\s*$', line)
        if not m:
            out.append(line)
            i += 1
            continue
        name = m.group(1)
        j = i + 1
        while j < len(lines) and (lines[j].startswith('    ') or not lines[j].strip()):
            j += 1
        body = lines[i + 1:j]
        trailing_blank = []
        while body and not body[-1].strip():
            trailing_blank.insert(0, body.pop())
        if name == 'webtrigger':
            i = j
            continue
        items, _ = blocks(body, 4)
        drop = DEV_FUNCTIONS if name == 'function' else DEV_TRIGGERS
        kept = [b for b in items if item_key(b) not in drop]
        out.append(line)
        for b in kept:
            out.extend(b)
        out.extend(trailing_blank)
        i = j
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    result = strip(SRC.read_text())
    for word in ('dev-harness', 'index.harness', 'index.onUserEvent', 'user-events'):
        if word in result:
            sys.exit(f'prod manifest still contains {word}')
    sys.stdout.write(result)
