// Both surfaces consume the same merged configuration and actual request receipt.
function overview(a,resolve) {
  const cfg=resolve(a), r=localObject("Receipt.2");
  const safe=(x,other="—")=>typeof x==="string"&&/^[a-z0-9._:/-]{1,90}$/i.test(x)&&!/(?:sk-|bearer|https?:)/i.test(x)?x:other;
  const known={openai:"OpenAI",deepseek:"DeepSeek",relay:"Relay",grok:"Grok",gemini:"Gemini",claude:"Claude"};
  const p=String(cfg.provider||a.Provider||"").toLowerCase();
  const label=Object.hasOwn(known,p)?known[p]:"自定义";
  const model=safe(cfg.model||a[label+"Model"]);
  const official=p==="openai"||p==="relay"&&/^https:\/\/api\.openai\.com\/v1\/?$/.test(cfg.baseURL||a.RelayURL||"");
  const seconds=cfg.timeout??Math.min(110,Math.max(10,parseInt(a.Timeout,10)||60));
  const limit=cfg.maxTokens??parseInt(a.MaxTokens,10);
  const flag=x=>a["Enable"+x]!=="0";
  const spare=a.AutoBackup!=="1"?"已关闭":!official&&!(p==="relay"&&cfg.format==="responses"&&/^https:/.test(cfg.baseURL)&&a.RelayBackup==="1")?"当前路线未启用":!a.DeepSeekKey?.trim()?"待填密钥":
    !cfg.ok||!flag("Chat")?"主用未就绪":seconds<20?"时限过短":"已配置";
  const search=a.WebSearch!=="1"?"已关闭":!cfg.ok?"待启用":cfg.serverTools?.length?"已开启":"不支持";
  const pic=cfg.image;
  const draw=!a.ImageProvider?"已关闭":!cfg.ok?"待启用":!pic?"不可同时使用":pic.ok?"已配置":"配置不全";
  const format=cfg.format||(p==="relay"?a.RelayFormat:p==="openai"&&model==="gpt-6.3-astra"?"responses":"—");
  const ready=cfg.ok&&flag("Chat");
  const state=!flag("Chat")?"对话已关闭":cfg.ok?"已配置":!a[label+"Key"]&&p!=="relay"?"待填密钥":"请检查配置";
  const date=new Date(r.at),time=r.at?((date.getMonth()+1)+"/"+date.getDate()+" "+date.toTimeString().slice(0,8)):"";
  const result=r.ok?(r.model?"成功":"未返回模型名"):r.code?"失败 · "+Number(r.code):"未完成";
  const proof=(["low","medium","high"].includes(r.effort)?"请求推理 "+r.effort+" · ":"")+(r.api==="relay"?"中转自报 · ":"")+(r.web>0?"搜索 "+Number(r.search)+" 次 · 网页工具 "+Number(r.web)+" 次 · 引用 "+Number(r.cited)+" 个":
    (r.api==="openai"||r.api==="relay"||r.counted)&&r.web===0?(r.enabled?"已允许搜索，未见完成记录":"本次未带搜索工具"):"搜索执行情况未核实");
  const val=x=>Number.isFinite(x)?String(x).replace(/\B(?=(\d{3})+(?!\d))/g,","):"—";
  const usd=x=>"$"+x.toFixed(5);
  const price=Number.isFinite(r.usd)?usd(r.usd)+(Number.isFinite(r.peak)?"–"+usd(r.peak):"")+(r.partial?"*":""):"—";
  return {model,label,state,ready,spare,search,draw,image:safe(pic?.model||a.ImageModel),backup:safe(a.DeepSeekModel||"deepseek-flash"),
    format:format==="responses"?"Responses":format==="openai"?"Chat Completions":safe(format),
    limit:limit>0?val(limit):"自动",seconds,vision:flag("Vision")?(cfg.ok?(cfg.vision?"开启":"不支持"):"待启用"):"关闭",
    chat:flag("Chat"),writing:flag("Compose"),account:flag("Account"),custom:!!a.SystemPrompt,
    log:["OFF","WARN","ERROR","DEBUG","INFO","ALL"].includes(a.LogLevel)?a.LogLevel:"默认",
    saved:configStatus, has:!!r.at,time,proof,result,actual:safe(r.model,"未返回模型名"),ok:r.ok,price,
    switched:r.direct?"指定 DeepSeek":r.backup?"已切备用":"未切换",reason:/^HTTP [0-9]{3}$/.test(r.reason)?r.reason:r.reason==="超时或断网"?r.reason:"",
    duration:Number.isFinite(r.ms)?(r.ms/1000).toFixed(1)+" s":"—",input:val(r.input),output:val(r.output),reasoning:val(r.reasoning)};
}
function statusCard(v){
  return {title:(v.ready?"🔵 ":"🟡 ")+"当前配置 · "+v.state,content:[
    "主用  "+v.model+" · "+v.format,
    "备用  "+v.backup+" · "+v.spare,
    "联网 "+v.search+"   绘图 "+v.draw,
    v.limit+" tokens · "+v.seconds+" 秒 · "+v.saved
  ].join("\n")};
}
function recentCard(v){
  if(!v.has)return {title:"最近调用 · 暂无记录",content:"用 Siri 提问后，轻点刷新查看实际模型与搜索次数。"};
  return {title:(v.ok?(v.actual==="未返回模型名"?"🟡 ":"🔵 "):"🔴 ")+v.actual,
    content:[v.time+" · "+v.duration+" · "+v.result,v.proof,
      "输入 "+v.input+" · 输出 "+v.output+" · 推理 "+v.reasoning,
      v.switched+" "+v.reason+" · 估算 "+v.price].join("\n")};
}
