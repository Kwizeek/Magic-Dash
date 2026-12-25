// Slot order is also the persisted order in magic-deck.
export const gestures=['Кулак','Знак V','Ладонь','Две ладони','Средний палец','Палец вверх','Палец вниз','Указательный','Коза','Окей','Два кулака','Два знака V','Кулак и ладонь']
export const symbols=['✊','✌️','✋','✋✋','🖕','👍','👎','☝️','🤘','👌','✊✊','✌️✌️','✊✋']
export const hints=[
 'Сожми все пальцы в кулак','Разведи указательный и средний пальцы','Раскрой ладонь к камере',
 'Покажи обе открытые ладони рядом','Выпрями только средний палец, остальные согни',
 'Подними большой палец вверх','Направь большой палец вниз','Подними только указательный палец',
 'Выпрями указательный палец и мизинец','Соедини кончики большого и указательного пальцев, остальные выпрями',
 'Сожми обе руки в кулаки','Покажи знак V обеими руками','Одну руку сожми, вторую раскрой'
]
export const initial=['fire','ice','guard','s44','s71','s48','s15','s1','s22','s37','s72','s16','s93']
const known=new Map([['Closed_Fist',0],['Victory',1],['Open_Palm',2],['Thumb_Up',5],['Thumb_Down',6],['Pointing_Up',7]])
function detectHand(points,category,aspect){
 const predicted=category?.score>=.63?known.get(category.categoryName):undefined
 if(points?.length!==21)return predicted
 // Distances in image space, measured relative to palm length.
 const dist=(i,j)=>Math.hypot((points[i].x-points[j].x)*aspect,points[i].y-points[j].y)
 const palm=dist(0,9)
 if(!(palm>.035))return
 const fingers=[5,9,13,17].map(i=>{
  const extended=dist(0,i+3)-dist(0,i+1)
  const straight=dist(i,i+3)/(dist(i,i+1)+dist(i+1,i+2)+dist(i+2,i+3))
  if(extended>.14*palm&&straight>.83)return '1'
  if(extended<.05*palm)return '0'
  return '?'
 }).join('')
 if(fingers==='0100')return 4
 if(fingers==='1001')return 8
 if(fingers.slice(1)==='111'&&dist(4,8)<.29*palm)return 9
 if(predicted!=null)return predicted
 if(fingers==='1111')return 2
 if(fingers==='1100'&&dist(8,12)>.36*palm)return 1
 if(fingers==='1000'&&points[8].y<points[5].y)return 7
 if(fingers==='0000'){
  const dy=(points[2].y-points[4].y)/palm
  if(Math.abs(dy)>.48&&dist(4,5)>.5*palm)return dy>0?5:6
  if(dist(4,5)<.58*palm)return 0
 }
}
const pairs=new Map([['2,2',3],['0,0',10],['1,1',11],['0,2',12]])
export function detect(result,aspect=1){
 const hands=result.landmarks||[]
 if(!hands.length||hands.length>2)return
 const ids=hands.map((points,i)=>detectHand(points,result.gestures?.[i]?.[0],aspect))
 if(hands.length===1)return ids[0]
 // Never cast a lone hand while the second is in transition.
 return pairs.get(ids.sort((a,b)=>a-b).join(','))
}
export function gate(){
 let last,start=0,armed=true,frames=0,pairedUntil=0
 return (id,nHands,now)=>{
  if(nHands===2)pairedUntil=now+300
  if(nHands===1&&now<pairedUntil)id=undefined
  if(last!==id||!frames){start=now;frames=0;last=id}
  frames++
  if(id==null){
   if(now-start>=240)armed=true
   return false
  }
  if(armed&&frames>=3&&now-start>=(nHands===2?330:450)){
   armed=false
   return true
  }
  return false
 }
}
