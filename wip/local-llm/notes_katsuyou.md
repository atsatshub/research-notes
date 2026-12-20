# ⑧ 活用と安全 調査メモ（閲覧 2026-12-20）
ダウンロード: kat_dl/txt, kat_dl/pdf（公開リポジトリには入れない）

## 使いみち
- LM Studio Chat with Documents（lmstudio.ai/docs/app/basics/rag）: .docx .pdf .txt を添付。短ければ全文を入れ、長ければRAG。質問に関連する語を入れるとよい。
- Open WebUI Knowledge & Documents（docs.openwebui.com/features/knowledge）: 既定は「Relevant passages」（分割して近い部分だけ。モデルは見つかった部分しか見ない）。Full text もある。Full Text Threshold 既定 50,000字。Ollama は 24GiB未満で4096なので長い文書の前に上げる。CSV の件数の質問は取り出した行だけで答える。スキャンPDFはOCRを入れないと文字が取れない。画像はVision対応モデルだけ。
- Ollama Vision（docs.ollama.com/capabilities/vision）: ollama run gemma4 ./image.png …
- Ollama Integrations（docs.ollama.com/integrations）: ollama launch でコーディングのエージェント（Claude Code, OpenCode, …）。VS Code は Ollama 拡張（127.0.0.1:11434 を見に行く）。Cline は 32K 以上。Claude Code の頁: ローカルは 64k 以上。
- LM Studio MCP（lmstudio.ai/docs/app/mcp）: Never install MCPs from untrusted sources. 任意のコード、ファイル、ネットワーク。
- Ollama Local FAQ: We don't see your prompts or data when you run locally.

## 安全
- OWASP Top 10 for LLM Applications 2026（2026-10-27公開）: LLM01 Prompt Injection, 02 Sensitive Info, 03 Excessive Agency, 04 Supply Chain, 05 Poisoning, 06 Unbounded Consumption, 07 Misinformation, 08 Hidden Context Exposure, 09 Vector/Embedding, 10 Improper Output Handling。
- LLM01:2026: 間接は web page, document, email, tool response, RAG passage, image, MCP output…。例: 隠れた指示のあるページを要約→マークダウン画像のURLで会話を外に送る。Rule of Two（Meta AI, 2025）: (A)信頼できない入力 (B)機密データ (C)状態の変更か外への通信 の3つ同時は1回ごとに人の承認。
- LLM03:2026 Excessive Agency: 道具を減らす、機能を減らす、権限を減らす、人の承認。
- LLM04:2026 Supply Chain: Model Card は出どころの証明にならない、なりすましの提供者。ハッシュ・署名。
- LLM07:2026 Misinformation: overreliance。存在しないパッケージを勧め、攻撃者が先に登録（Spracklen et al., 2025）。
- NVD API keywordSearch=llama.cpp gguf: 29件、うち20件が2026年公開（2026-12-20に確認）。例 CVE-2026-126974（2026-11-18、GGUF読み込みの整数オーバーフローでコード実行、悪意あるファイルを開くことが必要、7.8）、CVE-2026-131832（2026-12-10、Gemma4の音声プロジェクタ、7.8）。
- CVE-2024-34359（NVD 2024-05-14、9.6）llama-cpp-python: GGUFのメタデータのチャットテンプレートを sandbox なしの jinja2 で処理→コード実行。OSV: 0.2.30以上0.2.72未満。

## 決まりと費用
- 個人情報保護委員会 2023-06-02 注意喚起（別添1）: 事業者が個人情報を含むプロンプトを入れるなら利用目的の範囲内か確認。本人同意なく個人データを入れ、出力以外の目的で扱われると違反の可能性→機械学習に使わないこと等を確認。
- 文化庁 考え方（2024-03-15）・概要（2024-04）: 生成・利用段階は通常と同じ基準。類似性と依拠性があり権利制限の対象外なら侵害。私的使用は可の場合。RAG等で既存の著作物の創作的表現を出力させる目的の収集は30条の4の対象外（47条の5で可の場合あり）。
- 家電公取協 目安単価 31円/kWh（税込、2022-07-22改定）。
