import re, sys, html
REF = re.compile(r'<a class="ref" href="#src-\d+">\[\d+\]</a>')
BANNED = re.compile(r"筆者|確かめたい|しましょう|ぜひ|いかがでしたか|ポイントです|重要です|この記事で|まとめました|この記事は|ご確認|ください。|最新情報")
def plain(s):
    return html.unescape(re.sub(r"<[^>]+>", "", REF.sub("", s))).strip()
for path in sys.argv[1:]:
    s = open(path, encoding='utf-8').read()
    main = s[s.index('<section class="summary"'):s.index('<details class="sources-box" id="sources">')]
    print('==', path)
    summ = main[:main.index('</section>')]
    for li in re.findall(r'<li>(.*?)</li>', summ, re.S):
        t = plain(li)
        if len(t) > 45: print('SUMMARY>45', len(t), t)
    for p in re.findall(r'<p class="item-point">(.*?)</p>', main, re.S):
        t = plain(p)
        if len(t) > 35: print('POINT>35', len(t), t)
    for blk in re.findall(r'<details class="item-more">(.*?)</details>', main, re.S):
        for li in re.findall(r'<li>(.*?)</li>', blk, re.S):
            t = plain(li)
            if len(t) > 45: print('MORE>45', len(t), t)
    # strong per sentence
    for unit in re.findall(r'<(?:p|li|dd|td)[^>]*>(.*?)</(?:p|li|dd|td)>', main, re.S):
        for sent in re.split(r'(?<=。)', unit):
            if sent.count('<strong>') > 1: print('STRONG>1', plain(sent))
    txt = plain(main)
    for m in BANNED.finditer(txt):
        print('BANNED', m.group(0), txt[max(0, m.start()-20):m.end()+10].replace('\n', ' '))
    # consecutive same endings within paragraphs
    for unit in re.findall(r'<p>(.*?)</p>', main, re.S):
        sents = [x for x in re.split(r'(?<=。)', plain(unit)) if x.strip()]
        ends = [x.strip()[-3:] for x in sents]
        for i in range(len(ends) - 2):
            if ends[i] == ends[i+1] == ends[i+2]:
                print('SAME-END x3', ends[i], '|', plain(unit)[:60])
    for m in re.finditer(r'とされ|としてい', txt):
        print('TOSARE', txt[max(0, m.start()-20):m.end()+5].replace('\n', ' '))
    print('strong count', main.count('<strong>'))
