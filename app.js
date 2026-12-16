'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const scenes = [
  ['coast','해안 직선','산과 바다가 펼쳐진 서킷의 27번 차량'],
  ['grid','그랜드스탠드','관중석 앞의 27번 차량'],
  ['storm','우천 주행','젖은 노면에 비친 27번 차량']
];
let slide=0;
function selectScene(delta){
  slide=(slide+delta+scenes.length)%scenes.length;
  const [name,caption,alt]=scenes[slide];
  $('#photo').src='assets/'+name+'.jpg';
  $('#photo').alt=alt;
  $('#index').textContent='0'+(slide+1);
  $('.rail i').style.transform='translateX('+100*slide+'%)';
  $('#scene-name').textContent=caption;
}
$('#prev').onclick=()=>selectScene(-1);
$('#next').onclick=()=>selectScene(1);
const viewer=$('#viewer');
function showMedia(title,node){
  $('#caption').textContent=title;
  $('#media').replaceChildren(node);
  viewer.showModal();
}
$('#play').onclick=()=>{
  const v=document.createElement('video');
  v.controls=true;v.playsInline=true;v.muted=true;
  v.src='assets/drive.mp4';
  showMedia('Formula Apex · 30초 주행 영상 (무음)',v);
  v.play().catch(()=>{});
};
let activeShot=-1;
function showShot(i){
  const cards=all('.shot');
  activeShot=(i+cards.length)%cards.length;
  const card=cards[activeShot];
  const img=card.querySelector('img').cloneNode();
  img.loading='eager';
  showMedia(card.getAttribute('aria-label').replace(' 크게 보기','')+'  ·  '+(activeShot+1)+' / '+cards.length,img);
}
all('.shot').forEach((button,i)=>button.onclick=()=>showShot(i));
viewer.addEventListener('keydown',event=>{
  if(!viewer.querySelector('img'))return;
  if(event.key==='ArrowLeft')showShot(activeShot-1);
  if(event.key==='ArrowRight')showShot(activeShot+1);
});
$('#close').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
viewer.addEventListener('close',()=>{
  viewer.querySelector('video')?.pause();
  $('#media').replaceChildren();
});
for(const [id,key] of [['keyboard','k'],['pad','p']]){
  $('#'+id).onclick=()=>{
    all('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.id===id)));
    all('kbd[data-k]').forEach(k=>k.textContent=k.dataset[key]);
  };
}

// Session counts are separate for the lifetime total and each KST day.
const namespace='cybereun-formula-apex-9027';
const labels=['all','today','downloads'];
const counts=new Map();
const seen=new Set();
const failed=new Set();
const busy=new Set();
const koreaDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function dailyKey(){return 'kst-'+koreaDate()}
function readFlag(key){try{return sessionStorage.getItem(namespace+':'+key)==='1'}catch{return seen.has(key)}}
function mark(key){
  seen.add(key);
  try{sessionStorage.setItem(namespace+':'+key,'1')}catch{}
}
function paint(key,value){
  counts.set(key,Math.max(counts.get(key)??0,value));
  const label=key===dailyKey()?'today':key;
  if(!labels.includes(label))return;
  all('[data-count="'+label+'"]').forEach(el=>el.textContent=counts.get(key).toLocaleString('ko-KR'));
}
function notice(){
  $('#network').textContent=failed.size?'일부 집계가 지연되고 있습니다.':'';
}
async function callCounter(key,hit){
  const action=hit?'hit':'get';
  const res=await fetch('https://abacus.jasoncameron.dev/'+action+'/'+namespace+'/'+key,
    {cache:'no-store',keepalive:true,referrerPolicy:'no-referrer',credentials:'omit'});
  if(!hit&&res.status===404)return 0;
  if(!res.ok)throw Error('count unavailable');
  const data=await res.json();
  if(!Number.isSafeInteger(data.value)||data.value<0)throw Error('invalid response');
  return data.value;
}
async function refresh(key){
  if(busy.has(key))return;
  busy.add(key);
  const inc=key!=='downloads'&&!readFlag(key);
  if(inc)mark(key);
  try{
    paint(key,await callCounter(key,inc));
    failed.delete(key);
  }catch{failed.add(key)}
  finally{busy.delete(key);notice()}
}
function refreshAll(){
  if(document.hidden)return;
  const day=dailyKey();
  if(!counts.has(day))all('[data-count=today]').forEach(el=>el.textContent='—');
  for(const key of [...failed])if(key.startsWith('kst-')&&key!==day)failed.delete(key);
  for(const key of ['all',day,'downloads'])refresh(key);
}
function downloadClick(event){
  if(event.type==='auxclick'&&event.button!==1)return;
  paint('downloads',(counts.get('downloads')||0)+1);
  callCounter('downloads',true).then(val=>{
    paint('downloads',val);
    failed.delete('downloads');notice();
  }).catch(()=>{failed.add('downloads');notice()});
}
all('[data-download]').forEach(a=>{
  a.addEventListener('click',downloadClick);
  a.addEventListener('auxclick',downloadClick);
});
refreshAll();
setInterval(refreshAll,60000);
document.addEventListener('visibilitychange',refreshAll);

