ITEMS = [
 ('local-llm-hajimekata', 'ローカルLLMの始め方（入門）'),
 ('local-llm-pc', 'パソコンの選び方：メモリ・VRAMの計算'),
 ('local-llm-tools', 'ツールの選び方と設定'),
 ('local-llm-strata', 'Strata：大きなMoEを家庭のGPUで'),
 ('local-llm-model-kihon', 'モデルの基本と保存・バックアップ'),
 ('local-llm-models-2026', 'モデル一覧（2026年12月）'),
 ('local-llm-uncensored', '制限を外したモデル（Uncensored）'),
 ('local-llm-katsuyou', '活用と安全'),
]
PUBLISHED = {'local-llm-hajimekata', 'local-llm-pc', 'local-llm-strata', 'local-llm-model-kihon', 'local-llm-models-2026', 'local-llm-uncensored'}
def nav(cur):
    lis = []
    for slug, name in ITEMS:
        if slug == cur:
            lis.append(f'          <li><span aria-current="page">{name}</span></li>')
        elif slug in PUBLISHED:
            lis.append(f'          <li><a href="{slug}.html">{name}</a></li>')
        else:
            lis.append(f'          <li>{name}（準備中）</li>')
    return ('      <nav class="series-nav" aria-label="ローカルLLMノート シリーズ">\n'
            '        <p class="series-nav-title">ローカルLLMノート（全8回）</p>\n        <ol>\n' + '\n'.join(lis) + '\n        </ol>\n      </nav>\n')
