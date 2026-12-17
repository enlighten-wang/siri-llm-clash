function renderReceipt(data){
  const r=localObject("Receipt.2");
  const top=(data.content||"").split("\n")[0];
  if(!r.at)return {...data,title:"Siri 验真 · "+configStatus,content:[data.content,"还没有新版调用记录"].join("\n")};
  const val=v=>v==null?"—":v;
  const d=new Date(r.at);
  const clock=(d.getMonth()+1)+"/"+d.getDate()+" "+d.toTimeString().slice(0,8);
  const result=r.ok?(r.model?"🟢":"🟡"):"🔴";
  const search=r.web>0?"搜索 "+r.search+" 次 · 网页工具 "+r.web+" 次 · 引用 "+r.cited+" 个":
    (r.api==="openai"||r.counted)&&r.web===0?(r.enabled?"已提供搜索工具，未见完成记录":"本次未带搜索工具"):
    "搜索执行情况未核实";
  const cost=r.usd==null?"—":"$"+r.usd.toFixed(5)+(r.peak!=null?"–"+r.peak.toFixed(5):"");
  return {title:result+" "+(r.model||"未返回模型名"),content:[
    (r.api==="deepseek"?"DeepSeek ":r.api==="openai"?"OpenAI ":"")+clock+" · "+(r.ms/1000).toFixed(1)+" 秒 · "+(r.backup?"已切备用 "+r.reason:"未切换")+(r.ok?"":" · 失败 "+(r.code||"")),
    search,
    "输入 "+val(r.input)+" · 输出 "+val(r.output)+" · 推理 "+val(r.reasoning),
    "估算 "+cost+(r.partial?"（部分未计）":""),
    top+" · "+configStatus
  ].join("\n")};
}
