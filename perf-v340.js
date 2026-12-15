/* Evolve perf guard v340: stop no-op DOM writes from feeding the legacy MutationObserver loops.
 * Several old modules (design-systems-v106, navigation-icons-v82, qol-polish-v152, version-display-v160 ...) watch the whole
 * page and re-apply attributes, classes and text on every mutation, so they keep re-triggering each other (~2 400 mutations/s
 * while idle). Writing a value that is already there changes nothing on screen but still creates a mutation record.
 * This guard skips exactly those identical writes, so the loops settle. Real changes pass through untouched.
 * Loaded first in <head>. Never touches stored data or purchase logic. Runs in light and dark mode.
 */
(function(root){
'use strict';
if(root.EvolvPerfV340)return;
const E=root.Element&&root.Element.prototype,N=root.Node&&root.Node.prototype,T=root.DOMTokenList&&root.DOMTokenList.prototype,H=root.HTMLElement&&root.HTMLElement.prototype;
let skipped=0;
try{
  if(E){
    const setAttr=E.setAttribute;
    E.setAttribute=function(name,value){try{if(this.getAttribute(name)===String(value)){skipped++;return}}catch(e){}return setAttr.call(this,name,value)};
    const cn=Object.getOwnPropertyDescriptor(E,'className');
    if(cn&&cn.set)Object.defineProperty(E,'className',{configurable:true,enumerable:cn.enumerable,get:cn.get,set(v){if(typeof this.className==='string'&&this.className===String(v)){skipped++;return}cn.set.call(this,v)}});
  }
  if(N){
    const tc=Object.getOwnPropertyDescriptor(N,'textContent');
    if(tc&&tc.set)Object.defineProperty(N,'textContent',{configurable:true,enumerable:tc.enumerable,get:tc.get,set(v){
      const s=v==null?'':String(v);
      if(this.nodeType===1){const c=this.childNodes;if((c.length===1&&c[0].nodeType===3&&c[0].data===s)||(c.length===0&&s==='')){skipped++;return}}
      else if((this.nodeType===3||this.nodeType===8)&&this.data===s){skipped++;return}
      tc.set.call(this,v)}});
  }
  if(H){
    const it=Object.getOwnPropertyDescriptor(H,'innerText');
    if(it&&it.set)Object.defineProperty(H,'innerText',{configurable:true,enumerable:it.enumerable,get:it.get,set(v){const s=v==null?'':String(v);const c=this.childNodes;if(!/\n/.test(s)&&((c.length===1&&c[0].nodeType===3&&c[0].data===s)||(c.length===0&&s===''))){skipped++;return}it.set.call(this,v)}});
    /* dataset writes do not go through setAttribute: wrap the map so identical values are skipped */
    const ds=Object.getOwnPropertyDescriptor(H,'dataset');
    if(ds&&ds.get&&typeof Proxy==='function'){
      const cache=new WeakMap();
      Object.defineProperty(H,'dataset',{configurable:true,enumerable:ds.enumerable,get(){
        let p=cache.get(this);if(p)return p;const real=ds.get.call(this);
        p=new Proxy(real,{
          get:(t,k)=>Reflect.get(t,k),
          set:(t,k,v)=>{if(typeof k==='string'&&t[k]===String(v)){skipped++;return true}t[k]=v;return true},
          has:(t,k)=>Reflect.has(t,k),deleteProperty:(t,k)=>{if(typeof k==='string'&&!(k in t))return true;return Reflect.deleteProperty(t,k)},
          ownKeys:t=>Reflect.ownKeys(t),getOwnPropertyDescriptor:(t,k)=>Reflect.getOwnPropertyDescriptor(t,k),defineProperty:(t,k,d)=>Reflect.defineProperty(t,k,d)
        });cache.set(this,p);return p}});
    }
  }
  if(T){
    const add=T.add,remove=T.remove,toggle=T.toggle;
    T.add=function(...a){for(const x of a)if(!this.contains(x))return add.apply(this,a);skipped++};
    T.remove=function(...a){for(const x of a)if(this.contains(x))return remove.apply(this,a);skipped++};
    T.toggle=function(tok,force){if(force!==undefined){const has=this.contains(tok);if(!!force===has){skipped++;return has}}return toggle.apply(this,arguments)};
  }
}catch(e){/* never block the app */}
root.EvolvPerfV340=Object.freeze({version:340,get skipped(){return skipped}});
})(window);
