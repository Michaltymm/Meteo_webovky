const PAHO='https://cdnjs.cloudflare.com/ajax/libs/paho-mqtt/1.1.0/paho-mqtt.min.js';
let loading;
function library(){
 if(globalThis.Paho?.Client)return Promise.resolve(globalThis.Paho);
 if(!loading)loading=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=PAHO;s.crossOrigin='anonymous';s.integrity='sha384-Wc5O7PtWSXXJ6LTS7Miij28L1Q3ip54+UlMs+FDhQw+Py1DmDbVCaan/v0WkAwOg';
  s.onload=()=>globalThis.Paho?.Client?resolve(globalThis.Paho):reject(Error('MQTT'));
  s.onerror=()=>reject(Error('MQTT'));document.head.append(s);
 }).catch(e=>{loading=null;throw e;});
 return loading;
}
export function readMQTT(payload){
 if(typeof payload!=='string'||payload.length>65536)return null;
 try{
  const o=JSON.parse(payload);if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const n=v=>{if(typeof v==='number')return Number.isFinite(v)?v:null;if(typeof v!=='string'||!/^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(v.trim()))return null;const p=Number(v.trim().replace(',','.'));return Number.isFinite(p)?p:null;};
  return {temp:n(o.teplota??o.temp??o.t),pressure:n(o.tlak??o.pressure??o.p),hum:n(o.vlhkost??o.humidity??o.h),rainInc:n(o['prirůstek']??o.rainInc),rain:n(o.dest??o.rain??o.r),tank:n(o.nadrz??o.tank),voltage:n(o.napeti??o.voltage??o.v)};
 }catch{return null;}
}
export function mqttSession(station,ingest,report){
 let active=true,connected=false,client,windowAt=0,count=0;
 const stop=()=>{active=false;try{client?.disconnect();}catch{}};
 if(!station||!['mqtt','both'].includes(station.source))return stop;
 if(!station.mqttHost){report('MQTT není nakonfigurováno.');return stop;}
 report('MQTT: připojuji…');
 library().then(Paho=>{
  if(!active)return;
  client=new Paho.Client(station.mqttHost,station.mqttPort,'/mqtt','meteo_'+crypto.randomUUID().slice(0,12));
  client.onConnectionLost=()=>{connected=false;if(active)report('MQTT odpojeno. Obnov data pro opakování.');};
  client.onMessageArrived=m=>{
   if(!active||m.destinationName!==station.mqttJson)return;
   const now=Date.now();if(now-windowAt>=1000){windowAt=now;count=0;}
   if(++count>20){report('MQTT zastaveno: příliš mnoho zpráv.');stop();return;}
   let x;try{x=readMQTT(m.payloadString);}catch{return;}
   if(x)ingest(station.id,x,now,{retained:m.retained===true});
  };
  client.connect({useSSL:location.protocol==='https:'||[8883,8884].includes(station.mqttPort),timeout:10,
   onSuccess:()=>{
    if(!active){try{client.disconnect()}catch{}return;}
    connected=true;report('MQTT: čekám na odběr tématu…');
    const fail=()=>{if(active&&connected){report('MQTT: odběr tématu selhal. Obnov data pro opakování.');stop();}};
    try{client.subscribe(station.mqttJson,{timeout:10,
     onSuccess:()=>{if(active&&connected)report('MQTT připojeno. Časy zpráv jsou časy příjmu.');},
     onFailure:fail});}catch{fail();}
   },
   onFailure:()=>{if(active)report('MQTT nedostupné. Obnov data pro opakování.');}
  });
 }).catch(()=>{if(active)report('MQTT se nepodařilo načíst.');});
 return stop;
}
export async function loadUV({lat,lon},{fetcher=globalThis.fetch,now=Date.now(),signal}={}){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
 const u=new URL('https://api.open-meteo.com/v1/forecast');
 u.search=new URLSearchParams({latitude:String(lat),longitude:String(lon),hourly:'uv_index',timezone:'GMT',timeformat:'unixtime',forecast_days:'1'}).toString();
 const r=await fetcher(u,{signal});if(!r.ok)throw Error('UV');
 const {hourly}=await r.json(), times=hourly?.time;
 if(!Array.isArray(times)||!Array.isArray(hourly.uv_index))return null;
 const i=times.findIndex(t=>Number.isFinite(t)&&now>=t*1000&&now<(t+3600)*1000);
 return i<0||!Number.isFinite(hourly.uv_index[i])?null:{time:times[i]*1000,value:hourly.uv_index[i]};
}
