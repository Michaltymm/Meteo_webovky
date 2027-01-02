import {loadStations,createMeteoStore,metrics,bounds,rowWindow,measurementCSV} from '../meteo-next-data/index.mjs';
import {mqttSession,loadUV} from '../meteo-next-data/optional.mjs';
const $=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short'});
const precise=new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'medium'});
const num=new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});
const zone=fmt.resolvedOptions().timeZone;
$('time-zone').textContent='Časy: '+zone;
const prefix=/\/dev(?:\/|$)/.test(location.pathname)?'meteoDev:':'';
if(prefix){
 $('development').hidden=false;
 document.querySelector('.brand-note').hidden=true;
 document.title='Vývoj – '+document.title;
}
function readPreference(key){
 try{return localStorage.getItem(prefix+key);}catch{return null;}
}
const periods={today:'Dnes','24h':'24 h','7d':'7 dní','30d':'30 dní',custom:'Vlastní období'};
const names={sheets:'Google Sheets',mqtt:'MQTT v této relaci',both:'Google Sheets + MQTT'};
const stamp=r=>(r.source==='mqtt'||r.time?.split(':').length===3?precise:fmt).format(r.ts);
const clock=r=>stamp(r)+(r.source==='mqtt'?' · příjem MQTT':'');
const value=(n,m)=>Number.isFinite(n)?num.format(n)+(m?.unit?' '+m.unit:''):'–';
const PAGE_ROWS=12;
let wanted='temp',chosen='temp',period='24h',store,state,custom,limit=PAGE_ROWS,all=[],pick=-1,view,active;
// Keep the chosen period within this tab, including a round trip through
// the advanced view. Unsaved input and invalid dates are never restored.
function restorePeriod(){
 try{
  const raw=sessionStorage.getItem(prefix+'meteoPeriod');
  if(!raw||raw.length>256)return;
  const saved=JSON.parse(raw);
  if(!Object.hasOwn(periods,saved?.period))return;
  if(saved.period==='custom'){
   const {from,to}=saved;
   if(typeof from!=='string'||typeof to!=='string'||from>to||
      !bounds('custom',{from,to,now:Infinity}).every(Number.isFinite))return;
   custom={from,to};
   $('dates').elements.start.value=from;$('dates').elements.end.value=to;
  }
  period=saved.period;
 }catch{}
}
function applyPeriod(id){
 // Re-entering custom mode must display the confirmed range, not a draft
 // left in hidden input fields. The chart and CSV use only confirmed dates.
 if(id==='custom'&&period!=='custom'){
  const inputs=$('dates').elements;
  inputs.start.value=custom?.from||'';inputs.end.value=custom?.to||'';
  inputs.end.setCustomValidity('');
 }
 period=id;limit=PAGE_ROWS;
 pressed('periods','period',period);$('dates').hidden=period!=='custom';
 if(period!=='custom'||custom){
  try{sessionStorage.setItem(prefix+'meteoPeriod',JSON.stringify({period,...(period==='custom'?custom:{})}));}catch{}
 }
 render();needFull();
}
let metricRenderKey='';const svgNS='http://www.w3.org/2000/svg';
function node(tag,text){const n=document.createElement(tag);if(text!=null)n.textContent=text;return n}
function svg(tag,attrs,text){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!=null)n.textContent=text;return n}
function button(label,attr,id,fn){const b=node('button',label);b.type='button';b.dataset[attr]=id;b.setAttribute('aria-pressed','false');b.onclick=fn;return b;}
function pressed(id,attr,key){for(const b of $(id).children)b.setAttribute('aria-pressed',String(b.dataset[attr]===key))}
function show(i){if(!view||!all[i])return;pick=i;const r=all[i];view.marker.setAttribute('cx',view.x(r.ts));view.marker.setAttribute('cy',view.y(r[chosen]));view.marker.removeAttribute('visibility');const label=clock(r)+' · '+value(r[chosen],metrics[chosen]),point=$('point');if(point.textContent!==label)point.textContent=label;}
function chart(rows) {
 const plot=$('plot');
 const stationId=state.station?.id;
 const previous=view?.stationId===stationId&&view?.metric===chosen ? all[pick] : null;
 plot.replaceChildren();view=null;pick=-1;
 all=rows.filter(x=>Number.isFinite(x[chosen]));
 plot.setAttribute('aria-disabled',String(!all.length));plot.tabIndex=all.length?0:-1;
 if(!all.length){$('point').textContent='Ve vybraném období nejsou hodnoty této veličiny.';return;}
 // CSS collapses an empty plot. Measure only after it has expanded again.
 const w=Math.max(230,plot.clientWidth),h=Math.max(170,plot.clientHeight),l=49,r=14,t=15,b=h-31;
 plot.setAttribute('viewBox',`0 0 ${w} ${h}`);
 let min=Infinity,max=-Infinity;for(const x of all){min=Math.min(min,x[chosen]);max=Math.max(max,x[chosen]);}
 if(min===max){const pad=Math.max(.2,Math.abs(min)*.035);min-=pad;max+=pad;}
 const first=rows[0].ts,last=rows.at(-1).ts,x=time=>l+(w-l-r)*(last===first?.5:(time-first)/(last-first)),y=v=>b-(b-t)*(v-min)/(max-min);
 for(let i=0;i<5;i++){const val=min+(max-min)*i/4,pos=y(val);plot.append(svg('line',{x1:l,x2:w-r,y1:pos,y2:pos,stroke:'#d6e2de'}),svg('text',{x:l-6,y:pos+4,'text-anchor':'end',fill:'#4c6364','font-size':11},num.format(val)));}
 const tick=new Intl.DateTimeFormat('cs-CZ',last-first>86400000?{day:'numeric',month:'numeric'}:{hour:'2-digit',minute:'2-digit'});
 for(const j of first===last?[1]:[0,1,2]){const time=first+(last-first)*j/2;plot.append(svg('text',{x:x(time),y:h-5,fill:'#4c6364','font-size':11,'text-anchor':['start','middle','end'][j]},tick.format(time)));}
 let paths=[],run=[],runs=[],prior;const recent=[],stride=Math.max(1,Math.floor(rows.length/512));
 for(let k=1;k<rows.length;k+=stride){const gap=rows[k].ts-rows[k-1].ts;if(gap>0)recent.push(gap);}
 recent.sort((a,b)=>a-b);
 const configured=(state.station?.interval||300)*1000;
 const median=recent[Math.floor((recent.length-1)/2)];
 // A handful of timestamps cannot distinguish a different cadence from an outage.
 // Infer historical cadence only from a strong cluster of observed intervals.
 const supported=recent.length>=5&&recent.filter(gap=>Math.abs(gap-median)<=median*.2).length>=Math.max(5,Math.ceil(recent.length*.8));
 const gapLimit=Math.max(60000,(supported?median:configured)*3);
 function flush(){if(run.length)runs.push(run);run=[];}
 for(const p of rows){if(!Number.isFinite(p[chosen])||(prior&&p.ts-prior.ts>gapLimit))flush();if(Number.isFinite(p[chosen]))run.push(p);prior=p;}
 flush();
 // Dense histories are bounded for drawing only. If gaps create many short
 // segments, sample the segments without joining either side of a gap.
 const maxRuns=Math.max(80,Math.floor(w)),budget=Math.max(240,Math.floor(w*1.5));
 const chosenRuns=runs.length>maxRuns?Array.from({length:maxRuns},(_,i)=>runs[Math.round(i*(runs.length-1)/(maxRuns-1))]):runs;
 for(const run of chosenRuns){
  const perRun=Math.max(1,Math.floor(budget*run.length/all.length/4));
  const bucket=Math.max(1,Math.ceil(run.length/perRun));
  const keep=[];
  for(let i=0;i<run.length;i+=bucket){let low=i,high=i;const end=Math.min(run.length,i+bucket)-1;for(let j=i+1;j<=end;j++){if(run[j][chosen]<run[low][chosen])low=j;if(run[j][chosen]>run[high][chosen])high=j;}for(const j of [...new Set([i,low,high,end])].sort((a,b)=>a-b))keep.push(run[j]);}
  if(keep.length===1||chosen==='rainInc'){for(const p of keep)plot.append(svg('circle',{cx:x(p.ts),cy:y(p[chosen]),r:2.5,fill:'#00665d'}));}
  else paths.push(keep.map((p,j)=>(j?'L':'M')+x(p.ts).toFixed(2)+' '+y(p[chosen]).toFixed(2)).join(' '));
 }
 if(paths.length)plot.append(svg('path',{d:paths.join(' '),fill:'none',stroke:'#00665d','stroke-width':2,'vector-effect':'non-scaling-stroke'}));
 const marker=svg('circle',{r:5,fill:'#00665d',stroke:'white','stroke-width':2,visibility:'hidden'});plot.append(marker);view={x,y,marker,stationId,metric:chosen};
 if(previous){
  let index=all.indexOf(previous);
  // A refresh replaces CSV row objects. Timestamp alone cannot identify same-minute samples.
  if(index<0)index=all.findIndex(row=>row.ts===previous.ts&&row.source===previous.source&&row[chosen]===previous[chosen]);
  if(index>=0){show(index);return;}
 }
 $('point').textContent='Klepni do grafu nebo použij šipky pro odečet hodnot.';
}
function relativeAge(ts,now){
 const m=Math.max(0,Math.floor((now-ts)/60000));
 return m<1?'před chvílí':m<60?`před ${m} min`:m<2880?`před ${Math.floor(m/60)} h`:`před ${Math.floor(m/1440)} dny`;
}
function renderReceipt(s){
 const r=s.receipt,valid=r&&Number.isFinite(r.at);
 const age=valid?relativeAge(r.at,s.asOf):'–';
 const time=valid?precise.format(r.at):'';
 const detail=!valid?'Zatím bez přijatých měření.':r.source==='mqtt'?'Příjem MQTT v této relaci.':(r.first?'První načtení ze Sheets.':'Nové měření zjištěno v Sheets.')+' Čas příjmu na serveru není znám.';
 for(const [id,text] of [['receipt-age',age],['receipt-at',time],['receipt-source',detail]]){
  if($(id).textContent!==text)$(id).textContent=text;
 }
 if(valid)$('receipt-at').dateTime=new Date(r.at).toISOString();
 else $('receipt-at').removeAttribute('datetime');
}
function statusText(s){
 const {latest,asOf,stale}=s;
 if(!latest){
  if(s.loading)return 'Načítám měření…';
  if(s.retained)return 'Uložená zpráva MQTT · stáří měření neznámé.';
  if(s.error)return 'Zdroj je nedostupný.';
  if(s.futureCount)return 'Zatím bez měření do aktuálního času. Zkontroluj časové pásmo ve Stavu dat.';
  return s.source==='mqtt'?'Čekám na zprávu MQTT.':'Měření není k dispozici.';
 }
 const freshness=latest.source==='mqtt'
  ?stale?'Starší příjem MQTT':'Čas měření neznámý'
  :stale?'Starší měření':s.error||s.loading?'Poslední známé měření':'Aktuální';
 return [stamp(latest),relativeAge(latest.ts,asOf),freshness,s.error?'Zdroj neodpovídá':s.loading?'Obnovuji…':''].filter(Boolean).join(' · ');
}
let previousWindow,exporting=false;
function updateDownload(){
 $('download-csv').disabled=exporting||!state?.station||previousWindow[0]===previousWindow[1];
}
function render(s=store?.snapshot(),clockOnly=false){
 if(!s)return;
 const {available,latest,asOf:now}=s;
 const indices=rowWindow(s.rows,period,{now,...custom});
 renderReceipt(s);
 const configWarning=s.station?.configError?(s.station.cachedConfig?'Uložená konfigurace':'Konfigurace stanice nedostupná'):'';
 const status=[statusText(s),configWarning].filter(Boolean).join(' · ');
 if($('status').textContent!==status)$('status').textContent=status;
 // A minute passing usually changes just the age label. Avoid replacing a
 // large table, a user's chart selection or focused controls on such ticks.
 if(clockOnly&&state.rows===s.rows&&state.futureCount===s.futureCount&&
    indices[0]===previousWindow[0]&&indices[1]===previousWindow[1])return;
 state=s;previousWindow=indices;
 chosen=available.includes(wanted)?wanted:available[0]||wanted;
 $('station-name').textContent=s.station?.name||'Meteostanice';
 $('reading-kind').textContent=latest?.source==='mqtt'||(!latest&&s.source==='mqtt')?'POSLEDNÍ PŘÍJEM MQTT':'POSLEDNÍ MĚŘENÍ';
 // The hero value must come from the same observation as the displayed time.
 // Prefer temperature only when that observation actually contains it.
 const primary=available.find(f=>Number.isFinite(latest?.[f]));
 $('primary').textContent=value(latest?.[primary],metrics[primary]);$('primary-label').textContent=metrics[primary]?.label||'';
 const key=available.join(','),metricGroup=$('metrics');
 let heldMetric;
 if(metricRenderKey!==key){
  // A refresh or a clock tick can change which sensors are available.
  // Remember focus before replacing buttons; do not steal it from other controls.
  if(metricGroup.contains(document.activeElement))heldMetric=document.activeElement.dataset.metric;
  metricRenderKey=key;
  metricGroup.replaceChildren(...available.map(f=>{let b=button(metrics[f].label,'metric',f,()=>{wanted=f;limit=PAGE_ROWS;render();});b.append(node('strong'));return b;}));
 }
 for(const b of metricGroup.children)b.lastChild.textContent=value(latest?.[b.dataset.metric],metrics[b.dataset.metric]);
 pressed('metrics','metric',chosen);
 if(heldMetric){
  const buttons=Array.from(metricGroup.children);
  // If the focused metric disappears, follow the current metric selection,
  // or the active period when there are no available sensors.
  const next=buttons.find(b=>b.dataset.metric===heldMetric)||buttons.find(b=>b.dataset.metric===chosen)||
    Array.from($('periods').children).find(b=>b.dataset.period===period);
  next?.focus({preventScroll:true});
 }
 const rows=s.rows.slice(...indices).reverse(),m=metrics[chosen];
 $('plot-title').textContent=m.label+(m.unit?' · '+m.unit:'');
 $('table-label').textContent=m.label+(m.unit?' ('+m.unit+')':'');
 $('plot-range').textContent=(rows.length?stamp(rows[0])+' – '+stamp(rows.at(-1)):period==='custom'&&!custom?'Vyber začátek a konec.':s.loading?'Čekám na výsledek načítání.':'Ve zvoleném období nejsou záznamy.')+(s.station?.source==='mqtt'?' · MQTT v této relaci':s.full?'':' · Úplnost historie zatím nepotvrzena')+(wanted!==chosen?' · Zvolená veličina tu není dostupná.':'');
 chart(rows);
 // The latest observation may contain only rain or battery. Jump to the
 // newest finite value of the plotted metric, not to an unrelated day.
 const recentDay=$('recent-day'),recentMetric=s.latestByMetric[chosen];
 recentDay.hidden=!!all.length||!recentMetric||period==='custom';
 recentDay.textContent=recentMetric?.ts!==latest?.ts?'Zobrazit den poslední hodnoty veličiny':'Zobrazit den posledního měření';
 const stats=$('stats');stats.replaceChildren();
 if(all.length){let lo=Infinity,hi=-Infinity,sum=0;for(const x of all){const v=x[chosen];lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;}if(chosen==='rain'||chosen==='rainInc'){stats.append(node('span','Srážkové hodnoty zobrazuji v původní podobě a nesčítám je.'));}else {stats.append(node('span','Min '+value(lo,m)),node('span','Max '+value(hi,m)),node('span','Průměr '+value(sum/all.length,m)));}stats.append(node('span',num.format(all.length)+' hodnot'));}
 $('rows').replaceChildren(...rows.slice(-limit).reverse().map(x=>{const tr=node('tr');tr.append(node('td',clock(x)),node('td',value(x[chosen],m)));return tr;}));
 const more=$('more'),heldFocus=document.activeElement===more;
 more.hidden=rows.length<=limit;
 updateDownload();
 // A keyboard user must not lose their position when the final page or
 // a moving window removes the focused pagination button.
 if(heldFocus&&more.hidden){
  const next=$('download-csv');
  (next.disabled?$('table-title'):next).focus({preventScroll:true});
 }
 const range=period==='custom'&&custom?custom.from+' – '+custom.to:periods[period];
 $('csv-scope').textContent=!rows.length
  ?period==='custom'&&!custom?'Nejprve potvrď vlastní období.':s.loading?'Načítám měření…':'Pro vybrané období nejsou načtená žádná měření.'
  :[`CSV · ${s.station.name} · ${range} · všechny načtené veličiny · počet záznamů ${num.format(rows.length)}.`,
    s.source!=='mqtt'&&!s.full?'Historie Sheets může být neúplná.':'',
    s.source!=='sheets'?'MQTT obsahuje jen zprávy z této relace s časem příjmu.':''].filter(Boolean).join(' ');
 $('diagnostics').textContent=[
  names[s.source],s.station?.configError?(s.station.cachedConfig?'Soubor konfigurace nedostupný; používám uloženou konfiguraci.':'Konfiguraci stanice nelze načíst.'):'',s.checkedAt?'Kontrola: '+precise.format(s.checkedAt):'',
  s.source&&s.source!=='mqtt'?'CSV neuvádí časové pásmo. Časy čtu v pásmu zařízení ('+zone+').':'',
  s.error?'Čtení zdroje selhalo. Zobrazené údaje mohou být starší.':'',
  s.futureCount?`Budoucí značky mimo přehled: ${s.futureCount}`:'',
  s.retained?'Uložená zpráva MQTT (retained) přijata '+stamp(s.retained)+'. Stáří měření neznámé, do historie se nezapočítává.':'',
  s.validation?.rejected?`Odmítnuté řádky: ${s.validation.rejected}`:'',
  s.validation?.duplicates?`Shodné řádky ponechány: ${s.validation.duplicates}`:''
 ].filter(Boolean).join(' · ');
 $('full').hidden=Boolean(s.full||s.station?.source==='mqtt');
}
function needFull(){
 // A failed quick refresh has already attempted the full export. Keep
 // the last good snapshot until a new refresh or an explicit full retry.
 if(!state?.station||state.error||state.full||state.station.source==='mqtt'||period==='custom'&&!custom)return;
 const [start]=bounds(period,{now:Date.now(),...custom});
 const oldest=state.oldestSheetAt;
 // The beginning of the selected period is inclusive. A limited page
 // ending exactly there may omit additional samples with the same timestamp.
 if(Number.isFinite(oldest)&&oldest>=start)void store.loadFull();
}
let stopMQTT=()=>{},uvController,poll,mqttActive=false;
let refreshIfDue=()=>{},refreshNow=()=>store?.refresh().then(needFull);
function optional(s){
 clearInterval(poll);stopMQTT();uvController?.abort();mqttActive=false;
 refreshIfDue=()=>{};refreshNow=()=>store?.refresh().then(needFull);
 $('optional-status').textContent='';$('uv-status').textContent='';
 if(!s)return;
 // A hidden tab skips polling, but an overdue return should refresh now.
 // Keep one attempt clock per selected station to coalesce visibility,
 // pageshow, timer and manual refresh without retrying failures in a loop.
 const interval=Math.max(30000,s.interval*1000);let lastAttempt=Date.now();
 const update=(force=false)=>{
  const now=Date.now(),elapsed=now-lastAttempt;
  if(!force&&(document.hidden||elapsed>=0&&elapsed<interval))return;
  lastAttempt=now;
  // Restart the timer from this attempt, rather than waiting up to two intervals.
  clearInterval(poll);poll=setInterval(refreshIfDue,interval);
  const pending=store.refresh().then(needFull);checkUV();return pending;
 };
 refreshIfDue=()=>update();refreshNow=()=>update(true);
 poll=setInterval(refreshIfDue,interval);
 mqttActive=['mqtt','both'].includes(s.source);
 if(mqttActive)stopMQTT=mqttSession(s,store.ingest,text=>{$('optional-status').textContent=text;});
 let triedUV=0;
 function checkUV(){
  if(!$('diagnostics').parentElement.open||Date.now()-triedUV<3600000)return;
  triedUV=Date.now();
  uvController?.abort();const ctl=new AbortController();uvController=ctl;
  $('uv-status').textContent='UV index · načítám předpověď Open-Meteo…';
  loadUV(s,{signal:ctl.signal}).then(v=>{
   if(!ctl.signal.aborted)$('uv-status').textContent=v?'UV index '+num.format(v.value)+' · předpověď Open-Meteo, '+fmt.format(v.time):'UV předpověď není dostupná.';
  }).catch(()=>{if(!ctl.signal.aborted)$('uv-status').textContent='UV předpověď Open-Meteo není dostupná.';});
 }
 $('diagnostics').parentElement.ontoggle=checkUV;checkUV();
}
$('download-csv').onclick=async event=>{
 if(exporting||event.detail>1)return;
 // Keep both the rows and the filename tied to the selection at click time.
 const snapshot=state,range=period,dates=custom;
 exporting=true;updateDownload();
 let url;
 try{
  const parts=[];
  let until=performance.now()+7;
  for(const chunk of measurementCSV(snapshot,range,dates)){
   // Encode each block before yielding so the final Blob needn't encode the whole file.
   parts.push(new Blob([chunk]));
   if(performance.now()>=until){
    await (globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0)));
    until=performance.now()+7;
   }
  }
  url=URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=`meteo-${String(snapshot.station.id).replace(/[^a-z0-9_-]/gi,'_')}-${range}.csv`;
  link.click();
 }finally{
  if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);
  exporting=false;updateDownload();
 }
};
restorePeriod();
$('periods').append(...Object.entries(periods).map(([id,label])=>button(label,'period',id,()=>applyPeriod(id))));
pressed('periods','period',period);$('dates').hidden=period!=='custom';
$('dates').onsubmit=e=>{
 e.preventDefault();
 const inputs=e.currentTarget.elements,from=inputs.start.value,to=inputs.end.value;
 if(from>to){inputs.end.setCustomValidity('Konec musí následovat po začátku.');inputs.end.reportValidity();return;}
 custom={from,to};applyPeriod('custom');
};
$('dates').oninput=e=>e.currentTarget.elements.end.setCustomValidity('');
$('recent-day').onclick=()=>{const r=state?.latestByMetric[chosen];if(!r)return;const d=new Date(r.ts);
 const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 custom={from:date,to:date};
 const inputs=$('dates').elements;inputs.start.value=date;inputs.end.value=date;inputs.end.setCustomValidity('');
 applyPeriod('custom');inputs.start.focus();
};
$('refresh').onclick=()=>{if(mqttActive)optional(state?.station);return refreshNow();};$('full').onclick=()=>store?.loadFull();$('more').onclick=()=>{limit+=PAGE_ROWS;render();};
$('plot').onkeydown=e=>{if(!all.length||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();show(e.key==='Home'?0:e.key==='End'?all.length-1:Math.max(0,Math.min(all.length-1,pick+(e.key==='ArrowRight'?1:-1))));};
$('plot').onpointermove=$('plot').onpointerdown=e=>{if(!view||!all.length)return;const client=e.clientX-e.currentTarget.getBoundingClientRect().left;let lo=0,hi=all.length-1;while(lo<hi){const j=(lo+hi)>>1;if(view.x(all[j].ts)<client)lo=j+1;else hi=j;}if(lo&&Math.abs(view.x(all[lo-1].ts)-client)<Math.abs(view.x(all[lo].ts)-client))lo--;show(lo);};
let frame;window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>render());});
const stations=await loadStations({overrides(i){
 try{const saved=readPreference('meteoStations');const items=saved&&saved.length<=65536?JSON.parse(saved):null;return Array.isArray(items)?items[i]:null;}
 catch{return null;}
}}).catch(()=>[]);
if(!stations.length){$('status').textContent='Konfiguraci stanic nelze načíst. Obnov stránku.';}else {
 store=createMeteoStore(stations);
 store.subscribe(render);
 // No new transport or history request is needed to move the clock.
 const tick=()=>{if(!document.hidden)render(store.snapshot(),true);};
 setInterval(tick,15000);
 const resume=()=>{tick();void refreshIfDue();};
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('pageshow',resume);
 $('stations').append(...stations.map(s=>button(s.name,'station',s.id,async()=>{
  if(active===s.id)return;
  active=s.id;pressed('stations','station',active);limit=PAGE_ROWS;
  try{localStorage.setItem(prefix+'meteoActiveIdx',active);}catch{}
  const loading=store.select(s.id);
  optional(s);await loading;
  if(active===s.id)needFull();
 })));
 const initial=Number(readPreference('meteoActiveIdx'));
 ($('stations').children[initial]||$('stations').firstElementChild)?.click();
}
