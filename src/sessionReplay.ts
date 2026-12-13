import { CapacitorHttp } from '@capacitor/core';
const AUTH_CLIENT_ID='3f69e56c7649492c8cc29f1af08a8a12';
const AUTH_CLIENT_SECRET='b51ee9cb12234f50a69efa67ef53812e';
const TOKEN_URL='https://account-public-service-prod.ol.epicgames.com/account/api/oauth/token';
const META_URL='https://datastorage-public-service-live.ol.epicgames.com/api/v1/data/fnreplaysmetadata/public/';
const DATA_URL='https://datastorage-public-service-live.ol.epicgames.com/api/v1/access/fnreplays/public/';
type Chunk={Id:string;Group?:string;Metadata?:string;Time1?:number;Time2?:number;SizeInBytes?:number;chunkType:number;data:Uint8Array};
function bytesOf(d:any):Uint8Array {
 if(d instanceof Uint8Array)return d;if(d instanceof ArrayBuffer)return new Uint8Array(d);
 if(ArrayBuffer.isView(d))return new Uint8Array(d.buffer,d.byteOffset,d.byteLength);
 if(Array.isArray(d))return new Uint8Array(d);
 if(typeof d==='string'){const s=atob(d);const a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
 throw new Error('Epic returned replay data in an unsupported format.');
}
function putString(v:DataView,a:Uint8Array,o:number,s:string):number {
 const b=new TextEncoder().encode(s);v.setInt32(o,b.length+1,true);a.set(b,o+4);a[o+4+b.length]=0;return o+5+b.length;
}
function rebuild(m:any,header:Uint8Array,chunks:Chunk[]):Uint8Array {
 const name=String(m.FriendlyName||'Fortnite Server Replay'),nb=new TextEncoder().encode(name);
 const meta=new Uint8Array(49+nb.length),v=new DataView(meta.buffer);let o=0;
 v.setUint32(o,0x1CA2E27F,true);o+=4;v.setInt32(o,6,true);o+=4;v.setInt32(o,Number(m.LengthInMS||0),true);o+=4;
 v.setInt32(o,Number(m.NetworkVersion||0),true);o+=4;v.setInt32(o,2147483647,true);o+=4;o=putString(v,meta,o,name);
 v.setInt32(o,m.bIsLive?1:0,true);o+=4;v.setBigInt64(o,BigInt(Date.parse(m.Timestamp||new Date().toISOString()))*10000n+621355968000000000n,true);o+=8;
 v.setInt32(o,m.bCompressed?1:0,true);o+=4;v.setInt32(o,0,true);o+=4;v.setInt32(o,0,true);
 const parts:Uint8Array[]=[meta];
 for(const c of [{Id:'header',chunkType:0,data:header} as Chunk,...chunks]){
  const id=c.Id||'',g=c.Group||'',md=c.Metadata||'';
  const il=new TextEncoder().encode(id).length,gl=new TextEncoder().encode(g).length,ml=new TextEncoder().encode(md).length;
  const prefix=c.chunkType===0?8:c.chunkType===1?24:35+il+gl+ml;
  const b=new Uint8Array(prefix+c.data.length),d=new DataView(b.buffer);let p=0;
  d.setInt32(p,c.chunkType,true);p+=4;const sizeAt=p;p+=4;
  if(c.chunkType===1){d.setInt32(p,Number(c.Time1||0),true);p+=4;d.setInt32(p,Number(c.Time2||0),true);p+=4;d.setInt32(p,c.data.length,true);p+=4;d.setInt32(p,Number(c.SizeInBytes||c.data.length),true);p+=4;}
  else if(c.chunkType===2||c.chunkType===3){p=putString(d,b,p,id);p=putString(d,b,p,g);p=putString(d,b,p,md);d.setInt32(p,Number(c.Time1||0),true);p+=4;d.setInt32(p,Number(c.Time2||0),true);p+=4;d.setInt32(p,c.data.length,true);p+=4;}
  b.set(c.data,p);d.setInt32(sizeAt,b.length-8,true);parts.push(b);
 }
 const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length;}return out;
}
async function request(url:string,token:string,opts:any={}):Promise<any>{
 const r:any=await CapacitorHttp.request({url,method:opts.method||'GET',headers:{...(token?{Authorization:token}:{}),...(opts.headers||{})},data:opts.data,responseType:opts.responseType} as any);
 if(r.status<200||r.status>=300)throw new Error('Epic replay request failed ('+r.status+'). The match may be unsupported or expired.');
 return r.data;
}
export async function downloadServerReplay(matchId:string,progress:(s:string)=>void):Promise<Uint8Array>{
 const id=matchId.replace(/-/g,'').toLowerCase();if(!/^[a-f0-9]{32}$/.test(id))throw new Error('Session ID must be 32 hexadecimal characters.');
 progress('Authenticating with Epic…');
 const basic=btoa(AUTH_CLIENT_ID+':'+AUTH_CLIENT_SECRET);
 const auth=await request(TOKEN_URL,'',{method:'POST',headers:{Authorization:'Basic '+basic,'Content-Type':'application/x-www-form-urlencoded'},data:'grant_type=client_credentials&token_type=eg1'});
 const token=(auth.token_type||'bearer')+' '+auth.access_token;
 progress('Loading replay manifest…');
 const m=await request(META_URL+id+'.json',token);
 const chunks:Chunk[]=[...(m.DataChunks||[]).map((x:any)=>({...x,chunkType:1})),...(m.Checkpoints||[]).map((x:any)=>({...x,chunkType:2})),...(m.Events||[]).map((x:any)=>({...x,chunkType:3}))];
 const names=['header.bin',...chunks.map(x=>x.Id+'.bin')];
 const links=await request(DATA_URL+id+'/',token,{method:'POST',headers:{'Content-Type':'application/json'},data:{files:names}});
 const files=links.files||{},headerLink=files['header.bin']?.readLink;
 if(!headerLink)throw new Error('Epic has no server replay for this match. Only eligible tournament/event matches are stored.');
 const jobs=chunks.map(c=>({...c,link:files[c.Id+'.bin']?.readLink}));
 if(jobs.some(x=>!x.link))throw new Error('Epic did not return all replay chunk links.');
 const headerPromise=request(headerLink,token,{responseType:'arraybuffer'}).then(bytesOf);
 const downloaded:Chunk[]=[];const queue=[...jobs];let done=0;
 const worker=async()=>{while(queue.length){const item:any=queue.shift();const data=bytesOf(await request(item.link,token,{responseType:'arraybuffer'}));downloaded.push({...item,data});done++;progress('Downloading replay chunks '+done+'/'+jobs.length+'…');}};
 await Promise.all([headerPromise,...Array.from({length:Math.min(5,Math.max(1,jobs.length))},worker)]);
 const header=await headerPromise;const order=new Map(chunks.map((c,i)=>[c.Id,i]));downloaded.sort((a,b)=>(order.get(a.Id)??0)-(order.get(b.Id)??0));
 progress('Preparing replay for local analysis…');return rebuild(m,header,downloaded);
}