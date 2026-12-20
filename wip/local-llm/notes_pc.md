# ② パソコンの選び方：メモリ・VRAMの計算 — 調査メモ（2026-12-19〜20 調査）

凡例: 各事実のあとに URL。引用は原文のまま短く。閲覧日は特記なければ 2026-12-19〜20。
UNVERIFIED = 一次情報で確認できなかったもの。（計算）= 筆者の計算で、出典の数字ではない。

---------------------------------------------------------------------
## 1. モデルに必要なメモリ

### 1-1. 1パラメータあたりのバイト数（精度別）
- [F1] Hugging Face Transformers docs「Optimizing LLMs for Speed and Memory」（発行: Hugging Face、ページに日付なし）
  - "Loading the weights of a model having X billion parameters requires roughly 4 * X GB of VRAM in float32 precision"
  - "Loading the weights of a model having X billion parameters requires roughly 2 * X GB of VRAM in bfloat16/float16 precision"
  - 例: "Llama-2-70b requires 2 * 70 GB = 140 GB VRAM"
  - "For shorter text inputs (less than 1024 tokens), the memory requirement for inference is very much dominated by the memory requirement to load the weights."
  - octocoder（15.5B）実測: bf16 約29GB（"29.0260648727417"）→ 8bit 約15.2GB（"15.219234466552734"）→ 4bit "Just 9.5GB!"
    - （計算）4bit なら理論上 15.5B×0.5byte=7.75GB。実測 9.5GB との差が「量子化の付帯データ＋その他」のオーバーヘッドの例になる。
  - 注意: 同ページ "inference time is often **not** reduced when using quantized weights, but rather increases." は Transformers/bitsandbytes（計算時に逆量子化）の話。llama.cpp の量子化表では量子化ほど生成が速い（F3）ので、記事では混ぜない。
  - URL: https://huggingface.co/docs/transformers/llm_tutorial_optimization
- [F2] NVIDIA Technical Blog「Mastering LLM Techniques: Inference Optimization」（Shashank Verma, Neal Vaidya、2023-11-17）
  - "a model with 7 billion parameters (such as Llama 2 7B), loaded in 16-bit precision (FP16 or BF16) would take roughly 7B * sizeof(FP16) ~= 14 GB in memory."
  - URL: https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/
- [F3] llama.cpp「tools/quantize/README.md」（ggml-org、GitHub、閲覧 2026-12-20）Llama-3.1-8B の表（bits/weight と GiB と生成速度）
  - | IQ4_XS | 4.4597 | 4.17 GiB | tg 77.51 t/s |
  - | Q2_K | 3.1593 | 2.95 | 79.85 |
  - | Q3_K_M | 3.9960 | 3.74 | 71.68 |
  - | Q4_K_M | 4.8944 | 4.58 | 71.93 |
  - | Q5_K_M | 5.7036 | 5.33 | 67.23 |
  - | Q6_K | 6.5633 | 6.14 | 58.67 |
  - | Q8_0 | 8.5008 | 7.95 | 50.93 |
  - | F16 | 16.0005 | 14.96 | 29.17 |
  - → Q4_K_M は「4bit」でも実際は約4.9ビット/重み（≒0.61バイト）。Q8_0 は約8.5ビット（≒1.06バイト）。
  - サイズ例表: "8B | 32.1 GB | 4.9 GB" / "70B | 280.9 GB | 43.1 GB" / "405B | 1,625.1 GB | 249.1 GB"（Original size は FP32 相当、右が Q4_K_M）
  - "At the moment, memory and disk requirements are the same."
  - 生成速度（t/s）が F16 29.17 → Q4_K_M 71.93 と、ファイルが小さいほど速い（同じ GPU で、読む量が減るため。→第2章の根拠の補強）。測定 GPU はこの README の表からは読み取れていない（UNVERIFIED: 測定機種）。
  - URL: https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md
- （計算）早見: 必要メモリ(GB) ≒ パラメータ数(B) × ビット/重み ÷ 8。例: 30B × 4.89 ÷ 8 ≒ 18.3GB（Q4_K_M）、8B × 16 ÷ 8 = 16GB（F16）。これに KV キャッシュと作業領域を足す。

### 1-2. 公式のメモリ表・要件
- [F4] Gemma 4 モデル概要（発行: Google、gemma.ai）「Approximate GPU or TPU memory required to load Gemma 4 models based on parameter count, quantization level ... and 20% overhead of loading additional things.」
  | モデル | BF16 | SFP8 | Q4_0 |
  | E2B | 11.4 | 5.7 | 2.9 |
  | E4B | 17.9 | 8.9 | 4.5 |
  | 12B | 26.7 | 13.4 | 6.7 |
  | 26B A4B | 57.7 | 28.8 | 14.4 |
  | 31B | 69.9 | 34.9 | 17.5 |（GB）
  - "The estimates in the preceding table _only_ account for the memory required to load the static model weights."
  - "They don't include the additional VRAM needed for supporting software or the context window."
  - "Memory consumption will increase dynamically based on the total number of tokens in your prompt"
  - 26B A4B: "only activates 4 billion parameters per token during generation" だが "all 26 billion parameters must be loaded into memory."
  - コンテキスト: 小型 128K、中型 256K（どの型が中型かはページ上で明示なし）
  - URL: https://gemma.ai/models/gemma-4/
- [F5] OpenAI「Introducing gpt-oss」（2025-08-05）
  - "The models have 117b and 21b total parameters respectively."
  - "gpt-oss-120b activates 5.1B parameters per token, while gpt-oss-20b activates 3.6B."
  - 重みは "natively quantized in MXFP4"
  - "This allows for the gpt-oss-120B model to run within 80GB of memory, while gpt-oss-20b only requires 16GB."
  - "natively support context lengths of up to 128k"
  - URL: https://openai.com/index/introducing-gpt-oss/
- [F6] NVIDIA DGX Spark 製品ページ: 128GB で "Up to 200B parameters"、2台（256GB）で "Up to 400B parameters"、4台で "Up to 700B parameters"（FP4 前提の目安）
  - URL: https://www.nvidia.com/en-us/products/workstations/dgx-spark/
- 参考（既存メモ notes_models.md より。②で使うなら再確認）: Muse-Glimmer-1.5-30B の Ollama 説明 "runs on a 24 GB GPU (RTX 4090, RX 7900 XTX) or a 32 GB Mac with 4-bit weights"、Inkling 2 Mini "Apple silicon 32GB or more memory" / "32GB or more of VRAM recommended"。

### 1-3. KV キャッシュ（会話の長さでメモリが増える分）
- [F7] NVIDIA「Mastering LLM Techniques: Inference Optimization」（2023-11-17）
  - "Size of KV cache per token in bytes = 2 * (num_layers) * (num_heads * dim_head) * precision_in_bytes"
  - 例: Llama 2 7B・16bit・バッチ1・4096トークンで "1 * 4096 * 2 * 32 * 4096 * 2 bytes, which is ~2 GB."
  - URL: https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/
- [F8] Hugging Face「Optimizing LLMs for Speed and Memory」
  - "The number of float values amounts to two times the sequence length times the number of attention heads times the attention head dimension and times the number of layers."
  - octocoder・16,000トークン: "Roughly 8 billion float values! Storing 8 billion float values in float16 precision requires around 15 GB of RAM which is circa half as much as the model weights themselves!"
  - MQA で "from 15 GB to less than 400 MB at an input sequence length of 16000"。GQA は KV ヘッドを "2,4 or 8" に減らして同様の節約（最近のモデルの多くが GQA 系 → 実際の KV は上の素朴な式よりずっと小さい）
  - URL: https://huggingface.co/docs/transformers/llm_tutorial_optimization
- [F8b] 今のモデルで KV キャッシュを計算する材料（公式の config.json）
  - Qwen3-8B config.json: "num_hidden_layers": 36、"num_attention_heads": 32、"num_key_value_heads": 8、"head_dim": 128、"max_position_embeddings": 40960、"torch_dtype": "bfloat16"
    https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json
    - （計算）F7 の式を KV ヘッド数で: 2 × 36層 × 8 × 128 × 2バイト = 147,456 バイト/トークン（144KiB）。4,096トークンで約0.56GiB、32,768トークンで約4.5GiB、40,960トークンで約5.6GiB。q8_0 ならその半分（F10）。
  - gpt-oss-20b config.json: "num_hidden_layers": 24、"num_key_value_heads": 8、"head_dim": 64、"sliding_window": 128、layer_types は sliding_attention と full_attention が交互（全層の半分=12層が全文脈）、"max_position_embeddings": 131072、"num_local_experts": 32、"num_experts_per_tok": 4
    https://huggingface.co/openai/gpt-oss-20b/blob/main/config.json
    - （計算）全文脈の12層だけが長さに比例: 2 × 12 × 8 × 64 × 2 = 24,576 バイト/トークン（24KiB）→ 131,072トークンで約3GiB。モデルの作りで KV の重さが大きく違う例。
- [F8c] Qwen 公式ドキュメント「Speed Benchmark」（Qwen3、NVIDIA H20 96GB、Transformers 4.51.3、入力1トークン時の "GPU Memory (MB)"）
  - Qwen3-8B: BF16 15947 / FP8 9323 / AWQ-INT4 6177
  - Qwen3-32B: BF16 62751 / FP8 33379 / AWQ-INT4 19109
  - Qwen3-30B-A3B: BF16 58462 / FP8 30296
  - → 「BF16 ≒ パラメータ数×2GB、8bit ≒ ×1強、4bit ≒ ×0.6前後」が公式の実測でも確かめられる（計算: 32B×2=64GB に対し 62.8GB、4bit は 19.1GB で 32B×0.5=16GB より大きい）。
  - URL: https://qwen.readthedocs.io/en/latest/getting_started/speed_benchmark.html
- [F9] Ollama docs「Context length」
  - "Ollama defaults to the following context lengths based on VRAM:" "< 24 GiB VRAM: 4k context" / "24-48 GiB VRAM: 32k context" / ">= 48 GiB VRAM: 256k context"
  - "Setting a larger context length will increase the amount of memory required to run a model."
  - "Tasks which require large context like web search, agents, and coding tools should be set to at least 64000 tokens."
  - 変更: アプリの設定のスライダー、または `OLLAMA_CONTEXT_LENGTH=64000 ollama serve`
  - "For best performance, use the maximum context length for a model, and avoid offloading the model to CPU." "Verify the split under PROCESSOR using ollama ps."
  - URL: https://docs.ollama.com/context-length
  - ※ Ollama のドキュメント内で既定値の記述が食い違う: FAQ は "By default, Ollama uses a context window size of 4096 tokens."（https://docs.ollama.com/faq）、Modelfile の表は num_ctx "(Default: 2048)"（https://docs.ollama.com/modelfile）。記事では Context length ページ（VRAM で変わる）を主にし、「ページにより書き方が違う」と添えるのが安全。
- [F10] Ollama FAQ（KV キャッシュの量子化）
  - "The K/V context cache can be quantized to significantly reduce memory usage when Flash Attention is enabled."
  - `OLLAMA_KV_CACHE_TYPE` 既定 f16。"q8_0 ... uses approximately 1/2 the memory of f16 with a very small loss in precision"、"q4_0 ... uses approximately 1/4 the memory of f16 with a small-medium loss in precision"
  - "Flash Attention is a feature of most modern models that can significantly reduce memory usage as the context size grows." `OLLAMA_FLASH_ATTENTION=1`
  - `ollama ps` の Processor 列: "100% GPU means the model was loaded entirely into the GPU" / "48%/52% CPU/GPU means the model was loaded partially onto both the GPU and into system memory"
  - URL: https://docs.ollama.com/faq
- [F11] llama.cpp server README（オプションの既定）
  - `-c, --ctx-size N` "size of the prompt context (default: 0, 0 = loaded from model)"
  - `-ngl` "max. number of layers to store in VRAM, either an exact number, 'auto', or 'all' (default: auto)"
  - `-fit, --fit [on|off]` "whether to adjust unset arguments to fit in device memory ('on' or 'off', default: 'on')"、`-fitc, --fit-ctx N` "minimum ctx size that can be set by --fit option, default: 4096"
  - `-ctk/-ctv` KV キャッシュの型（既定 f16、q8_0 など）
  - URL: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
- [F12] LM Studio「System Requirements」: macOS "16GB+ RAM recommended."、8GB Mac は "stick to smaller models and modest context sizes"。Windows "At least 16GB of RAM is recommended." "GPU: at least 4GB of dedicated VRAM is recommended." x64 は AVX2 必須、ARM は Snapdragon X Elite 対応。
  - URL: https://lmstudio.ai/docs/app/system-requirements

---------------------------------------------------------------------
## 2. 生成速度はメモリ帯域で決まる

- [F13] NVIDIA「Mastering LLM Techniques: Inference Optimization」（2023-11-17）
  - デコード（1語ずつ出す段階）について "In other words, this is a memory-bound operation."
  - "Model execution is frequently memory-bandwidth bound—in particular, bandwidth-bound in the weights."
  - URL: https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/
- [F14] Databricks「LLM Inference Performance Engineering: Best Practices」（2023-10-12、Megha Agarwal ほか）
  - "the speed is dependent on how quickly we can load model parameters from GPU memory to local caches/registers"
  - MBU: "MBU is defined as (achieved memory bandwidth) / (peak memory bandwidth)" "where achieved memory bandwidth is ((total model parameter size + KV cache size) / TPOT)."
  - 例: "if a 7B parameter running with 16-bit precision has TPOT equal to 14ms, then it's moving 14GB of parameters" "in 14ms translating to 1TB/sec bandwidth usage."
  - "Available and achieved memory bandwidth in inference hardware is a better predictor of speed of token generation than their peak compute performance."
  - URL: https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices
- [F15] llama.cpp Discussion #4167「Performance of llama.cpp on Apple Silicon M-series」（ggerganov、2023-11-22開始、表は随時更新）LLaMA 7B の生成速度（TG t/s）と帯域:
  - M1 Max 400GB/s(32コア): F16 23.03 / Q8_0 40.2 / Q4_0 61.19
  - M2 Ultra 800GB/s(76コア): 41.02 / 66.64 / 94.27
  - M3 Max 300GB/s(30コア): 19.54 / 34.3 / 56.58
  - M4 Max 546GB/s(40コア): 31.64 / 54.05 / 83.06
  - 帯域と生成速度の関係を文章で明言はしていない（グラフ名 "TG Performance vs Bandwidth"）。
  - （計算）F16 の 7B は約13.5GB。M2 Ultra 800GB/s ÷ 13.5GB ≒ 59 t/s が上限の目安で、実測 41 t/s（約7割）。
  - URL: https://github.com/ggml-org/llama.cpp/discussions/4167
- [F16] AMD ROCm Blogs「AI Inference on AMD Ryzen AI Max Processor」（2026-05-25、Chengjia Huang ほか）Ollama・Q4_K_M・128GB機:
  - Qwen3.5 9B（dense, 6.2GB）29.84 tok/s / Qwen3.5 35B-A3B（MoE, 20.5GB）42.04 tok/s（"only 3 billion are active per token"）/ Qwen3.5 122B-A10B（MoE, 76GB）8.59 tok/s（GPU 61% / CPU 39%）
  - → 大きいMoEの方が小さいdenseより速い実例（読む量＝アクティブ分が少ないため）。
  - URL: https://rocm.blogs.amd.com/artificial-intelligence/ryzen-uma-llm/README.html
- 目安の式（計算）: 生成速度の上限 ≒ メモリ帯域(GB/s) ÷ 1トークンで読むバイト数（≒ アクティブパラメータ × ビット/重み ÷ 8）。式そのものを明記した一次情報は見つからず、F13・F14 の説明（重みを毎回読み出す速さで決まる）からの導出として書く。
  - 例（計算）: RTX 5060 Ti 448GB/s、8Bモデル（Llama 3.1 8B）の Q4_K_M 約4.9GB（F3 の 4.58GiB）→ 上限 約90 t/s。DDR5-5600 デュアル 89.6GB/s で同じモデル → 約18 t/s。

---------------------------------------------------------------------
## 3. 帯域・メモリ容量（公式仕様）

### 3-1. メインメモリ（DDR4/DDR5、デュアルチャネル）
- [F17] Intel Core i9-14900K 仕様（Intel ARK）: "Up to DDR5 5600 MT/s" / "Up to DDR4 3200 MT/s"、チャネル "2"、"Max Memory Bandwidth" "89.6 GB/s"
  - URL: https://www.intel.com/content/www/us/en/products/sku/236773/intel-core-i9-processor-14900k-36m-cache-up-to-6-00-ghz/specifications.html
- [F18] Intel Core i7-12700K 仕様（ARK）: "Up to DDR5 4800 MT/s" / "Up to DDR4 3200 MT/s"、チャネル "2"、"Max Memory Bandwidth" "76.8 GB/s"、最大 "128 GB"
  - URL: https://www.intel.com/content/www/us/en/products/sku/134594/intel-core-i712700k-processor-25m-cache-up-to-5-00-ghz/specifications.html
- [F19] Intel Core Ultra 9 285K（ARK）: "Up to DDR5 6400 MT/s"、チャネル "2"、最大 "256 GB"。帯域欄はページに出ていない。NPU "13" TOPS / 全体 "36" TOPS（Copilot+ の 40 TOPS 未満）
  - URL: https://www.intel.com/content/www/us/en/products/sku/241060/intel-core-ultra-9-processor-285k-36m-cache-up-to-5-70-ghz/specifications.html
- [F20] Kingston 資料（PDF「MKF_954 DDR5 Collateral」）: DDR4-3200 "Bandwidth: 25,600 MB/s (25.6 GB/s)"（1枚＝64bit あたり）
  - URL: https://media.kingston.com/kingston/articles/MKF_954-DDR5-Collateral_us.pdf （検索結果の抜粋で確認。PDF本体は未読 → 一部UNVERIFIED）
  - （計算）DDR4-3200 デュアル = 25.6×2 = 51.2GB/s。DDR5-6400 デュアル = 6400×8byte×2 = 102.4GB/s。
- Crucial「DDR5: Performance through bandwidth」は DDR5-5600 CL46 "69.2 GB/s"、DDR4-3200 CL22 "33.6 GB/s"（実測系のシステム帯域。理論値と混ぜない）— 検索抜粋のみ、UNVERIFIED
  - URL: https://www.crucial.com/articles/about-memory/everything-about-ddr5-ram

### 3-2. NVIDIA GeForce（デスクトップ）
出典A: NVIDIA「RTX Blackwell GPU Architecture」ホワイトペーパー V1.1（© 2025）表3〜6
  https://images.nvidia.com/aem-dam/Solutions/geforce/blackwell/nvidia-rtx-blackwell-gpu-architecture.pdf
  - "The GeForce RTX 5090 ships with 28 Gbps GDDR7 memory and delivers 1.792 TB/sec peak memory bandwidth, while the GeForce RTX 5080 ships with 30 Gbps GDDR7 memory, delivering 960 GB/sec of peak memory bandwidth."
出典B: 各製品ページ（Total Graphics Power と Required System Power）
出典C: NVIDIA「Compare GeForce Graphics Cards」 https://www.nvidia.com/en-us/geforce/graphics-cards/compare/
  - 50シリーズ表に "Memory Bandwidth | 1792 GB/sec | 960 GB/sec | 896 GB/sec | 672 GB/sec | 448 GB/sec | 448 GB/sec | 320 GB/sec"（5090 / 5080 / 5070 Ti / 5070 / 5060 Ti / 5060 / 5050 の順）。40・30シリーズ表には帯域の行がない。
| カード | メモリ | バス | 帯域 | TGP | 推奨電源 | 出典 |
|---|---|---|---|---|---|---|
| RTX 5090 | 32GB GDDR7 | 512-bit | 1792 GB/s（28Gbps） | 575W | 1000W | A表3 / https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/ （長さ304mm・2スロット、補助電源 "4x PCIe 8-pin cables (adapter in box) OR 1x 600 W PCIe Gen 5 cable"）|
| RTX 5080 | 16GB GDDR7 | 256-bit | 960 GB/s（30Gbps） | 360W | 850W | A表4 / https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/ |
| RTX 5070 Ti | 16GB GDDR7 | 256-bit | 896 GB/s（28Gbps） | 300W | 750W | A表5 / https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070-family/ |
| RTX 5070 | 12GB GDDR7 | 192-bit | 672 GB/s（28Gbps） | 250W | 650W | A表6 / 同上 |
| RTX 5060 Ti | 16GB/8GB GDDR7 | 128-bit | 448 GB/s（NVIDIA 比較ページ C の "Memory Bandwidth" 行） | 180W | 600W | https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5060-family/ |
| RTX 4090 | 24GB GDDR6X | 384-bit | 1008 GB/s（21Gbps） | 450W | — | A表3 |
| RTX 4060 Ti | 16GB/8GB GDDR6 | 128-bit | 288 GB/s（UNVERIFIED: 公式ページに帯域なし。第三者表で288） | "165 or 160" W | 550W | https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/ |
| RTX 3090 | 24GB GDDR6X | 384-bit | 936 GB/s（19.5Gbps） | 350W | 750W | A表3 / https://www.nvidia.com/en-us/geforce/graphics-cards/30-series/rtx-3090-3090ti/ |
| RTX 3060 | 12GB GDDR6（8GB版もあり） | "192-bit / 128-bit" | 360 GB/s（UNVERIFIED: 公式ページに帯域なし） | 170W | 550W | https://www.nvidia.com/en-us/geforce/graphics-cards/30-series/rtx-3060-3060ti/ |
- RTX 50 SUPER（18GB/24GB の噂）は 2026-12-20 時点で NVIDIA の公式発表を見つけられず（報道は噂・延期観測のみ）→ 記事では扱わない or「噂のみ」。

### 3-3. AMD Radeon / Intel Arc
- [F21] Intel Arc B580 仕様（Intel）: "12 GB GDDR6"、"192 bit"、"456 GB/s"、"19 Gbps"、TBP "190 W"、"Minimum Power Supply Unit" "600 W"、発売 "Q4'24"
  - URL: https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html
- [F22] AMD Radeon RX 9060 XT（AMD 製品ページ。WebFetch は 503 で本文未取得、検索結果の抜粋で確認 → 半UNVERIFIED）: 16GB GDDR6、128-bit、"Up to 320 GB/s"、20Gbps、Typical Board Power (Desktop) 160W（16GB）、最小電源 450W
  - URL: https://www.amd.com/en/products/graphics/desktops/radeon/9000-series/amd-radeon-rx-9060xt.html
- [F23] AMD Radeon RX 9070 XT（同上、検索抜粋で確認 → 半UNVERIFIED）: 16GB GDDR6、256-bit、"Up to 640 GB/s"、Typical Board Power 304W、最小電源 750W
  - URL: https://www.amd.com/en/products/graphics/desktops/radeon/9000-series/amd-radeon-rx-9070xt.html

### 3-4. Apple（2026年12月の現行）
- [F24] MacBook Pro 技術仕様（apple.com、2026-12 閲覧。M6 は 2026-10 発表、M5 Pro/Max は 2026-03 の環境報告書）
  - 14インチ M6: "16GB unified memory (153GB/s memory bandwidth)"、"24GB or 32GB unified memory (170GB/s memory bandwidth)"、最大 32GB
  - M5 Pro: "307GB/s memory bandwidth"、最大 64GB（"24GB, 48GB, or 64GB unified memory"）
  - M5 Max: 32コアGPU "460GB/s memory bandwidth"（36GB）、40コアGPU "614GB/s memory bandwidth"（"48GB, 64GB, or 128GB unified memory"）
  - URL: https://www.apple.com/macbook-pro/specs/
- [F25] Mac Studio 技術仕様: M5 Max "460GB/s"（40コアGPUは "614GB/s"）・最大 128GB / M5 Ultra "1.2TB/s memory bandwidth"・"96GB unified memory" から "512GB unified memory (M5 Ultra with 36‑core CPU and 80‑core GPU)"
  - URL: https://www.apple.com/mac-studio/specs/
  - Apple Newsroom（2026-08-25）「Apple introduces new Mac Studio with M5 Max and M5 Ultra」: M5 Ultra "up to 512GB of unified memory and 1.2TB/s of memory bandwidth"、"enabling users to run enormous LLMs entirely on device"、512GB 構成は "coming in late October"、米国価格 M5 Max $2,499〜 / M5 Ultra $5,499〜
    https://www.apple.com/newsroom/2026/08/apple-introduces-new-mac-studio-with-m5-max-and-m5-ultra/
- [F26] Mac mini 技術仕様: M6 "153GB/s"（16GB）/ 24・32GB で 170GB/s、最大 32GB。M5 Pro "307GB/s"、"24GB" から "48GB or 64GB"、最大 64GB
  - URL: https://www.apple.com/mac-mini/specs/
  - Apple Newsroom（2026-08-25）「Apple introduces M6 and M5 Ultra…」: "M6 supports up to 32GB of unified memory"、"up to 170GB/s of unified memory bandwidth"、M5 Ultra "run huge LLMs with hundreds of billions of parameters entirely on device."
    https://www.apple.com/newsroom/2026/08/apple-introduces-m6-and-m5-ultra-for-a-big-leap-in-performance-and-ai-compute/

### 3-5. 大容量の統合メモリ機（AMD Ryzen AI Max / NVIDIA DGX Spark）
- [F27] NVIDIA DGX Spark: "128 GB LPDDR5x, coherent unified system memory"、"256-bit"、"273 GB/s"、"Up to 1 PFLOP FP4"（疎行列を使った理論値）、電源 "240 Watts"、GB10 TDP "140 W"。価格はページに記載なし。
  - URL: https://www.nvidia.com/en-us/products/workstations/dgx-spark/
- [F28] AMD Ryzen AI Max+ 395: 最大 128GB 統合メモリ、うち最大 96GB を VRAM に割り当て可（AMD ブログ "system memory options ranging from 32GB all the way up to 128GB of unified memory – out of which up to 96GB can be converted to VRAM through AMD Variable Graphics Memory"）— amd.com は WebFetch で 503。検索抜粋で確認（半UNVERIFIED）
  - URL: https://www.amd.com/en/blogs/2025/amd-ryzen-ai-max-upgraded-run-up-to-128-billion-parameter-llms-lm-studio.html
  - 帯域 256GB/s: AMD 公式ページでの記載を確認できず（UNVERIFIED）。AMD の別製品ページの抜粋は "256-bit LPDDR5x"・"LPDDR5x-8000"。（計算）8000MT/s × 256bit ÷ 8 = 256GB/s。報道（Tom's Hardware）は 256GB/s。
  - ROCm Blogs（F16）は "128 GB LPDDR5X (Unified)"、GPU 側 "64 GB (configurable)"。
- [F29] AMD Ryzen AI Max PRO 400 シリーズ（2026-05-20 発表、報道）: 最大 192GB 統合メモリ、VRAM 160GB（AMD ブログ抜粋）。LPDDR5X-8533 で約 273GB/s（ServeTheHome 報道。8000 とする報道もあり食い違い → UNVERIFIED）。
  - URL: https://www.amd.com/en/blogs/2026/amd-powers-next-generation-agent-computers-with-new-ryzen-ai-hal.html （503 で本文未取得）
  - 報道: https://servethehome.com/amd-reveals-ryzen-ai-max-pro-400-series-192gb-ram-for-ai-systems/

---------------------------------------------------------------------
## 4. MoE のオフロード（専門家の重みを CPU 側に置く）

- [F30] llama.cpp PR #15077「llama : add --n-cpu-moe option」（slaren、2025-08-04 マージ）
  - "`--cpu-moe` to keep all MoE weights in the CPU"
  - "`--n-cpu-moe N` to keep the MoE weights of the first N layers in the CPU"
  - "The goal is to avoid having to write complex regular expressions when trying to optimize the number of MoE layers" "to keep in the CPU."
  - "These options work by adding the necessary tensor overrides." "If you use `--override-tensor` before these options, your overrides will take priority."
  - URL: https://github.com/ggml-org/llama.cpp/pull/15077
- [F31] llama.cpp server README（2026-12 時点の master）
  - `-cmoe, --cpu-moe` "keep all Mixture of Experts (MoE) weights in the CPU"（env LLAMA_ARG_CPU_MOE）
  - `-ncmoe, --n-cpu-moe N` "keep the Mixture of Experts (MoE) weights of the first N layers in the CPU"（env LLAMA_ARG_N_CPU_MOE）
  - `-ot, --override-tensor <tensor name pattern>=<buffer type>,...` "override tensor buffer type"
  - 新しめのオプション: `--moe-cache-mib N` "GPU cache size in MiB for the MoE experts kept in the CPU..."、`--moe-cache-fit`、`-ncffn, --n-cpu-ffn N` "keep the dense FFN weights of the first N layers in the CPU" "(dense models; for MoE expert weights use --n-cpu-moe)"
  - `--fit`（既定 on）"whether to adjust unset arguments to fit in device memory"
  - URL: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
  - --moe-cache-mib がいつ入ったか（v0.7.0 / 2026-10-15 説など）は二次情報のみ → UNVERIFIED
- [F32] LM Studio 0.3.23 ブログ（2025-08-12）
  - "we added an advanced model load setting to place all MoE expert weights onto the CPU or GPU (default)."
  - 設定名 "Force Model Expert Weights onto CPU"。"Turn on to force MoE expert weights on CPU. Try this for low VRAM machines."
  - "This is beneficial if you don't have enough VRAM to offload the entire model to GPU dedicated memory."
  - 全部入るなら "you're better off sticking with placing expert weights onto the GPU as well"
  - "This is utilizing the same underlying technology as llama.cpp's --n-cpu-moe."
  - URL: https://lmstudio.ai/blog/lmstudio-v0.3.23
  - その後スライダー（層数指定）に名前が変わったという話は二次情報のみ（UNVERIFIED）
- [F33] LM Studio「Per-model Defaults」: モデルごとに "Set a particular GPU offload settings for a given model" / "Set a particular context size for a given model" / Flash Attention
  - URL: https://lmstudio.ai/docs/app/advanced/per-model
- [F34] Ollama: 公式ドキュメントに MoE の専門家だけを CPU に置く設定は見当たらない（FAQ・Modelfile に記載なし）。Modelfile の表には num_gpu も載っていない。
  - Ollama 0.30（2026-06-05、公式ブログ「Improved performance and model support with GGUF」）: "improved performance and GGUF model compatibility through llama.cpp"、"Vulkan is now enabled by default"（AMD・Intel の GPU も対象）、RTX 5090・Gemma 4 26B Q4_K_M で "up to 20% faster"。MoE・オフロード・NPU には触れていない。
    https://ollama.com/blog/gguf-performance
  - 「0.30 以降は llama.cpp の自動 fit が MoE の専門家を先に RAM へ置く」という説明は第三者記事のみ → UNVERIFIED
- [F16 再掲] ROCm Blogs: Qwen3.5 122B-A10B（76GB）は GPU 61% / CPU 39% の混在で 8.59 tok/s。

---------------------------------------------------------------------
## 5. メモリ（DRAM）価格の高騰 2025〜2026

- [F35] TrendForce プレスリリース（2026-01-05）「Memory Makers Prioritize Server Applications, Driving Across-the-Board Price Increases in 1Q26」: "conventional DRAM contract prices to increase by about 55–60% QoQ"（1Q26）、"PC DRAM prices are still set to rise sharply in the first quarter."、4Q25 について "aggressive price hikes in 4Q25"（数字なし）
  - URL: https://www.trendforce.com/presscenter/news/20260105-12860.html
- [F36] TrendForce（2026-02-02）「Memory Price Outlook for 1Q26 Sharply Upgraded; QoQ Increases of All Product Categories to Hit Record Highs」: 1Q26 汎用DRAM契約価格 "+90–95% QoQ"（従来予想 55–60% から上方修正）、"PC DRAM prices in 1Q26 are projected to increase by over 100% QoQ"
  - URL: https://www.trendforce.com/presscenter/news/20260202-12911.html
- [F37] TrendForce（2026-03-31）「AI Server Demand to Drive Memory Contract Price Increases in 2Q26…」: "Conventional DRAM contract prices expected to rise 58–63% QoQ in 2Q26"。理由: HBM・サーバー向けへの生産シフト、北米クラウドの AI 推論拡大など
  - URL: https://www.trendforce.com/presscenter/news/20260331-12995.html
- 3Q26 予想 13–18%（検索要約のみ、本文未確認 → UNVERIFIED）https://www.trendforce.com/presscenter/news/20260703-13134.html
- [F38] TrendForce（2026-09-30）「AI Server Demand Sustains Memory Contract Price Increases in 4Q26, While Consumer-Side Pressure Persists」: 4Q26 汎用DRAM "10–15% QoQ"、"DRAM supply will remain tight in 2027"、"The PC DRAM supply could decline in 2027"
  - URL: https://www.trendforce.com/presscenter/news/20260930-13258.html
- [F39] TrendForce（2026-11-27）「Limited Demand Visibility and Growing Supply Chain Caution Heighten Risk of DRAM Contract Price Declines…」: 基本シナリオ "conventional DRAM contract price increases are expected to narrow progressively throughout 2027"、2H27 に横ばい、"contract prices declining across all product categories beginning in 1Q28"。悲観シナリオは 4Q27 から下落。
  - URL: https://www.trendforce.com/presscenter/news/20261127-13327.html
  - EE Times Japan（ITmedia、2026-12-01）「DRAM価格の上昇鈍化へ、27年後半に横ばいも TrendForce：28年から全面下落か」: 1Q27 は 3〜8% 上昇の見込み（TrendForce の表による。ページが文字化けして原文の確認は不完全）
    https://eetimes.itmedia.co.jp/ee/spv/2612/01/news042.html
- [F40] AKIBA PC Hotline!（PC Watch / Impress）秋葉原の店頭価格（税込・最安値）
  - 2025-09-25 掲載「『DDR5-5600』16GB×2枚組が9,980円、一方で特価の終了などによる値上がりの動きも [9月後半のメモリ価格]」（調査 2025-09-13〜20）: DDR5-5600 16GB×2 最安 9,980円（平均 11,802円）、32GB×2 最安 19,896円、DDR4-3200 16GB×2 最安 9,880円
    https://akiba-pc.watch.impress.co.jp/docs/price/monthly_repo/2049323.html
  - 2026-12-10 掲載「『DDR5-5600』を中心にDDR5メモリは続騰の動き、64GB×2枚組は全て50万円台に [12月前半のメモリ価格]」（調査 2026-11-28〜12-05）: DDR5-5600 16GB×2 最安 65,980円（平均 75,999円）、32GB×2 最安 119,980円（平均 160,983円）、64GB×2 は本文で 517,800円（Crucial）、DDR4-3200 16GB×2 最安 30,980円（平均 34,113円）
    https://akiba-pc.watch.impress.co.jp/docs/price/monthly_repo/2163416.html
  - （計算）約1年3か月で DDR5-5600 16GB×2 は 65,980÷9,980 ≒ 6.6倍、32GB×2 は 119,980÷19,896 ≒ 6.0倍、DDR4-3200 16GB×2 は 30,980÷9,880 ≒ 3.1倍。
- GPU 価格への波及: RTX 5060 Ti 16GB が日本の店で 137,800円（2026-10-14、30日で +26%）という報道（Guru3D、価格追跡サイト GAZLOG 由来）— 一次情報でないため UNVERIFIED。米国 Newegg 中央値 $569.99→$804.99（TweakTown）も UNVERIFIED。
- [F41] TrendForce（2025-10-29）「Tight DRAM Supply to Boost DDR5 Contract Prices—Profitability in 2026 Expected to Surpass HBM3e」: 4Q25 汎用DRAM契約価格の予想を "8–13% growth" から "18–23%" に上方修正
  - URL: https://www.trendforce.com/presscenter/news/20251029-12758.html
  - 2025-09-24 の最初の予想（8–13%、HBM込み 13–18%）は https://www.trendforce.com/presscenter/news/20250924-12733.html （検索要約のみ、本文未読）
- [F42] TrendForce（2026-07-03）「AI Server Demand Continues to Support Memory Prices in 3Q26, but Gains Moderate as Consumer Demand Weakens…」: "Conventional DRAM contract prices are forecast to rise 13–18% QoQ in 3Q26."、ノートPCの店頭価格も上がる見込み
  - URL: https://www.trendforce.com/presscenter/news/20260703-13134.html
- 流れのまとめ（TrendForce の汎用DRAM契約価格・前期比の予想）: 4Q25 +18–23% → 1Q26 +90–95%（PC DRAM は +100%超）→ 2Q26 +58–63% → 3Q26 +13–18% → 4Q26 +10–15% → 2027年は上げ幅が縮み後半に横ばい、2028年から下落（基本シナリオ）。
- Reuters（2026-01-22 頃）「Surging memory chip prices dim outlook for consumer electronics makers」: Raspberry Pi や HP などが値上げ、低〜中価格帯の機器ほど影響が大きいという内容。reuters.com 本体は開けず、転載（The Star 等）で確認 → 本文で使うなら UNVERIFIED 扱い
  - 転載: https://www.thestar.com.my/tech/tech-news/2026/01/22/surging-memory-chip-prices-dim-outlook-for-consumer-electronics-makers

---------------------------------------------------------------------
## 6. 電源・ノートPC・NPU

### 6-1. 推奨電源（NVIDIA の "Required System Power"）
- 3-2 の表のとおり: RTX 5090 1000W / 5080 850W / 5070 Ti 750W / 5070 650W / 5060 Ti 600W / 4060 Ti 550W / 3090 750W / 3060 550W。Intel Arc B580 は最小 600W、AMD RX 9060 XT 450W・RX 9070 XT 750W（AMD は半UNVERIFIED）。
- 注意: NVIDIA ページは Founders Edition（自社設計）基準。4060 Ti ページは "may vary by add-in-card manufacturer" 旨の注記あり（https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/）。

### 6-2. デスクトップ用とノート用の GPU は別物
- [F43] NVIDIA「Compare GeForce Laptops」（ノート用）: Standard Memory Configuration / Memory Interface Width / GPU Subsystem Power
  - RTX 5090 Laptop: "24 GB GDDR7"、"256-bit"、"95 - 150 W"
  - RTX 5080 Laptop: "16 GB GDDR7"、"256-bit"、"80 - 150 W"
  - RTX 5070 Ti Laptop: "12 GB GDDR7"、"192-bit"、"60 - 115 W"
  - RTX 5070 Laptop: "12 GB GDDR7" と "8 GB GDDR7"、"128-bit"、"50 - 100 W"
  - 帯域の行はない。同じ名前でも機種ごとに電力が違い、性能も変わる（ページに明記の注記はないが、電力の幅が表に出ている）。
  - URL: https://www.nvidia.com/en-us/geforce/laptops/compare/
  - 50シリーズのノートページ: RTX 5060 / 5050 Laptop は "8 GB GDDR7"。https://www.nvidia.com/en-us/geforce/laptops/50-series/
  - 比較（計算せず事実の並置）: デスクトップ RTX 5090 は 32GB・512-bit・575W、ノート RTX 5090 は 24GB・256-bit・95〜150W。デスクトップ RTX 5070 は 12GB・192-bit・250W、ノート RTX 5070 は 8GB/12GB・128-bit・50〜100W。

### 6-3. Copilot+ PC と NPU
- [F44] Microsoft「Windows 11 Specs and System Requirements」Copilot+ PC の要件: "A compatible processor or System on a Chip (SoC) with an NPU capable of performing 40+ TOPS."、"16 GB DDR5/LPDDR5"、"256 GB SSD/UFS"。"devices with fewer than 16 GB of RAM or lower storage configurations are not Copilot+ PCs."
  - URL: https://www.microsoft.com/en/windows/windows-11-specifications
- [F45] Ollama / LM Studio / llama.cpp と NPU
  - Ollama「Hardware support」: NVIDIA は "compute capability 5.0+ and driver version 550 and newer"、AMD は ROCm と Vulkan、Apple は Metal、"Vulkan is enabled by default when the backend is installed."。NPU の記載なし。https://docs.ollama.com/gpu
  - LM Studio「System Requirements」: NPU の記載なし（Snapdragon X Elite は ARM 版として対応）。https://lmstudio.ai/docs/app/system-requirements
  - LM Studio「LM Studio 0.3.30 with AMD RyzenAI」は "Technology Preview Release ( 0.3.30)"。ページに NPU・XDNA の記載なし（© 2025）。https://lmstudio.ai/ryzenai
  - PCWorld（Chris Hoffman、2025-11-19）「The great NPU failure: Two years later, local AI is still all about GPUs」: LM Studio は "It can't do anything at all with NPUs."、"other well-known local AI tools like Ollama and Llama.cpp" "have no support for NPUs."
    https://www.pcworld.com/article/2965927/the-great-npu-failure-two-years-later-local-ai-is-still-all-about-gpus.html
  - LM Studio の NPU 対応要望（GitHub issue #864）は未対応のまま（第三者の検索要約、UNVERIFIED）
- [F46] Microsoft Foundry Local（NPU を使える Microsoft の実行環境）
  - 「Foundry Local architecture overview」（Microsoft Learn、updated 2026-11-03）: 実行プロバイダ表 "AMD Vitis | NPU | Windows"、"Qualcomm | NPU | Windows"、"Intel OpenVino | GPU | Windows"、"NVIDIA CUDA | GPU | Windows, Linux"、"CPU | CPU | Windows, Linux, macOS"。"If no GPU or NPU is detected, Foundry Local runs inference on the CPU automatically." 対象は "small language models"。
    https://learn.microsoft.com/en-us/azure/foundry-local/concepts/foundry-local-architecture
  - Microsoft Foundry Blog（2025-09-23）「Foundry Local Meets More Silicon」: "expanded NPU support, now including Intel and AMD NPUs on Windows 11."（Learn の表では Intel は GPU のみ → 食い違い）
    https://devblogs.microsoft.com/foundry/foundry-local-meets-more-silicon/
  - 入門ページのサンプルは "qwen2.5-0.5b" など小さいモデル。https://learn.microsoft.com/en-us/azure/foundry-local/get-started
  - Intel Core Ultra 9 285K は NPU 13 TOPS（F19）なので、デスクトップCPUの NPU は Copilot+ の 40 TOPS に届かない例。

### 6-4. VRAM があふれたとき
- [F47] NVIDIA Blog「How to Accelerate Larger LLMs Locally on RTX With LM Studio」（Jesse Clayton、2024-10-23）: "GPU offloading uses part of the LLM on the GPU and part on the CPU."、Gemma 2 27B は CPU のみで "an anemic 2.1 tokens per second" から GPU を多く使うほど速くなる。"even users with an 8GB GPU can enjoy a meaningful speedup versus running only on CPUs."
  - URL: https://blogs.nvidia.com/blog/ai-decoded-lm-studio/
- Ollama: "For best performance ... avoid offloading the model to CPU."（F9）
- NVIDIA ドライバーの「CUDA - Sysmem Fallback Policy」（VRAM 不足時にメインメモリへあふれさせる設定。536.40 以降）: NVIDIA のサポート記事（a_id 5490）は 403 で開けず → UNVERIFIED。https://nvidia.custhelp.com/app/answers/detail/a_id/5490

---------------------------------------------------------------------
## 7. 日本の店頭価格（参考・その日時点）
- メモリは 5章 F40（AKIBA PC Hotline!、税込最安値、2025-09-25 と 2026-12-10 掲載）。
- グラフィックスカードの 2026年12月の店頭価格は、信頼できる媒体の調査記事を見つけられず（UNVERIFIED）。RTX 5060 Ti 16GB が 137,800円（2026-10-14、Guru3D が価格追跡サイト GAZLOG を引用）という報道はあるが一次情報でない。
- Apple の米国価格（Mac Studio M5 Max $2,499〜、M5 Ultra $5,499〜）は F25。日本の価格は未調査。

---------------------------------------------------------------------
## 調べきれなかったこと（UNVERIFIED のまとめ）
- AMD 公式ページ（amd.com）が WebFetch で 503。RX 9060 XT（320GB/s・160W・450W）、RX 9070 XT（640GB/s・304W・750W）、Ryzen AI Max+ 395 の「最大96GBをVRAMに」は検索結果の抜粋でしか確認できていない。Ryzen AI Max+ 395 の 256GB/s は AMD 公式の数字として未確認（8000MT/s×256bit の計算と報道のみ）。Ryzen AI Max PRO 400 の帯域（約273GB/s）とメモリ速度は報道で食い違い。
- RTX 4060 Ti（288GB/s）と RTX 3060（360GB/s）の帯域は NVIDIA 公式ページに載っておらず、第三者の数字のみ。
- NVIDIA のシステムメモリ・フォールバックのサポート記事は 403。
- llama.cpp の --moe-cache-mib がいつ入ったか、LM Studio の MoE 設定がスライダーに変わった時期、Ollama 0.30 以降の MoE 配置の挙動は、二次情報のみ。
- 「生成速度の上限 ≒ 帯域 ÷ 1トークンで読むバイト数」の式をそのまま書いた一次情報は見つからず。NVIDIA・Databricks の説明（重みを読む速さで決まる）と Databricks の 7B/14ms/1TB/s の例から導く形にする。
- RTX 50 SUPER は公式発表なし（2026-12-20 時点、噂のみ）。
- Ollama の既定コンテキストはページによって 2048 / 4096 / VRAM 別（4k・32k・256k）と書き方が違う。

---------------------------------------------------------------------
## 読者がPCを選ぶときに一番役立つ事実 10
1. 重みのメモリ ≒ パラメータ数 × ビット数 ÷ 8。BF16 は「2×X GB」（Hugging Face）、Q4_K_M は実際 約4.9ビット/重み（llama.cpp 表）。→ 30B の Q4_K_M は約18GB、8B の Q4_K_M は約4.9GB。
2. 公式表は「重みだけ」: Gemma 4 の表は "_only_ account for the memory required to load the static model weights"（＋20%）で、文脈（KV）は別。31B Q4_0 で 17.5GB、26B A4B Q4_0 で 14.4GB。
3. 会話が長いほどメモリが増える: KV キャッシュ/トークン = 2×層×KVヘッド×次元×バイト。Qwen3-8B なら 32Kトークンで約4.5GiB（計算）。Ollama は VRAM 24GiB 未満だと既定 4k、エージェント等は 64000 以上を勧める。KV を q8_0 にすると約半分。
4. 速さは帯域で決まる: 生成は "memory-bound"（NVIDIA）、"memory bandwidth ... is a better predictor of speed of token generation than their peak compute performance"（Databricks）。上限の目安 = 帯域 ÷ 1トークンで読むバイト数。
5. 帯域の桁が違う: DDR5-5600 デュアル 89.6GB/s（Intel ARK）、DDR5-4800 デュアル 76.8GB/s、RTX 5060 Ti 448GB/s、RTX 5070 672GB/s、RTX 5070 Ti 896GB/s、RTX 5080 960GB/s、RTX 3090 936GB/s、RTX 5090 1792GB/s（NVIDIA）。GPU に全部載るかどうかで速さが数倍変わる。
6. 「VRAM 16GB」が現実的な境目: RTX 5060 Ti 16GB（448GB/s・180W・推奨600W）は RTX 50 シリーズの 16GB 品で最も電力が小さい（5070 Ti 300W・5080 360W）。gpt-oss-20b は "only requires 16GB"（OpenAI）。
7. 大きいメモリを1つの箱で: Mac Studio M5 Ultra 最大512GB・1.2TB/s、M5 Max 最大128GB・614GB/s、DGX Spark 128GB・273GB/s（"Up to 200B parameters"）、Ryzen AI Max+ 395 最大128GB（うち最大96GBをVRAM）。容量は大きいが帯域は RTX 5090 より小さい（DGX Spark は RTX 5060 Ti より低い）。
8. MoE は「全部載せる・一部だけ読む」: Gemma 4 26B A4B は "all 26 billion parameters must be loaded" だが生成時は 4B。同じ機械で Qwen3.5 35B-A3B（20.5GB）42.04 tok/s が 9B dense（6.2GB）29.84 tok/s より速い（AMD ROCm Blogs）。専門家を CPU 側に置く llama.cpp `--cpu-moe` / `--n-cpu-moe N`、LM Studio "Force Model Expert Weights onto CPU"（"Try this for low VRAM machines"）。
9. ノートの GPU は同じ名前でも別物: RTX 5070 Laptop は 8GB/12GB・128-bit・50〜100W、デスクトップ RTX 5070 は 12GB・192-bit・250W。NPU（Copilot+ は 40 TOPS 以上）は Ollama・LM Studio・llama.cpp では使われない（PCWorld、各公式ドキュメントに記載なし）。NPU で動かすなら Foundry Local など小型モデル向けの別の道。
10. 今はメモリが高い: TrendForce の汎用DRAM契約価格は 1Q26 に前期比 +90–95%（PC DRAM は +100%超）、4Q26 も +10–15%、下がり始めは基本シナリオで 2028年。秋葉原の DDR5-5600 16GB×2 は 9,980円（2025-09）→ 65,980円（2026-12、約6.6倍）。増設や大容量構成は割高な時期。
