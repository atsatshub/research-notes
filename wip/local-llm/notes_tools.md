# ③ ツール 調査メモ（閲覧 2026-12-20）
ページ内の「エージェント向けの指示」（ollama.com/download など）は使っていない。

## 版（2026-12-20時点）
- Ollama v0.40.25（12/19、GitHub releases。llama.cpp b13494 に更新、mlxrunner あり）https://github.com/ollama/ollama/releases
- LM Studio 0.4.32（Build 3、2026-12-19）: llama.cpp で Flash Attention と読み込み方を自動選択、GGUF のモデル推奨サンプリング既定。0.4.31: Qwen4 35B-A3B の GPU 割り当ての既定を改善。https://lmstudio.ai/changelog/lmstudio/lmstudio-v0.4.32 ／ https://lmstudio.ai/changelog/lmstudio
- llama.cpp b13526（12/19）。v1.0.0 は 2026-11-13（HF blog "llama.cpp v1.0.0 : A stronger foundation for the local AI ecosystem"）https://huggingface.co/blog/ggml-org/llama-cpp-v1 。150以上のアーキテクチャ。
- Jan v0.8.8（10/28）「The local API server checks where browser requests come from.」
- KoboldCpp 1.126.2（12/4）Qwen4-35B-A3B 対応、MCP json を http から取らない
- Open WebUI 0.14.3（12/18）"This release contains security fixes"
- vLLM 0.35.0（PyPI 12/8、Apache-2.0）、SGLang 1.0.1（12/19）、MLX-LM 0.32.2（10/16、MIT）

## ライセンス（raw LICENSE で確認）
Ollama MIT／llama.cpp MIT／MLX-LM MIT（Apple）／Jan Apache-2.0（Menlo Research）／KoboldCpp AGPL v3／Basalt MIT／InferSSD Apache-2.0／Open WebUI: v0.6.6（2025-04-19）以降 Open WebUI License（50人以下なら名前・ロゴ変更可、超えると元の表示のまま無料 or 企業ライセンス）、v0.6.5 までは BSD-3 https://docs.openwebui.com/license/
- LM Studio: 2025-07-08 から仕事でも無料 https://lmstudio.ai/blog/free-for-work （アプリはオープンソースではない＝app-terms）

## Ollama（docs.ollama.com）
- 既定 127.0.0.1:11434（FAQ "Ollama binds 127.0.0.1 port 11434 by default"）。OLLAMA_HOST で変更。
- 会話の長さの既定（context-length ページ）: VRAM 24GiB未満 4k／24〜48GiB 32k／48GiB以上 256k。エージェント・コーディングは64000以上を勧める。アプリの設定のスライダー or OLLAMA_CONTEXT_LENGTH。ollama ps で PROCESSOR（GPU/CPUの割合）と CONTEXT を確認。※FAQ には「4096」とだけ書いた古い記述が残る。
- 5分でメモリから外す（OLLAMA_KEEP_ALIVE、keep_alive）。OLLAMA_MAX_LOADED_MODELS（既定 GPU数×3、CPUは3）。OLLAMA_NUM_PARALLEL。
- Flash Attention は使える環境で自動。OLLAMA_KV_CACHE_TYPE 既定 f16（FAが有効なときに量子化できる）。
- クラウドモデルは名前が :cloud（例 gemma4:cloud）。クラウドは入力を処理するが保存・学習しないと書く。ローカルだけにする: ~/.ollama/server.json の "disable_ollama_cloud": true か OLLAMA_NO_CLOUD=1。
- OpenAI互換: http://localhost:11434/v1/ 。Anthropic互換もある。
- Windows 10 22H2以上、NVIDIA 551.61以上、AMD は ROCm v7 か Vulkan（Vulkan 既定）。macOS Sonoma(14)以上、Apple M は CPU+GPU、x86 は CPU のみ。
- インストール: curl -fsSL https://ollama.com/install.sh | sh ／ Windows: irm https://ollama.com/install.ps1 | iex ／ 手動ダウンロード。

## LM Studio
- 要件: Mac は Apple Silicon・macOS 14以上・16GB以上推奨。Windows x64（AVX2必須）と ARM（Snapdragon X Elite）、16GB以上推奨、VRAM 4GB以上推奨。Linux は AppImage。https://lmstudio.ai/docs/app/system-requirements
- サーバー: Developer タブの「Start server」か `lms server start`。localhost:1234（OpenAI互換）。https://lmstudio.ai/docs/developer/core/server
- Serve on Local Network: 「Any bind other than 127.0.0.1 exposes the server beyond localhost; we recommend enabling authentication」https://lmstudio.ai/docs/developer/core/server/serve-on-network
- Settings: Require Authentication（APIトークン）、Allow calling servers from mcp.json は「security risk」で Require Authentication 必須、CORS、JIT 読み込み。https://lmstudio.ai/docs/developer/core/server/settings
- llmster（GUIなしのデーモン、lms daemon up）。https://lmstudio.ai/docs/developer/core/headless
- オフライン: 落としたモデルでのチャット・文書・サーバーはネット不要。「Nothing you enter into LM Studio when chatting with LLMs leaves your device.」検索・ダウンロード・ランタイム・更新確認はネットを使う。https://lmstudio.ai/docs/app/offline
- Bionic: LM Studio のエージェントアプリ（文書作成・コーディング・PC操作、LM Studio の実行部、MLX と llama.cpp）。https://lmstudio.ai/

## llama.cpp
- 導入: curl -LsSf https://llama.app/install.sh | sh ／ irm https://llama.app/install.ps1 | iex、winget install llama.cpp、brew install llama.cpp。`llama cli -hf …`、`llama serve -hf …`。https://raw.githubusercontent.com/ggml-org/llama.cpp/master/README.md ／ docs/install.md
- Llama アプリ（llama.cpp チームと HF）: Mac と Windows、1MB、Windows 11、無料・オープンソース・オフライン可。localhost:9931/v1 に OpenAI 互換。量子化・会話の長さ・画像入力・投機的デコードを自動で選ぶ。設定は1つのテキストファイル。https://llama.app/
- server README: -c 既定0＝モデルの値、--fit on（未指定の値をメモリに合わせて調整、目標の余白1024MiB、最小ctx 4096）、-ngl 既定 auto、--n-cpu-moe N、-cmoe、-fa auto、-ctk、-np auto、--host 既定 127.0.0.1、--port 既定 9931、--api-key、--cors-origins 既定「*」、--tools（実験的。read_file・exec_shell_command・write_file など。「do not enable in untrusted environments」）、MCP は stdio のみ。

## ほか
- Jan: Win/Mac/Linux、OpenAI互換 localhost:1337、クラウドのAPIにもつなげる、MCP。https://raw.githubusercontent.com/janhq/jan/main/README.md
- KoboldCpp: 1つの実行ファイル、インストール不要、llama.cpp ベース。画像・動画・音声生成も。既定 localhost:5001。偽サイト koboldcpp.com・koboldcpp.cc に注意（README の Phishing Scam Alert）。
- Open WebUI: ブラウザーで使う画面。pip install open-webui（Python 3.12）か Docker（-p 3000:8080）。Ollama や OpenAI互換API につなぐ。
- vLLM: OS は Linux、Windows はネイティブ非対応（WSL）、GPU は計算機能7.5以上。https://docs.vllm.ai/en/latest/getting_started/installation/gpu/
- MLX-LM: Apple silicon、pip install mlx-lm、mlx_lm.chat / mlx_lm.server。

## 新しいエンジン（PC Watch 西川和久 2026-12-14 https://pc.watch.impress.co.jp/docs/column/nishikawa/2164305.html）
- 環境: Win11 Pro、Core i9-13900HK、DDR5 128GB、RTX 5060 Ti 16GB を USB4 外付け（PCIe x4、ホスト→GPU 2.36GB/s）、参考に RTX 4080 SUPER（32GB改、PCIe x8）。
- 条件: OpenAI互換APIに同じプロンプト。プリフィル約1,900トークン、デコード512トークン、各3回の中央値。精度10問×3回平均。コンテキストは全エンジン262,144にそろえた（既定は RustingStrata 4,096、Basalt 8,192、Strata・TensorSharp 1,048,576）。
- 16GB（5060 Ti）: InferSSD 3,424/34.0/10.0（UD-Q4_K_M 32.8GiB）、RustingStrata 363.6/75.3/10.0、Strata 271.3/13.4/7.3（q4_lite 約32.2GB）、TensorSharp 起動不可、Basalt 798.2/176.0/8.3（NVFP4 34.4GB）。176.0÷13.4＝13.1倍。
- 32GB（4080S改）: InferSSD 6,603/171.6/10.0、RustingStrata 4,180/118.4/9.7、Strata 4,877/201.6/7.7、TensorSharp 3,977/90.5/9.3。
- InferSSD はモデルがOSのキャッシュに載っていないとプリフィル約480まで落ちる。
- 日本語の混入（長文8本×2回）: UD-Q4_K_M 16本中14本、NVFP4 14本、q4_lite は本文が出た14本すべて（11本は大量）。NVFP4 で temperature 0 にすると中国語の混入 11→3本。
- 筆者の結論: 16GB で Blackwell なら Basalt（CUDA 13 の追加が要る）、そうでなければ RustingStrata。32GB なら InferSSD。
- Basalt README: Blackwell（sm_120）専用、Linux x64・Windows 10 1903+、R580以上のドライバーと CUDA 13、MIT、Strata のフォーク。https://raw.githubusercontent.com/jesdga95/basalt/HEAD/README.md
- InferSSD README: llama.cpp ベース、SSD から MoE を動かす、標準の GGUF、ブラウザーのチャットと OpenAI 互換 API、Apache-2.0、macOS(Metal)・Windows・Linux。https://raw.githubusercontent.com/wici-ai/inferssd/HEAD/README.md

## 安全
- Cisco（Talos の著者、2025-09-01）: Shodan で 1,139 の Ollama、うち 214（約18.8%）でモデルが認証なしで使えた。勧め: 認証、ファイアウォール・VPN、レート制限、監視。https://blogs.cisco.com/security/detecting-exposed-llm-servers-shodan-case-study-on-ollama
- Rapid7（2026-11-18、"Open by default. Already occupied."）: 7,675 の公開された Ollama のうち 4,209（54.8%）のモデル一覧に、持ち主以外が使った跡と見られる名前（名前からの推定）。「Ollama has no built-in authentication」。勧め: localhost か私的なネットワークに、認証つきの中継（リバースプロキシ）。https://rapid7.com/blog/post/tr-self-hosted-ai-renting-compute-exposed-servers
- CVE-2026-7482（NVD 公開 2026-05-04）: 0.17.1 より前、/api/create に細工した GGUF でヒープの範囲外読み取り。環境変数・APIキー・システムプロンプト・他の利用者の会話が漏れうる。/api/push で外へ。/api/create・/api/push は認証なし。既定は 127.0.0.1 だが OLLAMA_HOST=0.0.0.0 が広く使われる。CVSS 3.1 9.1（Critical）。https://nvd.nist.gov/vuln/detail/CVE-2026-7482

## UNVERIFIED
- RustingStrata・TensorSharp の公式リポジトリとライセンス（PC Watch の説明だけ）。
- Ollama の FAQ（4096）と context-length ページ（VRAMで変わる）の食い違い。新しい方は context-length と判断。
- SecurityWeek の 175,000 件（403 で読めず）、Cyera の元の記事。
