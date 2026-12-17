// Only extract allowlisted numeric data and provider model names. No logs of bodies or headers.
const trace={calls:[],backup:false,reason:"",begin:Date.now()};
const validNumber=n=>Number.isFinite(n)&&n>=0?n:null;
function receipt(url,options,err,res,raw){
  const api=/^https:\/\/api\.(openai|deepseek)\.com\/(?:v1\/)?(responses|chat\/completions|images\/(?:generations|edits))$/.exec(url);
  const relay=!api&&trace.relay===url;
  if(!api&&!relay)return;
  const call={api:relay?"relay":api[1],image:!relay&&api[2].startsWith("images/"),code:err?0:Number(res?.status||res?.statusCode)||0};
  trace.calls.push(call);
  if(err)call.transient=/timeout|timed out|reset|refused|offline|connection lost|network|not connected|unreachable|could not connect|broken pipe|socket hang up|connection closed|断开|超时|网络/i.test(String(err?.message||err))&&!/ssl|tls|certificate|证书/i.test(String(err?.message||err));
  try{const body=JSON.parse(options.body);
    if(["low","medium","high"].includes(body.reasoning?.effort))call.effort=body.reasoning.effort;
    call.enabled=body.tools?.some(x=>/^(deepseek_)?web_search$/.test(x.type))||false}catch{}
  if(call.code<200||call.code>=300)return;
  let data;
  try{data=typeof raw==="string"?JSON.parse(raw):raw}catch{return}
  if(!data||data.error)return;
  if(typeof data.model==="string"&&/^[\w.:/-]{1,90}$/.test(data.model))call.model=data.model;
  const out=Array.isArray(data.output)?data.output:[];
  const tools=out.filter(x=>x?.type==="web_search_call"&&x.status==="completed");
  call.search=tools.filter(x=>x.action?.type==="search").length;
  call.web=tools.length;
  call.cited=new Set(out.flatMap(x=>Array.isArray(x?.content)?x.content:[]).flatMap(x=>Array.isArray(x?.annotations)?x.annotations:[]).filter(x=>x?.type==="url_citation"&&x.url).map(x=>x.url)).size;
  const usage=data.usage||{};
  if(call.api==="deepseek"&&validNumber(usage.server_tool_use?.tool_search)!=null){
    call.search=usage.server_tool_use.tool_search;
    call.web=call.search+(validNumber(usage.server_tool_use.tool_fetch)??0);
    call.counted=true;
    const notes=data.choices?.[0]?.message?.annotations;
    if(Array.isArray(notes))call.cited=new Set(notes.map(a=>a?.url_citation?.url||a?.url).filter(Boolean)).size;
  }
  call.input=validNumber(usage.input_tokens??usage.prompt_tokens);
  call.output=validNumber(usage.output_tokens??usage.completion_tokens);
  call.reasoning=validNumber(usage.output_tokens_details?.reasoning_tokens??usage.completion_tokens_details?.reasoning_tokens);
  const hit=Math.min(call.input||0,validNumber(usage.input_tokens_details?.cached_tokens??usage.prompt_cache_hit_tokens)??0);
  if(call.image||call.input==null||call.output==null)return;
  if(call.api==="openai"&&/^gpt-6\.3-astra(?:-\d{4}-\d{2}-\d{2})?$/.test(call.model)&&call.input<=272000&&(!data.service_tier||["default","auto"].includes(data.service_tier))){
    call.usd=((call.input-hit)*8+hit*0.4+call.output*40)/1e6+call.web*0.01;
  }
  if(call.api==="deepseek"&&/^deepseek-(?:flash|v4\.1-flash(?:-1214)?)$/i.test(call.model)){
    call.usd=((call.input-hit)*0.15+hit*0.003+call.output*0.6)/1e6;call.peak=call.usd*2;
  }
}
function report(outcome,feature){
  const calls=trace.calls, good=calls.filter(c=>!c.image&&c.code>=200&&c.code<300);
  const last=calls.filter(c=>!c.image).at(-1);
  const sum=k=>good.some(c=>c[k]!=null)?good.reduce((n,c)=>n+(c[k]||0),0):null;
  const item={at:Date.now(),ms:Date.now()-trace.begin,feature,ok:!!outcome.ok,backup:trace.backup,
    effort:last?.effort||"",direct:!!trace.direct,reason:trace.reason,model:last?.model||"",api:last?.api||"",code:last?.code,
    counted:!!last?.counted,enabled:!!last?.enabled,search:sum("search"),web:sum("web"),cited:sum("cited"),
    input:sum("input"),output:sum("output"),reasoning:sum("reasoning"),
    usd:sum("usd"),peak:sum("peak"),partial:calls.some(c=>c.usd==null)};
  try{$persistentStore.write(JSON.stringify(item),"Receipt.2")}catch{}
}
async function routeSiri(args,req,cfg,messages,started,invoke,resolve){
  const user=req.messages.at(-1);
  const plain=req.feature==="chat"&&req.mode==="chat"&&user?.role==="user"&&
    messages.every(m=>m.parts.every(p=>p.type==="text"))&&
    !/(画一|画个|画张|绘图|画图|改图|生成.{0,5}(图|照)|draw\b|generate.{0,12}image)/i.test(user.parts.map(p=>p.text).join(""));
  // An invalid or unsupported attachment may have been discarded by the legacy parser.
  const raw=host.$request?.body;
  const attachment=/(image_url|input_image|input_file|file_data|data:image|image_base64|input_audio)/i.test(typeof raw==="string"?raw:JSON.stringify(raw||{}));
  const textOnly=!attachment&&plain;
  const plan=textOnly&&args.SmartRoute!=="0"?voicePlan(cfg,user):null;
  if(cfg.provider==="relay"&&cfg.format==="responses"&&/^https:\/\//i.test(cfg.baseURL))
    trace.relay=cfg.baseURL.replace(/\/$/,"")+"/responses";
  const deep=seconds=>resolve({Provider:"deepseek",DeepSeekKey:args.DeepSeekKey,DeepSeekModel:args.DeepSeekModel||"deepseek-flash",
    WebSearch:plan?.search==="off"?"0":args.WebSearch,MaxTokens:args.MaxTokens,Timeout:String(seconds),Policy:args.Policy});
  if(plan?.direct&&["openai","relay"].includes(cfg.provider)){
    if(!args.DeepSeekKey?.trim())return {ok:false,kind:"text",text:"请先配置 DeepSeekKey。"};
    const chosen=deep(cfg.timeout);
    if(!chosen.ok)return {ok:false,kind:"text",text:"请检查 DeepSeek 配置。"};
    trace.direct=true;
    const answer=await invoke(chosen,[user],started);
    Object.assign(cfg,chosen);
    return answer;
  }
  if(plan)tuneAstra(cfg,plan);
  const allowed=textOnly&&args.AutoBackup==="1"&&args.DeepSeekKey?.trim()&&
    ["openai","relay"].includes(cfg.provider)&&(/^https:\/\/api\.openai\.com\/v1\/?$/.test(cfg.baseURL)||(trace.relay&&args.RelayBackup==="1"))&&cfg.timeout>=20;
  trace.deadline=started+1000*(allowed?Math.floor(cfg.timeout*0.68):cfg.timeout);
  trace.routing=!!allowed;
  const primary=await invoke(cfg,messages,started);
  const last=trace.calls.at(-1);
  if(!allowed||primary.ok||!last||trace.calls.some(c=>c.image||c.code>=200&&c.code<300)||
    !(last.transient||[408,429,500,502,503,504].includes(last.code)))return primary;
  const now=Date.now(),left=Math.floor((started+cfg.timeout*1000-now)/1000);
  if(left<5)return primary;
  const backup=deep(left);
  if(!backup.ok)return primary;
  trace.backup=true;trace.reason=last.code?"HTTP "+last.code:"超时或断网";
  trace.deadline=started+cfg.timeout*1000;
  const answer=await invoke(backup,[user],now);
  Object.assign(cfg,backup);
  if(!answer.ok)return {...answer,text:"OpenAI 和 DeepSeek 均未完成请求，请稍后重试。"};
  return answer;
}
