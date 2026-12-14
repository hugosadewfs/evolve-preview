(function(){
  const css=document.createElement('style');
  css.textContent=`
  body[data-experience="performance"] #resultStep #maintenanceResult,
  body[data-experience="performance"] #resultStep #targetResult,
  body[data-experience="performance"] #resultStep #proteinResult{color:#ddecfa!important;font-weight:900!important;text-shadow:none!important}
  body[data-experience="performance"] .v17-cal-ring .v17-ring-copy b,
  body[data-experience="performance"] .ring #nCalories{color:var(--text)!important;text-shadow:none!important}
  body[data-experience="performance"] .v17-cal-ring .v17-ring-copy span,
  body[data-experience="performance"] .ring #nutritionTarget{color:var(--muted)!important}
  .v26-shopping-entry{display:flex;align-items:center;gap:12px;padding:13px 14px;margin:0 0 14px;background:var(--surface);border:1px solid var(--line);border-radius:15px;width:100%;color:var(--text);text-align:left;cursor:pointer}
  .v26-shopping-entry .meal-icon{flex:0 0 42px;width:42px;height:42px;font-size:19px}.v26-shopping-entry span:nth-child(2){flex:1}.v26-shopping-entry b{display:block;font-size:15px}.v26-shopping-entry small{display:block;color:var(--muted);margin-top:3px;font-size:12px}.v26-shopping-entry>strong{color:var(--glow);font-size:20px}`;
  document.head.append(css);
  function addShoppingButton(){
    const page=document.getElementById('nutrition');
    if(!page||document.getElementById('shoppingEntryV26'))return;
    const button=document.createElement('button');
    button.id='shoppingEntryV26';button.className='v26-shopping-entry';button.onclick=()=>openShoppingList();
    button.innerHTML='<span class="meal-icon">▤</span><span><b>Inköpslista</b><small>Sök varor, bocka av och dela listan</small></span><strong>›</strong>';
    page.querySelector('.nav-title')?.insertAdjacentElement('afterend',button);
  }
  if(document.getElementById('nutrition')?.classList.contains('active'))addShoppingButton();
})();
