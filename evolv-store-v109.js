(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root&&root.document){
    root.Evolv=root.Evolv||{};
    const adapter={
      read:()=>{
        try{
          const canonical=JSON.parse(localStorage.getItem('evolvCanonicalV109')||'null');
          if(canonical&&typeof canonical==='object'&&(Number(canonical.dataRevision)||0)>(Number(state?.dataRevision)||0))return canonical;
        }catch(error){}
        return state;
      },
      write:next=>{
        next.dataRevision=Math.max(Date.now(),(Number(next.dataRevision)||0)+1);
        try{
          localStorage.setItem('evolvDemo',JSON.stringify(next));
          localStorage.setItem('evolvCanonicalV109',JSON.stringify(next));
          state=next;
        }catch(error){
          root.dispatchEvent(new CustomEvent('evolv-storage-error',{detail:{message:'Data could not be saved.'}}));
          throw error;
        }
        if(next.profileId){
          try{
            const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');
            profiles[next.profileId]=JSON.parse(JSON.stringify(next));
            localStorage.setItem('evolvProfiles',JSON.stringify(profiles));
          }catch(error){
            root.dispatchEvent(new CustomEvent('evolv-storage-error',{detail:{message:'Profile backup could not be updated.'}}));
          }
        }
      }
    };
    root.Evolv.core=api;
    root.Evolv.store=api.createStore(adapter);
    root.Evolv.store.commit('v109-bootstrap');
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SCHEMA_VERSION=109;
  const DAY_MS=86400000;
  const clone=value=>JSON.parse(JSON.stringify(value??{}));
  const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
  const round=(value,precision=1)=>{const scale=10**precision;return Math.round(finite(value)*scale)/scale};
  const pad=value=>String(value).padStart(2,'0');
  const localDate=(input=new Date())=>{const date=input instanceof Date?input:new Date(input);return Number.isFinite(date.getTime())?date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()):''};
  const validDate=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||'')))return false;const [year,month,day]=String(value).split('-').map(Number),date=new Date(year,month-1,day);return date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day};
  const shiftDate=(date,days)=>{if(!validDate(date))return'';const [year,month,day]=date.split('-').map(Number);return localDate(new Date(year,month-1,day+days))};
  const canonicalMeal=value=>{const v=String(value||'').toLowerCase();if(v.includes('break')||v.includes('fruk'))return'Breakfast';if(v.includes('lunch'))return'Lunch';if(v.includes('dinner')||v.includes('middag'))return'Dinner';return'Snack'};
  const makeId=prefix=>prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  const sanitizeUnit=value=>['g','ml','portion','package'].includes(String(value))?String(value):null;
  function uniqueId(value,prefix,seen){let id=String(value||'').trim()||makeId(prefix);while(seen.has(id))id=makeId(prefix);seen.add(id);return id}
  function migrateLegacyDate(value,fallback=localDate()){
    let date=String(value||'');if(validDate(date))return date;
    if(date==='Start')return fallback;
    const months={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
    const match=date.toLowerCase().match(/^(\d{1,2})\s+([a-z]+)$/);
    if(match&&months[match[2]]){let year=new Date().getFullYear();date=year+'-'+pad(months[match[2]])+'-'+pad(match[1]);if(date>fallback)date=(year-1)+date.slice(4);if(validDate(date))return date}
    return fallback;
  }
  function normalizeMeal(item,index,seen=new Set()){
    const source=item&&typeof item==='object'?item:{},date=migrateLegacyDate(source.date),unit=sanitizeUnit(source.unit||source.servingUnit);
    const normalized={...source,id:uniqueId(source.id,'meal',seen),n:String(source.n||source.name||'Food').slice(0,160),m:canonicalMeal(source.m||source.meal),date,cal:Math.max(0,round(source.cal??source.calories,1)),p:Math.max(0,round(source.p??source.protein,1)),c:Math.max(0,round(source.c??source.carbs,1)),f:Math.max(0,round(source.f??source.fat,1))};
    if(unit)normalized.unit=unit;
    if(Number.isFinite(Number(source.amount))&&Number(source.amount)>0)normalized.amount=round(source.amount,2);
    if(Number.isFinite(Number(source.densityGPerMl))&&Number(source.densityGPerMl)>0)normalized.densityGPerMl=round(source.densityGPerMl,4);
    return normalized;
  }
  function normalizeSet(set){
    const source=set&&typeof set==='object'?set:{},warmup=Boolean(source.warmup),failure=warmup?false:Boolean(source.failure);
    return{...source,kg:Math.max(0,round(source.kg,2)),reps:Math.max(0,Math.round(finite(source.reps))),rir:warmup?Math.max(0,round(source.rir??2,1)):Math.max(0,round(failure?0:(source.rir??2),1)),failure,warmup,done:Boolean(source.done??source.completed),completed:Boolean(source.completed??source.done)};
  }
  function normalizeWorkout(item,index,seen=new Set()){
    const source=item&&typeof item==='object'?item:{},createdAt=source.createdAt&&Number.isFinite(new Date(source.createdAt).getTime())?source.createdAt:new Date().toISOString(),date=validDate(source.date)?source.date:localDate(createdAt);
    return{...source,id:uniqueId(source.id,'workout',seen),completionId:source.completionId?String(source.completionId):undefined,name:String(source.name||'Workout').slice(0,160),date,createdAt,exercises:(Array.isArray(source.exercises)?source.exercises:[]).filter(Boolean).map(exercise=>({...exercise,name:String(exercise?.name||'Exercise').slice(0,160),sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).map(normalizeSet)}))};
  }
  function normalizeWeight(entry,index,seen=new Set(),fallback=localDate()){
    let date,value,id,note;
    if(Array.isArray(entry)){date=migrateLegacyDate(entry[0],fallback);value=finite(entry[1],NaN);id=entry[2];note=entry[3]}
    else if(entry&&typeof entry==='object'){date=migrateLegacyDate(entry.date,fallback);value=finite(entry.value??entry.weight,NaN);id=entry.id;note=entry.note}
    else return null;
    if(!Number.isFinite(value)||value<25||value>400)return null;
    return[date,round(value,1),uniqueId(id,'weight',seen),note].filter(value=>value!==undefined);
  }
  const measurementLimits=Object.freeze({waist:[20,300],arm:[10,100],chest:[30,300],hip:[40,250],thigh:[20,150]}); /* hip + thigh added in v330 (Framsteg) */
  const measurementTypes=Object.freeze(Object.keys(measurementLimits));
  const metricLimits={sleep:[0,24],steps:[0,100000],...measurementLimits};
  const recoveryGroups=Object.freeze(['chest','back','shoulders','biceps','triceps','quads','hamstrings','glutes','calves','core']);
  const recoveryBaseHours=Object.freeze({biceps:24,triceps:24,calves:26,shoulders:30,core:30,chest:40,back:42,glutes:42,quads:44,hamstrings:44});
  const recoveryRules=Object.freeze({
    chest:/bench|press-up|push-?up|fly|pec|chest|dips?|bröst/i,
    back:/row|pulldown|pull-?up|chin-?up|deadlift|back extension|lat|rygg/i,
    shoulders:/overhead|shoulder|lateral|front raise|reverse fly|face pull|military|axel/i,
    biceps:/biceps|curl|chin-?up/i,
    triceps:/triceps|pushdown|skull|close-grip|dips?|press/i,
    quads:/squat|leg press|leg extension|lunge|split squat|hack squat|quad/i,
    hamstrings:/romanian|rdl|leg curl|hamstring|good morning|deadlift/i,
    glutes:/hip thrust|glute|bridge|squat|lunge|split squat|deadlift/i,
    calves:/calf|calves|vad/i,
    core:/crunch|plank|sit-?up|ab wheel|core|rotation|woodchop|mage/i
  });
  const photoCategories=Object.freeze(['progress','meal']);
  const MAX_PHOTO_DATA_URL_LENGTH=4000000;
  const validPhotoSource=value=>typeof value==='string'&&value.length<=MAX_PHOTO_DATA_URL_LENGTH&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=\r\n]+$/i.test(value);
  const validPhotoKey=value=>typeof value==='string'&&/^photo:[a-z0-9._:-]{3,220}$/i.test(value);
  function normalizePhoto(item,index,seen=new Set()){
    if(!item||typeof item!=='object')return null;
    const indexed=Number(item.storageVersion)===2&&validPhotoKey(item.assetKey)&&validPhotoKey(item.thumbnailKey);
    if(!indexed&&!validPhotoSource(item.src))return null;
    const today=localDate(),date=migrateLegacyDate(item.date,today),createdAt=item.createdAt&&Number.isFinite(new Date(item.createdAt).getTime())?new Date(item.createdAt).toISOString():new Date().toISOString(),label=String(item.label||'Progress photo').trim().slice(0,160)||'Progress photo';
    const normalized={...item,id:uniqueId(item.id,'photo',seen),date:date>today?today:date,createdAt,label,category:photoCategories.includes(item.category)?item.category:(/meal|mat/i.test(label)?'meal':'progress')};
    if(indexed){delete normalized.src;normalized.storageVersion=2;normalized.assetKey=item.assetKey;normalized.thumbnailKey=item.thumbnailKey;normalized.width=Math.max(1,Math.round(finite(item.width,1)));normalized.height=Math.max(1,Math.round(finite(item.height,1)));normalized.bytes=Math.max(0,Math.round(finite(item.bytes,0)))}
    return normalized;
  }
  function normalizeTemplate(item,index,seen=new Set()){
    if(!item||typeof item!=='object')return null;
    const name=String(item.name||'Workout').trim().slice(0,160)||'Workout';
    const exercises=(Array.isArray(item.exercises)?item.exercises:[]).filter(Boolean).slice(0,80).map(exercise=>({
      ...exercise,
      name:String(exercise?.name||'').trim().slice(0,160),
      sets:(Array.isArray(exercise?.sets)&&exercise.sets.length?exercise.sets:[{}]).slice(0,50).map(set=>({...normalizeSet(set),done:false,completed:false}))
    })).filter(exercise=>exercise.name);
    if(!exercises.length)return null;
    return{id:uniqueId(item.id,'template',seen),name,active:false,exercises};
  }
  function normalizeMetric(item,index,seen=new Set()){
    if(!item||typeof item!=='object'||!metricLimits[item.type])return null;
    if(item.value===''||item.value===null||item.value===undefined)return null;
    const value=finite(item.value,NaN),[min,max]=metricLimits[item.type];
    if(!Number.isFinite(value)||value<min||value>max||(item.type==='steps'&&!Number.isInteger(value)))return null;
    return{...item,id:uniqueId(item.id,'metric',seen),type:item.type,value,date:migrateLegacyDate(item.date)};
  }
  function normalizeCheckin(item,index,seen=new Set()){
    if(!item||typeof item!=='object')return null;
    const date=migrateLegacyDate(item.date),sleep=finite(item.sleep??item.sleepHours,NaN),readiness=String(item.readiness||item.feeling||'');
    if(!validDate(date)||!Number.isFinite(sleep)||sleep<0||sleep>24||!['great','okay','tired'].includes(readiness))return null;
    return{...item,id:uniqueId(item.id,'checkin',seen),date,sleep:round(sleep,1),readiness};
  }
  function normalizeWater(item,index,seen=new Set()){
    if(!item||typeof item!=='object')return null;
    const date=migrateLegacyDate(item.date),ml=finite(item.ml??item.value,NaN);
    if(!validDate(date)||!Number.isFinite(ml)||ml<0||ml>20000)return null;
    return{...item,id:uniqueId(item.id,'water',seen),date,ml:Math.round(ml)};
  }
  function validateMealInput(item,current=null){
    const source=item&&typeof item==='object'?item:{},date=source.date??current?.date??localDate(),name=String(source.n??source.name??current?.n??'').trim();
    const values={cal:source.cal??source.calories??current?.cal,p:source.p??source.protein??current?.p,c:source.c??source.carbs??current?.c,f:source.f??source.fat??current?.f};
    if(!name||name.length>160||!validDate(date)||date>localDate())return null;
    for(const [key,value]of Object.entries(values)){const numeric=finite(value,NaN),max=key==='cal'?100000:10000;if(!Number.isFinite(numeric)||numeric<0||numeric>max)return null;values[key]=round(numeric,1)}
    return{...source,n:name,m:canonicalMeal(source.m??source.meal??current?.m),date,...values};
  }
  function dedupeDailyMetrics(items){
    const result=[],positions=new Map();
    for(const item of items){
      const key=item.type+':'+item.date,index=positions.get(key);
      if(index===undefined){positions.set(key,result.length);result.push(item)}
      else result[index]={...item,id:result[index].id};
    }
    return result;
  }
  function setMetricRecord(next,type,value,date){
    const index=next.progressMetrics.findIndex(item=>item.type===type&&item.date===date),record={id:index>=0?next.progressMetrics[index].id:makeId('metric'),type,value,date};
    if(index>=0)next.progressMetrics[index]=record;else next.progressMetrics.push(record);
    next.progressMetrics.sort((a,b)=>a.date.localeCompare(b.date));
    return record;
  }
  function syncLegacyMeasurements(next){
    const legacy=next.measurements&&typeof next.measurements==='object'&&!Array.isArray(next.measurements)?{...next.measurements}:{};
    for(const type of measurementTypes)delete legacy[type];
    const latestByType=new Map();
    for(const item of next.progressMetrics||[])if(measurementTypes.includes(item.type)){const current=latestByType.get(item.type);if(!current||item.date>=current.date)latestByType.set(item.type,item)}
    for(const [type,item]of latestByType)legacy[type]=item.value;
    const latestDate=[...latestByType.values()].map(item=>item.date).sort().at(-1);
    if(latestDate)legacy.date=latestDate;else delete legacy.date;
    next.measurements=legacy;
  }
  function syncExistingCheckinSleep(next,date,value){
    const index=next.checkinHistory.findIndex(item=>item.date===date);
    if(index<0)return;
    if(value===null)next.checkinHistory.splice(index,1);else next.checkinHistory[index]={...next.checkinHistory[index],sleep:value};
    next.checkinHistory.sort((a,b)=>a.date.localeCompare(b.date));
    next.checkin=next.checkinHistory.at(-1)||null;
  }
  function dailyTotals(meals,date=localDate()){
    return(Array.isArray(meals)?meals:[]).filter(item=>item.date===date).reduce((sum,item)=>({cal:sum.cal+finite(item.cal),protein:sum.protein+finite(item.p),carbs:sum.carbs+finite(item.c),fat:sum.fat+finite(item.f)}),{cal:0,protein:0,carbs:0,fat:0});
  }
  function nutritionSummary(meals,today=localDate()){
    const list=Array.isArray(meals)?meals:[],dates=[...new Set(list.map(item=>item.date).filter(validDate))].sort(),dateSet=new Set(dates);
    let longestStreak=0,run=0,previous='';
    for(const date of dates){run=previous&&shiftDate(previous,1)===date?run+1:1;longestStreak=Math.max(longestStreak,run);previous=date}
    const latest=dates.at(-1)||'',eligible=latest===today||latest===shiftDate(today,-1);let currentStreak=0,cursor=latest;
    while(eligible&&dateSet.has(cursor)){currentStreak+=1;cursor=shiftDate(cursor,-1)}
    const totals=dates.reduce((sum,date)=>{const day=dailyTotals(list,date);sum.cal+=day.cal;sum.protein+=day.protein;sum.carbs+=day.carbs;sum.fat+=day.fat;return sum},{cal:0,protein:0,carbs:0,fat:0}),days=dates.length;
    return{dates:[...dates].reverse(),trackedDays:days,currentStreak,longestStreak,totalEntries:list.filter(item=>validDate(item.date)).length,averages:{cal:days?round(totals.cal/days,0):0,protein:days?round(totals.protein/days,1):0,carbs:days?round(totals.carbs/days,1):0,fat:days?round(totals.fat/days,1):0}};
  }
  function activityEvents(source){
    const state=source&&typeof source==='object'?source:{},events=[];
    for(const item of state.meals||[])if(validDate(item.date))events.push({id:item.id||makeId('activity'),date:item.date,type:'meal',name:item.n,meal:item.m,cal:finite(item.cal),protein:finite(item.p),carbs:finite(item.c),fat:finite(item.f)});
    for(const item of state.workoutLogs||[])if(validDate(item.date)){const exercises=Array.isArray(item.exercises)?item.exercises:[],sets=exercises.reduce((sum,exercise)=>sum+(Array.isArray(exercise.sets)?exercise.sets.length:0),0);events.push({id:item.id||makeId('activity'),date:item.date,type:'workout',name:item.name||'Workout',exercises:exercises.length,sets})}
    for(const entry of state.weightHistory||[]){const date=Array.isArray(entry)?entry[0]:entry?.date,value=Array.isArray(entry)?entry[1]:entry?.value,id=Array.isArray(entry)?entry[2]:entry?.id;if(validDate(date)&&Number.isFinite(Number(value)))events.push({id:id||makeId('activity'),date,type:'weight',value:Number(value),unit:state.units==='imperial'?'lb':'kg'})}
    for(const item of state.progressMetrics||[])if(validDate(item.date)&&Number.isFinite(Number(item.value)))events.push({id:item.id||makeId('activity'),date:item.date,type:item.type,value:Number(item.value),unit:item.type==='sleep'?'h':measurementTypes.includes(item.type)?'cm':''});
    for(const item of state.checkinHistory||[])if(validDate(item.date))events.push({id:item.id||makeId('activity'),date:item.date,type:'checkin',sleep:finite(item.sleep??item.sleepHours,NaN),readiness:String(item.readiness||item.feeling||'')});
    for(const item of state.photos||[])if(validDate(item.date))events.push({id:item.id||makeId('activity'),date:item.date,type:'photo',name:String(item.label||'Progress photo')});
    for(const item of state.waterHistory||[])if(validDate(item.date)&&finite(item.ml)>0)events.push({id:item.id||makeId('activity'),date:item.date,type:'water',value:finite(item.ml),unit:'ml'});
    return events.sort((a,b)=>b.date.localeCompare(a.date));
  }
  function activitySummary(source,today=localDate()){
    const events=activityEvents(source),dates=[...new Set(events.map(item=>item.date))].sort(),dateSet=new Set(dates);let longestStreak=0,run=0,previous='';
    for(const date of dates){run=previous&&shiftDate(previous,1)===date?run+1:1;longestStreak=Math.max(longestStreak,run);previous=date}
    const latest=dates.at(-1)||'',eligible=latest===today||latest===shiftDate(today,-1);let currentStreak=0,cursor=latest;while(eligible&&dateSet.has(cursor)){currentStreak+=1;cursor=shiftDate(cursor,-1)}
    return{dates:[...dates].reverse(),trackedDays:dates.length,totalActivities:events.length,currentStreak,longestStreak,counts:events.reduce((sum,item)=>{sum[item.type]=(sum[item.type]||0)+1;return sum},{})};
  }
  function calculateFood(food,amount,unit){
    const value=finite(amount,NaN),chosen=sanitizeUnit(unit),source=food&&typeof food==='object'?food:{};
    if(!Number.isFinite(value)||value<=0||value>100000||!chosen)throw new Error('Invalid quantity');
    const base=source.baseUnit==='ml'||source.servingUnit==='ml'?'ml':'g';let baseAmount=value;
    if(chosen==='portion'||chosen==='package'){
      const size=finite(chosen==='package'?(source.packageAmount??source.packageSize):(source.portionAmount??source.servingSize),NaN);
      const sizeUnit=sanitizeUnit(chosen==='package'?(source.packageUnit||base):(source.portionUnit||base));
      if(!Number.isFinite(size)||size<=0||!sizeUnit)throw new Error('Missing serving size');
      return calculateFood(source,value*size,sizeUnit);
    }
    if(chosen!==base){const density=finite(source.densityGPerMl,NaN);if(!Number.isFinite(density)||density<=0)throw new Error('Missing density');baseAmount=base==='g'?value*density:value/density}
    const factor=baseAmount/100,read=(primary,legacy)=>Math.max(0,round(finite(source[primary]??source[legacy])*factor,1));
    return{amount:value,unit:chosen,baseAmount:round(baseAmount,2),baseUnit:base,cal:read(base==='ml'?'caloriesPer100ml':'caloriesPer100g','caloriesPer100g'),p:read(base==='ml'?'proteinPer100ml':'proteinPer100g','proteinPer100g'),c:read(base==='ml'?'carbsPer100ml':'carbsPer100g','carbsPer100g'),f:read(base==='ml'?'fatPer100ml':'fatPer100g','fatPer100g')};
  }
  function normalize(raw){
    const next=raw&&typeof raw==='object'&&!Array.isArray(raw)?clone(raw):{},mealIds=new Set(),workoutIds=new Set(),templateIds=new Set(),weightIds=new Set(),metricIds=new Set(),checkinIds=new Set(),photoIds=new Set(),waterIds=new Set();
    next.schemaVersion=SCHEMA_VERSION;
    next.meals=(Array.isArray(next.meals)?next.meals:[]).map((item,index)=>normalizeMeal(item,index,mealIds));
    next.workoutLogs=(Array.isArray(next.workoutLogs)?next.workoutLogs:[]).map((item,index)=>normalizeWorkout(item,index,workoutIds));
    const templateSources=[...(Array.isArray(next.savedWorkoutTemplates)?next.savedWorkoutTemplates:[])];
    if(Number(next.trainingTemplateSchemaVersion||0)<1)templateSources.push(...(Array.isArray(next.savedWorkouts)?next.savedWorkouts:[]));
    const templateSignatures=new Set();
    next.savedWorkoutTemplates=templateSources.map((item,index)=>normalizeTemplate(item,index,templateIds)).filter(item=>{
      if(!item)return false;
      const signature=JSON.stringify([item.name.toLowerCase(),item.exercises.map(exercise=>[exercise.name.toLowerCase(),exercise.sets.map(set=>[set.kg,set.reps,set.rir,set.warmup,set.failure])])]);
      if(templateSignatures.has(signature))return false;
      templateSignatures.add(signature);return true;
    });
    next.trainingTemplateSchemaVersion=1;
    next.weightHistory=(Array.isArray(next.weightHistory)?next.weightHistory:[]).map((entry,index)=>normalizeWeight(entry,index,weightIds)).filter(Boolean).sort((a,b)=>a[0].localeCompare(b[0]));
    if(!next.weightHistory.length&&finite(next.startWeight,NaN)>=25&&finite(next.startWeight,NaN)<=400)next.weightHistory.push([migrateLegacyDate(next.onboardingDate||next.createdAt),round(next.startWeight,1),makeId('weight')]);
    const legacyMeasurementCandidates=[];
    if(Number(next.progressMeasurementSchemaVersion||0)<1){
      const legacy=next.measurements&&typeof next.measurements==='object'&&!Array.isArray(next.measurements)?next.measurements:{};
      const legacyDate=migrateLegacyDate(legacy.date||legacy.updatedAt);
      for(const type of measurementTypes)if(legacy[type]!==''&&legacy[type]!==null&&legacy[type]!==undefined)legacyMeasurementCandidates.push({type,value:legacy[type],date:legacyDate});
      for(const entry of Array.isArray(next.progressEntries)?next.progressEntries:[]){
        if(!entry||typeof entry!=='object')continue;
        const date=migrateLegacyDate(entry.date||entry.createdAt);
        for(const type of measurementTypes)if(entry[type]!==''&&entry[type]!==null&&entry[type]!==undefined)legacyMeasurementCandidates.push({type,value:entry[type],date});
      }
      next.progressMeasurementSchemaVersion=1;
    }
    const normalizedMetrics=(Array.isArray(next.progressMetrics)?next.progressMetrics:[]).map((item,index)=>normalizeMetric(item,index,metricIds)).filter(Boolean);
    for(const candidate of legacyMeasurementCandidates){const metric=normalizeMetric(candidate,normalizedMetrics.length,metricIds);if(metric)normalizedMetrics.push(metric)}
    next.progressMetrics=dedupeDailyMetrics(normalizedMetrics);
    const legacyCheckins=[...(Array.isArray(next.checkinHistory)?next.checkinHistory:[])];
    if(next.checkin&&typeof next.checkin==='object')legacyCheckins.push(next.checkin);
    const checkinsByDate=new Map();
    for(const item of legacyCheckins.map((entry,index)=>normalizeCheckin(entry,index,checkinIds)).filter(Boolean))checkinsByDate.set(item.date,checkinsByDate.has(item.date)?{...item,id:checkinsByDate.get(item.date).id}:item);
    next.checkinHistory=[...checkinsByDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
    const sleepByDate=new Map(next.progressMetrics.filter(item=>item.type==='sleep').map(item=>[item.date,item]));
    for(const checkin of next.checkinHistory){const metric=sleepByDate.get(checkin.date);if(metric)checkin.sleep=metric.value;else{const added={id:makeId('metric'),type:'sleep',value:checkin.sleep,date:checkin.date};next.progressMetrics.push(added);sleepByDate.set(checkin.date,added)}}
    next.progressMetrics.sort((a,b)=>a.date.localeCompare(b.date));
    syncLegacyMeasurements(next);
    next.checkin=next.checkinHistory.at(-1)||null;
    const sorenessSource=next.recoverySoreness&&typeof next.recoverySoreness==='object'?next.recoverySoreness:{},sorenessDate=validDate(sorenessSource.date)?sorenessSource.date:localDate(),sorenessValues={};
    for(const group of recoveryGroups){const level=finite(sorenessSource.values?.[group],NaN);if(Number.isFinite(level)&&level>=0&&level<=3)sorenessValues[group]=Math.round(level)}
    next.recoverySoreness={date:sorenessDate,values:sorenessValues,updatedAt:sorenessSource.updatedAt&&Number.isFinite(new Date(sorenessSource.updatedAt).getTime())?new Date(sorenessSource.updatedAt).toISOString():null};
    next.photos=(Array.isArray(next.photos)?next.photos:[]).map((item,index)=>normalizePhoto(item,index,photoIds)).filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
    const legacyWater=[];
    if(Number(next.nutritionWaterSchemaVersion||0)<1&&Number.isFinite(Number(next.waterMl))&&Number(next.waterMl)>0)legacyWater.push({date:localDate(),ml:Number(next.waterMl)});
    next.nutritionWaterSchemaVersion=1;
    const waterByDate=new Map();
    for(const item of [...(Array.isArray(next.waterHistory)?next.waterHistory:[]),...legacyWater].map((entry,index)=>normalizeWater(entry,index,waterIds)).filter(Boolean))waterByDate.set(item.date,waterByDate.has(item.date)?{...item,id:waterByDate.get(item.date).id}:item);
    next.waterHistory=[...waterByDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
    next.waterMl=next.waterHistory.find(item=>item.date===localDate())?.ml||0;
    next.shoppingList=(Array.isArray(next.shoppingList)?next.shoppingList:[]).map((item,index)=>typeof item==='string'?{id:makeId('shop')+'-'+index,name:item,done:false}:{...item,id:String(item?.id||makeId('shop')+'-'+index),name:String(item?.name||''),done:Boolean(item?.done)}).filter(item=>item.name.trim());
    const draft=next.workoutDraft&&typeof next.workoutDraft==='object'?next.workoutDraft:{name:'',exercises:[],active:false};
    next.workoutDraft={...draft,sessionId:String(draft.sessionId||makeId('session')),name:String(draft.name||''),active:Boolean(draft.active),exercises:(Array.isArray(draft.exercises)?draft.exercises:[]).filter(Boolean).map(exercise=>({...exercise,name:String(exercise?.name||'Exercise'),sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).map(normalizeSet)}))};
    const totals=dailyTotals(next.meals);next.cal=Math.round(totals.cal);next.protein=round(totals.protein);next.carbs=round(totals.carbs);next.fat=round(totals.fat);
    return next;
  }
  function createStore(adapter){
    if(!adapter||typeof adapter.read!=='function'||typeof adapter.write!=='function')throw new Error('A read/write adapter is required');
    const listeners=new Set(),get=()=>normalize(adapter.read());
    function emit(next,reason){listeners.forEach(listener=>{try{listener(clone(next),reason)}catch(error){}})}
    function commit(reason='commit'){const next=normalize(adapter.read());adapter.write(next);emit(next,reason);return clone(next)}
    function update(mutator,reason){const next=get();mutator(next);const normalized=normalize(next);adapter.write(normalized);emit(normalized,reason);return clone(normalized)}
    const nutrition={
      totals:date=>dailyTotals(get().meals,date),
      summary:(today=localDate())=>nutritionSummary(get().meals,today),
      add:item=>{const candidate=validateMealInput(item);if(!candidate)return{ok:false,reason:'invalid-meal',state:get()};let id='';const saved=update(next=>{const normalized=normalizeMeal(candidate,next.meals.length,new Set(next.meals.map(x=>x.id)));id=normalized.id;next.meals.push(normalized)},'nutrition:add');return{ok:true,id,state:saved}},
      addMany:items=>{const candidates=(Array.isArray(items)?items:[]).map(item=>validateMealInput(item));if(!candidates.length||candidates.some(item=>!item))return{ok:false,reason:'invalid-meal',state:get()};const ids=[];const saved=update(next=>{const seen=new Set(next.meals.map(x=>x.id));for(const candidate of candidates){const normalized=normalizeMeal(candidate,next.meals.length,seen);ids.push(normalized.id);next.meals.push(normalized)}},'nutrition:add-many');return{ok:true,ids,state:saved}},
      update:(reference,item)=>{const current=get(),index=typeof reference==='string'?current.meals.findIndex(x=>x.id===reference):reference,target=current.meals[index];if(!target)return{ok:false,reason:'not-found',state:current};const candidate=validateMealInput(item,target);if(!candidate)return{ok:false,reason:'invalid-meal',state:current};const saved=update(next=>{const position=next.meals.findIndex(x=>x.id===target.id);if(position>=0)next.meals[position]=normalizeMeal({...next.meals[position],...candidate,id:target.id},position,new Set(next.meals.filter((_,i)=>i!==position).map(x=>x.id)))},'nutrition:update');return{ok:true,id:target.id,state:saved}},
      remove:reference=>update(next=>{const index=typeof reference==='string'?next.meals.findIndex(x=>x.id===reference):reference;if(index>=0)next.meals.splice(index,1)},'nutrition:remove'),
      forDate:date=>get().meals.filter(item=>item.date===date),
      water:(date=localDate())=>get().waterHistory.find(item=>item.date===date)?.ml||0,
      setWater:(ml,date=localDate())=>{const value=finite(ml,NaN);if(!validDate(date)||date>localDate()||!Number.isFinite(value)||value<0||value>20000)return{ok:false,reason:'invalid-water',state:get()};const saved=update(next=>{const index=next.waterHistory.findIndex(item=>item.date===date),record={id:index>=0?next.waterHistory[index].id:makeId('water'),date,ml:Math.round(value)};if(index>=0)next.waterHistory[index]=record;else next.waterHistory.push(record);next.waterHistory.sort((a,b)=>a.date.localeCompare(b.date));next.waterMl=next.waterHistory.find(item=>item.date===localDate())?.ml||0},'nutrition:water');return{ok:true,state:saved}},
      adjustWater:(amount,date=localDate())=>{const delta=finite(amount,NaN);if(!Number.isFinite(delta))return{ok:false,reason:'invalid-water',state:get()};return nutrition.setWater(Math.max(0,nutrition.water(date)+delta),date)},
      copyYesterdayBreakfast:(date=localDate())=>{const yesterday=shiftDate(date,-1),current=get(),items=current.meals.filter(item=>item.date===yesterday&&item.m==='Breakfast');if(!items.length)return{ok:false,count:0,state:current};const saved=update(next=>{const existingKeys=new Set(next.meals.filter(x=>x.date===date&&x.copiedFrom).map(x=>x.copiedFrom));for(const item of items){if(existingKeys.has(item.id))continue;next.meals.push({...clone(item),id:makeId('meal'),date,copiedFrom:item.id})}},'nutrition:copy-yesterday');return{ok:true,count:items.length,state:saved}}
    };
    function completedExercises(exercises){
      return(Array.isArray(exercises)?exercises:[]).slice(0,80).map(exercise=>({name:String(exercise?.name||'').trim().slice(0,160),sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).slice(0,50).filter(set=>finite(set?.reps)>0&&(set.done||set.completed)).map(set=>normalizeSet({...set,done:true,completed:true}))})).filter(exercise=>exercise.name&&exercise.sets.length);
    }
    function workoutRecords(source=get()){
      const records=new Map(),today=localDate();
      for(const workout of source.workoutLogs||[]){
        if(!validDate(workout.date)||workout.date>today)continue;
        for(const exercise of workout.exercises||[])for(const set of exercise.sets||[]){
          const kg=finite(set.kg,NaN),reps=finite(set.reps,NaN);
          if(set.warmup||!(set.done||set.completed)||!Number.isFinite(kg)||kg<0||!Number.isFinite(reps)||reps<=0)continue;
          const key=String(exercise.name||'').trim().toLowerCase(),score=round(kg*(1+reps/30),2),current=records.get(key);
          if(!key||current&&(current.score>score||current.score===score&&current.date>=workout.date))continue;
          records.set(key,{exercise:String(exercise.name).trim(),kg:round(kg,2),reps:Math.round(reps),estimated1RM:score,score,date:workout.date,workoutId:workout.id});
        }
      }
      return[...records.values()].sort((a,b)=>b.score-a.score||a.exercise.localeCompare(b.exercise));
    }
    const training={
      logs:()=>get().workoutLogs,
      draft:()=>get().workoutDraft,
      templates:()=>get().savedWorkoutTemplates,
      records:()=>workoutRecords(),
      save:workout=>{
        const source=workout&&typeof workout==='object'?workout:{},date=source.date??localDate(),exercises=(Array.isArray(source.exercises)?source.exercises:[]).map(exercise=>({name:exercise?.name,sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).filter(set=>finite(set?.reps)>0).map(set=>({...set,done:true,completed:true}))})).filter(exercise=>String(exercise.name||'').trim()&&exercise.sets.length);
        if(!validDate(date)||date>localDate()||!exercises.length)return{ok:false,reason:'invalid-workout',state:get()};
        let id='';const saved=update(next=>{const item=normalizeWorkout({...source,date,exercises},next.workoutLogs.length,new Set(next.workoutLogs.map(x=>x.id)));id=item.id;next.workoutLogs.unshift(item)},'training:save');return{ok:true,id,state:saved};
      },
      saveDraft:draft=>update(next=>{const source=draft&&typeof draft==='object'?clone(draft):{};next.workoutDraft={...source,sessionId:String(source.sessionId||next.workoutDraft?.sessionId||makeId('session')),name:String(source.name||'').trim().slice(0,160),active:Boolean(source.active),exercises:(Array.isArray(source.exercises)?source.exercises:[]).slice(0,80).map(exercise=>({...exercise,name:String(exercise?.name||'').trim().slice(0,160),sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).slice(0,50).map(normalizeSet)})).filter(exercise=>exercise.name)}},'training:draft'),
      clearDraft:()=>update(next=>{next.workoutDraft={sessionId:makeId('session'),name:'',active:false,exercises:[]};next.plannedWorkout=null},'training:clear-draft'),
      saveTemplate:(template,reference)=>{
        const current=get(),existing=typeof reference==='string'?current.savedWorkoutTemplates.find(item=>item.id===reference):current.savedWorkoutTemplates[reference],candidate=normalizeTemplate(template,0,new Set(current.savedWorkoutTemplates.filter(item=>item.id!==existing?.id).map(item=>item.id)));
        if(!candidate)return{ok:false,reason:'invalid-template',state:current};
        if(existing)candidate.id=existing.id;
        let id=candidate.id;const saved=update(next=>{let index=existing?next.savedWorkoutTemplates.findIndex(item=>item.id===existing.id):-1;if(index<0)index=next.savedWorkoutTemplates.findIndex(item=>item.name.toLowerCase()===candidate.name.toLowerCase());if(index>=0){candidate.id=next.savedWorkoutTemplates[index].id;id=candidate.id;next.savedWorkoutTemplates[index]=candidate}else next.savedWorkoutTemplates.push(candidate)},'training:save-template');
        return{ok:true,id,state:saved};
      },
      removeTemplate:reference=>{const current=get(),index=typeof reference==='string'?current.savedWorkoutTemplates.findIndex(item=>item.id===reference):reference;if(index<0||!current.savedWorkoutTemplates[index])return{ok:false,reason:'not-found',state:current};const id=current.savedWorkoutTemplates[index].id,saved=update(next=>{const target=next.savedWorkoutTemplates.findIndex(item=>item.id===id);if(target>=0)next.savedWorkoutTemplates.splice(target,1);if(next.workoutDraft?.editTemplateId===id)delete next.workoutDraft.editTemplateId},'training:remove-template');return{ok:true,state:saved}},
      loadTemplate:(reference,edit=false)=>{const current=get(),item=typeof reference==='string'?current.savedWorkoutTemplates.find(template=>template.id===reference):current.savedWorkoutTemplates[reference];if(!item)return{ok:false,reason:'not-found',state:current};const draft={sessionId:makeId('session'),name:item.name,active:false,editTemplateId:edit?item.id:null,exercises:item.exercises.map(exercise=>({...clone(exercise),sets:exercise.sets.map(set=>({...set,done:false,completed:false}))}))};const saved=update(next=>{next.workoutDraft=draft;next.plannedWorkout=clone(draft)},'training:load-template');return{ok:true,state:saved}},
      removeLog:reference=>{const current=get(),index=typeof reference==='string'?current.workoutLogs.findIndex(item=>item.id===reference):reference;if(index<0||!current.workoutLogs[index])return{ok:false,reason:'not-found',state:current};const id=current.workoutLogs[index].id,saved=update(next=>{const target=next.workoutLogs.findIndex(item=>item.id===id);if(target>=0)next.workoutLogs.splice(target,1)},'training:remove-log');return{ok:true,state:saved}},
      finishDraft:draft=>{
        const exercises=completedExercises(draft?.exercises);
        if(!exercises.length)return{ok:false,state:get()};
        const completionId=String(draft?.sessionId||get().workoutDraft.sessionId||makeId('session'));
        if(get().workoutLogs.some(item=>item.completionId===completionId))return{ok:true,duplicate:true,state:get()};
        const saved=update(next=>{next.workoutLogs.unshift(normalizeWorkout({name:draft.name||'Workout',date:localDate(),createdAt:new Date().toISOString(),completionId,exercises},next.workoutLogs.length,new Set(next.workoutLogs.map(x=>x.id))));next.workoutDraft={...draft,sessionId:makeId('session'),active:false,exercises:(draft.exercises||[]).map(exercise=>({...exercise,sets:(exercise.sets||[]).map(set=>({...set,done:false,completed:false}))}))}},'training:finish');
        return{ok:true,duplicate:false,state:saved};
      }
    };
    const progress={
      weights:()=>get().weightHistory,
      metrics:type=>get().progressMetrics.filter(item=>!type||item.type===type),
      measurements:type=>get().progressMetrics.filter(item=>measurementTypes.includes(item.type)&&(!type||item.type===type)),
      photos:category=>get().photos.filter(item=>!category||item.category===category),
      upsertWeight:(value,date=localDate())=>{const weight=finite(value,NaN);if(!validDate(date)||date>localDate()||!Number.isFinite(weight)||weight<25||weight>400)return{ok:false,state:get()};const saved=update(next=>{const index=next.weightHistory.findIndex(entry=>entry[0]===date),record=[date,round(weight,1),index>=0?next.weightHistory[index][2]:makeId('weight')];if(index>=0)next.weightHistory[index]=record;else next.weightHistory.push(record);next.weightHistory.sort((a,b)=>a[0].localeCompare(b[0]));next.weight=next.weightHistory.at(-1)?.[1]??next.startWeight??null},'progress:weight');return{ok:true,state:saved}},
      removeWeight:reference=>update(next=>{const index=typeof reference==='string'?next.weightHistory.findIndex(x=>x[2]===reference):reference;if(index>=0)next.weightHistory.splice(index,1);next.weight=next.weightHistory.at(-1)?.[1]??next.startWeight??null},'progress:remove-weight'),
      upsertMetric:(type,value,date=localDate())=>{const numeric=value===''||value===null||value===undefined?NaN:finite(value,NaN),bounds=metricLimits[type];if(!validDate(date)||date>localDate()||!bounds||!Number.isFinite(numeric)||numeric<bounds[0]||numeric>bounds[1]||(type==='steps'&&!Number.isInteger(numeric)))return{ok:false,state:get()};const saved=update(next=>{const value=type==='sleep'?round(numeric,1):numeric;setMetricRecord(next,type,value,date);if(type==='sleep')syncExistingCheckinSleep(next,date,value)},'progress:metric');return{ok:true,state:saved}},
      removeMetric:reference=>update(next=>{const index=typeof reference==='string'?next.progressMetrics.findIndex(x=>x.id===reference):reference,record=next.progressMetrics[index];if(index>=0)next.progressMetrics.splice(index,1);if(record?.type==='sleep')syncExistingCheckinSleep(next,record.date,null)},'progress:remove-metric'),
      upsertMeasurement:(type,value,date=localDate())=>{const numeric=value===''||value===null||value===undefined?NaN:finite(value,NaN),bounds=measurementLimits[type];if(!validDate(date)||date>localDate()||!bounds||!Number.isFinite(numeric)||numeric<bounds[0]||numeric>bounds[1])return{ok:false,state:get()};const saved=update(next=>setMetricRecord(next,type,round(numeric,1),date),'progress:measurement');return{ok:true,state:saved}},
      removeMeasurement:reference=>update(next=>{const index=typeof reference==='string'?next.progressMetrics.findIndex(item=>item.id===reference&&measurementTypes.includes(item.type)):reference;if(index>=0&&measurementTypes.includes(next.progressMetrics[index]?.type))next.progressMetrics.splice(index,1)},'progress:remove-measurement'),
      addPhoto:item=>{const normalized=normalizePhoto({...item,date:validDate(item?.date)?item.date:localDate()},0,new Set(get().photos.map(photo=>photo.id)));if(!normalized)return{ok:false,reason:'invalid-photo',state:get()};const saved=update(next=>next.photos.unshift(normalized),'progress:add-photo');return{ok:true,id:normalized.id,state:saved}},
      updatePhoto:(reference,values)=>{const current=get(),index=typeof reference==='string'?current.photos.findIndex(item=>item.id===reference):reference;if(index<0||!current.photos[index])return{ok:false,reason:'not-found',state:current};const date=values?.date??current.photos[index].date;if(!validDate(date)||date>localDate())return{ok:false,reason:'invalid-date',state:current};const saved=update(next=>{const target=next.photos.findIndex(item=>item.id===current.photos[index].id);if(target>=0)next.photos[target]={...next.photos[target],label:String(values?.label??next.photos[target].label).trim().slice(0,160)||'Progress photo',date,category:photoCategories.includes(values?.category)?values.category:next.photos[target].category}},'progress:update-photo');return{ok:true,state:saved}},
      removePhoto:reference=>{const current=get(),index=typeof reference==='string'?current.photos.findIndex(item=>item.id===reference):reference;if(index<0||!current.photos[index])return{ok:false,reason:'not-found',state:current};const id=current.photos[index].id,saved=update(next=>{const target=next.photos.findIndex(item=>item.id===id);if(target>=0)next.photos.splice(target,1)},'progress:remove-photo');return{ok:true,state:saved}}
    };
    function recoveryLogTime(log){
      if(!validDate(log?.date)||log.date>localDate())return 0;
      const created=new Date(log.createdAt||''),createdDate=Number.isFinite(created.getTime())?localDate(created):'';
      if(createdDate===log.date)return created.getTime();
      const [year,month,day]=log.date.split('-').map(Number);
      return new Date(year,month-1,day,12).getTime();
    }
    function recoveryWorkingSets(exercise){
      return(Array.isArray(exercise?.sets)?exercise.sets:[]).filter(set=>!set.warmup&&(set.done||set.completed)&&finite(set.reps)>0);
    }
    function latestRecoverySleep(source,now){
      const candidates=[];
      for(const item of source.progressMetrics||[])if(item.type==='sleep'&&validDate(item.date)&&finite(item.value,NaN)>0)candidates.push({hours:finite(item.value),date:item.date,source:'sleep-log'});
      for(const item of source.checkinHistory||[])if(validDate(item.date)&&finite(item.sleep,NaN)>0)candidates.push({hours:finite(item.sleep),date:item.date,source:'check-in'});
      const dated=candidates.map(item=>({...item,stamp:new Date(item.date+'T00:00:00').getTime()})).filter(item=>item.stamp<=now&&now-item.stamp<=3*DAY_MS).sort((a,b)=>b.stamp-a.stamp);
      const latest=dated[0]||null;
      return latest?{...latest,add:latest.hours<6?10:latest.hours<7?5:0}:{hours:null,date:null,source:null,add:0};
    }
    function latestRecoveryWearable(source,now){
      const buckets=[source.wearableData,source.deviceMetrics,source.wearableRecovery,source.healthData].flatMap(value=>Array.isArray(value)?value:value&&typeof value==='object'?[value]:[]);
      const candidates=buckets.filter(item=>item?.connected===true&&item?.verified===true).map(item=>{const stamp=new Date(item.updatedAt||item.date||'').getTime(),readiness=finite(item.readiness??item.recoveryScore,NaN),sleepHours=finite(item.sleepHours??item.sleep,NaN);return{source:String(item.source||item.device||item.provider||'Wearable').slice(0,80),date:validDate(item.date)?item.date:localDate(stamp),updatedAt:item.updatedAt||item.date,stamp,readiness:Number.isFinite(readiness)?Math.max(0,Math.min(100,readiness)):null,sleepHours:Number.isFinite(sleepHours)&&sleepHours>0&&sleepHours<=24?sleepHours:null}}).filter(item=>Number.isFinite(item.stamp)&&item.stamp<=now&&now-item.stamp<=48*3600000).sort((a,b)=>b.stamp-a.stamp);
      const item=candidates[0]||null;
      if(!item)return null;
      return{...item,add:item.readiness===null?0:item.readiness<=35?10:item.readiness<=59?5:0};
    }
    function recoverySnapshot(source=get(),at=new Date()){
      const now=at instanceof Date?at.getTime():new Date(at).getTime(),safeNow=Number.isFinite(now)?now:Date.now(),today=localDate(safeNow),soreness=source.recoverySoreness?.date===today?clone(source.recoverySoreness):{date:today,values:{},updatedAt:null},sleep=latestRecoverySleep(source,safeNow),wearable=latestRecoveryWearable(source,safeNow),muscles={};
      const logs=(source.workoutLogs||[]).map(log=>({log,time:recoveryLogTime(log)})).filter(item=>item.time&&item.time<=safeNow).sort((a,b)=>b.time-a.time);
      for(const group of recoveryGroups){
        const records=[];
        for(const {log,time} of logs){
          const fullBody=/full\s*body|fullbody|helkropp/i.test(String(log.name||log.split||''));let sets=0,hardSets=0,volume=0,exerciseNames=[];
          for(const exercise of log.exercises||[]){if(!recoveryRules[group].test(String(exercise.name||'')))continue;const work=recoveryWorkingSets(exercise);if(!work.length)continue;sets+=work.length;hardSets+=work.filter(set=>set.failure===true||finite(set.rir,99)<=1).length;volume+=work.reduce((sum,set)=>sum+Math.max(0,finite(set.kg))*Math.max(0,finite(set.reps)),0);exerciseNames.push(String(exercise.name||'').slice(0,160))}
          if(!sets&&fullBody){const all=(log.exercises||[]).flatMap(recoveryWorkingSets);if(all.length){sets=Math.max(1,Math.round(all.length/6));hardSets=Math.round(all.filter(set=>set.failure===true||finite(set.rir,99)<=1).length/6);volume=Math.round(all.reduce((sum,set)=>sum+Math.max(0,finite(set.kg))*Math.max(0,finite(set.reps)),0)/6);exerciseNames=['Full-body workout']}}
          if(sets)records.push({workoutId:log.id,date:log.date,time,sets,hardSets,volume,source:exerciseNames[0]||log.name||'Workout',fullBody});
        }
        const last=records[0]||null,week=records.filter(record=>safeNow-record.time<=7*DAY_MS),recentSets=week.reduce((sum,record)=>sum+record.sets,0),recentVolume=week.reduce((sum,record)=>sum+record.volume,0),hardSets=last?.hardSets||0,elapsed=last?Math.max(0,(safeNow-last.time)/3600000):null,volumeAdd=Math.min(14,Math.max(0,recentSets-4)*1.5),intensityAdd=Math.min(12,hardSets*3),sorenessLevel=Math.max(0,Math.min(3,finite(soreness.values?.[group]))),sorenessAdd=[0,4,10,18][sorenessLevel],sleepAdd=sleep.add||0,wearableAdd=wearable?.add||0,base=last?.fullBody?Math.min(32,recoveryBaseHours[group]):recoveryBaseHours[group],needed=Math.round(base+volumeAdd+intensityAdd+sorenessAdd+sleepAdd+wearableAdd);let status='none';
        if(last)status=elapsed>=needed?'green':elapsed>=needed*.55?'yellow':'red';if(last&&sorenessLevel>=3)status='red';
        muscles[group]={group,last,recentSets,recentVolume,hardSets,elapsed,needed,status,volumeAdd,intensityAdd,sorenessLevel,sorenessAdd,sleepAdd,wearableAdd};
      }
      const trained=Object.values(muscles).filter(item=>item.last),totals={sets:logs.filter(item=>safeNow-item.time<=7*DAY_MS).flatMap(item=>(item.log.exercises||[]).flatMap(recoveryWorkingSets)).length,hard:logs.filter(item=>safeNow-item.time<=7*DAY_MS).flatMap(item=>(item.log.exercises||[]).flatMap(recoveryWorkingSets)).filter(set=>set.failure===true||finite(set.rir,99)<=1).length,sore:Object.values(soreness.values||{}).filter(value=>finite(value)>0).length};
      return{available:trained.length>0,generatedAt:new Date(safeNow).toISOString(),muscles,sleep,wearable,soreness,totals,evidence:{completedWorkouts:[...new Set(trained.flatMap(item=>item.last?.workoutId||[]))].length,workingSets:totals.sets,sleepLogged:Boolean(sleep.hours),sorenessLogged:totals.sore>0,wearableConnected:Boolean(wearable)}};
    }
    const recovery={
      checkins:()=>get().checkinHistory,
      snapshot:at=>recoverySnapshot(get(),at),
      soreness:(date=localDate())=>{const current=get().recoverySoreness;return current?.date===date?clone(current):{date,values:{},updatedAt:null}},
      upsertSoreness:(group,level,date=localDate())=>{const value=finite(level,NaN);if(!recoveryGroups.includes(group)||!validDate(date)||date>localDate()||!Number.isInteger(value)||value<0||value>3)return{ok:false,reason:'invalid-soreness',state:get()};const saved=update(next=>{const values=next.recoverySoreness?.date===date?{...(next.recoverySoreness.values||{})}:{};values[group]=value;next.recoverySoreness={date,values,updatedAt:new Date().toISOString()}},'recovery:soreness');return{ok:true,state:saved}},
      removeSoreness:(group,date=localDate())=>{if(!recoveryGroups.includes(group)||!validDate(date)||date>localDate())return{ok:false,reason:'invalid-soreness',state:get()};const saved=update(next=>{if(next.recoverySoreness?.date!==date)return;const values={...(next.recoverySoreness.values||{})};delete values[group];next.recoverySoreness={date,values,updatedAt:new Date().toISOString()}},'recovery:remove-soreness');return{ok:true,state:saved}},
      wearable:at=>latestRecoveryWearable(get(),at?new Date(at).getTime():Date.now()),
      upsertCheckin:entry=>{const date=entry?.date??localDate(),sleep=entry?.sleep===''||entry?.sleep===null||entry?.sleep===undefined?NaN:finite(entry.sleep,NaN),readiness=String(entry?.readiness||'');if(!validDate(date)||date>localDate()||!Number.isFinite(sleep)||sleep<0||sleep>24||!['great','okay','tired'].includes(readiness))return{ok:false,state:get()};const saved=update(next=>{const value=round(sleep,1);setMetricRecord(next,'sleep',value,date);const index=next.checkinHistory.findIndex(item=>item.date===date),record={id:index>=0?next.checkinHistory[index].id:makeId('checkin'),date,sleep:value,readiness};if(index>=0)next.checkinHistory[index]=record;else next.checkinHistory.push(record);next.checkinHistory.sort((a,b)=>a.date.localeCompare(b.date));next.checkin=next.checkinHistory.at(-1)||null},'recovery:checkin');return{ok:true,state:saved}},
      removeCheckin:reference=>update(next=>{const index=typeof reference==='string'?next.checkinHistory.findIndex(item=>item.id===reference||item.date===reference):reference,record=next.checkinHistory[index];if(index>=0)next.checkinHistory.splice(index,1);if(record)next.progressMetrics=next.progressMetrics.filter(item=>!(item.type==='sleep'&&item.date===record.date));next.checkin=next.checkinHistory.at(-1)||null},'recovery:remove-checkin')
    };
    const profile={patch:values=>update(next=>{Object.assign(next,values);if(values&&Object.prototype.hasOwnProperty.call(values,'waterMl')){const ml=finite(values.waterMl,NaN),date=localDate();if(Number.isFinite(ml)&&ml>=0&&ml<=20000){const index=next.waterHistory.findIndex(item=>item.date===date),record={id:index>=0?next.waterHistory[index].id:makeId('water'),date,ml:Math.round(ml)};if(index>=0)next.waterHistory[index]=record;else next.waterHistory.push(record)}}},'profile:patch')};
    const shopping={add:name=>update(next=>next.shoppingList.push({id:makeId('shop'),name:String(name||'').trim(),done:false}),'shopping:add'),toggle:(index,done)=>update(next=>{if(next.shoppingList[index])next.shoppingList[index].done=Boolean(done)},'shopping:toggle'),remove:index=>update(next=>{if(next.shoppingList[index])next.shoppingList.splice(index,1)},'shopping:remove')};
    const activity={all:()=>activityEvents(get()),forDate:date=>activityEvents(get()).filter(item=>item.date===date),summary:(today=localDate())=>activitySummary(get(),today)};
    return{version:SCHEMA_VERSION,get,commit,update,subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)},nutrition,training,progress,recovery,profile,shopping,activity,utils:{today:localDate,localDate,validDate,shiftDate,canonicalMeal,dailyTotals,calculateFood,normalize,recoverySnapshot,recoveryGroups,recoveryBaseHours,metricLimits,measurementLimits,measurementTypes,photoCategories,validPhotoSource,validPhotoKey,MAX_PHOTO_DATA_URL_LENGTH}};
  }
  return{SCHEMA_VERSION,createStore,normalize,dailyTotals,nutritionSummary,activityEvents,activitySummary,calculateFood,canonicalMeal,localDate,validDate,shiftDate};
});
