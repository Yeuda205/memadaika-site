/* ממדאיקה — סל, טופס הזמנה ודוח וואטסאפ. אישור יהודה 29.12.2026:
   10% הנחה על כל האתר עד 23.2.2027 כולל, משלוח ₪40, חינם מעל ₪299 אחרי הנחה. */
(function(){
'use strict';
var CFG={fee:40,free:299,promo:10,promoEnd:'2027-02-23',promoLabel:'23.2.2027',phone:'972534303573',orderEndpoint:'https://script.google.com/macros/s/AKfycbyv42ql36tyjTaVtjgwtqnf_GUr0-wjtcixrq0dqa3cg2TFCHhYutYitTdKtpguEY6vMQ/exec'};
var COLORS={gray:'אפור',white:'לבן',black:'שחור',cream:'שמנת','marble-white':'שיש לבן מנוקד','marble-granite':'גרניט בהיר'};
var FALLBACK={'043':['חמסת ברכת העסק',169],'044':['אור שלישי',269],'045-130':['בית מזוזה וכתבתם · 13 ס״מ',99],'045-220':['בית מזוזה וכתבתם · 22 ס״מ',149],'046':['ברכת העסק - האש שלי',169],'047':['ברכת העסק - לוגו העסק שלכם',169],'048':['אשר יצר',219],'049':['חמסת ברכת הבית',169],'050':['ברכת הבית - האש שלי',169],'051':['מזמור לתודה · קשתות',169],'052':['אשר יצר · קשתות',149],'053':['ברכת הבית - בבא סאלי',169],'054':['ברכת הבית - הרב יורם אברג׳ל',169],'055':['ברכת העסק - בבא סאלי',169],'056':['ברכת העסק - הרב יורם אברג׳ל',169]};
var catalog={},cart=[];
try{cart=JSON.parse(localStorage.getItem('mmd-cart')||'[]')}catch(e){cart=[]}
function promoActive(){var d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return k<=CFG.promoEnd}
function disc(p){return promoActive()?Math.round(p*.9):p}
function money(n){return '₪'+Number(n).toLocaleString('he-IL')}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function save(){try{localStorage.setItem('mmd-cart',JSON.stringify(cart))}catch(e){}renderBtn()}
function count(){return cart.reduce(function(s,i){return s+i.qty},0)}
function totals(method){var list=cart.reduce(function(s,i){return s+i.price*i.qty},0),items=cart.reduce(function(s,i){return s+disc(i.price)*i.qty},0),del=method==='pickup'?0:(items>=CFG.free?0:CFG.fee);return{list:list,items:items,discount:list-items,delivery:del,total:items+del}}
var btn,overlay,drawer,catDrawer,method='delivery';
function renderBtn(){if(btn)btn.innerHTML='<span class="mmd-cart-full">סל הקניות</span><span class="mmd-cart-short">סל</span> <b>'+count()+'</b>'}
function openDrawer(){renderDrawer();overlay.classList.add('open');drawer.classList.add('open')}
function closeDrawer(){overlay.classList.remove('open');drawer.classList.remove('open');if(catDrawer)catDrawer.classList.remove('open')}
function openCat(){overlay.classList.add('open');catDrawer.classList.add('open')}
function summaryHtml(){var t=totals(method),rem=Math.max(0,CFG.free-t.items);
 return '<div class="mmd-progress"><i style="width:'+Math.min(100,t.items/CFG.free*100)+'%"></i></div>'+
 (rem>0?'<p>עוד '+money(rem)+' אחרי הנחה ומשלוח חינם</p>':'<p><strong>מגיע לכם משלוח חינם</strong></p>')+
 '<div class="mmd-totals">'+(promoActive()?'<div>סה״כ לפני הנחה: '+money(t.list)+'</div><div>הנחה 10% עד '+CFG.promoLabel+': -'+money(t.discount)+'</div>':'')+
 '<div>סה״כ פריטים: '+money(t.items)+'</div><div>משלוח: '+(method==='pickup'?'איסוף עצמי':t.delivery===0?'חינם':money(t.delivery))+'</div><div class="grand">סה״כ לתשלום: '+money(t.total)+'</div></div>'}
function renderDrawer(){
 var items=cart.length?cart.map(function(i,idx){return '<div class="mmd-item">'+(i.img?'<img src="'+esc(i.img)+'" alt="">':'')+'<div><strong>'+esc(i.name)+'</strong><small>מק״ט '+esc(i.sku)+' · גוון '+esc(i.shade)+'</small>'+(i.dedication?'<small>הקדשה: '+esc(i.dedication)+'</small>':'')+'<small>'+money(disc(i.price))+' ליחידה'+(promoActive()?' <s>'+money(i.price)+'</s>':'')+'</small><span class="mmd-qty"><button data-dec="'+idx+'" aria-label="הפחתה">−</button> '+i.qty+' <button data-inc="'+idx+'" aria-label="הוספה">+</button></span> <button class="mmd-remove" data-del="'+idx+'">הסרה</button></div><strong>'+money(disc(i.price)*i.qty)+'</strong></div>'}).join(''):'<p>הסל ריק. בחרו דגם וגוון והוסיפו לסל.</p>';
 drawer.innerHTML='<button class="mmd-close" id="mmd-close" aria-label="סגירה">×</button><h2>סל הקניות</h2>'+items+(cart.length?summaryHtml()+'<button class="mmd-main-btn" id="mmd-checkout">מעבר להזמנה ומילוי פרטים</button>':'');
 drawer.querySelector('#mmd-close').onclick=closeDrawer;
 drawer.querySelectorAll('[data-inc]').forEach(function(b){b.onclick=function(){cart[+b.dataset.inc].qty=Math.min(99,cart[+b.dataset.inc].qty+1);save();renderDrawer()}});
 drawer.querySelectorAll('[data-dec]').forEach(function(b){b.onclick=function(){var i=+b.dataset.dec;cart[i].qty--;if(cart[i].qty<1)cart.splice(i,1);save();renderDrawer()}});
 drawer.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){cart.splice(+b.dataset.del,1);save();renderDrawer()}});
 var co=drawer.querySelector('#mmd-checkout');if(co)co.onclick=renderCheckout;
}
function field(id,label,attrs){return '<label for="mmd-'+id+'">'+label+'</label><input id="mmd-'+id+'" '+(attrs||'')+'>'}
function renderCheckout(){
 drawer.innerHTML='<button class="mmd-close" id="mmd-close" aria-label="סגירה">×</button><h2>פרטי הזמנה</h2>'+
 field('name','שם מלא *','autocomplete="name"')+field('phone','טלפון נייד *','inputmode="tel" autocomplete="tel" placeholder="050-0000000"')+
 '<label>אופן קבלה</label><div class="mmd-methods"><button type="button" id="mmd-delivery" aria-pressed="'+(method==='delivery')+'">משלוח עד הבית · '+money(CFG.fee)+'<br><small>חינם מעל '+money(CFG.free)+' אחרי הנחה</small></button><button type="button" id="mmd-pickup" aria-pressed="'+(method==='pickup')+'">איסוף עצמי<br><small>מיושיביה, בתיאום</small></button></div>'+
 '<div id="mmd-address" '+(method==='pickup'?'hidden':'')+'>'+field('city','עיר *','autocomplete="address-level2"')+field('street','רחוב *','autocomplete="street-address"')+field('house','מספר בית *')+field('apt','דירה')+field('courier','הערות לשליח')+'</div>'+
 '<label for="mmd-notes">הערות להזמנה</label><textarea id="mmd-notes" rows="2"></textarea>'+
 '<label class="mmd-terms"><input type="checkbox" id="mmd-terms"><span>אני מאשר/ת את <a href="/item/order-terms.html" target="_blank">תנאי ההזמנה</a>. ההזמנה אינה מחייבת עד אישור סופי בוואטסאפ, והתשלום ב־bit אחרי האישור. אין תשלום באתר. זמן הכנה עד 5 ימים מהאישור הסופי.</span></label>'+
 '<div id="mmd-sum">'+summaryHtml()+'</div><p class="mmd-error" id="mmd-err" role="alert"></p>'+
 '<button class="mmd-wa" id="mmd-send">שליחת הזמנה בוואטסאפ · '+money(totals(method).total)+'</button><button class="mmd-main-btn" id="mmd-back">חזרה לסל</button>';
 drawer.querySelector('#mmd-close').onclick=closeDrawer;
 drawer.querySelector('#mmd-back').onclick=renderDrawer;
 function setMethod(m){method=m;renderCheckoutKeep()}
 function renderCheckoutKeep(){var vals={};['name','phone','city','street','house','apt','courier','notes'].forEach(function(id){var el=drawer.querySelector('#mmd-'+id);if(el)vals[id]=el.value});var terms=drawer.querySelector('#mmd-terms').checked;renderCheckout();Object.keys(vals).forEach(function(id){var el=drawer.querySelector('#mmd-'+id);if(el)el.value=vals[id]});drawer.querySelector('#mmd-terms').checked=terms}
 drawer.querySelector('#mmd-delivery').onclick=function(){setMethod('delivery')};
 drawer.querySelector('#mmd-pickup').onclick=function(){setMethod('pickup')};
 drawer.querySelector('#mmd-send').onclick=sendOrder;
}
function val(id){var el=drawer.querySelector('#mmd-'+id);return el?el.value.trim():''}
function sendOrder(){
 var err=drawer.querySelector('#mmd-err'),name=val('name'),phone=val('phone').replace(/[^\d+]/g,'');
 if(phone.indexOf('+972')===0)phone='0'+phone.slice(4);else if(phone.indexOf('972')===0&&phone.length===12)phone='0'+phone.slice(3);
 if(name.length<2)return err.textContent='יש למלא שם מלא';
 if(!/^05\d{8}$/.test(phone)&&!/^0[23489]\d{7}$/.test(phone))return err.textContent='יש למלא טלפון ישראלי תקין';
 if(method==='delivery'&&(!val('city')||!val('street')||!val('house')))return err.textContent='יש למלא עיר, רחוב ומספר בית למשלוח';
 if(!drawer.querySelector('#mmd-terms').checked)return err.textContent='יש לאשר את תנאי ההזמנה';
 var t=totals(method),id='MMD-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+(Math.floor(Math.random()*9000)+1000);
 var L=['שלום ממדאיקה,','אשמח לתאם הזמנה מהאתר:','','*פרטי המזמין:*','שם: '+name,'טלפון: '+phone,'אופן קבלה: '+(method==='pickup'?'איסוף עצמי מיושיביה':'משלוח עד הבית')];
 if(method==='delivery'){L.push('*כתובת למשלוח:*','עיר: '+val('city'),'רחוב: '+val('street'),'מספר בית: '+val('house'));if(val('apt'))L.push('דירה: '+val('apt'));if(val('courier'))L.push('הערות לשליח: '+val('courier'))}
 L.push('','*פירוט ההזמנה:*');
 cart.forEach(function(i,n){L.push((n+1)+'. *'+i.name+'*','מק״ט: '+i.sku,'גוון: '+i.shade,'כמות: '+i.qty+' יח׳','מחיר ליחידה: '+money(disc(i.price))+(promoActive()?' (במקום '+money(i.price)+', אחרי 10% הנחה)':''),'סה״כ שורה: '+money(disc(i.price)*i.qty));if(i.dedication)L.push('הקדשה: '+i.dedication)});
 L.push('','*סיכום:*');
 if(promoActive())L.push('הטבת אתר פעילה: 10% הנחה על כל האתר עד '+CFG.promoLabel+' (המחירים מחושבים לאחר הנחה)','סה״כ לפני הנחה: '+money(t.list),'הנחה: -'+money(t.discount));
 L.push('סה״כ פריטים: '+money(t.items),'משלוח: '+(method==='pickup'?money(0)+' (איסוף עצמי)':t.delivery===0?'חינם':money(t.delivery)),'*סה״כ לתשלום: '+money(t.total)+'*');
 if(val('notes'))L.push('','הערות להזמנה: '+val('notes'));
 L.push('','ידוע לי שההזמנה אינה מחייבת עד אישור סופי בוואטסאפ, והתשלום ב־bit אחרי האישור.','אשמח לאישור ההזמנה וקבלת פרטים לתשלום.','תודה רבה!','מזהה הזמנה: '+id);
 try{gtag('event','whatsapp_click',{value:t.total,currency:'ILS',order_id:id})}catch(e){}
 recordOrder({id:id,name:name,phone:phone,method:method,city:val('city'),street:val('street'),house:val('house'),apt:val('apt'),courier:val('courier'),notes:val('notes'),items:cart.map(function(i){return{sku:i.sku,name:i.name,shade:i.shade,qty:i.qty,price:disc(i.price),dedication:i.dedication||''}}),list:t.list,discount:t.discount,itemsTotal:t.items,delivery:t.delivery,total:t.total});
 window.open('https://wa.me/'+CFG.phone+'?text='+encodeURIComponent(L.join('\n')),'_blank');
}
function recordOrder(o){
 /* Record in the orders sheet (Apps Script endpoint) before WhatsApp.
    Until the endpoint is deployed, queue locally so nothing is lost. */
 try{
  if(CFG.orderEndpoint){
   fetch(CFG.orderEndpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),keepalive:true}).catch(function(){queueOrder(o)});
  }else queueOrder(o);
 }catch(e){queueOrder(o)}
}
function queueOrder(o){try{var q=JSON.parse(localStorage.getItem('mmd-orders-queue')||'[]');q.push(o);localStorage.setItem('mmd-orders-queue',JSON.stringify(q))}catch(e){}}
function currentId(){var q=new URLSearchParams(location.search);if(q.get('item'))return q.get('item');var m=location.pathname.match(/\/item\/([^/.]+)\.html/);return m?m[1]:null}
function productInfo(id){if(id==='030')return{name:'בית נר שבת · מחורץ',price:100,img:''};var p=catalog[id];if(p&&p.priceIls)return{name:p.fullName||p.name,price:p.priceIls,img:p.images&&p.images[p.coverColor||'cream']?p.images[p.coverColor||'cream'].small:''};if(FALLBACK[id])return{name:FALLBACK[id][0],price:FALLBACK[id][1],img:''};
 /* catalog.json has no price for many products (e.g. netilot): read price+name from the page itself */
 var priceEl=document.querySelector('.product-price strong'),m=priceEl?priceEl.textContent.replace(/[^0-9]/g,''):'';
 var titleEl=document.querySelector('#product-title');
 var name=titleEl?(titleEl.childNodes[0]?titleEl.childNodes[0].textContent.trim():titleEl.textContent.trim()):(p?(p.fullName||p.name):id);
 if(m)return{name:name,price:parseInt(m,10),img:''};
 /* prices for older products live in the page JSON-LD ItemList */
 try{var scripts=document.querySelectorAll('script[type="application/ld+json"]');
  for(var i=0;i<scripts.length;i++){var d=JSON.parse(scripts[i].textContent);var list=d.itemListElement||[];
   for(var j=0;j<list.length;j++){var it=list[j].item||list[j];var url=it.offers&&it.offers.url||it.url||'';
    if(url.indexOf('item='+id)>=0&&it.offers&&it.offers.price)return{name:it.name||name,price:it.offers.price,img:''}}}}
 catch(e){}
 return null}
function injectAdd(){
 var link=document.querySelector('#order-link');if(!link)return;if(document.querySelector('.mmd-add')){link.style.display='none';var c0=document.querySelector('#order-caption');if(c0)c0.style.display='none';return}
 var id=currentId();if(!id)return;var info=productInfo(id);if(!info)return;
 var wrap=document.createElement('div');wrap.className='mmd-add';
 wrap.innerHTML='<span class="mmd-qty"><button type="button" id="mmd-minus" aria-label="הפחתת כמות">−</button><strong id="mmd-qty">1</strong><button type="button" id="mmd-plus" aria-label="הוספת כמות">+</button></span><button type="button" class="mmd-add-btn" id="mmd-add-btn">הוספה לסל · '+money(disc(info.price))+(promoActive()?' <s>'+money(info.price)+'</s>':'')+'</button>';
 link.closest('.product-order').insertBefore(wrap,link);
 link.style.display='none';
 var pe=document.querySelector('.product-price strong');if(pe&&!/[0-9]/.test(pe.textContent))pe.textContent=money(info.price);var cap=document.querySelector('#order-caption');if(cap)cap.style.display='none';
 var qty=1;wrap.querySelector('#mmd-plus').onclick=function(){qty=Math.min(99,qty+1);wrap.querySelector('#mmd-qty').textContent=qty};
 wrap.querySelector('#mmd-minus').onclick=function(){qty=Math.max(1,qty-1);wrap.querySelector('#mmd-qty').textContent=qty};
 wrap.querySelector('#mmd-add-btn').onclick=function(){
  var radio=document.querySelector('input[name="product-color"]:checked');
  var color=radio?radio.value:new URLSearchParams(location.search).get('color');
  if(!color||!COLORS[color]){var e=document.querySelector('#selection-error');if(e)e.hidden=false;var f=document.querySelector('#color-fieldset');if(f){f.scrollIntoView({block:'center',behavior:'smooth'});var first=f.querySelector('input');if(first)first.focus()}return}
  var ded=document.querySelector('#dedication-input'),dedication=ded?ded.value.trim():'';
  var imgEl=document.querySelector('#product-image');
  var ex=cart.find(function(i){return i.sku===id&&i.shade===COLORS[color]&&(i.dedication||'')===dedication});
  if(ex)ex.qty=Math.min(99,ex.qty+qty);else cart.push({sku:id,name:info.name,price:info.price,shade:COLORS[color],qty:qty,dedication:dedication,img:imgEl?imgEl.src:info.img});
  save();openDrawer();
 };
}
function init(){
 var header=document.querySelector('.site-header');
 if(promoActive()){var bar=document.createElement('div');bar.className='mmd-promo';bar.textContent='10% הנחה על כל האתר עד '+CFG.promoLabel+' · משלוח '+money(CFG.fee)+' · משלוח חינם מעל '+money(CFG.free)+' אחרי הנחה';if(header)document.body.insertBefore(bar,header);else document.body.insertBefore(bar,document.body.firstChild)}
 btn=document.createElement('button');btn.type='button';btn.className='mmd-cart-btn';btn.setAttribute('aria-label','פתיחת סל הקניות');btn.onclick=openDrawer;renderBtn();
 overlay=document.createElement('div');overlay.className='mmd-overlay';overlay.onclick=closeDrawer;document.body.appendChild(overlay);
 drawer=document.createElement('aside');drawer.className='mmd-drawer';drawer.setAttribute('aria-label','סל הקניות');document.body.appendChild(drawer);
 catDrawer=document.createElement('aside');catDrawer.className='mmd-cat-drawer';catDrawer.setAttribute('aria-label','קטגוריות');
 catDrawer.innerHTML='<button type="button" class="mmd-close" aria-label="סגירת קטגוריות">×</button><h2>קטגוריות</h2>';
 catDrawer.querySelector('.mmd-close').onclick=closeDrawer;
 document.body.appendChild(catDrawer);
 if(header){
  header.classList.add('mmd-header');
  var menuBtn=document.createElement('button');menuBtn.type='button';menuBtn.className='mmd-menu-btn';menuBtn.setAttribute('aria-label','פתיחת קטגוריות');
  menuBtn.innerHTML='<span class="mmd-burger" aria-hidden="true"><i></i><i></i><i></i></span><span class="mmd-menu-label">קטגוריות</span>';
  menuBtn.onclick=openCat;
  header.insertBefore(menuBtn,header.firstChild);
  var nav=header.querySelector('.main-nav')||header.querySelector('nav');
  if(nav){nav.classList.add('mmd-cat-nav');catDrawer.appendChild(nav);nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',closeDrawer)})}
  var actions=document.createElement('div');actions.className='mmd-header-actions';
  var phone=document.createElement('a');phone.className='mmd-phone-btn';phone.href='tel:+972534303573';phone.setAttribute('aria-label','חיוג לממדאיקה 053-430-3573');
  phone.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.6 3.5h3l1.5 4.5-2 1.7a12.5 12.5 0 0 0 5.2 5.2l1.7-2 4.5 1.5v3c0 .8-.7 1.5-1.5 1.4C10.7 18.2 5.8 13.3 5.2 5c-.1-.8.6-1.5 1.4-1.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  actions.appendChild(phone);actions.appendChild(btn);header.appendChild(actions);
 }else{document.body.appendChild(btn)}
 document.addEventListener('keydown',function(e){if(e.key==='Escape')closeDrawer()});
 fetch('/catalog.json').then(function(r){return r.json()}).then(function(items){items.forEach(function(p){catalog[p.id]=p});injectAdd()}).catch(function(){injectAdd()});
 /* Global rule for every product, however the page was reached: the SPA
    re-renders the product view on catalog->product navigation, so watch for
    a fresh order link and always replace it with add-to-cart. WhatsApp is
    checkout-only. Cheap guard: no work while the add button exists. */
 var pending=false;
 function scheduleInject(){if(pending)return;pending=true;setTimeout(function(){pending=false;injectAdd()},60)}
 new MutationObserver(function(){if(document.querySelector('#order-link')&&!document.querySelector('.mmd-add'))scheduleInject()}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('click',scheduleInject,true);
 window.addEventListener('popstate',scheduleInject);
 scheduleInject();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
