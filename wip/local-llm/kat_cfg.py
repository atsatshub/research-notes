L = '/tmp/claude-0/-home-user-research-notes/9a6f3da0-9461-55e3-aa7f-e205a4759ffa/scratchpad/rw/llm'
BODY = L + '/kat_body.html'
TITLE = 'ローカルLLMノート⑧ 活用と安全：要約・文書への質問・プログラムでの使い方、読ませた文に混ざる命令、モデルのファイルの危なさ、個人情報・著作権・電気代'
DESC = '手元で動かすLLMの使いみち（要約・RAG・画像・プログラム・道具）と、プロンプトインジェクション、GGUFを読む部分の脆弱性、個人情報と著作権の考え方、電気代の目安を、ツールの説明書き・OWASP・国の機関の資料で調べました。'
SLUG = 'local-llm-katsuyou'
CAT = 'ローカルLLMノート'
DATE = '2026-12-20'
DATE_JA = '2026年12月20日'
DISCLAIMER = '調査日の時点の情報です。ツールの機能や脆弱性の情報は、そのあと変わることがあります。個人情報と著作権の説明は資料を私なりにまとめたもので、法的な判断ではありません。'
OLL = 'https://docs.ollama.com/'
LMS = 'https://lmstudio.ai/'
OW = 'https://genai.owasp.org/'
NVD = 'https://nvd.nist.gov/vuln/detail/'
SRC = {
 'ollfaq': (OLL + 'faq', 'Local FAQ', 'Ollama'),
 'ollctx': (OLL + 'context-length', 'Context length', 'Ollama'),
 'ollvis': (OLL + 'capabilities/vision', 'Vision', 'Ollama'),
 'ollint': (OLL + 'integrations', 'Integrations（Overview）', 'Ollama'),
 'ollvsc': (OLL + 'integrations/vscode', 'VS Code', 'Ollama'),
 'ollcline': (OLL + 'integrations/cline', 'Cline', 'Ollama'),
 'ollcc': (OLL + 'integrations/claude-code', 'Claude Code', 'Ollama'),
 'lmsoffline': (LMS + 'docs/app/offline', 'Offline Operation', 'LM Studio（Element Labs）'),
 'lmsrag': (LMS + 'docs/app/basics/rag', 'Chat with Documents', 'LM Studio（Element Labs）'),
 'lmsmcp': (LMS + 'docs/app/mcp', 'Use MCP Servers', 'LM Studio（Element Labs）'),
 'owuikn': ('https://docs.openwebui.com/features/knowledge', 'Knowledge & Documents', 'Open WebUI'),
 'o26': (OW + 'top-10-for-llm-applications-2026/', '2026 Top 10 Critical Security Risks for LLM Applications（2026年10月27日）', 'OWASP Gen AI Security Project'),
 'o26pi': (OW + 'llm2026/llm012026-prompt-injection/', 'LLM01:2026 Prompt Injection', 'OWASP Gen AI Security Project'),
 'o26ag': (OW + 'llm2026/llm032026-excessive-agency/', 'LLM03:2026 Excessive Agency', 'OWASP Gen AI Security Project'),
 'o26sc': (OW + 'llm2026/llm042026-supply-chain/', 'LLM04:2026 Supply Chain', 'OWASP Gen AI Security Project'),
 'o26mis': (OW + 'llm2026/llm072026-misinformation/', 'LLM07:2026 Misinformation', 'OWASP Gen AI Security Project'),
 'nvdgguf': ('https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=llama.cpp%20gguf', 'CVE API（「llama.cpp gguf」で検索した結果）', 'NVD（米国国立標準技術研究所）'),
 'nvd126974': (NVD + 'CVE-2026-126974', 'CVE-2026-126974 Detail', 'NVD（米国国立標準技術研究所）'),
 'nvd131832': (NVD + 'CVE-2026-131832', 'CVE-2026-131832 Detail', 'NVD（米国国立標準技術研究所）'),
 'nvd34359': (NVD + 'CVE-2024-34359', 'CVE-2024-34359 Detail', 'NVD（米国国立標準技術研究所）'),
 'ghsa34359': ('https://osv.dev/vulnerability/GHSA-56xg-wfcc-g829', 'GHSA-56xg-wfcc-g829（llama-cpp-python）', 'OSV（Open Source Vulnerabilities）'),
 'ppcpdf': ('https://www.ppc.go.jp/files/pdf/230602_alert_generative_AI_service.pdf', '生成AIサービスの利用に関する注意喚起等（別添1、2023年6月2日）', '個人情報保護委員会'),
 'bunka': ('https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html', 'AIと著作権について', '文化庁'),
 'bunkagaiyo': ('https://www.bunka.go.jp/seisaku/bunkashingikai/chosakuken/pdf/94057901_01.pdf', '「AIと著作権に関する考え方について」の概要（2024年4月）', '文化庁著作権課'),
 'kaden': ('https://www.eftc.or.jp/qa/', 'よくある質問（Q7 電力料金の目安単価）', '公益社団法人 全国家庭電気製品公正取引協議会'),
}
PHOTOS = [
 '鎖と南京錠で留めたノートパソコン<br>画像: Santeri Viinamäki／<a href="https://commons.wikimedia.org/wiki/File:Locked_computer_laptop.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）。縮小して掲載',
]
import sys as _s; _s.path.insert(0, L)
from series import nav as _nav
TAG = 'ローカルLLMノート 8/8'
SERIES = _nav('local-llm-katsuyou')
