#!/usr/bin/env python3
"""Apply submission/THEME.md to every Mermaid block and render every diagram, gallery image and film card."""
import base64, json, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SUB = ROOT / 'submission'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
FONT = 'Atlassian Sans, Segoe UI, Helvetica Neue, Arial'  # Mermaid drops a font list that contains a hyphen
INK, SUBTLE, BLUE, RIBBON, TINT, LINE, BOLD = '#292A2E', '#505258', '#1868DB', '#CFE1FD', '#E9F2FE', '#DDDEE1', '#44546F'
WHITE, GREEN, GREEN_BG = '#FFFFFF', '#1F845A', '#BAF3DB'
INIT = '%%{init: ' + json.dumps({'theme': 'base', 'themeVariables': {
    'fontFamily': FONT, 'background': WHITE, 'primaryColor': WHITE, 'primaryTextColor': INK, 'primaryBorderColor': BLUE,
    'secondaryColor': TINT, 'tertiaryColor': WHITE, 'lineColor': INK, 'textColor': INK, 'edgeLabelBackground': WHITE,
    'clusterBkg': WHITE, 'clusterBorder': LINE, 'titleColor': SUBTLE,
    'actorBkg': TINT, 'actorBorder': BLUE, 'actorTextColor': INK, 'actorLineColor': LINE, 'signalColor': INK, 'signalTextColor': INK,
    'labelBoxBkgColor': TINT, 'labelBoxBorderColor': BLUE, 'labelTextColor': INK, 'loopTextColor': SUBTLE,
    'noteBkgColor': GREEN_BG, 'noteBorderColor': GREEN, 'noteTextColor': INK, 'sequenceNumberColor': WHITE,
    'transitionLabelColor': INK, 'stateLabelColor': INK}}) + '}%%'
CLASSES = {
    'person': f'fill:{TINT},stroke:{BLUE},color:{INK}',
    'approve': f'fill:{TINT},stroke:{BLUE},stroke-width:3px,color:{INK}',
    'app': f'fill:{WHITE},stroke:{BLUE},color:{INK}',
    'surface': f'fill:{WHITE},stroke:{BOLD},color:{INK}',
    'forge': f'fill:{RIBBON},stroke:{BLUE},color:{INK}',
    'source': f'fill:{WHITE},stroke:{LINE},stroke-width:2px,color:{INK}',
    'done': f'fill:{GREEN_BG},stroke:{GREEN},color:{INK}',
}


def theme(src):
    """The same diagram with Last Day's colours; layout settings from an earlier init line are kept."""
    keep = ''
    old = re.match(r'%%\{init: (.*)\}%%\n', src)
    if old:
        src = src[old.end():]
        cfg = json.loads(old.group(1))
        size = cfg.get('themeVariables', {}).get('fontSize')
        extra = {k: v for k, v in cfg.items() if k not in ('theme', 'themeVariables')}
        if size or extra:
            mine = json.loads(INIT[8:-3])
            if size:
                mine['themeVariables']['fontSize'] = size
            keep = '%%{init: ' + json.dumps({**mine, **extra}) + '}%%'
    for name, style in CLASSES.items():
        src = re.sub(rf'classDef {name} .*', f'classDef {name} {style}', src)
    src = re.sub(r'(style \w+) fill:.*', rf'\1 fill:{WHITE},stroke:{LINE},color:{SUBTLE}', src)
    return (keep or INIT) + '\n' + src


def chrome(html, out, w, h):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / 'page.html'
        page.write_text(html)
        subprocess.run([CHROME, '--headless=new', f'--user-data-dir={tmp}/p', '--hide-scrollbars', '--allow-file-access-from-files',
                        f'--window-size={w},{h}', f'--screenshot={out}', page.as_uri()], check=True, capture_output=True, timeout=90)


def diagram(mmd):
    cfg = Path(tempfile.mkdtemp()) / 'p.json'
    cfg.write_text(json.dumps({'executablePath': CHROME}))
    targets = [(mmd.with_suffix('.png'), ['-s', '2'])]
    if mmd.parent.name == 'diagrams':
        targets.append((mmd.with_suffix('.svg'), []))
    for out, extra in targets:
        subprocess.run(['npx', '--yes', '@mermaid-js/mermaid-cli@11', '-i', str(mmd), '-o', str(out), '-b', WHITE, '-w', '1568', '-p', str(cfg), *extra],
                       check=True, capture_output=True, timeout=120)


CSS = f'''*{{box-sizing:border-box}}body{{margin:0;background:{WHITE};color:{INK};font-family:"Atlassian Sans",ui-sans-serif,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}}
.k{{color:{BLUE};font-weight:600;font-size:22px}}h1{{font-weight:700;font-size:46px;line-height:1.15;letter-spacing:-.6px;margin:10px 0}}
p{{font-size:25px;line-height:36px;color:{SUBTLE};margin:0}}small{{display:block;font-size:17px;line-height:25px;color:{SUBTLE}}}
.f{{border:2px solid {LINE};border-radius:6px;overflow:hidden;background:{WHITE}}}.f img{{display:block;width:100%}}'''


def img(path):
    return 'data:image/png;base64,' + base64.b64encode(Path(path).read_bytes()).decode()


def frame(path, w, h, crop=None):
    """A real screen in a 6 px frame. crop = (x, y, width, full image width), in source pixels."""
    if not crop:
        return f'<div class=f style="width:{w}px;height:{h}px"><img src="{img(path)}"></div>'
    x, y, cw, full = crop
    z = w / cw
    return f'<div class=f style="width:{w}px;height:{h}px;position:relative"><img style="position:absolute;width:{full * z}px;left:{-x * z}px;top:{-y * z}px" src="{img(path)}"></div>'


def ribbons(scale=1.0, end=372):
    """The handover map: Ryan Lee's 14 things and who takes them over (the counts in after-panel-ready.png)."""
    rows = [('Cassi Owens', 7, RIBBON, BLUE), ('Kevin Campbell', 3, RIBBON, BLUE), ('Mitch Davis', 1, RIBBON, BLUE), ('Manual checks', 3, LINE, '#6B6E76')]
    y, out = 210 - 14 * 6.5, []
    out.append(f'<rect x="150" y="{y}" width="7" height="{14 * 13}" rx="3" fill="{BOLD}"/>')
    for i, (name, n, soft, bold) in enumerate(rows):
        h, to = n * 13, 55 + i * 105
        mid = y + h / 2
        out.append(f'<path d="M157,{mid} C{(157 + end) / 2},{mid} {(157 + end) / 2},{to} {end},{to}" stroke="{soft}" stroke-width="{h}" fill="none"/><rect x="{end}" y="{to - h / 2}" width="7" height="{h}" rx="3" fill="{bold}"/>'
                   f'<text x="{end + 24}" y="{to + 9}" font-size="27" font-weight="700">{n}</text><text x="{end + 60}" y="{to + 9}" font-size="25" font-weight="600">{name}</text>')
        y += h
    out.append(f'<circle cx="75" cy="195" r="42" fill="{BOLD}"/><text x="75" y="205" font-size="28" font-weight="600" fill="#fff" text-anchor="middle">RL</text>'
               f'<text x="75" y="268" font-size="24" font-weight="600" text-anchor="middle">Ryan Lee</text>')
    return f'<svg width="{(end + 268) * scale}" height="{420 * scale}" viewBox="0 0 {end + 268} 420" fill="{INK}" style="display:block">{"".join(out)}</svg>'


def stacked(kicker, title, text, picture, note, h):
    return f'<style>{CSS}main{{padding:48px 56px;height:{h}px}}.f{{margin:28px 0 20px}}</style><main><div class=k>{kicker}</div><h1>{title}</h1><p>{text}</p>{picture}<small>{note}</small></main>'


def side(kicker, title, text, picture, note):
    return f'<style>{CSS}main{{display:flex;gap:52px;padding:52px 56px}}aside{{width:430px;flex:none}}h1{{font-size:42px}}p{{margin:16px 0 28px}}</style><main><aside><div class=k>{kicker}</div><h1>{title}</h1><p>{text}</p><small>{note}</small></aside>{picture}</main>'


def cover(w, h, big, tall=False):
    column = f'body{{flex-direction:column;align-items:flex-start;justify-content:center;gap:26px}}' if tall else ''
    return f'''<style>{CSS}body{{width:{w}px;height:{h}px;display:flex;align-items:center;justify-content:space-between;padding:0 {w * .055}px}}
h1{{font-size:{big}px;letter-spacing:-.035em;line-height:1;margin:0 0 {big * .22}px}}.l{{font-size:{big * .36}px;line-height:1.22;font-weight:600}}.l b{{color:{BLUE}}}.s{{font-size:{big * .19}px;color:{SUBTLE};margin-top:{big * .25}px}}{column}</style>
<div><h1>Last Day</h1><div class=l>Their last day ended at 5:30.<br><b>Nothing else did.</b></div><div class=s>For Jira Service Management</div></div>{ribbons(1.25, 780) if tall else ribbons(w / 1420)}'''


def card(body):
    return f'<style>{CSS}body{{width:1920px;height:1080px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}}h1{{font-size:150px;letter-spacing:-5px;margin:0}}p{{font-size:46px;line-height:62px;margin-top:26px}}b{{color:{BLUE};font-weight:600}}</style>{body}'


def main():
    for name in ('README.md', 'SPEC.md', 'USAGE-E2E.md'):
        f = ROOT / name
        f.write_text(re.sub(r'(```mermaid\n)(.*?)(?=```)', lambda m: m.group(1) + theme(m.group(2)), f.read_text(), flags=re.S))
    mmds = sorted(SUB.glob('diagrams/*.mmd')) + sorted(SUB.glob('devpost/*.mmd'))
    for f in mmds:
        f.write_text(theme(f.read_text()))
    ui, sc, dp, fc = SUB / 'ui-upgrade', SUB / 'screens', SUB / 'devpost', SUB / 'film-cards'
    pages = [
        (dp / 'gallery-1-request.png', 1400, 900, side('On the offboarding request', 'See everything a leaver owns, and who gets it',
            'Ryan Lee owns 14 things other people depend on. 11 hand over by themselves at 5:30 pm on the last working day; 3 are checks for a person.',
            frame(ui / 'after-panel-ready.png', 806, 742), 'Production build, 22 Dec 2026.')),
        (dp / 'gallery-2-why.png', 1400, 780, side('Atlassian’s Teamwork Graph', 'The Teamwork Graph shows who should take over',
            'Who does the project’s work, whose team is linked to the space, who edits the page. Each row gives its reason, and a Jira admin can change any owner.',
            frame(ui / 'after-panel-reasons.png', 806, 672, (0, 860, 1432, 1432)), 'Production build, 22 Dec 2026.')),
        (dp / 'gallery-3-done-check.png', 1400, 810, stacked('The Done check', 'The request can’t close while anything still belongs to them',
            'Last Day adds a check to the workflow. “Mark as done” fails with Jira’s own message, naming what is left. Requests Last Day doesn’t track close as usual.',
            frame(sc / '04-done-refused.png', 1288, 470, (110, 1020, 770, 2012)), 'Jira’s message on the production build, 21 Dec 2026 (request LVG-18).', 810)),
        (dp / 'gallery-4-receipt.png', 1400, 810, side('The run', 'Every change is handed over, then checked from the new owner’s side',
            'The receipt goes on the request as an internal comment and names the previous owner. Here an admin used Hand over now; scheduled runs start at 5:30 pm on the last working day.',
            frame(sc / '06-receipt.png', 806, 704, (0, 0, 1400, 1400)), 'Production build, 22 Dec 2026.')),
        (dp / 'gallery-5-agent.png', 1400, 1080, side('Rovo agent and MCP', '“Is it safe to deactivate Mitch Davis?” “Not yet.”',
            'The Last Day agent answers from the real plan. An identity tool can ask the same question over MCP and gets safeToDeactivate: false, with what is left.',
            frame(sc / '11-rovo-mitch.png', 806, 970, (0, 0, 877, 877)), 'Rovo chat on the production build, 21 Dec 2026 (request LVG-17).')),
        (dp / 'devpost-thumbnail.png', 1500, 1000, cover(1500, 1000, 140, tall=True)),
        (dp / 'youtube-thumbnail.png', 1280, 720, cover(1280, 720, 104)),
        (fc / 'title-card.png', 1920, 1080, card('<h1>Last Day</h1><p>For Jira Service Management</p>')),
        (fc / 'end-card.png', 1920, 1080, card(f'{ribbons(1.15)}<h1 style="font-size:120px;margin-top:26px">Last Day</h1><p>For Jira Service Management, built on Atlassian Forge<br><b>github.com/thexplorers42/last-day</b></p>')),
    ]
    with ThreadPoolExecutor(4) as pool:
        jobs = [pool.submit(diagram, f) for f in mmds] + [pool.submit(chrome, html, out, w, h) for out, w, h, html in pages]
        for j in jobs:
            j.result()
    chrome(f'<style>{CSS}body{{width:1920px;height:1080px;display:flex;align-items:center;justify-content:center;gap:110px}}aside{{width:620px}}h1{{font-size:76px}}p{{font-size:34px;line-height:48px}}</style>'
           f'<aside><h1>How Last Day works</h1><p>Built on Atlassian Forge. Runs on Atlassian, with no outside calls.</p></aside><img src="{img(dp / "diagram-architecture.png")}" style="height:1020px">',
           fc / 'architecture-card.png', 1920, 1080)
    yt = dp / 'youtube-thumbnail.png'
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '92', str(yt), '--out', str(yt.with_suffix('.jpg'))], check=True, capture_output=True)
    yt.unlink()


if __name__ == '__main__':
    main()
