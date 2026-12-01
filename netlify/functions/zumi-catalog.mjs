// Zumi uses exactly the same normalized, public inventory as the website.
import readProperties from './properties.mjs';
import {propertyPath,isPublic,isAvailable} from '../../seo-core.mjs';


// Public MINVU station layer; distances are straight-line, not walking routes.
const metroSource='https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/Metro/FeatureServer/0/query?where=1%3D1&outFields=NOMBRE%2CLINEA&outSR=4326&f=json';
let metroCache;
async function metroStations(){
 if(metroCache?.until>Date.now())return metroCache.rows;
 const response=await fetch(metroSource,{signal:AbortSignal.timeout(4500)});
 if(!response.ok)throw Error('Metro source');
 const data=await response.json();
 const rows=(data.features||[]).map(f=>({name:String(f.attributes?.NOMBRE||'').trim(),line:String(f.attributes?.LINEA||'').trim(),lat:f.geometry?.y,lng:f.geometry?.x})).filter(s=>s.name&&Number.isFinite(s.lat)&&Number.isFinite(s.lng)&&s.lat>-34&&s.lat<-33&&s.lng>-71&&s.lng<-70);
 if(rows.length<100||data.exceededTransferLimit)throw Error('Incomplete Metro source');
 metroCache={rows,until:Date.now()+86400000};return rows;
}
export function nearestMetro(p,stations){
 if(!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude))return null;
 const rad=Math.PI/180;
 const grouped=new Map();
 for(const s of stations){
  const h=Math.sin((s.lat-p.latitude)*rad/2)**2+Math.cos(p.latitude*rad)*Math.cos(s.lat*rad)*Math.sin((s.lng-p.longitude)*rad/2)**2;
  const distanceMeters=Math.round(12742000*Math.asin(Math.sqrt(Math.min(1,h))));
  if(distanceMeters>2000)continue;
  const key=s.name.toLowerCase(),old=grouped.get(key);
  if(old){old.distanceMeters=Math.min(old.distanceMeters,distanceMeters);if(s.line&&!old.lines.includes(s.line))old.lines.push(s.line);}
  else grouped.set(key,{name:s.name,lines:s.line?[s.line]:[],distanceMeters});
 }
 return [...grouped.values()].sort((a,b)=>a.distanceMeters-b.distanceMeters).slice(0,3);
}

export function projectListing(p){
 if(!/^rec[A-Za-z0-9]{14}$/.test(p?.id||'')||!isPublic(p)||!isAvailable(p)||
   !['arriendo','venta'].includes(p.operation)||!(p.priceValue>0))return null;
 const kind=p.operation==='venta'?'buy':'rent';
 const images=(p.photos||[]).slice(0,4).map((_,index)=>`/.netlify/functions/zumi-photo?kind=${kind}&id=${encodeURIComponent(p.id)}&index=${index}`);
 return {id:p.id,name:String(p.title||'Propiedad').slice(0,150),commune:String(p.commune||'').slice(0,70),
  address:String(p.address||'').slice(0,180),
  latitude:p.latitude!=null&&Number.isFinite(Number(p.latitude))&&Number(p.latitude)>=-56&&Number(p.latitude)<=-17?Number(p.latitude):null,
  longitude:p.longitude!=null&&Number.isFinite(Number(p.longitude))&&Number(p.longitude)>=-76&&Number(p.longitude)<=-66?Number(p.longitude):null,
  beds:p.bedrooms??null,baths:p.bathrooms??null,price:p.priceValue,currency:p.currency,
  propertyType:p.propertyType,commonExpensesCLP:kind==='rent'&&p.commonExpenses>0?p.commonExpenses:null,
  parking:p.parking==null?'Consultar':p.parking>0?String(p.parking):'No',
  url:'https://corretajeguzman.com'+propertyPath(p),image:images[0]||'',images,kind,status:p.status};
}
export async function readPublicCatalog(){
 const response=await readProperties(new Request('https://corretajeguzman.com/api/properties'));
 if(!response.ok)throw Error('Inventario no disponible');
 const data=await response.json();
 if(data.complete!==true||!Array.isArray(data.properties))throw Error('Inventario incompleto');
 const rows=Array.from(new Map(data.properties.map(projectListing).filter(Boolean).map(p=>[p.id,p])).values());
 const stations=await metroStations().catch(()=>null);
 for(const p of rows){p.nearbyMetro=stations?nearestMetro(p,stations):null;}
 return {rent:rows.filter(p=>p.kind==='rent'),buy:rows.filter(p=>p.kind==='buy'),fetchedAt:new Date().toISOString(),source:'Inventario público compartido'};
}
export default async function handler(req){
 if(req.method!=='GET')return Response.json({error:'Método no permitido'},{status:405});
 try{return Response.json({available:true,...await readPublicCatalog(),status:'datos_publicos'},
 {headers:{'cache-control':'public,max-age=0,s-maxage=60','x-content-type-options':'nosniff'}});}
 catch(e){console.error('zumi-catalog',String(e.message||e).slice(0,80));return Response.json({available:false,reason:'error_lectura'},{status:502,headers:{'cache-control':'no-store'}});}
}
export const config={rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:40}};
