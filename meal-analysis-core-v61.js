(function(root){
'use strict';
const numeric=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
function validate(value){
 if(!value||!Array.isArray(value.foods)||!value.foods.length||value.foods.length>30||!numeric(value.confidence,0,1)||!Array.isArray(value.assumptions)||value.assumptions.length>10)throw Error('Invalid analysis');
 const foods=value.foods.map(food=>{
  if(!food||typeof food.name!=='string'||!food.name.trim()||food.name.length>160||!['g','ml','st','portion'].includes(food.unit)||!numeric(food.amount,.01,50000)||!numeric(food.estimatedWeightGrams,.01,50000)||!numeric(food.confidence,0,1)||['calories','protein','carbs','fat'].some(key=>!numeric(food[key],0,key==='calories'?100000:10000)))throw Error('Invalid food');
  if(food.densityGPerMl!=null&&!numeric(food.densityGPerMl,.01,10))throw Error('Invalid density');
  return {...food,name:food.name.trim(),densityGPerMl:food.densityGPerMl??(food.unit==='ml'?food.estimatedWeightGrams/food.amount:null),pieceWeightGrams:food.unit==='st'?food.estimatedWeightGrams/food.amount:food.pieceWeightGrams??null,portionWeightGrams:food.unit==='portion'?food.estimatedWeightGrams/food.amount:food.portionWeightGrams??null};
 });
 if(value.assumptions.some(x=>typeof x!=='string'||x.length>300))throw Error('Invalid assumptions');
 return {...value,foods,...totals(foods)};
}
function totals(foods){return foods.reduce((sum,x)=>{for(const key of ['calories','protein','carbs','fat'])sum[key]+=x[key];return sum},{calories:0,protein:0,carbs:0,fat:0})}
function units(food){const result=['g','kg'];if(food.unit==='ml'||food.densityGPerMl)result.push('ml','cl','dl','l');if(food.unit==='st'||numeric(food.pieceWeightGrams,.01,50000))result.push('st');if(food.unit==='portion'||numeric(food.portionWeightGrams,.01,50000))result.push('portion');return result}
function grams(food,amount,unit){
 if(!numeric(amount,.01,50000)||!units(food).includes(unit))throw Error('Invalid amount');
 if(unit==='g')return amount;if(unit==='kg')return amount*1000;
 if(['ml','cl','dl','l'].includes(unit)){const density=food.densityGPerMl||(food.unit==='ml'?food.estimatedWeightGrams/food.amount:null);if(!density)throw Error('Missing density');return amount*({ml:1,cl:10,dl:100,l:1000}[unit])*density}
 return amount*(unit==='st'?food.pieceWeightGrams:food.portionWeightGrams)||amount*food.estimatedWeightGrams/food.amount;
}
function resize(food,amount,unit){const weight=grams(food,amount,unit);if(weight>50000)throw Error('Too large');const ratio=weight/food.estimatedWeightGrams,out={...food,amount,unit,estimatedWeightGrams:weight};for(const key of ['calories','protein','carbs','fat'])out[key]=food[key]*ratio;return out}
function entries(analysis,meal,date){const checked=validate(analysis);if(!['Breakfast','Lunch','Dinner','Snack'].includes(meal))throw Error('Invalid meal');return checked.foods.map(x=>({n:x.name,m:meal,date,quantity:x.amount,unit:x.unit,estimatedWeightGrams:x.estimatedWeightGrams,cal:x.calories,p:x.protein,c:x.carbs,f:x.fat,aiEstimated:true,source:'AI_MEAL_SCAN',confidence:x.confidence}))}
function labelProduct(raw){
 if(!raw||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>160||!['g','ml'].includes(raw.nutritionUnit))throw Error('Invalid label');
 for(const key of ['caloriesPer100g','proteinPer100g','carbsPer100g','fatPer100g'])if(raw[key]!==null&&!numeric(raw[key],0,key==='caloriesPer100g'?1000:100))throw Error('Invalid label nutrition');
 return {...raw,id:raw.id||'label-'+Date.now(),servingSize:numeric(raw.servingSize,.01,10000)?raw.servingSize:100,servingUnit:raw.nutritionUnit,source:'AI_LABEL_OCR',sourceTrust:'USER_REVIEW_REQUIRED'};
}
const api={validate,totals,units,grams,resize,entries,labelProduct};if(typeof module==='object'&&module.exports)module.exports=api;else root.EvolvMealAnalysis=api;
})(typeof globalThis==='object'?globalThis:this);
