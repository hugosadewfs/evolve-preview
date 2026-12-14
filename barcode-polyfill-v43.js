(function(){
'use strict';
window.evolvBarcodeDetectorReady=(async function(){
  try{
    if('BarcodeDetector' in window){
      await window.BarcodeDetector.getSupportedFormats();
      return true;
    }
  }catch(e){}
  try{
    const module=await import('https://cdn.jsdelivr.net/npm/@undecaf/barcode-detector-polyfill@0.9.23/dist/main.js');
    window.BarcodeDetector=module.BarcodeDetectorPolyfill;
    await window.BarcodeDetector.getSupportedFormats();
    return true;
  }catch(error){
    console.warn('EVOLV barcode fallback could not load',error);
    return false;
  }
})();
})();
