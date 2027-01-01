import {PHONE,COLORS,productColors,CATEGORIES,OCCASIONS,CATEGORY_SINGULAR,filterItems,readCatalogFilters,readSelection,itemUrl,buildWhatsAppUrl,cleanDedication,DEDICATION_LIMIT,formatPrice,hasPrice,bundleComparison,isOrderable} from './catalog-model.js?v=sku-38';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const origin=location.origin;
const baseTitle='ממדאיקה | נטלות ומתנות יודאיקה בתלת־ממד';
const baseDescription=$('meta[name="description"]').content;
const catalogOrigin='https://memadaika.co.il';
function searchMetadata(item){
  let canonical=$('link[rel="canonical"]');
  if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}
  canonical.href=item?.id==='SET_NEW_HOME'?catalogOrigin+'/housewarming':item?catalogOrigin+'/item/'+item.id+'.html':catalogOrigin+'/';
  const ogUrl=$('meta[property="og:url"]');
  if(ogUrl)ogUrl.content=canonical.href;
  $('meta[name="description"]').content=item?item.fullName+'. '+item.description:baseDescription;
}
const waIcon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 20 1.2-4.1a8.3 8.3 0 1 1 3 3L4 20Z" stroke="currentColor" stroke-width="1.5"/><path d="M8.7 7.4c-.4.1-.8.9-.7 1.6.3 2.2 2.9 4.9 5.2 5.6.9.3 2-.1 2.2-.7l.2-.8-2-1-.8.8c-1-.4-2.5-1.8-2.9-2.8l.6-.8-.9-1.9h-.9Z" fill="currentColor"/></svg>';
const state={items:[],category:'all',query:'',occasion:'all',selected:null,color:null,viewId:null,finishChoices:new Map()};
const finishPairs=[['026','038'],['027','039'],['028','040'],['029','041']];
const finishById=new Map(finishPairs.flatMap(pair=>pair.map(id=>[id,pair])));
const finishLabel=i=>i.collection==='waves'?'גלים':'חלקה';
const shadeFilter=()=>'none'; const MMD_PLACEHOLDER='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480"><rect width="100%" height="100%" fill="#f3ead9"/></svg>');
const S=key=>({small:MMD_PLACEHOLDER,large:MMD_PLACEHOLDER,key});
const orderAction='להזמנה בוואטסאפ';
const orderActionWithPrice=item=>hasPrice(item)?`להזמנה בוואטסאפ · ${formatPrice(item.priceIls)}`:orderAction;
function catalogVariants(items){
  const byId=new Map(items.map(i=>[i.id,i])),seen=new Set(),rows=[];
  for(const i of items){
    const pair=finishById.get(i.id);
    if(!pair||!pair.every(id=>byId.has(id))){rows.push({item:i});continue;}
    const [id]=pair;
    if(seen.has(id))continue;
    seen.add(id);
    rows.push({pair,item:byId.get(state.finishChoices.get(id))||byId.get(id),name:byId.get(id).name.replace(/ · חלקה$/,'')});
  }
  return rows;
}

function renderFilters(){
  $('#category-filters').innerHTML=CATEGORIES.map(c=>`<button type="button" data-category="${c.id}" aria-pressed="${c.id===state.category}">${c.name}</button>`).join('');
}
const housewarmingId='SET_NEW_HOME';
function housewarmingShareUrl(color,origin){const url=new URL('/housewarming',origin);if(color)url.searchParams.set('color',color);return url.href;}
const dedicationEnabled=i=>i.id==='018'||i.id===housewarmingId;
function cardPrice(item,compact=false){
  if(!hasPrice(item))return '<div class="card-pricing"><span class="price-on-request">מחיר בוואטסאפ</span></div>';
  const offer=bundleComparison(item,state.items);
  return `<div class="card-pricing"><bdi class="card-price">${formatPrice(item.priceIls)}</bdi>${offer?`<span class="bundle-saving">${compact?'חיסכון':'חוסכים'} <bdi>${formatPrice(offer.saving)}</bdi>${compact?'':' לעומת בנפרד'}</span>`:''}</div>`;
}
function productPrice(item){
  if(!hasPrice(item))return '<div class="product-price"><strong>מחיר לפי הצעה בוואטסאפ</strong></div>';
  const offer=bundleComparison(item,state.items);
  return `<section class="product-price" aria-label="${item.category==='set'?'מחיר הסט':'מחיר הדגם'}"><div class="product-price-line"><span>${item.category==='set'?'מחיר הסט':'מחיר הדגם'}</span><strong><bdi>${formatPrice(item.priceIls)}</bdi></strong>${offer?`<span class="bundle-saving">חוסכים <bdi>${formatPrice(offer.saving)}</bdi></span>`:''}</div>${offer?`<p>אותם הפריטים בקנייה בנפרד: <bdi>${formatPrice(offer.separate)}</bdi></p>`:''}<p>לגוון אחד וללא התאמה אישית. משלוח 40 ₪, חינם מעל 299 ₪ אחרי הנחה; 10% הנחה על כל האתר עד 23.2.2027 כולל.</p></section>`;
}
function card(i,groupName=null){
  const cover=i.images[i.coverColor]?i.coverColor:'cream';
  const pic=i.images[cover];
  const title=groupName?i.name.replace(/ · (חלקה|גלים)$/,''):i.name;
  const cardPhoto=`<img src="${pic.small}" srcset="${pic.small} 480w, ${pic.large} 1200w" sizes="(max-width:760px) calc((100vw - 60px)/2), (max-width:1400px) 30vw, 400px" width="480" height="480" loading="lazy" decoding="async" alt="${esc(photoAlt(i,cover))}">`;
  return `<a class="product-card" href="${esc(itemUrl(i,null,origin))}" data-item="${i.id}" aria-label="בחירת דגם: ${esc(i.fullName)} · ${hasPrice(i)?formatPrice(i.priceIls):'מחיר בוואטסאפ'}${bundleComparison(i,state.items)?' · חיסכון '+formatPrice(bundleComparison(i,state.items).saving)+' לעומת קנייה בנפרד':''}">
    <div class="card-image${i.id===housewarmingId?' gift-card-image':''}">${cardPhoto}<span class="render-chip">הדמיה</span>${!groupName&&(i.category==='set'||i.isNew)?`<span class="card-badge">${i.id===housewarmingId?'לחנוכת בית':i.madeToOrder?'לפי הזמנה':i.collection==='waves'?'סדרת גלים':i.isNew?'חדש בקולקציה':'סט שלם'}</span>`:''}</div>
    <div class="card-copy"><p class="card-category">${i.category==='set'?`סט · ${i.pieceCount} פריטים`:CATEGORY_SINGULAR[i.category]}</p><h3>${esc(title)}</h3><p class="card-style">${esc(i.style)}</p>${cardPrice(i)}<div class="card-bottom"><span class="card-colors"><span class="palette-dots" aria-hidden="true">${productColors(i).map(c=>`<i class="dot ${c.id}"></i>`).join('')}</span><span>${productColors(i).length===1?productColors(i)[0].name:productColors(i).length+' גוונים וגימורים'}</span></span><span class="card-action">${i.category==='set'?'לבחירה והזמנה':'לבחירה והזמנה'} <span aria-hidden="true">←</span></span></div></div>
  </a>`;
}
function catalogCard(row){
  if(!row.pair)return card(row.item);
  const [base,wave]=row.pair;
  return `<article class="finish-card" data-finish-group="${base}" aria-label="${esc(row.name)}">
    <div class="finish-card-product">${card(row.item,row.name)}</div>
    <div class="finish-options" role="group" aria-label="מרקם לנטלה: ${esc(row.name)}">
      <button type="button" data-finish="${base}" aria-pressed="${row.item.id===base}">חלקה</button>
      <button type="button" data-finish="${wave}" aria-pressed="${row.item.id===wave}">גלים</button>
    </div>
    <span class="sr-only finish-status" role="status"></span>
  </article>`;
}
function changeCatalogFinish(button){
  const wrap=button.closest('[data-finish-group]');
  const item=state.items.find(i=>i.id===button.dataset.finish&&i.published);
  if(!wrap||!item||button.getAttribute('aria-pressed')==='true')return;
  const groupName=wrap.getAttribute('aria-label');
  state.finishChoices.set(wrap.dataset.finishGroup,item.id);
  wrap.querySelector('.finish-card-product').innerHTML=card(item,groupName);
  wrap.querySelectorAll('[data-finish]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  wrap.querySelector('.finish-status').textContent=`מוצגת ${groupName}, גרסה ${finishLabel(item)}`;
}
function renderGrid(){
  const items=catalogVariants(filterItems(state.items,state.category,state.query,state.occasion));
  $('#product-grid').innerHTML=items.map(catalogCard).join('');
  $('#product-grid').setAttribute('aria-busy','false');
  $('#catalog-count').textContent=items.length===1?'דגם אחד לבחירה':`${items.length} ${['waves','netilah'].includes(state.category)?'דגמי נטלות לבחירה':'דגמים וסטים לבחירה'}`;
  $('#empty-results').hidden=items.length!==0;
  $('#category-filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===state.category)));
  const demo=$('#netila-demo');
  demo.hidden=state.category!=='netilah';
  if(demo.hidden||location.hash!=='#netila-demo')demo.open=false;
  else demo.open=true;
  $('#housewarming-link').hidden=state.occasion==='housewarming'||!['all','set'].includes(state.category);
  $('#occasion-guide').hidden=!['all','set'].includes(state.category);
  $('#occasion-status').hidden=state.occasion==='all';
  $('#occasion-label').textContent=`הבחירה שלכם: ${OCCASIONS.find(o=>o.id===state.occasion)?.name||''}`;
  document.querySelectorAll('[data-occasion]').forEach(a=>a.setAttribute('aria-current',String(a.dataset.occasion===state.occasion)));
}
function renderFeatured(){
  const picks=['043','SET_RACHEL_CLASSIC','SET_SHABBAT_LIGHT'];
  const items=picks.map(id=>state.items.find(i=>i.id===id&&isOrderable(i))).filter(Boolean);
  $('#featured-sets').hidden=!items.length;
  $('#featured-grid').innerHTML=items.map(i=>{
    const color=i.coverColor||'cream',pic=i.images[color];
    return `<a class="home-pick" href="${esc(itemUrl(i,null,origin))}" data-item="${i.id}"><span class="home-pick-image"><img src="${pic.small}" width="480" height="480" alt="${esc(photoAlt(i,color))}" loading="lazy" decoding="async"><span class="render-chip">הדמיה</span></span><h3>${esc(i.name)}</h3>${cardPrice(i,true)}<span class="card-bottom"><span class="card-colors"><span class="palette-dots" aria-hidden="true">${productColors(i).map(c=>`<i class="dot ${c.id}"></i>`).join('')}</span><span>${productColors(i).length} גוונים וגימורים</span></span><span class="card-action">לבחירה והזמנה <span aria-hidden="true">←</span></span></span></a>`;
  }).join('');
}
function personalInquiryUrl(item,color){
  const c=COLORS.find(c=>c.id===color),name=c?.name;
  const u=new URL(`https://wa.me/${PHONE}`);
  u.searchParams.set('text',`שלום ממדאיקה, אשמח לבדוק התאמה אישית.\nדגם: ${item.fullName} (${item.id})${name?'\n'+(c.finish?'גימור: '+name:'צבע: '+name):''}\nמה הייתי רוצה לשנות: `);
  return u.href;
}
function homeUrl(category,query,section='catalog',occasion=state.occasion){
  const u=new URL('/',origin);
  if(category!=='all')u.searchParams.set('category',category);
  if(query)u.searchParams.set('q',query);
  if(occasion!=='all')u.searchParams.set('occasion',occasion);
  if(section)u.hash=section;
  return u;
}
function goHome(category='all',section='catalog',occasion='all'){
  history.pushState({},'',homeUrl(category,'',section,occasion));showRoute();
  requestAnimationFrame(()=>{document.getElementById(section)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});if(section==='catalog')$('#catalog-title').focus({preventScroll:true});});
}
function openItem(id,color=null){
  const item=state.items.find(i=>i.id===id&&i.published);
  if(!item)return;
  const from=state.selected?history.state?.catalogSearch:location.search;
  history.pushState({catalogSearch:from||''},'',itemUrl(item,color,origin));showRoute();
  window.scrollTo({top:0,behavior:'instant'});
  $('#product-title').focus({preventScroll:true});
}
function photoAlt(item,color,view=null){return `הדמיית ${item.fullName} בצבע ${COLORS.find(c=>c.id===color).name}${view?' — '+view.label:''}`;}
function currentPhoto(item,color){
  const view=item.views?.find(v=>v.id===state.viewId&&v.images[color])||item.views?.find(v=>v.images[color]);
  return {image:(view?.images||item.images)[color],view};
}
function productViews(item,color){
  if(!item.views||item.views.length<2)return '';
  return `<div class="product-views" role="group" aria-label="${item.id===housewarmingId?'בחירת פריט מהמארז':item.completeKit?'בחירת תמונת הסט':'בחירת צד המוצר'}">${item.views.map(v=>`<button type="button" data-product-view="${v.id}" aria-pressed="${v.id===state.viewId&&Boolean(v.images[color])}" ${v.images[color]?'':'hidden'}><img src="${(v.images[color]||item.images[color]).small}" width="68" height="68" loading="lazy" decoding="async" alt="" data-view-preview="${v.id}"><span>${esc(v.label)}</span></button>`).join('')}</div>`;
}
function refreshProductPhoto(){
  const item=state.selected,color=state.color||item.coverColor||'cream',{image,view}=currentPhoto(item,color);
  const img=$('#product-image');img.src=image.large;img.srcset=`${image.small} 480w, ${image.large} 1200w`;img.alt=photoAlt(item,color,view);img.style.filter=shadeFilter(item,color);
  applyShade3D(color);document.querySelectorAll('[data-product-view]').forEach(button=>{const photo=item.views.find(v=>v.id===button.dataset.productView)?.images[color];button.hidden=!photo;button.setAttribute('aria-pressed',String(Boolean(photo)&&button.dataset.productView===view?.id));if(photo)button.querySelector('img').src=photo.small;});
}
function setBreakdown(item,color){
  if(item.category!=='set'||!item.components?.length)return '';
  const preview=color||item.coverColor||'cream';
  return `<details class="set-breakdown"><summary>לגלות את הפריטים שבסט</summary><div class="set-members">${item.components.map(c=>{
    const member=state.items.find(i=>i.id===c.id),image=member.images[preview]||member.images[member.coverColor];
    if(member.setOnly)return `<div class="set-member"><img src="${image.small}" width="72" height="72" loading="lazy" alt="${esc(photoAlt(member,preview))}" data-member-image="${member.id}"><span>${esc(member.fullName)}<small>כמות: ${c.quantity} · משתלב בתושבת המגש</small></span></div>`;
    return `<a href="${esc(itemUrl(member,color,origin))}" data-item="${member.id}" ${color?`data-item-color="${color}"`:''} class="set-member"><img src="${image.small}" width="72" height="72" loading="lazy" alt="${esc(photoAlt(member,preview))}" data-member-image="${member.id}"><span>${esc(member.fullName)}<small>כמות: ${c.quantity}${member.category==='plaque'&&member.includesSeparateStand!==false?' · כולל מעמד':member.integralStand?' · תושבת משולבת':''}</small></span></a>`;
  }).join('')}</div></details>`;
}
function dedicationMarkup(item){
  if(!dedicationEnabled(item))return '';
  return `<details class="dedication-panel" id="dedication-panel">
    <summary>הוספת הקדשה לקופת הצדקה <small>לא חובה</small></summary>
    <div class="dedication-body">
      <label for="dedication-input">מה תרצו שיהיה כתוב?</label>
      <input type="text" dir="auto" autocomplete="off" maxlength="${DEDICATION_LIMIT}" id="dedication-input" placeholder="למשל: משפחת לוי" aria-describedby="dedication-help">
      <p id="dedication-help">עד ${DEDICATION_LIMIT} תווים. ההקדשה תצורף לבקשת המחיר בוואטסאפ.</p>
    </div>
  </details>`;
}
function refreshOrderLink(){
  const item=state.selected,color=state.color,link=$('#order-link');
  if(!item||!color||!link)return;
  const note=cleanDedication($('#dedication-input')?.value);
  link.href=buildWhatsAppUrl(item,color,origin,note);
  const copy=orderCaption(item,true);
  $('#order-caption').textContent=note?copy.replace('הדגם והצבע','הדגם, הצבע וההקדשה'):copy;
}
function orderCaption(item,ready){
  if(!ready)return 'בחרו צבע כדי להזמין בוואטסאפ. לא מתחייבים להזמנה.';
  return (item.category==='set'?'הצבע יחול על כל פריטי הסט. ':'')+'הדגם והצבע כבר בהודעה. הפנייה לא מחייבת הזמנה.';
}
function netalaUse(item){
  if(item.category!=='netilah'||item.id==='057')return '';
  return `<details class="netila-demo product-netila-demo" id="product-netila-demo">
    <summary><span class="netila-demo-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6.5v11l9-5.5-9-5.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></span><span>הנטלה בשימוש</span><small>9 שניות</small></summary>
    <div class="product-demo-body">
      <video controls playsinline preload="none" width="480" height="848" poster="/assets/netila-in-use.webp" aria-label="אחיזה ומזיגה בנטלה כדורית"><source src="/assets/netila-in-use.mp4" type="video/mp4"><a href="/assets/netila-in-use.mp4">פתיחת הסרטון</a></video>
      <p>בסרטון: אחיזה ומזיגה מעל הכיור בנטלה חלקה בגוון אפור.</p>
    </div>
  </details>`;
}
function relatedHousewarming(item,color){
  const gift=state.items.find(i=>i.id===housewarmingId&&i.published&&i.components?.some(c=>c.id===item.id));
  if(!gift)return '';
  const companion=state.items.find(i=>i.id===gift.components.find(c=>c.id!==item.id)?.id);
  const picture=(color||gift.coverColor);
  return `<a class="related-gift" href="${esc(itemUrl(gift,color,origin))}" data-item="${gift.id}" ${color?`data-item-color="${color}"`:''}><img src="${(companion.images[picture]||companion.images[companion.coverColor]).small}" width="68" height="68" alt="" data-gift-companion="${companion.id}" loading="lazy"><span><strong>הפריט הזה זמין גם במארז לחנוכת בית</strong><small>נטלת גלים וקופת צדקה בגוון תואם · לצפייה במארז</small></span></a>`;
}
function productMarkup(item,color){
  const displayColor=color||item.coverColor||'cream',{image,view}=currentPhoto(item,displayColor);
  const back=new URL('/',origin); back.search=history.state?.catalogSearch||''; back.hash='catalog';
  return `<a class="back-link" href="${esc(back.href)}" data-back-catalog>חזרה לקטלוג</a>
    <div class="product-layout"><header class="product-heading"><p class="eyebrow">${CATEGORY_SINGULAR[item.category]}</p><h1 id="product-title" tabindex="-1">${esc(item.name)}<span class="product-style">${esc(item.style)}</span></h1>${productPrice(item)}<fieldset class="color-fieldset" id="color-fieldset" aria-describedby="selection-note selection-error"><legend>${productColors(item).length>4?'בחירת גוון וגימור':'בחירת צבע'}</legend><div class="color-options">${productColors(item).map(c=>`<label class="color-option"><input type="radio" name="product-color" value="${c.id}" ${color===c.id?'checked':''}><span class="color-label">${item.images[c.id]?`<img class="color-thumb" style="filter:${shadeFilter(item,c.id)}" src="${item.images[c.id].small}" width="96" height="96" loading="lazy" decoding="async" alt="">`:`<i class="dot ${c.id}" aria-hidden="true"></i>`}<span>${c.name}</span></span></label>`).join('')}</div><p class="selection-note" id="selection-note" role="status">${color?`הצבע שנבחר: ${COLORS.find(c=>c.id===color).name}`:`בחרו צבע להמשך. התצוגה המקדימה בצבע ${COLORS.find(c=>c.id===displayColor).name}.`}</p><p class="selection-error" id="selection-error" role="alert" hidden>רק עוד בחירה קטנה — באיזה צבע תרצו את הדגם?</p></fieldset></header>
    <div class="product-photo-area"><button class="product-image-button" id="zoom-product" type="button" aria-label="הגדלת תמונת ${esc(item.fullName)}"><img id="product-image" src="${image.large}" srcset="${image.small} 480w, ${image.large} 1200w" sizes="(max-width:760px) calc(100vw - 44px), 48vw" alt="${esc(photoAlt(item,displayColor,view))}" style="filter:${shadeFilter(item,displayColor)}" width="1200" height="1200" fetchpriority="high" decoding="async"><span class="zoom-label"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6" stroke="currentColor" stroke-width="1.5"/><path d="m15 15 5 5M10 7v6M7 10h6" stroke="currentColor" stroke-width="1.5"/></svg>הגדלת תמונה</span></button>${viewer3dMarkup(item)}${productViews(item,displayColor)}${netalaUse(item)}<p class="image-caption">${item.imageCaption?esc(item.imageCaption):item.printPhoto?'צילומי הדפסה עם רקע ערוך. הגימור המנוקד מופיע להמחשה.':'הדמיית מוצר. הגוון עשוי להשתנות מעט בהדפסה.'}${item.collection==='waves'?' ההצללה של החריטה הודגשה בהדמיה, לא צבע נוסף במוצר.':''}${item.candleNote?' הזכוכית והנר להמחשה.':''}</p>${item.collection==='waves'?'<p class="wave-inscription"><strong>הכיתוב:</strong> עַל נְטִילַת יָדַיִם</p>':''}<div class="product-sharing"><button id="share-product" type="button"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="6" cy="12" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="5" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="19" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="m8.2 10.6 6.6-4.2M8.2 13.4l6.6 4.2" stroke="currentColor" stroke-width="1.5"/></svg>שיתוף ${item.category==='set'?'הסט':'הדגם'}</button><span id="share-status" role="status"></span><input id="share-url" class="share-url" type="text" dir="ltr" readonly hidden aria-label="קישור לשיתוף"></div></div>
    <div class="product-details"><p class="product-description">${esc(item.description)}</p>${item.engravingLines?.length?`<p class="product-description"><strong>הכיתוב בבסיס</strong><br>${item.engravingLines.map(esc).join('<br>')}<br>${esc(item.engravingNote)}</p>`:''}${item.madeToOrder?'<p class="selection-note"><strong>מיוצר לפי הזמנה.</strong> מועד הכנה וזמינות מאשרים בוואטסאפ.</p>':''}
    <dl class="product-specs">${item.dimensions?`<dt>מידות</dt><dd>${esc(item.dimensions)}</dd>`:''}${item.category==='netilah'?'<dt>ייצור</dt><dd>הדפסת תלת־ממד</dd><dt>שימוש</dt><dd>'+(item.id==='057'?'אחיזה בשתי הידיות האחוריות, מזיגה מהפתח העליון':'אחיזה סביב הגוף, מזיגה מהפתח העליון')+' · <a href="/netala-guide.html">בחירה, שימוש וטיפול</a></dd>':''}<dt>קוד דגם</dt><dd><bdi>${esc(item.id)}</bdi></dd></dl>
    <section class="included-items" aria-labelledby="included-title"><h2 id="included-title">${item.category==='set'?`מה כלול בסט? ${item.pieceCount} פריטים`:'מה כלול?'}</h2><ul>${item.included.map(text=>`<li>${esc(text)}</li>`).join('')}</ul></section>${setBreakdown(item,color)}
    ${dedicationMarkup(item)}
    <section class="product-personal" aria-labelledby="product-personal-title"><h2 id="product-personal-title">אפשר להתאים אישית</h2><p>רוצים כיתוב, צבע או עיצוב אחר? ספרו לנו מה תרצו לשנות ונבדוק יחד מה אפשר להכין.</p><a class="personal-link" id="product-personal-link" href="${esc(personalInquiryUrl(item,color))}" target="_blank" rel="noopener noreferrer">לדבר על התאמה בוואטסאפ</a></section>
    <p class="order-terms"><strong>איסוף עצמי מיושיביה בתיאום מראש, או משלוח עד הבית 40 ₪ וחינם מעל 299 ₪ אחרי הנחה.</strong> מוסיפים לסל ושולחים בוואטסאפ; אין תשלום באתר, ההזמנה אינה מחייבת עד אישור סופי בוואטסאפ, והתשלום ב־bit אחרי האישור. זמן הכנה עד 5 ימים מהאישור הסופי; מועד האספקה יאושר בוואטסאפ. <a href="/item/order-terms.html">לתנאי ההזמנה</a></p>
    ${relatedHousewarming(item,color)}
    ${item.ledOnly?'<p class="candle-note"><strong>נר LED בלבד.</strong> אין להשתמש בנר עם להבה.</p>':item.candleNote?'<p class="candle-note">יש להשתמש בנר עם להבה רק בדגם שמיועד לכך. אם אינכם בטוחים, השתמשו בנר LED.</p>':''}
    <div class="product-order" data-ready="${Boolean(color)}"><a class="button button-dark" id="order-link" href="${color?esc(buildWhatsAppUrl(item,color,origin)):'#color-fieldset'}" ${color?'target="_blank" rel="noopener noreferrer"':''}>${waIcon}<span id="order-label">${color?orderActionWithPrice(item):(hasPrice(item)?`לבחירת צבע · ${formatPrice(item.priceIls)}`:'לבחירת צבע')}</span></a><p class="order-caption" id="order-caption">${orderCaption(item,Boolean(color))}</p></div></div></div>`;
}
function selectColor(color){
  if(!state.selected?.images[color])return;
  state.color=color;
  const item=state.selected,name=COLORS.find(c=>c.id===color).name;
  refreshProductPhoto();
  $('#selection-note').textContent=`הצבע שנבחר: ${name}`;
  $('#selection-error').hidden=true;
  document.querySelectorAll('[data-member-image]').forEach(img=>{
    const member=state.items.find(i=>i.id===img.dataset.memberImage);img.src=(member.images[color]||member.images[member.coverColor]).small;img.alt=photoAlt(member,color);const a=img.closest('a');if(a){a.href=itemUrl(member,color,origin);a.dataset.itemColor=color;}
  });
  const giftLink=$('.related-gift');
  if(giftLink){
    const companion=state.items.find(i=>i.id===giftLink.querySelector('img').dataset.giftCompanion);
    giftLink.querySelector('img').src=(companion.images[color]||companion.images[companion.coverColor]).small;
    giftLink.href=itemUrl(state.items.find(i=>i.id===housewarmingId),color,origin);
    giftLink.dataset.itemColor=color;
  }
  $('#product-personal-link').href=personalInquiryUrl(item,color);
  const link=$('#order-link');link.href=buildWhatsAppUrl(item,color,origin);link.target='_blank';link.rel='noopener noreferrer';
  link.closest('.product-order').dataset.ready='true';
  $('#order-label').textContent=orderActionWithPrice(item);
  refreshOrderLink();
  history.replaceState(history.state,'',itemUrl(item,color,origin));
}
function showRoute(){
  const {item,color,requested}=readSelection(state.items,location.search);
  if(item&&new URLSearchParams(location.search).get('item')!==item.id)history.replaceState(history.state,'',itemUrl(item,color,origin));
  state.selected=item;state.color=color;state.viewId=item?.views?.[0]?.id||null;
  searchMetadata(item);
  const catalogVideo=$('#netila-demo-video');
  if(!catalogVideo.paused)catalogVideo.pause();
  $('#home-view').hidden=!!item;$('#product-view').hidden=!item;document.body.classList.toggle('product-mode',!!item);
  const filters=readCatalogFilters(location.search);
  const helpView=!item&&location.hash==='#how-it-works';
  const catalogView=!item&&!helpView&&(location.hash==='#catalog'||requested||filters.category!=='all'||filters.occasion!=='all'||!!filters.query);
  $('#landing-view').hidden=!!item||helpView||catalogView;
  $('#catalog').hidden=!catalogView;
  $('#how-it-works').hidden=!helpView;
  document.body.classList.toggle('landing-mode',!item&&!helpView&&!catalogView);
  if(item){
    document.title=`${item.fullName} · ממדאיקה`;
    $('#product-view').innerHTML=productMarkup(item,color);mv3d=null;initViewer3D(item);
    $('#color-fieldset').addEventListener('change',e=>{if(e.target.name==='product-color')selectColor(e.target.value);});
    $('#product-netila-demo')?.addEventListener('toggle',e=>{
      if(!e.target.open){const video=e.target.querySelector('video');if(!video.paused)video.pause();}
    });
    $('#dedication-input')?.addEventListener('input',refreshOrderLink);
    $('#order-link').addEventListener('click',e=>{
      if(!state.color){e.preventDefault();$('#selection-error').hidden=false;$('#color-fieldset input').focus();$('#color-fieldset').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
    });
    $('#zoom-product').addEventListener('click',()=>{
      const image=$('#dialog-image'),src=$('#product-image');image.src=src.src;image.alt=src.alt;$('#image-dialog').showModal();
    });
    document.querySelectorAll('[data-product-view]').forEach(button=>button.addEventListener('click',()=>{state.viewId=button.dataset.productView;refreshProductPhoto();}));
    $('#share-product').addEventListener('click',async()=>{
      const url=item.id===housewarmingId?housewarmingShareUrl(state.color,origin):itemUrl(item,state.color,origin),feedback=$('#share-status'),input=$('#share-url');
      const manual=()=>{input.value=url;input.hidden=false;input.focus();input.select();feedback.textContent='הקישור מוכן להעתקה';};
      try{
        if(window.navigator.share){await window.navigator.share({title:item.fullName,url});feedback.textContent='הקישור מוכן לשיתוף';}
        else if(window.navigator.clipboard?.writeText){await window.navigator.clipboard.writeText(url);feedback.textContent='הקישור הועתק';}
        else manual();
      }catch(error){if(error.name!=='AbortError')manual();}
    });
  }else{
    document.title=baseTitle;$('#product-view').innerHTML='';
    Object.assign(state,filters);$('#catalog-search').value=state.query;
    renderFilters();
    if(catalogView)renderGrid();
    if(requested)$('#catalog-count').textContent='הדגם המבוקש לא נמצא. כאן אפשר לבחור מכל הקולקציה.';
  }
}

document.addEventListener('click',e=>{
  const top=e.target.closest('a[href="#main"]');
  if(top&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();$('#main').focus({preventScroll:true});$('#main').scrollIntoView({behavior:'instant'});return;}
  const finish=e.target.closest('[data-finish]');
  if(finish){changeCatalogFinish(finish);return;}
  const card=e.target.closest('[data-item]');
  if(card&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();openItem(card.dataset.item,card.dataset.itemColor||null);return;}
  const occasion=e.target.closest('[data-occasion]');
  if(occasion&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();goHome('set','catalog',occasion.dataset.occasion);return;}
  if(e.target.closest('[data-clear-occasion]')){state.occasion='all';history.replaceState({},'',homeUrl(state.category,state.query));renderGrid();$('#catalog-search').focus();return;}
  const category=e.target.closest('[data-category]');
  if(category){state.category=category.dataset.category;if(state.category!=='set')state.occasion='all';history.replaceState({},'',homeUrl(state.category,state.query));renderGrid();return;}
  const back=e.target.closest('[data-back-catalog]');
  if(back&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){
    e.preventDefault();history.pushState({},'',back.href);showRoute();
    requestAnimationFrame(()=>{$('#catalog-title').focus({preventScroll:true});$('#catalog').scrollIntoView({block:'start',behavior:'instant'});});return;
  }
  const categoryLink=e.target.closest('[data-category-link]');
  if(categoryLink&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();goHome(categoryLink.dataset.categoryLink);return;}
  const homeLink=e.target.closest('[data-home-section]');
  if(homeLink&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();goHome('all',homeLink.dataset.homeSection);}
});
$('#catalog-search').addEventListener('input',e=>{
  state.query=e.target.value;
  history.replaceState({},'',homeUrl(state.category,state.query));renderGrid();
});
$('#reset-filters').addEventListener('click',()=>{state.category='all';state.query='';state.occasion='all';$('#catalog-search').value='';history.replaceState({},'',homeUrl('all',''));renderGrid();$('#catalog-search').focus();});
$('#image-dialog .dialog-close').addEventListener('click',()=>$('#image-dialog').close());
$('#image-dialog').addEventListener('click',e=>{if(e.target===$('#image-dialog'))$('#image-dialog').close();});
$('#netila-demo').addEventListener('toggle',e=>{
  if(!e.target.open){const video=$('#netila-demo-video');if(!video.paused)video.pause();}
});
$('#year').textContent=new Date().getFullYear();
window.addEventListener('popstate',showRoute);
const needsCatalogNow=!!location.search||['#catalog','#how-it-works'].includes(location.hash);
if(!needsCatalogNow)await new Promise(r=>{const go=()=>requestAnimationFrame(()=>requestAnimationFrame(r));'requestIdleCallback'in window?requestIdleCallback(go,{timeout:1200}):setTimeout(go,0);});

// Prices and new products approved 2026-12-23
function applyApprovedCatalog(items){
  items=items.filter(i=>i.id!=='SET_NEW_HOME');
  const p030=items.find(i=>i.id==='030'); if(p030)p030.priceIls=100;
  const or=items.find(i=>i.id==='044'); if(or){or.priceIls=269; or.images={'gray':S('044:gray'),'white':S('044:white'),'black':S('044:black'),'cream':S('044:cream'),'marble-white':S('044:marble-white')};}
  const img=(src)=>Object.fromEntries(COLORS.map(c=>[c.id,{small:src,large:src}]));
  const extra=[
   {id:'048',name:'אשר יצר · טיפת מים',fullName:'לוח אשר יצר טיפת מים עם מעמד־בריכה',category:'plaque',style:'טיפת מים, כותרת בולטת וברכה שקועה בנוסח עדות המזרח',description:'לוח אשר יצר בצורת טיפת מים, נוסח עדות המזרח מלא — שאם יסתם אחד מהם, או אם יפתח אחד מהם, אי אפשר להתקיים אפילו שעה אחת, כותרת בולטת וברכה שקועה עמוקה וקריאה, עם שורת סיום מוגדלת. מעמד־בריכה עם טבעות אדווה ליד הכיור, וחור תלייה נסתר מאחורה לתלייה על הקיר.',dimensions:'רוחב כ־19 ס״מ · גובה כ־25 ס״מ · מעמד־בריכה כ־19.6×7.2 ס״מ',included:['לוח אשר יצר טיפת מים','מעמד־בריכה'],images:{'gray':S('048:gray'),'white':S('048:white'),'black':S('048:black'),'cream':S('048:cream'),'marble-white':S('048:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:219,candleNote:false,isNew:true,madeToOrder:true,keywords:['אשר יצר','ברכה','כיור','טיפת מים','נוסח עדות המזרח'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
    {id:'049',name:'חמסת ברכת הבית',fullName:'חמסת ברכת הבית עם מעמד',category:'plaque',style:'כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם כותרת ברכת הבית בולטת וחמש שורות ברכה שקועות: בזה השער לא יבוא צער, בזאת הדירה לא תבוא צרה. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לבית, לכניסה או כמתנה לחנוכת בית.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת הבית','מעמד סהר נמוך'],images:{'gray':S('049:gray'),'white':S('049:white'),'black':S('049:black'),'cream':S('049:cream'),'marble-white':S('049:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת הבית','חנוכת בית','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
       {id:'050',name:'ברכת הבית - האש שלי',fullName:'חמסת ברכת הבית - האש שלי עם מעמד',category:'plaque',style:'סמל האש שלי שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם סמל האש שלי שקוע בחלק העליון, כותרת ברכת הבית בולטת וחמש שורות ברכה שקועות: בזה השער לא יבוא צער, בזאת הדירה לא תבוא צרה. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לבית, לכניסה או כמתנה לחנוכת בית.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת הבית - האש שלי','מעמד סהר נמוך'],images:{'gray':S('050:gray'),'white':S('050:white'),'black':S('050:black'),'cream':S('050:cream'),'marble-white':S('050:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת הבית','האש שלי','חנוכת בית','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'043',name:'חמסת ברכת העסק',fullName:'חמסת ברכת העסק עם מעמד',category:'plaque',style:'כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק','מעמד סהר נמוך'],images:{'gray':S('043:gray'),'white':S('043:white'),'black':S('043:black'),'cream':S('043:cream'),'marble-white':S('043:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת העסק','פרנסה','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'046',name:'ברכת העסק - האש שלי',fullName:'חמסת ברכת העסק - האש שלי עם מעמד',category:'plaque',style:'סמל האש שלי שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם סמל האש שלי שקוע בחלק העליון, כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק - האש שלי','מעמד סהר נמוך'],images:{'gray':S('046:gray'),'white':S('046:white'),'black':S('046:black'),'cream':S('046:cream'),'marble-white':S('046:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת העסק','האש שלי','פרנסה','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'047',name:'ברכת העסק - לוגו העסק שלכם',fullName:'חמסת ברכת העסק - לוגו העסק שלכם עם מעמד',category:'plaque',style:'התאמה אישית: הלוגו שלכם שקוע בחלק העליון, כותרת בולטת וברכה שקועה',description:'חמסת ברכת העסק בהתאמה אישית לעסק שלכם: שולחים לנו את הלוגו בוואטסאפ ואנחנו חורטים אותו שקוע בחלק העליון, במקום הלוגו שבתמונה. התמונה להמחשה עם לוגו ממדאיקה. כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות, עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק - לוגו העסק שלכם','מעמד סהר נמוך'],images:{'gray':S('047:gray'),'white':S('047:white'),'black':S('047:black'),'cream':S('047:cream'),'marble-white':S('047:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת העסק','לוגו','התאמה אישית','פרנסה','מעמד'],imageCaption:'הדמיה להמחשה עם לוגו ממדאיקה. הלוגו שלכם ייחרט במקומו, הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'045-130',name:'בית מזוזה וכתבתם · 13 ס״מ',fullName:'בית מזוזה וכתבתם 13 ס״מ',category:'plaque',style:'קשתות שקועות וכיתוב וכתבתם על מזוזת ביתך ובשעריך',description:'בית מזוזה בצבע אחד עם קשתות קונצנטריות שקועות וכיתוב שקוע. מכסה אחורי מחליק במסילות להוצאת הקלף לבדיקה בלי לפרק מהמשקוף. הקלף אינו כלול.',dimensions:'גובה 13 ס״מ · רוחב 3.5 ס״מ · עומק 2.5 ס״מ · מתאים לקלף 10 ס״מ',included:['בית מזוזה עם מכסה אחורי מחליק'],images:{'gray':S('045-130:gray'),'white':S('045-130:white'),'black':S('045-130:black'),'cream':S('045-130:cream'),'marble-white':S('045-130:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:99,candleNote:false,isNew:true,madeToOrder:true,keywords:['מזוזה','בית מזוזה','וכתבתם'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'045-220',name:'בית מזוזה וכתבתם · 22 ס״מ',fullName:'בית מזוזה וכתבתם 22 ס״מ',category:'plaque',style:'קשתות שקועות וכיתוב וכתבתם על מזוזת ביתך ובשעריך',description:'בית מזוזה גדול בצבע אחד עם קשתות קונצנטריות שקועות וכיתוב שקוע. מכסה אחורי מחליק במסילות להוצאת הקלף לבדיקה בלי לפרק מהמשקוף. הקלף אינו כלול.',dimensions:'גובה 22 ס״מ · רוחב 3.5 ס״מ · עומק 2.5 ס״מ · מתאים לקלף 15 ס״מ',included:['בית מזוזה עם מכסה אחורי מחליק'],images:{'gray':S('045-220:gray'),'white':S('045-220:white'),'black':S('045-220:black'),'cream':S('045-220:cream'),'marble-white':S('045-220:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:149,candleNote:false,isNew:true,madeToOrder:true,keywords:['מזוזה','בית מזוזה','וכתבתם'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'051',name:'מזמור לתודה · קשתות',fullName:'לוח מזמור לתודה קשתות מדורגות עם מעמד',category:'plaque',style:'צללית קשת, שלוש מסגרות מדורגות, כותרת בולטת וטקסט מנוקד שקוע',description:'לוח מזמור לתודה בצבע אחד, תהילים ק׳ מלא ומנוקד, כותרת בולטת וגוף שקוע קריא בתוך שלוש מסגרות קשת מדורגות. מגיע עם מחזיק נמוך בקו העיצוב לשולחן, לבית, למשרד או כמתנה.',dimensions:'רוחב כ־15 ס״מ · גובה כ־21 ס״מ · עם המחזיק כ־20.8 ס״מ',included:['לוח מזמור לתודה','מחזיק נמוך בקו העיצוב'],images:{'gray':S('051:gray'),'white':S('051:white'),'black':S('051:black'),'cream':S('051:cream'),'marble-white':S('051:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['מזמור לתודה','תהילים','לוח ברכה','קשתות','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'052',name:'אשר יצר · קשתות',fullName:'לוח אשר יצר קשתות מדורגות עם מעמד',category:'plaque',style:'צללית קשת, שלוש מסגרות מדורגות, כותרת בולטת וברכה שקועה בלי ניקוד',description:'לוח אשר יצר בצבע אחד בנוסח מלא, כותרת בולטת וברכה שקועה קריאה בתוך שלוש מסגרות קשת מדורגות. מגיע עם מחזיק נמוך בקו העיצוב ליד הכיור או לשולחן, לבית או כמתנה.',dimensions:'רוחב כ־15 ס״מ · גובה כ־21 ס״מ · עם המחזיק כ־20.8 ס״מ',included:['לוח אשר יצר','מחזיק נמוך בקו העיצוב'],images:{'gray':S('052:gray'),'white':S('052:white'),'black':S('052:black'),'cream':S('052:cream'),'marble-white':S('052:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['אשר יצר','ברכה','כיור','קשתות','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'053',name:'ברכת הבית - בבא סאלי',fullName:'חמסת ברכת הבית - הבבא סאלי עם מעמד',category:'plaque',style:'דיוקן הבבא סאלי שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם דיוקן הבבא סאלי שקוע בחלק העליון, כותרת ברכת הבית בולטת וחמש שורות ברכה שקועות: בזה השער לא יבוא צער, בזאת הדירה לא תבוא צרה. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לבית, לכניסה או כמתנה לחנוכת בית.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת הבית - הבבא סאלי','מעמד סהר נמוך'],images:{'gray':S('053:gray'),'white':S('053:white'),'black':S('053:black'),'cream':S('053:cream'),'marble-white':S('053:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['ברכת הבית','חמסה','בבא סאלי','מעמד','חנוכת בית'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'054',name:'ברכת הבית - הרב יורם',fullName:'חמסת ברכת הבית - הרב יורם אברג׳ל עם מעמד',category:'plaque',style:'דיוקן הרב יורם אברג׳ל שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם דיוקן הרב יורם אברג׳ל שקוע בחלק העליון, כותרת ברכת הבית בולטת וחמש שורות ברכה שקועות: בזה השער לא יבוא צער, בזאת הדירה לא תבוא צרה. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לבית, לכניסה או כמתנה לחנוכת בית.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת הבית - הרב יורם אברג׳ל','מעמד סהר נמוך'],images:{'gray':S('054:gray'),'white':S('054:white'),'black':S('054:black'),'cream':S('054:cream'),'marble-white':S('054:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['ברכת הבית','חמסה','הרב יורם אברג׳ל','מעמד','חנוכת בית'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'055',name:'ברכת העסק - בבא סאלי',fullName:'חמסת ברכת העסק - הבבא סאלי עם מעמד',category:'plaque',style:'דיוקן הבבא סאלי שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם דיוקן הבבא סאלי שקוע בחלק העליון, כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק - הבבא סאלי','מעמד סהר נמוך'],images:{'gray':S('055:gray'),'white':S('055:white'),'black':S('055:black'),'cream':S('055:cream'),'marble-white':S('055:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['ברכת העסק','חמסה','בבא סאלי','מעמד','פרנסה'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'056',name:'ברכת העסק - הרב יורם',fullName:'חמסת ברכת העסק - הרב יורם אברג׳ל עם מעמד',category:'plaque',style:'דיוקן הרב יורם אברג׳ל שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם דיוקן הרב יורם אברג׳ל שקוע בחלק העליון, כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק - הרב יורם אברג׳ל','מעמד סהר נמוך'],images:{'gray':S('056:gray'),'white':S('056:white'),'black':S('056:black'),'cream':S('056:cream'),'marble-white':S('056:marble-white')},coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['ברכת העסק','חמסה','הרב יורם אברג׳ל','מעמד','פרנסה'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'057',name:'נטלה מינימלית · מחורצת',fullName:'נטלה מינימלית מחורצת · נטילת ידיים',category:'netilah',style:'חריצים אנכיים, כיתוב נטילת ידיים ושתי ידיות אחוריות',description:'נטלה מינימלית בחריצים אנכיים עדינים, עם הכיתוב נטילת ידיים בחזית ושתי ידיות אחוריות לאחיזה נוחה בשתי הידיים. נפח שימושי כ־850 מ״ל, בצבע אחד ובחמישה גוונים לבחירה.',dimensions:'רוחב כ־15 ס״מ · עומק כ־12 ס״מ · גובה כ־11.4 ס״מ · נפח שימושי כ־850 מ״ל',included:['נטלה מינימלית מחורצת'],images:{'gray':S('057:gray'),'white':S('057:white'),'black':S('057:black'),'cream':S('057:cream'),'marble-white':S('057:marble-white')},coverColor:'cream',occasion:['gift'],published:true,price:null,priceIls:150,candleNote:false,isNew:true,madeToOrder:true,keywords:['נטלה','נטילת ידיים','מחורצת','מינימלית','כלי נטילה'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
{id:'058',name:'אשר יצר · מרובע',fullName:'לוח אשר יצר מרובע עם חור תלייה נסתר',category:'plaque',style:'מסגרת גלית, כותרת בולטת, ברכה שקועה וחור תלייה נסתר מאחור',description:'לוח אשר יצר מרובע בצבע אחד, כותרת בולטת וברכה שקועה בנוסח עדות המזרח, מסגרת גלית וחור תלייה נסתר מאחור. לתלייה ליד הכיור או בחדר הרחצה, לבית או כמתנה.',dimensions:'רוחב כ־20 ס״מ · גובה כ־20.6 ס״מ · עובי כ־1.2 ס״מ',included:['לוח אשר יצר מרובע'],images:{'gray':S('058:gray'),'white':S('058:white'),'black':S('058:black'),'cream':S('058:cream'),'marble-white':S('058:marble-white')},coverColor:'cream',occasion:['gift'],published:true,price:null,priceIls:150,candleNote:false,isNew:true,madeToOrder:true,keywords:['אשר יצר','לוח ברכה','מרובע','תלייה','כיור'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'}
  ];
  for(const e of extra) if(!items.some(i=>i.id===e.id)) items.unshift(e);
  return items;
}

try{
  const response=await fetch('/catalog.json');
  if(!response.ok)throw new Error('Catalog unavailable');
  state.items=applyApprovedCatalog(await response.json());renderFeatured();
}catch(error){
  if(location.hash==='#catalog'||location.search){$('#landing-view').hidden=true;$('#catalog').hidden=false;}
  $('#catalog-error').hidden=false;$('#catalog-count').textContent='';$('#product-grid').setAttribute('aria-busy','false');
  console.error('Memadaika catalog could not be loaded.');
}

// shades 043-046

// --- Memadaika 3D viewer (lazy, poster first) ---
const MODEL_BASE='https://raw.githubusercontent.com/Yeuda205/memadaika-site/main/assets-3d/';
const MODEL3D={"001": "d27907e4", "002": "93fc5099", "003": "1af2c8cb", "005": "561a49ee", "006": "77fae934", "007": "ff018704", "008": "8d21595f", "009": "bf4d8e20", "010": "f7746e68", "011": "1a8aa6db", "012": "6eaa94c1", "013": "a3cfc91b", "014": "1df6a032", "015": "0027ef0c", "016": "a0f38598", "017": "ba710862", "018": "68f473e2", "019": "340085e1", "020": "08ad0dca", "021": "dfeaf86a", "022": "b8131fba", "023": "9f4bb5ce", "024": "8130c580", "025": "51583e4d", "026": "6784983a", "027": "9481960d", "028": "12562fad", "029": "113083d5", "030": "f63ca964", "031": "b9a46360", "032": "a12e1d37", "033": "95dd17e4", "034": "5e527de4", "035": "560955c7", "036": "b7ad6265", "037": "a2ea5b96", "042": "b4b5bf42", "043": "a4589a00", "044": "f4bd57fb", "045-130": "91c777ec", "045-220": "bf312b53", "046": "c021a0a2", "047": "64f2c5e3", "049": "797382e4", "050": "845d3bd9", "051": "77eb0a15", "052": "3e4cd5cc", "053": "3b3bb718", "054": "2ee001f6", "055": "b4e3d86f", "056": "1d519ded", "057": "045b0a1c", "058": "2e550b68", "048": "21391942", "SET_BABA_TODA": "958ca718", "SET_ESHET_CHAYIL": "4d7c3c5b", "SET_FLAME": "442e40a1", "SET_GEO_RACHEL": "539814d6", "SET_ORGANIC_SHABBAT": "9b671295", "SET_RACHEL_CLASSIC": "52917041", "SET_RIBBED_SHABBAT": "8861f64b", "SET_SHABBAT_LIGHT": "a07fdf90", "SET_TODA": "4dfd38fd", "SET_YORAM_TODA": "9ad73aa1"};
const SHADE3D={cream:{c:[0.468,0.357,0.221,1],r:0.5,e:0.62},white:{c:[0.40,0.40,0.376,1],r:0.5,e:0.69},gray:{c:[0.13,0.14,0.16,1],r:0.5,e:1.05},black:{c:[0.018,0.018,0.02,1],r:0.48,e:1.5},'marble-white':{c:[0.79,0.78,0.75,1],r:0.55,e:0.72,tex:1}};
// Bright warm backdrop per shade with legacy directional lighting: engraved
// and raised lettering read from light and shadow in every shade.
const BG3D={cream:'radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#f6efe1 60%,#e2d5ba 100%)',white:'radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#f1ead9 60%,#ddd0b4 100%)',gray:'radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#f6efe1 60%,#e2d5ba 100%)',black:'radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#efe6d4 60%,#dccbab 100%)','marble-white':'radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#f1ead9 60%,#ddd0b4 100%)'};
// Opening camera per product (theta phi radius), computed from each model's
// real dimensions so the front and its lettering face the customer at once,
// three-quarter view at product-centre height, filling the square frame
// without cropping. Without this, model-viewer defaults (0deg 75deg 105%)
// plus auto-rotate left round products looking like a plain ball/bowl.
const ORBIT3D={"001":"18deg 73deg 77%","002":"18deg 73deg 77%","003":"18deg 73deg 77%","005":"20deg 80deg 96%","006":"24deg 52deg 108%","007":"18deg 73deg 77%","008":"18deg 73deg 77%","009":"18deg 73deg 75%","010":"18deg 73deg 75%","011":"18deg 73deg 75%","012":"18deg 73deg 75%","013":"18deg 73deg 75%","014":"18deg 73deg 75%","015":"20deg 80deg 96%","016":"20deg 80deg 96%","017":"20deg 80deg 96%","018":"18deg 73deg 77%","019":"18deg 73deg 77%","020":"18deg 73deg 73%","021":"20deg 80deg 96%","022":"24deg 52deg 108%","023":"24deg 52deg 108%","024":"18deg 73deg 75%","025":"18deg 73deg 75%","026":"18deg 73deg 115%","027":"18deg 73deg 115%","028":"18deg 73deg 115%","029":"18deg 73deg 115%","030":"18deg 73deg 75%","031":"18deg 73deg 75%","032":"20deg 80deg 96%","033":"24deg 52deg 108%","034":"24deg 52deg 108%","035":"20deg 80deg 94%","036":"18deg 60deg 76%","037":"18deg 60deg 76%","042":"18deg 73deg 76%","043":"20deg 80deg 89%","044":"24deg 76deg 102%","045-130":"16deg 82deg 108%","045-220":"16deg 82deg 108%","046":"20deg 80deg 89%","047":"20deg 80deg 89%","048":"20deg 80deg 93%","049":"20deg 80deg 89%","050":"20deg 80deg 89%","051":"20deg 80deg 95%","052":"20deg 80deg 95%","053":"20deg 80deg 89%","054":"20deg 80deg 89%","055":"20deg 80deg 89%","056":"20deg 80deg 89%","057":"18deg 73deg 115%","058":"20deg 80deg 95%","SET_BABA_TODA":"24deg 76deg 88%","SET_ESHET_CHAYIL":"24deg 76deg 88%","SET_FLAME":"24deg 76deg 88%","SET_GEO_RACHEL":"24deg 76deg 88%","SET_ORGANIC_SHABBAT":"24deg 76deg 83%","SET_RACHEL_CLASSIC":"24deg 76deg 88%","SET_RIBBED_SHABBAT":"24deg 76deg 88%","SET_SHABBAT_LIGHT":"24deg 76deg 88%","SET_TODA":"24deg 76deg 88%","SET_YORAM_TODA":"24deg 76deg 88%"};
let mv3d=null,mvTex=null,mvLoadToken=0;
async function fetchB64Blob(url,type){const t=await (await fetch(url)).text();const bin=atob(t.trim());const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return URL.createObjectURL(new Blob([bytes],{type}));}

function ensureViewer3DCss(){
  if(document.getElementById('viewer3d-css'))return;
  const s=document.createElement('style');s.id='viewer3d-css';
  s.textContent=`
.viewer3d{margin-top:14px}
.product-photo-area.viewer3d-on #zoom-product{display:none}
#mv-slot{position:relative;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:radial-gradient(120% 90% at 50% 28%,#fffdf6 0%,#f6efe1 60%,#e2d5ba 100%)}
#mv-slot model-viewer{width:100%;height:100%;display:block;--poster-color:transparent}
.mv-loading{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;transition:opacity .35s ease}
.mv-loading img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mv-loading::after{content:'';position:absolute;inset:0;background:rgba(248,247,243,.45)}
.mv-loading>*{position:relative;z-index:1}
.mv-spinner{width:42px;height:42px;border-radius:50%;border:4px solid rgba(128,97,68,.3);border-top-color:#806144;animation:mv-spin .8s linear infinite}
.mv-loading span{font-size:16px;font-weight:600;color:#242e28;background:rgba(248,247,243,.92);padding:6px 14px;border-radius:999px}
.mv-loading.done{opacity:0;pointer-events:none}
@keyframes mv-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.mv-spinner{animation-duration:2s}}
#toggle-3d{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:52px;margin-top:14px;padding:12px 18px;border:0;border-radius:999px;background:#293e34;color:#f8f7f3;font:inherit;font-size:17px;font-weight:700;cursor:pointer}
#toggle-3d svg{width:22px;height:22px;flex:none}
#toggle-3d[aria-pressed="true"]{background:#806144}
.viewer3d-note{margin:10px 0 0;text-align:center;font-size:14px;color:#62665e}`;
  document.head.appendChild(s);
}
function viewer3dMarkup(item){
  if(!MODEL3D[item.id])return '';
  return `<div class="viewer3d"><div id="mv-slot" hidden><div class="mv-loading" id="mv-loading"><img alt=""><div class="mv-spinner" aria-hidden="true"></div><span>טוען תלת־ממד…</span></div></div><button type="button" id="toggle-3d" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 7.5 12 12l8-4.5M12 12v9" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span id="toggle-3d-label">סובבו בתלת־ממד</span></button><p class="viewer3d-note" hidden id="mv-note">גררו לסיבוב · צביטה לזום · הגוון משתנה עם בחירת הצבע</p></div>`;
}
function setViewer3D(on){
  const btn=document.getElementById('toggle-3d'),slot=document.getElementById('mv-slot'),note=document.getElementById('mv-note');
  if(!btn||!slot)return;
  btn.setAttribute('aria-pressed',String(on));
  document.getElementById('toggle-3d-label').textContent=on?'חזרה לתמונה':'סובבו בתלת־ממד';
  slot.hidden=!on; if(note)note.hidden=!on;
  document.querySelector('.product-photo-area')?.classList.toggle('viewer3d-on',on);
}
async function applyShade3D(color){
  if(!mv3d||!mv3d.model)return;
  const sh=SHADE3D[color];
  if(!sh){ if(document.getElementById('toggle-3d')?.getAttribute('aria-pressed')==='true')setViewer3D(false); return; }
  if(sh.e)mv3d.setAttribute('exposure',String(sh.e));
  const slotEl=document.getElementById('mv-slot'); if(slotEl&&BG3D[color])slotEl.style.background=BG3D[color];
  for(const mat of mv3d.model.materials){
    const pbr=mat.pbrMetallicRoughness;
    if(sh.tex){ if(!mvTex)mvTex={base:await mv3d.createTexture(await fetchB64Blob(MODEL_BASE+'marble-filament.jpg.b64','image/jpeg')),normal:await mv3d.createTexture(await fetchB64Blob(MODEL_BASE+'marble-normal.png.b64','image/png'))};
      pbr.baseColorTexture.setTexture(mvTex.base); mat.normalTexture.setTexture(mvTex.normal); }
    else{ pbr.baseColorTexture.setTexture(null); mat.normalTexture.setTexture(null); }
    pbr.setMetallicFactor(0); pbr.setRoughnessFactor(sh.r); pbr.setBaseColorFactor(sh.c);
  }
}
function initViewer3D(item){
  const btn=document.getElementById('toggle-3d'); if(!btn)return;
  ensureViewer3DCss();
  btn.addEventListener('click',async()=>{
    const slot=document.getElementById('mv-slot'),note=document.getElementById('mv-note'),loading=document.getElementById('mv-loading');
    if(btn.getAttribute('aria-pressed')==='true'){mvLoadToken++;setViewer3D(false);return;}
    const token=++mvLoadToken;
    // Show the viewer in place of the photo immediately, with the product
    // photo and a spinner while the model downloads - never an empty box
    // below the fold.
    const img=document.getElementById('product-image');
    if(img&&loading){loading.querySelector('img').src=img.src;loading.classList.remove('done');}
    setViewer3D(true);
    slot.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    try{
      if(!mv3d){
        if(!customElements.get('model-viewer')){
          await new Promise((res,rej)=>{const s=document.createElement('script');s.type='module';
            s.src='https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';
            s.onload=res;s.onerror=rej;document.head.appendChild(s);});
        }
        if(token!==mvLoadToken)return;
        mv3d=document.createElement('model-viewer');
        mv3d.setAttribute('camera-controls','');
        mv3d.setAttribute('camera-orbit',ORBIT3D[item.id]||'22deg 78deg 88%');
        mv3d.setAttribute('min-camera-orbit','auto 35deg 45%');
        mv3d.setAttribute('max-camera-orbit','auto 95deg 170%');
        mv3d.setAttribute('touch-action','none');
        mv3d.setAttribute('orbit-sensitivity','1.35');
        mv3d.setAttribute('disable-pan','');
        mv3d.setAttribute('auto-rotate','');
        mv3d.setAttribute('auto-rotate-delay','4500');
        mv3d.setAttribute('rotation-per-second','10deg');
        mv3d.setAttribute('interaction-prompt','none');
        mv3d.setAttribute('shadow-intensity','1');mv3d.setAttribute('shadow-softness','0.55');
        mv3d.setAttribute('tone-mapping','neutral');
        // Directional studio environment (dark room, strong softbox front-left-top,
        // weak fill right, rim behind): the raking light throws a shadow inside
        // engraved lettering and a highlight on raised lettering, so single-colour
        // text stays readable in every shade. Flat 'neutral' washed it out.
        mv3d.setAttribute('environment-image','legacy');
        mv3d.setAttribute('exposure',(SHADE3D[state.color||item.coverColor||'cream']||SHADE3D.cream).e);
        mv3d.setAttribute('alt','מודל תלת־ממד של '+item.fullName);
        if(img)mv3d.poster=img.src;
        mv3d.addEventListener('load',()=>{applyShade3D(state.color||item.coverColor||'cream');document.getElementById('mv-loading')?.classList.add('done');});
        mv3d.addEventListener('error',()=>{
          mv3d=null;setViewer3D(false);
          const n=document.getElementById('mv-note');
          if(n){n.textContent='התלת־ממד לא נטען כרגע, אפשר לנסות שוב';n.hidden=false;}
        });
      }
      if(mv3d.parentElement!==slot)slot.insertBefore(mv3d,loading);
      const src=await fetchB64Blob(MODEL_BASE+item.id+'.glb.b64?v='+MODEL3D[item.id],'model/gltf-binary');
      if(token!==mvLoadToken)return;
      mv3d.src=src;
      applyShade3D(state.color||item.coverColor||'cream');
    }catch(e){
      if(token!==mvLoadToken)return;
      mv3d=null;setViewer3D(false);
      if(note){note.textContent='התלת־ממד לא נטען כרגע, אפשר לנסות שוב';note.hidden=false;}
    }
  });
}

// GA4: whatsapp_click conversion event (fires only if gtag loaded after cookie consent)
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href*="wa.me/"]');
  if(!a||typeof gtag!=='function'||!window.memadaikaAnalyticsLoaded)return;
  const itemId=new URLSearchParams(location.search).get('item')||'';
  const item=state.items.find(i=>i.id===itemId);
  gtag('event','whatsapp_click',{
    item_id:itemId,
    item_name:item?item.fullName:'',
    price:item&&hasPrice(item)?item.priceIls:undefined,
    currency:'ILS',
    page_location:location.href,
    link_text:a.textContent.trim().slice(0,80)
  });
});

// Initial route must run after 3D viewer declarations (MODEL3D/mv3d) above,
// otherwise product pages throw a TDZ ReferenceError during first render.
if(state.items.length){showRoute();if(location.hash&&!state.selected)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());}
// Perf fix 2026-12-29: approved product images load lazily, app.js stays slim.
(function loadApprovedImages(){
  const go=()=>{
    let left=5;
    const done=()=>{ if(--left>0)return;
      const map=window.MMD_APPROVED_IMAGES||{};
      let changed=false;
      for(const item of state.items){
        if(!item.images)continue;
        for(const color of Object.keys(item.images)){
          const pic=item.images[color];
          if(pic&&pic.key&&map[pic.key]){pic.small=map[pic.key];pic.large=map[pic.key];changed=true;}
        }
      }
      if(!changed)return;
      try{renderFeatured();}catch(e){}
      try{if(!state.selected)renderGrid();}catch(e){}
      try{if(state.selected)refreshProductPhoto();}catch(e){}
    };
    for(let i=1;i<=5;i++){const sc=document.createElement('script');sc.src='/item/approved-images-'+i+'.js?v='+(i<5?'perf-1':'058-1');sc.async=true;sc.onload=done;sc.onerror=done;document.head.appendChild(sc);}
  };
  if('requestIdleCallback' in window)requestIdleCallback(go,{timeout:2500});
  else setTimeout(go,800);
})();
