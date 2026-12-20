import {COLORS,buildWhatsAppUrl,cleanDedication} from './catalog-model.js?v=marble-31';
export function setupGift(doc,loc,hist,nav,items){
 const item=items.find(i=>i.id==='SET_NEW_HOME'&&i.published);
 if(!item)return;
 const $=s=>doc.querySelector(s), form=$('#gift-form'), note=$('#gift-dedication'), link=$('#gift-order-link');
 const supported=c=>COLORS.some(x=>x.id===c)&&item.images[c];
 const pick=()=>form.querySelector('input[name="gift-color"]:checked')?.value||'cream';
 const update=()=>{
  const color=pick();if(!supported(color))return;
  const name=COLORS.find(c=>c.id===color).name;
  for(const [selector,viewId,label] of [['#gift-cup','netala','נטלת גלים'],['#gift-box','charity','קופת צדקה']]){
   const el=$(selector),img=item.views.find(v=>v.id===viewId).images[color];
   el.src=img.small;el.srcset=img.small+' 480w, '+img.large+' 1200w'; el.sizes='(max-width: 760px) 45vw, 25vw'; el.alt='הדמיית '+label+' בגוון '+name;
  }
  link.href=buildWhatsAppUrl(item,color,loc.origin,cleanDedication(note.value));
  link.target='_blank';link.rel='noopener noreferrer';
 };
 const requested=new URL(loc.href).searchParams.get('color');
 if(supported(requested))for(const radio of form.querySelectorAll('input[name="gift-color"]'))radio.checked=radio.value===requested;
 form.addEventListener('change',e=>{if(e.target.name!=='gift-color')return;update();const u=new URL(loc.href);u.searchParams.set('color',pick());hist.replaceState(null,'',u)});
 form.addEventListener('submit',e=>e.preventDefault());note.addEventListener('input',update);update();
 const share=$('#gift-share');if(nav.share||nav.clipboard?.writeText){
  share.hidden=false;share.addEventListener('click',async()=>{
   try{const u=new URL('/housewarming',loc.origin);u.searchParams.set('color',pick());
    if(nav.share)await nav.share({title:'מארז לחנוכת בית | ממדאיקה',url:u.href});
    else{await nav.clipboard.writeText(u.href);$('#gift-share-status').textContent=' הקישור הועתק';}
   }catch(e){if(e?.name!=='AbortError')$('#gift-share-status').textContent=' אפשר להעתיק את כתובת העמוד משורת הכתובת.';}
  });
 }
}
if(typeof document!=='undefined'&&document.getElementById('gift-form')){
 fetch('/catalog.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(items=>setupGift(document,location,history,navigator,items)).catch(()=>{
  const link=document.getElementById('gift-order-link');link.textContent='לבחירת צבע ולקבלת הצעה';
 });
}