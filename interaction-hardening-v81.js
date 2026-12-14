(function(){
'use strict';
const addExercise=/^(\+|＋)?\s*(add exercise|lägg till övning|añadir ejercicio|übung hinzufügen)$/i;
function openExercisePicker(){
  if(document.getElementById('evolvExerciseLibrary'))return;
  if(window.EvolvExerciseLibrary?.open){
    window.EvolvExerciseLibrary.open(name=>window.v30ChooseExercise?.(name));
    return;
  }
  window.v30ExercisePicker?.();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('#training button');
  if(!button||button.closest('#evolvExerciseLibrary')||!addExercise.test(button.textContent.trim()))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  openExercisePicker();
},true);
function hardenButtons(root=document){
  root.querySelectorAll('button:not([type])').forEach(button=>button.type='button');
  root.querySelectorAll('#training button').forEach(button=>{
    if(addExercise.test(button.textContent.trim())){
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls','evolvExerciseLibrary');
    }
  });
}
let queued=false;
new MutationObserver(()=>{
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;hardenButtons()});
}).observe(document.body,{childList:true,subtree:true});
hardenButtons();
window.EvolvInteractions={openExercisePicker,hardenButtons};
})();
