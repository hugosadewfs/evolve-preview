(function(){
  const style=document.createElement('style');
  style.textContent=`
    body[data-experience=balanced] .tab[data-tab=coach],body[data-experience=simple] .tab[data-tab=coach]{display:none!important}
    body[data-experience=balanced] .tabs,body[data-experience=simple] .tabs{justify-content:space-around}
    body[data-experience=balanced] #dashboard [onclick*="coach"],body[data-experience=simple] #dashboard [onclick*="coach"]{display:none!important}
    body[data-experience=balanced] #trainingTools .training-tool-grid{display:block}
    body[data-experience=balanced] #trainingTools .training-tool-grid button{width:100%;font-size:13px;min-height:44px}
    .balanced-health-card{background:linear-gradient(145deg,color-mix(in srgb,var(--blue) 10%,var(--surface)),var(--surface));border-color:color-mix(in srgb,var(--blue) 28%,var(--line))!important}
    .health-tracker{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:13px}
    .health-stat{background:var(--raised);border-radius:13px;padding:12px}
    .health-stat b{display:block;font-size:20px;margin:4px 0}.health-stat small{color:var(--muted)}
    .health-controls{display:grid;grid-template-columns:42px 1fr 42px;gap:5px;margin-top:9px}
    .health-controls button{height:40px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--glow);font-size:18px;font-weight:900}
    .health-controls span{display:grid;place-items:center;font-size:11px;color:var(--muted)}
    .balanced-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
    .balanced-actions button{min-height:44px;padding:9px;font-size:12px}
    #shoppingListModal .shopping-items{display:grid;gap:8px;margin:13px 0}
    #shoppingListModal .shopping-row{display:flex;gap:8px;align-items:center;background:var(--raised);padding:10px;border-radius:10px}
    #shoppingListModal .shopping-row input[type=text]{margin:0;flex:1}
  `;
  document.head.appendChild(style);

  function save(){localStorage.setItem('evolvDemo',JSON.stringify(state))}
  function escapeText(value){return String(value||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
  function mode(){return state.experienceMode||'performance'}
  function trainingToolsForMode(){
    const box=document.getElementById('trainingTools');if(!box)return;
    if(mode()==='balanced')box.innerHTML='<div class="eyebrow">Träningsverktyg</div><div class="training-tool-grid"><button class="button secondary" onclick="openWorkoutFolder()">▣ Sparade pass</button></div>';
    if(mode()==='performance')box.innerHTML='<div class="eyebrow">Grow your training</div><div class="training-tool-grid"><button class="button secondary" onclick="openTool(\'program\')">✦ Program</button><button class="button secondary" onclick="openTool(\'pr\')">🏆 PR</button><button class="button secondary" onclick="openWorkoutFolder()">▣ Sparade pass</button></div>';
  }
  function wellnessCard(){
    document.getElementById('balancedHealthTools')?.remove();
    if(mode()!=='balanced')return;
    const page=document.getElementById('nutrition'),anchor=document.getElementById('nutritionTools')||page.querySelector('.macro-row');if(!page||!anchor)return;
    const water=Number(state.waterMl||0),produce=Number(state.produceServings||0);
    const card=document.createElement('div');card.id='balancedHealthTools';card.className='card balanced-health-card';
    card.innerHTML='<div class="eyebrow">Vardagshälsa</div><h2 style="margin-top:7px">Dagens balans</h2><p class="muted">Följ vätska och frukt eller grönsaker utan att behöva räkna allt.</p><div class="health-tracker"><div class="health-stat"><span class="muted">Vatten</span><b>'+water+' ml</b><small>Frivilligt mål: 2 000 ml</small><div class="health-controls"><button aria-label="Minska vatten" onclick="updateWater(-250)">−</button><span>250 ml</span><button aria-label="Öka vatten" onclick="updateWater(250)">+</button></div></div><div class="health-stat"><span class="muted">Frukt & grönt</span><b>'+produce+' portioner</b><small>Enkel daglig översikt</small><div class="health-controls"><button aria-label="Minska portion" onclick="updateProduce(-1)">−</button><span>1 portion</span><button aria-label="Öka portion" onclick="updateProduce(1)">+</button></div></div></div><div class="balanced-actions"><button class="button secondary" onclick="openTool(\'mealplan\')">Planera måltider</button><button class="button secondary" onclick="openShoppingList()">Inköpslista</button></div>';
    anchor.insertAdjacentElement('afterend',card);
  }
  window.updateWater=function(delta){state.waterMl=Math.max(0,Number(state.waterMl||0)+delta);save();wellnessCard();toast('Vatten uppdaterat.')};
  window.updateProduce=function(delta){state.produceServings=Math.max(0,Number(state.produceServings||0)+delta);save();wellnessCard();toast('Dagens portioner är uppdaterade.')};
  window.openShoppingList=function(){
    let modal=document.getElementById('shoppingListModal');if(!modal){modal=document.createElement('div');modal.id='shoppingListModal';modal.className='modal-wrap';document.body.append(modal)}
    const items=Array.isArray(state.shoppingList)?state.shoppingList:[];
    modal.innerHTML='<div class="modal"><div class="handle"></div><h2>Inköpslista</h2><p class="muted">Sparas på den här enheten.</p><div style="display:flex;gap:8px;margin-top:12px"><input id="shoppingInput" placeholder="Lägg till livsmedel" style="margin:0"><button class="button" onclick="addShoppingItem()">Lägg till</button></div><div class="shopping-items">'+(items.length?items.map((x,i)=>'<div class="shopping-row"><input type="checkbox" '+(x.done?'checked':'')+' onchange="toggleShoppingItem('+i+',this.checked)"><span style="flex:1;'+(x.done?'text-decoration:line-through;opacity:.6':'')+'">'+escapeText(x.name)+'</span><button class="text-btn" onclick="removeShoppingItem('+i+')">Ta bort</button></div>').join(''):'<div class="empty">Listan är tom.</div>')+'</div><button class="text-btn" style="width:100%" onclick="document.getElementById(\'shoppingListModal\').classList.remove(\'open\')">Stäng</button></div>';
    modal.classList.add('open');
  };
  window.addShoppingItem=function(){const input=document.getElementById('shoppingInput'),name=input.value.trim();if(!name)return;state.shoppingList=Array.isArray(state.shoppingList)?state.shoppingList:[];state.shoppingList.push({name,done:false});save();openShoppingList()};
  window.toggleShoppingItem=function(i,done){state.shoppingList[i].done=done;save();openShoppingList()};
  window.removeShoppingItem=function(i){state.shoppingList.splice(i,1);save();openShoppingList()};
  function applyModeFeatures(){
    trainingToolsForMode();wellnessCard();
    if(mode()!=='performance'&&document.getElementById('coach')?.classList.contains('active'))window.go('dashboard');
  }
  const oldChange=window.changeExperience;
  window.changeExperience=function(next){oldChange(next);applyModeFeatures();if(next!=='performance'&&document.getElementById('coach')?.classList.contains('active'))window.go('dashboard')};
  const balanced=document.querySelector('#experienceStep [data-mode=balanced] small');if(balanced)balanced.textContent='Mer stöd för kost och vardagshälsa, lugnare träning och ingen Coach-flik.';
  const simple=document.querySelector('#experienceStep [data-mode=simple] small');if(simple)simple.textContent='Enkel mat- och träningslogg utan Coach eller avancerade verktyg.';
  applyModeFeatures();
})();
