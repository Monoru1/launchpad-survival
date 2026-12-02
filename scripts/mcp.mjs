const url='https://mcp.api.coingecko.com/mcp'
export async function connect(){
 let session,counter=0
 async function rpc(method,params,notify=false){
  const res=await fetch(url,{method:'POST',signal:AbortSignal.timeout(45000),headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream',...(session?{'Mcp-Session-Id':session,'MCP-Protocol-Version':'2025-03-26'}:{})},body:JSON.stringify({jsonrpc:'2.0',method,...(params?{params}:{}),...(!notify?{id:++counter}:{})})});
  if(!res.ok) throw Error('HTTP '+res.status)
  session=res.headers.get('mcp-session-id')||session
  if(notify)return
  let t=await res.text()
  if(!/json/i.test(res.headers.get('content-type')||''))t=t.split('\n').find(l=>l.startsWith('data: '))?.slice(6)||'{}'
  const d=JSON.parse(t)
  if(d.error)throw Error(JSON.stringify(d.error))
  return d.result
 }
 await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'launchpad-survival',version:'1.0.0'}})
 if(!session)throw Error('Missing CoinGecko session')
 await rpc('notifications/initialized',undefined,true)
 return async function run(code,intent){
  const out=await rpc('tools/call',{name:'execute',arguments:{code,intent}})
  if(out.isError)throw Error(out.content[0]?.text)
  const data=JSON.parse(out.content[0].text)
  if(!('result'in data))throw Error(JSON.stringify(data).slice(0,800))
  return data.result
 }
}
