// Общий справочник и правила для сервера и одиночной тренировки.
export const schools = ['Пламя','Лёд','Гроза','Природа','Солнце','Тень','Море','Рубин','Ветер','Космос']
export const colors = ['#ff985d','#76e5ff','#c99aff','#75e899','#ffda7c','#a59aff','#6faaff','#ff7688','#78f3df','#ff96e0']
const names = [
 'Огненный метеор|Клинок магмы|Извержение|Стена огня|Сердце феникса|Огненный смерч|Искры костра|Око вулкана|Крылья пепла|Уголь солнца',
 'Снежный болид|Ледяная сабля|Сход лавины|Вечная мерзлота|Сердце зимы|Буран|Осколки льда|Взор стужи|Крылья вьюги|Алмаз мороза',
 'Шаровая молния|Громовой меч|Раскат грома|Грозовой купол|Пульс бури|Смерч разрядов|Три молнии|Око шторма|Крылья грозы|Ядро разряда',
 'Терновый шип|Лезвие лозы|Буйный рост|Дубовая кора|Живая роса|Узел корней|Залп шипов|Взор чащи|Листопад|Семя леса',
 'Солнечный луч|Меч рассвета|Вспышка дня|Золотой щит|Тепло зари|Венец света|Лучи полудня|Око истины|Крылья света|Солнцестояние',
 'Сгусток ночи|Кинжал тени|Затмение|Пелена ночи|Тёмный пульс|Бездна|Иглы сумрака|Лунный глаз|Крылья ворона|Чёрный опал',
 'Капля бездны|Клинок прилива|Девятый вал|Стена волн|Живая вода|Водоворот|Зубцы трезубца|Взгляд глубин|Морской бриз|Жемчужина',
 'Алая искра|Багровый меч|Раскол рубина|Алый бастион|Пульс рубина|Багряный вихрь|Алые стрелы|Око граната|Рубиновые перья|Сердце горы',
 'Порыв ветра|Лезвие воздуха|Ураган|Воздушный купол|Второе дыхание|Торнадо|Стрелы ветра|Глаз циклона|Попутный ветер|Камень неба',
 'Хвост кометы|Звёздный меч|Сверхновая|Купол орбиты|Звёздная пыль|Сингулярность|Метеорный дождь|Взор вечности|Крылья галактик|Астральная призма'
]
const forms = [
 {hit:22,cd:1300}, {hit:19,pierce:true,cd:1700}, {hit:16,all:true,cd:2200},
 {self:true,shield:1,boost:4,cd:2100}, {self:true,heal:20,cd:2900},
 {hit:14,freeze:1700,cd:2400}, {hit:7,hits:3,cd:1650},
 {hit:15,drain:0.6,cd:2100}, {self:true,boost:28,cd:1100},
 {hit:26,breakShield:true,cd:2100}
]
const elements = [
 {hit:5,cd:280}, {freeze:700,cd:240}, {splash:6,cd:200},
 {heal:5,cd:240}, {boost:8,cd:300}, {drain:0.4,cd:300},
 {dispel:true}, {finish:11,cd:220}, {cd:-250,hit:-2}, {echo:9,cd:250}
]
// Поддерживающие заклинания каждой школы имеют собственные сочетания свойств.
const support = [
 [{boost:14,cd:2500},{heal:16,boost:10},{boost:37,cd:1500}],
 [{shield:2,boost:0,cd:3300},{heal:12,shield:1,cd:3900},{boost:18,shield:1,cd:2500}],
 [{boost:9,cd:2000},{heal:22,boost:5,cd:3400},{boost:30,cd:1150}],
 [{heal:10,cd:3000},{heal:32,cd:4200},{heal:10,boost:19,cd:1900}],
 [{heal:5,boost:8,cd:2900},{heal:20,boost:9,cd:3800},{boost:42,cd:1900}],
 [{boost:20,cd:3000},{heal:11,boost:20,cd:3100},{boost:33,heal:4,cd:1750}],
 [{heal:8,boost:0,cd:2300},{heal:25,cd:3200},{heal:15,boost:12,cd:1900}],
 [{shield:2,boost:8,cd:3800},{heal:28,boost:6,cd:4300},{boost:48,cd:2300}],
 [{boost:0,cd:1250},{heal:10,cd:1500},{boost:18,cd:650}],
 [{boost:12,heal:6,cd:3400},{heal:18,shield:1,cd:4600},{boost:26,shield:1,cd:3100}]
]
export const spells=[
 {id:'fire',name:'Огонь',hit:25,school:0,cd:1400},
 {id:'ice',name:'Стужа',hit:15,freeze:1800,school:1,cd:1400},
 {id:'guard',name:'Щит',self:true,shield:1,school:2,cd:1400}
]
names.forEach((row,school)=>row.split('|').forEach((name,form)=>{
 const index=school*10+form
 const s={id:'s'+index,name,school,index,form,...forms[form]}
 if(s.self)Object.assign(s,support[school][[3,4,8].indexOf(form)])
 else for(const [key,value] of Object.entries(elements[school])){
  if(key==='hit'&&s.hits)s.hit+=Math.sign(value)
  else s[key]=typeof value==='number'?(s[key]||0)+value:value
 }
 spells.push(s)
}))
export const book=new Map(spells.map(s=>[s.id,s]))
export const seconds=ms=>String(+(ms/1000).toFixed(2)).replace('.',',')+' с'
export function describe(s){
 return [
 s.hit&&(s.hits?'3 × ':'')+s.hit+' урона'+(s.all?' всем противникам':''),
 s.pierce&&'обходит щит',s.breakShield&&'снимает щиты вместо удара',
 s.freeze&&'заморозка на '+seconds(s.freeze),s.shield&&'блокирует ударов: '+s.shield,
 s.heal&&'лечение +'+s.heal+' HP',s.boost&&'следующая атака +'+s.boost,
 s.drain&&'возврат '+Math.round(s.drain*100)+'% урона в HP',
 s.splash&&'ещё 6 урона остальным',s.dispel&&'снимает усиление цели',
 s.finish&&'+11 урона при HP цели ≤ 40',s.echo&&'+9 урона при HP цели ≥ 75'
 ].filter(Boolean).join(' · ')
}
export const fresh=()=>({hp:100,shield:0,next:0,boost:0})
export function castSpell(players,p,id,target,now){
 const s=book.get(id)
 if(!s||!p.hp||p.next>now)return
 const foes=players.filter(x=>x!==p&&x.hp)
 const main=s.self?p:foes.find(x=>x.id===target)
 if(!main)return
 p.next=now+s.cd
 const hits=[]
 if(s.self){
  p.shield=Math.max(p.shield,s.shield||0)
  p.boost=Math.max(p.boost,s.boost||0)
  hits.push({to:p.id,damage:0})
 }else{
  const boost=p.boost||0
  p.boost=0
  for(const t of s.all||s.splash?foes:[main]){
   const start=t.hp,secondary=s.splash&&t!==main
   let blocked=false,landed=false
   for(let n=0;n<(secondary?1:s.hits||1)&&t.hp;n++){
    if(t.shield&&!s.pierce){
     t.shield=s.breakShield&&!secondary?0:t.shield-1
     blocked=true
     continue
    }
    const extra=n?0:boost+(start<=40?s.finish||0:0)+(start>=75?s.echo||0:0)
    t.hp=Math.max(0,t.hp-(secondary?s.splash:s.hit+extra))
    landed=true
   }
   if(landed&&!secondary){
    if(s.freeze)t.next=Math.max(t.next,now+s.freeze)
    if(s.dispel)t.boost=0
   }
   hits.push({to:t.id,damage:start-t.hp,blocked})
  }
  if(s.boost)p.boost=s.boost
 }
 const before=p.hp
 p.hp=Math.min(100,p.hp+(s.heal||0)+Math.round(hits.reduce((sum,x)=>sum+x.damage,0)*(s.drain||0)))
 return {cast:id,from:p.id,to:main.id,hits,healed:p.hp-before}
}
