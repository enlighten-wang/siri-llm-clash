// Loaded in each entry's closure. Never put credentials in the audit record.
const cacheName = "Profile.2";
const base = {Provider:"openai",OpenAIModel:"gpt-6.3-astra",DeepSeekModel:"deepseek-flash",
  RelayModel:"gpt-6.3-astra",RelayFormat:"responses",WebSearch:"1",ImageProvider:"openai",
  ImageModel:"gpt-image-2.6-flare",MaxTokens:"32768",Timeout:"110",LogLevel:"OFF",
  EnableChat:"1",EnableVision:"1",EnableCompose:"1",EnableAccount:"1",AutoBackup:"1"};
function localObject(key) {
  try {const o=JSON.parse($persistentStore.read(key)||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}
  catch {return {}}
}
let configStatus="";
function profile(args,web) {
  const remember=args.KeepSettings!=="0";
  const old=localObject(cacheName);
  const values=remember?{...old}:{};
  // Empty fields on fresh module imports inherit saved settings. "-" explicitly clears one.
  for(const [k,v] of Object.entries(args)){
    if(!v || k==="KeepSettings" || k==="__proto__")continue;
    values[k]=v==="-"?"":v;
  }
  if(values.RelayURL!==old.RelayURL&&!args.RelayKey) delete values.RelayKey;
  try {
    if(remember){
      const raw=JSON.stringify(values);
      if(raw!==JSON.stringify(old))$persistentStore.write(raw,cacheName);
      configStatus=raw==="{}"?"使用预设":$persistentStore.read(cacheName)===raw?"已记住":"保存失败";
    }else{
      $persistentStore.write("",cacheName);
      configStatus=$persistentStore.read(cacheName)?"清除失败":"记忆关闭";
    }
  }catch{configStatus="存储异常"}
  const merged={...base,...values,...web};
  if(web.RelayURL && web.RelayURL!==values.RelayURL && !web.RelayKey)delete merged.RelayKey;
  if(!web.RelayURL && values.RelayURL && web.RelayKey)delete merged.RelayKey;
  // Only pair keys for the exact official API, never for a custom relay.
  if(/^https:\/\/api\.openai\.com\/v1\/?$/.test(merged.RelayURL||"")){
    if(!merged.OpenAIKey && !Object.hasOwn(values,"OpenAIKey"))merged.OpenAIKey=merged.RelayKey||"";
  }
  return merged;
}
