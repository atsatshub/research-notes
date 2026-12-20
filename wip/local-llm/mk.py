import re, sys, html, json, urllib.parse, importlib.util

# usage: python3 -I mk.py <config.py> <base_article.html> <out.html>
cfg_path, base, outp = sys.argv[1:4]
spec = importlib.util.spec_from_file_location('cfg', cfg_path)
cfg = importlib.util.module_from_spec(spec); spec.loader.exec_module(cfg)

q = open(base, encoding='utf-8').read().replace('\r\n', '\n')
head = q[:q.index('      <section class="summary"')]
foot = q[q.index('      <aside class="disclaimer">'):]

old_slug = re.search(r'articles/([a-z0-9-]+)\.html', re.search(r'<link rel="canonical" href="([^"]+)"', head).group(1)).group(1)
old_title = re.search(r'<h1>(.*?)</h1>', head).group(1)
old_desc = re.search(r'<meta name="description" content="([^"]*)"', head).group(1)
old_cat = re.search(r'<span class="tag">(.*?)</span>', head).group(1)

head = head.replace(old_title, cfg.TITLE).replace(old_desc, cfg.DESC).replace(old_slug, cfg.SLUG)
head = head.replace(urllib.parse.quote(old_cat), urllib.parse.quote(cfg.CAT)).replace(old_cat, cfg.CAT)
head = re.sub(r'<time datetime="[0-9-]+">[^<]*</time>', f'<time datetime="{cfg.DATE}">{cfg.DATE_JA}</time>', head, count=1)
head = re.sub(r'\n\s*<li>更新日: <time[^\n]*</li>', '', head)
if getattr(cfg, 'TAG', None):
    head = re.sub(r'<span class="tag">[^<]*</span>', '<span class="tag">' + cfg.TAG + '</span>', head, count=1)
head = re.sub(r'"datePublished":"[0-9-]+"', f'"datePublished":"{cfg.DATE}"', head)
head = re.sub(r'"dateModified":"[0-9-]+"', f'"dateModified":"{cfg.DATE}"', head)

body = open(cfg.BODY, encoding='utf-8').read()
src = cfg.SRC
order = []
for k in re.findall(r'\{\{(\w+)\}\}', body):
    if k not in src:
        raise SystemExit('unknown key ' + k)
    if k not in order:
        order.append(k)
unused = [k for k in src if k not in order]
if unused:
    print('UNUSED', unused)
num = {k: i + 1 for i, k in enumerate(order)}
body = re.sub(r'\{\{(\w+)\}\}', lambda m: f'<a class="ref" href="#src-{num[m.group(1)]}">[{num[m.group(1)]}]</a>', body)

lis = []
for k in order:
    u, t, p = src[k][:3]
    extra = src[k][3] if len(src[k]) > 3 else ''
    lis.append(f'          <li id="src-{num[k]}"><a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(t, quote=False)}</a>（{p}）{extra}</li>')
photos = cfg.PHOTOS
sources = f'''
      <details class="sources-box" id="sources">
        <summary>出典（{len(order)}件）</summary>
        <p class="sources-note">閲覧日はいずれも{cfg.DATE_JA}</p>
        <ol class="sources">
{chr(10).join(lis)}
        </ol>
      </details>

      <details class="sources-box" id="photo-credits">
        <summary>写真・画像の出典（{len(photos)}件）</summary>
        <ol class="sources">
{chr(10).join('          <li>' + p + '</li>' for p in photos)}
        </ol>
      </details>

'''
foot = re.sub(r'\n\s*<p>\d{4}年\d{1,2}月\d{1,2}日更新: [^\n]*</p>', '', foot)
foot = re.sub(r'(<aside class="disclaimer">\s*<p>\s*).*?(\s*</p>)', lambda m: m.group(1) + cfg.DISCLAIMER + m.group(2), foot, count=1, flags=re.S)
if getattr(cfg, 'SERIES', None):
    foot = cfg.SERIES + '\n' + foot
out = head + body.rstrip('\n') + '\n' + sources + foot
open(outp, 'w', encoding='utf-8', newline='\r\n').write(out)
print(len(order), 'sources ->', outp)
