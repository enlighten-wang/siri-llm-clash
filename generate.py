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
  extra+=src('audit')+src('transport')
  s=patch(s,'return host.$httpClient[method](options,cb);','return callHost(method,url,options,cb);')
  s=patch(s,'async function te(e,t=Date.now,o=Ae){','async function te(e,t=Date.now,o=Ae){if(trace.routing)return N(e);')
  s=patch(s,'await(r==="compose"?ur:i==="vision"?dr:mr)(l,c,p)','await routeSiri(o,n,l,c,p,r==="compose"?ur:i==="vision"?dr:mr,nt)')
  s=patch(s,'if(Lt({ok:u.ok','report(u,i);if(Lt({ok:u.ok')
  s=patch(s,'Mt(i),t({})','Mt(i),report({ok:false},i),t({})')
  s=patch(s,'if(!n)return S.warn(', 'if(!n)return report({ok:false},"unknown"),S.warn(')

 if name=='panel':
  extra+=src('panel')
  s=patch(s,'$trigger:host.$trigger','$trigger:undefined')
  s=patch(s,'host.$done(value);','host.$done(renderReceipt(value));')
 s=patch(s,'const $done=value=>',extra+'\nconst $done=value=>')
 Path(path).write_text('// v2.0 • settings, receipts and text failover. See src/ and generate.py.\n'+s)
m=(v1/'module.template').read_text().splitlines()
m[0]='#!name=Siri LLM · 验真与主备 2.0'
m[1]='#!desc=默认 Astra + 搜索。填 OpenAIKey 即可。填 DeepSeekKey 后允许失败时发送本轮文字。KeepSettings=1 在 Clash 共享存储记住设置含密钥。'
m[2]=re.sub(':"[^"]*"',':""',m[2])+',AutoBackup:"",KeepSettings:"1"'
m[3]='#!arguments-desc=空白继承本机记录或预设。AutoBackup 设 0 关闭备用。KeepSettings 设 0 再刷新清除模块参数备份。网页设置优先。'
for i,l in enumerate(m):
 if 'argument=Provider' in l:m[i]+='&AutoBackup="{{{AutoBackup}}}"&KeepSettings="{{{KeepSettings}}}"'
 if l.startswith('SiriLLM = '):m[i]=l.replace('Siri 大模型','Siri 调用验真').replace('update-interval=600','update-interval=60')
Path('module.template').write_text('\n'.join(m)+'\n')
