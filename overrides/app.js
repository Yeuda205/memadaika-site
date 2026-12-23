import {PHONE,COLORS,productColors,CATEGORIES,OCCASIONS,CATEGORY_SINGULAR,filterItems,readCatalogFilters,readSelection,itemUrl,buildWhatsAppUrl,cleanDedication,DEDICATION_LIMIT,formatPrice,hasPrice,bundleComparison,isOrderable} from './catalog-model.js?v=sku-38';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const origin=location.origin;
const baseTitle=document.title;
const baseDescription=$('meta[name="description"]').content;
const catalogOrigin='https://memadaika.co.il';
function searchMetadata(item){
  let canonical=$('link[rel="canonical"]');
  if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}
  canonical.href=item?.id==='SET_NEW_HOME'?catalogOrigin+'/housewarming':item?itemUrl(item,null,catalogOrigin):catalogOrigin+'/';
  const ogUrl=$('meta[property="og:url"]');
  if(ogUrl)ogUrl.content=canonical.href;
  $('meta[name="description"]').content=item?item.fullName+'. '+item.description:baseDescription;
}
const waIcon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 20 1.2-4.1a8.3 8.3 0 1 1 3 3L4 20Z" stroke="currentColor" stroke-width="1.5"/><path d="M8.7 7.4c-.4.1-.8.9-.7 1.6.3 2.2 2.9 4.9 5.2 5.6.9.3 2-.1 2.2-.7l.2-.8-2-1-.8.8c-1-.4-2.5-1.8-2.9-2.8l.6-.8-.9-1.9h-.9Z" fill="currentColor"/></svg>';
const state={items:[],category:'all',query:'',occasion:'all',selected:null,color:null,viewId:null,finishChoices:new Map()};
const finishPairs=[['026','038'],['027','039'],['028','040'],['029','041']];
const finishById=new Map(finishPairs.flatMap(pair=>pair.map(id=>[id,pair])));
const finishLabel=i=>i.collection==='waves'?'גלים':'חלקה';
const shadePreviewIds=new Set(['043','044','045-130','045-220','046']);
const shadeFilters={gray:'grayscale(.75) brightness(.8)',white:'brightness(1.18) saturate(.3)',black:'brightness(.36) saturate(.35)',cream:'none','marble-white':'brightness(1.1) saturate(.22) contrast(1.06)','marble-granite':'grayscale(.6) brightness(.94) contrast(1.1)'};
const shadeFilter=(item,color)=>item.id==='044'?(color==='black'?shadeFilters.black:'none'):shadePreviewIds.has(item.id)?(shadeFilters[color]||'none'):'none';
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
  return `<section class="product-price" aria-label="${item.category==='set'?'מחיר הסט':'מחיר הדגם'}"><div class="product-price-line"><span>${item.category==='set'?'מחיר הסט':'מחיר הדגם'}</span><strong><bdi>${formatPrice(item.priceIls)}</bdi></strong>${offer?`<span class="bundle-saving">חוסכים <bdi>${formatPrice(offer.saving)}</bdi></span>`:''}</div>${offer?`<p>אותם הפריטים בקנייה בנפרד: <bdi>${formatPrice(offer.separate)}</bdi></p>`:''}<p>לגוון אחד, ללא משלוח או התאמה אישית.</p></section>`;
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
  const picks=['039','SET_RIBBED_SHABBAT','019'];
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
  document.querySelectorAll('[data-product-view]').forEach(button=>{const photo=item.views.find(v=>v.id===button.dataset.productView)?.images[color];button.hidden=!photo;button.setAttribute('aria-pressed',String(Boolean(photo)&&button.dataset.productView===view?.id));if(photo)button.querySelector('img').src=photo.small;});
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
  if(item.category!=='netilah')return '';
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
    <div class="product-layout"><header class="product-heading"><p class="eyebrow">${CATEGORY_SINGULAR[item.category]}</p><h1 id="product-title" tabindex="-1">${esc(item.name)}<span class="product-style">${esc(item.style)}</span></h1></header>
    <div class="product-photo-area"><button class="product-image-button" id="zoom-product" type="button" aria-label="הגדלת תמונת ${esc(item.fullName)}"><img id="product-image" src="${image.large}" srcset="${image.small} 480w, ${image.large} 1200w" sizes="(max-width:760px) calc(100vw - 44px), 48vw" alt="${esc(photoAlt(item,displayColor,view))}" style="filter:${shadeFilter(item,displayColor)}" width="1200" height="1200" fetchpriority="high" decoding="async"><span class="zoom-label"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6" stroke="currentColor" stroke-width="1.5"/><path d="m15 15 5 5M10 7v6M7 10h6" stroke="currentColor" stroke-width="1.5"/></svg>הגדלת תמונה</span></button>${productViews(item,displayColor)}${netalaUse(item)}<p class="image-caption">${item.imageCaption?esc(item.imageCaption):item.printPhoto?'צילומי הדפסה עם רקע ערוך. הגימור המנוקד מופיע להמחשה.':'הדמיית מוצר. הגוון עשוי להשתנות מעט בהדפסה.'}${item.collection==='waves'?' ההצללה של החריטה הודגשה בהדמיה, לא צבע נוסף במוצר.':''}${item.candleNote?' הזכוכית והנר להמחשה.':''}</p>${item.collection==='waves'?'<p class="wave-inscription"><strong>הכיתוב:</strong> עַל נְטִילַת יָדַיִם</p>':''}<div class="product-sharing"><button id="share-product" type="button"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="6" cy="12" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="5" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="19" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="m8.2 10.6 6.6-4.2M8.2 13.4l6.6 4.2" stroke="currentColor" stroke-width="1.5"/></svg>שיתוף ${item.category==='set'?'הסט':'הדגם'}</button><span id="share-status" role="status"></span><input id="share-url" class="share-url" type="text" dir="ltr" readonly hidden aria-label="קישור לשיתוף"></div></div>
    <div class="product-details"><p class="product-description">${esc(item.description)}</p>${item.engravingLines?.length?`<p class="product-description"><strong>הכיתוב בבסיס</strong><br>${item.engravingLines.map(esc).join('<br>')}<br>${esc(item.engravingNote)}</p>`:''}${productPrice(item)}${item.madeToOrder?'<p class="selection-note"><strong>מיוצר לפי הזמנה.</strong> מועד הכנה וזמינות מאשרים בוואטסאפ.</p>':''}
    <dl class="product-specs">${item.dimensions?`<dt>מידות</dt><dd>${esc(item.dimensions)}</dd>`:''}${item.category==='netilah'?'<dt>ייצור</dt><dd>הדפסת תלת־ממד</dd><dt>שימוש</dt><dd>אחיזה סביב הגוף, מזיגה מהפתח העליון · <a href="/netala-guide.html">בחירה, שימוש וטיפול</a></dd>':''}<dt>קוד דגם</dt><dd><bdi>${esc(item.id)}</bdi></dd></dl>
    <section class="included-items" aria-labelledby="included-title"><h2 id="included-title">${item.category==='set'?`מה כלול בסט? ${item.pieceCount} פריטים`:'מה כלול?'}</h2><ul>${item.included.map(text=>`<li>${esc(text)}</li>`).join('')}</ul></section>${setBreakdown(item,color)}
    <fieldset class="color-fieldset" id="color-fieldset" aria-describedby="selection-note selection-error"><legend>${productColors(item).length>4?'בחירת גוון וגימור':'בחירת צבע'}</legend><div class="color-options">${productColors(item).map(c=>`<label class="color-option"><input type="radio" name="product-color" value="${c.id}" ${color===c.id?'checked':''}><span class="color-label">${item.images[c.id]?`<img class="color-thumb" style="filter:${shadeFilter(item,c.id)}" src="${item.images[c.id].small}" width="96" height="96" loading="lazy" decoding="async" alt="">`:`<i class="dot ${c.id}" aria-hidden="true"></i>`}<span>${c.name}</span></span></label>`).join('')}</div><p class="selection-note" id="selection-note" role="status">${color?`הצבע שנבחר: ${COLORS.find(c=>c.id===color).name}`:`בחרו צבע להמשך. התצוגה המקדימה בצבע ${COLORS.find(c=>c.id===displayColor).name}.`}</p><p class="selection-error" id="selection-error" role="alert" hidden>רק עוד בחירה קטנה — באיזה צבע תרצו את הדגם?</p></fieldset>
    ${dedicationMarkup(item)}
    <section class="product-personal" aria-labelledby="product-personal-title"><h2 id="product-personal-title">אפשר להתאים אישית</h2><p>רוצים כיתוב, צבע או עיצוב אחר? ספרו לנו מה תרצו לשנות ונבדוק יחד מה אפשר להכין.</p><a class="personal-link" id="product-personal-link" href="${esc(personalInquiryUrl(item,color))}" target="_blank" rel="noopener noreferrer">לדבר על התאמה בוואטסאפ</a></section>
    <p class="order-terms"><strong>איסוף עצמי ממושב יושיביה, בתיאום מראש.</strong> זמינות, זמן הכנה, אפשרויות משלוח ועלויות נוספות, אם יש, מתאמים בוואטסאפ לפני אישור ההזמנה. <a href="/order-terms.html">לתנאי ההזמנה</a></p>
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
    $('#product-view').innerHTML=productMarkup(item,color);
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
  const or=items.find(i=>i.id==='044'); if(or){or.priceIls=269; if(!or.images.black) or.images.black=or.images.gray||or.images.cream;}
  const img=(src)=>Object.fromEntries(COLORS.map(c=>[c.id,{small:src,large:src}]));
  const extra=[
   {id:'043',name:'חמסת ברכת העסק',fullName:'חמסת ברכת העסק עם מעמד',category:'plaque',style:'כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק','מעמד סהר נמוך'],images:img('data:image/webp;base64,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'),coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת העסק','פרנסה','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'046',name:'ברכת העסק - האש שלי',fullName:'חמסת ברכת העסק - האש שלי עם מעמד',category:'plaque',style:'סמל האש שלי שקוע, כותרת בולטת וברכה שקועה, לתלייה או על השולחן',description:'חמסה בצבע אחד עם סמל האש שלי שקוע בחלק העליון, כותרת ברכת העסק בולטת וחמש שורות ברכה שקועות. מגיעה עם מעמד סהר נמוך וגם חור תלייה, לעסק, למשרד או כמתנה לפתיחת עסק.',dimensions:'רוחב כ־15.7 ס״מ · גובה כ־18 ס״מ · עם מעמד כ־18.3 ס״מ',included:['חמסת ברכת העסק - האש שלי','מעמד סהר נמוך'],images:img('data:image/webp;base64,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'),coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:169,candleNote:false,isNew:true,madeToOrder:true,keywords:['חמסה','ברכת העסק','האש שלי','פרנסה','מעמד'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'045-130',name:'בית מזוזה וכתבתם · 13 ס״מ',fullName:'בית מזוזה וכתבתם 13 ס״מ',category:'plaque',style:'קשתות שקועות וכיתוב וכתבתם על מזוזת ביתך ובשעריך',description:'בית מזוזה בצבע אחד עם קשתות קונצנטריות שקועות וכיתוב שקוע. מכסה אחורי מחליק במסילות להוצאת הקלף לבדיקה בלי לפרק מהמשקוף. הקלף אינו כלול.',dimensions:'גובה 13 ס״מ · רוחב 3.5 ס״מ · עומק 2.5 ס״מ · מתאים לקלף 10 ס״מ',included:['בית מזוזה עם מכסה אחורי מחליק'],images:img('data:image/webp;base64,UklGRtAQAABXRUJQVlA4IMQQAACQCgGdASrQAtACPpVKoUwrt7GlI1hoqvASiWlu4W2fMLK576BYbaenbPKt6/ZwPQ05sNPCK/fkOnv106MyZKZ4wS9Uie8xYRaJSFf6Kjn6FP+qzGsix4tSOI/BdWOjg2p++sKhcIGTSIyTUH09/IdP7eHuzZ3W4x2t4pig87YRbk41Feo75k9DqAX300SVJvCnURL4TannWzEe7NneQ6e/kOnv4zfMFMCi30htTPjs1Nw8IuBh6XA3LBLovwNy/kOnv5Dp7+Q6e9CspgUEwufiJlUXA7QHY1s75S8MmVCU8Ca3Zs7yHT38h09/GXQU0zHpV9wM/lLcW6m2aM1EV1tpewFR4P4GvZRM/yHT38h09/IdPfxpEDaaLE7L8zNJAmmc2p0sDPz+Q6e/kOnv5Dp79e85v1SotkVj8E5kZIALM2a6XG6se8h09/IdPeYLywu1gbO8h6qmvXdn+Q6e/kOnv5Dp7+M30Nb53kOnxKBEvrxt4iSmk7yHT38h096GlaJgWiEEuh8bUL5BxwY3xqtHKUH+9/hjjqR2WztcO7W/5a2o/9LXlQbGhWpiePoH7Yvo/ctmYKNp9ZCQ6JASZn90NDCHRj2dJTSd5Dp7+Q6e/kJ8svcqRBd/QEK5El/IXTYi6jvc68pJS2LBbO2sHN2EzXddgsYkml+uOwAp5y2bmLEkz5TVNAkGBg6Yn+mYwfLl8qD2sSNM8VeyDSd5Dp7+Q6e/kOmBafOUEiCBMyFHklCW/SNNE+9YByeRkwfypgNMR5/NxAIsyU4im329AfvItupUcAYDg5G7RBI1BSKdJTSd5Dp7+Q6e/kJ8s45MqYs/I0HRlM7tjYn8h09/IdPfyHT3oVlMCeAUy/psG3BLdmb2FnSU0neQ6e/kOnv5CXKGeoVLbmVOnOBsTdQBy/gjkyAXAMxhLy7RWJ5gHPA0Pp7+Q6e/kOnv40iBoO6tpn13IaJ6GosBj2qWHzQeolHJIq8AVBww+eqFlH7TwOtNU03F7wQbs2d5Dp7+Q6e/kORCVCocfwhhf8seuUi8OcPrNf6r0pFg2JdJaW+QPlfBrUQmPT38h09/IdPfyHTAtMJNq0ZKZUx8BVuMcP5/0scQS7dXRl/4It7UMbpsT+Q6e/kOnv5Dp70KyASygf/CXxPjxhY9ZiKdJTSd5Dp7+Q6e/kKK5AphFuE2tlDRnXJXhNBuzZ3kOnv5Dp7+Q6zbSHE4FFShAGWtLBrgHfjIBu0obdVS61HvqCtPy43Vj3kOnv5Dp7+Rxtnm+I/Dq0DD8zi+pvzRw1X8dT3iwSmWEqZat5SNvc+h+lNfBKnDHdHi8RR9iyxQ8evRZ0tFIkppO8h09/IdPfsKiQYcus4H4rLmya4xop9P/uJVsnuF41au2/Zr4ECoehZDSt4mIjB1OBiJ59Zw//jHOp6FbnhLpJ2CCPIkppO8lq4RhZ12inGDKbYPX1G6NBdcg5sI0kNKi7IQCpnwNmIw3bAacA50eVN58ritGFZkejTlzyhxlR3jSHFtS4OX0uRobGdmx3z2stV3RFbfgn5UZAzmvQr4mG/Jgeog0mz/X0AhT3SXYdJEoCWge6c/sLK0+sq+fkpLUNdn1zY3S3H1xa5VH0Qm/auZhOH8O6f/QVkcKFITl2y0JV90TTb7MU5kIDUif4BVcyj74ceEjV98BkeAhJmH7apKMXavN2hZ/TK8lvulN0xHKxteaC+LpcjqVIiAtP1vAkwX+P0uQI3Nq7Wv1QGzH2ok+24BZJjJHnBI5Gi75o9ZGJO34vAO8ftmTxbz1qNmSLJs1FlkFMyCp/G/FJMfpcjqVX20O8bF3+P0uEQU6aWSiTDkf1crA6XRzDX6sdnEI5EfL1X85i3vkJ6DSjsU4rAj9Lciiq+7G59LkdSq+6yNo2UtUyAxlUpbbtmytE4rV0xTlebMbHqdctVQakGZM5LNa3QLelyNCmXf6jnrH6XCIKZuLFpB0YaZdYJxX78NbNgERt1JIqRDYnlZzJ+b9VGHhcZOwVwimtzaQFBHkSU0MQ9URikjyHImJk5SE2c4fHAUxIZMsoi9Yj9LHBqr7tBH6O6HmrI0cQR38h0+ARgB8m3h7oixwBdSq+7QR5puxsmTvIdPfyHxnib08geSy2Oxh9MXuUel0EPdwOi6OkQOJpn3WRZmK8IskkCpMGfdBdk+sVCE9oc9SQK/FTtv2R3lg4iEj+kJ2azIGP58XY6119N9VbwPIowAJseCZ+fqRCkeUvzvIUXT3kOnv+MSo7vqx2ktZJBFXPWpIWIPU6IOtI2zQzz2uv/IqVx6ZhofOl9oZACNw97d2HpdkR3KkLCl+RzQ1NOpHoDtKvBTVVUl45YGCHgVj3kOnv5D9psVabSDrKD5LcTytUsH/BGU9aX2sz8gxRC3tEpdWKRzEWMYIfCUt/2F6ZJtWbO1kNiTuyDXG6se8h0+AeUWYuVnIvEP6NU4mHcgRiIyzYqk5fneQ6e/kOtsGSmk7yHT4xecu5+kNCuB9ZMlNJ3kOnrh3273sh60GD0FgR5ElNLaV9pyPaSeBzbw92bO8iNd4Liz+/JcPez/wMs/2TVqwqbs2d5D6wbupoXP0k7yHT38hTGk/z8YbRzNuhk6CE2bO1ZjDcJNXjEhEnlmE28PWoaDUSId9Zcbqu1yJKaTvIfheQJV9SdDPG6IZikhbMMruFr9Mf0CMfkRJO3J5QJIT1H6np3kOnv2OUxJjNN3I2P2wr/l1X3vl0TTepSOSL7z4qcQMo3uttrNtZvwTp54u8rPBTTVX25B9PfyHT3wGQXIBAXHjKFv7LpWy0S2l//ZKImosv4bdnE+b64rHNzcUK/V3EARdhOVcSe3Jz5Rg5JFgAD++svbAO7Fc+foaIPUHYkfXRPegILla1DHcCdOyFIq61qljySc2VxOwJdZk6NuiaKxFdX2qGY86rOkKg5qGDTCULSTTVxK82ScvipdQrGhNkAQ9I1d7yTakNzCobqNnnmpr9KCsBBpAzgsWKM3nlsBnd41gYM4TOclpNC5gR7L9EWAa/FcFVexOOiiKR3g86HIyKEF7qDnOkcKla7jTryD+vxTWYXDuwmpzPjzh1Btpdjbnt3x8Ik9wBgFYOBtl0fuiIC5EWsxavHAn2H4A4hsAMI+TsvfIA1wjlmFHuqh0Qf+92cS20TS7C1RJeTJ+4QE8GWE/QxtBjHSZ/EGKUdNANPu6YABEIj5QW0uy7EE0lAwzltgIbdH8r+FrdRUF+A7AufTy2lR1haTp7HbND9kDbFQcdeTC2U0mZRVdvL81Cqgl4TZPxIhLP2mQ2cYBS43Wcb9AgOvLqhQngHNr+Lsq3GKD+uM8NEbbWiYA16Sc4Q2tuPWILz+KlOW78pvQbPPKbPYzFtXmrI3Flnnux0daQPlL5vV07nLa2JyIKFTsMdD+CI7QTfNs/gVTshFwEQRU+zVxHfNwA0gg0Q/72Cw/BK/fvBcDUcHDJc38ivo5x6ySEZPpwqjz9CYJNA+a4u+mpdJd+PoFXDZRLHX1pKj09Yur5in8AbQoKHZL/3p4sGycErR5bqapUTfzwiUHOXEDgipx4b8NWri8y1AMdMYOELz6Rbiu1A7C+PH7ebgMmEpZLhb7lxaDn9ALUUARGm9NGnFYuILKCUxNdukPU762gYgG18O2B6ATkDPWLa30POq1GRxKJsLZeynPvFxD83AOPWsV9QYpMZG/PPLK0gMDctxyDeeOyg5sn6OdDAG8X1dfwfHxebgAIN3ZIE9M+ZLzrbD52xNaO6o+6hWqw4LrGx6+DIKXpALGRTv6/l04fwBwHp0nNgr5Nlc/ioJM9LSA8NyV6OC71mlqnEYFNIbCZxnLNjNhmLwqrrOBOZuA+EQB/1KwtVBT4q6u2bpKjEsYnfmF22O6zMaVIFavsCi0dSQxYtxV0e43tIyP4Ae0GNF5NmAuUBJOyItolc0rG5bCn6xSZU+Ocq/ta4XAQxZoUMOFKbSCxdPm4A3UiEXxc6uAj1jFhwQM3AX7wkHo9kY3vqbzcBWICjMtzHHOSrKwtt+Qdr7YGpnNwiKACuR5ff1XZGtMf5hwckweo1lr8BBJH4NR171b6FYOMiwnxBQtoY8A/gENTCZ+cLbikLvmbKunMOr0SF6zzR0h5dq3s6h6GwXJrRuWe3yKIv49C7IhHArNm+F3vKxHsRfsgaOclY+gZjP7MOzXRzAaZkEY1JjHt4dODkHtg1I8CaLPP4BS6VN+KfyivleWQI94Ip9Q//UP8Vbrqy4pw4hhCzYvNxcJwBlrbBqRuV1gEhTUut7IfGi5RlAqjbBpBZssmc3nqpTSx52PlL/PyqHIyF02GCuH878nP3B+JCSdDNEZchkcZGY7OCLp2BpHIqoctVvlcD2LER3Ch8FR7jBXK2PKToe6VyP6gwvc56Mv2G5O7hyf7grCwfg23MW0W02So9uZ7w3RyMlChQoUWx2Tw5erkcvCc+7bEvzTXjw39tRfhhfcUKpzWPHLZiVOCXV/Em+/x9LfhYWp/MlxFXgBqTykXaO8l7GjS4MQz3x5w5n2XQJRFlwzsk9mhiVgIY3cMAE2/f0oCA3ppZnR4QlzfcYKI9kqsdRdfnaAdsUEUegOlmba3UfPnpNG5jDchjS8hx8Pa/Kg68ZaFw6/o+rTJIAo7ghE4jIQmQQZKWZK9gA7GUmEwgF/UZNiWFU6t0AmmrtsVmNdwNCVhKJXybWSsdBVPO5IePRjsHhnhGTnH3eNil7nuaOqXQ3fGNDSp1pO3wXjnFsPiNAkNAfWOcJOE7sV5EPVclBJDH/nLis4UwLhcHPZpOEoyIfYKXKzuNnsBaX4pZb1ibFY+qHWGQ9+qp8xUWEGnwF6rpXMeU2q6zoJwy0eRpZhKQCiWvOkoY3LwF+ELD5Mq9eT86XOakPgAoxs/EN0JJbgF/axWbg4oQbEFc9vOak5blO4TPL2HY6DYZ4b8JeF9eg4zc+0tgYhuPQT9ley2xQW7gqmXVhP+QeaAALBP4MvQJ0w4AAGFVCVsRQjDKH3IwpWL5b7FLWHCGBwScZPvbyXRwio8g2KiSrZfmt7KTOHL5YHC4MMk5RSBQgfhZDo84Q9Nny4mmAp0N5qcmTmzXSWjmAPVCgP9Yx3suGPM9HhnTUXN5vpEwTX+UUgOoo6f0VXHrPU4H8K/kaOdHg4Ql36wo4c4ES7zbSW4NULpFOQB6T8eDnGp1SJvm+zniSJfCsTDRicgdHlmhTgCwPEUUjfYRh+G2sSfLP0KbAWgtHzScJhyEoHXxOCkgNcBrhYoIZBDhmvJs87WEOFvCpnu0swZekbQzLNu7cz55MCxbO5LdLS83fowPaUpBzyl0BlAhBqD0Oy/RLz3XO143M33YVPKJSyVpxvFLfSGCQO0fM+UEbSOrUi5fsPv8beaUn0qsJJeT8z/lWA7gKnAFpuNsxbytJgZR2ryJMd42EK9cCNazc/50zDlQ1oyum/MRqIDFcZkwCgpOjSkmZoMaSffYT1qQ8yzIFIkkv/CreK2gi8ikytMv+hE4mAAI0bj5hFVVITuANrXL0MUGt9I3OuYEW1u3kJ2K+LYIe731cV9S8Z/5CUWR5T5p3a4OHhowwXCi216QBqimv1ReA7gWIgdC6bhp56zsKT4Y1RcvB7jPFcOn0RB0LnXbm0ulKvdPbF8kLXWX9xD7eTjIqSrt7Y5APL55MJ4BsbpEuZx+EM7xSH+nTZHua7vCbERu8+Z8wAAAAAA=='),coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:99,candleNote:false,isNew:true,madeToOrder:true,keywords:['מזוזה','בית מזוזה','וכתבתם'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'},
   {id:'045-220',name:'בית מזוזה וכתבתם · 22 ס״מ',fullName:'בית מזוזה וכתבתם 22 ס״מ',category:'plaque',style:'קשתות שקועות וכיתוב וכתבתם על מזוזת ביתך ובשעריך',description:'בית מזוזה גדול בצבע אחד עם קשתות קונצנטריות שקועות וכיתוב שקוע. מכסה אחורי מחליק במסילות להוצאת הקלף לבדיקה בלי לפרק מהמשקוף. הקלף אינו כלול.',dimensions:'גובה 22 ס״מ · רוחב 3.5 ס״מ · עומק 2.5 ס״מ · מתאים לקלף 15 ס״מ',included:['בית מזוזה עם מכסה אחורי מחליק'],images:img('data:image/webp;base64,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'),coverColor:'cream',occasion:['gift','housewarming'],published:true,price:null,priceIls:149,candleNote:false,isNew:true,madeToOrder:true,keywords:['מזוזה','בית מזוזה','וכתבתם'],imageCaption:'הדמיה מהמודל האמיתי. הגוון עשוי להשתנות מעט בהדפסה.'}
  ];
  for(const e of extra) if(!items.some(i=>i.id===e.id)) items.unshift(e);
  return items;
}

try{
  const response=await fetch('/catalog.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Catalog unavailable');
  state.items=applyApprovedCatalog(await response.json());renderFeatured();showRoute();
  if(location.hash&&!state.selected)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
}catch(error){
  if(location.hash==='#catalog'||location.search){$('#landing-view').hidden=true;$('#catalog').hidden=false;}
  $('#catalog-error').hidden=false;$('#catalog-count').textContent='';$('#product-grid').setAttribute('aria-busy','false');
  console.error('Memadaika catalog could not be loaded.');
}
