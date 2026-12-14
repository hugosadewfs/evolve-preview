(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root&&root.document)root.EvolvPhotoStore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  const DB_NAME='evolvMediaV160';
  const DB_VERSION=1;
  const STORE='assets';
  const STAGE_KEY='evolvPhotoMigrationStageV160';
  const MAX_INPUT_BYTES=25*1024*1024;
  const FULL_MAX_SIDE=1600;
  const FULL_TARGET_BYTES=800*1024;
  const THUMB_MAX_SIDE=360;
  const THUMB_TARGET_BYTES=80*1024;
  const acceptedTypes=new Set(['image/jpeg','image/png','image/webp']);
  const rescueRequested=Boolean(root?.location&&new URLSearchParams(root.location.search).get('photoRescue')==='1');
  const validDataUrl=value=>typeof value==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/i.test(value);
  const safePart=value=>String(value||'default').replace(/[^a-z0-9._-]+/gi,'-').slice(0,90)||'default';
  const keys=(profileId,photoId)=>({assetKey:`photo:${safePart(profileId)}:${safePart(photoId)}:full`,thumbnailKey:`photo:${safePart(profileId)}:${safePart(photoId)}:thumb`});
  const metadataValid=item=>Boolean(item&&Number(item.storageVersion)===2&&/^photo:/.test(item.assetKey||'')&&/^photo:/.test(item.thumbnailKey||'')&&!item.src);
  const dataUrlToBlob=value=>{const [head,data]=String(value).split(','),type=head.match(/^data:([^;]+)/i)?.[1]||'image/jpeg',bytes=atob(data),array=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i+=1)array[i]=bytes.charCodeAt(i);return new Blob([array],{type})};
  const blobToDataUrl=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(reader.error||new Error('Could not read image'));reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)});

  function stripStatePhotos(source,profileFallback,stageMap){
    if(!source||typeof source!=='object')return source;
    const profileId=String(source.profileId||profileFallback||'default');
    source.photos=(Array.isArray(source.photos)?source.photos:[]).map((photo,index)=>{
      if(!photo||typeof photo!=='object'||!validDataUrl(photo.src))return photo;
      const photoId=String(photo.id||`legacy-${index}`),stageId=`${profileId}:${photoId}`,assetKeys=Object.values(keys(profileId,photoId));
      if(!stageMap.has(stageId))stageMap.set(stageId,{stageId,profileId,photoId,src:photo.src,createdAt:new Date().toISOString()});
      const next={...photo,id:photoId,profileId,storageVersion:2,assetKey:assetKeys[0],thumbnailKey:assetKeys[1],migrationPending:true};delete next.src;return next;
    });
    if(source.pendingPhoto&&validDataUrl(source.pendingPhoto))delete source.pendingPhoto;
    return source;
  }

  function stageLegacyPhotos(){
    if(!root?.localStorage)return{ok:true,count:0};
    let existing={version:1,entries:[]};
    try{existing=JSON.parse(localStorage.getItem(STAGE_KEY)||'null')||existing}catch(error){}
    const stageMap=new Map((Array.isArray(existing.entries)?existing.entries:[]).map(item=>[item.stageId,item]));
    const read=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch(error){return null}};
    const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
    const demo=read('evolvDemo'),canonical=read('evolvCanonicalV109'),profiles=read('evolvProfiles');
    const strippedCanonical=stripStatePhotos(canonical,canonical?.profileId,stageMap);
    const strippedProfiles=profiles&&typeof profiles==='object'?Object.fromEntries(Object.entries(profiles).map(([id,value])=>[id,stripStatePhotos(value,id,stageMap)])):profiles;
    const strippedDemo=stripStatePhotos(demo,demo?.profileId,stageMap);
    if(!stageMap.size)return{ok:true,count:0};
    try{
      // Free duplicate copies first while evolvDemo remains the recoverable original.
      if(strippedCanonical)write('evolvCanonicalV109',strippedCanonical);
      if(strippedProfiles)write('evolvProfiles',strippedProfiles);
      write(STAGE_KEY,{version:1,entries:[...stageMap.values()]});
      if(strippedDemo)write('evolvDemo',strippedDemo);
      return{ok:true,count:stageMap.size};
    }catch(error){return{ok:false,count:stageMap.size,error}}
  }

  const stagedAtBoot=stageLegacyPhotos();
  let databasePromise=null;
  function open(){
    if(databasePromise)return databasePromise;
    databasePromise=new Promise((resolve,reject)=>{
      if(!root?.indexedDB)return reject(new Error('IndexedDB is unavailable'));
      const request=indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE)){const store=db.createObjectStore(STORE,{keyPath:'key'});store.createIndex('profileId','profileId',{unique:false});store.createIndex('photoId','photoId',{unique:false})}};
      request.onerror=()=>reject(request.error||new Error('Image database could not open'));
      request.onsuccess=()=>resolve(request.result);
    });
    return databasePromise;
  }
  async function transact(mode,run){const db=await open();return new Promise((resolve,reject)=>{const transaction=db.transaction(STORE,mode),store=transaction.objectStore(STORE);let value;try{value=run(store)}catch(error){reject(error);return}transaction.oncomplete=()=>resolve(value);transaction.onerror=()=>reject(transaction.error||new Error('Image transaction failed'));transaction.onabort=()=>reject(transaction.error||new Error('Image transaction aborted'))})}
  async function put(record){await transact('readwrite',store=>store.put(record));return record.key}
  async function get(key){const db=await open();return new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error)})}
  async function remove(key){await transact('readwrite',store=>store.delete(key))}
  async function removePhoto(metadata){await Promise.allSettled([remove(metadata?.assetKey),remove(metadata?.thumbnailKey)])}
  async function clearProfile(profileId){const db=await open(),id=String(profileId||'default');const records=await new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).index('profileId').getAllKeys(id);request.onsuccess=()=>resolve(request.result||[]);request.onerror=()=>reject(request.error)});await transact('readwrite',store=>records.forEach(key=>store.delete(key)));return records.length}

  async function decode(blob){
    if(root.createImageBitmap){const bitmap=await createImageBitmap(blob);return{source:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()}}
    const url=URL.createObjectURL(blob);try{const image=new Image();image.src=url;await image.decode();return{source:image,width:image.naturalWidth,height:image.naturalHeight,close:()=>URL.revokeObjectURL(url)}}catch(error){URL.revokeObjectURL(url);throw error}
  }
  const canvasBlob=(canvas,type,quality)=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image encoding failed')),type,quality));
  async function resize(source,targetSide,targetBytes,initialQuality=.82){
    let scale=Math.min(1,targetSide/Math.max(source.width,source.height)),quality=initialQuality,last=null;
    for(let attempt=0;attempt<7;attempt+=1){
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));canvas.getContext('2d',{alpha:false}).drawImage(source.source,0,0,canvas.width,canvas.height);last=await canvasBlob(canvas,'image/jpeg',quality);
      if(last.size<=targetBytes||Math.max(canvas.width,canvas.height)<=480)return{blob:last,width:canvas.width,height:canvas.height};
      if(quality>.58)quality-=.08;else scale*=.78;
    }
    return{blob:last,width:Math.max(1,Math.round(source.width*scale)),height:Math.max(1,Math.round(source.height*scale))};
  }
  async function prepareBlob(blob){
    if(!(blob instanceof Blob)||blob.size<=0||blob.size>MAX_INPUT_BYTES||!acceptedTypes.has(blob.type))throw new Error('Unsupported or oversized image');
    const source=await decode(blob);try{const full=await resize(source,FULL_MAX_SIDE,FULL_TARGET_BYTES,.84),thumb=await resize(source,THUMB_MAX_SIDE,THUMB_TARGET_BYTES,.76);return{fullBlob:full.blob,thumbnailBlob:thumb.blob,width:full.width,height:full.height,bytes:full.blob.size,mimeType:full.blob.type}}finally{source.close()}
  }
  const prepareFile=file=>prepareBlob(file);
  async function savePrepared(profileId,photoId,prepared){
    const assetKeys=keys(profileId,photoId),base={profileId:String(profileId||'default'),photoId:String(photoId)};
    try{await put({...base,key:assetKeys.assetKey,variant:'full',blob:prepared.fullBlob,bytes:prepared.fullBlob.size});await put({...base,key:assetKeys.thumbnailKey,variant:'thumb',blob:prepared.thumbnailBlob,bytes:prepared.thumbnailBlob.size})}
    catch(error){await Promise.allSettled([remove(assetKeys.assetKey),remove(assetKeys.thumbnailKey)]);throw error}
    return{storageVersion:2,profileId:String(profileId||'default'),...assetKeys,width:prepared.width,height:prepared.height,bytes:prepared.bytes,mimeType:prepared.mimeType};
  }
  async function saveFile(profileId,photoId,file){return savePrepared(profileId,photoId,await prepareFile(file))}
  async function resolveBlob(metadata,variant='full'){const key=variant==='thumb'?metadata?.thumbnailKey:metadata?.assetKey,record=key?await get(key):null;return record?.blob||null}
  async function estimate(){return root.navigator?.storage?.estimate?navigator.storage.estimate():{usage:null,quota:null}}
  async function exportAssets(photos){const output={};for(const photo of Array.isArray(photos)?photos:[]){if(!metadataValid(photo))continue;const full=await resolveBlob(photo,'full'),thumb=await resolveBlob(photo,'thumb');if(!full||!thumb)continue;output[photo.id]={profileId:photo.profileId||null,assetKey:photo.assetKey,thumbnailKey:photo.thumbnailKey,full:await blobToDataUrl(full),thumbnail:await blobToDataUrl(thumb)} }return output}
  async function importAssets(assets){const entries=Object.values(assets&&typeof assets==='object'?assets:{});if(entries.length>200)throw new Error('Too many photo assets');for(const item of entries){if(!item||!/^photo:/.test(item.assetKey||'')||!/^photo:/.test(item.thumbnailKey||'')||!validDataUrl(item.full)||!validDataUrl(item.thumbnail))throw new Error('Invalid photo assets');const full=dataUrlToBlob(item.full),thumb=dataUrlToBlob(item.thumbnail);await put({key:item.assetKey,profileId:String(item.profileId||'default'),photoId:String(item.assetKey).split(':').at(-2)||'',variant:'full',blob:full,bytes:full.size});await put({key:item.thumbnailKey,profileId:String(item.profileId||'default'),photoId:String(item.thumbnailKey).split(':').at(-2)||'',variant:'thumb',blob:thumb,bytes:thumb.size})}return entries.length}
  function readStage(){try{return JSON.parse(localStorage.getItem(STAGE_KEY)||'null')||{version:1,entries:[]}}catch(error){return{version:1,entries:[]}}}
  async function migrateLegacyPhotos(onProgress){
    const stage=readStage(),entries=Array.isArray(stage.entries)?stage.entries:[];let migrated=0;
    for(const entry of [...entries]){
      try{const prepared=await prepareBlob(dataUrlToBlob(entry.src));await savePrepared(entry.profileId,entry.photoId,prepared);const verify=await get(keys(entry.profileId,entry.photoId).assetKey);if(!verify?.blob)throw new Error('Migration verification failed');stage.entries=stage.entries.filter(item=>item.stageId!==entry.stageId);localStorage.setItem(STAGE_KEY,JSON.stringify(stage));migrated+=1;onProgress?.({migrated,total:entries.length})}
      catch(error){return{ok:false,migrated,total:entries.length,error}}
    }
    if(!stage.entries.length)localStorage.removeItem(STAGE_KEY);
    return{ok:true,migrated,total:entries.length};
  }
  return{DB_NAME,STORE,STAGE_KEY,MAX_INPUT_BYTES,FULL_MAX_SIDE,FULL_TARGET_BYTES,THUMB_MAX_SIDE,THUMB_TARGET_BYTES,rescueRequested,stagedAtBoot,validDataUrl,metadataValid,keys,open,get,put,remove,removePhoto,clearProfile,prepareBlob,prepareFile,savePrepared,saveFile,resolveBlob,blobToDataUrl,estimate,exportAssets,importAssets,migrateLegacyPhotos};
});
