const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const store={},calls=[], base='https://oauth2-open.qianwen.com',url='https://prod-yabuli.qianwen.com/v1/sessions/responses';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const mod=fs.readFileSync(process.argv[2]||'module.template','utf8');
const values=Object.fromEntries([...mod.matchAll(/(\w+):"([^"]*)"/g)].map(m=>[m[1],m[2]]));
let mock=null,clockMock=null;
let draw=false;
function run(name,request={},extra={}){
 const line=mod.split('\n').find(l=>l.startsWith('SiriLLM.'+name+' ='));
 if(request.url)assert(new RegExp(line.split('pattern=')[1].split(',')[0]).test(request.url));
 const arg=line.split('argument=')[1].replace(/\{\{\{(\w+)\}\}\}/g,(_,k)=>({...values,...extra})[k]??'');
 const post=(opt,cb)=>{
 calls.push(opt);if(mock)return mock(opt,cb);
 let answer={choices:[{message:draw?{tool_calls:[{function:{name:'generate_image',arguments:'{"prompt":"blue"}'}}]}:{content:'MOCK_OK'}}]};
 if(opt.url.includes('/images/'))answer={data:[{b64_json:png}]};
 if(opt.url.includes('balance'))answer={is_available:true,balance_infos:[{currency:'CNY',total_balance:'8.00'}]};
 cb(null,{status:200,headers:{}},JSON.stringify(answer));
 };
 return new Promise((resolve,reject)=>{
 const t=setTimeout(()=>reject(Error('timeout '+name)),1200);
 const env={$argument:arg,$request:request,$persistentStore:{read:k=>store[k]??null,write:(v,k)=>{store[k]=v;return true}},$httpClient:{post,get:post},$notification:{post(){}},$done:v=>{clearTimeout(t);resolve(v)},console,setTimeout:clockMock||setTimeout,clearTimeout};
 
 vm.runInNewContext(fs.readFileSync('scripts'+'/SiriLLM.'+(name==='receipt'?'panel':name)+'.js','utf8'),env,{timeout:800,codeGeneration:{strings:false,wasm:false}});
 });
}
const chat=(agent='Siri',extra={},image=false,addr=url,text='hello')=>run('request',{method:'POST',url:addr,headers:{'User-Agent':agent,Authorization:'fake-original-cookie'},body:JSON.stringify({input:[{type:'message',message:{role:'user',content:[{type:'text',text},...(image?[{type:'image_url',image_url:{url:'data:image/png;base64,'+png}}]:[])]}}]})},extra,image);
(async()=>{
Object.assign(values,{DeepSeekKey:'fake-key',OpenAIKey:'fake-key',Provider:'deepseek',ImageProvider:'-',WebSearch:'0',KeepSettings:'0'});
 for(let a of ['Siri','WritingTools','VisualIntelligence']){
 let v=await chat(a,{},a==='VisualIntelligence');assert(v.response?.body.includes('MOCK_OK'),JSON.stringify(v).slice(-260));console.log(a,'OK')}
 await chat("Siri",{WebSearch:"1"});assert(calls.at(-1).body.includes("deepseek_web_search"));console.log("search tools OK");
 const sid=Object.keys(JSON.parse(store["ClashSiriV1.SiriLLMSessions"]||store.SiriLLMSessions))[0];await chat("Siri",{},false,url.replace("/responses","/"+sid+"/responses"));assert(calls.at(-1).body.includes("MOCK_OK"));console.log("followup OK");
 assert(!JSON.stringify(calls).includes('fake-original-cookie'));
 assert(JSON.stringify(calls).includes(png));
 assert(!(await chat('Siri',{EnableChat:'0'})).response);
 let acc=await run('account',{url:base+'/gateway/oauth2/me'});assert(acc.response.body.includes('deepseek-flash'));console.log('account OK');
 let panel=await run('panel');assert(panel.title&&!panel.content.includes('出错'));console.log('panel OK');
 let loc=(await run('web',{url:base+'/gateway/oauth/banned',method:'GET'})).response.headers.Location;
 assert((await run('web',{url:loc+'&edit=1',method:'GET'})).response.body.includes('id="app"'));
 let api={url:base+'/siri-llm/api/state',method:'POST',headers:{'x-siri-token':loc.split('?t=')[1]}};
 let state=(await run('web',api)).response;assert.equal(state.status,200);assert(!state.body.includes('fake-key'));
 assert.equal((await run('web',{...api,headers:{}})).response.status,401);
 assert.equal((await run('web',{...api,headers:{...api.headers,'sec-fetch-site':'cross-site'}})).response.status,403);console.log('web OK');
 Object.assign(values,{WebSearch:'0'});draw=true;
 let art=await chat('Siri',{ImageProvider:'openai'});
 let k=Object.keys(store).find(k=>k.includes('SiriLLMImage_'));assert(k,art.response.body.slice(-260));
 let img=await run('image',{url:'https://yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com/yabuli/image-generation/prod/final/siri-llm/'+k.split('_').pop()+'.png'});
 assert.equal(Buffer.from(img.response.body).toString('base64'),png);console.log('draw + image OK');
 await chat("Siri",{ImageProvider:"openai"},true);assert(calls.at(-1).url.endsWith("/images/edits"));console.log("edit OK");
draw=false;for(const key of Object.keys(store))delete store[key];for(const key of Object.keys(values))values[key]='';values.KeepSettings="1";
await ui();
await cases();
})().catch(e=>{console.error(String(e).slice(0,300),e.stack.split('\n').filter(l=>l.includes('test.cjs')).slice(-2));process.exitCode=1})
async function cases(){
const receipt=()=>JSON.parse(store['ClashSiriV1.Receipt.2']);
const ds='https://api.deepseek.com/v1/chat/completions',oa='https://api.openai.com/v1/responses';
const keys={OpenAIKey:'mock-primary',DeepSeekKey:'mock-backup',SystemPrompt:'my-private-prompt'};
const reply=(cb,status,data)=>cb(null,{status,headers:{'content-type':'application/json'}},JSON.stringify(data));
const main={model:'gpt-6.3-astra-2026-12-17',output:[
 {type:'web_search_call',status:'completed',action:{type:'search',query:'not in receipt'}},
 {type:'web_search_call',status:'failed',action:{type:'search'}},
 {type:'message',role:'assistant',content:[{type:'output_text',text:'PRIMARY',annotations:[{type:'url_citation',url:'https://example.com/secret',title:'citation',start_index:0,end_index:3}]}]}],
 usage:{input_tokens:1200,output_tokens:800,input_tokens_details:{cached_tokens:200},output_tokens_details:{reasoning_tokens:500}}};
const backup={model:'deepseek-flash',choices:[{message:{content:'BACKUP'}}],usage:{prompt_tokens:100,completion_tokens:30,server_tool_use:{tool_search:2}}};
let fail=0,backFail=false;
mock=(opt,cb)=>{
 if(opt.url===ds)return reply(cb,backFail?503:200,backFail?{error:{message:'busy'}}:backup);
 assert.equal(opt.url,oa);
 if(typeof fail==='string')return cb(fail);
 if(fail)return reply(cb,fail,{error:{message:'test'}});
 return reply(cb,200,main)
};
let a=await chat('Siri',keys);
assert(a.response.body.includes('PRIMARY'));
const body=JSON.parse(calls.at(-1).body);assert.equal(body.model,'gpt-6.3-astra');assert.equal(body.max_output_tokens,32768);
assert(body.tools.some(t=>t.type==='web_search'));assert(body.tools.some(t=>t.name==='generate_image'));
let r=receipt();assert.equal(r.model,main.model);assert.equal(r.search,1);assert.equal(r.cited,1);assert.equal(r.reasoning,500);
assert(Math.abs(r.usd-0.05008)<0.000001);
assert(!/mock-|hello|secret|private|PRIMARY|not in receipt/.test(JSON.stringify(r)));
let panel=await run('receipt');assert(panel.title.includes(main.model));assert(panel.content.includes('搜索 1'));console.log('Astra actual response + pricing + citations + privacy OK');
await chat();assert(calls.at(-1).body.includes('my-private-prompt'));assert(calls.at(-1).headers.Authorization.includes('mock-primary'));console.log('fresh import with empty parameters OK');
const ask=(text,opts={})=>chat("Siri",opts,false,url,text);
for(const [text,level] of [["你好","low"],["帮我分析这个问题","medium"],["帮我分析，深度思考","high"],["深度思考，帮我分析","high"],["不要深度思考，帮我分析","medium"],["快速回答","low"],["深度研究","high"],["联网查一下","low"]]){
 calls.length=0;await ask(text);assert.equal(calls.length,1);
 const payload=JSON.parse(calls[0].body);
 assert.equal(payload.reasoning?.effort,level,text);
 assert.equal(receipt().effort,level);assert((await run("receipt")).content.includes("请求推理 "+level));
 if(text==="联网查一下")assert.equal(payload.tool_choice.type,"web_search");
 if(text==="快速回答")assert(!payload.tools?.some(t=>t.type==="web_search"));
}
await ask("不要联网，帮我分析");assert(!calls.at(-1).body.includes('"web_search"'));
await ask("联网查一下",{WebSearch:"0"});assert(!calls.at(-1).body.includes('"tool_choice"'));
await ask("深度思考",{WebSearch:"1",SmartRoute:"0"});assert(!JSON.parse(calls.at(-1).body).reasoning);
await ask("用DeepSeek回答，为什么",{SmartRoute:"1"});assert.equal(calls.at(-1).url,ds);assert(receipt().direct);assert(!calls.at(-1).body.includes("my-private-prompt"));
const savedMock=mock,originalProfile=store['ClashSiriV1.Profile.2'];
const relay={Provider:"relay",RelayURL:"https://example.org/v1",RelayKey:"mock-relay",RelayModel:"gpt-6.3-astra",RelayFormat:"responses"};
mock=(o,cb)=>reply(cb,200,main);
await ask("帮我分析",relay);assert.equal(receipt().api,"relay");assert.equal(receipt().effort,"medium");
await ask("深度思考",{RelayModel:"other"});assert(!JSON.parse(calls.at(-1).body).reasoning);
mock=(o,cb)=>o.url===ds?reply(cb,200,backup):reply(cb,503,{error:{message:"busy"}});
calls.length=0;await ask("帮我分析",relay);assert(calls.length>0&&calls.every(o=>o.url===relay.RelayURL+"/responses"));
calls.length=0;await ask("帮我分析",{RelayBackup:"1"});assert.equal(calls.length,2);assert.equal(calls[1].url,ds);assert(!JSON.stringify(calls[1]).includes("mock-relay"));assert(receipt().backup);
mock=savedMock;store['ClashSiriV1.Profile.2']=originalProfile;
console.log("voice effort, search, direct routing, custom relay opt-in OK");
const sid=Object.keys(JSON.parse(store['ClashSiriV1.SiriLLMSessions']))[0];
for(fail of [408,429,500,502,503,504,'timeout','connection reset']){
 calls.length=0;
 let v=await chat('Siri',{},false,url.replace('/responses','/'+sid+'/responses'));
 assert(v.response.body.includes('BACKUP'),String(fail)+JSON.stringify(receipt()));assert.deepEqual(calls.map(x=>x.url),[oa,ds]);
 assert(!/PRIMARY|my-private-prompt|mock-primary|fake-original-cookie/.test(JSON.stringify(calls[1])));
 assert(calls[1].headers.Authorization.includes('mock-backup'));assert.equal(receipt().model,'deepseek-flash');assert(receipt().backup);assert.equal(receipt().search,2);
}
fail=0;await chat();assert.equal(calls.at(-1).url,oa);assert(!receipt().backup);
console.log('8 failovers + no history/prompt/key leak + automatic recovery OK');
for(fail of [400,401,403,404,'TLS certificate failure']){
 calls.length=0;await chat();assert(!calls.some(o=>o.url===ds));assert(!receipt().backup);
}
fail=429;
for(const [agent,pic] of [['Siri',true],['WritingTools',false],['VisualIntelligence',true]]){
 calls.length=0;await chat(agent,{},pic);assert(!calls.some(o=>o.url===ds),agent);
}
calls.length=0;await chat('Siri',{AutoBackup:'0'});assert.equal(calls.length,1);
backFail=true;calls.length=0;let failed=await chat('Siri',{AutoBackup:'1'});assert(failed.response.body.includes('DeepSeek'));assert.equal(calls.length,2);assert(!receipt().ok);
console.log('auth, image, compose, vision exclusion + opt-out + double failure OK');
fail=0;await run('panel',{}, {KeepSettings:'0'});assert(!store['ClashSiriV1.Profile.2']);
store['ClashSiriV1.SiriLLMSettings']=JSON.stringify({Provider:'relay',RelayURL:'https://api.openai.com/v1',RelayModel:'gpt-6.3-astra',RelayKey:'mock-old',RelayFormat:'responses'});
await chat();assert(calls.at(-1).headers.Authorization.includes('mock-old'));
console.log('clear profile + v1 web settings OK');
delete store['ClashSiriV1.SiriLLMSettings'];
const apiMock=mock;
let late,ending;
mock=(o,cb)=>{
 if(o.url===oa){late=cb;return}
 reply(cb,200,backup)
};
let timerCount=0;
clockMock=(fn,ms)=>{if(!timerCount++)queueMicrotask(fn);return 123456};
calls.length=0;await chat("Siri",keys);clockMock=null;
assert.equal(calls.length,2);assert(receipt().backup);
ending=JSON.stringify(receipt());reply(late,200,main);assert.equal(JSON.stringify(receipt()),ending);
console.log('hung socket, deadline + ignored late primary OK');
mock=(o,cb)=>reply(cb,200,{...main,output:[main.output[2]],model:undefined});
await chat();assert.equal(receipt().model,"");assert.equal(receipt().search,0);
assert((await run("receipt")).content.includes("未见完成记录"));
mock=apiMock;
calls.length=0;await chat("Siri",{DeepSeekKey:"-",OpenAIKey:"mock-rotated"});assert(calls[0].headers.Authorization.includes("mock-rotated"));
fail=429;calls.length=0;await chat();assert.equal(calls.length,1);
console.log("no fake model/search + rotation + missing backup OK");
}
async function ui(){
 const count=calls.length;
 const fresh=await run('panel');
 assert.match(fresh.title,/待填密钥/);assert.match(fresh.content,/使用预设/);
 assert.match((await run('receipt')).title,/暂无记录/);
 store['ClashSiriV1.Profile.2']=JSON.stringify({OpenAIKey:'mock-private',DeepSeekKey:'mock-backup',SystemPrompt:'mock-prompt'});
 const active=await run('panel');
 assert.match(active.content,/已记住/);assert.match(active.content,/联网 已开启/);
 store['ClashSiriV1.SiriLLMSettings']=JSON.stringify({WebSearch:'0',OpenAIModel:'test-model'});
 assert.match((await run('panel')).content,/联网 已关闭/);
 let l=(await run("web",{url:base+"/gateway/oauth/banned",method:"GET"})).response.headers.Location;
 let b=(await run("web",{url:l,method:"GET"})).response;
 assert.equal(b.status,200);assert.match(b.body,/编辑设置/);assert.match(b.body,/test-model/);
 assert(!JSON.stringify([b,active]).includes('mock-'));
 assert.notEqual((await run("web",{url:l+'invalid',method:'GET'})).response.status,200);
 assert.equal(calls.length,count);
 for(const k of Object.keys(store))delete store[k];
 console.log('v2 migration, config cards, privacy, web overrides and auth OK');
}
