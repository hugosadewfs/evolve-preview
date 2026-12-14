(function(){
'use strict';
// Test-tab-only namespace: the v56 storage is never read or overwritten.
const prefix='evolv-test-v57:',proto=Storage.prototype,get=proto.getItem,set=proto.setItem,remove=proto.removeItem,key=proto.key;
proto.getItem=function(k){return get.call(this,prefix+String(k))};
proto.setItem=function(k,v){return set.call(this,prefix+String(k),v)};
proto.removeItem=function(k){return remove.call(this,prefix+String(k))};
proto.clear=function(){const keys=[];for(let i=0;i<this.length;i++){const k=key.call(this,i);if(k?.startsWith(prefix))keys.push(k)}keys.forEach(k=>remove.call(this,k))};
window.EvolvTestVersion=57;
})();
