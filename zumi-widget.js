/* ============================================================
   Zumi v2 — integración con los servicios de Corretaje Guzmán
   Interfaz y recorridos del ZIP, con catálogo y servicios del sitio.
   Para usar el personaje original: window.ZUMI_IMG = '/assets/zumi.png'
   ============================================================ */
(async function(){
  if(window.top!==window||document.getElementById('zumi-root')) return;
  const ZUMI_IMG=window.ZUMI_IMG||'/assets/zumi.png';
  const ZUMI_BODY=window.ZUMI_BODY||'/assets/zumi-body.png', ZUMI_ARM=window.ZUMI_ARM||'/assets/zumi-arm.png';
  // Only the actual homepage is allowed to display the plush launcher.
  function isHomePage(pathname){
    const p=decodeURIComponent(pathname||'/').replace(/\/+$/,'').toLowerCase();
    return p===''||p==='/index.html'||p==='/home - corretaje guzman.html';
  }
  const homePage=isHomePage(location.pathname);
  let homeMinimized=false;
  const WA=['56944637680','56944717233'];
  const KEY='zumi_v2_live';
  const ZUMI_RELEASE='20261203-address-selection';
  const nf=new Intl.NumberFormat('es-CL');
  const $$=(r,s)=>r.querySelector(s);
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const money=n=>'$'+nf.format(Math.round(n));
  const PAGES={arriendos:'/arriendos',ventas:'/ventas',proyectos:'/proyectos/',parcelas:'/parcela-campo-alto-roble.html',solicitud:'/propietarios',servicios:'/Administracion%20de%20Propiedades%20-%20Corretaje%20Guzman.html',ficha:'/arriendos'};
  const R=[], V=[], ALL=[]; let catalogAvailable=false,catalogFetchedAt=0;
  const byId=id=>ALL.find(x=>x.id===id);
  const sameSite=u=>{try{const x=new URL(u,location.origin);return (x.origin===location.origin||x.hostname==='corretajeguzman.com'||x.hostname==='www.corretajeguzman.com')?x.pathname+x.search+x.hash:'';}catch{return '';}};
  const loadScript=src=>new Promise(resolve=>{const e=document.createElement('script');const timer=setTimeout(()=>{e.remove();resolve();},8000);e.src=src;e.onload=e.onerror=()=>{clearTimeout(timer);resolve();};document.head.appendChild(e);});
  await Promise.all([
    window.PROYECTOS?Promise.resolve():loadScript('/data-proyectos.js'),
    window.PARCELA_PROYECTOS?Promise.resolve():loadScript('/data-parcelas-proyectos.js')
  ]);
  const PROJ=(window.PROYECTOS||[]).filter(x=>x&&x.activa!==false&&x.desdeUF&&sameSite(x.detalle)&&x.image).map(x=>({id:x.slug,t:x.name,c:x.commune,uf:x.desdeUF,ent:x.entrega,img:sameSite(x.image),href:sameSite(x.detalle)}));
  for(const [slug,p] of Object.entries(window.PARCELA_PROYECTOS||{})){
    if(p.activa===false||!p.name||!p.desdeUF)continue;
    const lots=(p.parcelas||[]).filter(x=>(x.status||'disponible')==='disponible'&&x.uf>0);
    PROJ.push({id:'parcel:'+slug,t:p.name,c:p.sector,uf:lots.length?Math.min(...lots.map(x=>x.uf)):p.desdeUF,ent:'parcela',img:sameSite(p.heroImg),href:sameSite(p.detalle||p.ficha||'/parcelas/'+slug),parcela:true});
  }
  let knowledge=null;
  const knowledgeReady=fetch('/zumi-knowledge.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null).then(j=>knowledge=j).catch(()=>null);
  const loadCatalog=async()=>{try{const r=await fetch('/.netlify/functions/zumi-catalog',{cache:'no-store',signal:AbortSignal.timeout(18000)});const j=await r.json();if(!r.ok||!j.available||!Array.isArray(j.rent)||!Array.isArray(j.buy))throw Error('catalogo_no_disponible');R.length=0;V.length=0;ALL.length=0;for(const x of [...j.rent,...j.buy]){const href=sameSite(x.url);if(!href||!/^rec[a-zA-Z0-9]{14}$/.test(x.id)||!x.price)continue;const venta=x.kind==='buy';const y={id:x.id,op:venta?'venta':'arriendo',t:x.name,c:x.commune,dir:x.address||'',nearbyMetro:x.nearbyMetro, p:x.currency==='CLP'?x.price:null,uf:x.currency==='UF'?x.price:null,gc:x.commonExpensesCLP,d:x.beds,b:x.baths,e:/^(?:si|sí|[1-9]|incluido)/i.test(x.parking)?1:0,type:x.propertyType,pets:null,img:sameSite(x.image),href};(venta?V:R).push(y);ALL.push(y);}catalogAvailable=true;catalogFetchedAt=Date.now();}catch{catalogAvailable=false;}};
  let catalogReady=loadCatalog();let catalogRetryAt=0;
  async function ensureCatalog(force=false){await catalogReady;if((force||!catalogAvailable||Date.now()-catalogFetchedAt>60000)&&Date.now()-catalogRetryAt>(force?3000:15000)){catalogRetryAt=Date.now();catalogReady=loadCatalog();await catalogReady;}return catalogAvailable;}
  const CERCA={'san miguel':['San Joaquín','La Cisterna'],'santiago':['Independencia','Estación Central'],'nunoa':['Providencia','Macul'],'la florida':['Puente Alto','Macul'],'san joaquin':['San Miguel','Macul'],'independencia':['Recoleta','Santiago'],'buin':['Paine','San Bernardo'],'las condes':['Vitacura','Providencia'],'providencia':['Ñuñoa','Las Condes'],'macul':['Ñuñoa','La Florida']};
  const COMUNAS=['San Miguel','Santiago','Ñuñoa','La Florida','San Joaquín','Independencia','Las Condes','Providencia','Macul','Estación Central','La Cisterna','Recoleta','Buin','Puente Alto','Vitacura','Maipú','Villarrica','Pucón','Concón'];
  const CONFIG={planes:[['Plan Prioridad','Publicación destacada, fotos profesionales, difusión en portales y redes, evaluación del arrendatario y contrato.'],['Plan Básico','Publicación del aviso y coordinación de visitas, sin costo para el dueño.'],['Administración','Cobro mensual, pago al propietario, mantenciones y reportes. Consulta las condiciones con nuestro equipo.']]};

  /* ---------- contexto de la página ---------- */
  function pagePropertyId(){
    const p=decodeURIComponent(location.pathname);
    if(!/\/propiedad\/|Ficha Propiedad/i.test(p))return '';
    const id=new URLSearchParams(location.search).get('id')||p.match(/rec[A-Za-z0-9]{14}(?=\/|$)/)?.[0]||'';
    return /^rec[A-Za-z0-9]{14}$/.test(id)?id:'';
  }
  function pageCtx(){
    const p=decodeURIComponent(location.pathname+location.search);
    const F=window.PROYECTO_FICHAS||{}, fs=window.FICHA_SLUG||new URLSearchParams(location.search).get('slug');
    if(fs&&F[fs]){const x=F[fs];return {type:'proyecto',id:fs,name:x.name,c:x.commune,uf:x.desdeUF,ent:x.entrega};}
    const direct=PROJ.find(x=>!x.parcela&&x.href.replace(/\/$/,'')===location.pathname.replace(/\/$/,''));if(direct)return {type:'proyecto',id:direct.id,name:direct.t,c:direct.c,uf:direct.uf,ent:direct.ent};
    const PP=window.PARCELA_PROYECTOS||{}, ps=window.PARCELA_SLUG;
    if(ps&&PP[ps]){const x=PP[ps];return {type:'parcela',id:ps,name:x.name,c:x.sector||'Villarrica',uf:x.desdeUF};}
    if(/parcela/i.test(p))return {type:'parcela',name:'Campo Alto Roble',c:'Villarrica',uf:2400};
    const propertyId=pagePropertyId(), property=byId(propertyId);
    if(propertyId)return {type:property?.op==='arriendo'?'ficha-arriendo':property?.op==='venta'?'ficha-venta':'ficha',id:propertyId,name:property?.t};
    if(/Ficha Propiedad/.test(p))return {type:'ficha'};
    if(/simulador|cuanto-puedo/i.test(p))return {type:'simulador'};
    if(/Quiero Arrendar|arrendar-mi|propietarios/i.test(p))return {type:'propietario'};
    if(/Administracion|administracion/.test(p))return {type:'admin'};
    if(/Se Corredor|se-corredor/.test(p))return {type:'corredor'};
    if(/arriendos/i.test(p))return {type:'arriendos'};
    if(/Proyectos en Venta|proyectos/.test(p))return {type:'proyectos'};
    if(/ventas/i.test(p))return {type:'ventas'};
    return {type:'home'};
  }
  // Section identity is independent from rental preferences and survives only on this page.
  function sectionFromPath(pathname,query=''){
    const p=norm(decodeURIComponent(pathname||'/')).replace(/\/+$/,'');
    if(/^(?:\/propiedad(?:\/|$)|\/ficha(?:$|[ -]))/.test(p))return 'ficha';
    if(/^\/parcelas?(?:[\/ -]|$)/.test(p))return 'parcelas';
    if(/^\/proyectos?(?:[\/ .-]|$)/.test(p)||(/^\/cotizacion\.html$/.test(p)&&new URLSearchParams(query).has('slug')))return 'proyectos';
    if(/^\/(?:comprar|ventas)(?:[\/ -]|$)/.test(p))return 'ventas';
    if(/^\/arriendos(?:[\/ -]|$)/.test(p))return 'arriendos';
    if(/^\/(?:propietarios|quiero arrendar|arrendar-mi)/.test(p))return 'propietario';
    if(/^\/administracion/.test(p))return 'admin';
    if(/^\/(?:corredores|se corredor|se-corredor)/.test(p))return 'corredor';
    if(/^\/(?:solicitud|formulario de arriendo)/.test(p))return 'solicitud';
    if(/^\/(?:simulador|cuanto-puedo)/.test(p))return 'simulador';
    return 'home';
  }
  let section=sectionFromPath(location.pathname,location.search);
  // Anonymous operational telemetry. No chat text, contact data, audio, or property addresses.
  const RENTAL_COMUNAS=["Santiago (Centro)","Cerrillos","Cerro Navia","Conchalí","El Bosque","Estación Central","Huechuraba","Independencia","La Cisterna","La Florida","La Granja","La Pintana","La Reina","Las Condes","Lo Barnechea","Lo Espejo","Lo Prado","Macul","Maipú","Ñuñoa","Pedro Aguirre Cerda","Peñalolén","Providencia","Pudahuel","Quilicura","Quinta Normal","Recoleta","Renca","San Joaquín","San Miguel","San Ramón","Vitacura","Puente Alto","Pirque","San José de Maipo","San Bernardo","Buin","Calera de Tango","Paine","Talagante","El Monte","Isla de Maipo","Padre Hurtado","Peñaflor","Melipilla","Alhué","Curacaví","María Pinto","San Pedro","Colina","Lampa","Tiltil"];
  const analyticsCommunes=[...RENTAL_COMUNAS,'Villarrica','Pucón','Concón','Temuco'];
  function canonicalCommune(value){
    const q=norm(value).replace(/\s*\(centro\)$/,'').replace(/^santiago centro$/,'santiago').trim();
    return analyticsCommunes.find(x=>norm(x).replace(/\s*\(centro\)$/,'')===q)||null;
  }
  let analyticsSession='',analyticsOpened=new Set();
  function analyticsId(){
    if(analyticsSession)return analyticsSession;
    try{analyticsSession=sessionStorage.getItem('cg-zumi-analytics-session')||crypto.randomUUID();sessionStorage.setItem('cg-zumi-analytics-session',analyticsSession);}catch{analyticsSession=globalThis.crypto?.randomUUID?.()||'';}
    return analyticsSession;
  }
  let liveControl={"greeting":"Hola, ¿cómo estás?","tone":"natural","voice":"marin","max_call_seconds":300,"calls_enabled":true,"analytics_enabled":true,"notes":{}}, controlAt=0,controlPending=null;
  function refreshControl(){
    if(controlPending)return controlPending;
    if(Date.now()-controlAt<15000)return Promise.resolve(liveControl);
    controlPending=fetch('/.netlify/functions/zumi-control',{cache:'no-cache',signal:AbortSignal.timeout(2500)}).then(r=>r.ok?r.json():null).then(c=>{
      if(c&&typeof c.greeting==='string'&&[120,180,300,420,600].includes(c.max_call_seconds)){
        liveControl={...liveControl,...c};controlAt=Date.now();
        const b=document.getElementById('zwCall');if(b)b.title=liveControl.calls_enabled?'Conversar por voz':'Llamadas temporalmente pausadas';
      }
      return liveControl;
    }).catch(()=>liveControl).finally(()=>{controlPending=null;});
    return controlPending;
  }
  void refreshControl();

  function metric(event,value=null,commune=null,channel=null){
    if(!liveControl.analytics_enabled)return;
    try{
      const id=analyticsId();if(!id)return;
      const payload={id:crypto.randomUUID(),session_id:id,event,section,channel:channel||(call?'voice':'text'),commune:canonicalCommune(commune),value:Number.isFinite(value)?Math.max(0,Math.min(300000,Math.round(value))):null};
      void fetch('/.netlify/functions/zumi-event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true,credentials:'same-origin'}).catch(()=>{});
    }catch{}
  }
  function metricOpen(){
    const key='cg-zumi-open:'+section;
    try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');}catch{if(analyticsOpened.has(key))return;}
    analyticsOpened.add(key);metric('conversation');
  }
  function metricSearch(f,count,channel){
    metric(count>0?'search':'search_empty',count,f.comuna||null,channel);
  }

  const specialist=()=>['parcelas','proyectos','propietario','admin','corredor','solicitud','simulador'].includes(section);
  function sectionFocus(){
    const p=decodeURIComponent(location.pathname).replace(/\/+$/,'');
    const slug=new URLSearchParams(location.search).get('slug')||p.split('/').pop();
    if(section==='parcelas')return PROJ.find(x=>x.parcela&&(x.id==='parcel:'+slug||x.id==='parcel:'+slug.replace(/^parcela-/,'').replace(/\.html$/,'')))?.id||'';
    if(section==='proyectos')return PROJ.find(x=>!x.parcela&&x.id===slug)?.id||'';
    return '';
  }
  const SECTION_UI={
    parcelas:{hello:'Te ayudo a conocer nuestras parcelas. ¿Buscas un terreno para vivir o invertir?',options:[['Ver proyectos de parcelas','listar parcelas'],['Precios y disponibilidad','precios y disponibilidad de parcelas'],['Crédito directo','cómo funciona el crédito directo'],['Ubicación y urbanización','ubicación y servicios de las parcelas'],['Coordinar visita','quiero coordinar una visita a una parcela']],url:'/parcelas'},
    proyectos:{hello:'Te ayudo a encontrar un proyecto nuevo. ¿Buscas primera vivienda o inversión?',options:[['Ver proyectos','listar proyectos'],['Buscar por comuna','buscar proyectos por comuna'],['Pie y financiamiento','cómo funciona el pie financiado'],['Cotizar proyecto','quiero cotizar un proyecto']],url:'/proyectos/'},
    propietario:{hello:'Te ayudo a arrendar tu propiedad. ¿Quieres conocer los planes o iniciar la publicación?',options:[['Comparar planes','comparar planes de arriendo para propietarios'],['Publicar mi propiedad','iniciar publicación'],['Cómo funciona','cómo funciona el servicio de arriendo']],url:'/propietarios'},
    admin:{hello:'Te ayudo con la administración de tu propiedad. ¿Quieres conocer los costos o qué incluye el servicio?',options:[['Tarifas de administración','cuánto cuesta administrar'],['Qué incluye','qué incluye administración'],['Ya tengo arrendatario','pueden administrar una propiedad ya arrendada'],['Solicitar administración','solicitar administración']],url:'/administracion'},
    corredor:{hello:'¿Te interesa sumarte a Corretaje Guzmán como corredor? Te explico cómo empezar.',options:[['Comparar planes','comparar planes gratis y premium'],['Cómo gano dinero','cómo gano dinero como corredor'],['Requisitos','qué necesito para ser corredor'],['Postular','quiero postular como corredor']],url:'/corredores'},
    solicitud:{hello:'Te ayudo con tu solicitud de arriendo. ¿Quieres conocer los requisitos o completar el formulario?',options:[['Cómo funciona','cómo funciona la solicitud de arriendo'],['Comisión','cuál es la comisión del arrendatario'],['Completar solicitud','completar solicitud de arriendo']],url:'/solicitud'},
    simulador:{hello:'Te ayudo a estimar cuánto podrías comprar. ¿Quieres simular tu capacidad o conocer cómo funciona el pie?',options:[['Simular capacidad','abrir simulador'],['Cómo se calcula','cómo se calcula mi capacidad de compra'],['Pie financiado','cómo funciona el pie financiado']],url:'/simulador-capacidad/'},
    ventas:{hello:'Te ayudo a encontrar una propiedad en venta. ¿En qué comuna buscas?',options:[['Buscar propiedades en venta','busco comprar'],['Proyectos nuevos','proyectos nuevos'],['Cuánto puedo comprar','cuanto puedo comprar']],url:'/comprar'}
  };
  function sectionRows(kind=section){
    return kind==='parcelas'?PROJ.filter(x=>x.parcela).concat(V.filter(x=>norm(x.type)==='parcela')):kind==='proyectos'?PROJ.filter(x=>!x.parcela):[];
  }
  // Quotes are completed only on the full web page, never inside an iframe.
  function projectQuote(id){return '/cotizacion.html?slug='+encodeURIComponent(id)+'&origen=zumi';}
  function quoteIntent(v){
    const t=norm(v).trim().replace(/^[¿¡]+/,'');
    if(/\b(?:no quiero|no deseo|no voy a|sin necesidad de)\s+cotiz/.test(t))return false;
    if(/^(?:como|que|cuanto|cual|donde)\b/.test(t))return false;
    return /\b(?:cotizar|cotizame|cotizalo|cotizemos|cotizaremos|cotizemos|cotiza)\b/.test(t)||/\b(?:quiero|necesito|deseo|solicitar|enviar|hacer|abrir|ir a|continuar con)\b.{0,40}\bcotizacion\b/.test(t);
  }
  function quoteProjectId(v,focus=''){
    const text=' '+norm(v).replace(/[^a-z0-9]+/g,' ')+' ';
    const names=PROJ.filter(p=>!p.parcela).map(p=>({id:p.id,name:norm(p.t).replace(/[^a-z0-9]+/g,' ').trim(),slug:norm(p.id).replace(/[^a-z0-9]+/g,' ').trim()}));
    const matches=names.filter(p=>text.includes(' '+p.name+' ')||text.includes(' '+p.slug+' '));
    if(matches.length===1)return matches[0].id;
    if(matches.length>1)return '';
    return names.some(p=>p.id===focus)?focus:'';
  }
  function showProjectQuote(id,offerOnly=false){
    const project=PROJ.find(p=>!p.parcela&&p.id===id);
    if(!project){
      add('¿Qué proyecto te gustaría cotizar? Elige uno de los proyectos disponibles.');
      chips(PROJ.filter(p=>!p.parcela).map(p=>({t:p.t,act:'projectquote',id:p.id})));
      return false;
    }
    const url=projectQuote(project.id);
    if(offerOnly){
      add('Te dejo el acceso al cotizador de <b>'+esc(project.t)+'</b> para que puedas completarlo cómodamente en la página completa.');
      chips([{t:'Cotizar '+project.t,act:'projectquote',id:project.id,cls:'pri'}]);
      return true;
    }
    S.flow=null;S.await=null;
    add('Vamos al cotizador de <b>'+esc(project.t)+'</b>. Ahí puedes elegir tu tipología y completar tus datos.');
    // Preserve the advisory conversation and close the overlay before navigating.
    metric('quote_open');close();
    if(location.pathname==='/cotizacion.html'&&new URLSearchParams(location.search).get('slug')===project.id)return true;
    location.assign(url);
    return true;
  }
  const PROJECT_TOPICS=[['Departamentos y precios','precios'],['Tipologías y planos','planos'],['Pie y formas de pago','financiamiento'],['Simular mi dividendo','dividendo'],['Fecha de entrega','entrega'],['Ubicación y conectividad','ubicacion'],['Equipamiento y áreas comunes','equipamiento'],['Comprar para invertir','inversion']];
  function projectActions(id=sectionFocus()){
    const p=PROJ.find(x=>!x.parcela&&x.id===id);if(!p)return;
    chips(PROJECT_TOPICS.map(([t,key])=>({t,q:'Información del proyecto '+key+' '+id})).concat([{t:'Cotizar '+p.t,act:'projectquote',id,cls:'pri'},{t:'Hablar con un ejecutivo',act:'sectioncontact'}]));
  }
  async function projectTopic(v){
    const match=String(v).match(/^Información del proyecto (\w+) ([\w-]+)$/);if(!match)return false;
    const [,topic,id]=match;const k=await knowledgeReady;const p=k?.proyectos?.find(x=>x.id===id);
    if(!p){add('No pude verificar la ficha del proyecto. Te puedo conectar con nuestro equipo.');sectionContact();return true;}
    const list=p.tipologiasConfirmadas?.length?p.tipologiasConfirmadas:(p.tipologias||[]);
    const uf=n=>Number(n).toLocaleString('es-CL')+' UF';
    const prices=list.map(x=>Number(x.desdeUF)).filter(x=>x>0);
    const price=prices.length?Math.min(...prices):p.desdeUF;
    const items=a=>(a||[]).map(x=>esc(typeof x==='string'?x:x.t||x.nombre||'')).filter(Boolean).join('<br>• ');
    const title='<b>'+esc(p.nombre)+'</b><br>';
    const missing='Dato no publicado; podemos confirmarlo con un ejecutivo.';
    if(topic==='precios'||topic==='planos'){
      add(title+(price?'Desde '+uf(price)+'. ':'')+'Estas son las tipologías publicadas. Precio y stock sujetos a confirmación.');
      list.forEach((x,i)=>{
        const detail=[x.planta,x.m2int?'Interior: '+x.m2int:'',x.m2tot?'Total: '+x.m2tot:'',x.terraza?'Terraza: '+x.terraza:'',x.orientacion?'Orientación: '+x.orientacion:'',x.desdeUF?uf(x.desdeUF):''].filter(Boolean).map(esc).join('<br>');
        const image=typeof x.plano==='string'&&/^\/assets\/[\w./%-]+$/.test(x.plano)?'<a href="'+esc(x.plano)+'" target="_blank" rel="noopener"><img loading="lazy" style="width:100%;max-height:210px;object-fit:contain" src="'+esc(x.plano)+'" alt="Plano"></a>':'';
        block('<div class="zw-m bot"><b>'+esc(x.nombre||'Tipología')+'</b><br>'+detail+(topic==='planos'?image:'')+'</div>');
      });
      if(!list.length)add(missing);
    }else if(topic==='entrega')add(title+'Entrega publicada: '+esc(p.entrega||missing)+'. La fecha exacta debe confirmarse.');
    else if(topic==='ubicacion')add(title+esc(p.direccion||p.comuna||missing)+(p.cerca?.length?'<br>• '+items(p.cerca):'')+(p.lead?'<br>'+esc(p.lead):''));
    else if(topic==='equipamiento')add(title+'<b>Terminaciones</b><br>'+ (p.caracteristicas?.length?'• '+items(p.caracteristicas):missing)+'<br><b>Áreas comunes</b><br>'+(p.comunes?.length?'• '+items(p.comunes):missing));
    else if(topic==='financiamiento')add(title+(p.reserva?'Reserva publicada: '+esc(p.reserva)+'<br>':'')+(p.subsidioTasa===true?'La ficha menciona subsidio de tasa, sujeto a condiciones.<br>':'')+'El pie, cuotas, descuentos y crédito deben confirmarse para la unidad elegida. ¿Cuánto tienes ahorrado para el pie?');
    else if(topic==='dividendo'){add(title+'Podemos estimar tu capacidad de compra según renta, ahorro y plazo. La simulación no es una aprobación bancaria.');chips([{t:'Abrir simulador',href:'/simulador-capacidad/',cls:'pri'}]);}
    else if(topic==='inversion')add(title+'Para evaluar la inversión conviene comparar precio, arriendo esperado, gastos, vacancia y financiamiento. '+(price?'Precio publicado desde '+uf(price)+'. ':'')+'No tenemos una rentabilidad garantizada. ¿Buscas renta mensual o plusvalía?');
    chips([{t:'Cotizar este proyecto',act:'projectquote',id,cls:'pri'},{t:'Ver otras características',q:'Información del proyecto equipamiento '+id},{t:'Hablar con un ejecutivo',act:'sectioncontact'}]);save();return true;
  }
  function sectionMenu(){
    const ui=SECTION_UI[section];if(!ui)return false;
    const focus=sectionRows().find(x=>x.id===sectionFocus());
    add(focus&&section==='proyectos'?'¡Hola! Estás conociendo <b>'+esc(focus.t)+'</b>. Te ayudo a elegir tu departamento, revisar planos, precios y financiamiento. ¿Qué te gustaría conocer?':focus?'Hola, estás viendo <b>'+esc(focus.t)+'</b>. ¿Quieres conocer precios, características o coordinar una visita?':esc(ui.hello));
    if(section==='proyectos'&&focus){projectActions(focus.id);}else chips(ui.options.map(([t,q])=>({t,q})).concat({t:'Otros servicios',act:'sectionhome'}));
    return true;
  }
  function sectionContact(){
    const ui=SECTION_UI[section];if(!ui)return;
    const subject=sectionRows().find(x=>x.id===sectionFocus());
    const message='Hola, vengo desde Zumi y quiero información sobre '+(subject?.t||ui.url.replaceAll('/',' ')||'el servicio')+'.';
    chips([{t:'Contactar por WhatsApp',href:'/.netlify/functions/property-whatsapp?text='+encodeURIComponent(message),blank:true,cls:'wa'},{t:'Ver sección',href:ui.url}]);
  }
  function sectionFormChips(){
    if(section==='propietario')return showOwnerForm();
    if(section==='solicitud')return showRentalForm();
    const ui=SECTION_UI[section];if(ui)chips([{t:section==='simulador'?'Abrir simulador':section==='corredor'?'Ir a postulación':section==='propietario'?'Publicar propiedad':section==='admin'?'Solicitar administración':'Completar solicitud',href:ui.url,cls:'pri'}]);
  }
  function explicitSectionSwitch(t){
    const q=norm(t);
    if(/^(?:volver al inicio|otros servicios|menu principal|empezar de nuevo)$/.test(q))return 'home';
    if(/\b(?:busco arriendo|quiero arrendar (?:un|una)|buscar arriendo)\b/.test(q))return 'arriendos';
    if(/\b(?:busco comprar|propiedades en venta|quiero comprar (?:una casa|un departamento))\b/.test(q))return 'ventas';
    if(/^(?:parcelas|proyectos de parcelas|busco parcelas)$/.test(q))return 'parcelas';
    if(/^(?:proyectos nuevos|ver proyectos nuevos)$/.test(q))return 'proyectos';
    if(/^(?:arrendar mi propiedad|publicar mi propiedad)$/.test(q))return 'propietario';
    if(/^(?:administracion de propiedades|quiero administrar mi propiedad)$/.test(q))return 'admin';
    if(/^(?:se corredor|quiero ser corredor)$/.test(q))return 'corredor';
    return '';
  }
  function switchSection(next){if(!next||next===section)return false;section=next;S.flow=null;S.await=null;S.sectionHist=[];if(S.open)metricOpen();if(next==='ventas')S.voiceOperation='buy';if(next==='arriendos')S.voiceOperation='rent';save();return true;}
  const OWNER_PLANS=['Plan Prioridad','Plan Básico','No estoy seguro','Quiero asesoría'];
  const OWNER_TYPES=['Departamento','Casa','Estudio','Oficina','Parcela','Otro'];
  function ownerPlan(value){const q=norm(value);return /prioridad/.test(q)?OWNER_PLANS[0]:/basico/.test(q)?OWNER_PLANS[1]:/asesor/.test(q)?OWNER_PLANS[3]:/seguro/.test(q)?OWNER_PLANS[2]:'';}
  function ownerIntent(value){const q=norm(value).trim();
    if(/^(?:comparar planes|conocer los planes|que plan me conviene|ver planes|diferencia entre (?:los )?planes)/.test(q))return 'plans';
    if(/^(?:iniciar publicacion|inscribir mi propiedad|publicar mi propiedad|completar formulario|quiero (?:inscribir|publicar|avanzar)|avanzar|quiero (?:el )?plan (?:prioridad|basico)|plan (?:prioridad|basico))/.test(q))return 'form';
    return '';
  }
  function showOwnerPlans(){
    switchSection('propietario');S.flow=null;S.await=null;
    if(call){call.viewer?.close();compactVoice();}
    add('Estos son nuestros dos planes para arrendar tu propiedad. Elige el que más te acomode y te ayudo a inscribirla.');
    block('<div class="zw-owner-plans"><a href="/assets/planes-propietarios-original.jpg" target="_blank" rel="noopener" aria-label="Ampliar comparación de planes"><img src="/assets/planes-propietarios-original.jpg" alt="Plan Prioridad: 50% de un mes de arriendo, solo al concretarlo. Plan Básico: 0% de comisión para el propietario."></a></div>');
    chips([{t:'Quiero Plan Prioridad',act:'ownerform',id:'prioridad',cls:'pri'},{t:'Quiero Plan Básico',act:'ownerform',id:'basico'},{t:'Inscribir mi propiedad',act:'ownerform'},{t:'Hablar con un ejecutivo',act:'sectioncontact'}]);
  }
  function showOwnerForm(preferred=''){
    switchSection('propietario');S.flow=null;S.await=null;
    if(call){call.viewer?.close();compactVoice();}
    const plan=ownerPlan(preferred);
    const current=msgs.querySelector('form[data-owner-form]');
    if(current){if(plan){for(const el of current.querySelectorAll('input[name=plan]'))el.checked=el.value===plan;}scrollMessageIntoView(current,'start');return;}
    const opts=(list,optional=false)=>'<option value="">'+(optional?'Selecciona si corresponde…':'Selecciona…')+'</option>'+list.map(x=>'<option value="'+esc(x[1])+'">'+esc(x[0])+'</option>').join('');
    const plans=OWNER_PLANS.map((name,i)=>'<label class="zw-owner-plan"><input type="radio" name="plan" value="'+esc(name)+'"'+(i===0?' required':'')+(name===plan?' checked':'')+'> '+esc(name)+'</label>').join('');
    add('Perfecto. Completa tus datos y los de tu propiedad aquí mismo. Nuestro equipo recibirá tu solicitud.');
    block('<form class="zw-owner-form" data-owner-form><strong>Inscribir mi propiedad</strong><small>Completa el formulario de Corretaje Guzmán. Los campos marcados como opcionales puedes dejarlos en blanco.</small><h4>Tus datos</h4><label>Nombre y apellido<input name="nombre" autocomplete="name" maxlength="100" required placeholder="Ej: Patricio Soto"></label><label>WhatsApp (+56)<input type="tel" name="whatsapp" autocomplete="tel" maxlength="20" required placeholder="9 1234 5678"></label><label>Correo electrónico<input type="email" name="email" autocomplete="email" maxlength="150" required placeholder="tucorreo@ejemplo.cl"></label><h4>Tu propiedad</h4><label>Tipo de propiedad<select name="tipo" required>'+opts(OWNER_TYPES.map(v=>[v,v]))+'</select></label><label>Comuna<input name="comuna" maxlength="100" required placeholder="Ej: Providencia"></label><label>Dirección (opcional)<input name="direccion" maxlength="200" placeholder="Calle y número"></label><div class="zw-owner-row"><label>Dormitorios<select name="dormitorios">'+opts([['Estudio','0'],['1','1'],['2','2'],['3','3'],['4 o más','4']],true)+'</select></label><label>Baños<select name="banos">'+opts([['1','1'],['2','2'],['3 o más','3']],true)+'</select></label></div><label>Valor de arriendo estimado (opcional)<input name="valor" inputmode="numeric" maxlength="14" placeholder="$450.000"></label><h4>Plan de interés</h4><div class="zw-owner-row">'+plans+'</div><label class="zw-owner-consent"><input type="checkbox" name="acepta" required> Autorizo a Corretaje Guzmán a contactarme para gestionar el arriendo de mi propiedad.</label><small>Consulta nuestra <a href="/politica-de-privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</small><button type="submit">Enviar e inscribir mi propiedad</button><div class="zw-owner-status" role="alert"></div></form>');
    const form=msgs.querySelector('form[data-owner-form]');requestAnimationFrame(()=>scrollMessageIntoView(form,'start','smooth'));
  }
  function ownerPhone(value){
    let d=String(value||'').replace(/\D/g,'');if(d.startsWith('56')&&d.length===11)d=d.slice(2);
    return /^9\d{8}$/.test(d)?'+56'+d:'';
  }
  function ownerPayload(values){
    const phone=ownerPhone(values.whatsapp);
    const nombre=String(values.nombre||'').trim(),email=String(values.email||'').trim(),comuna=String(values.comuna||'').trim();
    if(!nombre||!phone||!/^\S+@\S+\.\S+$/.test(email)||!comuna||!OWNER_TYPES.includes(values.tipo)||!OWNER_PLANS.includes(values.plan)||!values.acepta)throw Error('Revisa tus datos y acepta la autorización de contacto.');
    const result={nombre,whatsapp:phone,email,tipo:values.tipo,comuna,direccion:String(values.direccion||'').trim(),plan:values.plan,acepta:true,origen:'Zumi · Propietarios',etapa:'Formulario completo',fecha_envio:new Date().toISOString()};
    for(const k of ['dormitorios','banos'])if(values[k]!==''&&values[k]!=null)result[k]=Number(values[k]);
    const v=String(values.valor||'').replace(/\D/g,'');if(v)result.valor=Number(v);
    return result;
  }
  async function submitOwnerForm(form){
    if(!form.reportValidity()||form.dataset.submitting==='1')return;
    const status=form.querySelector('.zw-owner-status'),button=form.querySelector('button[type=submit]');
    let payload;
    try{payload=ownerPayload(Object.fromEntries(new FormData(form)));}catch(e){status.textContent=e.message;return;}
    status.textContent='';form.dataset.submitting='1';button.disabled=true;button.textContent='Enviando…';
    try{
      const r=await fetch('/api/lead-propietario',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(18000)});
      const j=await r.json().catch(()=>null);
      if(!r.ok||!j?.ok||!/^rec[A-Za-z0-9]{14}$/.test(j.id||''))throw Error('No se confirmó el registro.');
      metric('owner_sent');form.parentElement.remove();save();
      add('¡Listo! Recibimos tu solicitud de arriendo. Nuestro equipo se pondrá en contacto contigo para coordinar la publicación.');
      chips([{t:'Hablar con un ejecutivo',act:'sectioncontact'}]);pose('success',1600);
    }catch(e){
      status.textContent='No pude confirmar que tu solicitud se registró. Puedes reintentar sin volver a completar tus datos.';
      form.dataset.submitting='0';button.disabled=false;button.textContent='Reintentar envío';
    }
  }

  const RENTAL_OPTIONS={
    dormitorios:['Indiferente','1 dormitorio','2 dormitorios','3 dormitorios','4 o más'],
    estacionamiento:['Sí, obligatorio','Sí, idealmente','No necesito'],
    personas:['1 persona','2 personas','3 personas','4 personas','5 o más'],
    complementa:['Sí','No'],mascotas:['No','Sí, una','Sí, dos o más']
  };
  const rentalCta=()=>({t:'Completar solicitud de arriendo',act:'rentalform',cls:'pri'});
  function rentalIntent(v){
    const q=norm(v).trim().replace(/^[¿¡]+/,'');
    if(/^(?:como|cuanto|que|cual|donde)\b/.test(q)||/\b(?:no quiero|no deseo)\b/.test(q))return false;
    return /^(?:solicitud de arriendo|formulario de arriendo|completar solicitud de arriendo|avisenme|si avisenme)$/.test(q)||
      /\b(?:completar|llenar|enviar|hacer|iniciar|registrar|rellenar|quiero|solicitar)\b.{0,40}\b(?:solicitud de arriendo|formulario de arriendo|mi busqueda|mis datos para arrendar)\b/.test(q);
  }
  function rentalPayload(values){
    const nombre=String(values.nombre||'').trim(),email=String(values.email||'').trim(),phone=ownerPhone(values.whatsapp);
    const comunas=[...new Set((values.comunas||[]).filter(x=>RENTAL_COMUNAS.includes(x)))];
    const presupuesto=Number(String(values.presupuesto||'').replace(/\D/g,'')),renta=Number(String(values.renta||'').replace(/\D/g,''));
    if(!nombre||!phone||!/^\S+@\S+\.\S+$/.test(email)||!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(values.fecha_cambio||'')||!comunas.length||!Number.isSafeInteger(presupuesto)||presupuesto<=0||!Number.isSafeInteger(renta)||renta<=0||!values.acepta)throw Error('Revisa los datos obligatorios y acepta las condiciones.');
    for(const [k,opts] of Object.entries(RENTAL_OPTIONS))if(!opts.includes(values[k]))throw Error('Revisa el campo '+k+'.');
    const data={nombre,whatsapp:phone,email,fecha_cambio:values.fecha_cambio,comunas,presupuesto,dormitorios:values.dormitorios,estacionamiento:values.estacionamiento,renta,personas:values.personas,complementa:values.complementa,mascotas:values.mascotas,acepta:true,origen:'Zumi · Solicitud de arriendo',fecha_envio:new Date().toISOString()};
    if(values.complementa==='Sí'&&String(values.renta_complemento||'').trim())data.renta_complemento=Number(String(values.renta_complemento).replace(/\D/g,''));
    return data;
  }
  function rentalStep(form,n){
    n=Math.max(0,Math.min(3,n));form.dataset.step=String(n);
    form.querySelectorAll('[data-rental-step]').forEach((el,i)=>el.hidden=i!==n);
    form.querySelector('[data-rental-progress]').textContent='Paso '+(n+1)+' de 4';
    form.querySelector('[data-rental-prev]').hidden=n===0;
    form.querySelector('[data-rental-next]').hidden=n===3;
    form.querySelector('[type=submit]').hidden=n!==3;
    form.querySelector('.zw-owner-status').textContent='';
    scrollMessageIntoView(form,'start','smooth');
  }
  function rentalValues(form){const fd=new FormData(form);return {...Object.fromEntries(fd),comunas:fd.getAll('comunas')};}
  function validateRentalStep(form,n){
    const panel=form.querySelector('[data-rental-step="'+n+'"]');
    for(const el of panel.querySelectorAll('input,select')){
      if(!el.checkValidity()){el.reportValidity();return 'Revisa los campos de este paso.';}
    }
    if(n===0&&!ownerPhone(form.elements.whatsapp.value))return 'Ingresa un celular chileno válido (9 dígitos, comenzando por 9).';
    if(n===1&&!rentalValues(form).comunas.length)return 'Selecciona al menos una comuna.';
    if(n===1&&!(Number(form.elements.presupuesto.value.replace(/\D/g,''))>0))return 'Ingresa tu presupuesto mensual.';
    if(n===2&&!(Number(form.elements.renta.value.replace(/\D/g,''))>0))return 'Ingresa tu renta líquida mensual.';
    return '';
  }
  function showRentalForm(){
    S.flow=null;S.await=null;switchSection('solicitud');
    if(call){call.viewer?.close();compactVoice();}
    const existing=msgs.querySelector('form[data-rental-form]');
    if(existing){scrollMessageIntoView(existing,'start');return;}
    const prefs=S.voiceOperation==='buy'?{}:S.prefs||{},pc=canonicalCommune(prefs.comuna);
    const select=(key,label,initial='')=>'<label>'+esc(label)+'<select name="'+key+'" required><option value="">Selecciona…</option>'+RENTAL_OPTIONS[key].map(x=>'<option'+(x===initial?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>';
    const dorm=Number(prefs.dorm);
    const initialDorm=dorm>=4?'4 o más':dorm===1?'1 dormitorio':dorm===2||dorm===3?dorm+' dormitorios':'';
    add('Te ayudo a registrar tu búsqueda aquí mismo. Nuestro equipo podrá contactarte si encuentra una propiedad que se ajuste a lo que necesitas.');
    block('<form class="zw-owner-form zw-rental-form" data-rental-form data-step="0" novalidate><strong>Solicitud de arriendo</strong><div class="zw-rental-progress" data-rental-progress>Paso 1 de 4</div>'+
      '<fieldset data-rental-step="0"><h4>Tus datos y fecha de cambio</h4><label>Nombre y apellido<input name="nombre" autocomplete="name" maxlength="100" required placeholder="Ej: María González"></label><label>WhatsApp (+56)<input name="whatsapp" type="tel" autocomplete="tel" maxlength="20" required placeholder="9 1234 5678"></label><label>Correo electrónico<input name="email" type="email" autocomplete="email" maxlength="150" required placeholder="tucorreo@ejemplo.cl"></label><label>¿Cuándo te gustaría cambiarte?<input name="fecha_cambio" type="month" required></label></fieldset>'+
      '<fieldset data-rental-step="1" hidden><h4>Tu próximo arriendo</h4><details class="zw-rental-communes"><summary>Comunas de interés <span data-commune-count>'+(pc&&RENTAL_COMUNAS.includes(pc)?'1 seleccionada':'Seleccionar')+'</span></summary><input type="search" data-rental-filter placeholder="Buscar comuna" aria-label="Buscar comuna"><div class="zw-rental-options">'+RENTAL_COMUNAS.map(x=>'<label class="zw-owner-consent" data-commune="'+esc(norm(x))+'"><input type="checkbox" name="comunas" value="'+esc(x)+'"'+(x===pc?' checked':'')+'> '+esc(x)+'</label>').join('')+'</div></details><label>Presupuesto de arriendo mensual (sin gastos comunes)<input name="presupuesto" inputmode="numeric" maxlength="14" required placeholder="$450.000" value="'+esc(prefs.budget?nf.format(prefs.budget):'')+'"></label>'+select('dormitorios','Dormitorios',initialDorm)+select('estacionamiento','¿Necesitas estacionamiento?',prefs.est?'Sí, obligatorio':'')+'</fieldset>'+
      '<fieldset data-rental-step="2" hidden><h4>Tu hogar e ingresos</h4><label>Renta líquida mensual<input name="renta" inputmode="numeric" maxlength="14" required placeholder="$1.350.000"></label>'+select('personas','¿Cuántas personas vivirán?')+select('complementa','¿Complementarás renta?')+'<label data-rental-complement hidden>Renta complemento (opcional)<input name="renta_complemento" inputmode="numeric" maxlength="14" placeholder="$800.000"></label>'+select('mascotas','¿Tienes mascotas?')+'</fieldset>'+
      '<fieldset data-rental-step="3" hidden><h4>Condiciones del servicio</h4><small>Corretaje Guzmán actúa como intermediario. Si presentamos una propiedad que se ajuste a tus necesidades y se concreta el arriendo, pagarás una <b>comisión del 50% de un mes de arriendo más IVA</b>. Enviar esta solicitud no garantiza disponibilidad inmediata, aprobación, reserva ni adjudicación; depende de la disponibilidad, evaluación de antecedentes y aceptación del propietario. Te contactaremos si contamos con una propiedad acorde a tu búsqueda, presupuesto y fecha estimada de cambio.</small><label class="zw-owner-consent"><input name="acepta" type="checkbox" required> Sí, entiendo y acepto las condiciones del servicio de Corretaje Guzmán.</label><small>Tus datos se enviarán al mismo registro de solicitudes de arriendo de la web. <a href="/solicitud" target="_blank" rel="noopener">Ver condiciones originales</a>.</small></fieldset>'+
      '<div class="zw-rental-nav"><button type="button" data-rental-prev hidden>Volver</button><button type="button" data-rental-next>Continuar</button><button type="submit" hidden>Enviar solicitud de arriendo</button></div><div class="zw-owner-status" role="alert"></div></form>');
    metric('rental_open');
    const form=msgs.querySelector('form[data-rental-form]');requestAnimationFrame(()=>scrollMessageIntoView(form,'start','smooth'));
  }
  async function submitRentalForm(form){
    if(form.dataset.submitting==='1')return;
    const current=Number(form.dataset.step)||0;
    if(current<3){const err=validateRentalStep(form,current);if(err)form.querySelector('.zw-owner-status').textContent=err;else rentalStep(form,current+1);return;}
    const status=form.querySelector('.zw-owner-status'),button=form.querySelector('[type=submit]');
    for(let i=0;i<4;i++){
      // Reveal and validate each step; a failed one remains on screen.
      rentalStep(form,i);const err=validateRentalStep(form,i);if(err){status.textContent=err;return;}
    }
    let data;try{data=rentalPayload(rentalValues(form));}catch(e){status.textContent=e.message;return;}
    form.dataset.submitting='1';button.disabled=true;button.textContent='Enviando…';
    try{
      const r=await fetch('/api/lead-arriendo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)});
      const j=await r.json().catch(()=>null);
      if(!r.ok||!j?.ok||!/^rec[A-Za-z0-9]{14}$/.test(j.id||''))throw Error('Registro no confirmado');
      metric('rental_sent',null,data.comunas[0]);form.parentElement.remove();
      add('¡Listo! Registramos tu solicitud de arriendo. Nuestro equipo podrá contactarte si cuenta con una propiedad que se ajuste a tus necesidades. No se ha reservado ninguna propiedad.');
      chips([{t:'Seguir buscando',q:'busco arriendo'},{t:'Hablar con un ejecutivo',act:'human'}]);save();
    }catch{form.dataset.submitting='0';button.disabled=false;button.textContent='Reintentar envío';status.textContent='No pudimos confirmar el registro. Reintenta sin volver a llenar tus datos.';}
  }

  async function askSpecial(v){
    if(rentalIntent(v))return showRentalForm();
    if(await projectTopic(v))return;
    const q=norm(v);
    if(/^(?:listar parcelas|listar proyectos)$/.test(q)){
      await ensureCatalog();const rows=sectionRows();
      return bot(rows.length?'Estas son las opciones publicadas actualmente.':'Por ahora no encontré proyectos publicados.',()=>{if(rows.length)showCards(rows);sectionContact();});
    }
    if(section==='propietario'){
      const intent=ownerIntent(v);if(intent==='plans')return showOwnerPlans();if(intent==='form')return showOwnerForm(v);
    }
    if(/^(?:solicitar administracion|quiero postular como corredor|completar solicitud de arriendo|abrir simulador)$/.test(q))return bot('Te dejo el acceso directo para que puedas continuar.',sectionFormChips);
    if(section==='proyectos'&&quoteIntent(v))return showProjectQuote(quoteProjectId(v,sectionFocus()));
    if(/^(?:coordinar visita|quiero coordinar una visita a una parcela|quiero cotizar un proyecto|hablar con un ejecutivo)$/.test(q))return bot('Te conecto con nuestro equipo para confirmar los detalles.',sectionContact);
    return askAI(v,section);
  }

  /* ---------- calculadora de compra (supuestos referenciales) ---------- */
  const CALC={div:0.25,anios:25,tasa:0.045,fin:0.80,uf:39500};
  function parseMoney(t){
    const s=norm(t).replace(/\$/g,'');let m;
    const out={};
    const grab=(re)=>{const mm=s.match(re);if(!mm)return null;let v=mm[1].replace(/\./g,'').replace(',','.');v=parseFloat(v);
      const u=mm[2]||'';if(/mill|palo|m\b/.test(u))v*=1e6;else if(/luca|mil|k\b/.test(u))v*=1e3;else if(v<10000)v*=(v<100?1e6:1e3);return Math.round(v);};
    const rr=/(?:gano|ganamos|ganan|renta|sueldo|ingreso|liquido|recibo|sumamos)[^0-9]{0,20}([0-9][0-9.,]*)\s*(millones?|millon|palos?|lucas?|mil|k)?/;
    const pr=/pie[^0-9]{0,15}([0-9][0-9.,]*)\s*(millones?|millon|palos?|lucas?|mil|k)?/;
    out.renta=grab(rr);out.pie=grab(pr)||grab(/([0-9][0-9.,]*)\s*(millones?|millon|palos?|lucas?|mil|k)?\s*(?:de|en|para el)?\s*pie/);
    if(!out.renta&&!out.pie){const mm=s.match(/([0-9][0-9.,]*)\s*(millones?|millon|palos?|lucas?|mil|k)?/);if(mm)out.solo=grab(/([0-9][0-9.,]*)\s*(millones?|millon|palos?|lucas?|mil|k)?/);}
    out.comp=/complement|con mi (pareja|esposa|marido|polola|pololo)|entre los dos|sumamos/.test(s);
    return out;
  }
  function capacidad(renta){
    const r=Math.pow(1+CALC.tasa,1/12)-1,n=CALC.anios*12,div=renta*CALC.div;
    const credCLP=div*(1-Math.pow(1+r,-n))/r, credUF=credCLP/CALC.uf;
    return {div,credUF,precioUF:credUF/CALC.fin,pieUF:credUF/CALC.fin*(1-CALC.fin)};
  }
  function allProjects(){return PROJ.filter(x=>!x.parcela);}
  function calcResult(renta,pie){
    const c=capacidad(renta), ufN=v=>'UF '+nf.format(Math.round(v));
    const fits=allProjects().filter(p=>p.uf<=c.precioUF).sort((a,b)=>b.uf-a.uf);
    fits.forEach(p=>{if(!PROJ.find(q=>q.id===p.id))PROJ.push(p);});
    S.calc={renta,pie,precioUF:Math.round(c.precioUF)};S.await=null;save();
    let pieTx='';
    if(pie){const pu=pie/CALC.uf;pieTx=pu>=c.pieUF?'<br>✓ Tu pie de <b>'+money(pie)+'</b> alcanza para el 20% requerido.':'<br>Tu pie de <b>'+money(pie)+'</b> cubre parte del 20%. Varios proyectos ofrecen <b>pie en cuotas</b> para completarlo.';}
    const html='Con una renta de <b>'+money(renta)+'</b>, podrías acceder a una propiedad de hasta <b>'+ufN(c.precioUF)+'</b> aprox.<div class="zw-calc"><div><small>Dividendo máx.</small><b>'+money(c.div)+'</b></div><div><small>Crédito aprox.</small><b>'+ufN(c.credUF)+'</b></div><div><small>Pie (20%)</small><b>'+ufN(c.pieUF)+'</b></div></div>'+pieTx+'<br><span class="zw-ref">Referencial</span><span class="zw-note">Estimación referencial (25 años, tasa 4,5%, 80% de financiamiento). La evaluación final la hace el banco.</span>';
    bot(html,()=>{
      if(fits.length){bot('Estos proyectos calzan con tu capacidad:',()=>{showCards(fits.slice(0,4));chips([{t:'Ver todos los proyectos',href:PAGES.proyectos},'Complemento renta',{t:'Hablar con un ejecutivo',act:'human'}]);},500);}
      else bot('Con esa renta aún no calza ningún proyecto, pero si <b>complementas renta</b> con otra persona tu capacidad aumenta bastante.',()=>chips(['Complemento renta','Ver arriendos',{t:'Hablar con un ejecutivo',act:'human'}]),500);
    },700);
  }
  function startCalc(o){
    if(o&&o.renta)return calcResult(o.renta,o.pie);
    S.await='calc';save();
    bot('¡Te calculo cuánto puedes comprar! 🏡 ¿Cuál es tu <b>renta líquida mensual</b>? Si tienes pie, dímelo también (ej: <i>gano 1.500.000 y tengo 5 millones de pie</i>).',()=>chips(['$1.000.000','$1.500.000','$2.000.000','$3.000.000']));
  }

  /* ---------- estado persistente ---------- */
  let S;
  try{S=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){S=null;}
  if(!S) S={html:'',prefs:{},flow:null,last:[],favs:[],sound:true,open:false,hidden:false,started:false};
  const KN={comuna:v=>communeKey(v)==='santiago'?'Santiago Centro':v,budget:v=>'Hasta '+money(v),uf:v=>'Hasta UF '+nf.format(v),dorm:v=>v+' dorm',banos:v=>v+(v===1?' baño':' baños'),est:()=>'Con estacionamiento',pets:()=>'Con mascota',tipo:v=>v,bodega:()=>'Con bodega',amob:()=>'Amoblado'};
  function renderKnow(){
    const el=document.getElementById('zwKnow');if(!el)return;
    const p=section==='proyectos'&&sectionFocus()?{}:(S.prefs||{}),items=Object.keys(KN).filter(k=>p[k]!=null&&p[k]!==false&&p[k]!=='').map(k=>[k,KN[k](p[k])]);
    if(!(section==='proyectos'&&sectionFocus())&&S.calc&&S.calc.renta)items.push(['calc','Renta '+money(S.calc.renta)]);
    el.innerHTML=items.length?'<span class="lb">Lo que sé de ti</span>'+(S.voiceOperation?'<span class="kc" style="cursor:default">'+(S.voiceOperation==='buy'?'Compra':'Arriendo')+'</span>':'')+items.map(([k,t])=>'<button class="kc" data-k="'+k+'" title="Quitar">'+esc(t)+'<i>×</i></button>').join(''):'';
    el.classList.toggle('on',!!items.length);
  }
  const save=()=>{renderKnow();try{S.html=msgs?msgs.innerHTML:S.html;localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};

  /* ---------- estilos ---------- */
  const css=`
#zumi-root{--zv:#7c3aed;--zvd:#6b27d6;--zvdd:#4c1d95;--zt:#f2ecfe;--zk:#16121f;--zk2:#5a5370;--zk3:#958fab;--zl:#ece6f6;font-family:'Hanken Grotesk',system-ui,sans-serif;position:fixed;right:20px;bottom:20px;z-index:2147483000;-webkit-font-smoothing:antialiased;transition:bottom .3s}
#zumi-root *{box-sizing:border-box}
:where(#zumi-root button){font-family:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}
#zumi-root a{text-decoration:none}
.zw-dock{display:flex;align-items:flex-end;gap:10px}
.zw-bubble{position:relative;background:#fff;border:1px solid var(--zl);border-radius:16px 16px 4px 16px;padding:12px 14px 13px 16px;box-shadow:0 12px 34px rgba(76,29,149,.16);max-width:224px;animation:zIn .45s cubic-bezier(.2,.8,.2,1) both}
.zw-bubble b{display:block;font-family:'Sora',sans-serif;font-size:14px;color:var(--zk)}
.zw-bubble span{display:block;font-size:12.5px;color:var(--zk2);margin-top:2px}
.zw-cta{margin-top:9px;display:inline-flex;align-items:center;gap:7px;background:var(--zv);color:#fff;font-weight:700;font-size:13px;padding:8px 13px;border-radius:50px;box-shadow:0 6px 16px rgba(124,58,237,.35)}
.zw-cta:hover{background:var(--zvd)}
.zw-x{position:absolute;top:-9px;left:-9px;width:24px;height:24px;border-radius:50%;background:#fff;border:1px solid var(--zl);display:grid;place-items:center;color:var(--zk3);box-shadow:0 3px 8px rgba(0,0,0,.08)}
.zw-x:hover{color:var(--zk)}
#zumi-root.open .zw-bubble{display:none}
#zumi-root .zw-dock{display:none}
#zumi-root.home-mascot:not(.open) .zw-dock{display:flex}
#zumi-root.open .zw-dock{display:none}
#zumi-root .zw-peek{position:absolute;right:0;bottom:0;width:58px;height:58px;border-radius:50%;background:var(--zv);color:#fff;display:grid;place-items:center;box-shadow:0 10px 24px rgba(124,58,237,.4);padding:0;transition:transform .2s}
#zumi-root .zw-peek:hover{transform:scale(1.04)}
#zumi-root .zw-peek:focus-visible{outline:3px solid #c4b5fd;outline-offset:3px}
#zumi-root.open .zw-peek,#zumi-root.home-mascot .zw-peek{display:none}
#zumi-root .zw-cards[hidden]{display:none}
/* personaje */
.zw-char{position:relative;width:100px;height:119px;flex:none}
.zw-z{position:absolute;inset:0}
.zw-z img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
.zw-z .zb{filter:drop-shadow(0 10px 16px rgba(76,29,149,.26))}
.zw-z .za{transform-origin:81.7% 48.6%;transition:transform .5s cubic-bezier(.3,.8,.3,1)}
.zw-z .lid{position:absolute;width:6.6%;height:5.6%;border-radius:50%;background:rgb(245,219,218);transform:translate(-50%,-50%) scaleY(0);animation:zLid 5.2s infinite}
.zw-z .lid.l{left:36.7%;top:23.9%}.zw-z .lid.r{left:59.8%;top:21.9%;animation-delay:.02s}
#zumi-root[data-zs=idle] .za{animation:zSway 4.2s ease-in-out infinite}
#zumi-root[data-zs=greet] .za{animation:zHi .6s ease-in-out 4}
#zumi-root[data-zs=greet] .zw-body{animation:zGreetB 2.4s ease-in-out}
#zumi-root[data-zs=point] .za{transform:rotate(-26deg)}
#zumi-root[data-zs=point] .zw-body{transform:rotate(-3deg)}
#zumi-root[data-zs=listen] .zw-body{transform:rotate(-6deg) translateY(1px)}
#zumi-root[data-zs=listen] .za{transform:rotate(-8deg)}
#zumi-root[data-zs=speak] .zw-body{animation:zTalkB .55s ease-in-out infinite}
#zumi-root[data-zs=speak] .za{animation:zSway 1.1s ease-in-out infinite}
#zumi-root[data-zs=success] .za{animation:zHi .35s ease-in-out 5}
#zumi-root[data-zs=success] .zw-body{animation:zHop .55s ease-in-out 2}
#zumi-root[data-zs=wait] .za{transform:rotate(-3deg)}
.zw-mini{overflow:hidden;background:radial-gradient(circle at 50% 30%,#fff,#efe7ff)!important;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)!important}
.zw-mini::before,.zw-mini::after{display:none}
.zw-mini img{width:100%;height:100%;object-fit:cover;object-position:50% 6%;transform:scale(1.55) translateY(14%);border-radius:0}
.zw-hit{position:absolute;left:18px;right:18px;top:10px;bottom:14px;border-radius:40%;cursor:pointer;z-index:4}
.zw-char .glow{position:absolute;left:50%;bottom:2px;width:70px;height:14px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(76,29,149,.32),transparent);border-radius:50%;animation:zShadow 3.2s ease-in-out infinite}
.zw-body{position:absolute;inset:0;animation:zBreathe 3.4s ease-in-out infinite;transform-origin:50% 100%;transition:transform .5s}
.zw-body>img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(76,29,149,.28))}
.zw-ph{position:absolute;left:12px;right:12px;bottom:10px;top:8px;border-radius:46% 46% 42% 42%;background:radial-gradient(circle at 34% 28%,#d8c8ff 0,#a881f7 34%,#7c3aed 70%,#5b21b6 100%);box-shadow:inset -6px -10px 18px rgba(46,16,101,.45),inset 6px 8px 14px rgba(255,255,255,.35),0 12px 22px rgba(76,29,149,.32)}
.zw-ph::before,.zw-ph::after{content:"";position:absolute;top:-6px;width:22px;height:26px;border-radius:50% 50% 40% 40%;background:#8b5cf6;box-shadow:inset -3px -4px 6px rgba(46,16,101,.35)}
.zw-ph::before{left:8px;transform:rotate(-14deg)}.zw-ph::after{right:8px;transform:rotate(14deg)}
.zw-eye{position:absolute;top:36%;width:11px;height:14px;border-radius:50%;background:#1b1030;animation:zBlink 5.5s infinite;transition:transform .3s}
.zw-eye::after{content:"";position:absolute;top:2px;left:2px;width:4px;height:4px;border-radius:50%;background:#fff}
.zw-eye.l{left:28%}.zw-eye.r{right:28%}
.zw-cheek{position:absolute;top:53%;width:12px;height:6px;border-radius:50%;background:rgba(255,160,200,.55)}
.zw-cheek.l{left:17%}.zw-cheek.r{right:17%}
.zw-mouth{position:absolute;top:56%;left:50%;width:14px;height:7px;transform:translateX(-50%);border-bottom:2.5px solid #1b1030;border-radius:0 0 12px 12px;transition:all .25s}
.zw-arm{position:absolute;top:50%;width:19px;height:34px;border-radius:11px;background:linear-gradient(180deg,#9b6cf8,#7c3aed);box-shadow:inset -3px -4px 6px rgba(46,16,101,.35);transform-origin:50% 12%;transition:transform .55s cubic-bezier(.3,.8,.3,1);z-index:3}
.zw-arm.l{left:7px}.zw-arm.r{right:7px}
/* estados */
#zumi-root[data-zs=idle] .zw-arm.l{transform:rotate(-78deg) translate(8px,2px)}
#zumi-root[data-zs=idle] .zw-arm.r{transform:rotate(78deg) translate(-8px,6px)}
#zumi-root[data-zs=greet] .zw-arm.l{animation:zWave 1.1s ease-in-out 2}
#zumi-root[data-zs=greet] .zw-mouth{height:9px;width:16px;border-bottom-width:3px}
#zumi-root[data-zs=point] .zw-arm.l{transform:rotate(112deg)}
#zumi-root[data-zs=point] .zw-eye{transform:translateX(-2px)}
#zumi-root[data-zs=listen] .zw-arm.r{transform:rotate(-158deg) translate(2px,4px)}
#zumi-root[data-zs=listen] .zw-body{transform:rotate(-6deg)}
#zumi-root[data-zs=listen] .zw-mouth{width:9px;height:9px;border:2.5px solid #1b1030;border-radius:50%}
#zumi-root[data-zs=speak] .zw-arm.l{animation:zTalkL 1.4s ease-in-out infinite}
#zumi-root[data-zs=speak] .zw-arm.r{animation:zTalkR 1.4s ease-in-out infinite}
#zumi-root[data-zs=speak] .zw-mouth{animation:zMouth .32s ease-in-out infinite}
#zumi-root[data-zs=success] .zw-arm.l{transform:rotate(150deg)}
#zumi-root[data-zs=success] .zw-arm.r{transform:rotate(-150deg)}
#zumi-root[data-zs=success] .zw-body{animation:zHop .6s ease-in-out 2}
#zumi-root[data-zs=success] .zw-mouth{width:18px;height:10px;border-bottom-width:3px}
#zumi-root[data-zs=wait] .zw-arm.l{transform:rotate(-12deg)}
#zumi-root[data-zs=wait] .zw-arm.r{transform:rotate(12deg)}
/* panel */
.zw-panel{position:absolute;right:0;bottom:0;width:384px;height:min(660px,calc(100dvh - 40px));background:#fff;border-radius:22px;box-shadow:0 30px 80px rgba(20,15,30,.28);display:flex;flex-direction:column;overflow:hidden;transform-origin:100% 100%;transform:translateY(28px) scale(.97);opacity:0;pointer-events:none;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s}
#zumi-root.open .zw-panel{transform:none;opacity:1;pointer-events:auto}
.zw-head{position:relative;background:linear-gradient(135deg,#1d1238 0%,#4c1d95 55%,#7c3aed 100%);color:#fff;padding:14px 12px 15px 16px;display:flex;align-items:center;gap:10px;flex:none}
.zw-head::after{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:22px 22px;-webkit-mask-image:linear-gradient(200deg,#000,transparent 70%);mask-image:linear-gradient(200deg,#000,transparent 70%);pointer-events:none}
.zw-mini{position:relative;width:40px;height:40px;flex:none;border-radius:50%;background:radial-gradient(circle at 34% 28%,#d8c8ff,#8b5cf6 60%,#5b21b6);box-shadow:inset -3px -5px 8px rgba(46,16,101,.45)}
.zw-mini::before,.zw-mini::after{content:"";position:absolute;top:15px;width:5px;height:7px;border-radius:50%;background:#1b1030}
.zw-mini::before{left:12px}.zw-mini::after{right:12px}
.zw-mini img{width:100%;height:100%;object-fit:contain;border-radius:50%}
.zw-hd{flex:1;min-width:0;position:relative;z-index:1}
.zw-hd b{display:block;font-family:'Sora',sans-serif;font-size:15.5px}
.zw-hd span{display:flex;align-items:flex-start;gap:6px;font-size:11.5px;line-height:1.3;opacity:.85}
.zw-hd span i{flex:none;margin-top:3px}
.zw-hd span i{width:7px;height:7px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 3px rgba(74,222,128,.25)}
.zw-hb{position:relative;z-index:1;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.12);color:#fff}
.zw-hb:hover{background:rgba(255,255,255,.22)}
.zw-menu{position:absolute;top:56px;right:10px;z-index:6;background:#fff;border-radius:14px;box-shadow:0 18px 44px rgba(20,15,30,.22);padding:6px;width:210px;display:none}
.zw-menu.on{display:block}
.zw-menu button{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border-radius:9px;font-size:13.5px;font-weight:600;color:var(--zk);text-align:left}
.zw-menu button:hover{background:#f6f4fa}
.zw-msgs{flex:1;overflow-y:auto;padding:16px 14px 10px;background:#faf9fd;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.zw-m{max-width:88%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.48;color:var(--zk);animation:zIn .35s cubic-bezier(.2,.8,.2,1) both}
.zw-m.bot{background:#fff;border:1px solid var(--zl);border-bottom-left-radius:5px}
.zw-m.me{background:var(--zv);color:#fff;margin-left:auto;border-bottom-right-radius:5px}
.zw-m.sys{align-self:center;background:none;color:var(--zk3);font-size:12px;padding:2px}
.zw-typing{display:flex;gap:4px;padding:12px 14px;background:#fff;border:1px solid var(--zl);border-radius:16px;border-bottom-left-radius:5px;width:max-content}
.zw-typing i{width:7px;height:7px;border-radius:50%;background:#b9a7e8;animation:zDot 1.1s infinite}
.zw-typing i:nth-child(2){animation-delay:.15s}.zw-typing i:nth-child(3){animation-delay:.3s}
.zw-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.zw-acts .zw-act:last-child:nth-child(odd){grid-column:1/-1}
#zumi-root.kb #zwKnow,#zumi-root.kb .zw-legal{display:none!important}
#zumi-root.kb .zw-head{padding-top:8px;padding-bottom:8px}
.zw-act{display:flex;flex-direction:column;gap:7px;text-align:left;background:#fff;border:1px solid var(--zl);border-radius:14px;padding:12px;font-weight:700;font-size:13px;color:var(--zk);transition:border-color .15s,transform .15s,box-shadow .15s}
.zw-act:hover{border-color:#cdbcf3;transform:translateY(-2px);box-shadow:0 8px 20px rgba(76,29,149,.1)}
.zw-act .ic{width:32px;height:32px;border-radius:10px;background:var(--zt);color:var(--zvd);display:grid;place-items:center}
.zw-act small{font-weight:500;font-size:11.5px;color:var(--zk3);margin-top:-3px}
.zw-chips{display:flex;gap:6px;flex-wrap:wrap}
.zw-chips button,.zw-chips a{border:1px solid var(--zl);background:#fff;border-radius:50px;padding:7px 12px;font-size:12.5px;font-weight:600;color:var(--zk2);display:inline-flex;align-items:center;gap:6px}
.zw-chips button:hover,.zw-chips a:hover{border-color:var(--zv);color:var(--zvd)}
.zw-chips .pri{background:var(--zv);border-color:var(--zv);color:#fff}
.zw-chips .pri:hover{background:var(--zvd);color:#fff}
.zw-chips .wa{background:#1faf54;border-color:#1faf54;color:#fff}
.zw-cards{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 6px;margin:0 -2px;scrollbar-width:none}
.zw-cards::-webkit-scrollbar{display:none}
.zw-card{flex:0 0 232px;scroll-snap-align:start;background:#fff;border:1px solid var(--zl);border-radius:14px;overflow:hidden}
.zw-card .im{height:120px;background:linear-gradient(135deg,#efe9fb,#e3d8fb) center/cover no-repeat;position:relative}
.zw-card .im .tag{position:absolute;left:8px;top:8px;background:#fff;color:var(--zvdd);font-size:10.5px;font-weight:800;padding:4px 8px;border-radius:50px}
.zw-card .im .tag.g{color:#1f8a5b}
.zw-card .fav{position:absolute;right:8px;top:8px;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.95);display:grid;place-items:center;color:var(--zk3)}
.zw-card .fav.on{color:#e11d48}
.zw-card .bd{padding:10px 11px 11px}
.zw-card .pr{font-family:'Sora',sans-serif;font-weight:700;font-size:15.5px;color:var(--zk)}
.zw-card .pr small{font-family:'Hanken Grotesk',sans-serif;font-size:11px;font-weight:600;color:var(--zk3)}
.zw-card .ti{font-size:12.5px;font-weight:600;color:var(--zk);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zw-card .ad{font-size:11.5px;color:var(--zk3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zw-card .sp{display:flex;gap:8px;font-size:11.5px;color:var(--zk2);margin-top:5px;flex-wrap:wrap}
.zw-card .gc{font-size:11px;color:var(--zk3);margin-top:3px}
.zw-card .bt{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px}
.zw-card .bt a,.zw-card .bt button{text-align:center;font-weight:700;font-size:11.5px;padding:8px 4px;border-radius:9px}
.zw-card .bt>*:first-child{background:var(--zt);color:var(--zvdd)}
.zw-card .bt>*:last-child{background:var(--zv);color:#fff}
.zw-sum{background:#fff;border:1px solid var(--zl);border-radius:14px;padding:4px 14px}
.zw-sum div{display:flex;gap:10px;padding:9px 0;border-bottom:1px solid #f2eef8;font-size:13px}
.zw-sum div:last-child{border-bottom:0}
.zw-sum span{color:var(--zk3);width:78px;flex:none}
.zw-sum b{color:var(--zk);font-weight:600}

.zw-owner-plans{width:100%;border:1px solid var(--zl);border-radius:15px;overflow:hidden;background:#100b1e}
.zw-owner-plans a{display:block}.zw-owner-plans img{display:block;width:100%;height:auto;max-width:100%;border-radius:14px}
.zw-owner-form{display:grid;gap:12px;background:#fff;border:1px solid var(--zl);border-radius:15px;padding:14px;color:var(--zk);font-size:13px;width:100%;min-width:0}
.zw-rental-form fieldset{border:0;margin:0;padding:0;min-width:0;display:grid;gap:12px}
#zumi-root .zw-rental-form [hidden]{display:none!important}
.zw-rental-progress{font-size:12px;font-weight:700;color:#7138c8;padding:8px 10px;background:#f2ecff;border-radius:9px}
.zw-rental-communes{border:1px solid var(--zl);border-radius:9px;padding:10px;min-width:0}.zw-rental-communes summary{font-weight:600;cursor:pointer;overflow-wrap:anywhere}.zw-rental-communes summary span{color:#7138c8;font-size:11px}
.zw-rental-options{max-height:180px;overflow:auto;display:grid;gap:7px;margin-top:9px}.zw-rental-nav{display:flex;gap:8px;flex-wrap:wrap}.zw-rental-nav button{flex:1;min-width:0;background:var(--zv);color:#fff;padding:10px;border-radius:10px;font-weight:700}.zw-rental-nav [data-rental-prev]{background:#eee9fa;color:#51318b}
.zw-owner-form strong{font-size:17px}.zw-owner-form small{color:var(--zk2);line-height:1.35}
.zw-owner-form h4{margin:4px 0 0;font-size:11px;text-transform:uppercase;color:#6b27d6;letter-spacing:.06em}
.zw-owner-form label{display:grid;gap:5px;font-weight:600;min-width:0}
.zw-owner-form input:not([type=checkbox]):not([type=radio]),.zw-owner-form select{width:100%;min-width:0;padding:10px;border:1px solid var(--zl);border-radius:9px;font:inherit;font-size:16px;background:#fff;color:var(--zk)}
.zw-owner-form .zw-owner-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.zw-owner-form .zw-owner-plan,.zw-owner-form .zw-owner-consent{display:flex;align-items:flex-start;gap:7px;font-weight:400}
.zw-owner-form .zw-owner-plan{padding:9px;border:1px solid var(--zl);border-radius:9px}
.zw-owner-form input[type=radio],.zw-owner-form input[type=checkbox]{accent-color:#7c3aed;flex:none;margin-top:3px}
.zw-owner-form button[type=submit]{background:var(--zv);color:#fff;font-weight:700;padding:12px;border-radius:10px;white-space:normal}
.zw-owner-form button:disabled{opacity:.55;cursor:default}.zw-owner-status{color:#b42318;font-size:12px;white-space:normal}.zw-owner-status:empty{display:none}
@media(max-width:360px){.zw-owner-form .zw-owner-row{grid-template-columns:1fr}}

.zw-visit-form{display:grid;gap:10px;background:#fff;border:1px solid var(--zl);border-radius:14px;padding:14px;color:var(--zk);font-size:13px}
.zw-visit-form strong{font-size:16px}.zw-visit-form small{color:var(--zk2);font-size:12px}
.zw-visit-form label{display:grid;gap:5px;font-weight:600}
.zw-visit-form input:not([type=checkbox]),.zw-visit-form select{width:100%;min-width:0;padding:10px;border:1px solid var(--zl);border-radius:9px;font:inherit;font-size:16px;background:#fff;color:var(--zk)}
.zw-visit-form .zw-visit-consent{display:flex;align-items:flex-start;font-size:12px;font-weight:400}
.zw-visit-form button{background:var(--zv);color:white;font-weight:700;padding:11px;border-radius:10px}
.zw-visit-form button:disabled{opacity:.55;cursor:default}
.zw-cmp{background:#fff;border:1px solid var(--zl);border-radius:14px;overflow:hidden;font-size:12px}
.zw-cmp table{width:100%;border-collapse:collapse}
.zw-cmp th,.zw-cmp td{padding:8px 9px;border-bottom:1px solid #f2eef8;text-align:left;vertical-align:top}
.zw-cmp th{font-size:10.5px;color:var(--zk3);font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:#faf8fd}
.zw-cmp td:first-child{color:var(--zk3);font-weight:600;width:74px}
.zw-cmp .best{color:#1f8a5b;font-weight:700}
.zw-foot{flex:none;border-top:1px solid var(--zl);padding:10px 10px calc(10px + env(safe-area-inset-bottom));background:#fff}
.zw-rec{display:none;align-items:center;gap:10px;background:#fff1f4;border:1px solid #fbd1dc;border-radius:14px;padding:8px 8px 8px 14px;margin-bottom:8px;font-size:13px;font-weight:700;color:#be123c}
.zw-rec.on{display:flex}
.zw-rec .dot{width:9px;height:9px;border-radius:50%;background:#e11d48;animation:zRec 1s infinite}
.zw-rec .t{font-variant-numeric:tabular-nums;color:var(--zk2);font-weight:600}
.zw-rec button{margin-left:auto;font-size:12.5px;font-weight:700;padding:7px 11px;border-radius:9px;color:var(--zk2);background:#fff}
.zw-rec button.ok{margin-left:0;background:var(--zv);color:#fff}
.zw-in{display:flex;align-items:center;gap:6px;background:#f6f4fa;border:1px solid var(--zl);border-radius:16px;padding:5px 5px 5px 14px;transition:border-color .15s,box-shadow .15s}
.zw-in:focus-within{border-color:var(--zv);box-shadow:0 0 0 3px var(--zt)}
.zw-in input{flex:1;min-width:0;border:0;background:transparent;font-family:inherit;font-size:16px;color:var(--zk);padding:8px 0;outline:none}
.zw-ib{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--zk2);flex:none}
.zw-ib:hover{background:#ece6f6;color:var(--zvd)}
.zw-ib.send{background:var(--zv);color:#fff}
.zw-ib.send:hover{background:var(--zvd)}
.zw-legal{text-align:center;font-size:10.5px;color:var(--zk3);margin-top:7px}
.zw-legal a{color:inherit;text-decoration:underline}
.zw-voice{position:absolute;inset:0;z-index:7;background:linear-gradient(160deg,#160c28 0%,#3a1a78 60%,#6b27d6 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:28px;opacity:0;pointer-events:none;transition:opacity .3s}
.zw-voice.on{opacity:1;pointer-events:auto}
.zw-voice.on.compact{position:relative;inset:auto;flex:none;display:flex;flex-direction:row;flex-wrap:wrap;gap:6px;padding:8px 10px;justify-content:space-between}
.zw-voice.compact .zw-orb,.zw-voice.compact .zw-bars,.zw-voice.compact .zw-vsub{display:none}
.zw-voice.compact .zw-vst{font-size:12px}.zw-voice.compact .zw-vtimer{font-size:11px}.zw-voice.compact .zw-vctl{gap:5px;margin:0}
.zw-voice.compact .zw-vctl button{width:35px;height:35px}.zw-voice.compact .zw-vctl button.txt{width:auto;padding:0 8px;font-size:11px}
.zw-voice .zw-vsee{color:white;font-size:13px;text-decoration:underline;padding:5px}.zw-voice.compact .zw-vsee{display:none}
.zw-orb{position:relative;width:150px;height:150px;display:grid;place-items:center}
.zw-orb::before,.zw-orb::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid rgba(196,181,253,.45);animation:zRing 2.4s ease-out infinite}
.zw-orb::after{animation-delay:1.2s}
.zw-orb .zw-mini{width:96px;height:96px}
.zw-orb .zw-mini::before,.zw-orb .zw-mini::after{top:36px;width:11px;height:15px}
.zw-orb .zw-mini::before{left:28px}.zw-orb .zw-mini::after{right:28px}
.zw-vst{font-family:'Sora',sans-serif;font-weight:700;font-size:18px}
.zw-vsub{font-size:13px;opacity:.82;text-align:center;max-width:30ch;min-height:38px}
.zw-bars{display:flex;align-items:center;gap:4px;height:34px}
.zw-bars i{width:4px;border-radius:4px;background:#c4b5fd;animation:zEq .9s ease-in-out infinite}
.zw-bars i:nth-child(odd){animation-duration:1.15s}.zw-bars i:nth-child(3n){animation-duration:.75s}
.zw-vctl{display:flex;gap:14px;margin-top:6px}
.zw-vctl button{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14);color:#fff}
.zw-vctl button.on{background:rgba(225,29,72,.85)}
.zw-vctl button.end{background:#e11d48}
.zw-vctl button.txt{width:auto;border-radius:50px;padding:0 18px;font-weight:700;font-size:13px}
.zw-vtimer{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums}
@keyframes zLid{0%,91%,100%{transform:translate(-50%,-50%) scaleY(0)}94%{transform:translate(-50%,-50%) scaleY(1)}97%{transform:translate(-50%,-50%) scaleY(0)}}
@keyframes zHi{0%,100%{transform:rotate(0)}50%{transform:rotate(-20deg)}}
@keyframes zSway{0%,100%{transform:rotate(0)}50%{transform:rotate(-5deg)}}
@keyframes zGreetB{0%,100%{transform:rotate(0)}25%{transform:rotate(2deg) translateY(-2px)}60%{transform:rotate(-1.5deg)}}
@keyframes zTalkB{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px) scale(1.01,.99)}}
@keyframes zIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes zBreathe{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-3px) scale(1.015,.99)}}
@keyframes zShadow{0%,100%{transform:translateX(-50%) scale(1);opacity:1}50%{transform:translateX(-50%) scale(.88);opacity:.75}}
@keyframes zBlink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes zWave{0%,100%{transform:rotate(140deg)}50%{transform:rotate(172deg)}}
@keyframes zTalkL{0%,100%{transform:rotate(8deg)}50%{transform:rotate(28deg)}}
@keyframes zTalkR{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(-26deg)}}
@keyframes zMouth{0%,100%{height:4px}50%{height:9px}}
@keyframes zHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-10px)}}
@keyframes zDot{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}
@keyframes zRec{50%{opacity:.3}}
@keyframes zRing{from{transform:scale(.7);opacity:1}to{transform:scale(1.35);opacity:0}}
@keyframes zEq{0%,100%{height:6px}50%{height:30px}}
@media(prefers-reduced-motion:reduce){#zumi-root *{animation:none!important;transition:none!important}}
@media(max-width:640px){
  #zumi-root{right:12px;bottom:calc(12px + env(safe-area-inset-bottom))}
  .zw-bubble{max-width:196px}
  .zw-char{width:62px;height:68px}
  #zumi-root.open .zw-dock{display:none}
  .zw-head{gap:7px;padding:12px 10px 13px 12px}
  .zw-hb{width:32px;height:32px}
  .zw-panel{position:fixed;inset:0;width:100%;height:100dvh;border-radius:0;right:0}
}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  /* ---------- íconos ---------- */
  const I=(d,s)=>'<svg width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
  const IC={tree:'<path d="M12 22v-6"/><path d="M8 16h8l-3-4h2l-3-4h2l-2-4-2 4h2l-3 4h2z"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',min:'<path d="M5 12h14"/>',dots:'<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',send:'<path d="m5 12 14-7-5 14-2.5-5.5z"/>',phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',vol:'<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',mute:'<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M15 8l2 2"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',build:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',heart:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',plus:'<path d="M12 5v14M5 12h14"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'};
  const charHTML='<div class="zw-z"><img class="zb" src="'+ZUMI_BODY+'" alt="Zumi" draggable="false"><img class="za" src="'+ZUMI_ARM+'" alt="" draggable="false"><span class="lid l"></span><span class="lid r"></span></div>';
  const miniHTML='<img src="'+ZUMI_IMG+'" alt="">';

  const css2=`
#zumi-root .zw-know{display:none;align-items:center;gap:6px;flex-wrap:nowrap;overflow-x:auto;padding:8px 12px;border-bottom:1px solid var(--zl);background:#fff;scrollbar-width:none}
#zumi-root .zw-know::-webkit-scrollbar{display:none}
#zumi-root .zw-know.on{display:flex}
#zumi-root .zw-know .lb{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--zk3);white-space:nowrap;margin-right:2px}
#zumi-root .zw-know .kc{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:var(--zt);color:var(--zvdd);font-size:12px;font-weight:700;padding:5px 6px 5px 10px;border-radius:50px;border:0;cursor:pointer}
#zumi-root .zw-know .kc i{font-style:normal;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;background:rgba(76,29,149,.12);font-size:12px;line-height:1}
#zumi-root .zw-know .kc:hover i{background:var(--zv);color:#fff}
#zumi-root .zw-m.bot{position:relative}
#zumi-root .zw-m.bot.streaming::after{content:"";display:inline-block;width:2px;height:1em;background:var(--zv);margin-left:2px;vertical-align:-2px;animation:zwCaret .8s steps(1) infinite}
@keyframes zwCaret{50%{opacity:0}}
#zumi-root .zw-fb{display:flex;gap:4px;margin-top:6px;opacity:0;transition:opacity .2s}
#zumi-root .zw-m.bot:hover .zw-fb,#zumi-root .zw-fb:has(.on){opacity:1}
@media (hover:none){#zumi-root .zw-fb{opacity:.7}}
#zumi-root .zw-fb button{width:26px;height:24px;border-radius:7px;border:1px solid var(--zl);background:#fff;color:var(--zk3);display:grid;place-items:center;cursor:pointer}
#zumi-root .zw-fb button:hover{color:var(--zv);border-color:var(--zt)}
#zumi-root .zw-fb button.on{background:var(--zt);color:var(--zvd);border-color:var(--zt)}
#zumi-root .zw-ver{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:800;letter-spacing:.03em;color:#1f8a5b;background:#e7f5ee;padding:2px 7px 2px 5px;border-radius:50px;margin-bottom:5px}
#zumi-root .zw-ref{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.03em;color:#9a5b00;background:#fdf1dc;padding:2px 8px;border-radius:50px;margin-top:8px}
#zumi-root .zw-calc{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 4px}
#zumi-root .zw-calc div{background:var(--zt);border-radius:10px;padding:8px 9px}
#zumi-root .zw-calc small{display:block;font-size:10.5px;color:var(--zk3);font-weight:700}
#zumi-root .zw-calc b{font-family:'Sora',sans-serif;font-size:13px;color:var(--zvdd)}
#zumi-root .zw-note{display:block;font-size:11px;color:var(--zk3);margin-top:6px;line-height:1.4}
#zumi-root .zw-sep{text-align:center;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--zk3);margin:12px 0 6px}
#zumi-root .zw-typing{display:flex;align-items:center;gap:5px}
#zumi-root .zw-tav{width:24px;height:24px;border-radius:50%;background:var(--zt);overflow:hidden;margin-right:4px;flex:none;display:grid;place-items:center}
#zumi-root .zw-tav img{width:30px;height:auto;margin-top:6px;animation:zwTav 1.2s ease-in-out infinite}
@keyframes zwTav{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@media (max-width:640px){#zumi-root.scrolled:not(.open) .zw-bubble{opacity:0;pointer-events:none;transform:translateY(6px)}}

/* Keep the conversation viewport fixed; only cards can scroll sideways. */
#zumi-root .zw-panel{min-width:0;max-width:calc(100vw - 40px);overflow:hidden;overflow:clip;overscroll-behavior-x:none}
#zumi-root .zw-panel>*{min-width:0;max-width:100%}
#zumi-root .zw-msgs{width:100%;min-width:0;min-height:0;max-width:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;overflow-wrap:anywhere;align-items:stretch;-webkit-overflow-scrolling:touch}
#zumi-root .zw-msgs>*{min-width:0;max-width:100%;flex-shrink:0}
#zumi-root .zw-msgs>div:not(.zw-m){width:100%;overflow:hidden}
#zumi-root .zw-msgs>.zw-m{max-width:88%;white-space:normal;overflow-wrap:anywhere;word-break:normal}
#zumi-root .zw-msgs img{max-width:100%;height:auto}
#zumi-root .zw-owner-plans,#zumi-root .zw-owner-form,#zumi-root .zw-visit-form,#zumi-root .zw-sum,#zumi-root .zw-cmp{width:100%;max-width:100%;min-width:0;margin-inline:0;overflow-wrap:anywhere}
#zumi-root .zw-owner-plans a,#zumi-root .zw-owner-plans img{width:100%;max-width:100%;min-width:0;height:auto;display:block}
#zumi-root .zw-owner-form,#zumi-root .zw-visit-form{grid-template-columns:minmax(0,1fr)}
#zumi-root .zw-owner-form label,#zumi-root .zw-visit-form label{min-width:0;max-width:100%;overflow-wrap:anywhere}
#zumi-root .zw-owner-form input:not([type=checkbox]):not([type=radio]),#zumi-root .zw-owner-form select,#zumi-root .zw-visit-form input:not([type=checkbox]),#zumi-root .zw-visit-form select{width:100%;max-width:100%;min-width:0;margin-inline:0;font-size:16px}
#zumi-root .zw-owner-form button,#zumi-root .zw-visit-form button,#zumi-root .zw-chips button,#zumi-root .zw-chips a{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
#zumi-root .zw-acts{grid-template-columns:repeat(2,minmax(0,1fr))}
#zumi-root .zw-act,#zumi-root .zw-sum b,#zumi-root .zw-calc div{min-width:0;overflow-wrap:anywhere}
#zumi-root .zw-calc{grid-template-columns:repeat(3,minmax(0,1fr))}
#zumi-root .zw-cmp table{width:100%;max-width:100%;table-layout:fixed}
#zumi-root .zw-cmp th,#zumi-root .zw-cmp td{min-width:0;overflow-wrap:anywhere;word-break:normal}
#zumi-root .zw-cmp td:first-child{width:24%}
#zumi-root .zw-cards{width:100%;max-width:100%;min-width:0;margin-inline:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scroll-snap-type:x mandatory}
#zumi-root .zw-card{min-width:0;max-width:100%}
#zumi-root .zw-card .bt{grid-template-columns:repeat(2,minmax(0,1fr))}
#zumi-root .zw-card .bt>*{min-width:0;white-space:normal}
#zumi-root .zw-know{flex-wrap:wrap;overflow-x:hidden;overflow-y:auto;max-height:92px;overscroll-behavior:contain;flex:none}
#zumi-root .zw-know .kc{max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
#zumi-root .zw-hb{flex:none}
#zumi-root .zw-foot,#zumi-root .zw-in{width:100%;min-width:0;max-width:100%}
#zumi-root .zw-in input{min-width:0;max-width:100%;width:0}
@media(max-width:640px){
 #zumi-root .zw-panel{position:fixed;inset:0;width:100%;max-width:100%;height:100dvh}
 #zumi-root .zw-owner-form,#zumi-root .zw-visit-form{padding:12px}
}
@media(max-width:360px){
 #zumi-root .zw-owner-form .zw-owner-row{grid-template-columns:minmax(0,1fr)}
 #zumi-root .zw-calc{grid-template-columns:minmax(0,1fr)}
 #zumi-root .zw-head{gap:5px;padding-inline:8px}
 #zumi-root .zw-hb{width:29px;height:29px}
}

`;
  /* ---------- DOM ---------- */
  const root=document.createElement('div');root.id='zumi-root';root.dataset.release=ZUMI_RELEASE;root.dataset.zs='greet';if(homePage)root.classList.add('home-mascot');
  root.innerHTML=`
  ${homePage?`  <div class="zw-dock">
    <div class="zw-bubble" id="zwBubble">
      <button type="button" class="zw-x" id="zwHide" aria-label="Minimizar a Zumi">${I(IC.x,12)}</button>
      <b id="zwBT">¿Necesitas ayuda?</b><span id="zwBS">Te ayudo a encontrar tu próxima propiedad.</span>
      <button type="button" class="zw-cta" id="zwOpen" aria-controls="zwPanel">Conversa con Zumi</button>
    </div>
    <div class="zw-char"><span class="glow"></span><div class="zw-body">${charHTML}</div><span class="zw-hit" id="zwHit" role="button" tabindex="0" aria-label="Abrir conversación con Zumi"></span></div>
  </div>`:''}
  <button type="button" class="zw-peek" id="zwPeek" aria-label="Abrir conversación con Zumi" aria-controls="zwPanel" aria-expanded="false">${I(IC.chat,27)}</button>
  <section class="zw-panel" id="zwPanel" aria-label="Conversación con Zumi" aria-hidden="true" inert>
    <header class="zw-head">
      <div class="zw-mini">${miniHTML}</div>
      <div class="zw-hd"><b>Zumi</b><span><i></i>Asistente de Corretaje Guzmán</span></div>
      <button class="zw-hb" id="zwSound" aria-label="Silenciar">${I(S.sound?IC.vol:IC.mute,17)}</button>
      <button class="zw-hb" id="zwCall" aria-label="Conversar por voz">${I(IC.phone,17)}</button>
      <button class="zw-hb" id="zwMore" aria-label="Más opciones">${I(IC.dots,18)}</button>
      <button class="zw-hb" id="zwClose" aria-label="Minimizar">${I(IC.min,18)}</button>
      <div class="zw-menu" id="zwMenu">
        <button data-act="favs">${I(IC.heart,16)}Mis favoritos</button>
        <button data-act="compare">${I(IC.search,16)}Comparar propiedades</button>
        <button data-act="human">${I(IC.user,16)}Hablar con un ejecutivo</button>
        <button data-act="reset">${I(IC.plus,16)}Nueva conversación</button>
      </div>
    </header>
    <div class="zw-know" id="zwKnow" aria-label="Lo que Zumi sabe de ti"></div>
    <div class="zw-msgs" id="zwMsgs"></div>
    <footer class="zw-foot">
      <div class="zw-rec" id="zwRec"><span class="dot"></span>Grabando<span class="t" id="zwRecT">0:00</span><button type="button" id="zwRecX">Cancelar</button><button type="button" class="ok" id="zwRecOk">Enviar</button></div>
      <form class="zw-in" id="zwForm"><input id="zwInput" placeholder="Escribe o habla con Zumi…" autocomplete="off" enterkeyhint="send" aria-label="Mensaje"><button type="button" class="zw-ib" id="zwMic" aria-label="Grabar mensaje de voz">${I(IC.mic,19)}</button><button class="zw-ib send" aria-label="Enviar">${I(IC.send,18)}</button></form>
      <div class="zw-legal">Zumi puede equivocarse. Conversación guardada en este dispositivo y procesada por IA. · <a href="/politica-de-privacidad.html">Privacidad</a></div>
    </footer>
    <div class="zw-voice" id="zwVoice">
      <div class="zw-orb"><div class="zw-mini">${miniHTML}</div></div>
      <div class="zw-vst" id="zwVst">Conectando…</div>
      <div class="zw-bars" id="zwBars" style="visibility:hidden">${'<i></i>'.repeat(9)}</div>
      <div class="zw-vsub" id="zwVsub">Preparando la conversación</div>
      <div class="zw-vtimer" id="zwVt">00:00 / 05:00</div><button type="button" class="zw-vsee" id="zwVsee">Ver chat y propiedades</button>
      <div class="zw-vctl"><button id="zwVmute" aria-label="Silenciar micrófono">${I(IC.mic,22)}</button><button class="end" id="zwVend" aria-label="Terminar">${I(IC.phone,22)}</button><button class="txt" id="zwVtxt">Seguir por texto</button></div>
    </div>
  </section>`;
  document.body.appendChild(root);
  {const st2=document.createElement('style');st2.textContent=css2;document.head.appendChild(st2);}
  /* teclado en celular: el panel sigue al viewport visible, sin encogerse raro */
  (async function(){const vv=window.visualViewport;if(!vv)return;const fit=()=>{const p=root.querySelector('.zw-panel');if(!p)return;
    if(!matchMedia('(max-width:640px)').matches){p.style.height='';p.style.top='';p.style.bottom='';p.style.left='';p.style.right='';p.style.width='';root.classList.remove('kb');return;}
    const kb=vv.height<window.innerHeight*0.78;root.classList.toggle('kb',kb);
    p.style.height=vv.height+'px';p.style.top=vv.offsetTop+'px';p.style.bottom='auto';p.style.left='0px';p.style.right='0px';p.style.width='100%';
    const m=document.getElementById('zwMsgs');if(m){if(m.scrollLeft)m.scrollLeft=0;if(p.scrollLeft)p.scrollLeft=0;if(kb){const focused=document.activeElement;if(!m.contains(focused))m.scrollTop=m.scrollHeight;}}};
    vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit();})();
  const g=s=>$$(root,s);
  const msgs=g('#zwMsgs');

  /* ---------- posición adaptativa ---------- */
  function place(){
    const bars=[...document.querySelectorAll('.pricebar,.mbar,.pb-in,.sticky-cta,.tabbar,.mobile-bar,.bottom-bar')].filter(e=>{
      if(root.contains(e))return false;
      const cs=getComputedStyle(e),r=e.getBoundingClientRect();
      return cs.display!=='none'&&cs.visibility!=='hidden'&&r.height>0&&r.bottom>=innerHeight-2&&r.top<innerHeight;
    });
    const h=bars.reduce((m,e)=>Math.max(m,innerHeight-e.getBoundingClientRect().top),0);
    root.style.bottom=h?Math.round(h+14)+'px':'';
    if(matchMedia('(min-width:641px)').matches)g('#zwPanel').style.maxHeight='calc(100dvh - '+(h+40)+'px)';
  }
  place();addEventListener('resize',place);addEventListener('scroll',place,{passive:true});addEventListener('load',place);
  setTimeout(place,600);setTimeout(place,1800);
  try{new ResizeObserver(place).observe(document.body);}catch(e){}

  /* ---------- estados del personaje ---------- */
  let poseT=null;
  function pose(s,ms){clearTimeout(poseT);root.dataset.zs=s;if(ms)poseT=setTimeout(()=>{root.dataset.zs=root.classList.contains('open')?'wait':'idle';},ms);}
  pose(homePage?'greet':'idle',homePage?2600:0);
  if(homePage)setInterval(()=>{if(root.classList.contains('home-mascot')&&!document.hidden)pose('greet',2400);},14000);

  /* ---------- sonido / voz ---------- */
  function chime(){if(!S.sound)return;try{const a=new (window.AudioContext||window.webkitAudioContext)();[[660,0],[990,.11]].forEach(([f,t])=>{const o=a.createOscillator(),gn=a.createGain();o.type='sine';o.frequency.value=f;gn.gain.setValueAtTime(.0001,a.currentTime+t);gn.gain.exponentialRampToValueAtTime(.07,a.currentTime+t+.02);gn.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.3);o.connect(gn);gn.connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.32);});}catch(e){}}
  let kattyAudio=null, kattyURL=null, kattyAbort=null, speechEpoch=0, kattyUnavailableUntil=0;
  function stopSpeech(){
    speechEpoch++;kattyAbort?.abort();kattyAbort=null;
    if(kattyAudio){kattyAudio.pause();kattyAudio.removeAttribute('src');kattyAudio.remove();kattyAudio=null;}
    if(kattyURL){URL.revokeObjectURL(kattyURL);kattyURL=null;}
    try{window.speechSynthesis?.cancel();}catch{}
  }
  function browserSay(t,epoch){
    if(epoch!==speechEpoch||!S.sound||!S.open||call||!('speechSynthesis' in window))return;
    try{const u=new SpeechSynthesisUtterance(t);u.lang='es-CL';u.rate=1;const voices=speechSynthesis.getVoices();const v=voices.find(v=>/^es-CL$/i.test(v.lang))||voices.find(v=>/es-(419|US|MX)/i.test(v.lang))||voices.find(v=>/^es/i.test(v.lang));if(v)u.voice=v;u.onstart=()=>pose('speak');u.onend=()=>{if(epoch===speechEpoch)pose('wait');};speechSynthesis.speak(u);}catch{}
  }
  async function say(t,fallback=true){
    if(!S.sound||!S.open||call)return;
    t=String(t||'').trim().slice(0,650);if(!t)return;
    stopSpeech();const epoch=speechEpoch;
    if(Date.now()<kattyUnavailableUntil){if(fallback)browserSay(t,epoch);return;}
    const ctl=new AbortController();kattyAbort=ctl;const timer=setTimeout(()=>ctl.abort(),9000);
    try{
      const r=await fetch('/.netlify/functions/zumi-tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:t}),signal:ctl.signal});
      if(!r.ok){if(r.status===503||r.status===429)kattyUnavailableUntil=Date.now()+60000;throw Error('TTS '+r.status);}
      if(!/^audio\//i.test(r.headers.get('content-type')||''))throw Error('Invalid audio');
      const blob=await r.blob();if(epoch!==speechEpoch||!S.sound||!S.open||call)return;
      const a=document.createElement('audio');kattyAudio=a;kattyURL=URL.createObjectURL(blob);a.src=kattyURL;a.preload='auto';document.body.append(a);
      a.onplaying=()=>{if(epoch===speechEpoch)pose('speak');};
      a.onended=()=>{if(epoch===speechEpoch){stopSpeech();pose('wait');}};
      await a.play();
    }catch(e){
      if(epoch===speechEpoch){stopSpeech();if(fallback)browserSay(t,speechEpoch);}
    }finally{clearTimeout(timer);if(kattyAbort===ctl)kattyAbort=null;}
  }

  /* ---------- mensajes ---------- */
  const add=(html,who)=>{const d=document.createElement('div');d.className='zw-m '+(who||'bot');d.innerHTML=html;msgs.appendChild(d);scroll();save();return d;};
  const block=html=>{const d=document.createElement('div');d.innerHTML=html;msgs.appendChild(d);scroll();save();return d;};
  // Do not call native scrollIntoView on chat content: it may also pan
  // horizontal ancestors in iOS when focusing a form or a long image.
  function lockChatX(){
    if(msgs.scrollLeft!==0)msgs.scrollLeft=0;
    const panel=g('#zwPanel');if(panel.scrollLeft!==0)panel.scrollLeft=0;
  }
  function scrollMessageIntoView(el,block='nearest',behavior='auto'){
    if(!el||!msgs.contains(el))return;
    const outer=msgs.getBoundingClientRect(),inner=el.getBoundingClientRect();
    const start=msgs.scrollTop+inner.top-outer.top-12;
    const end=msgs.scrollTop+inner.bottom-outer.bottom+12;
    const target=block==='start'||inner.top<outer.top?start:inner.bottom>outer.bottom?end:msgs.scrollTop;
    msgs.scrollTo({left:0,top:Math.max(0,target),behavior});lockChatX();
  }
  const scroll=()=>{msgs.scrollTop=msgs.scrollHeight;lockChatX();};
  msgs.addEventListener('scroll',lockChatX,{passive:true});
  g('#zwPanel').addEventListener('scroll',lockChatX,{passive:true});
  msgs.addEventListener('focusin',()=>requestAnimationFrame(lockChatX));
  const chips=list=>block('<div class="zw-chips">'+list.map(c=>{
    if(typeof c==='string')return '<button data-q="'+esc(c)+'">'+esc(c)+'</button>';
    const cls=c.cls?' class="'+c.cls+'"':'';
    if(c.href)return '<a'+cls+' href="'+esc(c.href)+'"'+(c.blank?' target="_blank" rel="noopener"':'')+'>'+esc(c.t)+'</a>';
    return '<button'+cls+(c.act?' data-act="'+c.act+'"'+(c.id?' data-id="'+c.id+'"':''):' data-q="'+esc(c.q||c.t)+'"')+'>'+esc(c.t)+'</button>';
  }).join('')+'</div>');
  const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* escribe el HTML en vivo, carácter a carácter, respetando las etiquetas */
  function stream(el,html,done){
    el.innerHTML=html;if(RM){done&&done();return;}
    const nodes=[],w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())nodes.push([n,n.nodeValue]);
    nodes.forEach(([nd])=>nd.nodeValue='');
    const total=nodes.reduce((a,[,t])=>a+t.length,0),step=Math.max(2,Math.ceil(total/70));let i=0,k=0;
    el.classList.add('streaming');
    (function tick(){let left=step;while(left>0&&i<nodes.length){const [nd,t]=nodes[i];const take=Math.min(left,t.length-k);nd.nodeValue+=t.slice(k,k+take);k+=take;left-=take;if(k>=t.length){i++;k=0;}}
      scroll();if(i<nodes.length)setTimeout(tick,16);else{el.classList.remove('streaming');done&&done();}})();
  }
  function fbBar(el){
    const id='m'+Date.now()+Math.random().toString(36).slice(2,6);el.dataset.mid=id;
    const f=document.createElement('div');f.className='zw-fb';
    f.innerHTML='<button data-fb="up" aria-label="Respuesta útil">'+I('<path d="M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 18.4 21H7V10l4-8a2 2 0 0 1 2 2.1z"/>',13)+'</button><button data-fb="down" aria-label="Respuesta no útil">'+I('<path d="M17 14V3M9 18.1 10 14H4.2a2 2 0 0 1-2-2.4l1.4-7A2 2 0 0 1 5.6 3H17v11l-4 8a2 2 0 0 1-2-2.1z"/>',13)+'</button>';
    el.appendChild(f);
  }
  function bot(html,after,ms){
    pose('speak');
    const t=block('<div class="zw-typing"><span class="zw-tav"><img src="'+ZUMI_IMG+'" alt=""></span><i></i><i></i><i></i></div>');
    setTimeout(()=>{t.remove();const d=document.createElement('div');d.className='zw-m bot';msgs.appendChild(d);
      stream(d,html,()=>{fbBar(d);if(after)after();pose('wait');save();});},ms||650+Math.random()*400);
  }

  /* ---------- tarjetas ---------- */
  const isFav=id=>S.favs.includes(id);
  function card(x){
    const venta=x.op==='venta', proj=!x.op;
    const price=proj?'Desde UF '+nf.format(x.uf): (x.uf!=null?'UF '+nf.format(x.uf):money(x.p))+(venta?'':' <small>/mes</small>');
    const tag=proj?(x.parcela?'Parcela':x.ent==='inmediata'?'Entrega inmediata':x.ent==='verde'?'En verde':'Entrega futura'):venta?'Venta':'Arriendo';
    const sp=proj?'<span>'+esc(x.c)+'</span>':'<span>'+x.d+' dorm</span><span>'+x.b+' baño'+(x.b>1?'s':'')+'</span>'+(x.e?'<span>'+x.e+' estac.</span>':'');
    const gc=!proj&&!venta?'<div class="gc">'+(x.gc!=null?'+ '+money(x.gc)+' gastos comunes':'Gastos comunes por confirmar')+'</div>':'';
    const view=x.href;
    return '<div class="zw-card"><div class="im" style="background-image:url(\''+esc(x.img)+'\')"><span class="tag'+(tag==='Entrega inmediata'?' g':'')+'">'+tag+'</span>'+(proj?'':'<button class="fav'+(isFav(x.id)?' on':'')+'" data-act="fav" data-id="'+x.id+'" aria-label="Guardar en favoritos">'+I(IC.heart,15)+'</button>')+'</div>'+
      '<div class="bd"><span class="zw-ver" title="Precio y disponibilidad desde nuestro catálogo">'+I('<path d="M20 6 9 17l-5-5"/>',11)+'Dato verificado</span><div class="pr">'+price+'</div><div class="ti">'+esc(x.t)+'</div>'+(x.c?'<div class="ad">'+esc([x.dir,x.c].filter(Boolean).join(' · '))+'</div>':'')+'<div class="sp">'+sp+'</div>'+gc+
      '<div class="bt"><a href="'+esc(view)+'" data-act="view" data-id="'+x.id+'">'+(proj?'Ver proyecto':'Ver propiedad')+'</a>'+
      (proj?'<button data-act="info" data-id="'+x.id+'">Solicitar info</button>':'<button data-act="visit" data-id="'+x.id+'">Agendar visita</button>')+'</div></div></div>';
  }
  const showCards=(list,keepSearch=false)=>{if(!keepSearch)S.last=list.map(x=>x.id);S.viewing=list.length===1?list[0].id:null;save();block('<div class="zw-cards">'+list.map(card).join('')+'</div>');pose('success',1600);};

  /* ---------- comprensión del texto ---------- */
  function parse(t){
    const s=norm(t), o={};
    const c=COMUNAS.find(c=>s.includes(norm(c)));if(c)o.comuna=c;
    let m;
    if(m=s.match(/(\d+(?:[.,]\d+)?)\s*(lucas|luca|mil|k)\b/))o.budget=Math.round(parseFloat(m[1].replace(',','.'))*1000);
    else if(m=s.match(/(\d+(?:[.,]\d+)?)\s*(palos|palo|millon|millones)/))o.budget=Math.round(parseFloat(m[1].replace(',','.'))*1e6);
    else if(m=s.match(/\$\s?([\d.]{5,})/))o.budget=+m[1].replace(/\./g,'');
    else if(m=s.match(/\b(\d{3}[.]?\d{3})\b/))o.budget=+m[1].replace(/\./g,'');
    if(m=s.match(/uf\s?([\d.]+)|([\d.]+)\s?uf/))o.uf=+(m[1]||m[2]).replace(/\./g,'');
    const shared=userSearchCriteria(t,ALL,S.flow?.name==='rent'&&FLOWS.rent[S.flow.step]?.k==='budget');if(shared.moneda==='CLP'&&shared.maximo>0)o.budget=shared.maximo;if(shared.banos!=null)o.banos=shared.banos;
    const W={un:1,uno:1,una:1,dos:2,tres:3,cuatro:4};
    if(m=s.match(/(\d|un|uno|una|dos|tres|cuatro)\s*(dorm|habitac|pieza|d\b)/))o.dorm=W[m[1]]||+m[1];
    if(/(?:sin|no necesito|no quiero) estacionamiento/.test(s))o.est=false;else if(/estacionamiento|auto\b/.test(s))o.est=true;
    if(/mascota|perro|gato/.test(s))o.pets=true;
    if(/\bcasa\b/.test(s))o.tipo='Casa';else if(/depto|departamento/.test(s))o.tipo='Departamento';
    return o;
  }
  const know=()=>{const p=S.prefs;return [p.comuna,p.budget&&('hasta '+money(p.budget)),p.dorm&&(p.dorm+' dorm'),p.est&&'con estacionamiento',p.pets&&'con mascota'].filter(Boolean).join(' · ');};

  /* ---------- búsqueda ---------- */
  async function rent(){
    await catalogReady;if(!catalogAvailable)return bot("No pude consultar el catálogo ahora. ¿Te conecto con un ejecutivo?",()=>chips([{t:"Hablar con un ejecutivo",act:"human"}]));
    const p=S.prefs;
    const f=(list,x)=>list.filter(r=>(!x.comuna||communeKey(r.c)===communeKey(x.comuna))&&(!x.budget||(r.p!=null&&r.p<=x.budget))&&(!x.dorm||r.d===x.dorm)&&(!x.est||r.e>0)&&(!x.pets||r.pets)).sort((a,b)=>a.p-b.p);
    let res=f(R,p);metricSearch(p,res.length,'text');
    if(res.length){
      bot('Encontré <b>'+res.length+' opción'+(res.length>1?'es':'')+'</b> para ti'+(know()?' ('+esc(know())+')':'')+'. Filtré por valor del arriendo; los gastos comunes van aparte.',()=>{showCards(res);chips(['Ver más propiedades','Algo más barato','¿Aceptan mascotas?',{t:'Comparar',act:'compare'},'Cambiar comuna',rentalCta()]);});
      return;
    }
    const near=(CERCA[norm(p.comuna)]||[]);
    let alt=[];near.forEach(c=>alt=alt.concat(f(R,{...p,comuna:c})));
    if(!alt.length&&p.budget)alt=f(R,{...p,budget:Math.round(p.budget*1.12)});
    if(!alt.length)alt=f(R,{dorm:p.dorm});
    bot('Por ahora no tenemos '+(p.tipo||'propiedades').toLowerCase()+(p.comuna?' en <b>'+esc(p.comuna)+'</b>':'')+' con todas esas características'+(alt.length?', pero encontré alternativas interesantes'+(near.length?' en '+near.slice(0,2).join(' y '):'')+'. ¿Te las muestro?':'.'),()=>{
      chips([alt.length&&{t:'Ver alternativas',act:'alts',cls:'pri'},'Ampliar presupuesto','Buscar otras comunas',rentalCta()].filter(Boolean));
      S.alts=alt.map(x=>x.id);save();
    });
  }
  async function buy(){
    await catalogReady;if(!catalogAvailable)return bot("No pude consultar el catálogo ahora.",()=>chips([{t:"Hablar con un ejecutivo",act:"human"}]));
    const p=S.prefs;
    let res=V.filter(v=>(!p.comuna||communeKey(v.c)===communeKey(p.comuna))&&(!p.uf||(v.uf!=null&&v.uf<=p.uf))&&(!p.budget||(v.p!=null&&v.p<=p.budget))&&(!p.dorm||v.d===p.dorm));
    if(!res.length)return bot("No encontré opciones con esos filtros. ¿Quieres cambiar el presupuesto o hablar con un ejecutivo?",()=>chips(["Cambiar presupuesto",{t:"Hablar con un ejecutivo",act:"human"}]));
    bot('Estas son las propiedades en venta que mejor calzan contigo:',()=>{showCards(res);chips([{t:'Ver proyectos nuevos',q:'Proyectos nuevos'},{t:'Hablar con un ejecutivo',act:'human'},'Cambiar presupuesto']);});
  }
  function projects(obj){
    const list=obj==='parcela'?PROJ.filter(x=>x.parcela):PROJ.filter(x=>!x.parcela).slice(0,4).concat(obj==='invertir'?PROJ.filter(x=>x.parcela):[]);
    bot(obj==='parcela'?'Tenemos <b>Campo Alto Roble</b>: parcelas de 5.000 m² a 4 km de Villarrica, con crédito directo y 40% de pie.':'Estos proyectos podrían interesarte'+(obj==='invertir'?' para invertir':'')+'. Los precios son desde, según disponibilidad vigente.',()=>{showCards(list);chips([{t:'Hablar con un ejecutivo',act:'human'},{t:'¿Cuánto puedo comprar?',href:'Simulador Capacidad - Corretaje Guzman.html'},'Volver al inicio']);});
  }

  /* ---------- recorridos guiados ---------- */
  const FLOWS={
    owner:[
      {k:'comuna',q:'¡Excelente! Te ayudaré a encontrar un arrendatario para tu propiedad. Cuéntame, ¿en qué <b>comuna</b> está ubicada?',c:['San Miguel','Santiago','Ñuñoa','La Florida','Las Condes']},
      {k:'direccion',q:'Perfecto. ¿Cuál es la <b>dirección</b>? (calle y número, sin depto si prefieres)'},
      {k:'tipo',q:'¿Qué tipo de propiedad es?',c:['Departamento','Casa','Oficina','Local']},
      {k:'dormb',q:'¿Cuántos dormitorios y baños tiene?',c:['1D · 1B','2D · 1B','2D · 2B','3D · 2B']},
      {k:'extras',q:'¿Incluye estacionamiento o bodega?',c:['Estacionamiento','Bodega','Ambos','Ninguno']},
      {k:'valor',q:'¿En cuánto te gustaría arrendarla?',c:['$400.000','$500.000','$650.000','No sé, quiero asesoría']},
      {k:'dispo',q:'¿Desde cuándo está disponible?',c:['Inmediata','Este mes','Próximo mes']},
      {k:'nombre',q:'¡Vamos bien! ¿Cómo te llamas?'},
      {k:'tel',q:'Gracias. ¿A qué <b>teléfono</b> te puede contactar un ejecutivo?'}
    ],
    rent:[
      {k:'comuna',q:'¡Perfecto! Encontraremos una propiedad para ti. ¿En qué <b>comuna</b> te gustaría vivir?',c:['San Miguel','Santiago','Ñuñoa','La Florida','San Joaquín']},
      {k:'budget',q:'¿Cuál es tu <b>presupuesto mensual</b> de arriendo? (sin gastos comunes)',c:['Hasta $400.000','Hasta $500.000','Hasta $600.000']},
      {k:'dorm',q:'¿Cuántos <b>dormitorios</b> necesitas?',c:['1 dormitorio','2 dormitorios','3 dormitorios']}
    ],
    buy:[
      {k:'comuna',q:'¡Excelente! Comprar una propiedad es una gran decisión. ¿En qué <b>comuna</b> te gustaría buscar?',c:['Ñuñoa','Santiago','Las Condes','Buin']},
      {k:'uf',q:'¿Cuál es tu presupuesto aproximado?',c:['Hasta UF 3.000','Hasta UF 4.000','Hasta UF 5.000']},
      {k:'pago',q:'¿Comprarías al contado o con crédito hipotecario?',c:['Crédito hipotecario','Contado','Aún no lo sé']}
    ],
    visit:[
      {k:'nombre',q:'¡Genial! Coordinemos tu visita. ¿Cuál es tu <b>nombre</b>?'},
      {k:'tel',q:'¿A qué <b>teléfono</b> te confirmamos?'},
      {k:'dia',q:'¿Qué día prefieres?',c:()=>nextDays()},
      {k:'hora',q:'¿Qué horario prefieres? Está sujeto a confirmación.',c:['10:00','11:30','16:30','18:30']}
    ]
  };
  function nextDays(){const D=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];const out=[];const d=new Date();for(let i=1;out.length<4;i++){const x=new Date(d);x.setDate(d.getDate()+i);if(x.getDay()===0)continue;out.push((i===1?'Mañana ':D[x.getDay()]+' ')+x.getDate()+'/'+(x.getMonth()+1));}return out;}
  function startFlow(name,extra){S.flow={name,step:0,data:Object.assign({},extra||{})};save();nextStep();}
  function nextStep(){
    const F=S.flow;if(!F)return;const steps=FLOWS[F.name];
    while(F.step<steps.length){const st=steps[F.step];
      const have=F.name==='rent'||F.name==='buy'?S.prefs[st.k==='budget'?'budget':st.k==='uf'?'uf':st.k]:F.data[st.k];
      if(have!==undefined&&have!==null&&have!=='')F.step++;else break;}
    if(F.step>=steps.length){finishFlow();return;}
    const st=steps[F.step];save();
    bot(st.q,()=>{const c=typeof st.c==='function'?st.c():st.c;if(c)chips(c);});
  }
  function flowInput(t){
    const F=S.flow,st=FLOWS[F.name][F.step];
    if(F.name==='rent'||F.name==='buy'){
      const o=parse(t);Object.assign(S.prefs,o);
      if(st.k==='comuna'&&!o.comuna)S.prefs.comuna=t.trim();
      if(st.k==='budget'&&!o.budget){const n=+t.replace(/\D/g,'');if(n)S.prefs.budget=n<10000?n*1000:n;}
      if(st.k==='uf'&&!o.uf){const n=+t.replace(/\D/g,'');if(n)S.prefs.uf=n;}
      if(st.k==='dorm'&&!o.dorm){const n=+t.replace(/\D/g,'');if(n)S.prefs.dorm=n;}
      if(st.k==='pago')S.prefs.pago=t;
    } else {
      if(st.k==='tel'&&t.replace(/\D/g,'').length<8){bot('Mmm, ese número parece incompleto. ¿Me lo escribes con el 9 adelante? Ej: 9 1234 5678');return;}
      F.data[st.k]=t.trim();
    }
    F.step++;save();nextStep();
  }
  function finishFlow(){
    const F=S.flow;S.flow=null;save();
    if(F.name==='rent')return rent();
    if(F.name==='buy')return buy();
    if(F.name==='owner'){
      const d=F.data;S.owner=d;save();
      bot('¡Listo, '+esc(d.nombre.split(' ')[0])+'! Tengo todo lo necesario. Este es el resumen de tu propiedad:',()=>{
        block('<div class="zw-sum"><div><span>Propiedad</span><b>'+esc(d.tipo)+' · '+esc(d.dormb)+'</b></div><div><span>Dirección</span><b>'+esc(d.direccion)+', '+esc(d.comuna)+'</b></div><div><span>Extras</span><b>'+esc(d.extras)+'</b></div><div><span>Valor</span><b>'+esc(d.valor)+'</b></div><div><span>Disponible</span><b>'+esc(d.dispo)+'</b></div><div><span>Contacto</span><b>'+esc(d.nombre)+' · '+esc(d.tel)+'</b></div></div>');
        chips([{t:'Completar solicitud',href:PAGES.solicitud,cls:'pri'},{t:'Hablar con un ejecutivo',act:'human',cls:'wa'},{t:'Conocer nuestros servicios',act:'services'}]);
        pose('success',1600);
      });
      return;
    }
    if(F.name==='visit'){
      const x=byId(F.data.id);if(!x)return bot("La ficha ya no está disponible. Busquemos otra opción.");S.visit=Object.assign({},F.data);save();
      bot('Revisa los datos de tu visita antes de enviarla:',()=>{
        block('<div class="zw-sum"><div><span>Propiedad</span><b>'+esc(x.t)+'</b></div><div><span>Dirección</span><b>'+esc(x.dir)+', '+esc(x.c)+'</b></div><div><span>Fecha</span><b>'+esc(F.data.dia)+'</b></div><div><span>Horario</span><b>'+esc(F.data.hora)+' hrs</b></div><div><span>Cliente</span><b>'+esc(F.data.nombre)+' · '+esc(F.data.tel)+'</b></div></div>');
        chips([{t:'Enviar solicitud',act:'vconfirm',cls:'pri'},{t:'Cambiar horario',act:'vchange'},{t:'Cancelar',act:'vcancel'}]);
      });
    }
  }

  // Scheduling intent is resolved before catalog search. Times are preferences, never reservations.
  function visitIntent(words){
    const t=norm(words);
    if(/\b(?:no quiero|no deseo|no me interesa|no puedo|no necesito|no (?:agendes|agendar|coordines|coordinar))\b.{0,40}\b(?:visita|agend|coordina)/.test(t)||/\b(?:cancelar|cancela|anular)\b.{0,25}\bvisita\b/.test(t))return false;
    return /\b(?:agend(?:ar(?:me|te|la|lo|nos)?|ame|ala|alo|emos|a|es|en)|coordin(?:ar(?:me|te|la|lo|nos)?|ame|ala|emos|a|es|en)|program(?:ar(?:me|la|lo)?|ame|a|emos)|reserv(?:ar(?:me|la|lo)?|ame|a|emos)|solicit(?:ar(?:me|la|lo)?|a|emos))\b.{0,65}\bvisitas?\b/.test(t)||
      /\b(?:visitar(?:la|lo|me)?|visitemos|agendemos|agendarla|agendarlo|agendarme|coordinemos)\b/.test(t)||
      /\b(?:quiero|me gustaria|puedo|podemos|podria|necesito|quisiera)\b.{0,35}\b(?:una |la )?visita\b/.test(t)||
      /^(?:si[, ]+)?(?:agendar|coordinar|programar|reservar)(?:[.!? ]*)$/.test(t.trim());
  }
  const VISIT_WEEKDAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  function chileVisitDate(now=new Date()){
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
    return new Date(Date.UTC(+p.year,+p.month-1,+p.day));
  }
  function visitDayLabel(date,today){
    const delta=Math.round((date-today)/86400000);
    return (delta===0?'Hoy':delta===1?'Mañana':VISIT_WEEKDAYS[date.getUTCDay()])+' '+date.getUTCDate()+'/'+(date.getUTCMonth()+1);
  }
  function visitPreferences(words,now=new Date()){
    const t=norm(words),today=chileVisitDate(now),out={};
    const plus=n=>new Date(today.getTime()+n*86400000);
    let date=null;
    const numeric=t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
    if(numeric){const d=+numeric[1],m=+numeric[2],y=numeric[3]?(+numeric[3]<100?2000+ +numeric[3]:+numeric[3]):today.getUTCFullYear();const dt=new Date(Date.UTC(y,m-1,d));if(!numeric[3]&&dt<today)dt.setUTCFullYear(y+1);if(dt.getUTCDate()===d&&dt.getUTCMonth()===m-1&&dt>=today)date=dt;}
    if(!date){
      if(/\bpasado manana\b/.test(t))date=plus(2);
      else if(/\bmanana\b/.test(t)&&!/\b(?:de|por|en) la manana\b/.test(t.replace(/\bmanana\b(?=.*\bmanana\b)/,'dia siguiente')))date=plus(1);
      else if(/\bmanana\b.*\b(?:de|por|en) la manana\b/.test(t))date=plus(1);
      else if(/\bhoy\b/.test(t))date=today;
      else{const day=VISIT_WEEKDAYS.findIndex(d=>new RegExp('\\b'+norm(d)+'\\b').test(t));if(day>=0){let diff=(day-today.getUTCDay()+7)%7;if(diff===0||/\b(?:proximo|siguiente)\b/.test(t)&&diff===0)diff=7;date=plus(diff);}}
    }
    if(date)out.dia=visitDayLabel(date,today);
    const hourWords={una:1,uno:1,un:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12};
    let hour=null,minute=0;
    const m=t.match(/\b(?:a las?|para las?|tipo|sobre las?)\s+(\d{1,2}|una|uno|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?::([0-5]\d)|\s+y\s+(media|cuarto|quince|treinta|cuarenta y cinco))?\b/)||t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if(m){hour=hourWords[m[1]]??Number(m[1]);minute=m[2]?Number(m[2]):({media:30,cuarto:15,quince:15,treinta:30,'cuarenta y cinco':45}[m[3]]||0);}
    else if(/\bmediodia\b|\bmedio dia\b/.test(t))hour=12;
    else if(/\bmedianoche\b/.test(t))hour=0;
    if(hour!=null){
      if(/\b(?:de la tarde|de la noche|p\s*\.?\s*m\.?)\b/.test(t)&&hour<12)hour+=12;
      if(/\b(?:de la manana|a\s*\.?\s*m\.?)\b/.test(t)&&hour===12)hour=0;
      if(/\b(?:del dia|del mediodia|del medio dia)\b/.test(t)&&hour===12)hour=12;
      if(hour>=0&&hour<=23)out.hora=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
    }
    return out;
  }
  function visitOptions(preferred={}){
    const p=typeof preferred==='string'?(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(preferred)?{hora:preferred}:visitPreferences(preferred)):preferred||{};
    const days=[...new Set([...(p.dia?[p.dia]:[]),...nextDays(),'Por coordinar'])];
    const hours=[...new Set([...(p.hora?[p.hora]:[]),'10:00','11:30','12:00','16:30','18:30','Por coordinar'])];
    return {p,days,hours};
  }
  function visitReply(p){
    return p.dia&&p.hora?'Perfecto, '+p.dia.toLowerCase()+' a las '+p.hora+'. Completa tus datos para solicitar la visita.':
      p.dia?'Perfecto, '+p.dia.toLowerCase()+'. Completa tus datos y el horario.':
      p.hora?'Perfecto, a las '+p.hora+'. Completa tus datos y el día.':'Te dejé el formulario para solicitar la visita.';
  }
  /* ---------- formulario de visita contextual ---------- */
  function showVisitForm(x,preferred={}){
    if(!x)return;
    if(call){call.viewer?.close();compactVoice();call.known.add(x.id);call.selected=x.id;}
    S.viewing=x.id;S.flow=null;S.await=null;
    const {p,days:dayList,hours}=visitOptions(preferred);
    const existing=Array.from(msgs.querySelectorAll('form[data-visit-form]')).find(el=>el.dataset.visitForm===x.id);
    if(existing){for(const [key,value] of Object.entries(p)){const field=existing.elements[key];if(!field||!value)continue;if(!Array.from(field.options).some(o=>o.value===value))field.add(new Option(value,value));field.value=value;for(const option of field.options){option.defaultSelected=option.value===value;}}save();scrollMessageIntoView(existing,'nearest');return;}
    msgs.querySelectorAll('form[data-visit-form]').forEach(el=>el.parentElement.remove());
    const opt=(value,selected)=>'<option'+(value===selected?' selected':'')+'>'+esc(value)+'</option>';
    const days=dayList.map(d=>opt(d,p.dia||'Por coordinar')).join('');
    const hourOptions=hours.map(h=>opt(h,p.hora||'Por coordinar')).join('');
    add(esc(visitReply(p))+' La visita queda pendiente de confirmación.');
    block('<form class="zw-visit-form" data-visit-form="'+esc(x.id)+'"><strong>Agendar visita</strong><small>'+esc(x.t)+' · '+esc(x.c)+'</small><label>Nombre completo<input name="nombre" autocomplete="name" maxlength="100" required placeholder="Tu nombre"></label><label>Teléfono / WhatsApp<input name="tel" type="tel" autocomplete="tel" maxlength="25" required placeholder="+56 9 1234 5678"></label><label>Día preferido<select name="dia" required>'+days+'</select></label><label>Horario preferido<select name="hora" required>'+hourOptions+'</select></label><label class="zw-visit-consent"><input type="checkbox" name="consent" required> Autorizo compartir estos datos para coordinar mi visita.</label><button type="submit">Continuar por WhatsApp</button><small>La visita está sujeta a confirmación. El mensaje se prepara para que tú lo envíes en WhatsApp.</small></form>');
  }
  function visitWhatsAppUrl(v,x){
    const price=x.uf!=null?'UF '+nf.format(x.uf):money(x.p);
    const lines=['Hola, quiero más información sobre esta propiedad: '+x.t,
      'Quiero coordinar una visita.','Comuna: '+x.c,'Valor: '+price+(x.op==='arriendo'?' / mes':''),
      'Nombre: '+v.nombre,'Teléfono: '+v.tel,'Día preferido: '+v.dia,'Horario preferido: '+v.hora,
      'Ficha: '+new URL(x.href,location.origin).href,'¿Me pueden confirmar disponibilidad y horario?'];
    return '/.netlify/functions/property-whatsapp?text='+encodeURIComponent(lines.join('\n'));
  }
  function visitWhatsAppChip(v,x){return {t:'Abrir WhatsApp para coordinar visita',href:visitWhatsAppUrl(v,x),blank:true,cls:'wa'};}
  async function contextVisit(direct=false){
    const id=pagePropertyId();if(!id)return;
    if(!await ensureCatalog()){bot('No pude verificar esta ficha. Inténtalo de nuevo o habla con un ejecutivo.',()=>chips([{t:'Reintentar',act:'pagevisit'},{t:'Hablar con un ejecutivo',act:'human'}]));return;}
    const x=byId(id);if(!x){bot('Esta ficha no está disponible en el catálogo actual.',()=>chips([{t:'Hablar con un ejecutivo',act:'human'},{t:'Ver otras propiedades',q:'busco arriendo'}]));return;}
    S.viewing=x.id;
    if(direct){S.contextOffer=id;save();return showVisitForm(x);}
    if(S.contextOffer===id)return;
    S.contextOffer=id;save();
    const subject=/departamento|\bdepto\b/i.test(x.t)?'este departamento':/\bcasa\b/i.test(x.t)?'esta casa':'esta propiedad';
    add('¿Te gustaría agendar una visita a '+subject+'?');
    chips([{t:'Sí, agendar visita',act:'visit',id:x.id,cls:'pri'},{t:'Ver otras propiedades',q:'busco '+(x.op==='venta'?'comprar':'arriendo')}]);
  }
  /* ---------- WhatsApp alternado ---------- */
  function waNum(){let i=0;try{i=+localStorage.getItem('cg_wa_turno')||0;localStorage.setItem('cg_wa_turno',String((i+1)%WA.length));}catch(e){}return WA[i%WA.length];}
  function summary(){
    const p=S.prefs,lines=['Hola, vengo desde Zumi en corretajeguzman.com.'];
    if(S.owner){const d=S.owner;lines.push('Quiero arrendar mi propiedad: '+d.tipo+' '+d.dormb+' en '+d.direccion+', '+d.comuna+'. Valor esperado '+d.valor+'. Disponible: '+d.dispo+'.','Soy '+d.nombre+', mi teléfono es '+d.tel+'.');}
    else{if(know())lines.push('Busco: '+know()+'.');
      const ids=S.last.slice(0,2).map(byId).filter(Boolean);if(ids.length)lines.push('Me interesa: '+ids.map(x=>x.t+' ('+x.c+')').join(' y ')+'.');
      if(S.alert)lines.push('Quiero que me avisen cuando llegue una propiedad con estas preferencias.');
      if(S.visit)lines.push('Quiero visitar el '+S.visit.dia+' a las '+S.visit.hora+'. Soy '+S.visit.nombre+' ('+S.visit.tel+').');}
    return lines.join('\n');
  }
  let sendingVisit=false;
  async function submitVisit(){const v=S.visit,x=v&&byId(v.id);if(!x||sendingVisit)return; if(v.sent)return bot('Esta solicitud ya fue registrada. Está pendiente de confirmación.');sendingVisit=true;try{const r=await fetch('/.netlify/functions/lead-propiedad',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nombre:v.nombre,telefono:v.tel,propiedad:x.t,operacion:x.op,comuna:x.c,url:location.origin+x.href,codigo:x.id,mensaje:'Solicitud de visita desde Zumi. Preferencia: '+v.dia+' '+v.hora+'; pendiente de confirmación.'})});const j=await r.json();if(!r.ok||!j.ok)throw Error();v.sent=true;metric('visit_sent',null,x.c);save();bot('Solicitud enviada. Tu visita queda pendiente de confirmación por un ejecutivo.',()=>chips([visitWhatsAppChip(v,x)]));}catch{bot('No pude registrar tu solicitud. Puedes reintentar o enviarla por WhatsApp.',()=>chips([{t:'Reintentar',act:'vconfirm'},visitWhatsAppChip(v,x)]));}finally{sendingVisit=false;}}
  function handoff(){
    const txt=summary();
    bot('Te conecto con un ejecutivo. Preparé este resumen para que no tengas que repetir nada — revísalo antes de enviar:',()=>{
      block('<div class="zw-sum" style="padding:12px 14px;font-size:13px;white-space:pre-line;color:var(--zk2)">'+esc(txt)+'</div>');
      chips([{t:'Abrir WhatsApp con este resumen',act:'wa',cls:'wa'},'Volver al inicio']);
    });
  }

  /* ---------- comparar / favoritos / alertas ---------- */
  function compare(ids){
    const list=(ids||S.last).slice(0,3).map(byId).filter(Boolean);
    if(list.length<2){bot('Primero te muestro algunas propiedades y luego las comparamos.',()=>chips(['Busco arriendo']));return;}
    const rent=list[0].op==='arriendo';
    const vals=k=>list.map(x=>x[k]);
    const best=(k,lo)=>{const v=vals(k);const b=lo?Math.min(...v):Math.max(...v);return v.map(x=>x===b);};
    const row=(lab,f,bm)=>'<tr><td>'+lab+'</td>'+list.map((x,i)=>'<td'+(bm&&bm[i]?' class="best"':'')+'>'+f(x)+'</td>').join('')+'</tr>';
    const tot=list.map(x=>(x.p||0)+(x.gc||0)),tb=tot.map(t=>t===Math.min(...tot));
    bot('Aquí tienes la comparación. En verde, lo más conveniente:',()=>{
      block('<div class="zw-cmp"><table><tr><th></th>'+list.map((x,i)=>'<th>Opción '+(i+1)+'</th>').join('')+'</tr>'+
        row('Comuna',x=>esc(x.c))+
        (rent?row('Arriendo',x=>x.uf!=null?'UF '+nf.format(x.uf):money(x.p))+row('G. común',x=>x.gc==null?'Por confirmar':money(x.gc))+'<tr><td>Total</td>'+list.map((x,i)=>'<td'+(tb[i]?' class="best"':'')+'>'+(x.gc==null||x.p==null?'Por confirmar':money(tot[i]))+'</td>').join('')+'</tr>':row('Precio',x=>x.uf!=null?'UF '+nf.format(x.uf):money(x.p)))+
        row('Dorm.',x=>x.d,best('d'))+row('Baños',x=>x.b,best('b'))+row('Estac.',x=>x.e||'—',best('e'))+(rent?row('Mascotas',x=>x.pets==null?'Consultar':x.pets?'Sí':'No'):'')+'</table></div>');
      chips(list.map((x,i)=>({t:'Abrir opción '+(i+1),href:x.href})).concat([{t:'Agendar visita',act:'visit',id:list[0].id}]));
    });
  }
  function favs(){
    const list=S.favs.map(byId).filter(Boolean);
    if(!list.length){bot('Aún no guardas favoritos. Toca el corazón en cualquier propiedad para guardarla aquí.');return;}
    bot('Tus favoritos ('+list.length+'):',()=>{block('<div class="zw-cards">'+list.map(card).join('')+'</div>');S.last=list.map(x=>x.id);chips([{t:'Comparar favoritos',act:'compare'}]);});
  }
  function alertFlow(){
    bot('¡Claro! Te aviso apenas ingrese una propiedad con: <b>'+esc(know()||'tus preferencias')+'</b>. ¿Me autorizas a contactarte por WhatsApp para eso?',()=>chips([{t:'Sí, avísenme',act:'alertok',cls:'pri'},'No por ahora']));
  }

  /* ---------- intención libre ---------- */
  function route(t){
    const s=norm(t), o=parse(t);
    if(S.await==='calc'||/cuanto puedo comprar|capacidad|credito hipotecario|me alcanza|gano |ganamos|mi renta|mi sueldo|puedo comprar|complemento renta|complementar/.test(s)){
      const mo=parseMoney(t);
      if(/complemento renta|complementar/.test(s)&&!mo.renta&&!mo.solo){S.await='calc';save();return bot('¡Buena idea! Suma tu renta y la de la otra persona y dime el total (ej: <i>entre los dos ganamos 2.400.000</i>).');}
      const renta=mo.renta||(S.await==='calc'?mo.solo:null);
      if(renta)return calcResult(renta,mo.pie||(S.calc&&S.calc.pie));
      if(S.await!=='calc')return startCalc();
    }
    if(S.flow&&!/^(volver al inicio|cancelar|hablar con|ejecutivo|persona)/.test(s)){
      if(S.flow.name==='rent'||S.flow.name==='buy'){Object.assign(S.prefs,o);if(Object.keys(o).length>1){S.flow.step++;save();return nextStep();}}
      return flowInput(t);
    }
    if(/volver al inicio|nueva conversacion|empezar de nuevo/.test(s)){S.flow=null;save();return menu(true);}
    if(/persona|ejecutivo|humano|asesor/.test(s))return handoff();
    if(/vender mi|quiero vender/.test(s))return bot('¡Te ayudamos a vender! Cuéntame algunos datos y un ejecutivo te contactará con una tasación referencial.',()=>{S.flow={name:'owner',step:0,data:{op:'venta'}};save();nextStep();});
    if(/arrendar mi|mi propiedad|mi depto|mi departamento|publicar/.test(s)){switchSection('propietario');return sectionMenu();}
    if(/llevame|ir a|abre los|abre las|muestrame los/.test(s)){
      const dest=/arriendo/.test(s)?'arriendos':/proyecto/.test(s)?'proyectos':/parcela/.test(s)?'parcelas':/formulario|propietario|solicitud/.test(s)?'solicitud':/venta|comprar/.test(s)?'ventas':null;
      if(dest){bot('¡Vamos! Te llevo ahí. Seguiré aquí mismo si necesitas algo.',()=>{setTimeout(()=>{location.href=PAGES[dest];},700);});return;}
    }
    let m;
    if(m=s.match(/\b(primera|segunda|tercera|1ra|2da|3ra|ultima)\b/)){
      const idx={primera:0,'1ra':0,segunda:1,'2da':1,tercera:2,'3ra':2,ultima:S.last.length-1}[m[1]];const x=byId(S.last[idx]);
      if(x){if(/visita|agendar/.test(s))return act('visit',x.id);bot('Abro <b>'+esc(x.t)+'</b>. La conversación sigue disponible aquí.',()=>{S.viewing=x.id;save();setTimeout(()=>{location.href=x.href;},700);});return;}
    }
    if(/mas barat/.test(s)){const cur=S.last.map(byId).filter(x=>x&&x.p);if(cur.length){S.prefs.budget=Math.min(...cur.map(x=>x.p))-1;delete S.prefs.comuna;}return rent();}
    if(/mascota/.test(s)){const x=byId(S.viewing)||byId(S.last[0]);return x?bot('<b>'+esc(x.t)+'</b> '+(x.pets?'acepta mascotas ✓.':'no tiene registrado que acepte mascotas. Puedo consultarlo con un ejecutivo.'),()=>chips(x.pets?[{t:'Agendar visita',act:'visit',id:x.id},'Ver otras que acepten']:[{t:'Consultar con un ejecutivo',act:'human'},'Ver otras que acepten'])):(S.prefs.pets=true,rent());}
    if(/gasto comun|gastos comunes/.test(s)){const list=S.last.map(byId).filter(Boolean);return list.length?bot(list.map((x,i)=>(i+1)+'. '+esc(x.t)+': <b>'+(x.gc==null?'Por confirmar':money(x.gc))+'</b>').join('<br>')):bot('Los gastos comunes dependen de cada propiedad. Busquemos una y te los muestro.',()=>chips(['Busco arriendo']));}
    if(/cuanto necesito|requisito|que necesito/.test(s))return bot('Para arrendar normalmente se pide (referencial, según cada propietario):<br>• Renta líquida de ~3 veces el arriendo<br>• 1 mes de garantía + 1 mes adelantado<br>• Liquidaciones y DICOM sin protestos o un aval',()=>chips(['Busco arriendo',{t:'Hablar con un ejecutivo',act:'human'}]));
    if(/compar/.test(s))return compare();
    if(/favorit/.test(s))return favs();
    if(/parcela/.test(s))return projects('parcela');
    if(/proyecto|nuevo|en verde|entrega inmediata/.test(s))return bot('Te presento los proyectos que comercializamos. ¿Buscas para vivir o para invertir?',()=>chips([{t:'Para vivir',act:'proj',id:'vivir'},{t:'Para invertir',act:'proj',id:'invertir'},{t:'Parcelas',act:'proj',id:'parcela'}]));
    if(/compra|comprar|venta/.test(s)){Object.assign(S.prefs,o);return startFlow('buy');}
    if(/arriend|busco|depto|departamento|casa|lucas|dorm/.test(s)||o.comuna||o.budget){Object.assign(S.prefs,o);return startFlow('rent');}
    if(/ampliar presupuesto/.test(s)){S.prefs.budget=Math.round((S.prefs.budget||400000)*1.15);return rent();}
    if(/otras comunas|cambiar comuna/.test(s)){delete S.prefs.comuna;save();return startFlow('rent');}
    if(/cambiar presupuesto/.test(s)){delete S.prefs.budget;delete S.prefs.uf;save();return startFlow(S.last[0]&&byId(S.last[0])&&byId(S.last[0]).op==='venta'?'buy':'rent');}
    if(/ver mas propiedades|ver otras/.test(s)){const shown=new Set(S.last);const more=R.filter(x=>!shown.has(x.id)).slice(0,3);return bot('Aquí tienes más opciones:',()=>{showCards(more);chips(['Algo más barato',{t:'Comparar',act:'compare'}]);});}
    if(/hola|buenas/.test(s))return bot('¡Hola! 😊 ¿Buscas arrendar, comprar o quieres publicar tu propiedad?',()=>chips(['Busco arriendo','Busco comprar','Arrendar mi propiedad']));
    bot('No estoy seguro de haberte entendido. Puedo buscar propiedades, contarte de nuestros servicios o conectarte con un ejecutivo.',()=>chips(['Busco arriendo','Busco comprar','Proyectos nuevos',{t:'Hablar con un ejecutivo',act:'human'}]));
  }
  /* ---------- puente con la IA (OpenAI vía servidor) ----------
     Si window.ZUMI_AI_ENDPOINT existe, cada mensaje se envía al servidor.
     El servidor responde { text, actions:[...] } y Zumi lo dibuja.
     Si falla o no hay endpoint, usa las reglas locales (route). */
  const AI='/.netlify/functions/zumi-conversar';
  S.hist=S.hist||[];
  function render(a){
    if(!a||!a.type)return;
    const T=a.type;
    if(T==='cards'){const list=(a.items||[]).map(x=>typeof x==='string'?(byId(x)||PROJ.find(p=>p.id===x)):x).filter(Boolean);if(list.length)showCards(list);}
    else if(T==='chips')chips(a.items||[]);
    else if(T==='calc')calcResult(a.renta,a.pie);
    else if(T==='visit')act('visit',a.id);
    else if(T==='handoff')handoff();
    else if(T==='compare')compare();
    else if(T==='prefs'){Object.assign(S.prefs,a.prefs||{});save();}
    else if(T==='navigate'&&a.page){const u=PAGES[a.page]||a.url;if(u)setTimeout(()=>{location.href=u;},700);}
    else if(T==='lead'){try{fetch('/api/lead-zumi',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({origen:'Zumi',pagina:location.pathname,prefs:S.prefs},a.data||{}))});}catch(e){}}
  }
  async function askAI(v,domain=''){
    const ctrl=new AbortController(),to=setTimeout(()=>ctrl.abort(),38000);
    const t=block('<div class="zw-typing"><span class="zw-tav"><img src="'+ZUMI_IMG+'" alt=""></span><i></i><i></i><i></i></div>');pose('think');
    try{
      const r=await fetch(AI,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctrl.signal,
        body:JSON.stringify({message:v.slice(0,1000),history:(S.hist||[]).slice(-8).map(m=>({role:m.role,content:String(m.content).slice(0,750)})),section:domain||undefined,focus:domain?sectionFocus():undefined,propertyId:pagePropertyId()||S.viewing||null})});
      clearTimeout(to);if(!r.ok)throw new Error('ai '+r.status);
      const j=await r.json();await catalogReady;t.remove();j.text=typeof j.reply==='string'?j.reply.replace(/(?:\bID\s*:\s*)?\brec[A-Za-z0-9]{14}\b/gi,'').trim():'';
      const ids=Array.isArray(j.ids)?j.ids.filter(id=>domain?sectionRows(domain).some(x=>x.id===id):byId(id)):[];
      j.actions=[...(ids.length?[{type:'cards',items:ids}]:[]),{type:'chips',items:[{t:'Hablar con un ejecutivo',act:domain?'sectioncontact':'human'},...(domain==='proyectos'&&sectionFocus()?[{t:'Cotizar este proyecto',act:'projectquote',id:sectionFocus(),cls:'pri'}]:[]),...(domain&&SECTION_UI[domain]?[{t:'Ver sección',href:SECTION_UI[domain].url}]:[])]}];
      const histKey='hist';
      S[histKey]=(S[histKey]||[]).concat({role:'user',content:v},...(j.text?[{role:'assistant',content:j.text}]:[])).slice(-16);
      if(j.text){void say(j.text,false);pose('speak');const d=document.createElement('div');d.className='zw-m bot';msgs.appendChild(d);
        stream(d,esc(j.text.replace(/\[([^\]]+)\]\(([^)]+)\)/g,"$1")).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>"),()=>{fbBar(d);(j.actions||[]).forEach(render);pose('wait');save();});}
      else{(j.actions||[]).forEach(render);save();}
    }catch(e){clearTimeout(to);t.remove();
      add('Tuve un problema para responder. ¿Lo intentamos de nuevo o prefieres hablar con un ejecutivo?','sys');
      chips([{t:'Reintentar',q:v},{t:'Hablar con un ejecutivo',act:'human'}]);pose('wait');save();}
  }
  function textCatalogSearch(v,u,previous){
    if(!catalogAvailable)return bot('No pude verificar el catálogo en este momento. Inténtalo nuevamente.',()=>chips([{t:'Reintentar',q:v}]));
    const f=mergedSearchFilters(previous,u,v);
    S.flow=null;S.await=null;S.viewing=null;applyVoiceFilters(f);
    const result=searchOptions(ALL,f),matches=prioritizePage(result.exact);metricSearch(f,matches.length,'text');
    const wantsVisit=/\b(?:agendar|coordinar|solicitar|reservar)\b.{0,35}\bvisita\b/.test(norm(v));
    if(matches.length){
      return bot(esc(spokenSearchResult(matches.slice(0,6),matches.length,f,false)),()=>{showCards(matches.slice(0,6));chips([...(f.comuna?[]:['Cambiar comuna']),...(f.operacion==='rent'?[rentalCta()]:[])]);});
    }
    if(result.alternatives.length)return bot(esc(alternativeDescription(result,f)),()=>{showCards(result.alternatives);chips(searchResultChips(f,result));});
    S.last=[];save();
    return bot(esc(searchNoResult(f)),()=>chips(searchResultChips(f,result)));
  }
  function nearbyCategory(v){const t=norm(v);const category=[[/supermercado/,'supermercados'],[/farmacia/,'farmacias'],[/colegio|escuela/,'colegios'],[/universidad/,'universidades'],[/hospital|clinica/,'hospitales'],[/parque|plaza/,'parques'],[/gimnasio/,'gimnasios'],[/mall|centro comercial/,'centros_comerciales']].find(([re])=>re.test(t))?.[1];return category||(/\b(?:cerca|cercan[oa]s?|alrededor|entorno|barrio|proxim[oa]s?)\b/.test(t)?'general':'');}
  async function nearbyForProperty(id,category){
    const p=byId(id);if(!p)return bot('No pude identificar la propiedad.');
    if(category==='metro'){const stations=Array.isArray(p.nearbyMetro)?p.nearbyMetro:[];return bot('<b>Metro cercano a '+esc(p.t)+'</b><br>'+(stations.length?stations.slice(0,3).map(x=>esc(x.name)+' — '+Number(x.distanceMeters)+' m').join('<br>')+'<br>Distancias aproximadas en línea recta.':'No tengo estaciones verificadas para esta ubicación.'));}
    if(category==='general'){const cats=['supermercados','farmacias','colegios','parques'];const results=await Promise.allSettled(cats.map(async category=>{const r=await fetch('/.netlify/functions/zumi-nearby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,category}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error();return r.json();}));const labels=['🛒 Comercio y supermercados','💊 Farmacias','🎓 Educación','🌳 Parques y plazas'];const group=(label,body)=>'<div style="border-top:1px solid rgba(128,128,128,.22);padding:9px 0 7px"><b>'+label+'</b><div style="margin-top:4px;line-height:1.55">'+body+'</div></div>';const lines=results.map((r,i)=>group(labels[i],r.status==='fulfilled'?((r.value.places||[]).slice(0,2).map(x=>esc(x.name)+' · '+Number(x.distanceMeters)+' m'+(Array.isArray(x.attributions)?x.attributions.map(a=>' · '+esc(a.provider||'')).join(''):'')).join('<br>')||'Sin resultados en el radio consultado.'):'No pude verificar esta categoría.'));const metro=Array.isArray(p.nearbyMetro)&&p.nearbyMetro.length?[group('🚇 Metro',p.nearbyMetro.slice(0,1).map(x=>esc(x.name)+' · '+Number(x.distanceMeters)+' m').join('<br>'))]:[];return bot('<div style="padding-bottom:8px"><b>Entorno de '+esc(p.dir||p.t)+'</b></div>'+[...metro,...lines].join('')+'<div style="font-size:11px;opacity:.75;padding-top:7px">Distancias aproximadas en línea recta. Fuente de servicios: Google Maps.</div>');}
    try{const r=await fetch('/.netlify/functions/zumi-nearby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,category}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error();const j=await r.json();
    if(!j.places?.length)return bot('No encontré '+esc(category.replaceAll('_',' '))+' dentro del radio consultado para esta propiedad.');
    const items=j.places.map(x=>esc(x.name)+' — '+Number(x.distanceMeters)+' m'+(Array.isArray(x.attributions)?x.attributions.map(a=>' · '+esc(a.provider||'')).join(''):''));
    const headings={supermercados:'🛒 Supermercados',farmacias:'💊 Farmacias',colegios:'🎓 Colegios y educación',universidades:'🎓 Universidades',hospitales:'🏥 Salud',parques:'🌳 Parques y plazas',gimnasios:'🏋️ Gimnasios',centros_comerciales:'🛍️ Centros comerciales'};return bot('<b>'+esc(p.dir||p.t)+'</b><div style="border-top:1px solid rgba(128,128,128,.22);margin-top:8px;padding-top:8px"><b>'+esc(headings[category]||category)+'</b><div style="line-height:1.6;margin-top:5px">'+items.join('<br>')+'</div></div><div style="font-size:11px;opacity:.75;margin-top:8px">Distancias aproximadas en línea recta. Fuente: Google Maps.</div>');
    }catch{return bot('No pude verificar los servicios cercanos en este momento.');}
  }
  async function ask(t){const v=String(t).trim();if(!v)return;
    if(!call||rentalIntent(v))metric('message');if(rentalIntent(v)){add(esc(v),'me');return showRentalForm();}
    const pId=pagePropertyId(),lastBot=Array.from(msgs.querySelectorAll('.zw-m.bot')).pop()?.textContent||'';
    if(!call&&(section==='proyectos'||sectionFromPath(location.pathname,location.search)==='proyectos'||quoteProjectId(v))&&quoteIntent(v)){S.flow=null;S.await=null;add(esc(v),'me');return showProjectQuote(quoteProjectId(v,sectionFocus()));}
    if(!call&&!specialist()&&visitIntent(v)){add(esc(v),'me');if(!await ensureCatalog())return bot('No pude verificar la propiedad. Intenta nuevamente.');const ref=visitReference(v,searchContext());if(ref.kind==='visit')return propertySelectionText(v,{...ref,preferences:visitPreferences(v)});if(ref.kind==='addressMissing')return propertySelectionText(v,ref);return bot('¿Cuál propiedad quieres visitar? Indícame su precio o número.');}
    if(!call&&!specialist()&&!S.await&&(!S.flow||['rent','buy'].includes(S.flow.name))&&(S.last?.length||S.viewing||pId)){await ensureCatalog();if(catalogAvailable){const ref=currentReference(v,searchContext());if(ref){add(esc(v),'me');return propertySelectionText(v,ref);}}}
    if(!call){const category=nearbyCategory(v),q=norm(v);const contextual=category&&(!/\b(?:metro|linea)\b/.test(q)||/\b(?:tiene|queda|hay|entorno)\b/.test(q))&&!/\b(?:busco|quiero|necesito)\s+(?:un|una|alguna|algun)?\s*(?:departamento|casa|propiedad|arriendo|local)\b/.test(q)&&(!/\b(?:casa de|departamento de)\b/.test(q)||/\b(?:tiene|queda|hay)\b/.test(q));if(contextual){add(esc(v),'me');await ensureCatalog();const cards=Array.from(msgs.querySelectorAll('.zw-cards')).pop();const ids=cards?[...new Set(Array.from(cards.querySelectorAll('[data-id]')).map(e=>e.dataset.id).filter(x=>byId(x)))]:[];const named=ALL.filter(p=>{const addr=norm(p.dir).match(/(?:^|\b)([a-z]+(?:\s+[a-z]+){0,4})\s+(\d{2,6})\b/);if(!addr)return false;const words=addr[1].split(/\s+/);return q.includes(words[words.length-1]+' '+addr[2]);});const deictic=/\b(?:esta|este|esto|aqui|la actual|el actual)\b/.test(q);const id=(pId&&deictic)?pId:named.length===1?named[0].id:named.length>1?null:pId||S.viewing||(ids.length===1?ids[0]:!cards&&S.last?.length===1?S.last[0]:null);if(!id)return bot('¿De cuál propiedad quieres conocer el entorno? Abre su ficha o selecciona una opción.');S.viewing=id;save();return nearbyForProperty(id,/\bmetro\b/.test(q)&&category==='general'?'metro':category);}}
    
    if(!call&&/\b(?:metro|linea\s*[1-6][ab]?|l[1-6][ab]?)\b/.test(norm(v))&&!['visit','owner'].includes(S.flow?.name)){add(esc(v),'me');await ensureCatalog();const previous=searchContext();S.await=null;S.flow=null;return textCatalogSearch(v,userSearchCriteria(v,ALL,false),previous);}
    if(!call&&pId&&!S.flow&&(/^(?:si|claro|por supuesto|me gustaria|dale|bueno)[.!\s]*$/.test(norm(v))&&/^¿Te gustaría agendar una visita/.test(lastBot)||/^(?:si[, ]+)?(?:quiero |me gustaria |podemos )?(?:agendar|coordinar|solicitar) (?:una |la |mi )?visita(?: a (?:esta propiedad|este departamento|esta casa))?[.!?]*$/.test(norm(v)))){
      add(esc(v),'me');return contextVisit(true);
    }
    if(call&&S.flow?.name!=='visit'){if(kattyMode(call)||call.verifiedTTS){stopKattyCall(call);call.verifiedTTS=false;}clearForcedVoice(call);call.turn=(call.turn||0)+1;call.needsResponse=false;call.nextSocialLine=null;call.nextSpokenSearch=null;call.lastUser=v;call.transcriptionPending=false;call.transcriptReady?.();add(esc(v),'me');voiceHistory('user',v);voiceSend(call,{type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:v}]}});acceptVoiceTurn(call,v);return;}add(esc(v),'me');const next=explicitSectionSwitch(v)||(/administracion|administrar mi propiedad/.test(norm(v))?'admin':/planes de arriendo|publicar mi propiedad/.test(norm(v))?'propietario':/postular.*corredor|ser corredor/.test(norm(v))?'corredor':/parcelas|terrenos/.test(norm(v))?'parcelas':/proyectos nuevos|proyectos inmobiliarios/.test(norm(v))?'proyectos':'');if(!S.flow&&next&&next!==section){switchSection(next);if(section==='home')return menu(true);if(section==='propietario'&&ownerIntent(v)==='form')return showOwnerForm(v);if(specialist()||section==='ventas'){sectionMenu();if(specialist()&&!explicitSectionSwitch(v))return askSpecial(v);return;}}if(section==='propietario'&&ownerIntent(v)){S.flow=null;S.await=null;return askSpecial(v);}if(specialist()&&!S.flow&&!S.await)return askSpecial(v);await ensureCatalog();const previous=searchContext();const waitingBudget=S.flow?.name==='rent'&&FLOWS.rent[S.flow.step]?.k==='budget';const u=userSearchCriteria(v,ALL,waitingBudget);if(!S.await&&(!S.flow||['rent','buy'].includes(S.flow.name))&&(/\b(?:metro|linea\s*[1-6]|l[1-6][ab]?)\b/.test(norm(v))||catalogSearchIntent(v,u,previous,waitingBudget))){if(searchCorrection(v,previous))await ensureCatalog(true);return textCatalogSearch(v,u,previous);}if(S.flow||S.await||/compar|favorit|mas barat|ver mas propiedades|gastos comunes|gasto comun|volver al inicio|nueva conversacion|empezar de nuevo|arrendar mi propiedad|proyectos nuevos|parcela|cuanto puedo comprar|me alcanza|hablar con|ejecutivo|cambiar presupuesto|cambiar comuna|ampliar presupuesto|otras comunas/i.test(norm(v)))return route(v);    Object.assign(S.prefs,parse(v));save();return askAI(v);}
  window.Zumi=Object.assign(window.Zumi||{},{render,ask,open:()=>open(),state:()=>S,release:ZUMI_RELEASE,context:pageCtx});

  /* ---------- acciones de botones ---------- */
  function act(a,id,el){
    if(a==='projectquote')return showProjectQuote(id);
    if(a==='start'&&id==='buy'){add('Comprar','me');return bot('¿Qué te gustaría comprar?',()=>chips([{t:'Propiedades en venta',q:'busco comprar'},{t:'Proyectos nuevos',q:'proyectos nuevos'}]));}
    if(a==='start'&&id==='parcel'){add('Parcelas','me');switchSection('parcelas');return sectionMenu();}
    if(a==='sectionhome'){switchSection('home');return menu(true);}
    if(a==='rentalform')return showRentalForm();
    if(a==='ownerform')return showOwnerForm(id||'');
    if(a==='ownerplans')return showOwnerPlans();
    if(a==='start'&&id==='owner'){add('Arrendar mi propiedad','me');switchSection('propietario');return sectionMenu();}
    if(a==='sectioncontact')return sectionContact();
    if(a==='start'&&id==='others'){add('Otros servicios','me');return bot('También te podemos ayudar con:<br>• <b>Administración de propiedades</b>: cobramos el arriendo, pagamos al propietario y enviamos la liquidación cada mes.<br>• <b>Ser corredor</b>: trabaja con nuestra cartera de propiedades y tu propio portal.',()=>chips([{t:'Administración de propiedades',href:'/Administracion%20de%20Propiedades%20-%20Corretaje%20Guzman.html'},{t:'Quiero ser corredor',href:'/Se%20Corredor%20-%20Corretaje%20Guzman.html'},{t:'Hablar con un ejecutivo',act:'human'}]));}
    if(a==='start'){const map={owner:'owner',rent:'rent',buy:'buy'};if(id==='proj'){add('Proyectos nuevos','me');return route('proyectos nuevos');}add(esc(el&&el.dataset.label||id),'me');return startFlow(map[id]);}
    if(a==='fav'){const i=S.favs.indexOf(id);if(i>=0)S.favs.splice(i,1);else S.favs.push(id);root.querySelectorAll('.fav[data-id="'+id+'"]').forEach(b=>b.classList.toggle('on',i<0));save();if(i<0)pose('success',1200);return;}
    if(a==='view'){metric('property_view');S.viewing=id;close();return;}
    if(a==='pagevisit')return contextVisit(true);
    if(a==='visit'){const x=byId(id);if(!x)return;add('Agendar visita · '+esc(x.t),'me');return showVisitForm(x);}
    if(a==='info'){const x=PROJ.find(p=>p.id===id);add('Solicitar información · '+esc(x?x.t:''),'me');if(x){const msg='Hola, me interesa '+x.t+'. ¿Me pueden enviar información y coordinar una visita?';return bot('Te dejo el contacto para que nuestro equipo te asesore.',()=>chips([{t:'Contactar por WhatsApp',href:'/.netlify/functions/property-whatsapp?text='+encodeURIComponent(msg),blank:true,cls:'wa'}]));}return handoff();}
    if(a==='vconfirm'){return submitVisit();}
    if(a==='vchange'){if(S.visit){S.flow={name:'visit',step:2,data:S.visit};save();}return nextStep();}
    if(a==='vcancel'){if(S.visit?.sent)return bot('La solicitud ya fue enviada. Contacta al ejecutivo para cancelarla.');S.visit=null;save();return bot('Listo, descarté el borrador. ¿Te ayudo con algo más?',()=>chips(['Ver más propiedades','Volver al inicio']));}
    if(a==='human')return handoff();
    if(a==='wa'){metric('whatsapp_open');window.open('/.netlify/functions/property-whatsapp?text='+encodeURIComponent(summary()),'_blank');add('Se abrió WhatsApp con tu resumen. Recuerda presionar <b>enviar</b> en WhatsApp para que llegue al ejecutivo.','sys');return;}
    if(a==='services'&&section==='propietario')return showOwnerPlans();
    if(a==='services'){return bot('Así trabajamos con propietarios:<br>'+CONFIG.planes.map(([t,d])=>'<br><b>'+t+'</b> — '+d).join(''),()=>chips([{t:'Ver detalle de servicios',href:PAGES.servicios},{t:'Completar solicitud',href:PAGES.solicitud,cls:'pri'},{t:'Hablar con un ejecutivo',act:'human'}]));}
    if(a==='compare')return compare();
    if(a==='favs')return favs();
    if(a==='alts'){const list=(S.alts||[]).map(byId).filter(Boolean);return list.length?(showCards(list),chips(['Ampliar presupuesto',{t:'Avísame cuando llegue una',act:'alert'}])):rent();}
    if(a==='alert')return showRentalForm();
    if(a==='alertok')return showRentalForm();
    if(a==='proj'){add(el?el.textContent.trim():id,'me');return projects(id);}
    if(a==='reset'){stopSpeech();S={html:'',prefs:{},flow:null,last:[],favs:S.favs,sound:S.sound,open:true,hidden:false,started:false,hist:[]};msgs.innerHTML='';save();return menu(false);}
  }

  /* ---------- menú inicial ---------- */
  function menu(again){
    if(sectionMenu())return;
    const X=pageCtx();
    const back=!again&&S.prefs&&(S.prefs.comuna||S.calc);
    const ctxT={
      proyecto:X.name?'¡Hola! Soy <b>Zumi</b>. Veo que estás viendo <b>'+esc(X.name)+'</b>'+(X.uf?', desde <b>UF '+nf.format(X.uf)+'</b>':'')+'. ¿Te calculo si calzas, te cuento las condiciones o coordinamos una visita?':null,
      parcela:'¡Hola! Soy <b>Zumi</b>. Estás viendo <b>'+esc(X.name||'nuestras parcelas')+'</b>. ¿Te muestro las parcelas disponibles o simulamos el <b>crédito directo con 40% de pie</b>?',
      simulador:'¡Hola! Soy <b>Zumi</b>. Si quieres, te calculo aquí mismo cuánto puedes comprar y te muestro los proyectos que calzan.',
      propietario:'¡Hola! Soy <b>Zumi</b>. ¿Quieres arrendar tu propiedad? Te hago 4 preguntas y un ejecutivo te contacta hoy.',
      admin:'¡Hola! Soy <b>Zumi</b>. ¿Te cuento cómo funciona la administración? Cobramos el arriendo, pagamos al propietario y te enviamos tu liquidación cada mes.',
      corredor:'¡Hola! Soy <b>Zumi</b>. ¿Quieres trabajar con nosotros como corredor? Te cuento cómo funciona.'
    }[X.type];
    const ctxC={
      proyecto:[{t:'¿Me alcanza?',q:'cuanto puedo comprar'},{t:'Solicitar información',act:'info',id:X.id},'Ver otros proyectos'],
      parcela:[{t:'Ver parcelas y valores',href:'#parcelas'},{t:'Simular crédito directo',href:'#credito'},{t:'Hablar con un ejecutivo',act:'human'}],
      simulador:[{t:'Calcular con Zumi',q:'cuanto puedo comprar'},'Ver proyectos nuevos'],
      propietario:[{t:'Empezar',q:'arrendar mi propiedad'},{t:'Conocer los planes',act:'services'}],
      admin:[{t:'Quiero administrar',q:'arrendar mi propiedad'},{t:'Hablar con un ejecutivo',act:'human'}],
      corredor:[{t:'Quiero postular',href:'#formulario'},{t:'Hablar con un ejecutivo',act:'human'}]
    }[X.type];
    if(back){
      add('¡Hola de nuevo! 👋'+(S.prefs.comuna?' ¿Seguimos buscando en <b>'+esc(S.prefs.comuna)+'</b>?':' ¿Seguimos donde quedamos?'));
      return chips([S.prefs.comuna?{t:'Sí, seguir buscando',q:'busco arriendo en '+S.prefs.comuna}:{t:'Ver mi cálculo',q:'cuanto puedo comprar'},{t:'Empezar de nuevo',act:'reset'}]);
    }
    if(!again&&ctxT){add(ctxT);if(ctxC)chips(ctxC);block('<div class="zw-sep">o elige otra opción</div>');}
    else{
    const t=(()=>{const p=decodeURIComponent(location.pathname);if(/Ficha|Proyecto /.test(p))return '¡Hola! Soy <b>Zumi</b>. Veo que estás revisando esta propiedad. ¿Quieres que te cuente los requisitos o coordinemos una visita?';if(/arriendos/i.test(p))return '¡Hola! Soy <b>Zumi</b>. Te ayudo a encontrar tu arriendo ideal. ¿En qué comuna buscas?';return again?'¿En qué más te puedo ayudar?':'¡Hola! Soy <b>Zumi</b>, tu asistente inmobiliario de Corretaje Guzmán. Cuéntame, ¿en qué te puedo ayudar hoy?';})();
    add(t);
    }
    block('<div class="zw-acts">'+[['rent','search','Busco arriendo','Deptos y casas'],['buy','home','Comprar','Venta y proyectos nuevos'],['parcel','tree','Parcelas','5.000 m² en Villarrica'],['owner','key','Arrendar mi propiedad','Publícala con nosotros'],['others','grid','Otros servicios','Administración y corredores']].map(([id,ic,tt,sb])=>'<button class="zw-act" data-act="start" data-id="'+id+'" data-label="'+tt+'"><span class="ic">'+I(IC[ic],17)+'</span>'+tt+'<small>'+sb+'</small></button>').join('')+'</div>');
    chips([rentalCta(),{t:'¿Cuánto puedo comprar?',q:'cuanto puedo comprar'}]);
  }

  /* ---------- abrir / cerrar ---------- */
  function showHomeLauncher(){return homePage&&!homeMinimized&&!S.open;}
  function syncLauncher(){root.classList.toggle('home-mascot',showHomeLauncher());}
  function setPanelOpen(value){
    root.classList.toggle('open',value);root.classList.remove('gone');
    S.open=value;S.hidden=false;syncLauncher();
    const panel=g('#zwPanel');panel.inert=!value;panel.setAttribute('aria-hidden',String(!value));
    g('#zwPeek').setAttribute('aria-expanded',String(value));
  }
  function open(direct=false){
    if(homePage)homeMinimized=true;
    setPanelOpen(true);void refreshControl();metricOpen();
    pose('point',1800);chime();
    void restoreCards();
    const sectionKey=section+':'+sectionFocus()+(section==='proyectos'?':advisor-v3':'');
    if(section==='proyectos'&&sectionFocus()&&S.sectionKey!==sectionKey){S.previousConversation=S.html||'';msgs.innerHTML='';S.flow=null;S.await=null;S.started=true;sectionMenu();S.sectionKey=sectionKey;}
    if(!S.started){S.started=true;if(!pagePropertyId())menu(false);}
    else if(S.sectionKey!==sectionKey&&!pagePropertyId()&&SECTION_UI[section]){S.sectionHist=[];S.flow=null;S.await=null;sectionMenu();}
    S.sectionKey=sectionKey;
    if(section==='ventas')S.voiceOperation='buy';
    if(pagePropertyId())void contextVisit(direct===true);
    if(section==='proyectos'&&sectionFocus()&&!msgs.querySelector('[data-act="projectquote"][data-id="'+sectionFocus()+'"]'))projectActions();
    save();scroll();
    setTimeout(()=>{if(matchMedia('(min-width:641px)').matches)g('#zwInput').focus({preventScroll:true});},460);
  }
  function close(){stopSpeech();endCall();if(rec?.state==='recording'){recCancelled=true;rec.stop();}setPanelOpen(false);g('#zwMenu').classList.remove('on');pose('idle');save();try{speechSynthesis.cancel();}catch(e){}}
  g('#zwClose').onclick=close;
  g('#zwPeek').onclick=()=>open(false);
  if(homePage){
    g('#zwOpen').onclick=()=>open(false);
    g('#zwHit').onclick=()=>open(false);
    g('#zwHit').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(false);}};
    g('#zwHide').onclick=e=>{
      e.stopPropagation();homeMinimized=true;syncLauncher();pose('idle');
      g('#zwPeek').focus({preventScroll:true});
    };
  }
  g('#zwSound').onclick=()=>{S.sound=!S.sound;g('#zwSound').innerHTML=I(S.sound?IC.vol:IC.mute,17);g('#zwSound').setAttribute('aria-label',S.sound?'Silenciar':'Activar sonido');if(!S.sound)stopSpeech();save();};
  g('#zwMore').onclick=e=>{e.stopPropagation();g('#zwMenu').classList.toggle('on');};
  document.addEventListener('click',e=>{if(!e.target.closest('#zwMenu,#zwMore'))g('#zwMenu').classList.remove('on');});
  g('#zwMenu').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;g('#zwMenu').classList.remove('on');act(b.dataset.act,b.dataset.id,b);});
  document.getElementById('zwKnow').addEventListener('click',e=>{
    const b=e.target.closest('.kc');if(!b)return;const k=b.dataset.k;
    if(k==='calc')S.calc=null;else delete S.prefs[k];if(call){call.filters=voiceFilters();voiceContext(call,'Filtros actualizados manualmente: '+JSON.stringify(call.filters));}save();
    add('Listo, olvidé ese dato. ¿Quieres que vuelva a buscar?','sys');
  });
  msgs.addEventListener('click',e=>{
    const fb=e.target.closest('[data-fb]');
    if(fb){const m=fb.closest('.zw-m'),v=fb.dataset.fb;fb.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===fb));
      S.fb=S.fb||[];S.fb.push({mid:m.dataset.mid,v,t:m.textContent.slice(0,140),at:new Date().toISOString()});save();
      try{window.ZUMI_ON_FEEDBACK&&window.ZUMI_ON_FEEDBACK({value:v,text:m.textContent,prefs:S.prefs});}catch(err){}
      if(v==='down')add('Gracias, lo tomo en cuenta. ¿Prefieres que te atienda un ejecutivo?','sys');return;}
    const f=e.target.closest('form[data-rental-form]');if(f){const n=Number(f.dataset.step)||0;if(e.target.closest('[data-rental-prev]'))rentalStep(f,n-1);if(e.target.closest('[data-rental-next]')){const err=validateRentalStep(f,n);if(err)f.querySelector('.zw-owner-status').textContent=err;else rentalStep(f,n+1);}return;}
    const wa=e.target.closest('a[href*="property-whatsapp"]');if(wa)metric('whatsapp_open');
    const b=e.target.closest('[data-act],[data-q]');if(!b)return;
    if(b.dataset.q){e.preventDefault();return ask(b.dataset.q);}
    if(b.tagName==='A'&&b.dataset.act==='view'){
      if(call&&byId(b.dataset.id)){e.preventDefault();const x=byId(b.dataset.id);call.known.add(x.id);if(openVoiceProperty(call,x)){speakOpenedProperty(call,x);}return;}
      // Text chat: navigate normally in this tab and leave the launcher closed.
      act('view',b.dataset.id);return;
    }
    e.preventDefault();act(b.dataset.act,b.dataset.id,b);
  });
  msgs.addEventListener('input',e=>{const f=e.target.closest('form[data-rental-form]');if(!f)return;if(e.target.matches('[data-rental-filter]')){const q=norm(e.target.value);f.querySelectorAll('[data-commune]').forEach(el=>el.hidden=!el.dataset.commune.includes(q));}else if(['presupuesto','renta','renta_complemento'].includes(e.target.name)){const digits=e.target.value.replace(/\D/g,'');e.target.value=digits?nf.format(Number(digits)):'';}});
  msgs.addEventListener('change',e=>{const f=e.target.closest('form[data-rental-form]');if(!f)return;if(e.target.name==='comunas')f.querySelector('[data-commune-count]').textContent=rentalValues(f).comunas.length+' seleccionada(s)';if(e.target.name==='complementa'){const show=e.target.value==='Sí';f.querySelector('[data-rental-complement]').hidden=!show;if(!show)f.elements.renta_complemento.value='';}});
  msgs.addEventListener('submit',async e=>{
    const rental=e.target.closest('form[data-rental-form]');if(rental){e.preventDefault();return submitRentalForm(rental);}
    const owner=e.target.closest('form[data-owner-form]');if(owner){e.preventDefault();return submitOwnerForm(owner);}
    const form=e.target.closest('form[data-visit-form]');if(!form)return;
    e.preventDefault();if(!form.reportValidity()||form.dataset.submitting==='1')return;
    const d=new FormData(form),nombre=String(d.get('nombre')||'').trim(),tel=String(d.get('tel')||'').trim();
    if(!nombre||tel.replace(/\D/g,'').length<8){add('Revisa tu nombre y teléfono antes de continuar.','sys');return;}
    form.dataset.submitting='1';form.querySelector('button').disabled=true;
    const id=form.dataset.visitForm,x=byId(id);
    if(!x){form.dataset.submitting='0';form.querySelector('button').disabled=false;add('No pude verificar esta propiedad. Inténtalo otra vez.','sys');return;}
    S.visit={id,nombre,tel,dia:String(d.get('dia')),hora:String(d.get('hora'))};S.viewing=id;
    form.parentElement.remove();save();
    const registering=submitVisit();
    // This explicit submit is a user gesture: open WhatsApp without waiting for the
    // lead request, which would risk losing browser popup permission on mobile.
    window.open(visitWhatsAppUrl(S.visit,x),'_blank','noopener,noreferrer');
    await registering;
  });
  g('#zwForm').onsubmit=e=>{e.preventDefault();const v=g('#zwInput').value;g('#zwInput').value='';ask(v);};

  let rec=null,recStream=null,recTimer=null,recSeconds=0,recCancelled=false;
  function recCleanup(){clearInterval(recTimer);recStream?.getTracks().forEach(t=>t.stop());recStream=null;g('#zwRec').classList.remove('on');g('#zwForm').style.display='';pose('wait');}
  g('#zwMic').onclick=async()=>{if(call){add('Termina la llamada para enviar una nota de voz.','sys');return;}if(rec?.state==='recording')return;stopSpeech();try{recStream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];rec=new MediaRecorder(recStream);recCancelled=false;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=async()=>{const cancel=recCancelled;const blob=new Blob(chunks,{type:rec.mimeType});recCleanup();if(cancel)return;try{const mime=blob.type.split(';')[0];const r=await fetch('/.netlify/functions/zumi-conversar',{method:'POST',headers:{'Content-Type':mime},body:blob});const j=await r.json();if(!r.ok||!j.text)throw Error();ask(j.text);}catch{add('No pude transcribir el audio. Intenta otra vez o escribe tu mensaje.','sys');}};rec.start();recSeconds=0;g('#zwRecT').textContent='0:00';g('#zwRec').classList.add('on');g('#zwForm').style.display='none';pose('listen');recTimer=setInterval(()=>{g('#zwRecT').textContent='0:'+String(++recSeconds).padStart(2,'0');if(recSeconds>=30&&rec.state==='recording')rec.stop();},1000);}catch{recCleanup();add('No pude acceder al micrófono. Revisa los permisos del navegador.','sys');}};
  g('#zwRecX').onclick=()=>{recCancelled=true;if(rec?.state==='recording')rec.stop();else recCleanup();};
  g('#zwRecOk').onclick=()=>{if(rec?.state==='recording')rec.stop();};
  // Voice tools share the same catalog, cards and filters as the text widget.
  let call=null;
  const communeKey=s=>norm(s).trim().replace(/^santiago centro$/,'santiago');
  const voiceType=s=>{
    const t=norm(s).trim();
    if(/\b(departamentos?|deptos?|dptos?|apartamentos?)\b/.test(t))return 'departamento';
    if(/\b(casas?|townhouses?)\b/.test(t))return 'casa';
    if(/\b(oficinas?)\b/.test(t))return 'oficina';
    if(/\b(local(?:es)?|comercial)\b/.test(t))return 'local';
    if(/\b(parcelas?|terrenos?)\b/.test(t))return 'parcela';
    if(/\b(estudios?|studios?)\b/.test(t))return 'estudio';
    return ''; // "propiedad", "inmueble" and unknown labels are not property types.
  };
  // Chilean rental shorthand: 300 a 320 means a ceiling of $320,000.
  function rentalBudget(text,context=false){
    const t=norm(text);
    if(/\b(?:uf|unidades de fomento|millones?|millon|palos?)\b/.test(t))return null;
    const property=/\b(?:arriendo|arrendar|alquiler|departamentos?|deptos?|dptos?|casas?|local(?:es)?|comercial(?:es)?|oficinas?|estudios?|habitaciones?|dormitorios?|banos?|propiedades?|visita)\b/.test(t);
    const price=/\b(?:presupuesto|maximo|tope|puedo pagar|puedo gastar|hasta|precio|valor|lucas?|mil|pesos)\b/.test(t)||t.includes('$');
    if(!context&&!property&&!price)return null;
    const decode=s=>{const v=Number(s.replace(/\./g,''));return v>=100&&v<10000?v*1000:v;};
    const range=/(?:^|[^\d.])(\d{1,3}(?:\.\d{3})+|\d{5,9}|\d{3,4})\s*(?:mil|lucas?|pesos)?\s*(?:a|hasta|y|[-–])\s*\$?\s*(\d{1,3}(?:\.\d{3})+|\d{5,9}|\d{3,4})(?:\s*(?:mil|lucas?|pesos))?(?!\d|[.,]\d|\s*(?:m2|m²|metros?|horas?|dias?|uf)\b)/g;
    let m;while((m=range.exec(t))){const a=decode(m[1]),b=decode(m[2]);if(a>=100000&&b>=100000&&a<=10000000&&b<=10000000)return Math.max(a,b);}
    const bare=Array.from(t.matchAll(/(?:\b(?:hasta|maximo|tope|presupuesto(?: de)?|valor(?: de)?|precio(?: de)?|de|por)\s*[:$]?\s*|\$\s*)(\d{3,4})(?!\d|[.,]\d|\s*(?:m2|m²|metros?|horas?|dias?|uf|dormitorios?|banos?)\b)/g));
    if(bare.length&&(price||property||context)){const v=decode(bare.at(-1)[1]);if(v>=100000&&v<=10000000)return v;}
    if(context&&/^\s*\d{3,4}\s*[.!]?\s*$/.test(t)){const v=decode(t.match(/\d+/)[0]);if(v>=100000&&v<=10000000)return v;}
    return null;
  }
  function catalogSearchIntent(text,u,previous,waitingBudget=false){
    if(visitIntent(text))return false;
    const t=normalizedSearchText(text),seek=/\b(?:busco|buscando|buscar|quiero|quisiera|necesito|muestrame|mostrar|muestres|tiene|tienen|tienes|tenemos|hay|alternativas?|opciones?|agendar|coordinar|arrendar|arriendo|comprar|compra)\b/.test(t);
    if(/\b(?:arrendar mi|publicar mi|vender mi|administrar mi|mi propiedad|mi departamento|mi casa|proyectos? nuevos|parcelas?|terrenos?|credito hipotecario|cuanto puedo comprar)\b/.test(t))return false;
    if(/\b(?:comparar|favoritos?|gastos comunes|aceptan mascotas|requisitos?)\b/.test(t)&&!seek)return false;
    if(u.maximo>0&&(u.comuna||u.dormitorios!=null||u.banos!=null||u.tipo||seek||waitingBudget||/^(?:hasta|maximo|tope|presupuesto)\b/.test(t)&&previous.comuna))return true;
    // A category, location, or explicit inventory request is sufficient; budget is optional.
    if(/\b(?:esta|este|ese|esa|dicha|dicho)\s+(?:propiedad|inmueble|casa|departamento|depto|oficina|local|estudio)\b/.test(t)&&!seek)return false;
    if(u.tipo&&(seek||/^(?:algun(?:[ao]s?)?|un[ao]s?|otros?|otras?|y|los?|las?)?\s*(?:local(?:es)?(?: comerciales?)?|comercial(?:es)?|oficinas?|casas?|departamentos?|deptos?|dptos?|apartamentos?|estudios?|studios?)\b/.test(t)||u.comuna||u.dormitorios!=null||u.banos!=null))return true;
    if(u.comuna&&(seek||previous.maximo>0||previous.tipo||t.trim()===norm(u.comuna)||/^(?:y|en|que tal|ahora)\b/.test(t.trim())))return true;
    if(searchCorrection(t,previous)||/\b(?:sin (?:limite|tope|presupuesto)|cualquier precio|no importa el precio|presupuesto abierto|olvida (?:el )?presupuesto)\b/.test(t)&&previous.comuna)return true;
    if(previous.comuna&&(u.dormitorios!=null||u.banos!=null)&&/^(?:y\s+|de\s+|con\s+|ahora\s+)?(?:\d+|un|una|dos|tres|cuatro|cinco|seis)\s+(?:dormitorios?|habitaciones?|piezas?|banos?)\b/.test(t.trim()))return true;
    if(seek&&(u.operacion||u.dormitorios!=null||u.banos!=null||/\b(?:propiedades?|inmuebles?|opciones?|alternativas?)\b/.test(t)))return true;
    return false;
  }
  function explicitSearchOperation(words,previous='rent'){
    const t=norm(words).replace(/[¿?¡!.,;:]/g,' ').replace(/\s+/g,' ').trim();
    if(/\b(?:no (?:quiero|busco|me interesa|deseo) (?:comprar|compra)|solo (?:busco |quiero )?(?:arriendo|arrendar|alquiler)|no (?:en )?venta|no comprar)\b/.test(t))return 'rent';
    if(/\b(?:no (?:quiero|busco|me interesa|deseo) (?:arrendar|arriendo|alquiler)|solo (?:busco |quiero )?(?:comprar|compra|venta)|no arrendar)\b/.test(t))return 'buy';
    const buy=/\b(?:comprar|compra|en venta|ventas?)\b/.test(t),rent=/\b(?:arriendo|arrendar|alquiler|alquilar)\b/.test(t);
    if(buy&&rent){
      if(/\b(?:ahora|mejor|prefiero|cambiar a)\s+(?:quiero |busco )?(?:comprar|compra|ventas?)\b/.test(t))return 'buy';
      if(/\b(?:ahora|mejor|prefiero|cambiar a)\s+(?:quiero |busco )?(?:arrendar|arriendo|alquiler)\b/.test(t))return 'rent';
      return previous;
    }
    return buy?'buy':rent?'rent':undefined;
  }
  function normalizedSearchText(words){return norm(words).replace(/\b(?:stgo|sgo)\.?\s+centro\b/g,'santiago centro').replace(/\b(?:stgo|sgo)\.?(?![a-z])/g,'santiago');}
  function userSearchCriteria(text,rows=ALL,context=false){
    const t=normalizedSearchText(text||''), out={};
    const communes=Array.from(new Set(['Santiago Centro',...COMUNAS,...RENTAL_COMUNAS.filter(c=>!c.includes('(Centro)')),...rows.map(x=>x.c).filter(Boolean)])).sort((a,b)=>b.length-a.length);
    const commune=communes.find(v=>(' '+t.replace(/[^a-z0-9 ]/g,' ')+' ').includes(' '+norm(v)+' '));
    if(commune)out.comuna=commune;
    const w={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9};
    const m=t.match(/\b(\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\s*(?:dormitorios?|dorms?|habitaciones?|piezas?)\b/);
    if(m)out.dormitorios=w[m[1]]??Number(m[1]);
    const b=t.match(/\b(\d+|un|una|uno|dos|tres|cuatro|cinco|seis)\s*banos?\b/);
    if(b)out.banos=w[b[1]]??Number(b[1]);
    const uf=t.match(/\b(\d+(?:[.,]\d+)?)\s*uf\b|\buf\s*(\d+(?:[.,]\d+)?)/);
    const amount=t.match(/(?:\$\s*|\b)(\d{1,3}(?:\.\d{3})+|\d{5,})(?!\d)/);
    const scaled=t.match(/\b(\d+(?:[.,]\d+)?|un|uno|medio|dos|tres|cuatro|cinco)\s*(millones?|millon|palos?|mil|lucas?)\b/);
    if(uf){out.maximo=Number((uf[1]||uf[2]).replace(/\.(?=\d{3}\b)/g,'').replace(',','.'));out.moneda='UF';}
    else if(amount){out.maximo=Number(amount[1].replace(/\./g,''));out.moneda='CLP';}
    else if(scaled){out.maximo=(scaled[1]==='medio'?.5:w[scaled[1]]??Number(scaled[1].replace(',','.')))*(/mil$|luca/.test(scaled[2])?1000:1000000);out.moneda='CLP';}
    else {const spoken=spokenRentalBudget(t);if(spoken){out.maximo=spoken;out.moneda='CLP';}}
    const operation=explicitSearchOperation(t);if(operation)out.operacion=operation;
    if(out.operacion!=='buy'&&!uf){const budget=rentalBudget(t,context);if(budget){out.maximo=budget;out.moneda='CLP';if(!out.operacion&&/\b(?:arrendar|arriendo|alquiler|agendar|coordinar|visita)\b/.test(t))out.operacion='rent';}}
    if(/\b(?:sin|no necesito|no quiero)\s+estacionamiento\b/.test(t))out.estacionamiento=false;
    else if(/\bestacionamiento\b/.test(t))out.estacionamiento=true;
    const type=voiceType(t);if(type)out.tipo=type;
    return out;
  }
  // Address references use published catalog addresses, never inferred listing IDs.
  function addressWords(value){
    return norm(value||'').replace(/\b(?:avda|av|avenida|calle|pasaje|psje|pje|nro|numero|num)\b\.?/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  }
  function addressParts(x){
    const raw=String(x.dir||'').split(/[,;\n]/)[0];
    const t=addressWords(raw),m=t.match(/^(.+?)\s+(\d{1,6})(?=\s|$)/);
    if(m&&/[a-z]/.test(m[1]))return {street:m[1],number:String(+m[2])};
    return t&&/[a-z]/.test(t)&&!/\d/.test(t)?{street:t,number:null}:null;
  }
  function addressReference(words,rows,selected,f={}){
    const t=normalizedSearchText(words);
    const selection=/\b(?:muestrame|mostrar|muestres|enviame|enviar|mandame|manda|ver|abre|abrir|me interesa|me gusta|prefiero|hablame|cuentame|quiero conocer|busco|buscar|tienen|tienes|hay)\b/.test(t);
    const action=selection||visitIntent(t)||/\b(?:gastos? comunes?|ubicacion|direccion|metro|cerca|cuanto cuesta|cuanto vale)\b/.test(t);
    if(!action&&!/^(?:la|el|esa|ese)\s+de\b/.test(t.trim()))return null;
    if(/\b(?:cerca de|alrededor de|sector de|sector|cercano a|proximo a)\b/.test(t)&&!/\b(?:la|el|esa|ese)\s+de\b/.test(t))return null;
    const op=explicitSearchOperation(words,f.operacion)||f.operacion;
    const pool=[...new Map([...rows,...(selected?[selected]:[]),...ALL].filter(x=>x&&x.op&&(op?x.op===(op==='buy'?'venta':'arriendo'):true)).map(x=>[x.id,x])).values()];
    const q=' '+addressWords(t)+' ';
    const indexed=pool.map(x=>({x,a:addressParts(x)})).filter(v=>v.a);
    const known=indexed.filter(v=>q.includes(' '+v.a.street+' '));
    if(!known.length){
      // A named address not in the catalogue must not restart a broad search or select an old card.
      const unknown=t.match(/\b(?:la|el|esa|ese|ficha|propiedad|departamento|depto|casa)\s+de\s+(?:(?:av(?:da)?\.?|avenida|calle|pasaje|pje\.?)\s+)?([a-z]+(?:\s+[a-z]+){0,5})\s+(\d{1,6})\b/);
      if(unknown&&!/\b(?:mil|lucas?|pesos|uf|dormitorios?|banos?|habitaciones?|piezas?|metros?)\b/.test(unknown[0])&&!/^\d/.test(unknown[1]))return {kind:'addressMissing',address:unknown[1]+' '+unknown[2],rows:[]};
      return null;
    }
    // Longest street name wins; a supplied civic number must match exactly.
    const max=Math.max(...known.map(v=>v.a.street.length));
    const hits=known.filter(v=>v.a.street.length===max);
    const street=hits[0].a.street;
    const tail=q.slice(q.indexOf(' '+street+' ')+street.length+2);
    const num=tail.match(/^(\d{1,6})(?=\s|$)/);
    let matches=hits.filter(v=>!num||v.a.number===String(+num[1])).map(v=>v.x);
    const requested=userSearchCriteria(words,[],false).comuna;
    if(requested)matches=matches.filter(x=>communeKey(x.c)===communeKey(requested));
    if(!matches.length)return {kind:'addressMissing',address:street+(num?' '+num[1]:''),rows:[]};
    const prior=new Set(rows.map(x=>x.id));
    if(matches.length>1&&!num){const shown=matches.filter(x=>prior.has(x.id));if(shown.length===1)matches=shown;}
    if(matches.length>1&&f.comuna&&!requested){const local=matches.filter(x=>communeKey(x.c)===communeKey(f.comuna));if(local.length===1)matches=local;}
    if(matches.length!==1)return {kind:'clarify',rows:matches,address:street+(num?' '+num[1]:'')};
    const visit=visitIntent(t),detail=/\b(?:gastos? comunes?|cuanto (?:cuesta|vale|sale)|ubicacion|direccion|cuantos? (?:dormitorios|banos))\b/.test(t);
    const nearby=/\b(?:metro|supermercado|farmacia|colegio|universidad|hospital|clinica|parque|plaza|entorno)\b/.test(t)&&/\b(?:cerca|queda|tiene|hay|entorno)\b/.test(t);
    const open=/\b(?:muestrame|mostrar|muestres|enviame|enviar|mandame|manda|ver|abre|abrir)\b/.test(t);
    return {kind:visit?'visit':nearby?'nearby':detail?'detail':open?'open':'select',property:matches[0]};
  }
  // A reference to an existing card is not a new search or budget.
  function propertyReference(words,rows,selected,f={}){
    const address=addressReference(words,rows,selected,f);if(address)return address;
    if(!rows.length&&!selected)return null;
    const t=normalizedSearchText(words).replace(/^[¿¡]+/,'').trim(),u=userSearchCriteria(words,rows,false);
    const budget=/\b(?:hasta|maximo|tope|presupuesto|no super[ae]|menos de|puedo pagar|puedo gastar|entre)\b/.test(t);
    const plural=/\b(?:otras?|otros?|mas)\s+(?:propiedades|opciones|alternativas|departamentos|casas)\b|\b(?:muestrame|mostrar|ver|busco)\s+(?:las|los|todas|todos)\b/.test(t);
    const op=explicitSearchOperation(words,f.operacion);
    if(!visitIntent(t)&&(budget||plural||u.comuna&&f.comuna&&communeKey(u.comuna)!==communeKey(f.comuna)||op&&op!==f.operacion||/\b(?:comparar|compara|comparacion|busco|nueva busqueda)\b/.test(t)))return null;
    const ord=t.match(/\b(?:la|el|opcion|propiedad|departamento|depto|casa|numero|nro)\s+(primer[ao]|segund[ao]|tercer[ao]|cuart[ao]|quint[ao]|sext[ao]|ultim[ao]|[1-6](?!\d))\b/)||t.match(/^(?:primer[ao]|segund[ao]|tercer[ao]|cuart[ao]|quint[ao]|sext[ao]|ultim[ao])\b/);
    const ordinal={primera:0,primero:0,segunda:1,segundo:1,tercera:2,tercero:2,cuarta:3,cuarto:3,quinta:4,quinto:4,sexta:5,sexto:5,ultima:rows.length-1,ultimo:rows.length-1};
    const priceRef=/\b(?:la|el|esa|ese|esta|este|opcion|propiedad|departamento|depto|casa)\s+(?:(?:que cuesta|que vale|de|por|a)\s+)?(?:\$?\s*\d|cien\b|ciento\b|doscientos\b|trescientos\b|cuatrocientos\b|quinientos\b|seiscientos\b|setecientos\b|ochocientos\b|novecientos\b)/.test(t);
    const cheapest=/\b(?:la|el|esa|ese)\s+mas\s+(?:barat[ao]|economic[ao])\b/.test(t);
    const visit=visitIntent(t);
    const open=/\b(?:abre|abrir|abreme|abrela|abrelo|abras|entra|entrar|llevame|ir|navegar)\b/.test(t)&&/\b(?:ficha|propiedad|departamento|depto|casa|pagina|enlace|link|primera|segunda|tercera|ultima|esa|ese)\b/.test(t)||/\b(?:abrela|abrelo|abreme la|abreme el)\b/.test(t)||/\b(?:ver|muestrame|mostrar|quiero ver)\s+(?:la |su |esa |esta )?(?:ficha|pagina completa)\b/.test(t);
    const detail=/\b(?:gastos? comunes?|cuanto (?:sale|cuesta|vale|es)|direccion|donde (?:queda|esta)|ubicacion|cuantos? (?:dormitorios|banos)|estacionamiento|superficie|metros cuadrados|mascotas?|mas (?:informacion|detalles)|hablame|cuentame|detalles|ficha|fotos)\b/.test(t);
    const deictic=/\b(?:esa|ese|esta|este|aquella|aquel|la misma|el mismo)\b/.test(t);
    const select=/\b(?:muestrame|mostrar|muestres|ver|abre|abrir|me interesa|me gusta|quiero conocer|elijo|prefiero|quiero esa|quiero ese|la quiero|lo quiero)\b/.test(t);
    const nearby=/\b(?:metro|supermercado|farmacia|colegio|universidad|hospital|clinica|parque|plaza|entorno|alrededor|cerca)\b/.test(t)&&/\b(?:tiene|queda|hay|cerca|entorno|alrededor)\b/.test(t);
    let matches=null;
    if(priceRef&&u.maximo>0){const atPrice=x=>u.moneda==='UF'?x.uf===u.maximo:x.p===u.maximo;matches=rows.filter(atPrice);if(!matches.length&&selected&&atPrice(selected))matches=[selected];}
    else if(ord){const k=ord[1],i=ordinal[k]??Number(k)-1;matches=rows[i]?[rows[i]]:[];}
    else if(cheapest){const priced=rows.filter(x=>f.moneda==='UF'?Number.isFinite(x.uf):Number.isFinite(x.p)),price=x=>f.moneda==='UF'?x.uf:x.p;const min=Math.min(...priced.map(price));matches=priced.filter(x=>price(x)===min);}
    else if(!deictic&&/\b(?:quiero|necesito|muestrame|buscar)\b/.test(t)&&(u.tipo||u.dormitorios!=null||u.banos!=null||u.estacionamiento))return null;
    else if((open||visit||detail||nearby||select&&deictic)&&selected)matches=[selected];
    else if((open||visit||detail||nearby)&&rows.length===1)matches=rows;
    else if((open||visit||detail||nearby)&&rows.length>1&&!u.dormitorios&&!u.banos&&!u.tipo)return {kind:'clarify',rows};
    if(matches===null)return null;
    if(matches.length!==1)return {kind:'clarify',rows:matches.length?matches:rows};
    const showListing=/\b(?:muestrame|mostrar|muestres|ver|quiero ver)\b/.test(t)&&(priceRef||ord||cheapest||deictic)&&!detail&&!nearby;
    return {kind:visit?'visit':open?'open':nearby?'nearby':detail?'detail':'select',openOnCall:!!showListing,property:matches[0]};
  }
  function propertyAnswer(x,words,spoken=false){
    const t=normalizedSearchText(words);
    const price=x.uf!=null?(spoken?spokenPrice(x.uf,'UF'):'UF '+nf.format(x.uf)):(spoken?spokenPrice(x.p):money(x.p));
    const gc=x.gc!=null?(spoken?spokenPrice(x.gc):money(x.gc)):'por confirmar';
    if(/\bgastos? comunes?\b/.test(t))return x.gc==null?'Los gastos comunes están por confirmar.':'Los gastos comunes son '+gc+'.';
    if(/\b(?:direccion|donde (?:queda|esta)|ubicacion)\b/.test(t))return x.dir?'Está en '+x.dir+'.':'La dirección exacta está por confirmar.';
    if(/\bcuantos? dormitorios\b/.test(t))return x.d==null?'Los dormitorios están por confirmar.':'Tiene '+x.d+(x.d===1?' dormitorio.':' dormitorios.');
    if(/\bcuantos? banos\b/.test(t))return x.b==null?'Los baños están por confirmar.':'Tiene '+x.b+(x.b===1?' baño.':' baños.');
    if(/\bestacionamiento\b/.test(t))return x.e?'Tiene estacionamiento.':'El estacionamiento está por confirmar.';
    if(/\bmascotas?\b/.test(t))return x.pets===true?'Acepta mascotas.':'La aceptación de mascotas está por confirmar.';
    if(/\b(?:superficie|metros cuadrados)\b/.test(t))return 'Revisa la ficha para confirmar la superficie.';
    if(/\bcuanto (?:sale|cuesta|vale|es)\b/.test(t))return 'El valor es '+price+'.';
    return 'Esta es la propiedad de '+price+(x.op==='arriendo'&&x.gc!=null?', con '+gc+' de gastos comunes':'')+'. ¿Agendamos una visita?';
  }
  function propertyOpeningSummary(x,spoken=false){
    const price=x.uf!=null?(spoken?spokenPrice(x.uf,'UF'):'UF '+nf.format(x.uf)):(spoken?spokenPrice(x.p):money(x.p));
    const gc=x.gc!=null?(spoken?spokenPrice(x.gc):money(x.gc)):null;
    const commune=communeKey(x.c)==='santiago'?'Santiago Centro':x.c;
    const location=commune?' en '+commune:'';
    let line='Te muestro esta propiedad'+location+' por '+price+(x.op==='arriendo'&&gc?', más '+gc+' de gastos comunes':'')+'.';
    const metro=(Array.isArray(x.nearbyMetro)?x.nearbyMetro:[]).filter(m=>m.name&&Number.isFinite(m.distanceMeters)&&m.distanceMeters>=0&&m.distanceMeters<=800).sort((a,b)=>a.distanceMeters-b.distanceMeters)[0];
    if(metro)line+=' Está cerca del Metro '+metro.name+'.';
    else if(x.op==='arriendo'&&!gc&&x.d!=null&&x.b!=null)line+=' Tiene '+x.d+(x.d===1?' dormitorio':' dormitorios')+' y '+x.b+(x.b===1?' baño.':' baños.');
    else if(x.op==='venta'&&x.d!=null)line+=' Tiene '+x.d+(x.d===1?' dormitorio.':' dormitorios.');
    return line;
  }
  function speakOpenedProperty(c,x){
    c.visitOfferedFor=null;c.activeVisitId=null;c.resolvedPropertyTurn=c.turn;
    add(esc(propertyOpeningSummary(x,false)),'bot');c.displayedSearchTurn=c.turn;
    c.nextSocialLine=null;c.nextSpokenSearch=propertyOpeningSummary(x,true);c.needsResponse=true;continueVoice(c);
  }
  function currentReference(words,filters,selectedId=null){
    if(!filters.operacion)return null;
    const operation=filters.operacion==='buy'?'venta':'arriendo';
    const rows=(S.last||[]).map(byId).filter(x=>x&&x.op===operation);
    const selected=byId(selectedId)||byId(S.viewing)||byId(pagePropertyId());
    return propertyReference(words,rows,selected?.op===operation?selected:null,filters);
  }
  function selectListing(x,c=null){
    S.viewing=x.id;S.flow=null;S.await=null;
    if(c){c.selected=x.id;c.known.add(x.id);}save();
  }
  function propertySelectionText(v,ref){
    if(ref.kind==='addressMissing')return bot('No encontré esa dirección en el catálogo disponible. ¿Puedes confirmar la calle y el número?');
    if(ref.kind==='clarify')return bot(ref.address?'Tengo más de una propiedad en esa dirección. ¿Cuál te interesa?':'¿Cuál propiedad te interesa? Dime el precio o el número de la opción.',()=>{if(ref.rows.length)showCards(ref.rows,true);});
    const x=ref.property;selectListing(x);
    if(ref.kind==='visit')return showVisitForm(x,ref.preferences||visitPreferences(v));
    if(ref.kind==='open'){if(!sameSite(x.href))return bot('No pude abrir la ficha.');metric('property_view',null,x.c);save();location.assign(x.href);return;}
    if(ref.kind==='nearby')return nearbyForProperty(x.id,/\bmetro\b/.test(norm(v))?'metro':nearbyCategory(v)||'general');
    return bot(esc(propertyAnswer(x,v)),()=>{if(ref.kind==='select'||/\b(?:ficha|fotos|detalles|informacion)\b/.test(norm(v)))showCards([x],true);else chips([{t:'Ver propiedad',href:x.href},{t:'Agendar visita',act:'visit',id:x.id}]);});
  }
  async function propertySelectionVoice(c,v,ref){
    c.awaitingGreetingAnswer=false;c.needsResponse=false;
    if(ref.kind==='addressMissing'||ref.kind==='clarify'){c.resolvedPropertyTurn=c.turn;c.nextSpokenSearch=ref.kind==='addressMissing'?'No encontré esa dirección en el catálogo disponible. ¿Puedes confirmar la calle y el número?':ref.address?'Tengo más de una propiedad en esa dirección. ¿Cuál te interesa?':'¿Cuál propiedad te interesa? Dime el precio o el número de la opción.';if(ref.kind==='clarify'&&ref.address&&ref.rows.length){showCards(ref.rows,true);compactVoice();}c.needsResponse=true;continueVoice(c);return;}
    const x=ref.property;selectListing(x,c);c.resolvedPropertyTurn=c.turn;
    if(ref.kind!=='visit'&&(ref.kind==='open'||ref.openOnCall)){
      if(openVoiceProperty(c,x)){speakOpenedProperty(c,x);return;}
      const line='No pude abrir la ficha. Te dejo el enlace.';add(esc(line),'bot');c.displayedSearchTurn=c.turn;
      chips([{t:'Ver propiedad',href:x.href,blank:true}]);c.nextSpokenSearch=line;c.needsResponse=true;continueVoice(c);return;
    }
    if(ref.kind==='nearby'){const cats=voiceNearbyIntent(v,c)||VOICE_NEARBY_CATEGORIES.filter(([re])=>re.test(norm(v)));if(cats.length){void voiceNearby(c,v,cats);return;}}
    if(ref.kind==='visit'){const p=ref.preferences||visitPreferences(v);c.visitOfferedFor=null;c.pendingVisit=null;c.activeVisitId=x.id;showVisitForm(x,p);c.displayedSearchTurn=c.turn;c.nextSpokenSearch=visitReply(p);c.needsResponse=true;continueVoice(c);return;}
    const answer=propertyAnswer(x,v,false);add(esc(answer),'bot');c.displayedSearchTurn=c.turn;c.visitOfferedFor=/agendamos una visita/i.test(answer)?x.id:null;
    if(ref.kind==='select'||/\b(?:ficha|fotos|detalles|informacion)\b/.test(norm(v)))showCards([x],true);
    else chips([{t:'Ver propiedad',href:x.href},{t:'Agendar visita',act:'visit',id:x.id}]);
    compactVoice();c.nextSpokenSearch=propertyAnswer(x,v,true);c.needsResponse=true;continueVoice(c);
  }
  function voiceMatches(rows,f){
    const type=voiceType(f.tipo);
    return rows.filter(x=>x.op===(f.operacion==='buy'?'venta':'arriendo')
      &&(!f.comuna||communeKey(x.c)===communeKey(f.comuna))
      &&(!f.metro||Array.isArray(x.nearbyMetro)&&x.nearbyMetro.some(s=>s.distanceMeters<=800&&(f.metro==='*'||norm(s.name)===f.metro||s.lines?.some(l=>norm(String(l)).replace(/^(?:linea\s*|l\s*)/,'')===f.metro.replace(/^linea /,'')&&f.metro.startsWith('linea ')))))
      &&(f.dormitorios==null||(x.d!=null&&Number(x.d)===f.dormitorios))
      &&(f.banos==null||(x.b!=null&&Number(x.b)===f.banos))
      &&(!f.estacionamiento||x.e>0)
      &&(!type||voiceType(x.type||x.t)===type)
      &&(!f.maximo||(f.moneda==='UF'?x.uf!=null&&x.uf<=f.maximo:x.p!=null&&x.p<=f.maximo)))
      .sort((a,b)=>(a.p!=null&&b.p!=null?a.p-b.p:a.uf!=null&&b.uf!=null?a.uf-b.uf:0));
  }
  // Shared verified search: exact results first, then explicitly labelled alternatives.
  // Never change the saved filters while suggesting a different price, location or bedroom count.
  function searchCorrection(t,previous={}){
    return !!(previous.comuna||previous.tipo||previous.maximo)&&/\b(?:como (?:que )?no (?:hay|tienen|tenemos|encontraste)|pero (?:si )?(?:hay|tienen|tenemos|tenian|teniamos)|(?:revisa|busca|comprueba|verifica) (?:bien|de nuevo|otra vez|el catalogo)|si (?:tenian|teniamos|tienen|tenemos))\b/.test(norm(t));
  }
  function spokenRentalBudget(t){
    const hundreds={cien:100,ciento:100,doscientos:200,trescientos:300,cuatrocientos:400,quinientos:500,seiscientos:600,setecientos:700,ochocientos:800,novecientos:900};
    const units={uno:1,un:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintiun:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90};
    const re=new RegExp('\\b('+Object.keys(hundreds).join('|')+')(?:\\s+('+Object.keys(units).join('|')+')(?:\\s+y\\s+('+Object.keys(units).join('|')+'))?)?\\s+(?:mil|lucas?)\\b','g');
    const found=Array.from(t.matchAll(re));if(!found.length)return null;
    const m=found.at(-1);return (hundreds[m[1]]+(units[m[2]]||0)+(units[m[3]]||0))*1000;
  }
  function searchOptions(rows,f){
    const exact=voiceMatches(rows,f);
    if(exact.length)return {exact,alternatives:[],reason:''};
    const sameCurrency=x=>f.moneda==='UF'?Number.isFinite(x.uf):Number.isFinite(x.p);
    const price=x=>f.moneda==='UF'?x.uf:x.p;
    const byPrice=(a,b)=>price(a)-price(b);
    if(f.maximo){
      const over=voiceMatches(rows,{...f,maximo:undefined}).filter(x=>sameCurrency(x)&&price(x)>f.maximo).sort(byPrice);
      if(over.length)return {exact,alternatives:over.slice(0,3),reason:'price'};
    }
    if(f.comuna&&!f.metro){
      const near=(CERCA[communeKey(f.comuna)]||[]);
      const nearby=near.flatMap(comuna=>voiceMatches(rows,{...f,comuna}));
      if(nearby.length)return {exact,alternatives:nearby.slice(0,3),reason:'commune'};
    }
    if(f.dormitorios!=null){
      const beds=voiceMatches(rows,{...f,dormitorios:undefined}).filter(x=>x.d!=null&&Number.isFinite(Number(x.d))&&Number(x.d)!==f.dormitorios)
        .sort((a,b)=>Math.abs(Number(a.d)-f.dormitorios)-Math.abs(Number(b.d)-f.dormitorios)||(a.p??a.uf??0)-(b.p??b.uf??0));
      if(beds.length)return {exact,alternatives:beds.slice(0,3),reason:'beds'};
    }
    return {exact,alternatives:[],reason:''};
  }
  function alternativeDescription(result,f,spoken=false){
    const list=result.alternatives,zone=f.comuna?' en '+f.comuna:f.metro?' cerca del Metro':'';
    if(!list.length)return '';
    const price=(n)=>spoken?spokenPrice(n,f.moneda):f.moneda==='UF'?'UF '+nf.format(n):money(n);
    if(result.reason==='price'){
      const first=list[0],min=f.moneda==='UF'?first.uf:first.p;
      return 'Tengo opciones'+zone+' desde '+price(min)+', '+price(min-f.maximo)+' sobre tu presupuesto. ¿Las revisamos?';
    }
    if(result.reason==='commune')return 'No hay coincidencias'+zone+'. Tengo alternativas en '+[...new Set(list.map(x=>x.c))].join(' y ')+' dentro de tus filtros.';
    return 'No hay opciones'+zone+' de '+f.dormitorios+' dormitorios. Tengo alternativas de '+[...new Set(list.map(x=>Number(x.d)))].join(' o ')+' dormitorios.';
  }
  function searchNoResult(f){
    const zone=f.comuna?' en '+f.comuna:'';
    return f.metro?'No encontré opciones verificadas cerca de ese Metro. ¿Revisamos otro sector?':'No encontré opciones con esos requisitos'+zone+'. ¿Flexibilizamos el presupuesto o la comuna?';
  }
  function searchResultChips(f,result){
    return [...(result.reason==='price'?[{t:'Ver opciones sin tope',q:'Sin límite de presupuesto'}]:[]),'Cambiar presupuesto','Cambiar comuna',...(f.operacion==='rent'?[rentalCta()]:[])];
  }
  function prioritizePage(rows){
    const id=pagePropertyId(),i=rows.findIndex(x=>x.id===id);
    return i>0?[rows[i],...rows.slice(0,i),...rows.slice(i+1)]:rows;
  }
  function searchContext(){
    const prev=voiceFilters(),page=byId(pagePropertyId());
    if(!S.voiceOperation){if(section==='ventas')prev.operacion='buy';else if(section==='arriendos')prev.operacion='rent';else if(page)prev.operacion=page.op==='venta'?'buy':'rent';}
    return prev;
  }
  function voiceFilters(){
    const p=S.prefs||{};return {operacion:S.voiceOperation==='buy'?'buy':'rent',comuna:p.comuna||'',dormitorios:p.dorm,banos:p.banos,maximo:p.uf||p.budget,moneda:p.uf?'UF':'CLP',estacionamiento:!!p.est,tipo:p.tipo||'',metro:p.metro||''};
  }
  function applyVoiceFilters(f){
    const p=S.prefs;S.voiceOperation=f.operacion;
    if(f.comuna)p.comuna=f.comuna;else delete p.comuna;
    if(f.dormitorios!=null)p.dorm=f.dormitorios;else delete p.dorm;
    if(f.banos!=null)p.banos=f.banos;else delete p.banos;
    delete p.budget;delete p.uf;
    if(f.maximo>0)p[f.moneda==='UF'?'uf':'budget']=f.maximo;
    if(f.estacionamiento)p.est=true;else delete p.est;
    if(f.tipo)p.tipo=f.tipo;else delete p.tipo;
    if(f.metro)p.metro=f.metro;else delete p.metro;
    save();
  }
  function mergedSearchFilters(previous,a,utterance=''){
    const u=userSearchCriteria(utterance,ALL,previous.operacion==='rent'&&previous.maximo>0), f={...previous}, t=norm(utterance);
    const metroQuery=t.match(/\bmetro\b\s*(.*)/), lineQuery=t.match(/\b(?:linea\s*|l)([1-6](?:a|b)?)(?![a-z0-9])/);
    if(metroQuery||lineQuery){
      const raw=(metroQuery?.[1]||'').replace(/^(?:(?:de|del|la|el|una|un|alguna|algun|estacion|cerca|cercano|a)\s+)+/,'').split(/\b(?:hasta|por|con|de\s+\d|en\s+arriendo|en\s+venta|menos|presupuesto)\b/)[0].replace(/[?.!,]+$/,'').trim();
      const known=ALL.flatMap(x=>Array.isArray(x.nearbyMetro)?x.nearbyMetro:[]).map(s=>norm(s.name)).filter(Boolean).sort((a,b)=>b.length-a.length);
      const station=known.find(n=>(' '+t.replace(/[^a-z0-9 ]/g,' ')+' ').includes(' '+n+' '));
      f.metro=lineQuery?'linea '+lineQuery[1]:station||raw||'*';delete f.comuna;
    }else if(u.comuna)delete f.metro;
    const nextCommune=(metroQuery||lineQuery)?undefined:u.comuna??(!utterance?a.comuna:undefined);
    const nextOp=explicitSearchOperation(utterance,previous.operacion)||previous.operacion||'rent';
    const changed=nextCommune&&communeKey(nextCommune)!==communeKey(f.comuna);
    const opChanged=['rent','buy'].includes(nextOp)&&nextOp!==f.operacion;
    const retain=/\b(?:mismos?|mismas?|manteniendo|mantener|igual que|con los mismos filtros|como antes)\b/.test(t)||!!(changed&&!u.maximo&&!u.tipo&&/^(?:y\s+en|en)\b/.test(t.replace(/^[¿¡]+/,'')));
    const typeChanged=!!u.tipo&&!!voiceType(previous.tipo)&&voiceType(previous.tipo)!==u.tipo;
    const fresh=!retain&&(typeChanged||changed||opChanged||(u.comuna&&u.maximo>0)||(u.maximo>0&&(u.dormitorios!=null||u.banos!=null)&&/\b(?:busco|quiero|quisiera|gustaria|necesito|agendar|coordinar)\b/.test(t))||
      (!utterance&&a.comuna&&a.maximo>0&&changed));
    if(fresh){
      delete f.dormitorios;delete f.banos;delete f.estacionamiento;
      if(typeChanged){delete f.comuna;delete f.tipo;delete f.maximo;delete f.moneda;}
      if(opChanged){delete f.tipo;delete f.maximo;delete f.moneda;}
    }
    if(['rent','buy'].includes(nextOp))f.operacion=nextOp;
    if(typeof nextCommune==='string')f.comuna=nextCommune.trim().slice(0,80);
    // For a new search, do not reintroduce constraints carried by the AI
    // from previous turns. The current transcript takes precedence.
    const dorm=u.dormitorios??(!utterance?a.dormitorios:undefined);
    if(Number.isInteger(dorm)&&dorm>=0&&dorm<=30)f.dormitorios=dorm;
    if(/\b(?:cualquier cantidad de dormitorios|cualquier numero de dormitorios|sin importar los dormitorios|da lo mismo cuantos dormitorios|sin filtro de dormitorios)\b/.test(t))delete f.dormitorios;
    // The live transcript is authoritative. Do not import an old AI budget into a fresh request.
    const max=u.maximo??(!utterance?a.maximo:undefined);
    if(Number.isFinite(max)&&max>0){f.maximo=max;f.moneda=(u.moneda??a.moneda)==='UF'?'UF':'CLP';}
    if(/\b(?:sin (?:limite|tope|presupuesto)|cualquier precio|no importa el precio|presupuesto abierto|olvida (?:el )?presupuesto)\b/.test(t)){delete f.maximo;delete f.moneda;}
    for(const k of ['banos','estacionamiento','tipo']){
      const v=u[k]??(!utterance?a[k]:undefined);
      if(k==='banos'&&Number.isInteger(v)&&v>=0&&v<=30)f.banos=v;
      if(k==='estacionamiento'&&typeof v==='boolean')f.estacionamiento=v;
      if(k==='tipo'&&typeof v==='string'){const type=voiceType(v);if(type)f.tipo=type;else delete f.tipo;}
    }
    return f;
  }
  function mergeVoiceFilters(c,a){
    const f=mergedSearchFilters(c.filters,a,c.lastUser||'');
    c.filters=f;applyVoiceFilters(f);return f;
  }
  function compactVoice(){if(call){
    setPanelOpen(true);
    g('#zwVoice').classList.add('compact');save();scroll();requestAnimationFrame(scroll);
  }}
  const VOICE_STYLE='Habla como una asesora chilena de Santiago, con tuteo natural. Respuestas breves y precisas: una o dos frases, idealmente menos de 25 palabras. No repitas la solicitud ni menciones limitaciones del catálogo si hay resultados. Una sola pregunta al final. Usa «ya», «te muestro», «arriendo», «gastos comunes». No uses voseo rioplatense («querés», «tenés»). Pronuncia cien mil pesos (nunca ciento mil), novecientos cincuenta mil pesos y cuatrocientos mil pesos. Nunca digas «cuatrocientos pesos» por 400.000. Respeta literalmente los montos en palabras proporcionados; no leas dígitos ni el símbolo de moneda.';
  function spokenNumber(n){
    if(!Number.isFinite(n)||n<0||!Number.isSafeInteger(n))return '';
    const small=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
    const tens=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
    const hundreds=['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
    const apocope=v=>v.replace(/veintiuno$/,'veintiún').replace(/ y uno$/,' y un').replace(/(^| )uno$/,'$1un');
    if(n<30)return small[n];
    if(n<100)return tens[Math.floor(n/10)]+(n%10?' y '+small[n%10]:'');
    if(n===100)return 'cien';
    if(n<1000)return hundreds[Math.floor(n/100)]+(n%100?' '+spokenNumber(n%100):'');
    if(n<1000000){const q=Math.floor(n/1000);return (q===1?'mil':apocope(spokenNumber(q))+' mil')+(n%1000?' '+spokenNumber(n%1000):'');}
    if(n<1000000000000){const q=Math.floor(n/1000000);return (q===1?'un millón':apocope(spokenNumber(q))+' millones')+(n%1000000?' '+spokenNumber(n%1000000):'');}
    return '';
  }
  function spokenPrice(n,currency='CLP'){
    if(n==null||!Number.isFinite(n))return 'por confirmar';
    if(currency==='UF'){
      const whole=Math.floor(n), fraction=String(n).split('.')[1];
      return (spokenNumber(whole)||String(whole))+(fraction?' coma '+fraction.split('').map(v=>spokenNumber(Number(v))).join(' '):'')+' unidades de fomento';
    }
    const words=spokenNumber(Math.round(n));
    return words?words.replace(/veintiuno$/,'veintiún').replace(/ y uno$/,' y un').replace(/(^| )uno$/,'$1un')+(Math.round(n)%1000000===0&&n>=1000000?' de pesos':n===1?' peso':' pesos'):'por confirmar';
  }
  function voiceRow(x){const currency=x.uf!=null?'UF':'CLP';return {id:x.id,name:x.t,address:x.dir||null,commune:x.c,beds:x.d,baths:x.b,price:x.uf??x.p,currency,precioHablado:spokenPrice(x.uf??x.p,currency),parking:x.e?'Sí':'Por confirmar',commonExpensesCLP:x.gc??null,gastosComunesHablados:spokenPrice(x.gc),kind:x.op==='venta'?'buy':'rent',url:x.href};}
  function spokenSearchResult(list,total,f={},spoken=true){
    if(!total)return searchNoResult(f);
    const zone=f.comuna?' en '+(communeKey(f.comuna)==='santiago'?'Santiago Centro':f.comuna):f.metro?' cerca del Metro':'';
    const operation=f.operacion==='buy'?' en venta':' en arriendo';
    const count=spoken?spokenNumber(total):String(total);
    const prices=list.map(voiceRow),same=prices.every(x=>x.currency===prices[0].currency);
    const price=x=>spoken?x.precioHablado:x.currency==='UF'?'UF '+nf.format(x.price):money(x.price);
    const ordered=prices.slice().sort((a,b)=>a.price-b.price),first=ordered[0],last=ordered.at(-1);
    if(total===1)return 'Tengo una propiedad'+operation+zone+' por '+price(first)+'. ¿Te interesa?';
    const values=same?(total===2&&list.length===2?' por '+price(first)+' y '+price(last):' desde '+price(first)+(total===list.length&&last.price!==first.price?' hasta '+price(last):'')):'';
    return 'Tengo '+count+' propiedades'+operation+zone+values+'. ¿Te interesa alguna?';
  }
  function awaitCurrentTranscript(c){
    if(!c.transcriptionPending)return Promise.resolve();
    return new Promise(resolve=>{
      let finished=false;
      const done=()=>{if(finished)return;finished=true;clearTimeout(timer);if(c.transcriptReady===done)c.transcriptReady=null;resolve();};
      const timer=setTimeout(done,2000);c.transcriptReady=done;
    });
  }
  const VOICE_GREETING='Hola, ¿cómo estás?';
  function greetingLine(c){return c?.settings?.greeting||liveControl.greeting||VOICE_GREETING;}
  function nextServiceQuestion(onProperty,domain){
    if(onProperty)return '¿Te gustaría conocer más sobre esta propiedad o coordinar una visita?';
    if(domain==='parcelas')return 'Cuéntame, ¿buscas una parcela para vivir o para invertir?';
    if(domain==='proyectos')return 'Cuéntame, ¿estás buscando tu primera vivienda o una inversión?';
    if(domain==='propietario')return 'Cuéntame, ¿qué propiedad te gustaría arrendar?';
    if(domain==='admin')return 'Cuéntame, ¿en qué te puedo ayudar con la administración de tu propiedad?';
    if(domain==='corredor')return 'Cuéntame, ¿te gustaría trabajar con nosotros como corredor?';
    if(domain==='arriendos')return 'Cuéntame, ¿en qué comuna estás buscando arriendo?';
    if(domain==='ventas')return 'Cuéntame, ¿en qué comuna estás buscando comprar?';
    if(domain==='solicitud')return 'Cuéntame, ¿en qué te puedo ayudar con tu solicitud de arriendo?';
    if(domain==='simulador')return 'Cuéntame, ¿quieres saber cuánto podrías comprar?';
    return '¿Buscas arrendar o comprar una propiedad?';
  }
  function socialIntroReply(v,onProperty,domain){
    const q=norm(v).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
    if(!q)return '';
    const cleaned=q.replace(/^(?:hola |buenos dias |buenas tardes |buenas noches |eh |ya )+/,'').trim();
    if(/^(?:(?:muy |super |bastante )?bien|excelente|todo bien|todo tranquilo|bien bien|perfecto|hola|buenas|buenos dias|buenas tardes|buenas noches|como estas|que tal|gracias)(?: (?:muchas )?gracias)?(?: y (?:tu|usted)(?: como estas)?)?$/.test(cleaned)||!cleaned){
      const reply=/\by (?:tu|usted)\b|como estas|que tal/.test(q)?'Bien, gracias. ':'Qué bueno. ';
      return reply+nextServiceQuestion(onProperty,domain);
    }
    if(/^(?:mal|mas o menos|regular|no muy bien|no tan bien)(?: gracias)?(?: y tu)?$/.test(cleaned))return 'Pucha, espero que mejore tu día. '+nextServiceQuestion(onProperty,domain);
    return '';
  }
  function voiceStatus(c,phase){
    if(call!==c)return;
    const states={
      connecting:['Conectando…','Preparando la conversación','think'],
      greeting:['Zumi te saluda…','Escucha el saludo.','speak'],
      thinking:['Un momento…','Preparando mi respuesta.','think'],
      speaking:['Zumi está hablando…','Puedes conversar con Zumi.','speak'],
      listening:[c.muted?'Micrófono silenciado':'Te escucho…',c.muted?'Activa el micrófono para hablar.':'Habla cuando quieras.','listen'],
      hearing:['Te escucho…','Estoy escuchando tu voz.','listen'],
      unclear:['Te escucho…','No alcancé a entenderte. ¿Puedes repetirlo?','listen']
    };
    const state=states[phase];if(!state)return;
    g('#zwVst').textContent=state[0];g('#zwVsub').textContent=state[1];
    g('#zwBars').style.visibility=['speaking','listening','hearing','greeting','unclear'].includes(phase)?'visible':'hidden';
    pose(state[2]);c.phase=phase;
  }
  // Katty uses the existing OpenAI audio input + tools, but text output
  // is synthesized server-side by ElevenLabs. Never play OpenAI audio too.
  function kattyMode(c){return c.settings?.voice==='katty';}
  function kattyParts(text){
    const pieces=[];let rest=String(text||'').trim();
    while(rest.length>650){let i=rest.lastIndexOf(' ',650);if(i<200)i=650;pieces.push(rest.slice(0,i).trim());rest=rest.slice(i).trim();}
    if(rest)pieces.push(rest);return pieces;
  }
  function stopKattyCall(c){
    c.kattyEpoch=(c.kattyEpoch||0)+1;
    c.kattyAbort?.abort();c.kattyAbort=null;
    if(c.kattySource){try{c.kattySource.stop();}catch{}c.kattySource=null;}
    if(c.kattyResolve){c.kattyResolve();c.kattyResolve=null;}
    if(kattyMode(c)||c.verifiedTTS)c.audioPlaying=false;
  }
  async function playKatty(c,text,intro=false,onFailure=null){
    if(call!==c||(!kattyMode(c)&&!onFailure))return;
    stopKattyCall(c);const epoch=c.kattyEpoch,turn=c.turn;
    const valid=()=>call===c&&c.kattyEpoch===epoch&&c.turn===turn;
    const parts=kattyParts(text);if(!parts.length)return;
    c.audioPlaying=true;voiceStatus(c,intro?'connecting':'thinking');
    try{
      if(!c.kattyCtx)throw Error('Audio no disponible');
      let started=false;
      for(const part of parts){
        if(!valid())return;
        const ctl=new AbortController();c.kattyAbort=ctl;const timeout=setTimeout(()=>ctl.abort(),12000);
        let bytes;
        try{
          const r=await fetch('/.netlify/functions/zumi-tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:part}),signal:ctl.signal});
          if(!r.ok||!/^audio\//i.test(r.headers.get('content-type')||''))throw Error('Katty no disponible');
          bytes=await r.arrayBuffer();
        }finally{clearTimeout(timeout);if(c.kattyAbort===ctl)c.kattyAbort=null;}
        if(!valid())return;
        const buffer=await c.kattyCtx.decodeAudioData(bytes);
        if(!valid())return;
        if(c.kattyCtx.state!=='running'){
          await Promise.race([c.kattyCtx.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio bloqueado')),3000))]);
        }
        if(!valid())return;
        const source=c.kattyCtx.createBufferSource();c.kattySource=source;source.buffer=buffer;source.connect(c.kattyCtx.destination);
        await new Promise((resolve,reject)=>{
          let finished=false;
          const done=(error)=>{if(finished)return;finished=true;clearTimeout(timer);if(c.kattyResolve===done)c.kattyResolve=null;if(c.kattySource===source)c.kattySource=null;try{source.disconnect();}catch{}if(error)reject(error);else resolve();};
          const timer=setTimeout(()=>{if(finished)return;done(Error('Audio agotado'));try{source.stop();}catch{}},Math.ceil(buffer.duration*1000)+5000);
          c.kattyResolve=done;source.onended=()=>done();
          try{source.start();}catch(e){done(e);return;}
          if(!started){
            started=true;
            if(intro){c.greetingStarted=true;c.playbackReady=true;metric('greeting_latency',performance.now()-c.startedAt,null,'voice');voiceStatus(c,'greeting');}
            else{if(c.latencyAt!=null){metric('voice_latency',performance.now()-c.latencyAt,null,'voice');c.latencyAt=null;}voiceStatus(c,'speaking');}
          }
        });
      }
      if(!valid())return;
      c.audioPlaying=false;c.verifiedTTS=false;
      if(intro){c.greetingStopped=true;finishGreeting(c);}
      else{if(!c.pending&&!c.transcriptionPending&&!c.generating)voiceStatus(c,'listening');continueVoice(c);}
    }catch{
      if(!valid())return;
      stopKattyCall(c);
      if(onFailure){c.audioPlaying=false;onFailure();}else endCall('No pude reproducir la voz Katty. Puedes continuar por texto o volver a llamar cuando esté disponible.');
    }
  }
  function kattyResponseText(response){
    return (response?.output||[]).filter(x=>x.type==='message'&&x.role==='assistant').flatMap(x=>x.content||[]).filter(x=>x.type==='output_text'||x.type==='text').map(x=>x.text||'').join(' ').trim();
  }

  function sendGreeting(c){
    if(call!==c||c.greetingSent||!c.channelReady||!c.manualTurns||(!kattyMode(c)&&!c.audioAttached))return;
    clearTimeout(c.configTimer);
    // Explicit audio and an isolated input keep prior chat history out of the greeting.
    const text=greetingLine(c);
    if(kattyMode(c)){
      c.greetingSent=true;c.greetingTimer=setTimeout(()=>{if(call===c&&c.intro)endCall('No pude reproducir el saludo de Katty.');},25000);
      add(esc(text),'bot');voiceHistory('assistant',text);void playKatty(c,text,true);return;
    }
    const sent=voiceSend(c,{type:'response.create',response:{conversation:'none',input:[],output_modalities:['audio'],tool_choice:'none',instructions:'Pronuncia solamente esta frase con tono cálido y chileno, sin añadir nada. No hagas otra pregunta, espera después: '+JSON.stringify(text)}});
    if(!sent)return;
    c.greetingSent=true;c.generating=true;voiceStatus(c,'connecting');
    c.greetingTimer=setTimeout(()=>{if(call===c&&c.intro)endCall('No pude reproducir el saludo. Intenta llamar nuevamente o continúa por texto.');},16000);
  }
  function syncCallMic(c){
    const track=c.stream?.getAudioTracks()[0];if(track)track.enabled=!c.intro&&!c.muted&&!c.browserSpeaking;
    g('#zwVmute').classList.toggle('on',!!c.muted);
  }
  function finishGreeting(c){
    if(call!==c||!c.intro||!c.greetingStarted||!c.greetingStopped||!c.playbackReady)return;
    clearTimeout(c.greetingTimer);clearTimeout(c.configTimer);c.intro=false;c.awaitingGreetingAnswer=true;c.generating=false;c.audioPlaying=false;
    syncCallMic(c);if(!c.connectedMetric){c.connectedMetric=true;metric('call_connected',null,null,'voice');}
    for(const text of c.contextQueue.splice(0))voiceContext(c,text);
    voiceContext(c,'Ya saludaste diciendo únicamente '+JSON.stringify(greetingLine(c))+'. Espera la respuesta real del cliente. Si te cuenta qué busca, atiende directamente esa solicitud. Si responde solamente al saludo, contesta con naturalidad y recién pregunta qué necesita. Haz una pregunta a la vez.');
    voiceStatus(c,'listening');continueVoice(c);
  }
  function voiceSend(c,event){if(call===c&&c.dc?.readyState==='open'){c.dc.send(JSON.stringify(event));return true;}return false;}
  function activeIntentContext(c){
    if(!c.intentConfirmed)return 'Aún no sabemos si busca arriendo o compra. Pregunta qué operación desea antes de buscar; no asumas arriendo.';
    return c.filters?.operacion==='buy'?'El cliente busca COMPRA. No cambies a arriendo sin solicitud expresa.':'El cliente busca ARRIENDO. No preguntes si quiere comprar, no sugieras ventas, proyectos ni parcelas y no cambies la operación sin solicitud expresa.';
  }
  function clearForcedVoice(c){
    clearTimeout(c.forcedTimer);c.forcedTimer=null;c.forced=null;
    if(c.browserSpeaking){c.browserSpeaking=false;clearTimeout(c.browserTimer);try{window.speechSynthesis?.cancel();}catch{}c.audioPlaying=false;if(c.audio)c.audio.muted=kattyMode(c);syncCallMic(c);}
  }
  function forcedVoiceFallback(c,job){
    if(call!==c||c.forced!==job||job.turn!==c.turn||job.started)return;
    clearTimeout(c.forcedTimer);c.forcedTimer=null;c.forced=null;c.generating=false;
    voiceSend(c,{type:'response.cancel'});
    if(!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance){add('No pude reproducir el audio. La respuesta está en pantalla.','sys');voiceStatus(c,'listening');continueVoice(c);return;}
    c.browserSpeaking=true;c.audioPlaying=true;if(c.audio)c.audio.muted=true;syncCallMic(c);
    let finished=false;const finish=()=>{if(finished)return;finished=true;clearTimeout(c.browserTimer);if(call!==c||!c.browserSpeaking)return;c.browserSpeaking=false;c.audioPlaying=false;if(c.audio)c.audio.muted=kattyMode(c);syncCallMic(c);voiceStatus(c,'listening');continueVoice(c);};
    try{
      const u=new SpeechSynthesisUtterance(job.line);u.lang='es-CL';u.rate=1;
      const voices=window.speechSynthesis.getVoices(),v=voices.find(x=>/^es-CL$/i.test(x.lang))||voices.find(x=>/^es/i.test(x.lang));if(v)u.voice=v;
      u.onstart=()=>{if(call===c&&c.browserSpeaking)voiceStatus(c,'speaking');};u.onend=finish;u.onerror=finish;
      c.browserTimer=setTimeout(()=>{try{window.speechSynthesis.cancel();}catch{}finish();},Math.max(12000,job.line.length*100));
      window.speechSynthesis.speak(u);
    }catch{finish();}
  }
  function continueVoice(c){
    if(call!==c||c.intro||!c.needsResponse||c.generating||c.audioPlaying||c.pending||c.transcriptionPending)return;
    const line=c.nextSocialLine||c.nextSpokenSearch;
    if(line){
      c.needsResponse=false;c.nextSocialLine=null;c.nextSpokenSearch=null;c.responseTurn=c.turn;
      if(c.displayedSearchTurn!==c.turn)add(esc(line),'bot');voiceHistory('assistant',line);
      voiceContext(c,activeIntentContext(c)+' Última respuesta entregada al cliente: '+JSON.stringify(line)+'. Filtros activos: '+JSON.stringify(c.filters)+'. No repitas ni contradigas esta respuesta. Responde siempre en una o dos frases breves.');
      if(kattyMode(c)){void playKatty(c,line);return;}
      if(c.displayedSearchTurn===c.turn&&c.kattyCtx){
        const turn=c.turn;c.verifiedTTS=true;
        void playKatty(c,line,false,()=>{if(call!==c||turn!==c.turn)return;c.verifiedTTS=false;sendIsolatedLine(c,line);});return;
      }
      sendIsolatedLine(c,line);return;
    }
    voiceContext(c,activeIntentContext(c)+' Filtros activos: '+JSON.stringify(c.filters)+'. Si solicita disponibilidad consulta buscar_propiedades antes de responder, solo después de confirmar la operación. Si el cliente solicita agendar, usa la propiedad seleccionada y conserva fecha y hora solicitadas como preferencias; nunca confirmes la reserva. Si el cliente seleccionó una ficha, contesta sobre esa ficha; no conviertas su precio en presupuesto ni repitas la búsqueda. No vuelvas a preguntar la operación si ya se confirmó. Responde con una o dos frases, idealmente 25 palabras; solo una pregunta y sin repetir datos.');
    c.responseTurn=c.turn;
    if(voiceSend(c,{type:'response.create',response:{output_modalities:kattyMode(c)?['text']:['audio']}})){c.needsResponse=false;c.generating=true;voiceStatus(c,'thinking');}
  }
  function sendIsolatedLine(c,line){
      const job={line,turn:c.turn,started:false,id:null};c.forced=job;c.generating=true;voiceStatus(c,'thinking');
      const sent=voiceSend(c,{type:'response.create',response:{conversation:'none',input:[],output_modalities:['audio'],tool_choice:'none',instructions:VOICE_STYLE+' Lee exactamente esta frase sin agregar, omitir, explicar ni cambiar nada: '+JSON.stringify(line)}});
      if(!sent){forcedVoiceFallback(c,job);return;}
      c.forcedTimer=setTimeout(()=>forcedVoiceFallback(c,job),8500);
  }
  function voiceContext(c,text){voiceSend(c,{type:'conversation.item.create',item:{type:'message',role:'system',content:[{type:'input_text',text}]}});}
  function queueVoiceContext(c,text){if(call!==c)return;if(c.intro)c.contextQueue.push(text);else voiceContext(c,text);}
  // Neighborhood lookup uses the same verified Places endpoint in voice and text.
  const VOICE_NEARBY_CATEGORIES=[[/supermercado|almacen/,'supermercados','Supermercados'],[/farmacia/,'farmacias','Farmacias'],[/colegio|escuela|jardin infantil/,'colegios','Colegios'],[/universidad/,'universidades','Universidades'],[/hospital|clinica|centro de salud/,'hospitales','Salud'],[/parque|plaza/,'parques','Parques y plazas'],[/gimnasio/,'gimnasios','Gimnasios'],[/mall|centro comercial/,'centros_comerciales','Centros comerciales'],[/\bmetro\b/,'metro','Metro']];
  function voiceNearbyIntent(words,c){
    const q=norm(words),cats=VOICE_NEARBY_CATEGORIES.filter(([re])=>re.test(q));
    const general=/\b(?:cerca|cercan[oa]s?|alrededor|entorno|barrio|proxim[oa]s?)\b/.test(q);
    const search=/\b(?:busco|buscar|quiero|necesito|encuentra|muestrame|tienes|hay|ver)\s+(?:un |una |algun |alguna |otros? |otras? |mas )?(?:departamentos?|casas?|propiedades|arriendos?|locales?)\b/.test(q);
    const about=/\b(?:hay|queda|tiene|cerca|cercan[oa]s?|alrededor|entorno|barrio|proxim[oa]s?|algun[oa]s?|donde|distancia)\b/.test(q);
    if(search||(!cats.length&&!general))return null;
    if(cats.length===1&&cats[0][1]==='metro'&&!about)return null;
    if(!about&&!c.selected&&!pagePropertyId())return null;
    return cats.length?cats:VOICE_NEARBY_CATEGORIES.filter(x=>['supermercados','farmacias','colegios','parques'].includes(x[1]));
  }
  function resolveVoiceNearbyProperty(c,words){
    const q=norm(words).replace(/[.,]/g,' ');
    const named=ALL.filter(p=>{
      const addr=norm(p.dir).match(/([a-z]+)\s+(\d{2,6})\b/);
      return addr&&new RegExp('\\b'+addr[1]+'\\s+'+addr[2]+'\\b').test(q);
    });
    if(named.length===1)return named[0];
    if(named.length>1)return null;
    if(/\b[a-z]+\s+\d{2,6}\b/.test(q)&&/\b(?:este|esta|departamento|propiedad|casa|direccion)\b/.test(q))return null;
    return byId(c.selected)||byId(pagePropertyId())||((S.last||[]).length===1?byId(S.last[0]):null);
  }
  async function voiceNearby(c,words,cats){
    const turn=c.turn,valid=()=>call===c&&turn===c.turn&&!c.transcriptionPending;
    c.pending++;voiceStatus(c,'thinking');
    let line='';
    try{
      if(!await ensureCatalog())line='No pude verificar el catálogo en este momento. ¿Quieres que lo intentemos nuevamente?';
      else if(valid()){
        const p=resolveVoiceNearbyProperty(c,words);
        if(!p)line='¿De cuál de las propiedades quieres conocer el entorno? Dime su dirección o selecciona su ficha.';
        else{
          c.known.add(p.id);c.selected=p.id;S.viewing=p.id;save();
          // Reuse verified results briefly within this call, so follow-up questions do not exhaust the endpoint's rate limit.
          c.nearbyCache=c.nearbyCache||new Map();
          const requested=cats.slice(0,4);
          const groups=await Promise.all(requested.map(async ([,category,label])=>{
            try{
              if(category==='metro')return {label,places:(p.nearbyMetro||[]).slice(0,2)};
              const key=p.id+':'+category, cached=c.nearbyCache.get(key);
              if(cached&&Date.now()-cached.at<60000)return {label,places:cached.places};
              const res=await fetch('/.netlify/functions/zumi-nearby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,category}),signal:AbortSignal.timeout(12000)});
              if(!res.ok)throw Error('nearby');
              const data=await res.json();
              if(!Array.isArray(data.places))throw Error('nearby');
              const places=data.places.filter(x=>typeof x.name==='string'&&x.name&&Number.isFinite(x.distanceMeters)).slice(0,2);
              c.nearbyCache.set(key,{at:Date.now(),places});
              return {label,places};
            }catch{return {label,places:[],failed:true};}
          }));
          if(valid()){
            const verified=groups.filter(g=>g.places.length);
            const details=groups.map(g=>'<div style="border-top:1px solid rgba(128,128,128,.22);padding:8px 0"><b>'+esc(g.label)+'</b><div style="line-height:1.55;margin-top:4px">'+(g.failed?'No pude verificar esta categoría.':g.places.length?g.places.map(x=>esc(x.name)+' · '+Number(x.distanceMeters)+' m'+(Array.isArray(x.attributions)?x.attributions.map(a=>' · '+esc(a.provider||'')).join(''):'')).join('<br>'):'Sin resultados verificados.')+'</div></div>').join('');
            add('<b>Entorno de '+esc(p.dir||p.t)+'</b>'+details+'<div style="font-size:11px;opacity:.75">Distancias aproximadas en línea recta. Fuente de servicios: Google Maps.</div>','bot');
            compactVoice();
            const spoken=verified.map(g=>{const x=g.places[0];return g.label+': '+x.name+', a unos '+spokenNumber(x.distanceMeters)+' metros';});
            line=spoken.length?'Ya, cerca de este departamento encontré '+spoken.join('; ')+'. Las distancias son aproximadas en línea recta. Te dejé los detalles en pantalla.':groups.some(g=>g.failed)?'No pude verificar esos servicios cercanos en este momento.':'No encontré esos servicios dentro del radio consultado.';
            if(spoken.length&&groups.some(g=>g.failed))line+=' Hay otras categorías que no pude verificar.';
            if(cats.length>requested.length)line+=' Puedo revisar las demás categorías si quieres.';
          }
        }
      }
    }catch{line='No pude consultar los servicios cercanos en este momento.';}
    finally{
      c.pending--;
      if(valid()&&line){c.nextSocialLine=null;c.nextSpokenSearch=line;c.needsResponse=true;continueVoice(c);}
      else if(call===c)continueVoice(c);
    }
  }
  function presentVoiceSearch(c,f,result){
    const matches=prioritizePage(result.exact),exact=matches.slice(0,6),list=exact.length?exact:result.alternatives;
    metricSearch(f,matches.length,'voice');S.flow=null;S.await=null;applyVoiceFilters(f);
    c.selected=list.length===1?list[0].id:null;S.viewing=c.selected;c.visitOfferedFor=null;c.pendingVisit=null;c.activeVisitId=null;
    if(list.length){
      list.forEach(x=>c.known.add(x.id));
      add(esc(exact.length?spokenSearchResult(exact,matches.length,f,false):alternativeDescription(result,f,false)));
      c.displayedSearchTurn=c.turn;
      showCards(list);compactVoice();
      if(!exact.length)chips(searchResultChips(f,result));
    }else{S.last=[];save();compactVoice();chips(searchResultChips(f,result));}
    const line=exact.length?spokenSearchResult(exact,matches.length,f):list.length?alternativeDescription(result,f,true):searchNoResult(f);
    return {total:matches.length,propiedades:exact.map(voiceRow),alternativas:exact.length?[]:list.map(voiceRow),motivoAlternativas:result.reason||null,filtros:f,fraseRecomendada:line,nota:'Resultado verificado. Las alternativas no son coincidencias exactas; explica qué requisito cambia. No inventes datos ni cambies los filtros guardados.'};
  }
  async function directVoiceSearch(c,words){
    const turn=c.turn,valid=()=>call===c&&turn===c.turn&&!c.transcriptionPending;
    c.pending++;c.needsResponse=false;voiceStatus(c,'thinking');
    let line='';
    try{
      if(!await ensureCatalog(searchCorrection(words,c.filters)))line='No pude verificar el catálogo en este momento. ¿Intentamos nuevamente?';
      else if(valid()){
        const u=userSearchCriteria(words,ALL,false),f=mergeVoiceFilters(c,u);
        const result=presentVoiceSearch(c,f,searchOptions(ALL,f));c.lastSearchTurn=turn;c.lastSearchResult=result;line=result.fraseRecomendada;
      }
    }catch{line='No pude completar la búsqueda. ¿Intentamos nuevamente?';}
    finally{c.pending--;if(valid()&&line){c.nextSocialLine=null;c.nextSpokenSearch=line;c.needsResponse=true;}if(call===c)continueVoice(c);}
  }
  function voiceOperationChoice(words,previous){
    const t=norm(words);
    if(/\b(?:arriendo|arrendar|alquiler|alquilar)\b/.test(t)&&/\b(?:venta|ventas|comprar|compra)\b/.test(t)&&!/\b(?:solo|no quiero|no busco|prefiero|ahora quiero|mejor)\b/.test(t))return undefined;
    return explicitSearchOperation(words,previous);
  }
  function voiceIntentStep(c,words){
    if(specialist())return false;
    const q=norm(words),op=voiceOperationChoice(words,c.filters.operacion);
    if(/\b(?:arrendar mi|vender mi|administrar mi|publicar mi|proyectos? nuevos|parcelas?|terrenos?)\b/.test(q))return false;
    if(!c.intentConfirmed){
      if(!op){
        if(catalogSearchIntent(words,userSearchCriteria(words,ALL,false),c.filters,false))c.pendingIntentSearch=words;
        c.awaitingGreetingAnswer=false;c.nextSocialLine=(socialIntroReply(words,false,'home')||'¿Buscas arrendar o comprar una propiedad?');c.needsResponse=true;continueVoice(c);return true;
      }
      const prior=c.filters.operacion||c.previousOperation;
      if(prior&&prior!==op){c.filters={operacion:op};S.last=[];S.viewing=null;c.selected=null;c.known.clear();c.viewer?.close();}
      else c.filters={...c.filters,operacion:op};
      c.intentConfirmed=true;c.awaitingGreetingAnswer=false;applyVoiceFilters(c.filters);
      const pending=c.pendingIntentSearch;c.pendingIntentSearch=null;
      const criteria=userSearchCriteria(words,ALL,false);
      const specific=!!(criteria.comuna||criteria.tipo||criteria.maximo||criteria.dormitorios!=null||criteria.banos!=null||/\bmetro\b/.test(q));
      if(specific||pending){
        const combined=specific?words:(pending+' '+(op==='buy'?' en venta':' en arriendo'));
        c.lastUser=combined;void directVoiceSearch(c,combined);return true;
      }
      c.nextSocialLine=op==='buy'?'Perfecto. ¿En qué comuna te gustaría comprar?':'Perfecto. ¿En qué comuna buscas arriendo?';c.needsResponse=true;continueVoice(c);return true;
    }
    if(op&&op!==c.filters.operacion){
      const criteria=userSearchCriteria(words,ALL,false);
      c.viewer?.close();c.filters={operacion:op};S.last=[];S.viewing=null;c.selected=null;c.known.clear();c.visitOfferedFor=null;applyVoiceFilters(c.filters);
      if(!(criteria.comuna||criteria.tipo||criteria.maximo||criteria.dormitorios!=null||criteria.banos!=null)){
        c.nextSocialLine=op==='buy'?'Perfecto. ¿En qué comuna te gustaría comprar?':'Perfecto. ¿En qué comuna buscas arriendo?';c.needsResponse=true;continueVoice(c);return true;
      }
    }
    return false;
  }
  function visitReference(words,filters,selectedId=null){
    const operation=filters?.operacion==='buy'?'venta':filters?.operacion==='rent'?'arriendo':null;
    const rows=(S.last||[]).map(byId).filter(x=>x&&(!operation||x.op===operation));
    const selected=byId(selectedId)||byId(S.viewing)||byId(pagePropertyId());
    const active=selected&&(!operation||selected.op===operation)?selected:null;
    const ref=propertyReference(words,rows,active,filters||{});
    if(ref?.kind==='visit')return ref;
    if(ref?.kind==='clarify'||ref?.kind==='addressMissing')return ref;
    // An explicit listing reference with no match must not silently book the previous listing.
    if(/\b(?:la|el|opcion|propiedad)\s+(?:de\s+\$?\s*\d|primera|segunda|tercera|cuarta|ultima)\b/.test(norm(words)))return {kind:'clarify',rows};
    if(active)return {kind:'visit',property:active};
    if(rows.length===1)return {kind:'visit',property:rows[0]};
    return {kind:'clarify',rows};
  }
  async function handleVoiceVisit(c,words){
    const turn=c.turn;c.awaitingGreetingAnswer=false;c.needsResponse=false;c.resolvedPropertyTurn=turn;
    c.pending++;let available=false;
    try{available=await ensureCatalog();}catch{}finally{c.pending--;}
    if(call!==c||turn!==c.turn)return;
    if(!available){c.nextSpokenSearch='No pude verificar la propiedad. Intenta nuevamente.';c.needsResponse=true;continueVoice(c);return;}
    const p={...(c.pendingVisit||{}),...visitPreferences(words)};
    const ref=visitReference(words,c.filters,c.viewer?.dataset.propertyId||c.selected);
    if(ref.kind==='visit'){await propertySelectionVoice(c,words,{...ref,preferences:p});return;}
    c.pendingVisit=p;if(ref.kind==='addressMissing'){c.nextSpokenSearch='No encontré esa dirección. ¿Puedes confirmar la calle y el número?';c.needsResponse=true;continueVoice(c);return;}c.nextSpokenSearch=ref.rows.length?'¿Cuál propiedad quieres visitar? Dime el precio o el número de la opción.':'¿Qué propiedad te gustaría visitar?';c.needsResponse=true;continueVoice(c);
  }
  function acceptVoiceTurn(c,words){
    if(call!==c||c.intro||!/[\p{L}\p{N}]/u.test(words))return;
    c.lastUser=words;metric('message',null,null,'voice');
    const q=norm(words).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
    if(c.viewer&&/^(?:(?:puedes |podrias |quiero |por favor )?)(?:cerrar|cierra|cerrala|volver|regresar|vuelve|regresa|salir)(?:\b|$)/.test(q)){c.viewer.close();c.nextSpokenSearch='Ya, volvimos al chat.';c.needsResponse=true;continueVoice(c);return;}
    if(c.awaitingGreetingAnswer&&/^(?:hola )?(?:(?:zumi|sumi|summy) )?(?:(?:muy |todo |super )?bien|excelente|perfecto|gracias)(?: gracias)?(?: y tu)?$/.test(q)){c.awaitingGreetingAnswer=false;c.nextSocialLine='Bien, gracias. '+(!c.intentConfirmed?'¿Buscas arrendar o comprar una propiedad?':nextServiceQuestion(!!pagePropertyId(),section));c.needsResponse=true;continueVoice(c);return;}
    if(c.visitOfferedFor&&/^(?:si|si claro|dale|claro|por supuesto|bueno|perfecto|si por favor|ya|ok|de acuerdo)$/.test(q)){const x=byId(c.visitOfferedFor);if(x&&x.id===S.viewing){c.visitOfferedFor=null;void propertySelectionVoice(c,words,{kind:'visit',property:x});return;}}
    if(rentalIntent(words)){c.awaitingGreetingAnswer=false;showRentalForm();c.nextSocialLine='Ya, te dejé el formulario en pantalla. Puedes completarlo aquí mismo y enviarlo cuando estés listo.';c.needsResponse=true;continueVoice(c);return;}
    if(!specialist()&&visitIntent(words)){void handleVoiceVisit(c,words);return;}
    if(!specialist()&&c.activeVisitId){const p=visitPreferences(words);const x=byId(c.activeVisitId);if(x&&Object.keys(p).length&&!catalogSearchIntent(words,userSearchCriteria(words,ALL,false),c.filters,false)){void propertySelectionVoice(c,words,{kind:'visit',property:x,preferences:p});return;}}
    if(voiceIntentStep(c,words))return;
    if(!specialist()&&catalogAvailable){const ref=currentReference(words,c.filters,c.viewer?.dataset.propertyId||c.selected);if(ref){if(c.pendingVisit&&ref.property){const p={...c.pendingVisit,...visitPreferences(words)};void propertySelectionVoice(c,words,{kind:'visit',property:ref.property,preferences:p});}else void propertySelectionVoice(c,words,ref);return;}}
    const nearby=voiceNearbyIntent(words,c);if(nearby){c.awaitingGreetingAnswer=false;c.needsResponse=false;void voiceNearby(c,words,nearby);return;}
    if(!specialist()&&catalogSearchIntent(words,userSearchCriteria(words,ALL,false),c.filters,false)){c.viewer?.close();c.visitOfferedFor=null;c.awaitingGreetingAnswer=false;void directVoiceSearch(c,words);return;}
    if(c.awaitingGreetingAnswer){c.awaitingGreetingAnswer=false;c.nextSocialLine=socialIntroReply(words,!!pagePropertyId(),section)||null;}
    c.needsResponse=true;continueVoice(c);
  }
  function voiceHistory(role,content){S.hist=(S.hist||[]).concat({role,content:String(content).slice(0,750)}).slice(-16);save();}
  function openVoiceProperty(c,x){
    if(!x||!c.known.has(x.id)||!sameSite(x.href))return false;
    metric('property_view',null,x.c,'voice');S.viewing=x.id;c.selected=x.id;compactVoice();save();
    if(c.viewer?.open&&c.viewer.dataset.propertyId===x.id)return true;
    if(c.viewer){c.viewer.remove();c.viewer=null;}
    const dialog=document.createElement('dialog');dialog.dataset.propertyId=x.id;dialog.setAttribute('aria-label','Ficha de propiedad');dialog.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:100%;max-height:100%;margin:0;padding:0;border:0;background:white;color:#33214d;';
    const bar=document.createElement('div');bar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;padding:12px;background:#f3ecff';
    const summary=document.createElement('div');summary.textContent=propertyOpeningSummary(x,false);summary.style.cssText='flex-basis:100%;font:600 14px/1.45 system-ui;color:#33214d';bar.append(summary);
    for(const [label,fn] of [['Volver a Zumi',()=>dialog.close()],['Finalizar llamada',()=>endCall('Llamada finalizada')]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:10px 14px;border:0;border-radius:20px;background:#7138c8;color:white;font:600 14px system-ui';b.onclick=fn;bar.append(b);}
    const label=document.createElement('span');label.textContent='● Llamada activa con Zumi';label.style.cssText='align-self:center;color:#5832a8;font:600 13px system-ui;padding:0 6px';bar.append(label);
    const mic=document.createElement('button');mic.type='button';mic.textContent=c.muted?'Activar micrófono':'Silenciar micrófono';mic.style.cssText='padding:10px 14px;border:1px solid #7138c8;border-radius:20px;background:white;color:#7138c8;font:600 13px system-ui';mic.onclick=()=>{c.muted=!c.muted;syncCallMic(c);mic.textContent=c.muted?'Activar micrófono':'Silenciar micrófono';};bar.append(mic);
    const full=document.createElement('a');full.href=x.href;full.target='_blank';full.rel='noopener noreferrer';full.textContent='Abrir en otra pestaña';full.style.cssText='align-self:center;color:#5832a8;font:600 13px system-ui';bar.append(full);
    const frame=document.createElement('iframe');frame.title=x.t;frame.src=x.href;frame.style.cssText='width:100%;flex:1;min-height:0;border:0';
    dialog.append(bar,frame);document.body.append(dialog);c.viewer=dialog;
    dialog.addEventListener('close',()=>{dialog.remove();if(c.viewer===dialog)c.viewer=null;if(call===c)compactVoice();});
    try{dialog.showModal();dialog.style.display='flex';dialog.style.flexDirection='column';}catch{dialog.remove();c.viewer=null;return false;}
    return true;
  }
  async function runVoiceTool(c,j){
    if(!j.call_id||c.calls.has(j.call_id)||call!==c)return;c.calls.add(j.call_id);c.pending++;const turn=c.turn||0;
    let out;
    try{
      const a=JSON.parse(j.arguments||'{}');
      if(j.name==='buscar_propiedades'){
        await awaitCurrentTranscript(c);if(call!==c)return;if(turn!==(c.turn||0)){out={error:'interrumpido'};return;}
        if(!c.intentConfirmed&&!specialist()){out={error:'operacion_pendiente',mensaje:'Pregunta si busca arrendar o comprar antes de buscar.'};return;}
        if(visitIntent(c.lastUser||'')){out={error:'solicitud_visita',mensaje:'El cliente está solicitando una visita, no una nueva búsqueda.'};return;}
        if(c.resolvedPropertyTurn===turn){out={error:'propiedad_ya_seleccionada',mensaje:'La acción sobre la ficha ya fue resuelta. No repitas la búsqueda.'};return;}
        if(c.lastSearchTurn===turn&&c.lastSearchResult){out=c.lastSearchResult;return;}
        c.viewer?.close();compactVoice();const f=mergeVoiceFilters(c,a);
        if(!await ensureCatalog(searchCorrection(c.lastUser,c.filters))){out={error:'catalogo_temporalmente_no_disponible',mensaje:'No se pudo verificar el inventario. No inventes resultados.'};}
        else if(call===c){
          if(turn!==(c.turn||0)){out={error:'interrumpido'};return;}
          out=presentVoiceSearch(c,f,searchOptions(ALL,f));c.lastSearchTurn=turn;c.lastSearchResult=out;c.nextSpokenSearch=out.fraseRecomendada;
        }
      }else if(j.name==='mostrar_seccion'){
        const requested=String(a.seccion||section);
        const requestedOperation=requested==='ventas'?'buy':requested==='arriendos'?'rent':null;
        const explicit=explicitSearchOperation(c.lastUser,c.filters?.operacion);
        const wantsProject=/\b(?:proyectos? nuevos|proyectos? inmobiliarios|parcelas?|terrenos?)\b/.test(norm(c.lastUser));
        if((requestedOperation&&requestedOperation!==c.filters?.operacion&&explicit!==requestedOperation)||(['proyectos','parcelas'].includes(requested)&&c.filters?.operacion==='rent'&&!wantsProject)){out={error:'operacion_no_solicitada',mensaje:activeIntentContext(c)};}
        else if(!SECTION_UI[requested]){out={error:'seccion_desconocida'};}
        else{
          switchSection(requested);if(requestedOperation){c.filters={...c.filters,operacion:requestedOperation};applyVoiceFilters(c.filters);}compactVoice();
          if(requested==='proyectos'&&a.accion==='formulario'){const id=(Array.isArray(a.ids)?a.ids:[]).find(id=>PROJ.some(p=>!p.parcela&&p.id===id))||sectionFocus();if(id){showProjectQuote(id,true);out={mostrado:true,nota:'Se mostró un botón para abrir el cotizador completo de ese proyecto en la web. Pide al cliente que lo presione cuando esté listo. Al navegar termina la llamada; no se abrió un formulario en el chat ni se envió ninguna cotización.'};}else{showProjectQuote('',true);out={error:'proyecto_no_identificado',nota:'Se mostraron los proyectos para elegir cuál cotizar.'};}}
          else if(a.accion==='contacto'){sectionContact();out={mostrado:true,nota:'Se mostró el contacto, no se ha confirmado ninguna visita.'};}
          else if(a.accion==='formulario'){sectionFormChips();out={mostrado:true,nota:['propietario','solicitud'].includes(section)?'Se abrió el formulario dentro del chat. El cliente debe completarlo y enviarlo.':'Se mostró el acceso al formulario.'};}
          else if(requested==='propietario'){showOwnerPlans();out={mostrado:true,nota:'Comparativa visual de planes mostrada con botones para inscribir la propiedad.'};}
          else{await ensureCatalog();await knowledgeReady;const rows=sectionRows();const selected=Array.isArray(a.ids)&&a.ids.length?rows.filter(x=>a.ids.includes(x.id)):sectionFocus()?rows.filter(x=>x.id===sectionFocus()):rows.slice(0,6);
            if(selected.length)showCards(selected);
            out={total:selected.length,mostrado:!!selected.length,proyectos:selected.map(x=>({id:x.id,nombre:x.t,comuna:x.c,desdeUF:x.uf,precioCLP:x.p,datos:[...(knowledge?.parcelas||[]),...(knowledge?.proyectos||[])].find(k=>k.id===x.id)||null}))};
          }
        }
      }else if(j.name==='abrir_ficha'||j.name==='consultar_ficha'||j.name==='preparar_visita'){
        const id=String(a.id||c.selected||S.viewing||'');const x=byId(id);
        if(!x||!c.known.has(id))out={error:'ficha_no_identificada',mensaje:'Pregunta cuál de las propiedades mostradas desea.'};
        else if(j.name==='abrir_ficha'){const opened=openVoiceProperty(c,x);out={fichaAbierta:opened,propiedad:voiceRow(x)};if(opened)speakOpenedProperty(c,x);}
        else if(j.name==='consultar_ficha'){
          c.selected=x.id;S.viewing=x.id;save();out=voiceRow(x);
          try{const res=await fetch('/api/properties?id='+encodeURIComponent(id),{signal:c.abort.signal});if(res.ok){const detail=(await res.json()).properties?.find(v=>v.id===id);if(detail)out={...out,superficieUtil:detail.usableArea,descripcion:String(detail.description||'').slice(0,1000)};}}catch{}
        }else{
          c.viewer?.close();compactVoice();c.selected=id;S.viewing=id;
          const preferences=visitPreferences(c.lastUser||'');if(!preferences.hora&&typeof a.horario==='string'){const suggested=visitOptions(a.horario.trim()).p;if(suggested.hora)preferences.hora=suggested.hora;}
          showVisitForm(x,preferences);c.activeVisitId=x.id;c.resolvedPropertyTurn=turn;c.displayedSearchTurn=turn;c.nextSpokenSearch=visitReply(preferences);c.needsResponse=true;
          out={formularioAbierto:true,propiedad:voiceRow(x),mensaje:'Solicita completar y confirmar la solicitud en el chat; no se ha reservado ni enviado aún.'};
        }
      }else out={error:'accion_desconocida'};
    }catch{out={error:'consulta_no_disponible',mensaje:'No se pudo completar la consulta. No inventes datos.'};}
    finally{
      c.pending--;if(call!==c)return;
      voiceSend(c,{type:'conversation.item.create',item:{type:'function_call_output',call_id:j.call_id,output:JSON.stringify(out||{error:'consulta_cancelada'})}});
      if(turn===(c.turn||0)&&c.resolvedPropertyTurn!==turn&&!(c.lastSearchTurn===turn&&(c.forced||c.verifiedTTS||c.displayedSearchTurn===turn&&!c.nextSpokenSearch))&&!c.audioPlaying)c.needsResponse=true;continueVoice(c);
    }
  }
  function endCall(msg){
    const c=call;call=null;if(c){metric('call_end',c.secs||0,null,'voice');if(!c.connectedMetric||/No pude|bloqueó|perdió|cerró|falló/i.test(msg||''))metric('call_error',null,null,'voice');clearTimeout(c.disconnectTimer);clearInterval(c.timer);clearTimeout(c.timeout);clearTimeout(c.configTimer);clearTimeout(c.greetingTimer);clearTimeout(c.transcribeTimer);clearTimeout(c.browserTimer);clearForcedVoice(c);c.abort.abort();stopKattyCall(c);if(c.kattyCtx)void c.kattyCtx.close().catch(()=>{});c.viewer?.remove();c.dc?.close();c.pc?.close();c.stream?.getTracks().forEach(t=>t.stop());c.audio?.remove();}
    g('#zwVoice').classList.remove('on','compact');g('#zwVmute').classList.remove('on');pose('wait');if(msg)add(msg,'sys');
  }
  g('#zwVsee').onclick=compactVoice;
  function formatCallTime(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
  g('#zwCall').onclick=async()=>{
    if(call){g('#zwVoice').classList.toggle('compact');return;}
    // Unlock Web Audio on the user's click, before awaiting network or mic.
    let kattyCtx=null;const unlock=()=>{try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const ctx=new AC();void ctx.resume().catch(()=>{});return ctx;}catch{return null;}};
    kattyCtx=unlock();
    await refreshControl();if(call){if(kattyCtx)void kattyCtx.close().catch(()=>{});return;}if(!liveControl.calls_enabled){if(kattyCtx)void kattyCtx.close().catch(()=>{});add('Las llamadas están temporalmente pausadas. Podemos seguir conversando por texto.');return;}stopSpeech();
    if(liveControl.voice==='katty'&&!kattyCtx)kattyCtx=unlock();

    if(liveControl.voice==='katty'&&!kattyCtx){add('Este navegador no admite la reproducción de Katty. Puedes seguir por texto.','sys');return;}
    const c={abort:new AbortController(),secs:0,calls:new Set(),known:new Set(),filters:searchContext(),pending:0,generating:false,needsResponse:false,intro:true,muted:false,manualTurns:false,greetingSent:false,channelReady:false,audioAttached:false,playbackReady:false,greetingStarted:false,greetingStopped:false,audioPlaying:false,contextQueue:[],spokenItems:new Set(),seenTranscripts:new Set()};
    c.previousOperation=S.voiceOperation;c.intentConfirmed=section==='ventas'||section==='arriendos'||!!pagePropertyId();if(!c.intentConfirmed&&!specialist()){delete c.filters.operacion;}
    call=c;c.settings={...liveControl};c.kattyCtx=kattyCtx;c.usageResponses=new Set();c.startedAt=performance.now();c.turn=0;metric('call_attempt',null,null,'voice');g('#zwVoice').classList.remove('compact');g('#zwVoice').classList.add('on');g('#zwVst').textContent='Conectando…';g('#zwVsub').textContent='Preparando la conversación';g('#zwBars').style.visibility='hidden';g('#zwVt').textContent='00:00 / '+formatCallTime(c.settings.max_call_seconds);
    c.timeout=setTimeout(()=>{if(call===c)endCall('No pude conectar la llamada. Inténtalo nuevamente.');},35000);
    try{
      c.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      if(call!==c){c.stream.getTracks().forEach(t=>t.stop());return;}
      c.pc=new RTCPeerConnection();c.audio=document.createElement('audio');c.audio.autoplay=true;c.audio.setAttribute('playsinline','');c.audio.muted=false;document.body.append(c.audio);
      c.pc.ontrack=e=>{
        if(call!==c)return;if(kattyMode(c)){c.audio.muted=true;return;}c.audio.srcObject=e.streams[0]||new MediaStream([e.track]);c.audioAttached=true;
        c.audio.play().then(()=>{if(call===c){c.playbackReady=true;finishGreeting(c);}}).catch(()=>{if(call===c)endCall('El navegador bloqueó la reproducción de audio. Vuelve a iniciar la llamada.');});
        sendGreeting(c);
      };
      c.pc.onconnectionstatechange=()=>{if(call!==c)return;const state=c.pc.connectionState;clearTimeout(c.disconnectTimer);if(state==='failed')endCall('Se perdió la conexión de voz.');else if(state==='disconnected'){g('#zwVsub').textContent='Intentando recuperar la conexión…';c.disconnectTimer=setTimeout(()=>{if(call===c&&c.pc.connectionState==='disconnected')endCall('Se perdió la conexión de voz. Puedes continuar por texto.');},10000);}else if(state==='connected'&&!c.intro&&!c.generating&&!c.audioPlaying)voiceStatus(c,'listening');};
      syncCallMic(c); // Keep the mic quiet while Zumi delivers the opening line.
      c.stream.getTracks().forEach(t=>c.pc.addTrack(t,c.stream));
      const dc=c.dc=c.pc.createDataChannel('oai-events');
      dc.onopen=()=>{
        if(call!==c)return;clearTimeout(c.timeout);c.channelReady=true;
        // The server starts with manual VAD. Confirm it before opening the mic.
        if(!c.manualTurns)voiceSend(c,{type:'session.update',session:{type:'realtime',audio:{input:{turn_detection:{type:'server_vad',threshold:0.60,prefix_padding_ms:300,silence_duration_ms:800,create_response:false,interrupt_response:true}}}}});
        c.configTimer=setTimeout(()=>{if(call===c&&!c.greetingSent)endCall('No pude preparar el audio de la llamada. Inténtalo nuevamente.');},12000);
        sendGreeting(c);
        c.timer=setInterval(()=>{if(call!==c)return;c.secs++;g('#zwVt').textContent=formatCallTime(c.secs)+' / '+formatCallTime(c.settings.max_call_seconds);if(c.secs>=c.settings.max_call_seconds)endCall('Llamada finalizada');},1000);
        void ensureCatalog().then(()=>{
          if(call!==c)return;
          const recent=(S.last||[]).map(byId).filter(Boolean).slice(0,3);recent.forEach(x=>c.known.add(x.id));
          const selected=byId(pagePropertyId()||S.viewing);if(selected){c.known.add(selected.id);c.selected=selected.id;}
          const context='Contexto guardado, no es una solicitud nueva: '+JSON.stringify({seccion:section,filtros:c.filters,propiedadesMostradas:recent.map(voiceRow),ficha:selected?voiceRow(selected):null,conversacion:(S.hist||[]).slice(-8)})+'. Después del saludo espera una intervención real del cliente. Nunca expliques limitaciones del catálogo sin que el cliente haya solicitado buscar. Si la operación aún no se confirmó en esta llamada, pregunta si busca arriendo o compra. Después de confirmarla, mantén la operación vigente; no vuelvas a preguntarlo ni sugieras ventas a quien busca arriendo. Solo cambia si el cliente lo pide expresamente. Para buscar usa buscar_propiedades y sus resultados verificados, incluso si el cliente solo menciona un tipo de propiedad (por ejemplo algún local comercial) sin comuna ni presupuesto. Nunca exijas presupuesto para buscar. Si cambia de tipo, no arrastres filtros anteriores salvo solicitud expresa. Si cambia de comuna o hace una nueva búsqueda con comuna y precio, elimina los dormitorios anteriores salvo que pida conservarlos. Mantén el presupuesto como preferencia hasta que indique otro o pida quitarlo; si no hay coincidencias exactas muestra alternativas verificadas y explica la diferencia. Si cuestiona el resultado vuelve a consultar el catálogo. No apliques requisitos no pedidos. Si dice propiedad o inmueble no es un tipo. '+VOICE_STYLE;
          queueVoiceContext(c,context);
        });
        void knowledgeReady.then(k=>{
          if(call!==c||!k)return;
          const focus=sectionFocus();
          const projectSummaries=(k.proyectos||[]).map(x=>({id:x.id,nombre:x.nombre,comuna:x.comuna,desdeUF:x.desdeUF,entrega:x.entrega,especificaciones:x.especificaciones,tipologias:x.tipologias,reserva:x.reserva}));
          const data={seccion:section,parcelas:k.parcelas,proyectos:projectSummaries,proyectoEnPantalla:(k.proyectos||[]).find(x=>x.id===focus)||null,servicios:k.servicios};
          queueVoiceContext(c,'Información comercial pública del sitio: '+JSON.stringify(data)+'. En secciones de parcelas, proyectos o servicios responde usando estos datos, no la búsqueda de arriendos. Para mostrar tarjetas o derivar a formulario usa mostrar_seccion. Para cotizar un proyecto, solo cuando el cliente lo solicite, usa mostrar_seccion con seccion proyectos, accion formulario e ids con el slug exacto del proyecto; muestra un botón que abre el cotizador web completo fuera del chat. No pidas datos de cotización en la conversación ni digas que se abrió un formulario dentro del chat. Prioriza el proyecto en pantalla. Puedes asesorar sobre todos los servicios aunque el cliente esté en otra sección. Si un propietario pide comparar planes usa mostrar_seccion con seccion propietario y accion listar. Si quiere inscribir la propiedad usa accion formulario. Si busca registrar una solicitud de arriendo o no encuentra coincidencias y quiere dejar sus datos, usa mostrar_seccion con seccion solicitud y accion formulario. Nunca pidas los datos personales por voz, deja que el cliente complete el formulario dentro del chat. Nunca inventes disponibilidad, tasas, precios o confirmaciones. Para obtener detalles completos de cualquier otro proyecto llama mostrar_seccion con accion listar e ids exactos antes de responder. Si falta un dato ofrece consultar al equipo.');
        });
      };
      dc.onmessage=e=>{try{if(call!==c)return;const j=JSON.parse(e.data);
        if(j.type==='session.created'||j.type==='session.updated'){
          const vad=j.session?.audio?.input?.turn_detection;
          if(vad?.create_response===false){c.manualTurns=true;sendGreeting(c);}
        }
        if(j.type==='input_audio_buffer.speech_started'&&!c.intro&&!c.muted){
          if(kattyMode(c)||c.verifiedTTS){stopKattyCall(c);c.verifiedTTS=false;}
          clearForcedVoice(c);c.lastUser='';c.turn=(c.turn||0)+1;c.needsResponse=false;c.nextSocialLine=null;c.nextSpokenSearch=null;c.latencyAt=null;c.transcriptionPending=true;
          if(j.item_id){c.spokenItems.add(j.item_id);c.activeSpeechItem=j.item_id;}voiceStatus(c,'hearing');
        }
        if(j.type==='input_audio_buffer.speech_stopped'&&!c.intro&&c.transcriptionPending){
          c.latencyAt=performance.now();voiceStatus(c,'thinking');clearTimeout(c.transcribeTimer);
          c.transcribeTimer=setTimeout(()=>{if(call===c&&c.transcriptionPending){c.transcriptionPending=false;c.transcriptReady?.();voiceStatus(c,'unclear');}},8500);
        }
        if(j.type==='conversation.item.input_audio_transcription.failed'){
          clearTimeout(c.transcribeTimer);c.transcriptionPending=false;c.transcriptReady?.();
          if(!c.intro&&!c.generating&&!c.audioPlaying)voiceStatus(c,'unclear');
        }
        if(j.type==='conversation.item.input_audio_transcription.completed'){
          const heard=j.item_id?c.spokenItems.has(j.item_id)&&(!c.activeSpeechItem||c.activeSpeechItem===j.item_id):!!c.transcriptionPending;
          if(!heard&&!c.intro)return;
          if(j.item_id&&c.seenTranscripts.has(j.item_id))return;
          if(j.item_id)c.seenTranscripts.add(j.item_id);
          clearTimeout(c.transcribeTimer);c.transcriptionPending=false;c.transcriptReady?.();
          const words=String(j.transcript||'').trim();
          if(!c.intro&&heard&&/[\p{L}\p{N}]/u.test(words)){
            add(esc(words),'me');voiceHistory('user',words);acceptVoiceTurn(c,words);
          }else if(!c.intro&&!c.generating&&!c.audioPlaying)voiceStatus(c,'listening');
        }
        if(!kattyMode(c)&&j.type==='response.output_audio_transcript.done'&&j.transcript&&!c.forced&&(!c.lastForcedId||j.response_id!==c.lastForcedId)&&!c.browserSpeaking&&!c.verifiedTTS){add(esc(j.transcript),'bot');voiceHistory('assistant',j.transcript);}
        if(j.type==='response.created'){
          c.generating=true;
          if(c.forced&&!c.forced.id){c.forced.id=j.response?.id;c.lastForcedId=c.forced.id;}
          if(c.intro&&c.greetingSent)c.greetingResponseId=j.response?.id;
          if(!c.intro)voiceStatus(c,'thinking');
        }
        if(!kattyMode(c)&&j.type==='output_audio_buffer.started'){
          if(c.browserSpeaking||c.verifiedTTS){voiceSend(c,{type:'response.cancel'});return;}
          c.audioPlaying=true;
          if(c.forced&&(!c.forced.id||j.response_id===c.forced.id)){c.forced.started=true;clearTimeout(c.forcedTimer);}
          if(c.intro&&c.greetingSent&&(!c.greetingResponseId||j.response_id===c.greetingResponseId)){c.greetingStarted=true;metric('greeting_latency',performance.now()-c.startedAt,null,'voice');voiceStatus(c,'greeting');}
          else if(!c.intro){if(c.latencyAt!=null){metric('voice_latency',performance.now()-c.latencyAt,null,'voice');c.latencyAt=null;}voiceStatus(c,'speaking');}
        }
        if(j.type==='response.done'){
          const u=j.response?.usage,rid=j.response?.id;
          if(u&&rid&&!c.usageResponses.has(rid)){c.usageResponses.add(rid);for(const [ev,v] of [['voice_input_audio',u.input_token_details?.audio_tokens],['voice_output_audio',u.output_token_details?.audio_tokens],['voice_input_text',u.input_token_details?.text_tokens],['voice_output_text',u.output_token_details?.text_tokens]])if(Number.isInteger(v)&&v>=0)metric(ev,v,null,'voice');}
          c.generating=false;
          if(c.verifiedTTS)return;
          if(c.forced&&(!c.forced.id||rid===c.forced.id)&&j.response?.status!=='completed'&&!c.forced.started){forcedVoiceFallback(c,c.forced);return;}
          if(kattyMode(c)){
            const response=j.response;
            if(!c.intro&&response?.status==='completed'&&c.responseTurn===c.turn&&!c.transcriptionPending&&!response.output?.some(x=>x.type==='function_call')){
              const text=kattyResponseText(response);if(text){add(esc(text),'bot');voiceHistory('assistant',text);void playKatty(c,text);return;}
            }
            if(!c.intro&&!c.pending&&!c.transcriptionPending&&!c.audioPlaying)voiceStatus(c,'listening');continueVoice(c);return;
          }
          if(c.intro){
            if(['failed','cancelled','incomplete'].includes(j.response?.status))endCall('No pude completar el saludo. Intenta nuevamente.');
          }else{
            if(j.response?.status==='failed'&&!c.audioPlaying){add('No pude reproducir esa respuesta. ¿Puedes repetir la pregunta?','sys');}
            if(!c.audioPlaying&&!c.pending&&!c.transcriptionPending)voiceStatus(c,'listening');
            continueVoice(c);
          }
        }
        if(!kattyMode(c)&&j.type==='output_audio_buffer.stopped'){
          if(c.browserSpeaking||c.verifiedTTS)return;
          c.audioPlaying=false;
          if(c.forced&&(!c.forced.id||j.response_id===c.forced.id)&&c.forced.started)clearForcedVoice(c);
          if(c.intro&&c.greetingStarted&&(!c.greetingResponseId||j.response_id===c.greetingResponseId)){c.greetingStopped=true;finishGreeting(c);}
          else if(!c.intro){if(!c.generating&&!c.pending&&!c.transcriptionPending)voiceStatus(c,'listening');continueVoice(c);}
        }
        if(!kattyMode(c)&&j.type==='output_audio_buffer.cleared'&&!c.intro&&!c.browserSpeaking&&!c.verifiedTTS){c.audioPlaying=false;continueVoice(c);}
        if(j.type==='response.function_call_arguments.done'&&!c.intro)void runVoiceTool(c,j);
        if(j.type==='error'){
          c.generating=false;
          if(c.intro){endCall('No pude iniciar correctamente el audio. Intenta llamar nuevamente.');}
          else{if(c.forced&&!c.forced.started){forcedVoiceFallback(c,c.forced);return;}if(!c.audioPlaying&&!c.pending)voiceStatus(c,'listening');continueVoice(c);}
        }
      }catch{}};
      dc.onclose=()=>{if(call===c)endCall('Se cerró la conexión de voz.');};
      const offer=await c.pc.createOffer();await c.pc.setLocalDescription(offer);
      const r=await fetch('/.netlify/functions/zumi-voz',{method:'POST',headers:{'Content-Type':'application/sdp'},body:offer.sdp,signal:c.abort.signal});
      if(!r.ok)throw Error();if(call===c){const provider=r.headers.get('x-zumi-voice');if(provider&&provider!==c.settings.voice){controlAt=0;endCall('La configuración de voz cambió. Vuelve a iniciar la llamada.');return;}await c.pc.setRemoteDescription({type:'answer',sdp:await r.text()});}
    }catch{if(call===c)endCall('No pude iniciar la llamada. Puedes usar el chat de texto.');}
  };
  g('#zwVend').onclick=()=>endCall('Llamada finalizada');g('#zwVtxt').onclick=()=>endCall('Seguimos por texto');g('#zwVmute').onclick=()=>{if(call){call.muted=!call.muted;syncCallMic(call);if(!call.intro&&!call.generating&&!call.audioPlaying)voiceStatus(call,'listening');}};
  window.addEventListener('pagehide',()=>{close();});
  window.addEventListener('pageshow',e=>{if(e.persisted){setPanelOpen(false);save();}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open'))close();});

  /* ---------- restore chat history, but never auto-open on navigation ---------- */
  async function restoreCards(){
    const groups=Array.from(msgs.querySelectorAll('.zw-cards[data-restore]'));
    if(!groups.length)return;
    if(!await ensureCatalog())return;
    for(const group of groups){
      if(!group.isConnected)continue;
      const ids=Array.from(group.querySelectorAll('a[data-act="view"]')).map(a=>a.dataset.id);
      const list=ids.map(id=>byId(id)||PROJ.find(p=>p.id===id)).filter(Boolean);
      if(!list.length){group.remove();continue;}
      group.innerHTML=list.map(card).join('');group.removeAttribute('data-restore');group.hidden=false;
    }
    save();if(S.open)scroll();
  }
  if(S.html){
    msgs.innerHTML=S.html.split('/assets/zumi-planes-propietarios.svg').join('/assets/planes-propietarios-original.jpg');
    msgs.querySelectorAll('.zw-typing').forEach(t=>t.parentElement.remove());
    msgs.querySelectorAll('iframe[data-quote]').forEach(frame=>{
      const id=frame.dataset.quote,project=PROJ.find(p=>!p.parcela&&p.id===id);
      const wrapper=frame.parentElement;
      if(project)wrapper.innerHTML='<div class="zw-chips"><button class="pri" data-act="projectquote" data-id="'+esc(id)+'">Cotizar '+esc(project.t)+'</button></div>';
      else wrapper.remove();
    });
    msgs.querySelectorAll('a[href*="cotizacion.html"]').forEach(a=>{
      try{const u=new URL(a.getAttribute('href'),location.origin),id=u.searchParams.get('slug');if(u.origin===location.origin&&PROJ.some(p=>!p.parcela&&p.id===id)){a.href=projectQuote(id);a.dataset.act='projectquote';a.dataset.id=id;}}catch{}
    });
    // Rebuild saved cards from the current public catalog before showing them.
    msgs.querySelectorAll('.zw-cards').forEach(el=>{el.hidden=true;el.setAttribute('data-restore','1');});
    msgs.querySelectorAll('.zw-cmp').forEach(el=>el.remove());
    msgs.querySelectorAll('form[data-visit-form]').forEach(f=>{delete f.dataset.submitting;f.querySelector('button').disabled=false;});
    msgs.querySelectorAll('form[data-rental-form]').forEach(f=>{delete f.dataset.submitting;f.reset();f.querySelector('[data-rental-complement]').hidden=true;f.querySelectorAll('[data-commune]').forEach(el=>el.hidden=false);rentalStep(f,0);f.querySelector('[type=submit]').disabled=false;f.querySelector('[type=submit]').textContent='Enviar solicitud de arriendo';});
    msgs.querySelectorAll('form[data-owner-form]').forEach(f=>{delete f.dataset.submitting;f.querySelector('button[type=submit]').disabled=false;f.querySelector('button[type=submit]').textContent='Enviar e inscribir mi propiedad';f.querySelector('.zw-owner-status').textContent='';});
  }
  setPanelOpen(false);save();
  void restoreCards();
})();
