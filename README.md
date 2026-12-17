# Siri LLM 完整版 · Clash 1.0.21（Apple 平台）

基于 [SirilLM/siri-llm 1.7.0](https://github.com/SirilLM/siri-llm/tree/23b18610cf9debde62db45addc9675fd23b4b366)，非官方移植。面向已有千问入口、Siri 实际走千问接口的 iPhone。不能让没有入口的系统自动启用千问。兼容目标为 App Store 的 Clash – Rule Based Proxy。无付费密钥，未在真机上验证。

## 直接导入

在 Clash 首页点配置名 → 模块 → ＋ → 链接，粘贴下方地址。添加后从下文第 3 步继续。只需要导入一个模块，含 5 个脚本，脚本地址已锁定到 [适配提交](https://github.com/enlighten-wang/siri-llm-clash/commit/021dccab76ca68da983c88ed4cdcd42b8a5d4fdb)。不要将已填写密钥的配置上传到仓库。

```text
https://raw.githubusercontent.com/enlighten-wang/siri-llm-clash/main/Siri.sgmodule
```

## 私网安装（可选）

1. 手机与电脑连同一可信家庭网络。电脑有 Python 3.9+，解压后在该文件夹打开终端，Mac 执行 `python3 install.py` 或双击 Install-Mac.command，Windows 执行 `py -3 install.py`。地址选错时在命令后加空格和电脑的 Wi-Fi IPv4。只提供模块与五个 JS，随机路径和端口，传输用 HTTP，存在局域网篡改风险。不要用公共 Wi-Fi。可改用自己的 HTTPS 静态站点，将 scripts 目录放在站点下，把 module.template 的 BASE_URL 全部替换成站点根地址（末尾不加 /），另存 Siri.sgmodule。
2. 先停用重复的 Siri 模块。iPhone Clash 首页点左上角配置名 → 模块 → ＋ → 链接，粘贴终端给出的完整地址。允许本地网络访问。确认模块详情含 4 条请求脚本、1 个面板脚本和 3 个主机，没有跳过项。五个 JS 均下载后按 Ctrl+C 关闭电脑上的服务。不要开启自动更新。若缓存清空或重新下载失败，重新运行并替换旧模块链接。
3. 在模块页安装 Clash 自己生成的证书。iOS 设置 → 通用 → VPN 与设备管理，安装后到通用 → 关于本机 → 证书信任设置打开信任。开启 Clash HTTPS 解密和连接。先检查其他已启用模块的解密名单。不要导入别人提供的根证书。
4. 先用空密钥打开 iOS 设置 → 千问 → 反馈与申诉，确认出现 Siri 大模型面板。如果出现千问普通页面、空白、证书异常或脚本被跳过，停止填写。优先在 Clash 模块详情的设置中填专用限额 Key，避免把 Key 贴进网页。面板保存项会覆盖同名参数。别分享导出的配置、面板网址和日志。
5. 默认 deepseek。填写 DeepSeekKey 和账号实际支持的 DeepSeekModel。可换 openai / gemini / claude / grok / relay，填对应 Key 和 Model。中转只接受可信 HTTPS。WebSearch 设为 1 开启联网。画图填写 ImageProvider（openai、gemini、grok 或 relay）、对应密钥和 ImageModel，对话模型需支持工具调用。视觉需多模态模型。原版面板里的 Surge 提示在这里指 Clash 模块设置。

## 验收与回退

- 说“问千问，记住蓝色杯子”，再追问颜色。核对模型后台用量及面板最近请求，排除千问直接回答。
- 在备忘录用撰写，视觉智能识别无隐私图片，提问需要联网的新消息并查来源，再画一只猫并改成蓝色。确认能显示真实图片，单独出现文字描述不算通过。
- 在设置中查看账号展示，在 Clash 模块中刷新面板。余额和搜索依服务商而定。Clash 是否提供手动测试按钮事件、二进制响应兼容性、超时和大图片内存限制仍需实测。
- 停用并删除模块，撤销专用 Key，清理脚本存储。不再使用解密时关闭 HTTPS 解密、撤销信任并删除描述文件。删除模块不保证清空共享存储。

## 风险和验证

检查了五个运行入口的源码依赖、打包文件中的网络地址和动态执行特征，以及构建配置。未发现明确木马或固定回传作者的地址。未重构建逐字节比对依赖，未检查全部历史和外部模型服务。安装脚本只用于电脑临时提供文件，不处理问答。
- 模块解密 prod-yabuli.qianwen.com、oauth2-open.qianwen.com、yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com。账号脚本读取授权头中的账号 ID。问答、照片、写作内容可发给所选服务商，部分异常和关闭的功能可能直通千问。服务商返回的图片 URL 可能引入额外下载域名。
- Clash 模块共享存储。前缀只防止撞名，不提供隔离或加密。会话按一小时有效期读取，最多六段、每段 24 条，可能含照片，过期不代表立即擦除。另存最多五张生成图和 20 条请求记录。面板令牌在无安全随机接口时回退 Math.random。只在可信模块环境使用。避免处理工作秘密。
- 修改了五个 JS 的运行环境、存储键前缀、图片缓存和 HTTP 客户端。要求初始请求 HTTPS，无法保证重定向目标。未添加遥测。脚本内保留上游压缩代码和许可证。模块不再引用滚动 main。
- Node 24 在目录中运行 `node --permission --allow-fs-read=. test.cjs` 可复测模拟接口。使用虚拟密钥和固定响应，无真实外部模型请求。测试不覆盖 Clash 原生解析器和系统 TLS。
- [Clash 官方模块文档](https://clash.md/guide/modules)
