L = '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm'
BODY = L + '/tools_body.html'
TITLE = 'ローカルLLMノート③ ツールの選び方と設定：Ollama・LM Studio・llama.cpp・新しいエンジンの違い、会話の長さと置き方、外に開かない使い方'
DESC = 'ローカルLLMを動かすツール（Ollama・LM Studio・llama.cpp・Jan・KoboldCpp・Open WebUIなど）の違い、会話の長さやGPUへの置き方の初期値、新しいエンジンの実測、外から届く設定の危なさを、公式の説明書きと実測の記事で調べました。'
SLUG = 'local-llm-tools'
CAT = 'ローカルLLMノート'
DATE = '2026-12-20'
DATE_JA = '2026年12月20日'
DISCLAIMER = '調査日の時点の情報です。ツールの版や初期の設定、ライセンスは、そのあと変わることがあります。ライセンスの説明は私の読み方で、法的な判断ではありません。'
OLL = 'https://docs.ollama.com/'
LMS = 'https://lmstudio.ai/'
GH = 'https://github.com/'
LLB = GH + 'ggml-org/llama.cpp/blob/master/'
SRC = {
 # Ollama
 'ollfaq': (OLL + 'faq', 'Local FAQ', 'Ollama'),
 'ollctx': (OLL + 'context-length', 'Context length', 'Ollama'),
 'ollwin': (OLL + 'windows', 'Windows', 'Ollama'),
 'ollmac': (OLL + 'macos', 'macOS', 'Ollama'),
 'ollopenai': (OLL + 'api/openai-compatibility', 'OpenAI compatibility', 'Ollama'),
 'olldl': ('https://ollama.com/download', 'Download Ollama', 'Ollama'),
 'ollrel': (GH + 'ollama/ollama/releases/tag/v0.40.25', 'Release v0.40.25（2026年12月19日）', 'Ollama（GitHub）'),
 'olllic': (GH + 'ollama/ollama/blob/main/LICENSE', 'LICENSE', 'Ollama（GitHub）'),
 # LM Studio
 'lmshome': (LMS + 'bionic', 'LM Studio Bionic - Agent for Work and Code', 'LM Studio（Element Labs）'),
 'lmsreq': (LMS + 'docs/app/system-requirements', 'System Requirements', 'LM Studio（Element Labs）'),
 'lmsoffline': (LMS + 'docs/app/offline', 'Offline Operation', 'LM Studio（Element Labs）'),
 'lmsserver': (LMS + 'docs/developer/core/server', 'LM Studio as a Local LLM API Server', 'LM Studio（Element Labs）'),
 'lmsnet': (LMS + 'docs/developer/core/server/serve-on-network', 'Serve on Local Network', 'LM Studio（Element Labs）'),
 'lmsset': (LMS + 'docs/developer/core/server/settings', 'Server Settings', 'LM Studio（Element Labs）'),
 'lmshl': (LMS + 'docs/developer/core/headless', 'Run LM Studio as a service (headless)', 'LM Studio（Element Labs）'),
 'lmsoai': (LMS + 'docs/developer/openai-compat', 'OpenAI Compatibility Endpoints', 'LM Studio（Element Labs）'),
 'lmswork': (LMS + 'blog/free-for-work', 'LM Studio is free for use at work（2025年7月8日）', 'LM Studio（Element Labs）'),
 'lmsterms': (LMS + 'app-terms', 'Terms of Use（アプリの利用規約）', 'LM Studio（Element Labs）'),
 'lms0432': (LMS + 'changelog/lmstudio/lmstudio-v0.4.32', 'LM Studio 0.4.32（2026年12月19日）', 'LM Studio（Element Labs）'),
 'lms0431': (LMS + 'changelog/lmstudio', 'Changelog（LM Studio 0.4.31）', 'LM Studio（Element Labs）'),
 # llama.cpp
 'llreadme': (GH + 'ggml-org/llama.cpp', 'llama.cpp（README）', 'ggml-org（GitHub）'),
 'llinstall': (LLB + 'docs/install.md', 'Install pre-built version of llama.cpp（docs/install.md）', 'ggml-org（GitHub）'),
 'llserver': (LLB + 'tools/server/README.md', 'LLaMA.cpp HTTP Server（tools/server/README.md）', 'ggml-org（GitHub）'),
 'lllic': (LLB + 'LICENSE', 'LICENSE', 'ggml-org（GitHub）'),
 'llrel': (GH + 'ggml-org/llama.cpp/releases/tag/b13526', 'Release b13526（2026年12月19日）', 'ggml-org（GitHub）'),
 'llv1': ('https://huggingface.co/blog/ggml-org/llama-cpp-v1', 'llama.cpp v1.0.0 : A stronger foundation for the local AI ecosystem（2026年11月13日）', 'Hugging Face Blog'),
 'llapp': ('https://llama.app/', 'Llama', 'llama.cppのチームとHugging Face'),
 # そのほか
 'jan': (GH + 'janhq/jan', 'Jan（README）', 'Menlo Research（GitHub）'),
 'janlic': (GH + 'janhq/jan/blob/main/LICENSE', 'LICENSE', 'Menlo Research（GitHub）'),
 'janrel': (GH + 'janhq/jan/releases/tag/v0.8.8', 'Release v0.8.8（2026年10月28日）', 'Menlo Research（GitHub）'),
 'kcpp': (GH + 'LostRuins/koboldcpp', 'KoboldCpp（README・LICENSE）', 'LostRuins（GitHub）'),
 'kcpphost': (GH + 'LostRuins/koboldcpp/blob/concedo/koboldcpp.py', 'koboldcpp.py（--host の説明）', 'LostRuins（GitHub）'),
 'kcpprel': (GH + 'LostRuins/koboldcpp/releases/tag/v1.126.2', 'Release koboldcpp-1.126.2（2026年12月4日）', 'LostRuins（GitHub）'),
 'owui': (GH + 'open-webui/open-webui', 'Open WebUI（README）', 'Open WebUI（GitHub）'),
 'owuilic': ('https://docs.openwebui.com/license/', 'License', 'Open WebUI'),
 'owuiserve': (GH + 'open-webui/open-webui/blob/main/backend/open_webui/__init__.py', 'backend/open_webui/__init__.py（serve の初期値）', 'Open WebUI（GitHub）'),
 'dockerport': ('https://docs.docker.com/engine/network/port-publishing/', 'Port publishing and mapping', 'Docker Docs'),
 'owuirel': (GH + 'open-webui/open-webui/releases/tag/v0.14.3', 'Release v0.14.3（2026年12月18日）', 'Open WebUI（GitHub）'),
 'vllmgpu': ('https://docs.vllm.ai/en/latest/getting_started/installation/gpu/', 'GPU（Installation）', 'vLLM'),
 'vllmpypi': ('https://pypi.org/project/vllm/', 'vllm', 'PyPI'),
 'mlxlm': (GH + 'ml-explore/mlx-lm', 'MLX LM（README・LICENSE）', 'Apple（ml-explore、GitHub）'),
 # 新しいエンジン
 'pcwengines': ('https://pc.watch.impress.co.jp/docs/column/nishikawa/2164305.html', '同じQwen4-35B-A3Bでも速度13倍差！推論エンジン5本を実測（2026年12月14日）', 'PC Watch（Impress）'),
 'basalt': (GH + 'jesdga95/basalt', 'Basalt（README）', 'Basalt（GitHub）'),
 'basaltlic': (GH + 'jesdga95/basalt/blob/HEAD/LICENSE', 'LICENSE', 'Basalt（GitHub）'),
 'inferssd': (GH + 'wici-ai/inferssd', 'InferSSD（README）', 'wici-ai（GitHub）'),
 'inferssdlic': (GH + 'wici-ai/inferssd/blob/HEAD/LICENSE', 'LICENSE', 'wici-ai（GitHub）'),
 # 安全
 'cisco': ('https://blogs.cisco.com/security/detecting-exposed-llm-servers-shodan-case-study-on-ollama', 'Detecting Exposed LLM Servers: A Shodan Case Study on Ollama（2025年9月1日）', 'Cisco Blogs'),
 'rapid7': ('https://rapid7.com/blog/post/tr-self-hosted-ai-renting-compute-exposed-servers', 'Open by default. Already occupied.（2026年11月18日）', 'Rapid7'),
 'nvd7482': ('https://nvd.nist.gov/vuln/detail/CVE-2026-7482', 'CVE-2026-7482 Detail', 'NVD（米国国立標準技術研究所）'),
}
PHOTOS = [
 'ネットワーク機器のLANの差し込み口<br>画像: Ben Franske／<a href="https://commons.wikimedia.org/wiki/File:RJ45_Switch_Ports.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）。縮小して掲載',
]
import sys as _s; _s.path.insert(0, L)
from series import nav as _nav
TAG = 'ローカルLLMノート 3/8'
SERIES = _nav('local-llm-tools')
