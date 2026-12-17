const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const store={},calls=[], base='https://oauth2-open.qianwen.com',url='https://prod-yabuli.qianwen.com/v1/sessions/responses';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const mod=fs.readFileSync('module.template','utf8');
const values=Object.fromEntries([...mod.matchAll(/(\w+):"([^"]*)"/g)].map(m=>[m[1],m[2]]));
Object.assign(values,{DeepSeekKey:'fake-key',OpenAIKey:'fake-key'});
let draw=false;
function run(name,request={},extra={}){
 const line=mod.split('\n').find(l=>l.startsWith('SiriLLM.'+name+' ='));
 if(request.url)assert(new RegExp(line.split('pattern=')[1].split(',')[0]).test(request.url));
 const arg=line.split('argument=')[1].replace(/\{\{\{(\w+)\}\}\}/g,(_,k)=>({...values,...extra})[k]??'');
 const post=(opt,cb)=>{
 calls.push(opt);
 let answer={choices:[{message:draw?{tool_calls:[{function:{name:'generate_image',arguments:'{"prompt":"blue"}'}}]}:{content:'MOCK_OK'}}]};
 if(opt.url.includes('/images/'))answer={data:[{b64_json:png}]};
 if(opt.url.includes('balance'))answer={is_available:true,balance_infos:[{currency:'CNY',total_balance:'8.00'}]};
 cb(null,{status:200,headers:{}},JSON.stringify(answer));
 };
 return new Promise((resolve,reject)=>{
 const t=setTimeout(()=>reject(Error('timeout '+name)),1200);
 const env={$argument:arg,$request:request,$persistentStore:{read:k=>store[k]??null,write:(v,k)=>{store[k]=v;return true}},$httpClient:{post,get:post},$notification:{post(){}},$done:v=>{clearTimeout(t);resolve(v)},console,setTimeout,clearTimeout};
 if(process.env.SURGE){env.$environment={'surge-version':'5'};env.$script={startTime:1}}
 vm.runInNewContext(fs.readFileSync((process.env.ORIG?'../orig':'scripts')+'/SiriLLM.'+name+'.js','utf8'),env,{timeout:800,codeGeneration:{strings:false,wasm:false}});
 });
}
const chat=(agent='Siri',extra={},image=false,addr=url)=>run('request',{method:'POST',url:addr,headers:{'User-Agent':agent,Authorization:'fake-original-cookie'},body:JSON.stringify({input:[{type:'message',message:{role:'user',content:[{type:'text',text:'hello'},...(image?[{type:'image_url',image_url:{url:'data:image/png;base64,'+png}}]:[])]}}]})},extra,image);
(async()=>{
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
 assert((await run('web',{url:loc,method:'GET'})).response.body.length>10000);
 let api={url:base+'/siri-llm/api/state',method:'POST',headers:{'x-siri-token':loc.split('?t=')[1]}};
 let state=(await run('web',api)).response;assert.equal(state.status,200);assert(!state.body.includes('fake-key'));
 assert.equal((await run('web',{...api,headers:{}})).response.status,401);
 assert.equal((await run('web',{...api,headers:{...api.headers,'sec-fetch-site':'cross-site'}})).response.status,403);console.log('web OK');
 draw=true;
 let art=await chat('Siri',{ImageProvider:'openai'});
 let k=Object.keys(store).find(k=>k.includes('SiriLLMImage_'));assert(k,art.response.body.slice(-260));
 let img=await run('image',{url:'https://yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com/yabuli/image-generation/prod/final/siri-llm/'+k.split('_').pop()+'.png'});
 assert.equal(Buffer.from(img.response.body).toString('base64'),png);console.log('draw + image OK');
 await chat("Siri",{ImageProvider:"openai"},true);assert(calls.at(-1).url.endsWith("/images/edits"));console.log("edit OK");
})().catch(e=>{console.error(String(e).slice(0,300),e.stack.split('\n').filter(l=>l.includes('test.cjs')).slice(-2));process.exitCode=1})
