BODY = '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm/str_body.html'
TITLE = 'ローカルLLMノート④ Strata：大きなMoEのモデルを家庭のGPUで動かすソフトの仕組み、必要なメモリ、対応するGPU、速さ、安全性'
DESC = 'MoEのモデルをGPU・メインメモリ・SSDに分けて置き、家庭のGPUで大きなモデルを動かすソフト「Strata」を、GitHubの説明書き・付属の文書・リリースノートで調べた。対応するGPUとOS、モデルごとのメモリの目安、開発者と利用者の速さの報告、入れ方、安全面のできていること・まだのこと'
SLUG = 'local-llm-strata'
CAT = 'ローカルLLMノート'
DATE = '2026-12-19'
DATE_JA = '2026年12月19日'
DISCLAIMER = '調査日の時点の情報です。Strataは数日おきに新しい版が出ていて、対応するGPUやモデル、メモリの目安は、そのあと変わることがあります。'
GH = 'https://github.com/Niko1221/Strata'
SRC = {
 'readme': (GH, 'Strata（リポジトリのページとREADME）', 'Niko1221（GitHub）'),
 'how': (GH + '/blob/main/docs/HOW_IT_WORKS.md', 'How does Strata work?（HOW_IT_WORKS.md）', 'Niko1221（GitHub）'),
 'older': (GH + '/blob/main/docs/OLDER_GPUS.md', 'Older GPUs (experimental)（OLDER_GPUS.md）', 'Niko1221（GitHub）'),
 'models': (GH + '/blob/main/docs/MODELS.md', 'Which model? Sizes, versions and what fits（MODELS.md）', 'Niko1221（GitHub）'),
 'safety': (GH + '/blob/main/docs/SAFETY.md', 'Is Strata safe and private?（SAFETY.md）', 'Niko1221（GitHub）'),
 'bench': (GH + '/blob/main/docs/COMMUNITY_BENCHMARKS.md', 'Community benchmark results（COMMUNITY_BENCHMARKS.md）', 'Niko1221（GitHub）'),
 'releases': (GH + '/releases', 'Releases', 'Niko1221（GitHub）'),
 'rel35': (GH + '/releases/tag/v0.2.35', 'v0.2.35（2026年12月19日）', 'Niko1221（GitHub）'),
 'trouble': (GH + '/blob/main/docs/TROUBLESHOOTING.md', 'Troubleshooting（TROUBLESHOOTING.md）', 'Niko1221（GitHub）'),
 'unofficial': ('https://stratallm.org/', 'Strata LLM（非公式のサイト）', 'stratallm.org'),
 'amd': (GH + '/blob/main/docs/AMD_HIP.md', 'AMD Radeon: the HIP backend（AMD_HIP.md）', 'Niko1221（GitHub）'),
 'install': (GH + '/blob/main/docs/INSTALL.md', 'Install Strata（INSTALL.md）', 'Niko1221（GitHub）'),
 'sc117': ('https://huggingface.co/SC117/Qwen4-35B-A3B-abliterated-Strata', 'Qwen4-35B-A3B-abliterated-Strata', 'SC117（Hugging Face）'),
 'q38fn': ('https://huggingface.co/Qwen/Qwen3.8-Flash-Next', 'Qwen3.8-Flash-Next（モデルカード）', 'Qwen（Hugging Face）'),
 'm5nano': ('https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview', 'Mistral 5 Nano Preview（モデルカード）', 'Mistral AI（Hugging Face）'),
 'dospara': ('https://www.dospara.co.jp/ai-pc/tfc-ai-strata-how-to-use-guide.html', 'Strataとは？ローカルLLMの仕組み・必要スペック・使い方を解説（2026年12月8日更新）', 'ドスパラ（株式会社サードウェーブ）'),
}
PHOTOS = [
 'VRAM 12GBのグラフィックボード（GeForce RTX 4070）<br>画像: Jacek Halicki／<a href="https://commons.wikimedia.org/wiki/File:2023_Gigabyte_GeForce_RTX_4070_Aero_OC_12GB_(1).jpg" target="_blank" rel="noopener">Wikimedia Commons</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）。縮小して掲載',
]
import sys as _s; _s.path.insert(0, '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm')
from series import nav as _nav
TAG = 'ローカルLLMノート 4/8'
SERIES = _nav('local-llm-strata')
