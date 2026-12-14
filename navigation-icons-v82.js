(function(){
'use strict';
const icons={
dashboard:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 3.5l8.5 7v9a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z"/></svg>',
nutrition:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 10v11M16 3v18M16 3c3 1.5 4 4 4 7h-4"/></svg>',
training:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8v8M18 8v8M3.5 10v4M20.5 10v4M6 12h12"/></svg>',
recovery:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.2-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.8-7 10-7 10Z"/><path d="m7.5 12 2.2 0 1.3-2.4 2 5 1.3-2.6h2.2"/></svg>',
coach:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v11H9l-4 4z"/><path d="M9 9h6M9 12h4"/></svg>',
progress:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V5M16 20v-7M21 20H2"/><path d="m4 7 5-3 5 4 6-5"/></svg>'
};
const labels={sv:'Navigationsikoner',en:'Navigation icons'};
const language=()=>state.appLanguage==='sv'||(state.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'))?'sv':'en';
function save(){localStorage.setItem('evolvDemo',JSON.stringify(state))}
function apply(){
  const style=state.navIconStyle||'soft';
  document.documentElement.dataset.navIcons=style;
  document.querySelectorAll('.tabs .tab').forEach(button=>{
    const key=button.dataset.tab,svg=icons[key];if(!svg)return;
    const duplicates=[...button.querySelectorAll(':scope > .v82-nav-icon')];
    let holder=duplicates.shift()||button.querySelector(':scope > span');
    duplicates.forEach(node=>node.remove());
    if(!holder){holder=document.createElement('span');button.prepend(holder)}
    const refresh=holder.dataset.icon!==key||holder.querySelectorAll(':scope > svg').length!==1||holder.childNodes.length!==1;
    holder.className='v82-nav-icon';
    holder.dataset.icon=key;
    if(refresh)holder.innerHTML=svg;
  });
}
window.setNavIconStyle=function(style){
  if(!['outline','soft','bold'].includes(style))return;
  state.navIconStyle=style;save();apply();addPicker();window.toast?.(language()==='sv'?'Ikondesignen är uppdaterad.':'Icon design updated.');
};
function addPicker(){
  const profile=document.querySelector('#profile.active');if(!profile)return;
  let panel=document.getElementById('v82IconPicker');
  if(!panel){panel=document.createElement('div');panel.id='v82IconPicker';panel.innerHTML='<div class="section-head"><h2></h2></div><div class="card v82-icon-options"></div>';const anchor=document.getElementById('designStudioV24')||document.getElementById('profileControls')||profile.querySelector('.nav-title,.v31-head');anchor?.insertAdjacentElement('afterend',panel)}
  const current=state.navIconStyle||'soft',lang=language(),renderKey=lang+':'+current;if(panel.dataset.renderKey===renderKey)return;panel.dataset.renderKey=renderKey;
  panel.querySelector('h2').textContent=labels[lang];
  const names=lang==='sv'?{outline:'Linje',soft:'Mjuk',bold:'Tydlig'}:{outline:'Outline',soft:'Soft',bold:'Bold'};
  panel.querySelector('.v82-icon-options').innerHTML=Object.entries(names).map(([key,name])=>'<button class="'+(key===current?'selected':'')+'" onclick="setNavIconStyle(\''+key+'\')"><span class="v82-preview '+key+'">'+icons.training+'</span><b>'+name+'</b></button>').join('');
}
window.EvolvNavigation?.onAfter(id=>requestAnimationFrame(()=>{apply();if(id==='profile')addPicker()}));
window.EvolvDomUpdates?.onUpdate(()=>{apply();addPicker()});
const css=document.createElement('style');css.textContent=`
.tabs .tab{gap:3px!important}.tabs .tab.active{background:transparent!important}.v82-nav-icon{display:grid!important;place-items:center;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;border-radius:11px;font-size:0!important;transition:background .18s,color .18s,transform .18s}.v82-nav-icon:before,.v82-nav-icon:after{content:none!important}.v82-nav-icon>svg+svg{display:none!important}.v82-nav-icon svg,.v82-preview svg{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.tab:active .v82-nav-icon{transform:scale(.92)}html[data-nav-icons="outline"] .tab.active .v82-nav-icon{color:var(--blue)}html[data-nav-icons="soft"] .v82-nav-icon{background:color-mix(in srgb,var(--text) 6%,transparent)}html[data-nav-icons="soft"] .tab.active .v82-nav-icon{background:color-mix(in srgb,var(--blue) 22%,var(--surface));color:var(--glow)}html[data-nav-icons="bold"] .v82-nav-icon svg{stroke-width:2.5}html[data-nav-icons="bold"] .tab.active .v82-nav-icon{background:var(--blue);color:#07111d;border-radius:50%}
.v82-icon-options{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.v82-icon-options>button{min-height:88px;border:1px solid var(--line);border-radius:14px;background:var(--raised);color:var(--text);display:grid;place-items:center;gap:5px}.v82-icon-options>button.selected{outline:2px solid var(--blue);background:color-mix(in srgb,var(--blue) 12%,var(--raised))}.v82-preview{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;color:var(--glow)}.v82-preview.soft{background:color-mix(in srgb,var(--blue) 18%,var(--surface))}.v82-preview.bold{background:var(--blue);color:#07111d;border-radius:50%}.v82-preview.bold svg{stroke-width:2.5}
`;document.head.append(css);apply();addPicker();
})();
