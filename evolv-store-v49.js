(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root&&root.document){
    root.Evolv=root.Evolv||{};
    const adapter={
      read:()=>state,
      write:next=>{
        state=next;
        localStorage.setItem('evolvDemo',JSON.stringify(next));
        try{
          if(next.profileId){
            const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');
            profiles[next.profileId]=JSON.parse(JSON.stringify(next));
            localStorage.setItem('evolvProfiles',JSON.stringify(profiles));
          }
        }catch(error){}
      }
    };
    root.Evolv.core=api;
    root.Evolv.store=api.createStore(adapter);
    root.Evolv.store.commit('v49-bootstrap');
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SCHEMA_VERSION=49;
  const clone=value=>JSON.parse(JSON.stringify(value??{}));
  const finite=value=>Number.isFinite(Number(value))?Number(value):0;
  const round=(value,precision=1)=>{const scale=10**precision;return Math.round(finite(value)*scale)/scale};
  const today=()=>{const d=new Date(Date.now()-new Date().getTimezoneOffset()*60000);return d.toISOString().slice(0,10)};
  const canonicalMeal=value=>{const v=String(value||'').toLowerCase();if(v.includes('break')||v.includes('fruk'))return'Breakfast';if(v.includes('lunch'))return'Lunch';if(v.includes('dinner')||v.includes('middag'))return'Dinner';return'Snack'};
  const makeId=prefix=>prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  function normalizeMeal(item,index){
    const source=item&&typeof item==='object'?item:{};
    return {...source,id:String(source.id||makeId('meal')+'-'+index),n:String(source.n||source.name||'Food'),m:canonicalMeal(source.m||source.meal),date:/^\d{4}-\d{2}-\d{2}$/.test(source.date||'')?source.date:today(),cal:Math.max(0,round(source.cal??source.calories,1)),p:Math.max(0,round(source.p??source.protein,1)),c:Math.max(0,round(source.c??source.carbs,1)),f:Math.max(0,round(source.f??source.fat,1))};
  }
  function normalizeSet(set){const source=set&&typeof set==='object'?set:{};return{...source,kg:Math.max(0,round(source.kg,1)),reps:Math.max(0,Math.round(finite(source.reps))),rir:Math.max(0,round(source.failure?0:(source.rir??2),1)),failure:Boolean(source.failure),completed:Boolean(source.completed??source.done)}}
  function normalizeWorkout(item,index){
    const source=item&&typeof item==='object'?item:{};
    const createdAt=source.createdAt&&Number.isFinite(new Date(source.createdAt).getTime())?source.createdAt:new Date().toISOString();
    return{...source,id:String(source.id||makeId('workout')+'-'+index),name:String(source.name||'Workout'),date:/^\d{4}-\d{2}-\d{2}$/.test(source.date||'')?source.date:createdAt.slice(0,10),createdAt,exercises:(Array.isArray(source.exercises)?source.exercises:[]).map(exercise=>({...exercise,name:String(exercise?.name||'Exercise'),sets:(Array.isArray(exercise?.sets)?exercise.sets:[]).map(normalizeSet)}))};
  }
  function normalizeWeight(entry){
    if(Array.isArray(entry)){
      let date=String(entry[0]||'');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){
        const months={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
        const match=date.toLowerCase().match(/^(\d{1,2})\s+([a-z]+)$/);
        if(match&&months[match[2]]){let year=new Date().getFullYear();date=year+'-'+String(months[match[2]]).padStart(2,'0')+'-'+match[1].padStart(2,'0');if(date>today())date=(year-1)+date.slice(4)}
        else if(date==='Start')date=today();
      }
      return[date,finite(entry[1]),entry[2]].filter(value=>value!==undefined);
    }
    if(entry&&typeof entry==='object')return[String(entry.date||''),finite(entry.value??entry.weight),entry.note].filter(value=>value!==undefined);
    return null;
  }
  function dailyTotals(meals,date=today()){
    return(Array.isArray(meals)?meals:[]).filter(item=>item.date===date).reduce((sum,item)=>({cal:sum.cal+finite(item.cal),protein:sum.protein+finite(item.p),carbs:sum.carbs+finite(item.c),fat:sum.fat+finite(item.f)}),{cal:0,protein:0,carbs:0,fat:0});
  }
  function normalize(raw){
    const next=clone(raw);
    next.schemaVersion=SCHEMA_VERSION;
    next.meals=(Array.isArray(next.meals)?next.meals:[]).map(normalizeMeal);
    next.workoutLogs=(Array.isArray(next.workoutLogs)?next.workoutLogs:[]).map(normalizeWorkout);
    next.weightHistory=(Array.isArray(next.weightHistory)?next.weightHistory:[]).map(normalizeWeight).filter(Boolean).filter(entry=>entry[1]>=25&&entry[1]<=400);
    next.shoppingList=(Array.isArray(next.shoppingList)?next.shoppingList:[]).map((item,index)=>typeof item==='string'?{id:makeId('shop')+'-'+index,name:item,done:false}:{...item,id:String(item?.id||makeId('shop')+'-'+index),name:String(item?.name||''),done:Boolean(item?.done)}).filter(item=>item.name.trim());
    next.workoutDraft=next.workoutDraft&&typeof next.workoutDraft==='object'?next.workoutDraft:{name:'',exercises:[],active:false};
    const totals=dailyTotals(next.meals);
    next.cal=Math.round(totals.cal);next.protein=round(totals.protein);next.carbs=round(totals.carbs);next.fat=round(totals.fat);
    return next;
  }
  function createStore(adapter){
    if(!adapter||typeof adapter.read!=='function'||typeof adapter.write!=='function')throw new Error('A read/write adapter is required');
    const listeners=new Set();
    const get=()=>normalize(adapter.read());
    function emit(next,reason){listeners.forEach(listener=>listener(clone(next),reason))}
    function commit(reason='commit'){const next=normalize(adapter.read());adapter.write(next);emit(next,reason);return clone(next)}
    function update(mutator,reason){const next=get();mutator(next);const normalized=normalize(next);adapter.write(normalized);emit(normalized,reason);return clone(normalized)}
    const nutrition={
      totals:date=>dailyTotals(get().meals,date),
      add:item=>update(next=>next.meals.push(normalizeMeal(item,next.meals.length)),'nutrition:add'),
      update:(index,item)=>update(next=>{if(next.meals[index])next.meals[index]=normalizeMeal({...next.meals[index],...item},index)},'nutrition:update'),
      remove:index=>update(next=>{if(next.meals[index])next.meals.splice(index,1)},'nutrition:remove')
    };
    const training={
      save:workout=>update(next=>next.workoutLogs.unshift(normalizeWorkout(workout,next.workoutLogs.length)),'training:save'),
      finishDraft:draft=>{
        const exercises=(draft?.exercises||[]).map(exercise=>({name:exercise.name,sets:(exercise.sets||[]).filter(set=>(set.done||set.completed)&&finite(set.reps)>0).map(set=>normalizeSet({...set,completed:true}))})).filter(exercise=>exercise.sets.length);
        if(!exercises.length)return{ok:false,state:get()};
        const saved=update(next=>{next.workoutLogs.unshift(normalizeWorkout({name:draft.name||'Workout',date:today(),createdAt:new Date().toISOString(),exercises},next.workoutLogs.length));next.workoutDraft={...draft,active:false,exercises:(draft.exercises||[]).map(exercise=>({...exercise,sets:(exercise.sets||[]).map(set=>({...set,done:false,completed:false}))}))}},'training:finish');
        return{ok:true,state:saved};
      }
    };
    const progress={
      weights:()=>get().weightHistory.map(normalizeWeight).filter(Boolean),
      upsertWeight:(value,date=today())=>{const weight=finite(value);if(weight<25||weight>400)return{ok:false,state:get()};const saved=update(next=>{const index=next.weightHistory.findIndex(entry=>entry[0]===date);const record=[date,round(weight,1)];if(index>=0)next.weightHistory[index]=record;else next.weightHistory.push(record);next.weightHistory.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));next.weight=weight},'progress:weight');return{ok:true,state:saved}}
    };
    const profile={patch:values=>update(next=>Object.assign(next,values),'profile:patch')};
    const shopping={
      add:name=>update(next=>next.shoppingList.push({id:makeId('shop'),name:String(name||'').trim(),done:false}),'shopping:add'),
      toggle:(index,done)=>update(next=>{if(next.shoppingList[index])next.shoppingList[index].done=Boolean(done)},'shopping:toggle'),
      remove:index=>update(next=>{if(next.shoppingList[index])next.shoppingList.splice(index,1)},'shopping:remove')
    };
    return{version:SCHEMA_VERSION,get,commit,update,subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)},nutrition,training,progress,profile,shopping,utils:{today,canonicalMeal,dailyTotals,normalize}};
  }
  return{SCHEMA_VERSION,createStore,normalize,dailyTotals,canonicalMeal};
});
