function callHost(method,url,options,cb){
  const ms=trace.deadline?trace.deadline-Date.now():0;
  let finished=false,timer;
  const finish=(err,res,body)=>{
    if(finished)return;
    finished=true;
    if(timer!=null&&typeof clearTimeout==="function")clearTimeout(timer);
    try{receipt(url,options,err,res,body)}catch{}
    cb(err,res,body);
  };
  if(trace.deadline){
    if(ms<1)return finish("timeout");
    timer=setTimeout(()=>finish("timeout"),ms);
    options={...options,timeout:Math.max(1,Math.ceil(ms/1000))};
  }
  try{return host.$httpClient[method](options,finish)}catch(e){finish(e)}
}
