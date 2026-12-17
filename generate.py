"""Rebuild v2 from unmodified v1 release files in the supplied directory."""
import sys,hashlib,re,json
from pathlib import Path
v1=Path(sys.argv[1])
def src(k):return Path('src',k+'.js').read_text()
def patch(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
for line in Path('src/v1.sha256').read_text().splitlines():
 digest,path=line.split()
 assert hashlib.sha256((v1/path).read_bytes()).hexdigest()==digest,path
 if path=='module.template':continue
 s=(v1/path).read_text()
 name=path.split('.')[1]
 if name=='image':
  Path(path).write_text(s.replace('$argument:host.$argument','$argument:{LogLevel:"OFF"}'));continue
 extra=src('settings')
 s,n=re.subn(r'\(\{\.\.\.(\w+)\(globalThis\.\$argument\),\.\.\.(\w+)\(\)\}\)',r'profile(\1(globalThis.$argument),\2())',s)
 assert n==1
 s,n=re.subn(r'provider:e,label:o.label,format:(\w+),baseURL:(\w+),key:(\w+),model:(\w+),vision:',r'provider:e,label:o.label,format:e==="openai"&&\4==="gpt-6.3-astra"?"responses":\1,baseURL:\2,key:\3,model:\4,vision:',s)
 assert n==1
 if name=='request':
  extra+=src('route')+src('audit')+src('transport')
  s=patch(s,'return host.$httpClient[method](options,cb);','return callHost(method,url,options,cb);')
  s=patch(s,'async function te(e,t=Date.now,o=Ae){','async function te(e,t=Date.now,o=Ae){if(trace.routing)return N(e);')
  s=patch(s,'await(r==="compose"?ur:i==="vision"?dr:mr)(l,c,p)','await routeSiri(o,n,l,c,p,r==="compose"?ur:i==="vision"?dr:mr,nt)')
  s=patch(s,'if(Lt({ok:u.ok','report(u,i);if(Lt({ok:u.ok')
  s=patch(s,'Mt(i),t({})','Mt(i),report({ok:false},i),t({})')
  s=patch(s,'if(!n)return S.warn(', 'if(!n)return report({ok:false},"unknown"),S.warn(')

 if name=='web':
  extra+=src('panel')+src('overview')
  s=patch(s,'function Ki(e){let t=xa();return Io(e)?Mo(200,t,ha({token:e,nonce:t}),!0)', 'function Ki(e){let t=xa(),edit=/[?&]edit=1(?:&|$)/.test(globalThis.$request.url);return Io(e)?Mo(200,t,edit?ha({token:e,nonce:t}):dashboard(overview(ue(),ye),e,t),edit)')
 if name=='panel':
  extra+=src('panel')
  s=patch(s,'$trigger:host.$trigger','$trigger:undefined')
  s,n=re.subn(r'async function Xe\(\)\{.*?\}Xe\(\);', '''function Xe(){
    try{
      const arg=globalThis.$argument;
      if(String(arg).includes("ReceiptOnly=1")&&!String(arg).includes("Provider="))return G(recentCard(overview({},De)));
      const a=ze();
      G(statusCard(overview(a,De)));
    }catch{G({title:"Siri LLM",content:"无法读取本机配置，请刷新重试"})}
  }Xe();''',s,flags=re.S)
  assert n==1
 s=patch(s,'const $done=value=>',extra+'\nconst $done=value=>')
 Path(path).write_text('// v3.0 • settings, receipts and text failover. See src/ and generate.py.\n'+s)
m=(v1/'module.template').read_text().splitlines()
m[0]='#!name=Siri LLM · 3.0'
m[1]='#!desc=日常 low · 帮我分析 medium · 深度思考 high。空白项继承本机设置。填 DeepSeekKey 允许文字备用。KeepSettings=1 在 Clash 共享存储记住设置含密钥。'
m[2]=re.sub(':"[^"]*"',':""',m[2])+',AutoBackup:"",SmartRoute:"",RelayBackup:"",KeepSettings:"1"'
m[3]='#!arguments-desc=空白继承本机记录或预设。AutoBackup 设 0 关闭备用。KeepSettings 设 0 再刷新清除模块参数备份。网页设置优先。'
args=m[2].split('=',1)[1].split(',')
order='OpenAIKey DeepSeekKey SystemPrompt WebSearch SmartRoute AutoBackup RelayBackup KeepSettings Provider OpenAIModel DeepSeekModel ImageProvider ImageModel MaxTokens Timeout'.split()
args.sort(key=lambda p:order.index(p.split(':')[0]) if p.split(':')[0] in order else 99)
m[2]='#!arguments='+','.join(args)
for i,l in enumerate(m):
 if 'argument=Provider' in l:m[i]+='&SmartRoute="{{{SmartRoute}}}"&RelayBackup="{{{RelayBackup}}}"&AutoBackup="{{{AutoBackup}}}"&KeepSettings="{{{KeepSettings}}}"'
 if l.startswith('SiriLLM = '):m[i]='SiriLLM = script-name=SiriLLM.panel, title="当前配置", content="刷新查看生效参数", style=info, update-interval=60'
m.insert(m.index('[Panel]')-1,'SiriLLM.receipt = type=generic, timeout=10, script-path=BASE_URL/scripts/SiriLLM.panel.js, argument=ReceiptOnly=1')
m.insert(m.index('[Panel]')+2,'SiriReceipt = script-name=SiriLLM.receipt, title="最近调用", content="等待 Siri 请求", style=info, update-interval=60')
Path('module.template').write_text('\n'.join(m)+'\n')
