(function(){
'use strict';
const app=window.Evolv;if(!app?.store)return;const store=app.store;app.modules=app.modules||{};app.modules.progress={name:'progress',store:store.progress};
function saveWeight(value){const result=store.progress.upsertWeight(value);if(!result.ok){window.toast?.('Ange en realistisk vikt mellan 25 och 400 kg.');return false}document.querySelector('.v30-modal')?.remove();if(typeof window.go==='function')window.go(document.querySelector('.screen.active')?.id||'progress');window.toast?.('Vikten har sparats.');return true}
window.v30SaveWeight=()=>saveWeight(document.getElementById('v30Weight')?.value);
window.addWeightEntry=function(){const input=document.getElementById('weightEntry');if(saveWeight(input?.value)&&input)input.value=''};
window.weightEntries=()=>store.progress.weights();
window.v30SaveMetric=function(type){
 const raw=document.getElementById('v30Metric')?.value.trim(),value=Number(raw),limits={sleep:[0,24],steps:[0,100000],waist:[20,300]};
 const bounds=limits[type];if(!raw||!Number.isFinite(value)||!bounds||value<bounds[0]||value>bounds[1]){window.toast?.('Ange ett giltigt värde'+(bounds?' mellan '+bounds[0]+' och '+bounds[1]:'')+'.');return}
 if(type==='steps'&&!Number.isInteger(value)){window.toast?.('Ange antal steg som ett heltal.');return}
 const date=store.utils?.today?.()||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10),result=store.progress.upsertMetric?.(type,value,date);
 if(result&&!result.ok){window.toast?.('Värdet kunde inte sparas. Kontrollera uppgiften.');return}
 if(!result)store.profile.patch({progressMetrics:[...(state.progressMetrics||[]).filter(x=>!(x.type===type&&x.date===date)),{type,value,date}]});
 document.querySelector('.v30-modal')?.remove();window.toast?.('Mätningen har sparats.');
};
})();
