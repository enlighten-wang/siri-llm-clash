// Classify only the current Siri utterance. Never send an extra classification request.
function voicePlan(cfg,user){
  const q=user.parts.map(p=>p.text||"").join("").replace(/[\s，。！？、：,.:!?]/g,"");
  const direct=/^(?:请|麻烦你)?用(?:deepseek|深度求索)(?:来)?(?:回答|分析|解答)/i.test(q);
  const clean=q.replace(/(?:不需要|不要|不用|无需|别)(?:再)?(?:深度思考|深入思考|深度研究|帮我分析|快速回答)/g,"");
  const quick=/快速回答|简单回答|简短回答/.test(clean);
  const effort=/深度思考|深入思考|深度研究|深度分析|深度推理/.test(clean)?"high":
    quick?"low":/分析|比较|对比|评估|论证|推导|设计方案/.test(clean)?"medium":"low";
  const offline=/(?:不需要|不要|不用|无需|别|不)(?:再)?(?:联网|上网|搜索)|离线回答/.test(q);
  const online=/联网|上网查|搜一下|搜索|查一下最新/.test(q);
  return {direct,effort,search:offline?"off":online?"required":
    /最新|今天|今日|现在|当前|实时|天气|股价|新闻|汇率|近期|刚刚|最近/.test(q)?"auto":
    quick||/^(?:请)?(?:翻译|改写|润色|计算|算一下|你好|谢谢)/.test(q)?"off":"auto"};
}
function tuneAstra(cfg,plan){
  if(cfg.format!=="responses"||!/^gpt-6\.3-astra(?:-\d{4}-\d\d-\d\d)?$/i.test(cfg.model))return;
  cfg.body={...cfg.body,reasoning:{effort:plan.effort}};
  if(plan.search==="off")cfg.serverTools=undefined;
  if(plan.search==="required"&&cfg.serverTools?.some(t=>t.type==="web_search")){
    cfg.body.tool_choice={type:"web_search"};
  }
}
