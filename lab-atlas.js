// Fixed physical units keep value bands comparable between stations and periods.
const limits = {
  temp:[-5,0,10,20,30], dew:[-5,0,10,20,30], hum:[20,40,60,80,95],
  pressure:[980,995,1010,1025,1040], voltage:[3,3.4,3.7,4,4.2],
  rainInc:[0.1,0.5,1,2,5], rain:[1,10,50,100,500], tank:[10,50,100,250,500],
  absHum:[2,5,10,15,20], vpd:[0.2,0.5,1,2,3], dewSpread:[1,2,5,10,15],
};

export const atlasLayouts = [
  ['almanac','Denní almanach'], ['clock','Hodinový ciferník'], ['instruments','Přístrojový štít'],
  ['condensation','Blízkost rosy'], ['pairs','Teplota × napětí'], ['rainlog','Srážkový deník'],
  ['coverage','Otisk měření'], ['bands','Pásma hodnot'], ['loupe','Lupa měření'], ['transect','Profil tří stanic'],
];

function tally(group,key,value) {
  const cell = group[key] ||= {count:0,sum:0,min:value,max:value};
  cell.count++;
  cell.sum += value;
  cell.min = Math.min(cell.min,value);
  cell.max = Math.max(cell.max,value);
}

export function makeAtlas(fields) {
  return {
    days:new Map(), hours:Array.from({length:24},()=>({})),
    bands:Object.fromEntries(fields.filter(f=>limits[f.key]).map(f=>[f.key,Array(6).fill(0)])),
    slots:Array.from({length:24},()=>({rows:0,valid:{}})), pairs:[], pairCount:0,
  };
}

export function atlasRow(atlas,row,time,slot) {
  const date = row.ts;
  // Use the same local calendar as the source parser, including DST folds.
  const midnight = new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime();
  let day = atlas.days.get(midnight);
  if (!day) {
    day = {time:midnight,metrics:{},rows:0,wet:0};
    atlas.days.set(midnight,day);
  }
  day.rows++;
  if (Number.isFinite(row.rainInc) && row.rainInc>0) day.wet++;
  const slice = atlas.slots[Math.floor(slot/3)];
  slice.rows++;
  if (Number.isFinite(row.temp) && Number.isFinite(row.voltage)) {
    atlas.pairCount++;
    if (!atlas.pairs[slot] || atlas.pairs[slot].time < time) atlas.pairs[slot] = {time,x:row.temp,y:row.voltage};
  }
  return {atlas,day,hour:atlas.hours[date.getHours()],slice};
}

export function atlasValue({atlas,day,hour,slice},key,value) {
  tally(day.metrics,key,value);
  tally(hour,key,value);
  slice.valid[key] = (slice.valid[key] || 0)+1;
  const bands = atlas.bands[key];
  if (bands) {
    const thresholds = limits[key];
    let i = 0;
    while (i<thresholds.length && value>=thresholds[i]) i++;
    bands[i]++;
  }
}

const localDay = new Intl.DateTimeFormat('cs-CZ',{weekday:'short',day:'numeric',month:'short'});
const pct = (v,min,max) => max===min ? 50 : Math.max(0,Math.min(100,100*(v-min)/(max-min)));
const mean = cell => cell?.count ? cell.sum/cell.count : null;

export function atlasView(id, env) {
  const { model,current,fields,field,getField,latest,stats,metricText,metricValue,number,timeTag,
    dateText,escapeText,plot,statsStrip,listDetails,selection } = env;
  const atlas = model.atlas, series = stats(field.key);
  const days = Array.from(atlas.days.values()).sort((a,b)=>b.time-a.time);
  const val = (key,value) => metricText(getField(key),value);
  const empty = message => '<p class="at-empty">'+message+'</p>';
  const missing = 'Pro vybrané období nejsou dostupná data.';
  const line = (label,value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  const dl = lines => '<dl class="at-facts">'+lines.join('')+'</dl>';
  const heading = (caption,headline) => '<div class="at-heading"><p>'+caption+'</p><h3>'+headline+'</h3></div>';
  const figure = value => '<strong class="at-figure">'+value+'</strong>';
  const shell = (className,content) => '<section class="at-surface '+className+'">'+content+'</section>';
  const choose = (label,items,active) => '<label class="at-choose">'+label+'<select data-at-select>'+
    items.map(([value,text])=>'<option value="'+value+'"'+(String(value)===String(active)?' selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  const fromSelection = (values, fallback) => values.includes(selection) ? selection : fallback;
  const metricButton = f => '<button type="button" data-cx-metric="'+f.key+'" aria-pressed="'+(f.key===field.key)+'">'+f.name+'</button>';
  function almanac() {
    if (!days.length) return empty(missing);
    const stamps = days.map(d=>String(d.time)), stamp = fromSelection(stamps,stamps[0]);
    const chosen = atlas.days.get(Number(stamp)), cell = chosen.metrics[field.key];
    const nav = days.map(day=>{
      const c=day.metrics[field.key];
      return '<button type="button" data-at-choice="'+day.time+'" aria-pressed="'+(chosen===day)+'"><time>'+localDay.format(day.time)+'</time><span>'+metricText(field,mean(c))+'</span></button>';
    }).join('');
    return shell('at-almanac','<div class="at-day-index" aria-label="Výběr dne">'+nav+'</div><div class="at-day-page">'+
      heading(localDay.format(chosen.time),'Denní průměr')+figure(metricValue(field,mean(cell)))+
      dl([line('Minimum',metricText(field,cell?.min)),line('Maximum',metricText(field,cell?.max)),line('Platné hodnoty',number(cell?.count || 0,0))])+
      '<p class="at-note">Vzorky vybraného místního dne uvnitř zvoleného období.</p></div>');
  }
  function clock() {
    const hours = atlas.hours.map(h=>h[field.key]), selected = Number(fromSelection(hours.map((_,i)=>String(i)),String(current.rows[0]?.ts.getHours() ?? 0)));
    const means = hours.map(mean).filter(Number.isFinite);
    const low=Math.min(...means), high=Math.max(...means);
    const slices=hours.map((h,i)=>{
      const color=h ? 'color-mix(in srgb,var(--cx-line) '+(20+.75*pct(mean(h),low,high))+'%,var(--cx-paper))':'var(--cx-border)';
      return color+' '+i*15+'deg '+(i*15+13.8)+'deg,var(--cx-paper) '+(i*15+13.8)+'deg '+((i+1)*15)+'deg';
    }).join(',');
    const h=hours[selected];
    return shell('at-clock','<div class="at-clockface" data-at-clock aria-hidden="true" style="--slices:'+slices+';--angle:'+(selected*15+7.5)+'deg"><i></i><b>'+String(selected).padStart(2,'0')+'<small>hodin</small></b><span>00</span><span>06</span><span>12</span><span>18</span></div><div>'+
      heading('Místní čas · '+field.name,'Průměr podle hodiny')+figure(metricValue(field,mean(h)))+
      choose('Vybraná hodina',hours.map((_,i)=>[i,String(i).padStart(2,'0')+':00–'+String(i).padStart(2,'0')+':59']),selected)+
      dl([line('Minimum',metricText(field,h?.min)),line('Maximum',metricText(field,h?.max)),line('Vzorků v hodině',number(h?.count || 0,0))])+
      '<p class="at-note">Sytější odstín označuje vyšší hodinový průměr. Prázdný dílek nemá měření.</p></div>');
  }
  function instruments() {
    const keys = [...new Set([field.key,'temp','hum','pressure'])].slice(0,3);
    return shell('at-deck',heading(escapeText(current.name),'Poloha na měřené stupnici')+
      '<div class="at-gauges">'+keys.map(k=>{
        const f=getField(k),s=stats(k),v=latest(f),known=Number.isFinite(v)&&s.count;
        return '<article><div class="at-gauge" style="--sweep:'+(known ? pct(v,s.min.value,s.max.value)*1.8 : 0)+'deg"><strong>'+metricValue(f,v)+'</strong></div>'+
          metricButton(f)+'<div class="at-limits"><span>'+metricText(f,s.min?.value)+'</span><span>'+metricText(f,s.max?.value)+'</span></div></article>';
      }).join('')+'</div><p class="at-note">Kraje stupnice odpovídají minimu a maximu v období. Při shodě leží odečet uprostřed.</p>');
  }
  function condensation() {
    const temp=getField('temp'),dew=getField('dew'),t=latest(temp),d=latest(dew),gap=latest(getField('dewSpread'));
    const valid=Number.isFinite(gap);
    const position=v=>pct(v, Math.min(-10,Math.floor(d/10)*10), Math.max(30,Math.ceil(t/10)*10));
    return shell('at-dew',heading('Teplota vzduchu a vypočtený rosný bod','Kolik zbývá k rosnému bodu?')+
      '<div class="at-dew-grid"><div>'+figure(metricValue(getField('dewSpread'),gap))+'<p>Odstup v posledním vzorku</p></div><div class="at-ruler">'+
      [[temp,t],[dew,d]].map(([f,v])=>'<div><span>'+f.name+'</span><b>'+metricText(f,v)+'</b></div><div class="at-track">'+(valid?'<i style="left:'+position(v)+'%"></i>':'')+'</div>').join('')+'</div></div>'+
      dl([line('Relativní vlhkost',val('hum',latest(getField('hum')))),line('Nejmenší odstup v období',val('dewSpread',stats('dewSpread').min?.value)),line('Čas minima',timeTag(stats('dewSpread').min?.time))])+
      '<p class="at-note">Nulový odstup odpovídá nasycení vzduchu. Skutečné orosení povrchu závisí i na jeho teplotě.</p>');
  }
  function pairs() {
    const dots=atlas.pairs.filter(Boolean);
    if (!dots.length) return shell('at-pairs',heading('Společné odečty','Teplota × napětí')+empty('Chybí vzorek se současnou teplotou a napětím.'));
    const xs=dots.map(p=>p.x), ys=dots.map(p=>p.y);
    const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
    const i=Number(fromSelection(dots.map((_,i)=>String(i)),String(dots.length-1))),point=dots[i];
    return shell('at-pairs',heading('X · teplota vzduchu / Y · napětí baterie','Teplota × napětí')+
      '<div class="at-scatter-wrap"><div class="at-ylabels"><span>'+val('voltage',top)+'</span><span>'+val('voltage',bottom)+'</span></div><div class="at-scatter" data-at-scatter aria-hidden="true">'+
      dots.map((p,j)=>'<i class="'+(j===i?'selected':'')+'" style="left:'+pct(p.x,left,right)+'%;bottom:'+pct(p.y,bottom,top)+'%"></i>').join('')+
      '</div><div class="at-limits"><span>'+val('temp',left)+'</span><span>'+val('temp',right)+'</span></div></div>'+
      '<div class="at-pair-pick">'+choose('Odečet páru',dots.map((p,j)=>[j,dateText(p.time)]),i)+'<strong>'+val('temp',point.x)+' / '+val('voltage',point.y)+'</strong></div>'+
      '<p class="at-note">'+dots.length+' zobrazených z '+number(atlas.pairCount,0)+' párů. Oba údaje pocházejí vždy z jednoho vzorku. Vztah může ovlivnit i dobíjení.</p>');
  }
  function rainlog() {
    const measured=stats('rainInc');
    return shell('at-rain',heading('Záznamy srážkoměru','Přírůstky po dnech')+
      '<div class="at-rain-lead">'+figure(measured.count ? number(days.reduce((n,d)=>n+d.wet,0),0) : '–')+'<div>kladných přírůstků<br><small>z '+number(measured.count,0)+' platných odečtů</small></div></div>'+
      (measured.count?'<div class="at-scroll-list"><table class="cx-table"><thead><tr><th>Den</th><th>Kladné / platné</th><th>Největší přírůstek</th></tr></thead><tbody>'+
      days.map(d=>'<tr><th scope="row">'+localDay.format(d.time)+'</th><td>'+d.wet+' / '+(d.metrics.rainInc?.count||0)+'</td><td>'+val('rainInc',d.metrics.rainInc?.max)+'</td></tr>').join('')+'</tbody></table></div>':empty('V období chybí platné odečty srážkoměru.'))+
      dl([line('Poslední přírůstek',val('rainInc',latest(getField('rainInc')))),line('Hodnota čítače',val('rain',latest(getField('rain'))))])+
      '<p class="at-note">Pro ověření úhrnu chybí potvrzená interpretace čítače.</p>');
  }
  function coverage() {
    return shell('at-coverage',heading('Platnost hodnot v přijatých záznamech','Otisk měření')+
      '<div class="at-validations">'+fields.filter(f=>!f.compute).map(f=>{
        const n=stats(f.key).count;
        return '<div class="at-valid-row">'+metricButton(f)+'<div class="at-stripes" aria-hidden="true">'+atlas.slots.map(slot=>{
          const valid=slot.valid[f.key]||0;
          return '<i class="'+(!slot.rows?'no-rows':!valid?'invalid':valid===slot.rows?'all':'some')+'"></i>';
        }).join('')+'</div><span>'+number(n,0)+' / '+number(model.recordCount,0)+'</span></div>';
      }).join('')+'</div><div class="at-limits"><span>'+dateText(model.startTime)+'</span><span>'+dateText(model.endTime)+'</span></div>'+
      dl([line(field.name,number(series.count,0)+' platných hodnot'),line('Chybí v přijatých vzorcích',number(model.recordCount-series.count,0))])+
      '<p class="at-key"><i class="all"></i>Vše platné <i class="some"></i>Část <i class="invalid"></i>Chybí hodnota <i class="no-rows"></i>Bez záznamu</p>');
  }
  function bands() {
    const counts=atlas.bands[field.key], edges=limits[field.key];
    const bandLabel=i=>i===0?'pod '+number(edges[0],field.precision):i===edges.length?'od '+number(edges.at(-1),field.precision):number(edges[i-1],field.precision)+' až < '+number(edges[i],field.precision);
    return shell('at-bands',heading(field.name+' · '+field.unit,'Rozdělení měření')+
      '<div class="at-histogram">'+counts.map((n,i)=>'<div class="at-bin"><b>'+number(n,0)+'</b><div><i style="height:'+n/Math.max(...counts,1)*100+'%"></i></div><span>'+bandLabel(i)+'</span></div>').join('')+'</div>'+
      '<p class="at-note">'+number(series.count,0)+' platných vzorků. Výška sloupce udává počet měření v pásmu.</p>');
  }
  function loupe() {
    const rows=model.recent;
    if (!rows.length) return empty(missing);
    const seen = new Map();
    const ids = rows.map(r=>{
      const stamp = r.ts.getTime(), occurrence = seen.get(stamp) || 0;
      seen.set(stamp,occurrence+1);
      return stamp+'_'+occurrence;
    });
    const ix=ids.indexOf(fromSelection(ids,ids[0])),row=rows[ix],prev=rows[ix+1];
    return shell('at-loupe',heading('Posledních '+rows.length+' vzorků','Lupa měření')+
      '<div class="at-filmstrip" aria-label="Vybrat vzorek">'+rows.map((r,j)=>'<button type="button" data-at-choice="'+ids[j]+'" aria-pressed="'+(j===ix)+'"><time>'+r.ts.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})+'</time><b>'+metricText(field,field.read(r))+'</b></button>').join('')+'</div>'+
      '<div class="at-receipt"><h4>'+timeTag(row.ts.getTime())+'</h4><div class="at-receipt-head"><span>Veličina</span><span>Odečet</span><span>Rozdíl¹</span></div>'+fields.map(f=>{
        const v=f.read(row), before=prev?f.read(prev):null, diff=Number.isFinite(v)&&Number.isFinite(before)?v-before:null;
        return '<div><span>'+f.name+'</span><strong>'+metricText(f,v)+'</strong><span>'+(diff>0?'+':'')+metricText(f,diff)+'</span></div>';
      }).join('')+'<p class="at-note">¹ '+(prev?'Vůči vzorku z '+dateText(prev.ts.getTime()):'Starší vzorek není v tomto výběru')+'.</p></div>');
  }
  function transect() {
    const values=current.stations.map(s=>s.row?field.read(s.row):null),valid=values.filter(Number.isFinite);
    const low=Math.min(...valid),high=Math.max(...valid);
    return shell('at-transect',heading('Poslední dostupné odečty','Profil tří stanic')+
      '<div class="at-station-rows">'+current.stations.map((station,i)=>{
        const v=values[i];
        return '<button type="button" data-cx-station="'+i+'" aria-pressed="'+(i===current.active)+'"><span><strong>'+escapeText(station.name)+'</strong><small>'+timeTag(station.row?.ts?.getTime())+'</small></span><span class="at-track">'+(Number.isFinite(v)?'<i style="left:'+pct(v,low,high)+'%"></i>':'')+'</span><b>'+metricText(field,v)+'</b></button>';
      }).join('')+'</div>'+dl([line('Rozdíl krajních odečtů',metricText(field,valid.length>1?high-low:null)),line('Stanice s hodnotou',valid.length+' / '+values.length)])+
      '<p class="at-note">Všechny řádky mají společnou stupnici. Časy odečtů se mezi stanicemi mohou lišit.</p>');
  }

  const views={almanac,clock,instruments,condensation,pairs,rainlog,coverage,bands,loupe,transect};
  const previous=model.measured[field.key].previous;
  return views[id]()+'<details class="cx-details at-history"><summary>'+field.name+' · historie a statistiky</summary>'+statsStrip(field)+plot(field)+
    '<p class="at-note">Průměr v předchozím stejně dlouhém období: '+metricText(field,mean(previous))+' · '+number(previous.count,0)+' platných hodnot.</p></details>'+listDetails();
}
