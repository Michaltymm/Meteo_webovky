import {parseHistoryCSVCooperative,newCSVValidation,hasCSVMeasurements,readCSVResponse} from './csv.mjs';
export const metrics=Object.freeze({
 temp:{label:'Teplota',unit:'°C'},pressure:{label:'Tlak',unit:'hPa'},hum:{label:'Vlhkost',unit:'%'},
 rainInc:{label:'Přírůstek srážek',unit:'mm'},rain:{label:'Čítač srážek',unit:'mm'},
 tank:{label:'Nádrž',unit:'mm'},voltage:{label:'Napětí',unit:'V'}
});
const files=['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json'];
const labels=['Praha-baterie PCB','Praha za oknem','Mšené lázně'];
const coords=[[50.08,14.42],[50.08,14.42],[50.44,13.91]];
function normalizeConfig(c,defaults){
 const port=Number(c.mqttPort),interval=Number(c.interval);
 c.interval=Number.isInteger(interval)&&interval>=10&&interval<=86400?interval:defaults.interval;
 c.mqttPort=Number.isInteger(port)&&port>=1&&port<=65535?port:defaults.mqttPort;
 if(typeof c.name!=='string'||!c.name.trim()||c.name.length>120)c.name=defaults.name;
 if(typeof c.mqttHost!=='string'||!/^[A-Za-z0-9.:[\]-]{1,253}$/.test(c.mqttHost))c.mqttHost='';
 if(typeof c.mqttJson!=='string'||!c.mqttJson||c.mqttJson.length>512)c.mqttJson=defaults.mqttJson;
 return {...c,source:['sheets','mqtt','both'].includes(c.source)?c.source:'sheets'};
}
function cachedConfig(saved,index,defaults){
 if(!saved||typeof saved!=='object'||Array.isArray(saved)||
    (Object.hasOwn(saved,'stationIdx')&&saved.stationIdx!==index)||
    !['sheets','mqtt','both'].includes(saved.source))return null;
 const fields=['name','source','sheetId','sheetName','interval','lat','lon','mqttHost','mqttPort','mqttJson'];
 const c=normalizeConfig({...defaults,...Object.fromEntries(fields.filter(key=>Object.hasOwn(saved,key)).map(key=>[key,saved[key]]))},defaults);
 const text=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
 if(c.source!=='mqtt'&&(typeof c.sheetId!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(c.sheetId)||!text(c.sheetName,256)))return null;
 if(c.source!=='sheets'){
  const port=Number(saved.mqttPort??defaults.mqttPort);
  if(!c.mqttHost||!Number.isInteger(port)||port<1||port>65535||
     (Object.hasOwn(saved,'mqttJson')&&!text(saved.mqttJson,512)))return null;
 }
 if(!text(c.name,120))c.name=defaults.name;
 for(const [key,max] of [['lat',90],['lon',180]])if(!Number.isFinite(c[key])||Math.abs(c[key])>max)c[key]=defaults[key];
 return {...c,configError:true,cachedConfig:true};
}
export async function loadStations({fetcher=globalThis.fetch,base=new URL('../',import.meta.url),overrides=()=>null}={}){
 return Promise.all(files.map(async(file,i)=>{
  const id=String(i),[lat,lon]=coords[i],defaults={id,name:labels[i],source:'sheets',interval:300,lat,lon,mqttPort:9001,mqttJson:'meteo/data'};
  let saved=null;try{saved=overrides(i);}catch{}
  try{
   const r=await fetcher(new URL(file,base),{signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error('config');
   const text=await r.text();
   if(text.length>65536)throw Error('config limit');
   const raw=JSON.parse(text.replace(/^\uFEFF/,''));
   if(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw.stationIdx!=null&&raw.stationIdx!==i))throw Error('config station');
   return normalizeConfig({...defaults,...saved,...raw,id},defaults);
  }catch{
   // Use only a validated saved configuration for this station; never invent
   // a source or silently substitute another station if its config fails.
   return cachedConfig(saved,i,defaults)||{...defaults,configError:true};
  }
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
// Histories are descending. Keep every tie at both inclusive boundaries.
function firstAtOrBefore(rows,time,exclusive=false){
 let lo=0,hi=rows.length;
 while(lo<hi){
  const mid=(lo+hi)>>1,ts=+rows[mid].ts;
  if(ts>time||(exclusive&&ts===time))lo=mid+1;
  else hi=mid;
 }
 return lo;
}
export function rowWindow(rows,period,options){
 const [from,to]=bounds(period,options);
 if(!(from<=to))return [0,0];
 return [firstAtOrBefore(rows,to),firstAtOrBefore(rows,from,true)];
}
export function selectRows(rows,period,options){
 return rows.slice(...rowWindow(rows,period,options));
}
const blank=()=>({rows:[],full:false,loading:false,error:null,checkedAt:null,retryOnReturn:false,validation:null,retained:null,oldestSheetAt:null,receipt:null,sheetSeen:null,sheetFuture:new Map(),sheetFutureEarliest:Infinity});
export function createMeteoStore(stations,{fetcher=globalThis.fetch,now=Date.now}={}){
 const cache=new Map(), listeners=new Set();let station=null, controller=null, active=null;
 const entry=()=>cache.get(station?.id)||blank();
 const keys=Object.keys(metrics);
 // Ingestion always replaces the array. Clock changes can also uncover
 // or hide future observations without any new data arriving.
 let observed;
 function snapshot(){
  const d=entry(),time=now(),futureCount=firstAtOrBefore(d.rows,time);
  promoteSheetFuture(d,time);
  if(observed?.rows!==d.rows||observed.futureCount!==futureCount){
   const missing=new Set(keys);
   let latest=null;const latestByMetric={};
   for(let i=futureCount;i<d.rows.length&&missing.size;i++){
    const row=d.rows[i];
    for(const key of missing)if(Number.isFinite(row[key])){
     latest??=row;latestByMetric[key]=row;
     missing.delete(key);
    }
   }
   observed={rows:d.rows,futureCount,latest,latestByMetric,available:keys.filter(key=>!missing.has(key))};
  }
  const {latest,available,latestByMetric}=observed;
  const {sheetSeen:_,sheetFuture:__,sheetFutureEarliest:___,retryOnReturn:____,...publicData}=d;
  return {...publicData,station,asOf:time,latest,available,latestByMetric,futureCount,source:station?.source,
   stale:!!latest&&time-latest.ts>Math.max(15*60000,(Number(station.interval)||60)*3000)};
 }
 // Sheets contains measurement timestamps, not the server's receipt times.
 // Observe only the newest eligible measurements, while remembering the actual
 // first arrival of future rows. A clock catching up must not manufacture a
 // fresh receipt for an unchanged CSV that was already downloaded.
 const signature=row=>JSON.stringify(keys.map(key=>row[key]??null));
 function recordSheet(d,latest,signatures,receivedAt,knownFuture){
  const seen=d.sheetSeen;
  if(latest===null||seen&&latest<seen.ts)return;
  let at=-Infinity,fresh=false;
  for(const key of signatures){
   if(seen&&latest===seen.ts&&seen.signatures.has(key))continue;
   if(knownFuture?.has(key))at=Math.max(at,knownFuture.get(key));
   else {at=Math.max(at,receivedAt);fresh=true;}
  }
  if(!Number.isFinite(at))return;
  if(seen&&latest===seen.ts)for(const key of seen.signatures)signatures.add(key);
  d.sheetSeen={ts:latest,signatures};
  // Do not change the label or displace a later MQTT receipt just because
  // a previously downloaded future timestamp has become eligible.
  if(!d.receipt||at>d.receipt.at||fresh&&at===d.receipt.at)
   d.receipt={at,source:'sheets',first:!seen};
 }
 function promoteSheetFuture(d,time){
  if(time<d.sheetFutureEarliest)return;
  let latest=null,arrivals,earliest=Infinity;
  for(const [ts,group] of d.sheetFuture){
   if(ts>time){earliest=Math.min(earliest,ts);continue;}
   if(latest===null||ts>latest){latest=ts;arrivals=group;}
   d.sheetFuture.delete(ts);
  }
  d.sheetFutureEarliest=earliest;
  if(arrivals)recordSheet(d,latest,new Set(arrivals.keys()),time,arrivals);
 }
 function observeSheet(d,rows,receivedAt){
  const start=firstAtOrBefore(rows,receivedAt);
  let latest=null,signatures=new Set();
  for(let i=start;i<rows.length;i++){
   const row=rows[i];
   if(latest!==null&&row.ts!==latest)break;
   if(!keys.some(key=>Number.isFinite(row[key])))continue;
   latest=row.ts;signatures.add(signature(row));
  }
  recordSheet(d,latest,signatures,receivedAt,d.sheetFuture.get(latest));
  // Keep only future observations in the latest successful CSV. This bounds
  // the extra state by the existing import limits and drops deleted records.
  const future=new Map();let earliest=Infinity;
  for(let i=0;i<start;i++){
   const row=rows[i];
   if(!keys.some(key=>Number.isFinite(row[key])))continue;
   const key=signature(row),group=future.get(row.ts)||new Map();
   if(!group.has(key))group.set(key,d.sheetFuture.get(row.ts)?.get(key)??receivedAt);
   future.set(row.ts,group);earliest=Math.min(earliest,row.ts);
  }
  d.sheetFuture=future;d.sheetFutureEarliest=earliest;
 }
 function emit(){const s=snapshot();for(const f of listeners)f(s);}
 async function request(url,signal,timeout){
  const ctl=new AbortController(),abort=()=>ctl.abort();
  if(signal.aborted)abort();
  signal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeout);
  try{
   const res=await fetcher(url,{signal:ctl.signal,cache:'no-store'});
   if(!res.ok||ctl.signal.aborted){
    try{await res.body?.cancel();}catch{}
    ctl.signal.throwIfAborted();
    throw Error('Google Sheets: HTTP '+res.status);
   }
   return await readCSVResponse(res);
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
 }
 function load(force=false){
  if(!station||station.source==='mqtt')return Promise.resolve();
  const cfg=station,sig=controller.signal,d=entry();
  if(active?.signal===sig){
   const shared=active;
   return shared.promise.then(()=>force&&!shared.fullAttempt&&!sig.aborted&&!d.full?load(true):undefined);
  }
  const r={signal:sig,fullAttempt:force||d.full};active=r;d.loading=true;d.error=null;d.retryOnReturn=true;
  async function attempt(full){
   if(!/^[A-Za-z0-9_-]+$/.test(cfg.sheetId||'')||!cfg.sheetName)throw Error('Chybí nastavení pojmenovaného listu Google Sheets.');
   const base='https://docs.google.com/spreadsheets/d/'+cfg.sheetId+'/gviz/tq?tqx=out:csv&sheet='+encodeURIComponent(cfg.sheetName);
   const url=full?base:base+'&tq='+encodeURIComponent('SELECT * ORDER BY A DESC, B DESC LIMIT 400');
   const raw=await request(url,sig,full?22000:8000);if(sig.aborted)return;
   const receivedAt=now();
   if(raw.trimStart().startsWith('<'))throw Error('Zdroj nevrátil CSV.');
   const validation=newCSVValidation(full?'full':'partial'),parsed=await parseHistoryCSVCooperative(raw,validation,sig);
   if(sig.aborted)return;
   if(!hasCSVMeasurements(validation)||!parsed.length)throw Error('CSV neobsahuje platná měření.');
   const incoming=parsed.map(x=>({...x,ts:+x.ts,source:'sheets'}));
   observeSheet(d,incoming,receivedAt);
   d.oldestSheetAt=incoming.at(-1).ts;
   d.rows=cfg.source==='sheets'?incoming:[...incoming,...d.rows.filter(x=>x.source==='mqtt')].sort((a,b)=>b.ts-a.ts);
   d.validation=validation;d.full=full;d.checkedAt=now();d.retryOnReturn=false;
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
   emit();const d=entry();
   // Only a completed successful attempt can renew a healthy cache.
   // An interrupted refresh clears loading, but has not verified the source.
   return !d.error&&!d.retryOnReturn&&d.checkedAt&&now()-d.checkedAt<120000?Promise.resolve():load();
  },
  loadFull:()=>entry().full?Promise.resolve():load(true),refresh:()=>load(),
  ingest(id,values,receivedAt=now(),{retained=false}={}){
   if(station?.id!==String(id)||station.source==='sheets'||!values||!Number.isFinite(receivedAt))return false;
   const d=entry(),v=Object.fromEntries(keys.map(k=>[k,Number.isFinite(values[k])?values[k]:null]));
   if(!Object.values(v).some(Number.isFinite))return false;
   const row={...v,ts:receivedAt,source:'mqtt',timeKind:'received',retained};
   // A broker can replay a cached value on every reconnect. Keep one
   // receipt for diagnostics without creating a new measurement.
   if(retained)d.retained=row;
   else {
    d.rows=[row,...d.rows].sort((a,b)=>b.ts-a.ts).slice(0,300000);
    if(!d.receipt||receivedAt>=d.receipt.at)d.receipt={at:receivedAt,source:'mqtt',first:false};
   }
   emit();return true;
  }
 };
}

const fields = Object.keys(metrics);
const header = [
  'station_id', 'station', 'source', 'history', 'time_kind', 'date', 'time', 'interpreted_utc',
  ...fields.map(key => key + ' [' + metrics[key].unit + ']'), 'missing_fields', 'note'
].join(',') + '\r\n';

function textCell(value) {
  let text = String(value ?? '');
  // CSV quotes alone do not stop spreadsheets from interpreting text as a formula.
  if (/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
  return /[",;\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

// Pass one store.snapshot() and the dashboard period. The chunks can be used
// directly as Blob parts. Keep the source clock alongside the dashboard's UTC
// interpretation: Sheets does not supply a station zone or always give seconds.
export function* measurementCSV({station, rows, asOf, full}, period, {from, to} = {}) {
  if (!station || !Number.isFinite(asOf)) throw new TypeError('Expected a selected station and snapshot time');
  const [start, end] = rowWindow(rows, period, {from, to, now:asOf});
  const identity = [textCell(station.id), textCell(station.name)];
  yield header;
  let chunk = '';
  for (let i = start; i < end; i++) {
    const row = rows[i];
    const missing = [];
    const values = fields.map(key => {
      if (Number.isFinite(row[key])) return row[key];
      missing.push(key);
      return '';
    });
    const history = row.source === 'mqtt' ? 'session' : full ? 'full' : 'partial';
    chunk += [
      ...identity, textCell(row.source), history, textCell(row.timeKind ?? 'measured'),
      textCell(row.date), textCell(row.time), new Date(row.ts).toISOString(),
      ...values, missing.join('|'), textCell(row.note)
    ].join(',') + '\r\n';
    if ((i - start + 1) % 512 === 0) {
      yield chunk;
      chunk = '';
    }
  }
  if (chunk) yield chunk;
}
