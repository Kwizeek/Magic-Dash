import {spells,schools,colors,book,describe,seconds,castSpell,fresh} from './spells.mjs'
const $=id=>document.getElementById(id),video=document.querySelector('video')
import {gestures,symbols,hints,initial,detect,gate} from './gestures.mjs'
let deck=[...initial],selected=deck[0],ready=0,lastWait=0,training=false,legacy=false
let socket,me,target,players=[],winner,stream,model,loading
const effects=[]
try{
 const saved=JSON.parse(localStorage.getItem('magic-deck'))
 if(Array.isArray(saved)&&[3,13].includes(saved.length)&&new Set(saved).size===saved.length&&saved.every(id=>book.has(id))){
  deck=[...new Set([...saved,...initial,...book.keys()])].slice(0,13)
 }
}catch{}
for(let i=0;i<155;i++){
 const star=document.createElement('i')
 const size=1+Math.random()*1.8
 star.style.cssText='width:'+size+'px;height:'+size+'px;left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;opacity:'+Math.random()*.65
 $('stars').append(star)
}
function icon(s){
 const tone=colors[s.school]
 if(s.index!=null){
  return '<span class="icon" style="--tone:'+tone+';--image:url(./atlas.png);--pos:'+(s.form*100/9)+'% '+s.school*100/9+'%"></span>'
 }
 const path={
  fire:'M47 8 Q76 28 66 52 L78 37 Q96 72 53 91 Q69 72 49 51 Q50 64 38 73 L41 90 Q3 71 27 36 L29 52 Q50 37 47 8Z',
  ice:'M50 6V94 M12 28L88 72 M12 72L88 28 M36 16L50 30L64 16 M36 84L50 70L64 84 M14 44L32 40L28 20 M86 56L68 60L72 80 M14 56L32 60L28 80 M86 44L68 40L72 20',
  guard:'M50 10Q67 22 84 22 Q85 72 50 90Q15 72 16 22Q33 22 50 10Z M50 28L62 49L50 70L38 49Z'
 }[s.id]
 return '<span class="icon" style="--tone:'+tone+';background:radial-gradient('+tone+'55,#0c0718 72%)"><svg viewBox="0 0 100 100" style="filter:drop-shadow(0 0 5px '+tone+')"><path stroke-linejoin="round" stroke-width="4" stroke="'+tone+'" fill="'+(s.id==='ice'?'none':tone+'80')+'" d="'+path+'"/></svg></span>'
}
$('more').onclick=()=>{
 const open=$('deck').classList.toggle('expanded')
 $('more').textContent=open?'Свернуть жесты ↑':'Ещё 10 жестов ↓'
 $('more').setAttribute('aria-expanded',String(open))
}
function drawDeck(){
 $('deck').innerHTML=deck.map((id,i)=>{
  const s=book.get(id)
  return '<button class="card" style="--tone:'+colors[s.school]+'" title="'+hints[i]+' · '+describe(s)+' · '+seconds(s.cd)+'">'+icon(s)+'<span><small>'+ (i<3?i+1:symbols[i])+'　'+gestures[i]+'</small><strong>'+s.name+'</strong><span class="meta">'+schools[s.school]+'　·　'+seconds(s.cd)+'</span></span><time></time></button>'
 }).join('')
 Array.from($('deck').children).forEach((btn,i)=>btn.onclick=()=>me==null?openLibrary(i):use(i))
}
drawDeck()
$('signs').innerHTML=gestures.map((g,i)=>'<div><b>'+symbols[i]+' '+g+'</b> · '+hints[i]+'</div>').join('')
schools.forEach((name,i)=>$('school').add(new Option(name,i)))
function detail(){
 const s=book.get(selected)
 $('detail').style.setProperty('--tone',colors[s.school])
 $('detail').innerHTML=icon(s)+'<small>'+schools[s.school]+'　·　'+seconds(s.cd)+'</small><h3>'+s.name+'</h3><p>'+describe(s)+'</p>'
 $('assign').innerHTML=deck.map((id,i)=>'<button title="'+hints[i]+'" class="'+(selected===id?'on':'')+'">'+'<span>'+symbols[i]+' '+gestures[i]+'</span><small>'+book.get(id).name+'</small></button>').join('')
 Array.from($('assign').children).forEach((btn,i)=>btn.onclick=()=>{
  const prev=deck.indexOf(selected)
  if(prev>=0)deck[prev]=deck[i]
  deck[i]=selected
  try{localStorage.setItem('magic-deck',JSON.stringify(deck))}catch{}
  drawDeck()
  $('library').close()
 })
}
function list(){
 const q=$('search').value.toLowerCase().trim().replaceAll('ё','е')
 const hits=spells.filter(s=>($('school').value===''||+$('school').value===s.school)&&
  (s.name+' '+schools[s.school]+' '+describe(s)).toLowerCase().replaceAll('ё','е').includes(q))
 $('total').textContent=hits.length+' / '+spells.length
 $('list').innerHTML=hits.map(s=>'<button class="tile" data-id="'+s.id+'" aria-pressed="'+(selected===s.id)+'">'+icon(s)+s.name+(deck.includes(s.id)?'<em>'+(deck.indexOf(s.id)+1)+'</em>':'')+'</button>').join('')||'Ничего не найдено'
 $('list').scrollTop=0
 if(hits.length&&!hits.some(s=>s.id===selected))choose(hits[0].id)
 $('detail').parentElement.hidden=!hits.length
}
function choose(id){
 selected=id
 for(const card of $('list').children)card.setAttribute('aria-pressed',card.dataset.id===id)
 detail()
}
$('list').onclick=e=>{const tile=e.target.closest('.tile');if(tile)choose(tile.dataset.id)}
$('search').oninput=$('school').onchange=list
function openLibrary(i=0){
 if(legacy)return
 selected=deck[i]
 $('search').value=$('school').value=''
 list();detail();$('library').showModal()
 $('assign').children[i].scrollIntoView({block:'nearest'})
 $('list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
$('openBook').onclick=$('change').onclick=()=>openLibrary()
$('help').onclick=()=>$('guide').showModal()
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
const slots=Array.from({length:4},(_,id)=>{
 const el=document.createElement('button')
 el.innerHTML='<span></span><img alt=""><b></b>'
 $('grid').insertBefore(el,$('fx'))
 el.onclick=()=>{if(enemy(id)){target=id;render()}}
 return el
})
const enemy=id=>players.some(p=>p.id===id&&id!==me&&p.hp)
function clearFrame(el){
 const img=el.querySelector('img')
 if(img.src)URL.revokeObjectURL(img.src)
 img.removeAttribute('src')
}
function frame(id,blob){
 const el=slots[id]
 if(!el)return
 clearFrame(el)
 el.querySelector('img').src=URL.createObjectURL(blob)
 el.time=Date.now()
}
setInterval(()=>slots.forEach(el=>{if(Date.now()-el.time>1500)clearFrame(el)}),500)
function render(){
 if(!enemy(target))target=players.find(p=>enemy(p.id))?.id
 slots.forEach((el,id)=>{
  const p=players.find(x=>x.id===id)
  el.className=[id===me?'mine':'',id===target?'target':'',p&&!p.hp?'out':''].join(' ')
  el.firstChild.textContent=p?(training&&id===1?'✦  Соперник':'Камера выключена'):'◇  Свободно'
  if(!p)clearFrame(el)
  el.lastChild.hidden=!p
  if(p)el.lastChild.innerHTML=(id===me?'Вы':(id===target?'◎ ':'')+'Игрок '+(id+1))+'　'+p.hp+' HP '+(p.shield?' ◇ '+p.shield:'')+(p.boost?' ✦ +'+p.boost:'')+'<i style="width:'+p.hp+'%"></i>'
 })
 $('reset').hidden=winner==null&&!training
 $('info').textContent=winner!=null?(winner===me?'Победа!':'Победил игрок '+(winner+1)):!players.find(p=>p.id===me)?.hp?'Вы выбыли':players.length<2?'Ждём соперника…':'Цель · Игрок '+(target+1)
}
function enterRoom(id,code){
 me=id
 $('lobby').hidden=true
 $('battle').hidden=false
 $('room').textContent=code
 $('invite').hidden=training
 if(training)$('roomLabel').textContent='Тренировка'
 $('tip').textContent=legacy?'Старый сервер · доступны только 3 базовых заклинания. Обновите сервер.':'Нажми карту или клавишу 1, 2, 3. Для жестов включи камеру.'
 $('status').textContent='Камера выключена'
 if(legacy){
  $('more').hidden=true;deck=['fire','ice','guard'];drawDeck()
  $('change').disabled=$('openBook').disabled=true
  $('library').close()
 }
}
function action(m){
 const s=book.get(m.cast)
 if(!s)return
 $('event').textContent=(m.from===me?'Вы':'Игрок '+(m.from+1))+' · '+s.name
 for(const hit of m.hits||[{to:m.to}])effects.push({...hit,from:m.from,school:s.school,start:performance.now(),form:s.form})
 if(m.healed)effects.push({to:m.from,from:m.from,damage:-m.healed,school:3,start:performance.now()})
}
function cooldown(ms){
 ready=performance.now()+ms
 lastWait=Math.max(1,ms)
}
function practice(){
 players=[{id:0,...fresh()},{id:1,...fresh()}]
 winner=null;cooldown(0);effects.length=0
 $('event').textContent='Попробуй заклинание'
 $('reset').textContent='Ещё раз'
 nextBot=0
 render()
}
let nextBot=0
function simulate(from,id){
 const m=castSpell(players,players[from],id,1-from,Date.now())
 if(!m)return
 if(!nextBot)nextBot=Date.now()+3300
 action(m)
 cooldown(Math.max(0,players[0].next-Date.now()))
 if(players.some(p=>!p.hp))winner=players.find(p=>p.hp).id
 render()
}
setInterval(()=>{
 if(training&&winner==null&&nextBot&&Date.now()>=nextBot){
  simulate(1,'s10')
  nextBot=Date.now()+3800
 }
},200)
$('train').onclick=()=>{
 if(socket)return
 training=true
 enterRoom(0,'')
 practice()
}
function use(i){
 if(me==null||winner!=null||performance.now()<ready||document.querySelector('dialog[open]'))return
 if(training)simulate(0,deck[i])
 else send({cast:deck[i],target})
}
document.addEventListener('keydown',e=>{
 if(!e.repeat&&['1','2','3'].includes(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)use(+e.key-1)
})
setInterval(()=>{
 if(me==null)return
 const left=Math.max(0,ready-performance.now())
 $('setTitle').textContent=left?'Ожидание · '+seconds(Math.ceil(left/100)*100):'Мои заклинания'
 for(const btn of $('deck').children){
  btn.disabled=!!left||winner!=null||!players.find(p=>p.id===me)?.hp
  btn.lastChild.style.width=(left?100*left/lastWait:0)+'%'
 }
},80)
const params=new URLSearchParams(location.hash.slice(1))
const remote=params.get('server'),key=params.get('key')
const local=['localhost','127.0.0.1'].includes(location.hostname)
const valid=remote&&/^[a-z0-9-]+[.]trycloudflare[.]com$/.test(remote)&&key
if(params.has('room'))$('code').value=params.get('room').slice(0,6)
function notice(message,error=false){
 $('notice').textContent=message
 $('notice').className=error?'error':''
}
if(!valid&&!local)notice('Для игры с друзьями открой ссылку ведущего.')
if(valid)notice(params.has('room')?'Код уже введён. Нажми «Войти».':'Сервер указан. Можно создавать комнату.')
$('invite').onclick=async()=>{
 const link=new URL(location.href)
 const data=new URLSearchParams(link.hash.slice(1))
 data.set('room',$('room').textContent)
 link.hash=data.toString()
 try{await navigator.clipboard.writeText(link.href);$('invite').textContent='Скопировано ✓';setTimeout(()=>$('invite').textContent='Пригласить',2400)}
 catch{prompt('Ссылка для друзей',link.href)}
}
function connect(create){
 if(socket)return
 if(!valid&&!local)return notice('Запусти Magic Duel.cmd или открой ссылку от ведущего. Без сервера доступна тренировка.',true)
 const code=$('code').value.trim().toUpperCase()
 if(!create&&!/^[0-9A-F]{6}$/.test(code))return notice('Введи 6 символов кода комнаты.',true)
 try{socket=new WebSocket(valid?'wss://'+remote:'ws://'+location.host)}catch{return notice('Проверь адрес сервера.',true)}
 notice('Подключение…')
 socket.binaryType='arraybuffer'
 socket.onopen=()=>send({create,key,code})
 socket.onmessage=e=>{
  if(typeof e.data!=='string')return frame(new Uint8Array(e.data)[0],new Blob([e.data.slice(1)],{type:'image/jpeg'}))
  const m=JSON.parse(e.data)
  if(m.code){
   legacy=m.version!==2
   enterRoom(m.id,m.code)
  }else if(m.players){
   players=m.players;winner=m.winner
   if(!legacy)cooldown(players.find(p=>p.id===me)?.wait||0)
   render()
  }else if(m.cast){
   action(m)
   if(legacy&&m.from===me)cooldown(1400)
  }
 }
 socket.onclose=e=>{
  if(me!=null){
   stopCamera()
   sessionStorage.setItem('duel-error','Связь с сервером прервалась.')
   return location.reload()
  }
  socket=undefined
  notice(e.code===4001?'Комната заполнена или недоступна. Проверь код.':'Нет связи с сервером. Запроси новую ссылку.',true)
 }
}
const error=sessionStorage.getItem('duel-error')
if(error){notice(error,true);sessionStorage.removeItem('duel-error')}
function send(m){if(socket?.readyState===1)socket.send(JSON.stringify(m))}
$('create').onclick=()=>connect(true)
$('enter').onsubmit=e=>{e.preventDefault();connect(false)}
$('leave').onclick=()=>{stopCamera();location.reload()}
$('reset').onclick=()=>training?practice():send({reset:true})
function stopCamera(){
 trigger=gate()
 stream?.getTracks().forEach(t=>t.stop());stream=video.srcObject=null
 $('camera').textContent='Включить камеру'
 $('status').textContent='Камера выключена'
}
$('camera').onclick=async()=>{
 if(stream)return stopCamera()
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:640,height:480},audio:false})
  video.srcObject=stream;await video.play()
  $('camera').textContent='Выключить камеру'
 }catch{stopCamera();return $('status').textContent='Камера недоступна. Проверь разрешение или играй кнопками.'}
 if(!model&&!loading){
  loading=true;$('status').textContent='Загрузка жестов…'
  try{
   const {FilesetResolver,GestureRecognizer}=await import('./vision.mjs')
   model=await GestureRecognizer.createFromOptions(await FilesetResolver.forVisionTasks(new URL('./wasm',location.href).href),{baseOptions:{modelAssetPath:'./gesture.task'},runningMode:'VIDEO',numHands:2})
  }catch(e){console.error(e);$('status').textContent='Жесты недоступны. Играй кнопками.'}
  loading=false
 }
}
const capture=document.createElement('canvas')
capture.width=400
let trigger=gate()
setInterval(()=>{
 if(!stream||video.readyState<2)return
 if(me!=null&&(training||socket?.readyState===1&&socket.bufferedAmount<100000)){
  capture.height=Math.round(400*video.videoHeight/video.videoWidth)
  capture.getContext('2d').drawImage(video,0,0,400,capture.height)
  capture.toBlob(blob=>{
   if(blob&&blob.size<96000&&stream&&me!=null&&(training||socket?.readyState===1)){
    frame(me,blob)
    if(!training)socket.send(blob)
   }
  },'image/jpeg',.65)
 }
 if(!model)return
 const now=performance.now()
 const result=model.recognizeForVideo(video,now)
 const id=detect(result,video.videoWidth/video.videoHeight)
 const cast=id!=null&&id<deck.length?id:undefined
 if(trigger(cast,result.landmarks.length,now))use(cast)
 $('status').textContent=cast!=null?symbols[cast]+' '+gestures[cast]+' → '+book.get(deck[cast]).name:'Покажи жест на полсекунды, затем опусти руки'
},115)
const canvas=$('fx'),ctx=canvas.getContext('2d')
function animate(now){
 requestAnimationFrame(animate)
 if(!effects.length&&!canvas.width)return
 if(!effects.length){canvas.width=0;return}
 canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight
 ctx.globalCompositeOperation='lighter'
 for(const e of [...effects]){
  const t=Math.max(0,(now-e.start)/1000)
  if(t>=1){effects.splice(effects.indexOf(e),1);continue}
  const a=slots[e.from],b=slots[e.to]
  const color=colors[e.school],self=e.from===e.to
  ctx.shadowColor=ctx.strokeStyle=ctx.fillStyle=color;ctx.shadowBlur=12
  const x0=a.offsetLeft+a.clientWidth/2,y0=a.offsetTop+a.clientHeight/2
  const dx=b.offsetLeft-a.offsetLeft,dy=b.offsetTop-a.offsetTop
  const u=self?1:Math.min(1,t*2)
  const burst=self?t:Math.max(0,t*2-1)
  if(t<.65){
   for(let j=0;j<38;j++){
    const k=Math.max(0,u-j*.011),angle=j*2.4+t*6
    const r=u===1?burst*Math.min(135,b.clientHeight/2):e.form===5?20:j*.35
    const x=x0+dx*k+r*Math.cos(angle)
    const y=y0+dy*k+r*Math.sin(angle)-(e.form===1?0:45*Math.sin(Math.PI*k))+(e.form===6?(j%3-1)*18:0)
    ctx.globalAlpha=(1-t)*(1-j/45)*.75
    ctx.beginPath()
    if(e.form===9||e.form===1||e.form===8){
     ctx.moveTo(x,y-12);ctx.lineTo(x+4,y);ctx.lineTo(x,y+12);ctx.lineTo(x-4,y);ctx.closePath()
    }else ctx.arc(x,y,8-j*.2,0,7)
    ctx.fill()
   }
  }
  if(u===1){
   ctx.globalAlpha=1-burst
   ctx.lineWidth=2
   const radius=burst*Math.min(105,b.clientHeight*.46)
   ctx.beginPath();ctx.arc(x0+dx,y0+dy,radius,0,Math.PI*2);ctx.stroke()
   for(let j=0;j<8;j++){
    const angle=j*Math.PI/4+burst
    const x=x0+dx+radius*Math.cos(angle),y=y0+dy+radius*Math.sin(angle)
    ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke()
   }
   ctx.font='bold 24px Segoe UI, sans-serif';ctx.textAlign='center'
   ctx.fillText(e.damage>0?'−'+e.damage:e.damage<0?'+'+(-e.damage):e.blocked?'Блок':'✦',x0+dx,y0+dy-16-burst*36)
  }
 }
}
requestAnimationFrame(animate)
