# Siri LLM 3.0 · Clash 1.0.21

面向 iPhone 上使用千问入口的 Siri。基于 [SirilLM/siri-llm 1.7.0](https://github.com/SirilLM/siri-llm/tree/23b18610cf9debde62db45addc9675fd23b4b366) 的非官方适配。保留原有问答、写作、视觉、生成及编辑图片、账号、网页和 Clash 面板。已通过隔离模拟测试，未在真机或付费账号上验收。

## 语音分档

仅处理模块收到的 Siri 纯文字对话。仅对 Astra Responses 请求发送 reasoning.effort。按当轮文字本机匹配，无额外分类请求。普通 low，「帮我分析」medium，「深度思考」high，同时命中时深度思考优先。快速回答用 low。网页发送测试、视觉、写作及绘图流程不参与这套分档。口令识别依赖转写和关键词，可能误判。

联网总开关优先。开启时「联网查一下」指定 web_search，「不要联网」禁用本轮搜索，快速回答和简单翻译等通常不带搜索，其他情况交给模型判断。最近调用的请求推理表示客户端发出的档位，不能证明中转执行情况。若中转不兼容可设 SmartRoute=0 关闭语音分档、动态搜索和口令切换。

「用 DeepSeek 回答」开头可直接发送当前轮文字给 DeepSeek，需要 DeepSeekKey。第三方 HTTPS Responses 中转的自动备用默认关闭，愿意在主服务故障时将当轮文字发送给 DeepSeek 才设置 RelayBackup=1，仍受 AutoBackup 控制。官方 OpenAI 地址沿用原策略。中转模型和用量由中转自报，不估算第三方费用。

## 直接查看配置

Clash 面板分为「当前配置」和「最近调用」。模块编辑器显示的「未设置」表示没有在该栏手动覆盖，实际生效值请看面板。已配置仅表示本地配置就绪。用 Siri 提问后，刷新查看服务端返回的模型与搜索记录。

在 iPhone 设置中打开千问的「反馈与申诉」入口查看浅色或深色总览。右上角可进入原设置页。总览不展示密钥和提示词正文。升级前请先刷新 2.x 并确认已记住。

## 安装与换版

[固定版模块链接](https://raw.githubusercontent.com/enlighten-wang/siri-llm-clash/fd739190b5784aa36dd4bd354eb482feb7a8b899/Siri.sgmodule)

```text
https://raw.githubusercontent.com/enlighten-wang/siri-llm-clash/fd739190b5784aa36dd4bd354eb482feb7a8b899/Siri.sgmodule
```

1. 停用旧版并暂时保留，避免两版同时处理同一请求。Clash 首页点配置名 → 模块 → ＋ → 链接，粘贴上方固定地址。如果证书已经就绪，无需重装。首次安装参阅 [Clash 官方说明](https://clash.md/guide/modules)。确认只有下面列出的三个站点。前一版的固定链接不会自行升级。
2. 点新版 ⓘ。如果密钥仅在旧模块参数里，请在新版 OpenAIKey 填一次 OpenAI 官方项目密钥。要启用文字备用再填 DeepSeekKey。无需填写 RelayKey 或 RelayURL。使用个人系统提示词可填 SystemPrompt。切勿发送带密钥的录屏、日志或配置。
3. 刷新面板，确认已记住。一次普通 Siri 请求完成后再刷新，按时间、返回模型名和搜索次数核对。单纯刷新不会主动发问；网页设置中的测试可单独试连。首次试用只发非敏感问题。不要为模拟故障更改 API 地址。
4. 新版的空白字段会继承本机记录，在同一 Clash 实例升级且存储未被清空时无需重填。先前在网页面板保存的设置优先，其次为当前模块填写值、本机备份和内置默认。若配置不符合预期，先看网页设置中已有覆盖项。旧模块独有的参数、新装或被清理的 App 数据无法凭新链接恢复。重新启用旧模块前先关闭新版。

| 内置设置 | 默认值 |
|---|---|
| 主服务 | OpenAI 官方 Responses API，gpt-6.3-astra |
| 联网与绘图 | WebSearch 1，OpenAI gpt-image-2.6-flare，沿用 OpenAIKey |
| 备用 | deepseek-flash，填入 DeepSeekKey 后可用，AutoBackup 设 0 可禁用 |
| MaxTokens / Timeout | 32768 / 110 秒，实际还受 Siri 限制 |
| 日志与记忆 | LogLevel OFF，KeepSettings 1 |

**本机记忆的取舍**：KeepSettings=1 会在脚本运行时将模块参数（含密钥、提示词）保存在 Clash 共享脚本存储 ClashSiriV1.Profile.2 中，不会发送到 GitHub。这不是系统钥匙串，其他模块脚本也能读取。只启用信任的模块。若不接受，在输入密钥前将 KeepSettings 改成 0 并刷新。关闭后刷新可清除该备份，此时只使用本模块现有值、网页已存值和默认值。单项填半角减号再刷新可清掉该项模块备份并将其设为空，网页保存的项须在网页单独清除。删除模块未必清除备份，停用前还需移除 Clash 参数、清除网页保存项，必要时撤销密钥。不要让保留旧参数的旧版同时运行。

## 调用验真

面板保留最后一次 Siri 请求的摘要。标题来自受支持的官方或中转 HTTPS 响应 model 字段，缺失时标为未返回。模型标识来自服务商自报，没有独立密码学认证。当前配置中的模型名称可与实际使用的备用模型不同。面板可能需要手动刷新。切换到后台、超时或解析失败时，检查时间戳，勿把上次结果当成本次结果。

- 计数仅依据完成的 web_search_call 和 DeepSeek 返回的工具次数。搜索次数单独计数，打开页面等操作计在网页工具内。引用按返回标注去重。工具已提供但未执行、未获确认和完成搜索分别显示。完成搜索无法证明每条结果都是实时抓取。
- 用量来自 usage，推理是输出的子集。按 [OpenAI 公开标准价](https://developers.openai.com/api/docs/pricing) 估算短上下文 Astra 文字和已完成搜索工具成本，按 [DeepSeek 公开价](https://api-docs.deepseek.com/quick_start/pricing/) 展示 Flash 低峰至高峰区间。价格快照 2026-12-17。未计未知用量、图片费用、不同定价层及可能发生的超时请求费用，实际以账单为准。
- 仅统计支持的官方地址的 JSON 回包。无 usage 不填零。验真记录不包含正文、网址、查询词、密钥或原始响应。原上游的续聊缓存仍可能保存文本与照片，图片功能会缓存图片，历史页可能有错误摘要。

## 主备范围

默认先请求主服务。主备均配置且符合条件时为主请求分配总时限的 68%，剩余时间给 DeepSeek。网络超时、连接中断和 HTTP 408、429、500、502、503、504 可触发一次备用。迟到的主响应被忽略，服务商可能仍计费。缺少备用密钥、AutoBackup=0、时限小于 20 秒、认证或证书错误不会切换。

备用只用于一般 Siri 文字对话，仅发送当前轮最后一条用户文字及默认系统提示，不附加历史消息、私人系统提示词或原服务商的密钥。因此追问可能缺少上下文。不会把视觉、写作或实际图片生成调用转到 DeepSeek。图片意图的文字识别是启发式的，若文字本身也不能给第二家，务必设 AutoBackup=0。备用使用 DeepSeek 的搜索能力，兼容性由账号及接口决定。

模块依赖本机 HTTPS 解密，站点为 prod-yabuli.qianwen.com、oauth2-open.qianwen.com、yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com。原有未识别或已关闭的功能可能直通千问。仅在自己的设备上使用。停用后若不再需要解密，请撤销证书信任。

## 构建与测试

使用 Python 3.9+，在当前目录运行 `python3 generate.py /path/to/v1`。v1 是本仓库的提交 8df505db9316bddc1d26d982a3aaa9f2317baf3d。脚本校验输入 SHA-256 后将 src/ 中可读的改动合入五个脚本。无需安装 npm 包。module.template 中的 BASE_URL 由发布者替换为固定提交地址。可选 install.py 仅用于可信私网临时提供文件，使用 HTTP，优先用上方固定 HTTPS 链接。

Node 24 在仓库根目录运行 `node --permission --allow-fs-read=. test.cjs Siri.sgmodule`，用合成响应测试。测试不访问付费接口。可用 `shasum -a 256 -c SHA256SUMS` 核对脚本。
