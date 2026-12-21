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
  const img=$('#product-image');img.src=image.large;img.srcset=`${image.small} 480w, ${image.large} 1200w`;img.alt=photoAlt(item,color,view);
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
    <div class="product-photo-area"><button class="product-image-button" id="zoom-product" type="button" aria-label="הגדלת תמונת ${esc(item.fullName)}"><img id="product-image" src="${image.large}" srcset="${image.small} 480w, ${image.large} 1200w" sizes="(max-width:760px) calc(100vw - 44px), 48vw" alt="${esc(photoAlt(item,displayColor,view))}" width="1200" height="1200" fetchpriority="high" decoding="async"><span class="zoom-label"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6" stroke="currentColor" stroke-width="1.5"/><path d="m15 15 5 5M10 7v6M7 10h6" stroke="currentColor" stroke-width="1.5"/></svg>הגדלת תמונה</span></button>${productViews(item,displayColor)}${netalaUse(item)}<p class="image-caption">${item.imageCaption?esc(item.imageCaption):item.printPhoto?'צילומי הדפסה עם רקע ערוך. הגימור המנוקד מופיע להמחשה.':'הדמיית מוצר. הגוון עשוי להשתנות מעט בהדפסה.'}${item.collection==='waves'?' ההצללה של החריטה הודגשה בהדמיה, לא צבע נוסף במוצר.':''}${item.candleNote?' הזכוכית והנר להמחשה.':''}</p>${item.collection==='waves'?'<p class="wave-inscription"><strong>הכיתוב:</strong> עַל נְטִילַת יָדַיִם</p>':''}<div class="product-sharing"><button id="share-product" type="button"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="6" cy="12" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="5" r="2.5" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="19" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="m8.2 10.6 6.6-4.2M8.2 13.4l6.6 4.2" stroke="currentColor" stroke-width="1.5"/></svg>שיתוף ${item.category==='set'?'הסט':'הדגם'}</button><span id="share-status" role="status"></span><input id="share-url" class="share-url" type="text" dir="ltr" readonly hidden aria-label="קישור לשיתוף"></div></div>
    <div class="product-details"><p class="product-description">${esc(item.description)}</p>${item.engravingLines?.length?`<p class="product-description"><strong>הכיתוב בבסיס</strong><br>${item.engravingLines.map(esc).join('<br>')}<br>${esc(item.engravingNote)}</p>`:''}${productPrice(item)}${item.madeToOrder?'<p class="selection-note"><strong>מיוצר לפי הזמנה.</strong> מועד הכנה וזמינות מאשרים בוואטסאפ.</p>':''}
    <dl class="product-specs">${item.dimensions?`<dt>מידות</dt><dd>${esc(item.dimensions)}</dd>`:''}${item.category==='netilah'?'<dt>ייצור</dt><dd>הדפסת תלת־ממד</dd><dt>שימוש</dt><dd>אחיזה סביב הגוף, מזיגה מהפתח העליון · <a href="/netala-guide.html">בחירה, שימוש וטיפול</a></dd>':''}<dt>קוד דגם</dt><dd><bdi>${esc(item.id)}</bdi></dd></dl>
    <section class="included-items" aria-labelledby="included-title"><h2 id="included-title">${item.category==='set'?`מה כלול בסט? ${item.pieceCount} פריטים`:'מה כלול?'}</h2><ul>${item.included.map(text=>`<li>${esc(text)}</li>`).join('')}</ul></section>${setBreakdown(item,color)}
    <fieldset class="color-fieldset" id="color-fieldset" aria-describedby="selection-note selection-error"><legend>${productColors(item).length>4?'בחירת גוון וגימור':'בחירת צבע'}</legend><div class="color-options">${productColors(item).map(c=>`<label class="color-option"><input type="radio" name="product-color" value="${c.id}" ${color===c.id?'checked':''}><span class="color-label">${item.images[c.id]?`<img class="color-thumb" src="${item.images[c.id].small}" width="96" height="96" loading="lazy" decoding="async" alt="">`:`<i class="dot ${c.id}" aria-hidden="true"></i>`}<span>${c.name}</span></span></label>`).join('')}</div><p class="selection-note" id="selection-note" role="status">${color?`הצבע שנבחר: ${COLORS.find(c=>c.id===color).name}`:`בחרו צבע להמשך. התצוגה המקדימה בצבע ${COLORS.find(c=>c.id===displayColor).name}.`}</p><p class="selection-error" id="selection-error" role="alert" hidden>רק עוד בחירה קטנה — באיזה צבע תרצו את הדגם?</p></fieldset>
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
try{
  const response=await fetch('/catalog.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Catalog unavailable');
  state.items=await response.json();renderFeatured();showRoute();
  if(location.hash&&!state.selected)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
}catch(error){
  if(location.hash==='#catalog'||location.search){$('#landing-view').hidden=true;$('#catalog').hidden=false;}
  $('#catalog-error').hidden=false;$('#catalog-count').textContent='';$('#product-grid').setAttribute('aria-busy','false');
  console.error('Memadaika catalog could not be loaded.');
}
