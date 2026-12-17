// Server-rendered, same-origin and token-gated. Never serialize the raw configuration.
function dashboard(v,token,nonce){
 const wave=Array.from({length:21},(_,i)=>{
   const y=x=>54+Math.sin(x/32+i*.11)*23+Math.cos(x/58+i*.08)*18+(i-10)*(1.7+Math.sin(x/40));
   const points=Array.from({length:91},(_,j)=>[j*4,y(j*4).toFixed(2)].join(",")).join(" ");
   return '<polyline points="'+points+'" stroke="url(#ink)" stroke-width=".95" opacity=".75" fill="none"/>';
 }).join("");
 const row=(k,x,s="")=>'<div class="row"><span>'+k+'</span><b>'+x+'</b>'+(s?'<small>'+s+'</small>':"")+'</div>';
 const stat=(k,x)=>'<div><span>'+k+'</span><strong>'+x+'</strong></div>';
 const on=x=>x?"开启":"关闭";
 const light=(text,ok)=>'<i class="'+(ok?'good':'wait')+'">'+text+'</i>';
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Siri LLM · 总览</title>
<style nonce="${nonce}">
:root{color-scheme:light dark;--bg:#f2f5f9;--card:white;--ink:#142435;--sub:#586879;--line:#e8edf2;--accent:#1658bd;--chip:#e7f1ff;--warn:#905014;--pale:#fff0da}
@media(prefers-color-scheme:dark){:root{--bg:#0d121a;--card:#171f2b;--ink:#edf5ff;--sub:#a8b7cb;--line:#2a3543;--accent:#9ec7ff;--chip:#20385c;--warn:#ffd298;--pale:#4b361e}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px -apple-system,BlinkMacSystemFont,"Noto Sans CJK SC",sans-serif;font-variant-numeric:tabular-nums}
main{max-width:560px;margin:auto;padding:calc(14px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom))}
header,h2,.row,.between,footer{display:flex;align-items:center;gap:9px}
header{margin:4px 3px 19px;font-size:21px;letter-spacing:-.5px;font-weight:750}header b{font-size:12px;color:var(--sub);letter-spacing:.4px}a{text-decoration:none;color:var(--accent);font-weight:600}
header a{margin-left:auto;font-size:14px;padding:10px 14px;background:var(--card);border-radius:22px}section{padding:6px 16px;background:var(--card);border-radius:21px;box-shadow:0 3px 12px #152e5505}
.hero{background:linear-gradient(120deg,#101f47,#123870 68%,#07485f);color:#fff;padding:18px 19px;overflow:hidden;position:relative}
.hero svg{position:absolute;bottom:66px;left:0;width:100%;height:53px;pointer-events:none}
.hero>*:not(svg){position:relative}.between,footer{justify-content:space-between}.hero .between{font-size:13px;color:#d4e4ff}
.hero h1{font-size:clamp(22px,7vw,32px);letter-spacing:-.9px;margin:13px 0 3px;overflow-wrap:anywhere}
.hero p{margin:0 0 48px;color:#c5d9f7;font-size:13px}.hero strong{color:white}.hero .stats span{color:#c5d9f7}
i{font:600 12px -apple-system,sans-serif;font-style:normal;border-radius:16px;padding:5px 9px;white-space:nowrap}.good{background:var(--chip);color:var(--accent)}.wait{background:var(--pale);color:var(--warn)}
.hero .good{background:#134f67;color:#95ffe3}.stats{display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:6px}.stats span,small,footer,p{color:var(--sub);font-size:12px}.stats strong{display:block;font-size:16px;margin-top:4px}
h2{font-size:16px;margin:20px 4px 10px}h2 small{margin-left:auto;font-weight:500}.row{min-height:44px;padding:10px 0;flex-wrap:wrap}.row+.row{border-top:1px solid var(--line)}.row span{color:var(--sub);min-width:58px}.row b{margin-left:auto;text-align:right;font-weight:550;overflow-wrap:anywhere;max-width:78%}
.record{padding:16px}.record .stats{border-top:1px solid var(--line);padding-top:13px}.record b{overflow-wrap:anywhere}.record p{line-height:1.65;margin:8px 0 12px}.record p:last-child{margin-bottom:0}footer{padding:17px 4px}footer a{font-size:14px;padding:6px}details{font-size:13px;color:var(--sub);line-height:1.65}summary{padding:10px 0;color:var(--ink);font-weight:600}
</style></head><body><main>
<header><svg width="27" height="27" viewBox="0 0 28 28" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round"><path d="M3 12v4M9 6v16M15 3v22M21 8v12M27 13v2"/></svg>Siri LLM <b>3.0</b><a href="?t=${token}&amp;edit=1">编辑设置 ›</a></header>
<section class="hero"><svg viewBox="0 0 360 115" preserveAspectRatio="none"><defs><linearGradient id="ink"><stop stop-color="#5482ff"/><stop offset=".52" stop-color="#90a6ff"/><stop offset="1" stop-color="#41ffe0"/></linearGradient></defs>${wave}</svg>
<div class="between">当前主用 ${light(v.state,v.ready)}</div><h1>${v.model==="gpt-6.3-astra"?"GPT-6.3 Astra":v.model}</h1><p>${v.label} · ${v.format}</p>
<div class="stats">${stat("输出上限",v.limit)}${stat("超时",v.seconds+" 秒")}${stat("联网搜索",v.search)}</div></section>
<h2>模型与服务<small>${v.saved}</small></h2><section>
${row("文字备用",v.backup,light(v.spare,v.spare==="已配置"))}
${row("绘图",v.image,light(v.draw,v.draw==="已配置"))}
${row("视觉智能",v.vision)}${row("写作工具",on(v.writing))}</section>
<h2>最近调用<small>${v.time}</small></h2><section class="record">${v.has?`
<div class="between"><b>${v.actual}</b>${light(v.result,v.ok&&v.actual!=="未返回模型名")}</div>
<p>${v.proof}<br>${v.switched} ${v.reason} · ${v.duration} · 估算 ${v.price}</p>
<div class="stats">${stat("输入",v.input)}${stat("输出",v.output)}${stat("其中推理",v.reasoning)}</div>`:`<b>等待首次提问</b><p>向 Siri 提问后刷新，查看服务商返回的模型、搜索记录与用量。</p>`}</section>
<h2>本机偏好</h2><section>${row("Siri 对话",on(v.chat))}${row("账号展示",on(v.account))}${row("系统提示词",v.custom?"自定义":"内置")}${row("日志",v.log)}
<details><summary>如何判断配置已生效？</summary>已配置表示参数已填写，不保证密钥有效。联网开关允许模型自行搜索，实际执行情况见最近调用。估算带 * 表示部分费用未计入。网页保存的值优先，Clash 中的空白项继承本机记录或预设。配置记忆会在 Clash 共享存储保存密钥。仅启用可信模块。</details></section>
<footer>本机生成 · 未展示密钥<a href="?t=${token}">刷新总览 ↻</a></footer></main></body></html>`;
}
