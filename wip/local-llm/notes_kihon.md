# ⑤ モデルの基本と保存 調査メモ（閲覧 2026-12-19〜20、大半は12月20日）

書式: 事実 ／ 引用（原文） ／ ページ名・発行元・日付 ／ URL。
「UNVERIFIED」= 一次情報で確認できなかったもの。「（計算）」= 筆者が出典の数字から計算したもの。
ページ内に「エージェント向けの指示」が書かれたページがあった（Ollama FAQ、HF docs の冒頭注記）。内容は使っていない。

---

## 1. モデル名の読み方

### Base / Instruct / IT / Chat
- F1. Base（事前学習だけ）とチャット用（指示学習済み）は別物。チャット用は会話の書式で追加学習してある。
  - 引用: "When causal LMs are trained, the training usually begins with "pre-training" on a huge corpus of text, which creates a "base" model. These base models are then often "fine-tuned" for chat"
  - Chat templates｜Hugging Face Transformers docs（main、日付表示なし）
  - https://huggingface.co/docs/transformers/main/en/chat_templating
- F2. 書式（チャットテンプレート）を間違えると性能が大きく落ちる。
  - 引用: "with the wrong control tokens, these models would have drastically worse performance."
  - 同上 https://huggingface.co/docs/transformers/main/en/chat_templating
- F3. Gemma の「-it」= instruction-tuned。無印 = base（pretrained）。
  - 引用: "Both come in base and instruction-tuned variants." 表: gemma-7b = "Base (pretrained)", gemma-7b-it = "Instruction-tuned"。base は "a great foundation for fine-tuning on your own use cases."
  - Welcome Gemma - Google's new open LLM｜Hugging Face Blog｜2024-02-21
  - https://huggingface.co/blog/gemma
  - Gemma 4 でも同じ: google/gemma-4-E4B-it の「Base model」は google/gemma-4-E4B（モデルツリー表示）。card: "This release includes open-weights models in both pre-trained and instruction-tuned variants" https://huggingface.co/google/gemma-4-E4B-it
- F4. Qwen の「-Base」は事前学習段階のモデル。card に "Training Stage: Pretraining"。
  - Qwen/Qwen3-8B-Base｜Hugging Face（Qwen3 Technical Report は 2025-05-14）
  - https://huggingface.co/Qwen/Qwen3-8B-Base
  - UNVERIFIED: 「Base モデルは会話に使わないで」という明文は、このページでは見つからなかった。

### Thinking / Reasoning
- F5. 「-Thinking」付きは思考モード専用版がある（Qwen3 2507 世代）。
  - 引用: "This model supports only thinking mode." "it is normal for the model's output to contain only `</think>` without an explicit opening `<think>` tag."
  - Qwen/Qwen3-30B-A3B-Thinking-2507｜Hugging Face model card
  - https://huggingface.co/Qwen/Qwen3-30B-A3B-Thinking-2507
- F6. 最近は1つのモデルで思考の強さを切り替える形もある。Qwen4-35B-A3B は reasoning_effort が4段階（xhigh / high（既定）/ low / off）。
  - 引用: "`off`: disables thinking entirely" "`enable_thinking=False` is equivalent to `reasoning_effort="off"`."
  - Qwen/Qwen4-35B-A3B｜Hugging Face model card（Apache-2.0）
  - https://huggingface.co/Qwen/Qwen4-35B-A3B
- F7. gpt-oss は推論の強さを low / medium / high の3段階でシステムプロンプトから設定。
  - 引用: "The reasoning level can be set in the system prompts, e.g., "Reasoning: high"."
  - openai/gpt-oss-20b｜Hugging Face model card
  - https://huggingface.co/openai/gpt-oss-20b

### 「35B-A3B」（MoE の総パラメータ / 1語あたりに使うパラメータ）
- F8. Qwen4-35B-A3B の card の書き方: "Number of Parameters: 35B with 3B activated, plus 20B n-gram embedding and 2B MTP"、"Number of Experts: 256"、"Number of Activated Experts: 8 Routed + 1 Shared"。Hub の表示は 57B params。
  - https://huggingface.co/Qwen/Qwen4-35B-A3B
  - HF blog では "~35B main parameters and ~3.8B active parameters per token" と少し違う数字 → 記事では「約30〜38億」と幅で書くか card を優先。
  - Welcome Qwen 4: Cutting-edge intelligence on-device｜Hugging Face Blog｜2026-12-04 https://huggingface.co/blog/qwen4
  - Unsloth の説明: "Qwen's new 35B (3B active) MoE model" https://unsloth.ai/docs/models/qwen4-35b-a3b
  - UNVERIFIED: 「A = Active」という命名規則そのものを定義した公式文書は見つからなかった（card の書き方から読み取れる）。
- F9. 【重要】MoE は「動くのは一部でも、全部メモリに載せる」。Gemma 4 の公式説明。
  - 引用（要約されたもの、Gemma docs）: 26B A4B は "Mixture of Experts model"。1トークンあたり約40億パラメータを使うが、260億パラメータ全部をメモリに読み込む必要がある。
  - Gemma 4 model overview - Gemma Docs｜Google（更新日表示なし、© 2026）
  - https://gemma.ai/models/gemma-4/ （旧URL https://ai.google.dev/gemma/docs/core から転送）
  - ※原文の正確な英文は取得できず（WebFetch の要約）。記事では「〜と説明している」程度に。
- F10. 他社の書き方の例: Llama 4 Scout = "17B active parameters spread across 16 experts, with 109B total parameters"。名前は Llama-4-Scout-17B-16E（17B=動く量、16E=専門家16個）。Maverick は 17B active / 128 experts / 400B total。
  - The Llama 4 herd｜Meta AI Blog｜2025-04-05
  - https://ai.meta.com/blog/llama-4-multimodal-intelligence/
  - gpt-oss も名前と実数が違う: "gpt-oss-120b activates 5.1B parameters per token, while gpt-oss-20b activates 3.6B." "The models have 117b and 21b total parameters respectively." Introducing gpt-oss｜OpenAI｜2025-08-05 https://openai.com/index/introducing-gpt-oss/

### Gemma の「E4B」（effective）
- F11. 引用: "The "E" stands for "effective" parameters." E2B / E4B は Per-Layer Embeddings を使うので、重みのメモリは「effective」の数字より大きい。
  - Gemma 4 model overview｜Gemma Docs https://gemma.ai/models/gemma-4/
- F12. Gemma 4 E4B の card: "4.5B effective"（"8B with embeddings"）。Hub 表示は 8B params。コンテキスト 128K。
  - google/gemma-4-E4B-it｜Hugging Face https://huggingface.co/google/gemma-4-E4B-it
- F13. Gemma 4 の公式メモリ目安（重みだけ、20%の上乗せ込み）:
  | モデル | BF16 | SFP8 | Q4_0 |
  |---|---|---|---|
  | E2B | 11.4 GB | 5.7 GB | 2.9 GB |
  | E4B | 17.9 GB | 8.9 GB | 4.5 GB |
  | 12B | 26.7 GB | 13.4 GB | 6.7 GB |
  | 26B A4B | 57.7 GB | 28.8 GB | 14.4 GB |
  | 31B | 69.9 GB | 34.9 GB | 17.5 GB |
  - "Gemma 4 models are available in 5 parameter sizes: E2B, E4B, 12B, 31B and 26B A4B." 数字は文脈（会話の長さ）やソフトの分を含まない。
  - https://gemma.ai/models/gemma-4/
- F14. Gemma 3n の説明（参考）: "The **`E`** prefix indicates these models can operate with a reduced set of Effective parameters." E2B は通常実行で "over 5 billion parameters are loaded"、PLE キャッシュ等で "an effective memory load of just under 2 billion (1.91B) parameters"。
  - Gemma 3n model overview｜Gemma Docs https://gemma.ai/models/gemma-3n/

### 配布形式・量子化の名前（-GGUF / -MLX / -AWQ / -GPTQ / FP8 / MXFP4 / NVFP4）
- F15. 量子化の基本（数字が分かりやすい）: "Models are usually loaded in bf16, which takes 2 bytes per parameter. An 8B model needs about 16GB for its weights in bf16, about 8GB at 8 bits, and about 4–5GB at 4 bits. Fewer bits cost some accuracy"
  - Overview（Quantization）｜Hugging Face Transformers docs（main）
  - https://huggingface.co/docs/transformers/main/en/quantization/overview
- F16. GGUF は1ファイルに重み・設定・トークナイザーをまとめる: "A GGUF checkpoint is a single file that holds the weights, config, and tokenizer, and it has no `config.json`"（同ページ）。
- F17. AWQ: "Activation-aware Weight Quantization (AWQ) preserves a small fraction of the weights that are important for LLM performance to compress a model to 4-bits with minimal performance degradation." 見分け方は config.json の `quant_method: "awq"`。
  - AWQ｜HF Transformers docs https://huggingface.co/docs/transformers/main/en/quantization/awq （論文 https://hf.co/papers/2306.00978 ）
- F18. GPTQ: "quantizes a model one layer at a time and uses a small calibration dataset to update the remaining weights so they compensate for each layer's rounding error." Bits: 2, 3, 4, 8。例: Qwen/Qwen2.5-1.5B-Instruct-GPTQ-Int4。
  - GPTQ｜HF Transformers docs https://huggingface.co/docs/transformers/main/en/quantization/gptq （論文 https://huggingface.co/papers/2210.17323 ）
- F19. FP8（fine-grained）: "stores weights in FP8 (E4M3) with one scale per 2D block of weights, 128x128 by default" "the format DeepSeek-V3 and many other FP8 checkpoints on the Hub use"。
  - 【重要・古いGPU】"On CUDA, FP8 compute needs compute capability 8.9 or higher, like an RTX 4090 or H100. On an older GPU, Transformers dequantizes the model to bf16 and logs a warning."（＝古いGPUでは容量の節約にならない）
  - Fine-grained FP8｜HF Transformers docs https://huggingface.co/docs/transformers/main/en/quantization/finegrained_fp8
  - 参考: NVIDIA の一覧で RTX 3060 = 8.6、RTX 4060/4090 = 8.9、RTX 5070/5090 = 12.0、GTX 1650 Ti = 7.5（GTX 1660 系は旧GPU一覧に回されていて未確認）。CUDA GPU Compute Capability｜NVIDIA Developer https://developer.nvidia.com/cuda-gpus
- F20. MXFP4: OCP の Microscaling 仕様の4ビット浮動小数点。"It stores E2M1 values in blocks that share one power-of-two (E8M0) scale." gpt-oss では MoE の専門家の重みだけを MXFP4 にする: "MXFP4 quantizes only the expert weights. The attention layers, router, embeddings, and `lm_head` keep their original precision."
  - MXFP4｜HF Transformers docs https://huggingface.co/docs/transformers/main/en/quantization/mxfp4
- F21. OCP MX 仕様 v1.0（2023年9月、Microsoft・AMD・Arm・Intel・Meta・NVIDIA・Qualcomm の共著）の表: MXFP4 = 要素 FP4 (E2M1) 4ビット、ブロック 32、スケール E8M0 8ビット。
  - → 1値あたり (32×4＋8)÷32 = 4.25 ビット（計算）。
  - OCP Microscaling Formats (MX) Specification Version 1.0｜Open Compute Project｜Sep 2023 https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf
- F22. gpt-oss は最初から MXFP4 で配布: "post-trained with MXFP4 quantization of the MoE weights"、20b は "run within 16GB of memory"、120b は 80GB。
  - https://huggingface.co/openai/gpt-oss-20b ／ https://openai.com/index/introducing-gpt-oss/
- F23. NVFP4: NVIDIA Blackwell で導入された4ビット形式。E2M1、"16-value micro-block" ごとに FP8 (E4M3) のスケール＋テンソルごとに FP32 のスケール。MXFP4（32値ごと、E8M0）よりブロックが小さく誤差が小さい。約4.5ビット/値。"reduces the model memory footprint by approximately 3.5x relative to FP16, and approximately 1.8x compared to FP8." DeepSeek-R1-0528 で "1% or less accuracy degradation"。
  - Introducing NVFP4 for Efficient and Accurate Low-Precision Inference｜NVIDIA Technical Blog｜2025-06-24
  - https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/
- F24. MLX: Apple Machine Learning Research の Apple シリコン向けフレームワーク。"MLX is a model training and serving framework for Apple silicon made by Apple Machine Learning Research." 変換は `mlx_lm.convert --hf-path ... -q`。変換済みは mlx-community が配布。
  - Using MLX at Hugging Face｜HF Hub docs https://huggingface.co/docs/hub/mlx
  - mlx-lm README: "a Python package for generating text and fine-tuning large language models on Apple silicon with MLX." https://github.com/ml-explore/mlx-lm
- F25. 同じモデルの公式・準公式の別形式の例（Qwen4-35B-A3B）: BF16 = Qwen/Qwen4-35B-A3B、FP8 = Qwen/Qwen4-35B-A3B-FP8、GGUF = ggml-org/Qwen4-35B-A3B-GGUF、MLX = mlx-community/Qwen4-35B-A3B-4bit-text など。
  - https://huggingface.co/blog/qwen4
- F26. 量子化版がどの元モデルから作られたかは、HF の model card の `base_model`（と `base_model_relation: quantized`）で示される。
  - 引用: "If your model is a fine-tune, an adapter, or a quantized version of a base model, you can specify the base model in the model card metadata section."
  - Model Cards｜HF Hub docs https://huggingface.co/docs/hub/model-cards

### GGUF の量子化名（Q4_K_M など）
- F27. HF の GGUF 解説の表（ブロック構造とビット数）:
  - Q4_K: "Super-blocks with 8 blocks, each block has 32 weights ... resulting in 4.5 bits-per-weight."
  - Q5_K: 5.5 bpw ／ Q6_K: 6.5625 bpw ／ Q3_K: 3.4375 bpw ／ Q2_K: 2.625 bpw
  - IQ4_XS: "Weight `w` is obtained using `super_block_scale` & `importance matrix`, resulting in 4.25 bits-per-weight." ／ IQ2_XS: 2.31 bpw ／ IQ3_XXS: 3.06 bpw ／ IQ1_S: 1.56 bpw
  - Q8_0・Q4_0 などは "Legacy quantization method (not used widely as of today)."
  - MXFP4: "4-bit Microscaling Block Floating Point."
  - GGUF｜HF Hub docs https://huggingface.co/docs/hub/gguf
  - UNVERIFIED: 「K」「S/M/L」「IQ」の文字の意味（K-quants、Small/Medium/Large、i-quants）を1文で定義した公式文は見つからなかった。HF の表では Q4_K は「K系の4ビット」、_S/_M/_L は llama.cpp の量子化レシピ名（どの層を何ビットにするかの組み合わせ）。記事では「〜と読める」程度に。
- F28. GGUF ファイル名の命名規則（仕様）: `[<Sidecar>]<BaseName><SizeLabel><FineTune><Version><Encoding><Type><Shard>.gguf`、例 "Mixtral-8x7B-v0.1-KQ2.gguf"。分割ファイルは "00001-of-00009" のように5桁。
  - GGUF（docs/gguf.md）｜ggml-org/ggml（GitHub）https://github.com/ggml-org/ggml/blob/master/docs/gguf.md

### Unsloth の「UD-」
- F29. Unsloth Dynamic: "Rather than modifying only select layers, we now dynamically adjust the quantization type of every possible layer"（層ごとに量子化の種類を変える）。校正データは ">1.5M tokens (depending on model)"。
  - Unsloth Dynamic 2.0 / 3.0 GGUFs｜Unsloth Docs（最新節 "Unsloth Dynamic V3.1 (Nov 2026)"）
  - https://unsloth.ai/docs/basics/unsloth-dynamic-2.0-ggufs ／ https://unsloth.ai/docs/basics/dynamic-3.0-ggufs
- F30. Dynamic 3.0: "We do not train on the imatrix calibration dataset, and we do NOT use QAT or QAD."（すべて学習後の量子化）
  - https://unsloth.ai/docs/basics/dynamic-3.0-ggufs
- F31. UNVERIFIED: 「UD = Unsloth Dynamic」と明記した公式文は見つからなかった。ファイル名（UD-Q4_K_XL など）と model card の "Unsloth Dynamic v3.1 GGUFs achieve superior accuracy for local inference." から読み取れるだけ。_XL は llama.cpp 本家にはない Unsloth 独自の段。
  - https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF

---

## 2. 量子化の品質とサイズ

- F32. 【重要】llama.cpp の perplexity README にある LLaMA 3 8B の比較表（f16 との差。KLD は小さいほど元に近い）:
  | 種類 | imatrix | サイズ GiB | PPL | KLD |
  |---|---|---|---|---|
  | f16 | なし | 14.97 | 6.233 | 0.00055 |
  | q8_0 | なし | 7.96 | 6.234 | 0.00136 |
  | q6_K | なし | 6.14 | 6.253 | 0.00545 |
  | q5_K_M | なし | 5.33 | 6.289 | 0.01076 |
  | q4_K_M | なし | 4.58 | 6.407 | 0.03127 |
  | q4_0 | なし | 4.34 | 6.700 | 0.07194 |
  | iq4_XS | WT 10m | 4.14 | 6.460 | 0.03633 |
  | q3_K_M | なし | 3.74 | 6.888 | 0.10191 |
  | iq3_XXS | WT 10m | 3.05 | 7.458 | 0.18363 |
  | q2_K | なし | 2.96 | 9.752 | 0.44513 |
  | q2_K | WT 10m | 2.96 | 8.648 | 0.33222 |
  | iq2_XS | WT 10m | 2.43 | 10.761 | 0.54629 |
  - PPL: "Perplexity measures how well the model can predict the next token with lower values being better." KLD は f16 と量子化版の出力分布の近さ（0 = 同じ）。
  - 読み方の例（計算）: q4_K_M は f16 の約3分の1（4.58÷14.97≒0.31）で PPL +0.175。q8_0 はほぼ差なし（+0.001）。q2_K は imatrix なしで +3.52、imatrix ありで +2.42。
  - llama.cpp tools/perplexity/README.md｜ggml-org/llama.cpp（GitHub、日付なし）
  - https://github.com/ggml-org/llama.cpp/blob/master/tools/perplexity/README.md
- F33. llama.cpp の量子化ツール本体の一覧（Llama-3-8B 基準の目安）: Q4_K_M "4.58G, +0.1754 ppl"、Q5_K_M "5.33G, +0.0569 ppl"、Q6_K "6.14G, +0.0217 ppl"、Q8_0 "7.96G, +0.0026 ppl"、Q4_0 "4.34G, +0.4685 ppl"、Q3_K_M "3.74G, +0.6569 ppl"、Q2_K "2.96G, +3.5199 ppl"。
  - llama.cpp tools/quantize/quantize.cpp（QUANT_OPTIONS）
  - https://raw.githubusercontent.com/ggml-org/llama.cpp/master/tools/quantize/quantize.cpp
- F34. quantize README の表（Llama-3.1-8B、bits/weight とサイズ GiB）: Q2_K 3.16/2.95、Q3_K_M 4.00/3.74、Q4_K_S 4.67/4.36、Q4_K_M 4.89/4.58、Q5_K_M 5.70/5.33、Q6_K 6.56/6.14、Q8_0 8.50/7.95、IQ2_XS 2.59/2.42、IQ4_XS 4.46/4.17、F16 16.00/14.96。生成速度（t/s @128）は Q4_K_M 71.93、Q8_0 50.93、F16 29.17（小さいほど速い傾向）。
  - 注: 「Q4_K_M」の名前の bpw（4.5）とファイル全体の bpw（4.89）は違う（層によって高いビットを混ぜるため）。
  - llama.cpp tools/quantize/README.md https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md
- F35. UNVERIFIED（公式の「推奨」は見つからず）: llama.cpp の README / quantize.cpp に「Q4_K_M を推奨」の明記はなかった（昔のヘルプにあった "*recommended*" 表記は現行版では確認できず）。
- F36. 代わりに使える公式の目安:
  - LM Studio: "Choose a 4-bit option or higher if your machine is capable enough for running it." "The `Q` represents a technique called "Quantization", which roughly means compressing model files in size, while giving up some degree of quality."
    - Download an LLM｜LM Studio Docs https://lmstudio.ai/docs/app/basics/download-model
  - Unsloth（Qwen4-35B-A3B）: 12GB → UD-IQ2_XXS、16GB → UD-Q3_K_XL、24GB → UD-IQ4_XS、32GB・Mac → UD-Q4_K_XL。"Last updated: December 8, 2026"。必要メモリの目安 4-bit 21〜25GB、8-bit 41GB。ダウンロードサイズ UD-Q4_K_XL 36.2GB、UD-IQ4_XS 32.0GB、UD-Q8_K_XL 62.3GB。
    - Qwen4 35B-A3B: How to Run Locally｜Unsloth Docs https://unsloth.ai/docs/models/qwen4-35b-a3b
- F37. imatrix（重要度行列）: "Compute an importance matrix for a model and given text dataset. Can be used during quantization to enhance the quality of the quantized models." 校正用テキストが必須。
  - llama.cpp tools/imatrix/README.md https://github.com/ggml-org/llama.cpp/blob/master/tools/imatrix/README.md
  - quantize README: 精度の低下は "can be minimized by using a suitable imatrix file." https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md
  - 上の表（F32）で q2_K は imatrix の有無で PPL 9.75 → 8.65。perplexity README は Wikitext のトークン数を増やしても一貫した改善はなかったとしている。
- F38. Unsloth Dynamic 2.0 の KL 比較（Gemma 3 系、小さいほど良い）: Q4_K_XL KLD 0.0237（15.64GB）、Q3_K_XL 0.0806（12.76GB）、Q2_K_XL 0.2209（9.95GB）、IQ1_S 0.9729（6.06GB）。
  - MMLU 5-shot（Gemma 3 27B）: Q4_K_M 71.23（15.41GB）、Q4_K_XL 71.47（15.64GB）、Q5_K_M 71.77（17.95GB）、Q6_K 71.87（20.64GB）、Q8_0 71.60（26.74GB）、IQ2_XXS 59.20（7.31GB）、IQ1_S 41.87（6.06GB）。Google QAT 版 70.64（17.2GB）。
  - → 4ビット以上はほぼ横ばい、2ビット以下で急に下がる（読み取り）。Q8_0 が Q6_K より低いのは誤差の範囲と思われる（推測）。
  - https://unsloth.ai/docs/basics/unsloth-dynamic-2.0-ggufs
- F39. Unsloth の注意: 1ビットは道具の呼び出し（agentic）に使わない。"1-bit should not be used for agentic use-cases"。UD-Q2_K_XL から UD-IQ2_S で "sharp drop off"。
  - https://unsloth.ai/docs/basics/dynamic-3.0-ggufs

---

## 3. ファイル形式

### safetensors と pickle
- F40. "Safetensors is a new simple format for storing tensors safely (as opposed to pickle) and that is still fast (zero-copy)."
  - Safetensors｜Hugging Face docs https://huggingface.co/docs/safetensors/index
- F41. 監査: "Audit shows that safetensors is safe and ready to become the default"｜HF Blog｜2023-05-23。Trail of Bits が監査、EleutherAI・Stability AI と協力。"No critical security flaw leading to arbitrary code execution was found."
  - https://huggingface.co/blog/safetensors-security-audit
- F42. pickle の危険: "There are dangerous arbitrary code execution attacks that can be perpetrated when you load a pickle file." pickle は "the default format for PyTorch model weights"。`pytorch_model.bin` など pickle ファイルは Hub で import 一覧をスキャンして表示するが、"this is not 100% foolproof."
  - Pickle Scanning｜HF Hub docs https://huggingface.co/docs/hub/security-pickle
- F43. PyTorch 公式: "torch.load() uses an unpickler under the hood. **Never load data from an untrusted source.**" 現行の既定は `weights_only=True`。
  - torch.load｜PyTorch 2.16 docs https://docs.pytorch.org/docs/2.16/generated/torch.load.html

### GGUF
- F44. "GGUF is a file format for storing models for inference with GGML and executors based on GGML." 目標の1つ: "Full information: all information needed to load a model is contained in the model file"、"Single-file deployment"、"`mmap` compatibility"。
  - https://github.com/ggml-org/ggml/blob/master/docs/gguf.md
- F45. GGUF の中にチャットテンプレートとライセンスも入る: `tokenizer.chat_template` = "a Jinja template that specifies the input format expected by the model"。`general.license` = SPDX 形式のライセンス名（本文やURLではない）。
  - 同上 → 注意: GGUF にはライセンスの「名前」しか入らないので、LICENSE 本文は別に保存する必要がある（読み取り）。
- F46. HF: "unlike tensor-only file formats like safetensors ... GGUF encodes both the tensors and a standardized set of metadata." Hub にはメタデータとテンソルを見るビューアーがある。
  - https://huggingface.co/docs/hub/gguf
- F47. 画像入力用の別ファイル mmproj: llama.cpp では `-m` でテキストモデル、`--mmproj` で "multimodal projector" を指定（例 `llama-server -m gemma-3-4b-it-Q4_K_M.gguf --mmproj mmproj-gemma-3-4b-it-Q4_K_M.gguf`）。→ 画像を使うなら mmproj もいっしょに保存。
  - llama.cpp docs/multimodal.md https://github.com/ggml-org/llama.cpp/blob/master/docs/multimodal.md

### Ollama の保存場所
- F48. 既定の場所: macOS `~/.ollama/models`、Linux `/usr/share/ollama/.ollama/models`、Windows `C:\Users\%username%\.ollama\models`。変更は環境変数 `OLLAMA_MODELS`。Linux 標準インストールでは `sudo chown -R ollama:ollama <directory>` が必要。
  - Ollama FAQ "Where are models stored?"｜Ollama Docs https://docs.ollama.com/faq
  - ソース: `return filepath.Join(home, ".ollama", "models")`、OLLAMA_MODELS = "The path to the models directory" https://raw.githubusercontent.com/ollama/ollama/main/envconfig/config.go
- F49. 中身は manifests と blobs（ソースコードで確認、v0.9.0）: `filepath.Join(envconfig.Models(), "manifests")`、`filepath.Join(envconfig.Models(), "blobs", digest)`、`strings.ReplaceAll(digest, ":", "-")`（blob のファイル名は `sha256-…`）。既定 `registry.ollama.ai` / `library` / `latest`。
  - ollama/ollama server/modelpath.go（v0.9.0）https://cdn.jsdelivr.net/gh/ollama/ollama@0.9.0/server/modelpath.go
  - API docs: blob は "the expected SHA256 digest of the file" で指定。https://raw.githubusercontent.com/ollama/ollama/main/docs/api.md
  - UNVERIFIED（公式ドキュメント）: manifests/blobs の構成を説明した利用者向けの公式文書は見つからず、ソースコードのみ。最新版で変わっていないかは未確認。

### LM Studio の保存場所
- F50. 既定 `~/.lmstudio/models/`、構成は `publisher/model/model-file.gguf`（例 `infra-ai/ocelot-v1/ocelot-v1-instruct-q4_0.gguf`）。取り込みは `lms import <path/to/model.gguf>`（experimental）。
  - Import Models｜LM Studio Docs https://lmstudio.ai/docs/app/advanced/import-model
- F51. 場所の変更: "You can change the models directory by heading to My Models"。
  - https://lmstudio.ai/docs/app/basics/download-model
  - UNVERIFIED: 変更したとき既存ファイルが移動されるかは公式に書かれていない（第三者記事は「移動されない」）。

---

## 4. 入手と確認

### Hugging Face CLI
- F52. コマンド名は `hf`。"the Hugging Face CLI has been officially renamed from `huggingface-cli` to `hf`!" 旧コマンドは警告付きで動く（例 "'huggingface-cli whoami' is deprecated. Use 'hf auth whoami' instead."）。形は `hf <resource> <action>`、ログインは `hf auth login`。
  - Say hello to `hf`: a faster, friendlier Hugging Face CLI｜HF Blog｜2025-07-25 https://huggingface.co/blog/hf-cli
  - huggingface_hub v1.0｜HF Blog｜2025-10-27: "The streamlined `hf` command replaces the legacy `huggingface-cli`" https://huggingface.co/blog/huggingface-hub-v1
- F53. ダウンロード例: `hf download gpt2 config.json`（1ファイル）、`hf download HuggingFaceH4/zephyr-7b-beta`（全部）、`--local-dir` でフォルダ指定、`--include "*.safetensors" --exclude "*.fp16.*"`、`--revision`。`--dry-run` で大きさを事前確認。既定の保存先は `HF_HOME` のキャッシュ（例 `~/.cache/huggingface/hub/`）。
  - Command Line Interface (CLI)｜huggingface_hub docs（v2.8.0）https://huggingface.co/docs/huggingface_hub/guides/cli
  - Download files from the Hub https://huggingface.co/docs/huggingface_hub/guides/download
- F54. 版を固定: revision にはブランチ・タグ・PR・コミットハッシュが使える。"When using the commit hash, it must be the full-length hash instead of a 7-character commit hash."
  - https://huggingface.co/docs/huggingface_hub/guides/download
  - 例: openai/gpt-oss-20b の現在のコミット `6cee5e81ee83917806bbde320786a8fb61efebee`（lastModified 2025-08-26）。API https://huggingface.co/api/models/openai/gpt-oss-20b
- F55. 【重要】照合コマンド: "Use `hf cache verify` to validate local files against their checksums on the Hub. You can verify either a cache snapshot or a regular local directory." 例 `hf cache verify <repo> --revision <hash>`、`--local-dir /path/to/repo`。不一致なら一覧を出して非ゼロで終了。
  - https://huggingface.co/docs/huggingface_hub/guides/cli
- F56. SHA256: 大きいファイルは Git LFS 形式のポインタ（`oid sha256:…` と `size`）で管理。"Xet-backed repositories continue to use the Git LFS pointer file format"。Hub の API も各ファイルの sha256 を返す（例 gpt-oss-20b の model-00000-of-00002.safetensors = `16d0f997dc…2312427`、4,792,272,488 bytes）。
  - Backward Compatibility with LFS｜HF Hub docs https://huggingface.co/docs/hub/xet/legacy-git-lfs
  - Storage limits（git log の例で pointer の書式）https://huggingface.co/docs/hub/storage-limits
  - API: https://huggingface.co/api/models/openai/gpt-oss-20b/tree/main
  - UNVERIFIED: Web 画面のファイルページに「SHA256:」が出ることを説明した公式ドキュメントのページは見つからず（実際のページ表示と API で確認できるのみ）。
- F57. 面白い実例（API で確認）: ggml-org/Qwen4-35B-A3B-GGUF では「Q4_K-0000x-of-00003.gguf」と「Q4_K_M-0000x-of-00003.gguf」の sha256 が完全に同じ（例 2本目 `5adee87d…0a0634`）。名前が違っても中身が同じことが sha256 で分かる。
  - https://huggingface.co/api/models/ggml-org/Qwen4-35B-A3B-GGUF/tree/main
- F58. Xet: Hub の新しい保存方式。"It enables chunk-level deduplication, smaller uploads, and faster downloads than Git LFS." 新規ユーザーは 2025-05-23 から既定（"All new users and organizations will now be onboarded with Xet by default."）。2025-10-27 時点で "all 77PB+ over 6,000,000 repositories have been migrated to the Xet backend"。旧クライアントは LFS 互換の仕組みでそのまま使える。
  - Xet: our Storage Backend｜HF Hub docs https://huggingface.co/docs/hub/xet/index
  - Changelog https://huggingface.co/changelog/xet-default-for-new-users
  - https://huggingface.co/blog/huggingface-hub-v1
  - `hf_transfer` は廃止、`hf_xet` に置き換え（huggingface_hub 0.32.0 以降は自動で入る）。https://huggingface.co/docs/huggingface_hub/guides/download
- F59. ゲート付きモデル: ログインして、ブラウザーで条件に同意（ユーザー名・メールが作者に共有される）。自動承認と手動承認がある。"Requesting access can only be done from your browser." 【重要】"The model authors have complete control over model access. In particular, they can decide at any time to block your access to the model without prior notice"。スクリプトからのダウンロードにはトークンが必要（`hf auth login`）。
  - Gated models｜HF Hub docs https://huggingface.co/docs/hub/models-gated
  - 例: meta-llama/Llama-4-Scout-17B-16E-Instruct は gated = "manual"、license = other（llama4）。API https://huggingface.co/api/models/meta-llama/Llama-4-Scout-17B-16E-Instruct
- F60. トークン: 種類は fine-grained / read / write。"Use this role if you only need to read content"（read）。用途ごとに分けて作る、漏らさない、1年使わないと自動失効（30日前にメール）。
  - User access tokens｜HF Hub docs https://huggingface.co/docs/hub/security-tokens

### Ollama
- F61. `ollama pull`: "Download or update a model on the local server"。"To update a model, pull it again with the same tag. Ollama downloads only the files missing from the local server."
  - Pull a model｜Ollama API docs https://docs.ollama.com/api/pull
  - CLI 一覧（pull / rm / ls / create / ps / stop / serve など）https://docs.ollama.com/cli
- F62. `ollama show --modelfile`: "To view the Modelfile of a given model, use the `ollama show --modelfile` command." FROM には既存モデル名、safetensors のフォルダ、GGUF のパス（絶対パスか Modelfile からの相対）を書ける。
  - Modelfile Reference｜Ollama Docs https://docs.ollama.com/modelfile
- F63. GGUF の取り込み: Modelfile に `FROM /path/to/file.gguf` → `ollama create my-model`。分割 GGUF は `FROM /path/to/model-*.gguf`。"Ollama does not quantize GGUF models during import." `ollama cp mymodel myuser/mymodel` で名前をコピー。
  - Importing a Model｜Ollama Docs https://docs.ollama.com/import
- F64. エクスポート: 公式の「export / save」コマンドは CLI 文書に見当たらない（docs.ollama.com/cli に記載なし）。→ バックアップは元の GGUF を自分で保存し、Modelfile（`ollama show --modelfile`）を控えるのが確実（読み取り）。
  - UNVERIFIED: 「export 機能はない」と公式が明言した文は見つからず（記載がないことの確認のみ）。

---

## 5. 配布終了のリスク（実例）

- F65. WizardLM-2（Microsoft の研究チーム）: 2024年4月に公開後、1日以内に取り下げ。引用 "We accidentally missed an item required in the model release process — toxicity testing,"。HF の CEO は他の WizardLM モデルも消えたことで多くのプロジェクトが壊れたと発言（"were collectively downloaded over a hundred thousand times a month."）。
  - Tencent hires WizardLM team, a Microsoft AI group with an odd history｜TechCrunch（Kyle Wiggers）｜2025-05-13 https://techcrunch.com/2025/05/13/tencent-hires-wizardlm-team-a-microsoft-ai-group-with-an-odd-history/
  - 404 Media（Emanuel Maiberg、2024-04-23）: 公開から "a few hours later" に削除、"several people downloaded the model and reuploaded it" https://404media.co/microsoft-deleted-its-llm-because-it-didnt-get-a-safety-test-but-now-its-everywhere
  - UNVERIFIED: 元の X 投稿（2024-04-16 とされる）は直接開けていない。
- F66. Stable Diffusion v1.5（画像生成、参考）: runwayml/stable-diffusion-v1-5 のページが削除。アーカイブの説明 "This is an archival re-upload of Stable Diffusion v1.5"、元は "until RunwayML took down that page"。
  - Comfy-Org/stable-diffusion-v1-5-archive｜Hugging Face https://huggingface.co/Comfy-Org/stable-diffusion-v1-5-archive
  - UNVERIFIED: 削除日（2024年8月ごろとフォーラム）と理由は公式発表なし。
- F67. Hugging Face による削除: GLM-5.3 の改造版（"abliterated for offensive cyber"、リポジトリ名 penclaw-GLM-5.3-abliterated-for-offensive-cyber）を10月上旬に削除。ほかの同じ作者のモデルは残っていた。HF は質問に回答せず。
  - Hugging Face appears to be hosting a load of models that could be used for cyber attacks｜Transformer（Chris Stokel-Walker）｜2026-11-11 https://www.transformernews.ai/p/hugging-face-appears-to-be-hosting
- F68. HF のコンテンツポリシー（Effective Date: April 10, 2025）: 対応として "Removing or Disabling access to the Content" など。禁止例 "Content that attempts to transmit or generate malicious code" など。
  - Content Policy｜Hugging Face https://huggingface.co/content-policy
- F69. ゲートは作者がいつでも止められる（F59 の引用）。Gemma Terms も "Google reserves the right to restrict (remotely or otherwise) usage"（Section 3.2）。
  - Gemma Terms of Use（Last modified: April 1, 2026）https://gemma.ai/resources/terms/
- F70. HF の保存容量の方針変更: 2024-12-10 の告知で "public storage is free, and (unless blatant abuse) unlimited"、"private storage is paid above a significant free tier (1TB if you have a paid account, 100GB otherwise)"。現在の docs では無料アカウントの公開保存は "Best-effort"、非公開 100GB。"Beyond the first few gigabytes, please use this resource responsibly"。1ファイル最大 500GB（推奨は 200GB 未満に分割）。
  - julien-c の投稿｜Hugging Face｜2024-12-10 https://huggingface.co/posts/julien-c/388331843225875
  - Storage limits｜HF Hub docs https://huggingface.co/docs/hub/storage-limits
  - → 大量の量子化版（"hundreds of automated quants"）も容量に数えると明記。配布者側の都合で古い量子化版が整理される可能性（推測）。
- F71. Ollama のクラウドモデルは引退あり: "Ollama occasionally deprecates and retires older cloud models as newer models become available." "Cloud model retirement does not affect local models."
  - Cloud model lifecycle｜Ollama Docs https://docs.ollama.com/cloud/model-lifecycle
  - UNVERIFIED: ollama.com のライブラリからローカル用モデルが削除された公式の実例は見つからなかった。
- F72. ライセンス変更の実例: Stability AI は SD3 の商用ライセンスが "caused some confusion and concern in the community" として改定、"Our new Community License is now free for research, non-commercial, and commercial use"（年商100万ドルまで）。
  - License Update｜Stability AI｜Jul 5（年はページに表示なし。SD3 Medium 公開の2024年と思われる）https://stability.ai/news-updates/license-update
- F73. 逆向きの変更: Gemma 4 は Apache 2.0 に。"Gemma 4 models are the first in the Gemmaverse to be released under the OSI-approved Apache 2.0 license."
  - Gemma 4: Expanding the Gemmaverse with Apache 2.0｜Google Open Source Blog｜2026-04-02 https://opensource.googleblog.com/2026/03/gemma-4-expanding-the-gemmaverse-with-apache-20.html
  - Gemma Terms は "apply to Gemma models listed in the Appendix"、"For Gemma 4 terms, see the Gemma 4 license."（Gemma 3 以前は Gemma Terms のまま）https://gemma.ai/resources/terms/

### ライセンスと私的なバックアップ
- F74. Apache 2.0: "perpetual, worldwide, non-exclusive, no-charge, royalty-free ... reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute"。再配布の条件: "You must give any other recipients of the Work or Derivative Works a copy of this License"、変更したファイルに表示、NOTICE を残す。
  - Apache License, Version 2.0｜Apache Software Foundation https://www.apache.org/licenses/LICENSE-2.0
- F75. Llama 4 Community License（Effective Date: April 5, 2025）: "use, reproduce, distribute, copy, create derivative works of, and make modifications"。配布するときは契約書の写し、"Built with Llama" の表示、Notice ファイルに "Llama 4 is licensed under the Llama 4 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved."、派生モデル名の先頭に "Llama"。月間7億人超の事業者は別途許諾。
  - https://dev.meta.ai/llama/llama4/license/ （旧URL https://www.llama.com/llama4/license/ から転送）
- F76. Gemma Terms（Gemma 3 以前向け）: 配布時は "You must provide all third party recipients of Gemma or Model Derivatives a copy of this Agreement."、通知文 "Gemma is provided under and subject to the Gemma Terms of Use found at gemma.ai/resources/terms."
  - https://gemma.ai/resources/terms/
  - 読み取り: 自分用のコピー（私的なバックアップ）は各ライセンスの「copy / reproduce」の許諾の範囲。人に渡すときに条件がつく。※法的な判断ではないと記事で添える。
- F77. HF の license 欄: `license: other` のときは "please add the license's text to a `LICENSE` file inside your repo"。
  - Licenses｜HF Hub docs https://huggingface.co/docs/hub/repositories-licenses

---

## 6. バックアップのやり方

### 何を残すか（実際のファイル一覧）
- F78. openai/gpt-oss-20b のファイル（API）: LICENSE（11,357 B）、USAGE_POLICY、README.md、chat_template.jinja（16,738 B）、config.json、generation_config.json、tokenizer.json（27,868,174 B）、tokenizer_config.json、special_tokens_map.json、model.safetensors.index.json、重み3本（4,792,272,488＋4,798,702,184＋4,170,342,232 B）。
  - 重みの合計 13,761,316,904 B ≒ 13.8GB（計算）。ほかに original/・metal/ フォルダがあり、リポジトリ全体の usedStorage は 41,382,448,021 B ≒ 41.4GB → 全部落とすと約3倍。`--include` で必要な分だけに（読み取り）。
  - https://huggingface.co/api/models/openai/gpt-oss-20b/tree/main ／ https://huggingface.co/api/models/openai/gpt-oss-20b
- F79. ggml-org/gemma-4-E4B-it-GGUF: Q4_0 4,590,807,392 B（≒4.6GB）、Q8_0 8,031,237,344 B（≒8.0GB）、BF16 15,053,092,064 B（≒15.1GB）、画像用 mmproj Q8_0 559,874,848 B（≒0.56GB）。
  - https://huggingface.co/api/models/ggml-org/gemma-4-E4B-it-GGUF/tree/main
- F80. ggml-org/Qwen4-35B-A3B-GGUF（3分割）: Q4_K_M 合計 32,897,838,496 B ≒ 32.9GB、Q8_0 合計 49,003,965,856 B ≒ 49.0GB、Q2_K 合計 27,864,673,920 B ≒ 27.9GB（計算）。mmproj Q8_0 ≒ 0.61GB、MTP 用ファイルも別にある。
  - https://huggingface.co/api/models/ggml-org/Qwen4-35B-A3B-GGUF/tree/main
  - unsloth/Qwen4-35B-A3B-GGUF には LICENSE・README.md・imatrix_unsloth.gguf_file（≒389MB）・mmproj（BF16 ≒ 0.90GB）・engram/ フォルダも。https://huggingface.co/api/models/unsloth/Qwen4-35B-A3B-GGUF/tree/main
- F81. Ollama の gemma4 のタグ例: latest = e4b（6.6GB〜9.5GB）、e4b-it-q4_K_M 6.6GB、e4b-it-q8_0 9.0GB、e4b-it-bf16 16GB、26b-it-q4_K_M 18GB、31b-it-q4_K_M 20GB、31b-it-bf16 63GB。
  - gemma4 tags｜Ollama https://ollama.com/library/gemma4/tags
- F82. 保存しておくとよいもの（上の出典の組み合わせ。まとめは筆者）: ①重み（GGUF なら分割全部、画像用 mmproj）②LICENSE（GGUF には名前しか入らない、F45）③README（model card、用途・制限・学習データ、F26）④tokenizer と chat_template（safetensors 版の場合。GGUF は中に含む、F45）⑤config.json ⑥リポジトリ名とコミットハッシュ（F54）⑦各ファイルの SHA256（F56）⑧Ollama なら Modelfile（F62）。

### 保存の考え方（日本の公的機関）
- F83. 【重要】IPA の「321ルール」: "重要なデータのバックアップは「321ルール」を適用するようにしてください。" "321ルールとは、データを3つ持ち（運用データ1つ、バックアップデータ2つ）、2種類の異なる媒体でバックアップし、そのうち1つは異なる場所（オフサイト）で保管する、という理想的なバックアップの方法とされています。"（企業・組織の管理者向けの節）。個人向け: "特に重要なデータは必ずバックアップを行ってください。"
  - 日常における情報セキュリティ対策｜IPA（情報処理推進機構）｜更新 2023-04-20
  - https://www.ipa.go.jp/security/measures/everyday.html
- F84. 総務省: "サイバー攻撃、災害等何がおきても、どれかひとつは残るようにするという考え方が重要です。" "バックアップ先はネットワーク的に分離できることが重要です。" "平時からバックアップを戻す訓練を実施しておくことも推奨されます。"
  - データ復旧・バックアップの管理｜国民のためのサイバーセキュリティサイト｜総務省（日付表示なし）
  - https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/security/business/admin/13/
- F85. 総務省: "安全にパソコンを利用するためには、定期的なバックアップが不可欠です。" 外付けHDD: "他のメディアに比べて高速であるということと、必要に応じた容量のハードディスクを選択できるというメリットがあります。" ほかにオンラインストレージ、DVD-R・BD-R など。
  - データの保護・バックアップ｜国民のためのサイバーセキュリティサイト｜総務省 https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/security/business/staff/09

### HDD / SSD の長期保存
- F86. SSD は電源を切ったままの保持期間に規格の最低基準がある。JEDEC JESD218 の表（Seagate の技術資料に "©2010 JEDEC, reproduced with permission" として転載）: Client = 使用時 40°C（1日8時間）、電源オフ保存 30°C で **1 year**。Enterprise = 55°C（24時間）、40°C で 3 months。
  - さらに、TBW（書き込める量）の定義の条件の1つが "The SSD retains data with power off for the required time for its application class." → 書き込み寿命いっぱいまで使った状態での基準（読み取り）。新品なら普通はもっと長いとされるが、メーカーの保証値ではない。
  - Establishing Industry Endurance Standards for Solid State Storage（Technology Paper TP618）｜Seagate Technology｜November 2010
  - https://www.seagate.com/files/staticfiles/docs/pdf/whitepaper/tp618-ssd-tech-paper-us.pdf
  - UNVERIFIED: JEDEC の規格書（jedec.org、要登録・403）そのものは開けなかった。Dell のサポート記事（SSD を長期間電源オフにする場合の注意）も 403 で開けず。
- F87. HDD も壊れる: Backblaze の運用データで、2026年第1四半期の年換算故障率 1.24%、累計 1.39%（341,263台を分析）。
  - Backblaze Drive Stats for Q1 2026｜Backblaze Blog https://www.backblaze.com/blog/backblaze-drive-stats-for-q1-2026/
  - 注: データセンターで常時稼働の値。家で時々つなぐ外付けHDDとは条件が違う。
  - UNVERIFIED: HDD を通電せずに長期保管する場合のメーカー公式の目安（温度・年数）は見つからなかった。

---

## 7. 評価の基本

- F88. MMLU-Pro: MMLU より推論寄り、選択肢を4つから10個へ。"causing a significant drop in accuracy by 16% to 33% compared to MMLU"。プロンプトの違いによるぶれは 4〜5% → 約2%。
  - MMLU-Pro｜arXiv:2406.01574｜2024-06-03 https://arxiv.org/abs/2406.01574
  - データセット: "This dataset contains 12K complex questions across various disciplines."、14分野。https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro
- F89. GPQA: 生物・物理・化学の大学院レベル448問。専門家の正答率 65%（明らかなミスを除くと74%）、ネット検索ありの非専門家 34%（"Google-proof"）。
  - GPQA: A Graduate-Level Google-Proof Q&A Benchmark｜arXiv:2311.12022｜2023-11-20 https://arxiv.org/abs/2311.12022
  - Diamond: "GPQA Diamond (the diamond set, composed of 198 questions) is our highest quality subset which includes only questions where both experts answer correctly and the majority of non-experts answer incorrectly."（論文 PDF 本文）
  - 汚染対策の呼びかけ: "We request that you do not reveal examples from this dataset in plain text or images online, to reduce the risk of leakage into foundation model training corpora."（同 PDF）https://arxiv.org/pdf/2311.12022
- F90. Humanity's Last Exam（HLE）: "a multi-modal benchmark at the frontier of human knowledge"、2,500問、数学・人文・自然科学など。LLM が MMLU で90%超になり、従来の試験で差がつかなくなったため。
  - Humanity's Last Exam｜arXiv:2501.14249｜v1 2025-01-24、v12 2026-10-19 https://arxiv.org/abs/2501.14249
- F91. SWE-bench Verified: 実際の GitHub の issue（Python の12リポジトリ）から、パッチを書いてテストを通す。Verified は専門の開発者が確認した500問。
  - Introducing SWE-bench Verified｜OpenAI｜2024-08-13 https://openai.com/index/introducing-swe-bench-verified/
- F92. 【重要】OpenAI は SWE-bench Verified の報告をやめた（2026-02-23）: "SWE-bench Verified is increasingly contaminated." o3 がよく失敗した138問を調べると 59.4% に問題（正しい解答を落とすテストなど）。代わりに SWE-bench Pro を勧めた。
  - Why SWE-bench Verified no longer measures frontier coding capabilities｜OpenAI｜2026-02-23 https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/
- F93. その SWE-bench Pro も: "we estimate that ~30% of SWE-bench Pro tasks are broken" "we retract our earlier recommendation to adopt SWE-Bench Pro."
  - Separating signal from noise in coding evaluations｜OpenAI｜2026-07-08 https://openai.com/index/separating-signal-from-noise-coding-evaluations/
- F94. SWE-Bench Pro: 1,865問、41リポジトリ、何時間〜何日かかる長い作業。公開・非公開・商用の3つに分け "contamination-resistant testbed"。
  - SWE-Bench Pro｜arXiv:2509.16941｜2025-09-21 https://arxiv.org/abs/2509.16941
- F95. Terminal-Bench: 端末（コマンドライン）での作業。2.0 は89問、"composed of 89 tasks in computer terminal environments inspired by problems from real workflows"、上位でも65%未満（論文時点）。サイトの現行は 4.1。"Hosted by Stanford / Harbor / Laude Institute."
  - Terminal-Bench｜arXiv:2601.11868｜2026-01-17（ICLR 2026）https://arxiv.org/abs/2601.11868
  - https://www.tbench.ai/
- F96. IFEval: 機械的に確認できる指示（"write in more than 400 words" など）。25種類、約500プロンプト。
  - Instruction-Following Evaluation for Large Language Models｜arXiv:2311.07911｜2023-11-14 https://arxiv.org/abs/2311.07911
- F97. LiveCodeBench: LeetCode・AtCoder・Codeforces から新しい問題を集め続ける。"a comprehensive and contamination-free evaluation of LLMs for code"。コード生成のほか自己修正・実行結果予測なども。
  - LiveCodeBench｜arXiv:2403.07974｜2024-03-12 https://arxiv.org/abs/2403.07974
- F98. 汚染（テスト問題を学習してしまう）の研究: GSM8k とそっくりな新問題 GSM1k で "accuracy drops of up to 8%"、"several families of models showing evidence of systematic overfitting"。一方 "many models, especially those on the frontier, show minimal signs of overfitting."
  - A Careful Examination of Large Language Model Performance on Grade School Arithmetic｜arXiv:2405.00332｜2024-05-01 https://arxiv.org/abs/2405.00332
- F99. 人の投票による評価: Chatbot Arena は "employs a pairwise comparison approach and leverages input from a diverse user base through crowdsourcing"、論文時点 "over 240K votes"。
  - Chatbot Arena｜arXiv:2403.04132｜2024-03-07 https://arxiv.org/abs/2403.04132
  - 現在の名前: "Arena (formerly LMArena)"、"previously known as Chatbot Arena"、"Created by researchers from UC Berkeley." https://arena.ai/about （lmarena.ai から転送）
- F100. Arena の注意点: "we identify 27 private LLM variants tested by Meta in the lead-up to the Llama-4 release." "these dynamics result in overfitting to Arena-specific dynamics rather than general model quality."
  - The Leaderboard Illusion｜arXiv:2504.20879｜2025-04-29 https://arxiv.org/abs/2504.20879
  - 実例: Meta が Arena に出したのは "Llama-4-Maverick-03-26-Experimental"（"optimized for conversationality"）。配布版の Llama-4-Maverick-17B-128E-Instruct は GPT-4o などより下の順位。TechCrunch｜2025-04-11 https://techcrunch.com/2025/04/11/metas-vanilla-maverick-ai-model-ranks-below-rivals-on-a-popular-chat-benchmark/

---

## UNVERIFIED のまとめ
- 「A3B」の A = Active を定義した公式文書（F8）
- 「UD = Unsloth Dynamic」の明文（F31）
- K / S / M / L / IQ の文字の公式な定義（F27）
- llama.cpp 公式の「Q4_K_M 推奨」（F35。現行の README・ツールには見当たらない）
- Base モデルを会話に使うなという Qwen の明文（F4）
- HF の Web 画面で SHA256 が出ることの公式説明（F56。API では確認済み）
- Ollama の manifests/blobs の利用者向け公式説明（F49。ソースコードのみ）／公式の export 機能がないことの明言（F64）／ローカル用ライブラリからの削除の実例（F71）
- LM Studio で保存場所を変えたとき既存ファイルが移るか（F51）
- WizardLM-2 の元の X 投稿（F65）、SD1.5 削除の日付と理由（F66）
- JEDEC 規格書の直接確認、HDD の長期保管のメーカー公式の目安（F86・F87）
- Stability AI の License Update の年（F72。2024年と推定）

---

## 初心者向けに一番役立つ10項目
1. 量子化でどれだけ小さくなるか: 8B モデルは bf16 で約16GB、8ビットで約8GB、4ビットで約4〜5GB（F15、HF Transformers docs）。
2. Q4_K_M は元の約3分の1の大きさで、PPL の悪化は +0.18（LLaMA 3 8B）。Q8_0 はほぼ差なし、Q2_K は +3.5 と大きい（F32、llama.cpp perplexity README）。
3. MoE の「26B A4B」「35B-A3B」は、動くのは一部でも全部をメモリに載せる（F9、Gemma docs）。
4. Gemma の「E4B」は effective（実効）で、ファイルは 8B 相当ある（F11・F12）。
5. FP8 版は RTX 40 シリーズ（compute capability 8.9）以上でないと容量が減らない（古い GPU では bf16 に戻される）（F19）。
6. pickle（.bin/.pt）は読み込むだけでコードが動く危険がある。safetensors か GGUF を選ぶ（F40〜F43）。
7. GGUF にはチャットテンプレートが入るが、ライセンスは名前だけ。LICENSE と README は別に保存（F45・F82）。
8. `hf download --revision <40桁のハッシュ>` で版を固定し、`hf cache verify` で SHA256 を照合できる（F54・F55）。
9. 配布は突然止まる: WizardLM-2 は1日以内に取り下げ、ゲート付きモデルは作者がいつでも予告なしに止められる、HF も削除することがある（F59・F65・F67）。
10. バックアップは IPA の「321ルール」（3つ・2種類の媒体・1つは別の場所）。SSD の規格上の電源オフ保持は30°Cで1年（使い切った状態）なので、SSD だけに頼らない（F83・F86）。
