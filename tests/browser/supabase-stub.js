/* Faux client Supabase pour les tests navigateur : base en mémoire (window.__DB) et session (window.__SESSION). */
(()=>{
const DB=window.__DB||(window.__DB={resumes:[],cover_letters:[]});
const delay=()=>new Promise(r=>setTimeout(r,window.__DELAY||10));
function q(table){let rows=()=>DB[table]||(DB[table]=[]);let filt=[],op='select',payload=null,single=false,sel=false;
 const b={select(){sel=true;return b},order(){return b},eq(k,v){filt.push([k,v]);return b},single(){single=true;return b},
 insert(p){op='insert';payload=p;return b},update(p){op='update';payload=p;return b},delete(){op='delete';return b},
 then(res,rej){return delay().then(()=>{if(window.__FAIL===op)return {data:null,error:{message:'échec simulé'}};let out;const m=r=>filt.every(([k,v])=>r[k]===v);
  if(op==='select'){out=rows().filter(m)}
  else if(op==='insert'){const r={...payload,id:'id'+Math.random().toString(36).slice(2,7),updated_at:new Date().toISOString()};DB[table].push(r);out=[r]}
  else if(op==='update'){out=rows().filter(m);out.forEach(r=>Object.assign(r,payload))}
  else {DB[table]=rows().filter(r=>!m(r));out=[]}
  return {data:single?out[0]||null:out,error:single&&!out[0]?{message:'none'}:null}}).then(res,rej)}};return b}
window.supabase={createClient(){return {auth:{onAuthStateChange(cb){window.__cb=cb;setTimeout(()=>cb(window.__SESSION?'INITIAL_SESSION':'INITIAL_SESSION',window.__SESSION||null),window.__AUTHDELAY||30);return {data:{subscription:{unsubscribe(){}}}}},
 getSession:async()=>({data:{session:window.__SESSION}}),signOut:async()=>{window.__SESSION=null;window.__cb('SIGNED_OUT',null)}},from:q,rpc:async n=>({data:(window.__RPC||{})[n]}),storage:{from:b=>({createSignedUrl:async f=>({data:{signedUrl:'https://stockage.test/'+b+'/'+f+'?token=x'},error:null})})}}}};
})();
