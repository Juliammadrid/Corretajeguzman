import {readPublicCatalog,geocodePublicAddress} from './zumi-catalog.mjs';
const categories={supermercados:'supermarket',farmacias:'pharmacy',colegios:'school',universidades:'university',hospitales:'hospital',parques:'park',gimnasios:'gym',centros_comerciales:'shopping_mall'};
const headers={'cache-control':'no-store','x-content-type-options':'nosniff'};
const reply=(data,status=200)=>Response.json(data,{status,headers});
const distance=(a,b)=>{const k=Math.PI/180,h=Math.sin((a.latitude-b.latitude)*k/2)**2+Math.cos(a.latitude*k)*Math.cos(b.latitude*k)*Math.sin((a.longitude-b.longitude)*k/2)**2;return Math.round(12742000*Math.asin(Math.sqrt(Math.min(1,h))));};
export default async function handler(req){
 if(req.method!=='POST')return reply({error:'method'},405);
 try{
 const key=globalThis.Netlify?.env.get('GOOGLE_PLACES_SERVER_KEY')||process.env.GOOGLE_PLACES_SERVER_KEY;
 if(!key)return reply({error:'not_configured'},503);
 const b=await req.json(),id=String(b.id||''),category=String(b.category||'');
 if(!/^rec[A-Za-z0-9]{14}$/.test(id)||!Object.hasOwn(categories,category))return reply({error:'invalid_request'},400);
 const catalog=await readPublicCatalog({enrich:false}),p=[...catalog.rent,...catalog.buy].find(x=>x.id===id);
 if(p)await geocodePublicAddress(p);
 if(!p||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude))return reply({error:'location_unavailable'},404);
 const radius=['hospitales','universidades','centros_comerciales'].includes(category)?3000:category==='colegios'?1500:800;
 const res=await fetch('https://places.googleapis.com/v1/places:searchNearby',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'places.id,places.displayName,places.location,places.googleMapsUri,places.attributions'},body:JSON.stringify({includedTypes:[categories[category]],maxResultCount:5,rankPreference:'DISTANCE',locationRestriction:{circle:{center:{latitude:p.latitude,longitude:p.longitude},radius}}}),signal:AbortSignal.timeout(5000)});
 if(!res.ok){console.warn('zumi-nearby Google status',res.status);return reply({error:'places_unavailable'},502);}
 const data=await res.json();
 return reply({id,category,radius,source:'Google Maps',places:(data.places||[]).filter(x=>Number.isFinite(x.location?.latitude)&&Number.isFinite(x.location?.longitude)).map(x=>({name:x.displayName?.text||'',distanceMeters:distance(p,x.location),url:x.googleMapsUri,attributions:x.attributions||[]})).filter(x=>x.distanceMeters<=radius).sort((a,b)=>a.distanceMeters-b.distanceMeters)});
 }catch{return reply({error:'unavailable'},502);}
}
export const config={rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:5}};
