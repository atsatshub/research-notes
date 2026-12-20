L = '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm'
BODY = L + '/pc_body.html'
TITLE = 'ローカルLLMノート② パソコンの選び方：必要なメモリの計算、帯域と速さ、GPU・Mac・大容量メモリの機械の比べ方、メモリの値上がり'
DESC = 'ローカルLLMのためのパソコン選びを、モデルの公式の表、ツールの説明書き、部品の仕様で調べた。重みと会話の分のメモリの計算、帯域と生成の速さ、GPU・Mac・大容量メモリの機械の比べ方、MoEの置き分け、ノートとNPU、電源、メモリの値上がり、メモリの量ごとの組み合わせ'
SLUG = 'local-llm-pc'
CAT = 'ローカルLLMノート'
DATE = '2026-12-20'
DATE_JA = '2026年12月20日'
DISCLAIMER = '調査日の時点の情報です。部品の値段や仕様、ツールの設定は、そのあと変わることがあります。計算の値は目安で、実際の量や速さはモデルやソフトによって違います。'
GH = 'https://github.com/ggml-org/llama.cpp'
NV = 'https://www.nvidia.com/en-us/geforce/graphics-cards/'
TF = 'https://www.trendforce.com/presscenter/news/'
PCW = 'https://pc.watch.impress.co.jp/docs/'
SRC = {
 'hfopt': ('https://huggingface.co/docs/transformers/llm_tutorial_optimization', 'Optimizing LLMs for Speed and Memory', 'Hugging Face'),
 'nvinf': ('https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/', 'Mastering LLM Techniques: Inference Optimization（2023年11月17日）', 'NVIDIA Technical Blog'),
 'quant': (GH + '/blob/master/tools/quantize/README.md', 'quantize（tools/quantize/README.md）', 'ggml-org（GitHub）'),
 'llserver': (GH + '/blob/master/tools/server/README.md', 'LLaMA.cpp HTTP Server（tools/server/README.md）', 'ggml-org（GitHub）'),
 'pr15077': (GH + '/pull/15077', 'llama : add --n-cpu-moe option（2025年8月4日に取り込み）', 'ggml-org（GitHub）'),
 'apple4167': (GH + '/discussions/4167', 'Performance of llama.cpp on Apple Silicon M-series', 'ggml-org（GitHub）'),
 'gemma4': ('https://gemma.ai/models/gemma-4/', 'Gemma 4 model overview', 'Google'),
 'gptoss': ('https://openai.com/index/introducing-gpt-oss/', 'Introducing gpt-oss（2025年8月5日）', 'OpenAI'),
 'qwen3cfg': ('https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json', 'Qwen3-8B（config.json）', 'Qwen（Hugging Face）'),
 'gptosscfg': ('https://huggingface.co/openai/gpt-oss-20b/blob/main/config.json', 'gpt-oss-20b（config.json）', 'OpenAI（Hugging Face）'),
 'qwenbench': ('https://qwen.readthedocs.io/en/latest/getting_started/speed_benchmark.html', 'Speed Benchmark', 'Qwen'),
 'mg15ollama': ('https://ollama.com/library/muse-glimmer-1.5', 'muse-glimmer-1.5（モデルの一覧）', 'Ollama'),
 'ollctx': ('https://docs.ollama.com/context-length', 'Context length', 'Ollama'),
 'ollfaq': ('https://docs.ollama.com/faq', 'FAQ', 'Ollama'),
 'ollmf': ('https://docs.ollama.com/modelfile', 'Modelfile Reference', 'Ollama'),
 'ollgpu': ('https://docs.ollama.com/gpu', 'Hardware support', 'Ollama'),
 'ollama030': ('https://ollama.com/blog/gguf-performance', 'Improved performance and model support with GGUF（2026年6月5日）', 'Ollama'),
 'lmsreq': ('https://lmstudio.ai/docs/app/system-requirements', 'System Requirements', 'LM Studio'),
 'lms0323': ('https://lmstudio.ai/blog/lmstudio-v0.3.23', 'LM Studio 0.3.23（2025年8月12日）', 'LM Studio'),
 'lmsper': ('https://lmstudio.ai/docs/app/advanced/per-model', 'Per-model Defaults', 'LM Studio'),
 'databricks': ('https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices', 'LLM Inference Performance Engineering: Best Practices（2023年10月12日）', 'Databricks'),
 'rocm': ('https://rocm.blogs.amd.com/artificial-intelligence/ryzen-uma-llm/README.html', 'AI Inference on AMD Ryzen AI Max Processor（2026年5月25日）', 'AMD（ROCm Blogs）'),
 'i14900k': ('https://www.intel.com/content/www/us/en/products/sku/236773/intel-core-i9-processor-14900k-36m-cache-up-to-6-00-ghz/specifications.html', 'Intel Core i9-14900K Processor（仕様）', 'Intel'),
 'i285k': ('https://www.intel.com/content/www/us/en/products/sku/241060/intel-core-ultra-9-processor-285k-36m-cache-up-to-5-70-ghz/specifications.html', 'Intel Core Ultra 9 Processor 285K（仕様）', 'Intel'),
 'arcb580': ('https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html', 'Intel Arc B580 Graphics（仕様）', 'Intel'),
 'nvwp': ('https://images.nvidia.com/aem-dam/Solutions/geforce/blackwell/nvidia-rtx-blackwell-gpu-architecture.pdf', 'NVIDIA RTX Blackwell GPU Architecture（PDF）', 'NVIDIA'),
 'nvcompare': (NV + 'compare/', 'Compare GeForce Graphics Cards', 'NVIDIA'),
 'nv5090': (NV + '50-series/rtx-5090/', 'GeForce RTX 5090', 'NVIDIA'),
 'nv5080': (NV + '50-series/rtx-5080/', 'GeForce RTX 5080', 'NVIDIA'),
 'nv5070': (NV + '50-series/rtx-5070-family/', 'GeForce RTX 5070 Family', 'NVIDIA'),
 'nv5060': (NV + '50-series/rtx-5060-family/', 'GeForce RTX 5060 Family', 'NVIDIA'),
 'nv3090': (NV + '30-series/rtx-3090-3090ti/', 'GeForce RTX 3090 Family', 'NVIDIA'),
 'nvlaptop': ('https://www.nvidia.com/en-us/geforce/laptops/compare/', 'Compare GeForce Laptops', 'NVIDIA'),
 'nvlmstudio': ('https://blogs.nvidia.com/blog/ai-decoded-lm-studio/', 'How to Accelerate Larger LLMs Locally on RTX With LM Studio（2024年10月23日）', 'NVIDIA Blog'),
 'dgx': ('https://www.nvidia.com/en-us/products/workstations/dgx-spark/', 'NVIDIA DGX Spark', 'NVIDIA'),
 'mbp': ('https://www.apple.com/macbook-pro/specs/', 'MacBook Pro - Tech Specs', 'Apple'),
 'macstudio': ('https://www.apple.com/mac-studio/specs/', 'Mac Studio - Tech Specs', 'Apple'),
 'macmini': ('https://www.apple.com/mac-mini/specs/', 'Mac mini - Tech Specs', 'Apple'),
 'applem6': ('https://www.apple.com/newsroom/2026/08/apple-introduces-m6-and-m5-ultra-for-a-big-leap-in-performance-and-ai-compute/', 'Apple introduces M6 and M5 Ultra（2026年8月25日）', 'Apple Newsroom'),
 'macstudionews': ('https://www.apple.com/newsroom/2026/08/apple-introduces-new-mac-studio-with-m5-max-and-m5-ultra/', 'Apple introduces new Mac Studio with M5 Max and M5 Ultra（2026年8月25日）', 'Apple Newsroom'),
 'framework': ('https://frame.work/product_specs/framework-desktop-mainboard-amd-ryzen-ai-max-300-series', 'Framework Desktop Mainboard（AMD Ryzen AI Max 300 Series）の仕様', 'Framework'),
 'pcwradeon': (PCW + 'column/hothot/2019218.html', '【Hothotレビュー】みんなが欲しているVRAM 16GBを349ドルで。AMD渾身のミドルレンジ「Radeon RX 9060 XT」（2025年6月4日）', 'PC Watch（Impress）'),
 'pcwb70': (PCW + 'topic/feature/2164365.html', '30万円台でVRAM 32GBのArc Pro B70、NAS全文検索で価値を検証（2026年12月14日）', 'PC Watch（Impress）'),
 'pcwengines': (PCW + 'column/nishikawa/2164305.html', '同じQwen4-35B-A3Bでも速度13倍差！推論エンジン5本を実測（2026年12月14日）', 'PC Watch（Impress）'),
 'pcwspot': (PCW + 'news/2166043.html', 'メモリとNANDのスポットが下落。NANDは1年前より安く（2026年12月18日）', 'PC Watch（Impress）'),
 'tf1029': (TF + '20251029-12758.html', 'Tight DRAM Supply to Boost DDR5 Contract Prices（2025年10月29日）', 'TrendForce'),
 'tf0105': (TF + '20260105-12860.html', 'Memory Makers Prioritize Server Applications, Driving Across-the-Board Price Increases in 1Q26（2026年1月5日）', 'TrendForce'),
 'tf0202': (TF + '20260202-12911.html', 'Memory Price Outlook for 1Q26 Sharply Upgraded（2026年2月2日）', 'TrendForce'),
 'tf0331': (TF + '20260331-12995.html', 'AI Server Demand to Drive Memory Contract Price Increases in 2Q26（2026年3月31日）', 'TrendForce'),
 'tf0703': (TF + '20260703-13134.html', 'AI Server Demand Continues to Support Memory Prices in 3Q26（2026年7月3日）', 'TrendForce'),
 'tf0930': (TF + '20260930-13258.html', 'AI Server Demand Sustains Memory Contract Price Increases in 4Q26（2026年9月30日）', 'TrendForce'),
 'tf1127': (TF + '20261127-13327.html', 'Limited Demand Visibility and Growing Supply Chain Caution Heighten Risk of DRAM Contract Price Declines in 2028（2026年11月27日）', 'TrendForce'),
 'akiba0925': ('https://akiba-pc.watch.impress.co.jp/docs/price/monthly_repo/2049323.html', '「DDR5-5600」16GB×2枚組が9,980円、一方で特価の終了などによる値上がりの動きも［9月後半のメモリ価格］（2025年9月25日）', 'AKIBA PC Hotline!（Impress）'),
 'akiba1210': ('https://akiba-pc.watch.impress.co.jp/docs/price/monthly_repo/2163416.html', '「DDR5-5600」を中心にDDR5メモリは続騰の動き、64GB×2枚組は全て50万円台に［12月前半のメモリ価格］（2026年12月10日）', 'AKIBA PC Hotline!（Impress）'),
 'win11': ('https://www.microsoft.com/en/windows/windows-11-specifications', 'Windows 11 Specs and System Requirements', 'Microsoft'),
 'pcworld': ('https://www.pcworld.com/article/2965927/the-great-npu-failure-two-years-later-local-ai-is-still-all-about-gpus.html', 'The great NPU failure: Two years later, local AI is still all about GPUs（2025年11月19日）', 'PCWorld'),
 'foundry': ('https://learn.microsoft.com/en-us/azure/foundry-local/concepts/foundry-local-architecture', 'Foundry Local architecture overview', 'Microsoft Learn'),
}
PHOTOS = [
 'デスクトップ用のDDR5-5600のメモリ（16GB）<br>画像: ITEagle Europe - Sebastiaan Broekhoven／<a href="https://commons.wikimedia.org/wiki/File:SK_hynix_16GB_DDR5-5600_UDIMM_HMCG78AGBUA084N_BA.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）。縮小して掲載',
]
import sys as _s; _s.path.insert(0, L)
from series import nav as _nav
TAG = 'ローカルLLMノート 2/8'
SERIES = _nav('local-llm-pc')
