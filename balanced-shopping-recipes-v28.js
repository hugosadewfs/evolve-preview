(function(){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* Balanced Health: keep the training page calm and remove performance split/logging UI. */
  function applyBalancedTraining(){
    const balanced=(state.experienceMode||'performance')==='balanced',page=document.getElementById('training');if(!page)return;
    page.classList.toggle('v28-balanced-training',balanced);
    if(balanced)document.getElementById('splitLibraryV24')?.remove();
  }
  const previousChange=window.changeExperience;window.changeExperience=function(mode){previousChange(mode);applyBalancedTraining()};
  applyBalancedTraining();

  /* Broad product-variant catalogue for the shopping list. */
  const groups={
    kvarg:['Arla Kvarg naturell 0,2%','Lindahls Kvarg naturell','Lindahls Kvarg vanilj','Lindahls Kvarg hallon','Lindahls Kvarg citron','ICA Kvarg naturell','ICA Kvarg vanilj','Garant Kvarg naturell','Garant Kvarg hallon','Coop Kvarg naturell','Valio laktosfri kvarg naturell','Skyr naturell','Skyr vanilj'],
    yoghurt:['Grekisk yoghurt 0%','Grekisk yoghurt 10%','Turkisk yoghurt','Naturell yoghurt 3%','Laktosfri yoghurt','Proteinyoghurt vanilj','Proteinyoghurt blåbär','Sojayoghurt naturell','Havreyoghurt naturell'],
    mjölk:['Mellanmjölk 1,5%','Lättmjölk 0,5%','Standardmjölk 3%','Laktosfri mellanmjölk','Proteindryck choklad','Havredryck','Sojadryck','Mandeldryck'],
    kyckling:['Kycklingfilé färsk','Kycklingfilé fryst','Kycklinginnerfilé','Kycklinglårfilé','Kycklingklubbor','Kycklingfärs','Kycklingstrimlor','Grillad kyckling','Kalkonfilé'],
    kött:['Nötfärs 5%','Nötfärs 10%','Nötfärs 12%','Blandfärs','Högrevsfärs','Lövbiff','Ryggbiff','Fläskfilé','Fläskfärs','Köttbullar'],
    fisk:['Laxfilé färsk','Laxfilé fryst','Torskfilé','Sejfilé','Tonfisk i vatten','Tonfisk i olja','Makrill i tomatsås','Räkor skalade','Fiskburgare'],
    pasta:['Spaghetti','Penne','Fusilli','Tagliatelle','Fullkornspasta','Färsk pasta','Bönpasta','Linspasta','Glutenfri pasta','Protein pasta'],
    ris:['Basmatiris','Jasminris','Fullkornsris','Sushiris','Parboiled ris','Snabbris','Blomkålsris','Risgryn'],
    bröd:['Fullkornsbröd','Rågbröd','Surdegsbröd','Formfranska','Knäckebröd','Proteinbröd','Glutenfritt bröd','Tortillabröd','Pitabröd','Hamburgerbröd'],
    frukt:['Banan','Royal Gala äpple','Granny Smith äpple','Päron','Apelsin','Clementin','Mango','Ananas','Kiwi','Vindruvor gröna','Vindruvor röda','Jordgubbar','Blåbär','Hallon'],
    grönt:['Broccoli','Blomkål','Röd paprika','Gul paprika','Tomat','Körsbärstomat','Gurka','Morötter','Babyspenat','Romansallad','Avokado','Gul lök','Rödlök','Vitlök','Champinjoner'],
    dryck:['Mineralvatten naturell','Mineralvatten citron','Apelsinjuice','Äppeljuice','Smoothie mango','Kaffe','Koffeinfritt kaffe','Te','Proteindryck vanilj','Sockerfri läsk','Kombucha'],
    vegetariskt:['Naturell tofu','Rökt tofu','Tempeh','Vegofärs','Kidneybönor','Svarta bönor','Kikärtor','Röda linser','Gröna linser','Falafel','Vegoburgare'],
    frukost:['Havregryn','Fiberhavregryn','Müsli nötter','Granola','Cornflakes','Chiafrön','Jordnötssmör','Sylt','Riskakor','Proteinbar']
  };
  const terms={kvarg:['kvarg','quark','skyr'],yoghurt:['yoghurt','yogurt'],mjölk:['mjölk','milk','havredryck','sojadryck'],kyckling:['kyckling','chicken','kalkon'],kött:['kött','nöt','färs','beef','fläsk'],fisk:['fisk','lax','torsk','tonfisk','räkor','fish','salmon'],pasta:['pasta','spaghetti','penne'],ris:['ris','rice'],bröd:['bröd','bread','tortilla','pita'],frukt:['frukt','fruit','äpple','banan','bär'],grönt:['grönt','grönsak','vegetable','broccoli','tomat'],dryck:['dryck','drink','juice','kaffe','vatten','läsk'],vegetariskt:['vegetar','vegan','tofu','bönor','linser'],frukost:['frukost','breakfast','havre','müsli','granola']};
  const allProducts=Object.entries(groups).flatMap(([family,names])=>names.map(name=>({name,family,search:(name+' '+family+' '+terms[family].join(' ')).toLocaleLowerCase('sv-SE')})));
  let productPage=1,lastProductQuery='';
  function productButton(item){const b=document.createElement('button');b.className='v24-product';b.type='button';const text=document.createElement('span'),name=document.createElement('b'),meta=document.createElement('small'),plus=document.createElement('b');name.textContent=item.name;meta.textContent='Mat · '+item.family.charAt(0).toUpperCase()+item.family.slice(1);plus.textContent='+';text.append(name,meta);b.append(text,plus);b.onclick=()=>window.addStoreProductV24(item.name);return b}
  window.searchStoresV24=function(value,append){
    const out=document.getElementById('storeResultsV24');if(!out)return;const q=String(value||'').trim().toLocaleLowerCase('sv-SE');
    if(!append){productPage=1;lastProductQuery=q;out.replaceChildren()}else productPage++;
    if(!q){out.innerHTML='<div class="v27-search-hint">Sök efter en matvara, råvara eller dryck.</div>';return}
    const hits=allProducts.filter(x=>x.search.includes(q));const start=(productPage-1)*12;hits.slice(start,start+12).forEach(x=>out.append(productButton(x)));
    if(hits.length>start+12){const more=document.createElement('button');more.className='v28-more';more.type='button';more.textContent='Visa fler produkter';more.onclick=()=>{more.remove();window.searchStoresV24(lastProductQuery,true)};out.append(more)}
    if(productPage===1&&!hits.some(x=>x.name.toLocaleLowerCase('sv-SE')===q)){
      const own=document.createElement('button');own.className='v27-custom-food';own.type='button';own.innerHTML='<span><b>Lägg till “'+esc(String(value).trim())+'”</b><small>Egen matvara</small></span><b>+</b>';own.onclick=()=>window.addStoreProductV24(String(value).trim());out.append(own)
    }
  };

  /* Large combinational recipe explorer with search, filters and continuous paging. */
  const proteins=[['Kyckling',34,180,'🍗'],['Lax',30,240,'🐟'],['Nötfärs',32,230,'🥩'],['Kalkon',35,175,'🍗'],['Tofu',22,170,'🥬'],['Kikärtor',16,190,'🫘'],['Ägg',24,210,'🍳'],['Räkor',30,150,'🍤']];
  const bases=[['ris',55,250],['pasta',62,285],['potatis',42,210],['quinoa',44,245],['nudlar',58,270],['couscous',52,235],['tortilla',48,240],['sallad',18,105]];
  const styles=[['medelhavsbowl','Lunch'],['krämig vardagsmiddag','Middag'],['snabb wok','Snabbt'],['meal-prep bowl','Meal prep'],['taco bowl','Middag'],['örtig plåtmat','Middag'],['proteinrik wrap','Lunch'],['fräsch power bowl','Efter träning']];
  const recipeCatalog=[];proteins.forEach((p,pi)=>bases.forEach((b,bi)=>styles.forEach((s,si)=>{const vegetarian=['Tofu','Kikärtor','Ägg'].includes(p[0]),cal=p[2]+b[2]+40+(si%3)*25;recipeCatalog.push({name:p[0]+' '+s[0]+' med '+b[0],cat:[s[1],vegetarian?'Vegetariskt':'Proteinrikt',cal<500?'Under 500 kcal':'Mättande',bi%2?'Vardagsmat':'Enkelt'],cal,p:p[1]+(bi%3)*2,c:b[1],icon:p[3],steps:['Förbered '+b[0]+' enligt förpackningen.','Tillaga '+p[0].toLocaleLowerCase('sv-SE')+' och smaksätt efter smak.','Lägg upp tillsammans, komplettera med grönsaker och servera.']})})));
  let recipeFilter='Alla',recipePage=1;
  window.openRecipes=function(){const modal=document.getElementById('recipeModal');modal.classList.add('open');const title=modal.querySelector('h2');if(title)title.textContent='Sök recept';const intro=modal.querySelector('p.muted');if(intro)intro.textContent='Sök bland hundratals kombinationer och fortsätt med Visa fler.';const search=document.getElementById('recipeSearch');search.placeholder='Sök kyckling, pasta, vegetarisk, snabb…';const cats=document.getElementById('recipeCats');cats.innerHTML=['Alla','Proteinrikt','Vegetariskt','Under 500 kcal','Snabbt','Lunch','Middag','Meal prep'].map((x,i)=>'<button class="'+(i?'':'active')+'" onclick="setRecipeCategoryV28(\''+x+'\',this)">'+x+'</button>').join('');recipeFilter='Alla';recipePage=1;window.renderRecipes()};
  window.setRecipeCategoryV28=function(category,button){recipeFilter=category;recipePage=1;document.querySelectorAll('#recipeCats button').forEach(x=>x.classList.toggle('active',x===button));window.renderRecipes()};
  window.renderRecipes=function(append){const out=document.getElementById('recipeResults');if(!out)return;const q=String(document.getElementById('recipeSearch')?.value||'').trim().toLocaleLowerCase('sv-SE');if(!append){recipePage=1;out.replaceChildren()}const hits=recipeCatalog.filter(r=>(recipeFilter==='Alla'||r.cat.includes(recipeFilter))&&(r.name+' '+r.cat.join(' ')).toLocaleLowerCase('sv-SE').includes(q)),start=(recipePage-1)*12;hits.slice(start,start+12).forEach(r=>{const row=document.createElement('div');row.className='recipe-item';row.innerHTML='<div class="recipe-photo">'+r.icon+'</div><div class="grow"><b>'+esc(r.name)+'</b><p class="muted">'+r.cat.slice(0,2).join(' · ')+'</p><p><b>'+r.cal+'</b> kcal · '+r.p+' g protein · '+r.c+' g kolhydrater</p></div><button class="recipe-add">Lägg till</button>';row.querySelector('.recipe-add').onclick=()=>addRecipeV28(r);out.append(row)});if(!hits.length)out.innerHTML='<p class="empty">Inga exakta träffar. Prova en råvara eller kategori.</p>';else if(hits.length>start+12){const more=document.createElement('button');more.className='v28-more';more.textContent='Visa fler recept';more.onclick=()=>{more.remove();recipePage++;window.renderRecipes(true)};out.append(more)}};
  window.addRecipeV28=function(r){const store=window.Evolv?.store,result=store?.nutrition?.add({n:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f||0,m:'Dinner',date:store.utils.today()});if(store&&!result?.ok)return;if(!store){state.meals=state.meals||[];state.meals.push({n:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f||0,m:'Dinner',date:new Date().toLocaleDateString('sv-SE')});localStorage.setItem('evolvDemo',JSON.stringify(state));sync()}closeRecipes();toast(r.name+' har lagts till.')};

  const css=document.createElement('style');css.textContent=`
    .v24-shortcuts{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px!important;overflow:visible!important}.v24-shortcuts button{white-space:normal!important;width:100%;min-height:54px!important}.v24-shortcuts button:nth-child(n+5){display:none!important}
    body[data-experience="balanced"] #training.v28-balanced-training>:not(.v24-profile):not(.nav-title):not(#trainingModeV24){display:none!important}
    body[data-experience="balanced"] #training.v28-balanced-training .nav-title>.button{display:none!important}
    .v28-more{width:100%;min-height:46px;margin:10px 0 2px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font-weight:850}.recipe-item{align-items:flex-start}.recipe-item .grow>b{line-height:1.25}
  `;document.head.append(css);applyBalancedTraining();
})();
