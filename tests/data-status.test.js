const assert=require('node:assert/strict');
const {test}=require('node:test');
const {app}=require('./helpers/app');
const settle=()=>new Promise(setImmediate);
const csv='Datum,Cas,Teplota,Tlak,Vlhkost,Prirustek,Dest,Nadrz,Napeti\n22.10.2026,12:00,0,1010,50,0,0,,4';
function fixture(){const a=app();a.run(`globalThis.NativeDate=Date;globalThis.clock=+new Date(2026,9,23,12);
 globalThis.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[clock]))}static now(){return clock}};
 el("dataMeasurementCadence");
 // Align the application's day snapshot with the fixture clock; this test
 // checks minute updates, not a rollover from the machine's current date.
 visibleDay=localDateKey();renderDataStatus()`);return a;}
async function accept(a,full=false,body=csv){const pending=a.run(`fetchSheets(${full})`);a.respond(a.requests.length-1,body);await settle();a.tick();await pending;}
async function rejectExport(a,body=null){const pending=a.run('fetchSheets(true)');for(let i=0;i<3;i++){const index=a.requests.length-1;if(body===null)a.requests[index].reject(new Error('controlled failure'));else a.respond(index,body);await settle();a.tick();await settle();}await pending;}

test('accepted CSV separates old record time from validation and records partial/full scope',async()=>{
 const a=fixture();await accept(a);
 assert.equal(a.run('dataStatus.sheets.successAt===clock'),true);
 assert.ok(a.run('dataStatus.sheets.successAt-store.rows[0].ts.getTime()')>=86400000);
 assert.match(a.nodes.get('dataRecordAge').textContent,/1 d/);
 assert.equal(a.nodes.get('dataTransferState').textContent,'Sheets: ověřeno');
 assert.equal(a.nodes.get('dataHistoryScope').textContent,'Částečná historie');
 await accept(a,true);assert.equal(a.nodes.get('dataHistoryScope').textContent,'Celý export zdroje');
});
test('both unchanged quick and unchanged full exports update validation without changing measurements',async()=>{
 for(const full of [false,true]){
  const a=fixture();await accept(a,full);const renders=a.state.renders;
  a.run('globalThis.originalRows=store.rows;globalThis.originalTime=store.rows[0].ts.getTime();clock+=60000');
  await accept(a,false);
  assert.equal(a.run('dataStatus.sheets.successAt===clock'),true);
  assert.equal(a.run('store.rows===originalRows && store.rows[0].ts.getTime()===originalTime'),true);
  assert.equal(a.state.renders,renders);assert.match(a.state.gs.at(-1).text,/beze změn/);
 }
});
test('failed refresh retains last successful validation, full history and readable failure state',async()=>{
 const a=fixture();await accept(a,true);a.run('globalThis.rowsBefore=store.rows;globalThis.successBefore=dataStatus.sheets.successAt;clock+=60000');
 await rejectExport(a);
 assert.equal(a.run('dataStatus.sheets.phase'),'error');
 assert.equal(a.run('dataStatus.sheets.successAt===successBefore && store.rows===rowsBefore && store.fullLoaded'),true);
 assert.match(a.nodes.get('dataTransferState').textContent,/chyba obnovy/);
 assert.match(a.nodes.get('dataLastSync').textContent,/Před 1 min/);
 assert.match(a.nodes.get('historySourceStatus').textContent,/Celý export z Google Sheets.*nepodařilo/);
 await accept(a,true);assert.equal(a.run('dataStatus.sheets.phase'),'ok');
 assert.equal(a.run('dataStatus.sheets.successAt===clock'),true);
 assert.doesNotMatch(a.nodes.get('historySourceStatus').textContent,/nepodařilo/);
});
test('HTTP success with invalid exports never counts as a successful validation',async()=>{
 const a=fixture();await rejectExport(a,'<!doctype html><p>not a CSV export</p>');
 assert.equal(a.run('dataStatus.sheets.successAt'),null);assert.equal(a.run('dataStatus.sheets.phase'),'error');
 assert.equal(a.nodes.get('dataHistoryScope').textContent,'Bez načtených dat');
});
test('config and UV/overview traffic do not count as accepted data for the active station',async()=>{
 const a=fixture();const cfg=a.run('tryLoadConfigJson(0)');a.respond(0,'{"stationIdx":0,"sheetId":"fixture"}');await cfg;
 const uv=a.run('fetchUVData()');a.respond(1,'{"hourly":{"uv_index":[0]}}');await uv;
 const overview=a.run('fetchOvStation(1)');a.respond(2,csv);await overview;
 assert.equal(a.run('dataStatus.sheets.successAt'),null);assert.equal(a.run('dataStatus.mqtt.receivedAt'),null);
});
test('station switch resets evidence and late prior-generation success cannot relabel the new station',async()=>{
 const a=fixture();const pending=a.run('fetchSheets(true)');a.run('switchStation(1);globalThis.statusB=dataStatus');
 a.respond(0,csv);await pending;
 assert.equal(a.run('dataStatus===statusB && dataStatus.sheets.successAt===null && store.rows.length===0'),true);
 assert.equal(a.nodes.get('dataRecordTime').textContent,'Zatím bez dat');
});
test('MQTT connection and invalid messages do not pretend a measurement was received',()=>{
 const a=fixture();a.run('CFG.source="mqtt";CFG.mqttHost="fixture.invalid";connectMQTT()');const c=a.clients[0];
 c.options.onSuccess();assert.equal(a.run('dataStatus.mqtt.receivedAt'),null);
 for(const payload of ['null','[]','{}','not json'])c.onMessageArrived({payloadString:payload});
 assert.equal(a.run('dataStatus.mqtt.receivedAt'),null);
 c.onMessageArrived({payloadString:'{"temp":0}'});a.run('renderDataStatus()');
 assert.equal(a.run('dataStatus.mqtt.receivedAt===clock && store.rows[0].temp===0'),true);
 assert.equal(a.nodes.get('dataRecordLabel').textContent,'Poslední příjem MQTT');
 assert.equal(a.nodes.get('dataHistoryScope').textContent,'Živé zprávy této relace');
 c.onConnectionLost({});assert.equal(a.run('dataStatus.mqtt.phase'),'error');
 assert.equal(a.run('dataStatus.mqtt.receivedAt===clock'),true);
});
test('MQTT-only history and a saved Sheet ID do not activate a Sheets request',async()=>{
 const a=fixture();
 a.run('CFG.source="mqtt";CFG.sheetId="previous_selection";CFG.mqttHost="fixture.invalid";connectMQTT()');
 const client=a.clients[0];client.options.onSuccess();
 client.onMessageArrived({payloadString:'{"temp":0}'});
 a.run('globalThis.liveRows=store.rows;globalThis.historyReady=0;ensureFullData(()=>historyReady++);updatePartialBadge()');
 assert.equal(a.requests.length,0);
 await a.run('fetchSheets(false)');
 await a.run('fetchSheets(true)');
 assert.equal(a.requests.length,0);
 assert.equal(a.run('historyReady===1 && store.rows===liveRows && store.rows[0].temp===0'),true);
 assert.equal(a.run('!store.fullLoaded && !store._fullLoadPending && !store._onFullLoad.length'),true);
 assert.equal(a.run('dataStatus.sheets.phase'), 'idle');
 assert.equal(a.nodes.get('partialBadge').style.display,'none');
 assert.match(a.nodes.get('historySourceStatus').textContent,/příjmu MQTT/);
 assert.doesNotMatch(a.nodes.get('historySourceStatus').textContent,/Sheets/);
});
test('combined source keeps independent evidence and CSV replacement restores record provenance',async()=>{
 const a=fixture();a.run('CFG.source="both";CFG.mqttHost="fixture.invalid"');await accept(a,true);
 a.run('clock+=60000;connectMQTT()');a.clients[0].onMessageArrived({payloadString:'{"temp":1}'});a.run('renderDataStatus()');
 assert.equal(a.run('dataStatus.mqtt.receivedAt-dataStatus.sheets.successAt'),60000);
 assert.equal(a.nodes.get('dataHistoryScope').textContent,'Celý export zdroje + živé zprávy');
 assert.match(a.nodes.get('dataLastSync').textContent,/Kontrola Sheets:/);assert.match(a.nodes.get('dataLastSync').textContent,/Zpráva MQTT:/);
 await accept(a,true);assert.equal(a.nodes.get('dataRecordLabel').textContent,'Poslední záznam');
 assert.equal(a.nodes.get('dataHistoryScope').textContent,'Celý export zdroje');
});
test('age supports epoch zero, future clocks and invalid dates without declaring a sensor outage',()=>{
 const a=fixture();assert.equal(a.run('dataAge(0,0)'),'Před méně než minutou');
 assert.equal(a.run('dataAge(0,60000)'),'Před 1 min');
 assert.match(a.run('dataAge(clock+1,clock)'),/budoucnosti/);
 a.run('store.rows=[{ts:new Date(clock+60000)}];renderDataStatus()');
 assert.match(a.nodes.get('dataRecordAge').textContent,/budoucnosti/);assert.equal(a.nodes.get('dataRecordTime').className,'data-state-warning');
 a.run('store.rows=[{ts:new Date(NaN)}];renderDataStatus()');
 assert.equal(a.nodes.get('dataRecordTime').textContent,'Čas záznamu není dostupný');
});
test('minute updates are O(1), preserve statistics and generate no fetch or render; hidden pages pause them',async()=>{
 const a=fixture();await accept(a,true);a.run('globalThis.rowsBefore=store.rows;globalThis.cacheBefore=aggregateCache;clock+=60000');
 const requests=a.requests.length,renders=a.state.renders;
 a.visibility(true);a.run('updateVisibleDataStatus()');assert.match(a.nodes.get('dataLastSync').textContent,/méně než/);
 a.visibility(false);a.run('updateVisibleDataStatus()');assert.match(a.nodes.get('dataLastSync').textContent,/Před 1 min/);
 assert.equal(a.requests.length,requests);assert.equal(a.state.renders,renders);
 assert.equal(a.run('store.rows===rowsBefore && aggregateCache===cacheBefore'),true);
 a.run('globalThis.realRows=store.rows;store.rows=new Proxy(realRows,{get(target,key){if(key!=="0"&&key!=="length")throw new Error("history scan");return target[key]}});renderDataStatus()');
});

test('compact status keeps record age distinct from transport and never toggles disclosure during refresh',async()=>{
 const a=fixture();a.run('el("dataStatusDetails").open=false');await accept(a);
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Měření: Před 1 d 0 h');
 assert.equal(a.nodes.get('dataStatusSummary').className,'');
 assert.equal(a.nodes.get('dataStatusDetails').open,false);
 a.nodes.get('dataStatusDetails').open=true;a.run('clock+=60000;renderDataStatus()');
 assert.equal(a.nodes.get('dataStatusDetails').open,true);
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Měření: Před 1 d 0 h');
});

test('Sheets interval uses distinct original timestamps, with no extra fetch or chart render',async()=>{
 const a=fixture();
 const body=[csv,
  '22.10.2026,12:00,20,1010,50',
  '22.10.2026,11:59:58,17,1010,50',
  '22.10.2026,11:59:55,18,1010,50'].join('\n');
 await accept(a,true,body);
 const details=a.nodes.get('dataStatusDetails'),cadence=a.nodes.get('dataMeasurementCadence');
 assert.equal(cadence.textContent,'');
 const requests=a.requests.length,renders=a.state.renders;
 details.open=true;
 a.run('renderMeasurementCadence()');
 assert.equal(cadence.textContent,'Typický odstup 2,5 s · nejdelší mezera 3 s\nZáznamy ve výřezu 4 · různé časy 3');
 assert.equal(a.requests.length,requests);
 assert.equal(a.state.renders,renders);
 assert.equal(a.run('store.rows.length'),4);
});

test('Sheets interval reads only 400 recent rows and reuses the result until the rows change',()=>{
 const a=fixture();
 a.run(`globalThis.cadenceReads=0;
  store.rows=new Proxy(Array.from({length:250000},(_,i)=>({ts:new Date(clock-i*60000)})),{
   get(target,key){if(typeof key==="string" && /^\\d+$/.test(key)){
    if(+key>=400) throw new Error("read beyond the recent window");
    cadenceReads++;
   }return target[key]}
  });renderMeasurementCadence()`);
 assert.equal(a.run('cadenceReads'),0);
 const cadence=a.nodes.get('dataMeasurementCadence');
 a.nodes.get('dataStatusDetails').open=true;
 a.run('renderMeasurementCadence()');
 assert.equal(a.run('cadenceReads'),401);
 assert.match(cadence.textContent,/Typický odstup 1 min · nejdelší mezera 1 min\nZáznamy ve výřezu 400 · různé časy 400/);
 a.run('renderMeasurementCadence()');
 assert.equal(a.run('cadenceReads'),402);
 a.run('store.rows=[{ts:new Date(clock)}];renderMeasurementCadence()');
 assert.match(cadence.textContent,/potřeba dva různé časy/);
});

test('future timestamps and live receive times are distinct from observed Sheets cadence',()=>{
 const a=fixture(),cadence=a.nodes.get('dataMeasurementCadence');
 a.nodes.get('dataStatusDetails').open=true;
 a.run('store.rows=[{ts:new Date(clock+60000)},{ts:new Date(clock)}];renderMeasurementCadence()');
 assert.match(cadence.textContent,/budoucnosti/);
 a.run('clock+=60000;renderMeasurementCadence()');
 assert.match(cadence.textContent,/Typický odstup 1 min/);
 for(const source of ['mqtt','both']){
  a.run(`CFG.source="${source}";renderMeasurementCadence()`);
  assert.equal(cadence.textContent,'');
 }
 a.run('CFG.source="sheets";store.rows=[];renderMeasurementCadence()');
 assert.equal(cadence.textContent,'');
});

test('compact status exposes loading, failed transfer and recovery while retaining original records',async()=>{
 const a=fixture();assert.equal(a.nodes.get('dataStatusSummary').textContent,'Zatím bez dat');
 a.run('setDataSourcePhase("sheets","loading")');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Načítání dat… · Zatím bez dat');
 await accept(a,true);a.run('globalThis.originalRows=store.rows');
 await rejectExport(a);
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Chyba přenosu dat · Měření: Před 1 d 0 h');
 assert.equal(a.nodes.get('dataStatusSummary').className,'data-state-error');
 assert.equal(a.run('store.rows===originalRows'),true);
 await accept(a);assert.equal(a.nodes.get('dataStatusSummary').className,'');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Měření: Před 1 d 0 h');
});

test('compact warnings include future and invalid clocks, even when transfer also fails',()=>{
 const a=fixture();a.run('store.rows=[{ts:new Date(clock+1)}];renderDataStatus()');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Čas záznamu je v budoucnosti');
 assert.equal(a.nodes.get('dataStatusSummary').className,'data-state-warning');
 a.run('setDataSourcePhase("sheets","error")');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Chyba přenosu dat · Čas záznamu je v budoucnosti');
 assert.equal(a.nodes.get('dataStatusSummary').className,'data-state-error');
 a.run('dataStatus.sheets.phase="ok";store.rows=[{ts:new Date(NaN)}];renderDataStatus()');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Čas záznamu není dostupný');
 assert.equal(a.nodes.get('dataStatusSummary').className,'data-state-warning');
 a.run('store.rows=[{ts:new Date(clock)}];renderDataStatus()');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Měření: Před méně než minutou');
 assert.equal(a.nodes.get('dataStatusSummary').className,'');
});

test('compact status shows only configured sources and identifies MQTT receipt rather than sensor time',()=>{
 const a=fixture();assert.equal(a.nodes.get('sheetsTransport').hidden,false);assert.equal(a.nodes.get('mqttTransport').hidden,true);
 a.run('CFG.source="mqtt";CFG.mqttHost="fixture.invalid";connectMQTT()');
 a.clients[0].options.onSuccess();a.clients[0].onMessageArrived({payloadString:'{"temp":0}'});a.run('renderDataStatus()');
 assert.equal(a.nodes.get('dataStatusSummary').textContent,'Příjem: Před méně než minutou');
 assert.equal(a.nodes.get('sheetsTransport').hidden,true);assert.equal(a.nodes.get('mqttTransport').hidden,false);
 a.clients[0].onConnectionLost({});
 assert.match(a.nodes.get('dataStatusSummary').textContent,/Chyba přenosu dat · Příjem:/);
 a.run('CFG.source="both";renderDataStatus()');
 assert.equal(a.nodes.get('sheetsTransport').hidden,false);assert.equal(a.nodes.get('mqttTransport').hidden,false);
});

test('the compact status does not age an implicit midnight or call an empty row a measurement',()=>{
 const a=fixture();
 for(const [last,warning] of [
  ['23.10.2026,,95','Čas záznamu není dostupný'],
  ['23.10.2026,11:59:55,,,,,,,','Poslední záznam je bez hodnot']
 ]){
  a.run(`store.rows=parseHistoryCSV(${JSON.stringify(last+'\n22.10.2026,11:20:13,0')});
    invalidateDerivedData(); currentPage="modern2"; renderDataStatus(clock)`);
  assert.equal(a.nodes.get('dataStatusSummary').textContent,warning);
  assert.equal(a.nodes.get('dataStatusSummary').className,'data-state-warning');
  assert.equal(a.nodes.get('simpleTemp').textContent,'0.0');
  assert.match(a.nodes.get('simpleTime').textContent,/11:20:13/);
  if(last.includes(',,95')){
   assert.equal(a.nodes.get('dataRecordTime').textContent,warning);
   assert.equal(a.nodes.get('dataRecordAge').textContent,'');
  }
 }
});
