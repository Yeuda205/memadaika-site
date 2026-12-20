export const PHONE='972534303573';
export const COLORS=[{id:'gray',name:'אפור'},{id:'white',name:'לבן'},{id:'black',name:'שחור'},{id:'cream',name:'שמנת'},{id:'marble-white',name:'שיש לבן',finish:true},{id:'marble-granite',name:'גרניט בהיר',finish:true}];
export function productColors(item){return COLORS.filter(c=>item.images?.[c.id]);}
export const CATEGORIES=[{id:'all',name:'הכל'},{id:'set',name:'סטים'},{id:'netilah',name:'נטלות'},{id:'waves',name:'נטלות גלים'},{id:'bank',name:'קופות צדקה'},{id:'candle',name:'נרות'},{id:'plaque',name:'לוחות ברכה'},{id:'tray',name:'מגשים'},{id:'stand',name:'מעמדים'}];
export const CATEGORY_SINGULAR={set:'סטים',netilah:'נטלה',bank:'קופת צדקה',candle:'מתקן לנר',plaque:'לוח ברכה',tray:'מגש',stand:'מעמד'};
export const OCCASIONS=[{id:'all',name:'כל הרגעים'},{id:'shabbat',name:'לכבוד שבת'},{id:'appreciation',name:'לאשת חיל'},{id:'gratitude',name:'לתודה והערכה'},{id:'rachel',name:'רחל אימנו'},{id:'heritage',name:'דיוקני רבנים'},{id:'gift',name:'מתנה לבית'},{id:'housewarming',name:'לחנוכת בית'}];
// Accept common full/defective Hebrew spellings while preserving display text.
export function normalize(text){return String(text).normalize('NFKD').replace(/[\u0591-\u05C7]/g,'').replace(/אימנו/g,'אמנו').replace(/ידיים/g,'ידים').replace(/[—–־\-.,״"׳']/g,' ').replace(/\s+/g,' ').trim().toLowerCase();}
export function filterItems(items,category='all',query='',occasion='all'){
  const words=normalize(query).split(' ').filter(Boolean);
  return items.filter(i=>i.published&&(category==='all'||(category==='waves'?i.collection==='waves':i.category===category))&&(occasion==='all'||i.occasion?.includes(occasion))&&words.every(w=>w==='גלים'?i.collection==='waves':normalize([i.id,i.name,i.fullName,i.style,i.tagline||'',i.description,CATEGORY_SINGULAR[i.category],CATEGORIES.find(c=>c.id===i.category)?.name,...(i.keywords||[])].join(' ')).includes(w)));
}
export function readCatalogFilters(search){
  const p=new URLSearchParams(search);
  return {category:CATEGORIES.some(c=>c.id===p.get('category'))?p.get('category'):'all',query:(p.get('q')||'').slice(0,100),occasion:OCCASIONS.some(o=>o.id===p.get('occasion'))?p.get('occasion'):'all'};
}
export function readSelection(items,search){
  const p=new URLSearchParams(search),item=items.find(i=>i.id===p.get('item')&&i.published)||null;
  const color=item&&COLORS.some(c=>c.id===p.get('color'))&&item.images[p.get('color')]?p.get('color'):null;
  return {item,color,requested:!!p.get('item')};
}
export function itemUrl(item,color,origin){
  const u=new URL('/',origin);u.searchParams.set('item',item.id);
  if(color&&COLORS.some(c=>c.id===color)&&item.images[color])u.searchParams.set('color',color);
  return u.href;
}
export const DEDICATION_LIMIT=24;
export function cleanDedication(value){
  return String(value??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,DEDICATION_LIMIT);
}
export function buildWhatsAppUrl(item,color,origin,dedication=''){
  const c=COLORS.find(c=>c.id===color);
  if(!item?.published||!c||!item.images[color])throw new Error('A published model and explicit valid color are required');
  const contents=item.category==='set'?`תכולת הסט:\n${item.included.map(line=>`• ${line}`).join('\n')}\n`:'';
  const note=['018','SET_NEW_HOME'].includes(item.id)?cleanDedication(dedication):'';
  const dedicationLine=note?`כיתוב מבוקש על קופת הצדקה: ${note}\n`:'';
  const text=`שלום ממדאיקה, אשמח לקבל הצעת מחיר:\nדגם: ${item.fullName}\nקוד דגם: ${item.id}\n${c.finish?'גימור: '+c.name:'צבע: '+c.name}\n${dedicationLine}${contents}${itemUrl(item,color,origin)}`;
  const u=new URL(`https://wa.me/${PHONE}`);u.searchParams.set('text',text);return u.href;
}
