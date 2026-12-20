L = '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm'
BODY = L + '/kihon_body.html'
TITLE = 'ローカルLLMノート⑤ モデルの基本と保存：名前の読み方、量子化と品質、ファイルの形式、入手と確認、配布終了に備えるバックアップ、評価の読み方'
DESC = 'ローカルLLMのモデルの名前の読み方、量子化の大きさと品質、safetensors・GGUF・pickleの違い、Hugging FaceやOllamaでの入手と照合、配布が終わった実例、何をどう残すかのバックアップ、ライセンス、ベンチマークの読み方を、公式の説明書きと論文で調べた'
SLUG = 'local-llm-model-kihon'
CAT = 'ローカルLLMノート'
DATE = '2026-12-20'
DATE_JA = '2026年12月20日'
DISCLAIMER = '調査日の時点の情報です。モデルの配布の場所や条件、ツールの使い方は、そのあと変わることがあります。ライセンスの説明は私の読み取りで、法的な判断ではありません。'
GH = 'https://github.com/ggml-org/llama.cpp/blob/master/'
HFD = 'https://huggingface.co/docs/'
TFD = HFD + 'transformers/main/en/'
HF = 'https://huggingface.co/'
OLL = 'https://docs.ollama.com/'
AX = 'https://arxiv.org/abs/'
SRC = {
 # 名前
 'hfchat': (TFD + 'chat_templating', 'Chat templates', 'Hugging Face Transformers'),
 'hfgemma': (HF + 'blog/gemma', "Welcome Gemma - Google's new open LLM（2024年2月21日）", 'Hugging Face Blog'),
 'gemmait': (HF + 'google/gemma-4-E4B-it', 'google/gemma-4-E4B-it（モデルの説明）', 'Google（Hugging Face）'),
 'qwenbase': (HF + 'Qwen/Qwen3-8B-Base', 'Qwen/Qwen3-8B-Base（モデルの説明）', 'Qwen（Hugging Face）'),
 'qwthink': (HF + 'Qwen/Qwen3-30B-A3B-Thinking-2507', 'Qwen/Qwen3-30B-A3B-Thinking-2507（モデルの説明）', 'Qwen（Hugging Face）'),
 'qwen4': (HF + 'Qwen/Qwen4-35B-A3B', 'Qwen/Qwen4-35B-A3B（モデルの説明）', 'Qwen（Hugging Face）'),
 'gptoss20': (HF + 'openai/gpt-oss-20b', 'openai/gpt-oss-20b（モデルの説明）', 'OpenAI（Hugging Face）'),
 'gptoss': ('https://openai.com/index/introducing-gpt-oss/', 'Introducing gpt-oss（2025年8月5日）', 'OpenAI'),
 'llama4blog': ('https://ai.meta.com/blog/llama-4-multimodal-intelligence/', 'The Llama 4 herd（2025年4月5日）', 'Meta AI Blog'),
 'gemma4': ('https://gemma.ai/models/gemma-4/', 'Gemma 4 model overview', 'Google'),
 'hfqwen4blog': (HF + 'blog/qwen4', 'Welcome Qwen 4: Cutting-edge intelligence on-device（2026年12月4日）', 'Hugging Face Blog'),
 # 量子化・形式
 'hfquant': (TFD + 'quantization/overview', 'Quantization（Overview）', 'Hugging Face Transformers'),
 'hfawq': (TFD + 'quantization/awq', 'AWQ', 'Hugging Face Transformers'),
 'hfgptq': (TFD + 'quantization/gptq', 'GPTQ', 'Hugging Face Transformers'),
 'hffp8': (TFD + 'quantization/finegrained_fp8', 'Fine-grained FP8', 'Hugging Face Transformers'),
 'cudagpus': ('https://developer.nvidia.com/cuda-gpus', 'CUDA GPU Compute Capability', 'NVIDIA Developer'),
 'hfmxfp4': (TFD + 'quantization/mxfp4', 'MXFP4', 'Hugging Face Transformers'),
 'ocpmx': ('https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf', 'OCP Microscaling Formats (MX) Specification Version 1.0（2023年9月）', 'Open Compute Project'),
 'nvfp4': ('https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/', 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference（2025年6月24日）', 'NVIDIA Technical Blog'),
 'hfmlx': (HFD + 'hub/mlx', 'Using MLX at Hugging Face', 'Hugging Face Hub'),
 'hfcards': (HFD + 'hub/model-cards', 'Model Cards', 'Hugging Face Hub'),
 'hfgguf': (HFD + 'hub/gguf', 'GGUF', 'Hugging Face Hub'),
 'ggufspec': ('https://github.com/ggml-org/ggml/blob/master/docs/gguf.md', 'GGUF（docs/gguf.md）', 'ggml-org（GitHub）'),
 'ppl': (GH + 'tools/perplexity/README.md', 'Perplexity（tools/perplexity/README.md）', 'ggml-org（GitHub）'),
 'quant': (GH + 'tools/quantize/README.md', 'quantize（tools/quantize/README.md）', 'ggml-org（GitHub）'),
 'quantcpp': (GH + 'tools/quantize/quantize.cpp', 'tools/quantize/quantize.cpp（量子化の種類の一覧）', 'ggml-org（GitHub）'),
 'imatrix': (GH + 'tools/imatrix/README.md', 'llama.cpp/tools/imatrix（README.md）', 'ggml-org（GitHub）'),
 'lmsdl': ('https://lmstudio.ai/docs/app/basics/download-model', 'Download an LLM', 'LM Studio Docs'),
 'unsqwen4': ('https://unsloth.ai/docs/models/qwen4-35b-a3b', 'Qwen4 35B-A3B: How to Run Locally', 'Unsloth Docs'),
 'unsqwen4gguf': (HF + 'unsloth/Qwen4-35B-A3B-GGUF', 'unsloth/Qwen4-35B-A3B-GGUF（ファイルの一覧）', 'Unsloth（Hugging Face）'),
 'unsdyn2': ('https://unsloth.ai/docs/basics/unsloth-dynamic-2.0-ggufs', 'Unsloth Dynamic 2.0 GGUFs', 'Unsloth Docs'),
 'unsdyn3': ('https://unsloth.ai/docs/basics/dynamic-3.0-ggufs', 'Unsloth Dynamic 3.0 GGUFs', 'Unsloth Docs'),
 # ファイルの安全性・保存場所
 'safetensors': (HFD + 'safetensors/index', 'Safetensors', 'Hugging Face'),
 'staudit': (HF + 'blog/safetensors-security-audit', 'Audit shows that safetensors is safe and ready to become the default（2023年5月23日）', 'Hugging Face Blog'),
 'pickle': (HFD + 'hub/security-pickle', 'Pickle Scanning', 'Hugging Face Hub'),
 'torchload': ('https://docs.pytorch.org/docs/2.16/generated/torch.load.html', 'torch.load', 'PyTorch'),
 'mm': (GH + 'docs/multimodal.md', 'Multimodal（docs/multimodal.md）', 'ggml-org（GitHub）'),
 'ollfaq': (OLL + 'faq', 'FAQ', 'Ollama'),
 'ollsrc': ('https://github.com/ollama/ollama/blob/v0.9.0/server/modelpath.go', 'server/modelpath.go（v0.9.0）', 'Ollama（GitHub）'),
 'lmsimport': ('https://lmstudio.ai/docs/app/advanced/import-model', 'Import Models', 'LM Studio Docs'),
 # 入手と照合
 'hfcli': (HFD + 'huggingface_hub/guides/cli', 'Command Line Interface (CLI)', 'Hugging Face Hub（huggingface_hub）'),
 'hfdl': (HFD + 'huggingface_hub/guides/download', 'Download files from the Hub', 'Hugging Face Hub（huggingface_hub）'),
 'hfcliblog': (HF + 'blog/hf-cli', 'Say hello to `hf`: a faster, friendlier Hugging Face CLI（2025年7月25日）', 'Hugging Face Blog'),
 'hflfs': (HFD + 'hub/xet/legacy-git-lfs', 'Backward Compatibility with LFS', 'Hugging Face Hub'),
 'hfxet': (HFD + 'hub/xet/index', 'Xet: our Storage Backend', 'Hugging Face Hub'),
 'apiqwen4': (HF + 'api/models/ggml-org/Qwen4-35B-A3B-GGUF/tree/main', 'ggml-org/Qwen4-35B-A3B-GGUF のファイルの一覧（API）', 'Hugging Face'),
 'apigptoss': (HF + 'api/models/openai/gpt-oss-20b/tree/main', 'openai/gpt-oss-20b のファイルの一覧（API）', 'Hugging Face'),
 'apigptossinfo': (HF + 'api/models/openai/gpt-oss-20b', 'openai/gpt-oss-20b のリポジトリの情報（API）', 'Hugging Face'),
 'apigemma': (HF + 'api/models/ggml-org/gemma-4-E4B-it-GGUF/tree/main', 'ggml-org/gemma-4-E4B-it-GGUF のファイルの一覧（API）', 'Hugging Face'),
 'gated': (HFD + 'hub/models-gated', 'Gated models', 'Hugging Face Hub'),
 'tokens': (HFD + 'hub/security-tokens', 'User access tokens', 'Hugging Face Hub'),
 'ollpull': (OLL + 'api/pull', 'Pull a model', 'Ollama'),
 'ollmf': (OLL + 'modelfile', 'Modelfile Reference', 'Ollama'),
 'ollimport': (OLL + 'import', 'Importing a Model', 'Ollama'),
 'ollcli': (OLL + 'cli', 'CLI Reference', 'Ollama'),
 'ollcloud': (OLL + 'cloud/model-lifecycle', 'Cloud model lifecycle', 'Ollama'),
 # 配布が終わるリスク
 'tcwizard': ('https://techcrunch.com/2025/05/13/tencent-hires-wizardlm-team-a-microsoft-ai-group-with-an-odd-history/', 'Tencent hires WizardLM team, a Microsoft AI group with an odd history（2025年5月13日）', 'TechCrunch'),
 'm404': ('https://404media.co/microsoft-deleted-its-llm-because-it-didnt-get-a-safety-test-but-now-its-everywhere', "Microsoft Deleted Its LLM Because It Didn't Get a Safety Test, But Now It's Everywhere（2024年4月23日）", '404 Media'),
 'sd15': (HF + 'Comfy-Org/stable-diffusion-v1-5-archive', 'Comfy-Org/stable-diffusion-v1-5-archive（モデルの説明）', 'Comfy-Org（Hugging Face）'),
 'transformer': ('https://www.transformernews.ai/p/hugging-face-appears-to-be-hosting', 'Hugging Face appears to be hosting a load of models that could be used for cyber attacks（2026年11月11日）', 'Transformer'),
 'hfpolicy': (HF + 'content-policy', 'Content Policy', 'Hugging Face'),
 'hfstorage': (HFD + 'hub/storage-limits', 'Storage limits', 'Hugging Face Hub'),
 'julien': (HF + 'posts/julien-c/388331843225875', '保存容量の方針についての投稿（2024年12月10日）', 'Hugging Face'),
 # ライセンス
 'gemmaterms': ('https://gemma.ai/resources/terms/', 'Gemma Terms of Use', 'Google'),
 'gemma4apache': ('https://opensource.googleblog.com/2026/03/gemma-4-expanding-the-gemmaverse-with-apache-20.html', 'Gemma 4: Expanding the Gemmaverse with Apache 2.0（2026年4月2日）', 'Google Open Source Blog'),
 'apache': ('https://www.apache.org/licenses/LICENSE-2.0', 'Apache License, Version 2.0', 'Apache Software Foundation'),
 'llama4lic': ('https://dev.meta.ai/llama/llama4/license/', 'Llama 4 Community License Agreement', 'Meta'),
 'hflicenses': (HFD + 'hub/repositories-licenses', 'Licenses', 'Hugging Face Hub'),
 # バックアップ
 'ipa': ('https://www.ipa.go.jp/security/measures/everyday.html', '日常における情報セキュリティ対策', 'IPA（情報処理推進機構）'),
 'soumu1': ('https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/security/business/admin/13/', 'データ復旧・バックアップの管理（国民のためのサイバーセキュリティサイト）', '総務省'),
 'soumu2': ('https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/security/business/staff/09', 'データの保護・バックアップ（国民のためのサイバーセキュリティサイト）', '総務省'),
 'seagate': ('https://www.seagate.com/files/staticfiles/docs/pdf/whitepaper/tp618-ssd-tech-paper-us.pdf', 'Establishing Industry Endurance Standards for Solid State Storage（2010年11月、PDF）', 'Seagate Technology'),
 'backblaze': ('https://www.backblaze.com/blog/backblaze-drive-stats-for-q1-2026/', 'Backblaze Drive Stats for Q1 2026', 'Backblaze'),
 # 評価
 'mmlupro': (AX + '2406.01574', 'MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark（arXiv:2406.01574）', 'arXiv'),
 'gpqa': (AX + '2311.12022', 'GPQA: A Graduate-Level Google-Proof Q&amp;A Benchmark（arXiv:2311.12022）', 'arXiv'),
 'hle': (AX + '2501.14249', "Humanity's Last Exam（arXiv:2501.14249）", 'arXiv'),
 'swev': ('https://openai.com/index/introducing-swe-bench-verified/', 'Introducing SWE-bench Verified（2024年8月13日）', 'OpenAI'),
 'swestop': ('https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/', 'Why SWE-bench Verified no longer measures frontier coding capabilities（2026年2月23日）', 'OpenAI'),
 'codeeval': ('https://openai.com/index/separating-signal-from-noise-coding-evaluations/', 'Separating signal from noise in coding evaluations（2026年7月8日）', 'OpenAI'),
 'tbench': (AX + '2601.11868', 'Terminal-Bench（arXiv:2601.11868）', 'arXiv'),
 'tbenchsite': ('https://www.tbench.ai/', 'Terminal-Bench', 'Terminal-Bench'),
 'ifeval': (AX + '2311.07911', 'Instruction-Following Evaluation for Large Language Models（arXiv:2311.07911）', 'arXiv'),
 'lcb': (AX + '2403.07974', 'LiveCodeBench（arXiv:2403.07974）', 'arXiv'),
 'gsm1k': (AX + '2405.00332', 'A Careful Examination of Large Language Model Performance on Grade School Arithmetic（arXiv:2405.00332）', 'arXiv'),
 'arena': (AX + '2403.04132', 'Chatbot Arena（arXiv:2403.04132）', 'arXiv'),
 'arenaabout': ('https://arena.ai/about', 'About', 'Arena'),
 'illusion': (AX + '2504.20879', 'The Leaderboard Illusion（arXiv:2504.20879）', 'arXiv'),
 'tcmaverick': ('https://techcrunch.com/2025/04/11/metas-vanilla-maverick-ai-model-ranks-below-rivals-on-a-popular-chat-benchmark/', "Meta's vanilla Maverick AI model ranks below rivals on a popular chat benchmark（2025年4月11日）", 'TechCrunch'),
}
PHOTOS = [
 'ふたを外したハードディスク<br>画像: Mk2010／<a href="https://commons.wikimedia.org/wiki/File:Hard_disk_drive_platter,_Western_Digital_Caviar_250Gb_WD2500AAKS.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>）。縮小して掲載',
]
import sys as _s; _s.path.insert(0, L)
from series import nav as _nav
TAG = 'ローカルLLMノート 5/8'
SERIES = _nav('local-llm-model-kihon')
