import {loadStations,createMeteoStore,metrics,bounds,selectRows} from '../meteo-next-data/index.mjs';
import {mqttSession,loadUV} from '../meteo-next-data/optional.mjs';
const $=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short'});
const num=new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});
const zone=fmt.resolvedOptions().timeZone;
$('time-zone').textContent='Časy: '+zone;
const periods={today:'Dnes','24h':'24 h','7d':'7 dní','30d':'30 dní',custom:'Vlastní období'};
const names={sheets:'Google Sheets',mqtt:'MQTT v této relaci',both:'Google Sheets + MQTT'};
const clock=r=>fmt.format(r.ts)+(r.source==='mqtt'?' · příjem MQTT':'');
const value=(n,m)=>Number.isFinite(n)?num.format(n)+(m?.unit?' '+m.unit:''):'–';
const PAGE_ROWS=12;
let wanted='temp',chosen='temp',period='24h',store,state,custom,limit=PAGE_ROWS,all=[],pick=-1,view,active;
let metricRenderKey='';const svgNS='http://www.w3.org/2000/svg';
function node(tag,text){const n=document.createElement(tag);if(text!=null)n.textContent=text;return n}
function svg(tag,attrs,text){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!=null)n.textContent=text;return n}
function button(label,attr,id,fn){const b=node('button',label);b.type='button';b.dataset[attr]=id;b.setAttribute('aria-pressed','false');b.onclick=fn;return b;}
function pressed(id,attr,key){for(const b of $(id).children)b.setAttribute('aria-pressed',String(b.dataset[attr]===key))}
function show(i){if(!view||!all[i])return;pick=i;const r=all[i];view.marker.setAttribute('cx',view.x(r.ts));view.marker.setAttribute('cy',view.y(r[chosen]));view.marker.removeAttribute('visibility');const label=clock(r)+' · '+value(r[chosen],metrics[chosen]),point=$('point');if(point.textContent!==label)point.textContent=label;}
function chart(rows) {
 const plot=$('plot'),w=Math.max(230,plot.clientWidth),h=Math.max(170,plot.clientHeight),l=49,r=14,t=15,b=h-31;
 plot.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const stationId=state.station?.id;
 const previous=view?.stationId===stationId&&view?.metric===chosen ? all[pick] : null;
 plot.replaceChildren();view=null;pick=-1;
 all=rows.filter(x=>Number.isFinite(x[chosen]));
 plot.setAttribute('aria-disabled',String(!all.length));plot.tabIndex=all.length?0:-1;
 if(!all.length){$('point').textContent='Ve vybraném období nejsou hodnoty této veličiny.';return;}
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
function relativeAge(ts){const m=Math.max(0,Math.floor((Date.now()-ts)/60000));return m<1?'před chvílí':m<60?`před ${m} min`:m<2880?`před ${Math.floor(m/60)} h`:`před ${Math.floor(m/1440)} dny`;}
function render(){
 if(!state)return;const s=state,now=Date.now(),valid=(s.rows||[]).filter(r=>r.ts<=now);
 const available=Object.keys(metrics).filter(f=>f!=='uv'&&valid.some(r=>Number.isFinite(r[f])));
 chosen=available.includes(wanted)?wanted:available[0]||wanted;
 const latest=s.latest||valid.find(row=>available.some(f=>Number.isFinite(row[f])));
 $('station-name').textContent=s.station?.name||'Meteostanice';
 $('status').textContent=latest?clock(latest)+' · '+relativeAge(latest.ts)+(s.stale?' · Starší měření':' · Aktuální')+(s.error?' · Zdroj neodpovídá':s.loading?' · Obnovuji…':''):(s.loading?'Načítám měření…':s.error?'Zdroj je nedostupný.':s.station?.source==='mqtt'?'Čekám na zprávu MQTT.':'Měření není k dispozici.');
 // The hero value must come from the same observation as the displayed time.
 // Prefer temperature only when that observation actually contains it.
 const primary=available.find(f=>Number.isFinite(latest?.[f]));
 $('primary').textContent=value(latest?.[primary],metrics[primary]);$('primary-label').textContent=metrics[primary]?.label||'';
 const key=available.join(',');
 if(metricRenderKey!==key){metricRenderKey=key;$('metrics').replaceChildren(...available.map(f=>{let b=button(metrics[f].label,'metric',f,()=>{wanted=f;limit=PAGE_ROWS;render();});b.append(node('strong'));return b;}));}
 for(const b of $('metrics').children)b.lastChild.textContent=value(latest?.[b.dataset.metric],metrics[b.dataset.metric]);
 pressed('metrics','metric',chosen);
 const range=period==='custom'&&!custom?[]:selectRows(valid,period,{now,...custom});
 const rows=[...range].sort((a,b)=>a.ts-b.ts), m=metrics[chosen];
 $('plot-title').textContent=m.label+(m.unit?' · '+m.unit:'');
 $('table-label').textContent=m.label+(m.unit?' ('+m.unit+')':'');
 $('plot-range').textContent=(rows.length?fmt.format(rows[0].ts)+' – '+fmt.format(rows.at(-1).ts):period==='custom'&&!custom?'Vyber začátek a konec.':s.loading?'Čekám na výsledek načítání.':'Ve zvoleném období nejsou záznamy.')+(s.station?.source==='mqtt'?' · MQTT v této relaci':s.full?'':' · Úplnost historie zatím nepotvrzena')+(wanted!==chosen?' · Zvolená veličina tu není dostupná.':'');
 $('recent-day').hidden=!!rows.length||!latest||period==='custom'&&!!custom;
 chart(rows);
 const stats=$('stats');stats.replaceChildren();
 if(all.length){let lo=Infinity,hi=-Infinity,sum=0;for(const x of all){const v=x[chosen];lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;}if(chosen==='rain'||chosen==='rainInc'){stats.append(node('span','Srážkové hodnoty zobrazuji tak, jak jsou uložené; nesčítám je.'));}else {stats.append(node('span','Min '+value(lo,m)),node('span','Max '+value(hi,m)),node('span','Průměr '+value(sum/all.length,m)));}stats.append(node('span',num.format(all.length)+' hodnot'));}
 $('rows').replaceChildren(...rows.slice(-limit).reverse().map(x=>{const tr=node('tr');tr.append(node('td',clock(x)),node('td',value(x[chosen],m)));return tr;}));
 $('more').hidden=rows.length<=limit;
 $('diagnostics').textContent=[names[s.station?.source],s.checkedAt?'Kontrola: '+fmt.format(s.checkedAt):'',s.error?'Čtení zdroje selhalo. Zobrazené údaje mohou být starší.':'',s.futureCount?`Budoucí značky mimo přehled: ${s.futureCount}`:'',s.validation?.rejected?`Odmítnuté řádky: ${s.validation.rejected}`:'',s.validation?.duplicates?`Shodné řádky ponechány: ${s.validation.duplicates}`:''].filter(Boolean).join(' · ');
 $('full').hidden=Boolean(s.full||s.station?.source==='mqtt');
}
function needFull(){
 if(!state?.station||state.full||state.station.source==='mqtt'||period==='custom'&&!custom)return;
 const [start]=bounds(period,{now:Date.now(),...custom});
 const oldest=state.rows.filter(r=>r.source==='sheets').at(-1)?.ts;
 if(Number.isFinite(oldest)&&oldest>start)void store.loadFull();
}
let stopMQTT=()=>{},uvController,poll,mqttActive=false;
function optional(s){
 clearInterval(poll);stopMQTT();uvController?.abort();mqttActive=false;
 $('optional-status').textContent='';$('uv-status').textContent='';
 if(!s)return;
 const update=()=>{if(!document.hidden){void store.refresh().then(needFull); checkUV();}};
 poll=setInterval(update,Math.max(30000,s.interval*1000));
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
$('periods').append(...Object.entries(periods).map(([id,label])=>button(label,'period',id,()=>{period=id;limit=PAGE_ROWS;pressed('periods','period',period);$('dates').hidden=period!=='custom';render();needFull();})));
pressed('periods','period',period);
$('dates').onsubmit=e=>{e.preventDefault();const inputs=e.currentTarget.elements,from=inputs.start.value,to=inputs.end.value;if(from>to){inputs.end.setCustomValidity('Konec musí následovat po začátku.');inputs.end.reportValidity();return;}custom={from,to};limit=PAGE_ROWS;render();needFull();};
$('dates').oninput=e=>e.currentTarget.elements.end.setCustomValidity('');
$('recent-day').onclick=()=>{const r=state?.latest;if(!r)return;const d=new Date(r.ts);
 const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 period='custom';custom={from:date,to:date};limit=PAGE_ROWS;
 const inputs=$('dates').elements;inputs.start.value=date;inputs.end.value=date;$('dates').hidden=false;
 pressed('periods','period',period);inputs.start.focus();render();needFull();
};
$('refresh').onclick=()=>{if(mqttActive)optional(state?.station);return store?.refresh().then(needFull);};$('full').onclick=()=>store?.loadFull();$('more').onclick=()=>{limit+=PAGE_ROWS;render();};
$('plot').onkeydown=e=>{if(!all.length||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();show(e.key==='Home'?0:e.key==='End'?all.length-1:Math.max(0,Math.min(all.length-1,pick+(e.key==='ArrowRight'?1:-1))));};
$('plot').onpointermove=$('plot').onpointerdown=e=>{if(!view||!all.length)return;const client=e.clientX-e.currentTarget.getBoundingClientRect().left;let lo=0,hi=all.length-1;while(lo<hi){const j=(lo+hi)>>1;if(view.x(all[j].ts)<client)lo=j+1;else hi=j;}if(lo&&Math.abs(view.x(all[lo-1].ts)-client)<Math.abs(view.x(all[lo].ts)-client))lo--;show(lo);};
let frame;window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render);});
const stations=await loadStations({overrides(i){
 try{const saved=localStorage.getItem('meteoStations');const items=saved&&saved.length<=65536?JSON.parse(saved):null;return items?.[i];}
 catch{return null;}
}}).catch(()=>[]);
if(!stations.length){$('status').textContent='Konfiguraci stanic nelze načíst. Obnov stránku.';}else {
 store=createMeteoStore(stations);
 store.subscribe(s=>{state=s;render();});
 $('stations').append(...stations.map(s=>button(s.name,'station',String(s.id),async()=>{active=String(s.id);pressed('stations','station',active);limit=PAGE_ROWS;const id=active;const loading=store.select(id);optional(s);await loading;if(active===id)needFull();})));
 let initial=0;try{initial=Number(localStorage.getItem('meteoActiveIdx'))||0;}catch{}
 ($('stations').children[initial]||$('stations').firstElementChild)?.click();
}
