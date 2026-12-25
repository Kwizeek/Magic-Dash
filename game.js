const $=id=>document.getElementById(id), video=document.querySelector('video')
const slots=Array.from({length:4},(_,id)=>{
 const el=document.createElement('article')
 el.innerHTML='<span></span><img alt=""><b></b>'
 $('grid').insertBefore(el,$('fx'))
 el.onclick=()=>{if(enemy(id)){target=id;render()}}
 return el
})
let socket,me,target,players=[],winner,stream,model,loading
const enemy=id=>players.some(p=>p.id===id&&id!==me&&p.hp)
function clearFrame(el){
 const img=el.querySelector('img')
 if(img.src)URL.revokeObjectURL(img.src)
 img.removeAttribute('src')
}
function frame(id,blob){
 const el=slots[id]
 clearFrame(el)
 el.querySelector('img').src=URL.createObjectURL(blob)
 el.time=Date.now()
}
setInterval(()=>slots.forEach(el=>{if(Date.now()-el.time>1500)clearFrame(el)}),500)
function render(){
 if(!enemy(target))target=players.find(p=>enemy(p.id))?.id
 slots.forEach((el,id)=>{
  const p=players.find(x=>x.id===id)
  el.className=[id===me?'mine':'',id===target?'target':'',p?.shield?'shield':'',p&&!p.hp?'out':''].join(' ')
  el.firstChild.textContent=p?'Камера вимкнена':'◇  Вільне місце'
  if(!p)clearFrame(el)
  el.lastChild.hidden=!p
  if(p)el.lastChild.innerHTML=(id===me?'Ви · ':'')+'Гравець '+(id+1)+'　'+p.hp+' ♥ '+(p.shield?' ◇ Щит':'')+'<i style="width:'+p.hp+'%"></i>'
 })
 $('reset').hidden=winner==null
 $('info').textContent=winner!=null?'Перемога · Гравець '+(winner+1):players.length<2?'Очікування суперника…':target==null?'Ви вибули':'Ціль · Гравець '+(target+1)
}
render()
$('info').textContent='Створіть кімнату або введіть код'
const params=new URLSearchParams(location.hash.slice(1))
const remote=params.get('server'),key=params.get('key')
const local=['localhost','127.0.0.1'].includes(location.hostname)
if(params.has('room'))$('code').value=params.get('room').slice(0,6)
if(!remote&&!local)$('info').textContent='Відкрийте приватне посилання ведучого для підключення'
$('invite').onclick=async()=>{
 const link=new URL(location.href)
 const data=new URLSearchParams(link.hash.slice(1))
 data.set('room',$('room').textContent)
 link.hash=data.toString()
 try{await navigator.clipboard.writeText(link.href);$('invite').textContent='Скопійовано ✓'}
 catch{prompt('Посилання для друзів',link.href)}
}
function connect(create){
 if(socket)return
 if(!local&&(!/^[a-z0-9-]+[.]trycloudflare[.]com$/.test(remote)||!key))return $('info').textContent='Потрібне посилання ведучого'
 if(remote&&!/^[a-z0-9-]+[.]trycloudflare[.]com$/.test(remote))return
 try{socket=new WebSocket(remote?'wss://'+remote:'ws://'+location.host)}catch{return $('info').textContent='Перевірте адресу'}
 $('info').textContent='Підключення…'
 socket.binaryType='arraybuffer'
 socket.onopen=()=>send({create,key,code:$('code').value.trim().toUpperCase()})
 socket.onmessage=e=>{
  if(typeof e.data!=='string')return frame(new Uint8Array(e.data)[0],new Blob([e.data.slice(1)],{type:'image/jpeg'}))
  const m=JSON.parse(e.data)
  if(m.code){
   me=m.id
   $('room').textContent=m.code
   $('login').hidden=true
   $('invite').hidden=$('leave').hidden=false
  }else if(m.players){players=m.players;winner=m.winner;render()}
  else if(m.cast)effects.push({...m,start:performance.now()})
 }
 socket.onclose=()=>{
  socket=me=winner=undefined;players=[];render()
  $('login').hidden=false;$('invite').hidden=$('leave').hidden=true;$('room').textContent=''
  $('info').textContent='Немає з’єднання. Перевірте адресу, код і наявність місць.'
 }
}
function send(m){if(socket?.readyState===1)socket.send(JSON.stringify(m))}
$('create').onclick=()=>connect(true)
$('join').onclick=()=>connect(false)
$('leave').onclick=()=>location.reload()
$('reset').onclick=()=>send({reset:true})
for(const cast of ['fire','ice','guard'])$(cast).onclick=()=>send({cast,target})
$('camera').onclick=async()=>{
 if(stream){
  stream.getTracks().forEach(t=>t.stop());stream=video.srcObject=null
  $('camera').textContent='Увімкнути камеру'
  $('status').textContent='Камера вимкнена'
  return
 }
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:640,height:480},audio:false})
  video.srcObject=stream;await video.play()
  $('camera').textContent='Вимкнути камеру'
 }catch{return $('status').textContent='Камера недоступна · перевірте дозвіл або грайте кнопками'}
 if(!model&&!loading){
  loading=true;$('status').textContent='Завантаження жестів…'
  try{
   const {FilesetResolver,GestureRecognizer}=await import('./vision.mjs')
   model=await GestureRecognizer.createFromOptions(await FilesetResolver.forVisionTasks(new URL('./wasm',location.href).href),{baseOptions:{modelAssetPath:'./gesture.task'},runningMode:'VIDEO'})
  }catch(e){console.error(e);$('status').textContent='Жести недоступні · грайте кнопками'}
  loading=false
 }
}
const capture=document.createElement('canvas')
capture.width=400
let last,count=0,armed=true
setInterval(()=>{
 if(!stream||video.readyState<2)return
 if(me!=null&&socket?.readyState===1&&socket.bufferedAmount<100000){
  capture.height=Math.round(400*video.videoHeight/video.videoWidth)
  capture.getContext('2d').drawImage(video,0,0,400,capture.height)
  capture.toBlob(blob=>{
   if(blob&&blob.size<96000&&stream&&me!=null&&socket?.readyState===1){frame(me,blob);socket.send(blob)}
  },'image/jpeg',.65)
 }
 if(!model)return
 const g=model.recognizeForVideo(video,performance.now()).gestures[0]?.[0]
 const cast=g?.score>.62?({Closed_Fist:'fire',Victory:'ice',Open_Palm:'guard'})[g.categoryName]:undefined
 count=last===cast?count+1:1;last=cast
 if(count>=3){
  if(!cast)armed=true
  else if(armed){send({cast,target});armed=false}
 }
 $('status').textContent='Жести активні · '+(cast?$(cast).textContent:'покажіть руку')
},115)
const canvas=$('fx'),ctx=canvas.getContext('2d'),effects=[]
function animate(now){
 requestAnimationFrame(animate)
 if(!effects.length)return
 canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight
 ctx.globalCompositeOperation='lighter'
 for(const e of [...effects]){
  const t=(now-e.start)/800
  if(t>=1){effects.splice(effects.indexOf(e),1);continue}
  const a=slots[e.from],b=slots[e.to]
  const color={fire:'#ff752d',ice:'#49cfff',guard:'#ad73ff'}[e.cast]
  ctx.shadowColor=ctx.strokeStyle=ctx.fillStyle=color;ctx.shadowBlur=14
  const u=e.from===e.to?1:Math.min(1,t*1.45)
  for(let j=0;j<36;j++){
   const k=Math.max(0,u-j*.012),r=u===1?((e.from===e.to?t:(t-.69)*3)*110):j*.4
   const x=a.offsetLeft+a.clientWidth/2+(b.offsetLeft-a.offsetLeft)*k
   const y=a.offsetTop+a.clientHeight/2+(b.offsetTop-a.offsetTop)*k-60*Math.sin(Math.PI*k)
   ctx.globalAlpha=(1-t)*(1-j/45)
   ctx.beginPath();ctx.arc(x+r*Math.cos(j*2.4+t*6),y+r*Math.sin(j*2.4+t*6),10-j*.24,0,7);ctx.fill()
  }
 }
}
requestAnimationFrame(animate)
