import {parseHistoryCSVCooperative,newCSVValidation,hasCSVMeasurements} from './csv.mjs';
export const metrics=Object.freeze({
 temp:{label:'Teplota',unit:'°C'},pressure:{label:'Tlak',unit:'hPa'},hum:{label:'Vlhkost',unit:'%'},
 rainInc:{label:'Přírůstek srážek',unit:'mm'},rain:{label:'Čítač srážek',unit:'mm'},
 tank:{label:'Nádrž',unit:'mm'},voltage:{label:'Napětí',unit:'V'}
});
const files=['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json'];
const labels=['Praha-baterie PCB','Praha za oknem','Mšené lázně'];
const coords=[[50.08,14.42],[50.08,14.42],[50.44,13.91]];
export async function loadStations({fetcher=globalThis.fetch,base=new URL('../',import.meta.url),overrides=()=>null}={}){
 return Promise.all(files.map(async(file,i)=>{
  const id=String(i),[lat,lon]=coords[i],defaults={id,name:labels[i],source:'sheets',interval:300,lat,lon,mqttPort:9001,mqttJson:'meteo/data'};
  try{
   const r=await fetcher(new URL(file,base),{signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error('config');
   const text=await r.text();
   if(text.length>65536)throw Error('config limit');
   const raw=JSON.parse(text.replace(/^\uFEFF/,''));
   if(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw.stationIdx!=null&&raw.stationIdx!==i))throw Error('config station');
   const c={...defaults,...overrides(i),...raw,id};
   const port=Number(c.mqttPort),interval=Number(c.interval);
   c.interval=Number.isInteger(interval)&&interval>=10&&interval<=86400?interval:defaults.interval;
   c.mqttPort=Number.isInteger(port)&&port>=1&&port<=65535?port:defaults.mqttPort;
   if(typeof c.name!=='string'||!c.name.trim()||c.name.length>120)c.name=defaults.name;
   if(typeof c.mqttHost!=='string'||!/^[A-Za-z0-9.:[\]-]{1,253}$/.test(c.mqttHost))c.mqttHost='';
   if(typeof c.mqttJson!=='string'||!c.mqttJson||c.mqttJson.length>512)c.mqttJson=defaults.mqttJson;
   return {...c,source:['sheets','mqtt','both'].includes(c.source)?c.source:'sheets'};
  }catch{return {...defaults,configError:true};}
 }));
}
function midnight(key,end=false){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(key||'');if(!m)return NaN;
 const [,year,month,day]=m.map(Number),d=new Date(year,month-1,day,12);
 if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return NaN;
 return +new Date(year,month-1,day+Number(end))-(end?1:0);
}
export function bounds(period='24h',{now=Date.now(),from,to}={}){
 if(period==='today'){const d=new Date(now);return [+new Date(d.getFullYear(),d.getMonth(),d.getDate()),now];}
 if(period==='custom')return [midnight(from),Math.min(now,midnight(to,true))];
 return [now-({'24h':1,'7d':7,'30d':30}[period]||1)*86400000,now];
}
export function selectRows(rows,period,options){const [from,to]=bounds(period,options);return rows.filter(r=>r.ts>=from&&r.ts<=to);}
const blank=()=>({rows:[],full:false,loading:false,error:null,checkedAt:null,validation:null});
export function createMeteoStore(stations,{fetcher=globalThis.fetch,now=Date.now}={}){
 const cache=new Map(), listeners=new Set();let station=null, controller=null, active=null;
 const entry=()=>cache.get(station?.id)||blank();
 const keys=Object.keys(metrics);
 function snapshot(){
  const d=entry(),time=now(),latest=d.rows.find(r=>r.ts<=time&&keys.some(k=>Number.isFinite(r[k])))||null;
  return {...d,station,latest,futureCount:d.rows.filter(r=>r.ts>time).length,source:station?.source,stale:!!latest&&time-latest.ts>Math.max(15*60000,(Number(station.interval)||60)*3000)};
 }
 function emit(){const s=snapshot();for(const f of listeners)f(s);}
 async function request(url,signal,timeout){
  const ctl=new AbortController(),abort=()=>ctl.abort();
  if(signal.aborted)abort();
  signal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeout);
  try{
   const res=await fetcher(url,{signal:ctl.signal,cache:'no-store'});
   if(!res.ok)throw Error('Google Sheets: HTTP '+res.status);
   if(Number(res.headers?.get('content-length'))>67108864)throw Error('CSV překračuje limit 64 MiB.');
   return await res.text();
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
 }
 function load(force=false){
  if(!station||station.source==='mqtt')return Promise.resolve();
  const cfg=station,sig=controller.signal,d=entry();
  if(active?.signal===sig){
   const shared=active;
   return shared.promise.then(()=>force&&!shared.fullAttempt&&!sig.aborted&&!d.full?load(true):undefined);
  }
  const r={signal:sig,fullAttempt:force||d.full};active=r;d.loading=true;d.error=null;
  async function attempt(full){
   if(!/^[A-Za-z0-9_-]+$/.test(cfg.sheetId||'')||!cfg.sheetName)throw Error('Chybí nastavení pojmenovaného listu Google Sheets.');
   const base='https://docs.google.com/spreadsheets/d/'+cfg.sheetId+'/gviz/tq?tqx=out:csv&sheet='+encodeURIComponent(cfg.sheetName);
   const url=full?base:base+'&tq='+encodeURIComponent('SELECT * ORDER BY A DESC, B DESC LIMIT 400');
   const raw=await request(url,sig,full?22000:8000);if(sig.aborted)return;
   if(raw.trimStart().startsWith('<'))throw Error('Zdroj nevrátil CSV.');
   const validation=newCSVValidation(full?'full':'partial'),parsed=await parseHistoryCSVCooperative(raw,validation,sig);
   if(sig.aborted)return;
   if(!hasCSVMeasurements(validation)||!parsed.length)throw Error('CSV neobsahuje platná měření.');
   const incoming=parsed.map(x=>({...x,ts:+x.ts,source:'sheets'}));
   d.rows=[...incoming,...d.rows.filter(x=>x.source==='mqtt')].sort((a,b)=>b.ts-a.ts);
   d.validation=validation;d.full=full;d.checkedAt=now();
  }
  r.promise=Promise.resolve().then(async()=>{
   try{await attempt(r.fullAttempt);}catch(first){if(sig.aborted)return;if(r.fullAttempt)throw first;r.fullAttempt=true;await attempt(true);}
  }).catch(e=>{if(!sig.aborted)d.error=e.message||'Načítání selhalo.';}).finally(()=>{
   if(active===r)active=null;
   if(!sig.aborted){d.loading=false;emit();}
  });
  emit();return r.promise;
 }
 return {
  snapshot,
  subscribe(fn){listeners.add(fn);fn(snapshot());return()=>listeners.delete(fn);},
  select(id){
   const next=stations.find(s=>s.id===String(id));if(!next)return Promise.resolve();
   if(next===station)return active?.promise||Promise.resolve();
   if(station)entry().loading=false;
   controller?.abort();controller=new AbortController();station=next;
   if(!cache.has(next.id))cache.set(next.id,blank());
   emit();const d=entry();return d.checkedAt&&now()-d.checkedAt<120000?Promise.resolve():load();
  },
  loadFull:()=>entry().full?Promise.resolve():load(true),refresh:()=>load(),
  ingest(id,values,receivedAt=now()){
   if(station?.id!==String(id)||station.source==='sheets'||!values||!Number.isFinite(receivedAt))return false;
   const d=entry(),v=Object.fromEntries(keys.map(k=>[k,Number.isFinite(values[k])?values[k]:null]));
   if(!Object.values(v).some(Number.isFinite))return false;
   d.rows=[{...v,ts:receivedAt,source:'mqtt',timeKind:'received'},...d.rows].sort((a,b)=>b.ts-a.ts).slice(0,300000);emit();return true;
  }
 };
}
