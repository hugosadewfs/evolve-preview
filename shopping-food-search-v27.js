(function(){
  const foods=[
    ['Kycklingfilé','Protein'],['Kycklingfärs','Protein'],['Nötfärs','Protein'],['Fläskfilé','Protein'],['Lax','Protein'],['Torsk','Protein'],['Tonfisk','Protein'],['Räkor','Protein'],['Ägg','Protein'],['Kalkonpålägg','Protein'],
    ['Kvarg naturell','Mejeri'],['Keso','Mejeri'],['Grekisk yoghurt','Mejeri'],['Proteinyoghurt','Mejeri'],['Mjölk','Mejeri'],['Havredryck','Mejeri'],['Sojadryck','Mejeri'],['Ost','Mejeri'],['Smör','Mejeri'],['Crème fraiche','Mejeri'],
    ['Banan','Frukt'],['Äpple','Frukt'],['Päron','Frukt'],['Apelsin','Frukt'],['Mango','Frukt'],['Ananas','Frukt'],['Kiwi','Frukt'],['Vindruvor','Frukt'],['Jordgubbar','Frukt'],['Blåbär','Frukt'],
    ['Broccoli','Grönt'],['Blomkål','Grönt'],['Paprika','Grönt'],['Tomat','Grönt'],['Gurka','Grönt'],['Morötter','Grönt'],['Spenat','Grönt'],['Sallad','Grönt'],['Avokado','Grönt'],['Gul lök','Grönt'],['Vitlök','Grönt'],['Champinjoner','Grönt'],
    ['Potatis','Kolhydrater'],['Sötpotatis','Kolhydrater'],['Ris','Kolhydrater'],['Basmatiris','Kolhydrater'],['Pasta','Kolhydrater'],['Fullkornspasta','Kolhydrater'],['Havregryn','Kolhydrater'],['Quinoa','Kolhydrater'],['Couscous','Kolhydrater'],['Nudlar','Kolhydrater'],
    ['Fullkornsbröd','Bröd'],['Knäckebröd','Bröd'],['Tortillabröd','Bröd'],['Pitabröd','Bröd'],['Bagel','Bröd'],['Hamburgerbröd','Bröd'],
    ['Tofu','Vegetariskt'],['Tempeh','Vegetariskt'],['Kidneybönor','Vegetariskt'],['Kikärtor','Vegetariskt'],['Linser','Vegetariskt'],['Vegofärs','Vegetariskt'],['Falafel','Vegetariskt'],
    ['Olivolja','Skafferi'],['Rapsolja','Skafferi'],['Krossade tomater','Skafferi'],['Kokosmjölk','Skafferi'],['Tacosås','Skafferi'],['Jordnötssmör','Skafferi'],['Mandel','Skafferi'],['Cashewnötter','Skafferi'],['Chiafrön','Skafferi'],['Kaffe','Skafferi'],
    ['Mineralvatten','Dryck'],['Juice','Dryck'],['Kaffe latte','Dryck'],['Proteindryck','Dryck'],['Sockerfri läsk','Dryck'],
    ['Frysta grönsaker','Fryst'],['Frysta bär','Fryst'],['Pommes frites','Fryst'],['Glass','Fryst'],
    ['Müsli','Frukost'],['Cornflakes','Frukost'],['Granola','Frukost'],['Sylt','Frukost'],
    ['Mörk choklad','Mellanmål'],['Riskakor','Mellanmål'],['Proteinbar','Mellanmål'],['Popcorn','Mellanmål']
  ].map(([name,category])=>({name,category,search:(name+' '+category).toLocaleLowerCase('sv-SE')}));

  const aliases={chicken:'kyckling',beef:'nötfärs',salmon:'lax',fish:'torsk',eggs:'ägg',milk:'mjölk',yogurt:'yoghurt',fruit:'frukt',vegetables:'grönt',rice:'ris',bread:'bröd',beans:'bönor',oats:'havregryn',potato:'potatis'};
  const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const categories=['Alla','Protein','Mejeri','Frukt','Grönt','Kolhydrater','Bröd','Vegetariskt','Skafferi','Dryck','Fryst','Frukost','Mellanmål'];
  let activeCategory='Alla';

  function normalized(value){const raw=String(value||'').trim().toLocaleLowerCase('sv-SE');return aliases[raw]||raw}
  function addResult(out,item){const button=document.createElement('button');button.className='v24-product';button.type='button';const copy=document.createElement('span'),name=document.createElement('b'),meta=document.createElement('small'),plus=document.createElement('b');name.textContent=item.name;meta.textContent=item.category;plus.textContent='+';copy.append(name,meta);button.append(copy,plus);button.addEventListener('click',()=>window.addStoreProductV24(item.name));out.append(button)}

  window.searchStoresV24=function(value){
    const out=document.getElementById('storeResultsV24');if(!out)return;
    const q=normalized(value),matches=foods.filter(x=>(activeCategory==='Alla'||x.category===activeCategory)&&(!q||x.search.includes(q))).slice(0,24);
    out.replaceChildren();
    if(!q&&activeCategory==='Alla'){const hint=document.createElement('div');hint.className='v27-search-hint';hint.textContent='Skriv ett livsmedel eller välj en kategori.';out.append(hint);return}
    matches.forEach(x=>addResult(out,x));
    if(q&&!matches.some(x=>x.name.toLocaleLowerCase('sv-SE')===q)){
      const custom=document.createElement('button');custom.className='v27-custom-food';custom.type='button';custom.innerHTML='<span><b>Lägg till “'+esc(String(value).trim())+'”</b><small>Egen vara</small></span><b>+</b>';custom.addEventListener('click',()=>window.addStoreProductV24(String(value).trim()));out.append(custom)
    }
    if(!out.children.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='Inga varor i den här kategorin.';out.append(empty)}
  };

  window.filterShoppingCategoryV27=function(category,button){activeCategory=category;document.querySelectorAll('.v27-food-chip').forEach(x=>x.classList.toggle('active',x===button));window.searchStoresV24(document.getElementById('storeSearchV24')?.value||'')};

  const originalOpen=window.openShoppingList;
  window.openShoppingList=function(){
    originalOpen();activeCategory='Alla';
    const modal=document.getElementById('shoppingListModal');if(!modal)return;
    const label=modal.querySelector('.v24-field span');if(label)label.textContent='Sök bland mat och livsmedel';
    const search=modal.querySelector('#storeSearchV24');if(search)search.placeholder='Sök t.ex. kyckling, pasta, banan eller mjölk';
    const field=search?.closest('.v24-field');if(field){const chips=document.createElement('div');chips.className='v27-food-chips';chips.setAttribute('aria-label','Matkategorier');categories.forEach((category,index)=>{const b=document.createElement('button');b.type='button';b.className='v27-food-chip'+(index===0?' active':'');b.textContent=category;b.onclick=()=>window.filterShoppingCategoryV27(category,b);chips.append(b)});field.insertAdjacentElement('afterend',chips)}
    const notice=modal.querySelector('.notice');if(notice)notice.textContent='Hittar du inte varan kan du skriva namnet och lägga till den som en egen vara.';
  };

  const css=document.createElement('style');css.textContent=`
    .v27-food-chips{display:flex;gap:7px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.v27-food-chips::-webkit-scrollbar{display:none}
    .v27-food-chip{flex:0 0 auto;min-height:38px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;background:var(--raised);color:var(--text);font-weight:750}
    .v27-food-chip.active{background:var(--blue);border-color:var(--blue);color:white}.v27-search-hint{padding:14px 4px;color:var(--muted);font-size:14px}
    .v27-custom-food{width:100%;display:flex;justify-content:space-between;align-items:center;border:1px dashed var(--blue);border-radius:11px;background:color-mix(in srgb,var(--blue) 8%,transparent);color:var(--text);padding:12px;text-align:left;margin-top:8px}.v27-custom-food small{display:block;color:var(--muted);margin-top:3px}.v27-custom-food>b{color:var(--glow);font-size:20px}
    #storeResultsV24{max-height:290px;overflow-y:auto;margin-bottom:10px}
  `;document.head.append(css);
})();
