/* Evolve training data v340: Explore programs ("Utforska"), famous public splits ("Kända upplägg"),
 * Swedish display names, muscle/equipment labels. Pure data + tiny pure helpers (unit tested in tests/training-v340.test.cjs).
 * Exercise names are the canonical English names from exercise-library.js so logbook history, records, recovery and the
 * technique guide keep matching. Set strings: "8–12" = target reps, "w12" = warm-up set with 12 reps, "" = no target given.
 * Famous plans: only publicly documented splits, each with its source URL. Titled "Inspirerat av …", never affiliated.
 */
(function(root){
'use strict';
const SV={
 'Barbell Bench Press':'Bänkpress','Bench Press':'Bänkpress','Incline Dumbbell Press':'Lutande hantelpress','Dumbbell Bench Press':'Hantelpress','Incline Barbell Press':'Lutande bänkpress',
 'Machine Chest Press':'Bröstpress i maskin','Incline Dumbbell Fly':'Lutande hantelflyes','Cable Fly':'Kabelflyes','Pec Deck':'Bröstflyes i maskin','Push-Up':'Armhävningar','Incline Push-Up':'Lutande armhävningar',
 'Diamond Push-Up':'Diamantarmhävningar','Pike Push-Up':'Pike-armhävningar','Dips':'Dips','Bench Dip':'Bänkdips',
 'Overhead Press':'Militärpress','Seated Dumbbell Shoulder Press':'Sittande axelpress med hantlar','Dumbbell Shoulder Press':'Axelpress med hantlar','Behind-the-Neck Press':'Nackpress',
 'Lateral Raise':'Sidolyft','Dumbbell Lateral Raise':'Sidolyft med hantlar','Cable Lateral Raise':'Sidolyft i kabel','Rear Delt Fly':'Omvända flyes','Reverse Pec Deck':'Omvända flyes i maskin',
 'Cable Face Pull':'Face pulls','Upright Row':'Upprätt rodd','Dumbbell Shrug':'Shrugs med hantlar','Barbell Shrug':'Shrugs med skivstång',
 'Pull-up':'Chins (pull-ups)','Chin-Up':'Chins (underhandsgrepp)','Lat Pulldown':'Latsdrag','Reverse-Grip Pulldown':'Latsdrag med underhandsgrepp','Plate-Loaded Lat Pulldown':'Latsdrag i maskin',
 'Barbell Row':'Skivstångsrodd','Seated Cable Row':'Sittande kabelrodd','Dumbbell Row':'Hantelrodd','Incline Dumbbell Row':'Hantelrodd på lutande bänk','Single-Arm Machine Row':'Enarmsrodd i maskin',
 'Machine Pullover':'Pullover i maskin','Dumbbell Pullover':'Pullover med hantel','Back Extension':'Rygglyft','45-Degree Back Extension':'Rygglyft 45°','Deadlift':'Marklyft',
 'Romanian Deadlift':'Raka marklyft (RDL)','Dumbbell Romanian Deadlift':'Raka marklyft med hantlar','Stiff-Leg Deadlift':'Stela marklyft',
 'Triceps Pushdown':'Triceps pushdown','Overhead Cable Extension':'Tricepsextension över huvudet i kabel','Dumbbell Overhead Extension':'Tricepsextension över huvudet med hantel',
 'Lying EZ-Bar Triceps Extension':'Liggande tricepsextension (EZ-stång)','Machine Triceps Extension':'Tricepsextension i maskin',
 'Barbell Curl':'Bicepscurl med skivstång','Dumbbell Curl':'Bicepscurl med hantlar','Hammer Curl':'Hammercurl','Incline Dumbbell Curl':'Lutande hantelcurl','EZ-Bar Curl':'Curl med EZ-stång','Machine Preacher Curl':'Scottcurl i maskin',
 'Back Squat':'Knäböj','Front Squat':'Frontböj','Goblet Squat':'Goblet squat','Leg Press':'Benpress','Hack Squat':'Hackböj','Bulgarian Split Squat':'Bulgarisk utfallsböj','Dumbbell Bulgarian Split Squat':'Bulgarisk utfallsböj med hantlar',
 'Split Squat':'Utfallsböj','Step-Up':'Step-up','Reverse Lunge':'Bakåtutfall','Dumbbell Walking Lunge':'Gående utfall med hantlar','Walking Lunge':'Gående utfall','Jumping Lunge':'Hoppande utfall',
 'Leg Extension':'Benspark','Seated Leg Curl':'Sittande lårcurl','Lying Leg Curl':'Liggande lårcurl','Single-Leg Curl':'Lårcurl, ett ben','Leg Curl':'Lårcurl',
 'Standing Calf Raise':'Stående vadpress','Seated Calf Raise':'Sittande vadpress','Barbell Standing Calf Raise':'Stående vadpress med skivstång',
 'Hip Thrust':'Hip thrust','Dumbbell Hip Thrust':'Hip thrust med hantel','Glute Bridge':'Glute bridge','Single-Leg Glute Bridge':'Glute bridge, ett ben',
 'Crunch':'Crunches','Reverse Crunch':'Omvända crunches','Sit-Up':'Situps','Hanging Leg Raise':'Hängande benlyft','Lying Leg Raise':'Liggande benlyft','Plank':'Plankan','Dead Bug':'Dead bug','Mountain Climber':'Mountain climbers',
 'Kettlebell Swing':'Kettlebellswing','Burpee':'Burpees','Box Jump':'Lådhopp','Jump Rope':'Hopprep','Dumbbell Thruster':'Thrusters med hantlar','Rowing Machine':'Roddmaskin','Hang Clean':'Frivändning från häng','Push Press':'Push press',
 'Roman Chair Sit-Up':'Situps i romersk stol','Barbell Complex':'Skivstångskomplex','Rowing Sprint':'Roddspurt','Clean High Pull':'High pull','Single-Arm Machine Row':'Enarmsrodd i maskin','Workout':'Träningspass','Exercise':'Övning'
};
const MUSCLE={Chest:'Bröst',Back:'Rygg',Legs:'Ben',Shoulders:'Axlar',Biceps:'Biceps',Triceps:'Triceps',Core:'Mage',Conditioning:'Kondition',Mobility:'Rörlighet',Custom:'Egna'};
const EQUIP=[['Kettlebell',/kettlebell/i],['Hantlar',/dumbbell|hantel|hantl/i],['Kabel',/cable|pulldown|pushdown|face pull|kabel|latsdrag/i],['Maskin',/machine|smith|leg press|pec deck|plate-loaded|hack squat|leg extension|leg curl|maskin|benpress/i],['Kroppsvikt',/push-?up|pull-?up|chin-?up|dip|plank|crunch|sit-?up|burpee|mountain|jump|leg raise|bodyweight|lunge(?!.*(dumbbell|barbell))|split squat$|step-up$|glute bridge$|dead bug|armhäv|chins|situps/i],['Skivstång',/barbell|bench press|deadlift|squat|row|press|curl|skivst|marklyft|knäböj|bänkpress/i]];
function equipment(name){const n=String(name||'');for(const [label,re] of EQUIP)if(re.test(n))return label;return 'Övrigt'}
/* "8–12" -> {lo:8,hi:12}; "w12" -> warm-up; "" -> none */
function parseTarget(raw){const s=String(raw==null?'':raw).trim();const warm=/^w/i.test(s);const body=warm?s.slice(1):s;const m=body.match(/^(\d+)(?:\s*[–-]\s*(\d+))?$/);if(!m)return{warm,lo:0,hi:0,text:body};const lo=+m[1],hi=m[2]?+m[2]:lo;return{warm,lo,hi,text:lo===hi?String(lo):lo+'–'+hi}}
const P=(name,sets,note)=>({name,sets:Array.isArray(sets)?sets:Array.from({length:sets[0]},()=>sets[1]),note});
const S=(n,reps)=>Array.from({length:n},()=>reps);
const PROGRAMS=[
 {id:'ppl',title:'Push Pull Ben',art:['Push','Pull','Ben'],tone:'a',level:'Medel',goal:'Muskler',equip:'Gym',cats:['gym'],days:'3–6',desc:'Klassisk uppdelning i tryckande övningar, dragande övningar och ben. Kör passen i ordning, tre till sex dagar i veckan.',passes:[
  {name:'Push',ex:[P('Barbell Bench Press',S(4,'6–8')),P('Incline Dumbbell Press',S(3,'8–10')),P('Seated Dumbbell Shoulder Press',S(3,'8–10')),P('Lateral Raise',S(3,'12–15')),P('Triceps Pushdown',S(3,'10–12')),P('Overhead Cable Extension',S(2,'10–12'))]},
  {name:'Pull',ex:[P('Pull-up',S(3,'6–10')),P('Barbell Row',S(3,'6–8')),P('Seated Cable Row',S(3,'10–12')),P('Cable Face Pull',S(3,'12–15')),P('Dumbbell Curl',S(3,'10–12')),P('Hammer Curl',S(2,'10–12'))]},
  {name:'Ben',ex:[P('Back Squat',S(4,'5–8')),P('Romanian Deadlift',S(3,'8–10')),P('Leg Press',S(3,'10–12')),P('Seated Leg Curl',S(3,'10–12')),P('Standing Calf Raise',S(4,'10–15'))]}]},
 {id:'fullbody',title:'Helkropp 3 dagar',art:['Hel-','kropp'],tone:'b',level:'Nybörjare',goal:'Muskler',equip:'Gym',cats:['gym'],days:'3',desc:'Två pass, A och B, som du växlar mellan tre dagar i veckan. Ett bra första program.',passes:[
  {name:'Helkropp A',ex:[P('Back Squat',S(3,'5–8')),P('Barbell Bench Press',S(3,'6–8')),P('Seated Cable Row',S(3,'8–10')),P('Romanian Deadlift',S(2,'8–10')),P('Lateral Raise',S(2,'12–15')),P('Crunch',S(2,'12–15'))]},
  {name:'Helkropp B',ex:[P('Deadlift',S(3,'5')),P('Overhead Press',S(3,'6–8')),P('Lat Pulldown',S(3,'8–10')),P('Leg Press',S(3,'10–12')),P('Dumbbell Curl',S(2,'10–12')),P('Triceps Pushdown',S(2,'10–12'))]}]},
 {id:'upperlower',title:'Över/under',art:['Över','Under'],tone:'c',level:'Medel',goal:'Styrka',equip:'Gym',cats:['gym'],days:'4',desc:'Fyra pass i veckan: överkropp, underkropp, vila, överkropp, underkropp. Tunga basövningar först.',passes:[
  {name:'Överkropp',ex:[P('Barbell Bench Press',S(4,'5–6')),P('Barbell Row',S(4,'6–8')),P('Overhead Press',S(3,'6–8')),P('Lat Pulldown',S(3,'8–10')),P('Dumbbell Curl',S(2,'10–12')),P('Triceps Pushdown',S(2,'10–12'))]},
  {name:'Underkropp',ex:[P('Back Squat',S(4,'5–6')),P('Romanian Deadlift',S(3,'6–8')),P('Bulgarian Split Squat',S(3,'8–10')),P('Seated Leg Curl',S(3,'10–12')),P('Standing Calf Raise',S(3,'10–15')),P('Hanging Leg Raise',S(3,'10–12'))]}]},
 {id:'dumbbells',title:'Bara hantlar',art:['Bara','hantlar'],tone:'d',level:'Nybörjare',goal:'Muskler',equip:'Hantlar',cats:['dumbbells','home'],days:'3',desc:'Allt du behöver är ett par hantlar och en bänk eller stol. Växla mellan pass A och B.',passes:[
  {name:'Hantlar A',ex:[P('Goblet Squat',S(3,'10–12')),P('Dumbbell Bench Press',S(3,'8–12')),P('Dumbbell Row',S(3,'10–12')),P('Dumbbell Romanian Deadlift',S(3,'10–12')),P('Dumbbell Lateral Raise',S(2,'12–15')),P('Dumbbell Curl',S(2,'10–12'))]},
  {name:'Hantlar B',ex:[P('Dumbbell Bulgarian Split Squat',S(3,'8–10')),P('Dumbbell Shoulder Press',S(3,'8–12')),P('Incline Dumbbell Row',S(3,'10–12')),P('Dumbbell Hip Thrust',S(3,'10–12')),P('Dumbbell Overhead Extension',S(2,'10–12')),P('Hammer Curl',S(2,'10–12'))]}]},
 {id:'home',title:'Hemma utan utrustning',art:['Hem-','ma'],tone:'e',level:'Nybörjare',goal:'Muskler',equip:'Kroppsvikt',cats:['home','bodyweight','travel'],days:'3',desc:'Kroppsviktspass som går att göra på vardagsrumsgolvet. Höj svårigheten genom fler reps eller långsammare tempo.',passes:[
  {name:'Kroppsvikt A',ex:[P('Push-Up',S(3,'8–15')),P('Split Squat',S(3,'10–12')),P('Glute Bridge',S(3,'12–15')),P('Pike Push-Up',S(3,'6–10')),P('Reverse Lunge',S(3,'10–12')),P('Dead Bug',S(3,'10–12'))]},
  {name:'Kroppsvikt B',ex:[P('Incline Push-Up',S(3,'10–15')),P('Step-Up',S(3,'10–12')),P('Single-Leg Glute Bridge',S(3,'10–12')),P('Bench Dip',S(3,'8–12')),P('Mountain Climber',S(3,'20')),P('Lying Leg Raise',S(3,'10–12'))]}]},
 {id:'travel',title:'Hotellgym 30 min',art:['30','min'],tone:'b',level:'Alla nivåer',goal:'Muskler',equip:'Hantlar',cats:['travel','dumbbells'],days:'1–3',desc:'Ett snabbt helkroppspass för hotellgymmet eller när tiden är knapp.',passes:[
  {name:'Snabbt helkroppspass',ex:[P('Goblet Squat',S(3,'12')),P('Dumbbell Bench Press',S(3,'10–12')),P('Dumbbell Row',S(3,'10–12')),P('Dumbbell Walking Lunge',S(2,'10–12')),P('Push-Up',S(2,'10–20'))]}]},
 {id:'cardio',title:'Kondition och styrka',art:['Puls'],tone:'c',level:'Alla nivåer',goal:'Kondition',equip:'Gym',cats:['cardio','gym'],days:'2',desc:'Korta cirkelpass med hög puls. Kör övningarna efter varandra med kort vila.',rest:45,passes:[
  {name:'Cirkel 1',ex:[P('Kettlebell Swing',S(4,'15')),P('Burpee',S(4,'10')),P('Box Jump',S(4,'8')),P('Mountain Climber',S(4,'20'))]},
  {name:'Cirkel 2',ex:[P('Dumbbell Thruster',S(4,'12')),P('Jumping Lunge',S(4,'12')),P('Push-Up',S(4,'12')),P('Kettlebell Swing',S(3,'15'))]}]}
];
const FAMOUS=[
 {id:'dorian-yates',famous:true,person:'Dorian Yates',title:'Inspirerat av Dorian Yates',sub:'Blood & Guts',art:['Blood','& Guts'],tone:'f',level:'Avancerad',goal:'Muskler',equip:'Gym',cats:['gym'],days:'4',rest:150,
  desc:'Sexfaldige Mr. Olympia Dorian Yates körde få men mycket tunga set: uppvärmningsset med 50–70 % av arbetsvikten och sedan ett arbetsset till failure. Fyra pass i veckan med vilodagar emellan.',
  schedule:'Pass 1, pass 2, vila, pass 3, vila, pass 4, vila.',
  sources:[{label:'Muscle & Fitness: The Age of Intensity Workout (Julian Schmidt)',url:'https://www.muscleandfitness.com/routine/workouts/workout-routines/age-intensity-workout/'},{label:'The Fitness Phantom: Blood & Guts 4-day split (bygger på Yates & McGough, A Portrait of Dorian Yates, 2006)',url:'https://thefitnessphantom.com/12-week-dorian-yates-workout-routine-with-pdf'}],
  passes:[
  {name:'Axlar, trapezius, triceps och mage',ex:[P('Seated Dumbbell Shoulder Press',['w12','w10','8–10']),P('Dumbbell Lateral Raise',['w10','6–8']),P('Cable Lateral Raise',['8–10'],'Enarms i kabel'),P('Dumbbell Shrug',['w12','8–10']),P('Triceps Pushdown',['w12','w10','6–8']),P('Lying EZ-Bar Triceps Extension',['w10','6–8']),P('Machine Triceps Extension',['6–8'],'Enarms i maskin'),P('Roman Chair Sit-Up',['20']),P('Crunch',['20']),P('Reverse Crunch',['10'])]},
  {name:'Rygg',ex:[P('Plate-Loaded Lat Pulldown',['12'],'Hammer Strength-maskin'),P('Reverse-Grip Pulldown',['w10','6–8']),P('Machine Pullover',['w12','w10','6–8']),P('Upright Row',['w10','6–8'],'Skivstång'),P('Single-Arm Machine Row',['10'],'Hammer Strength-maskin'),P('Seated Cable Row',['6–8'],'Överhandsgrepp'),P('Reverse Pec Deck',['6–8']),P('Rear Delt Fly',['6–8'],'Framåtböjda sidolyft med hantlar'),P('Back Extension',['6–8'],'Statisk'),P('Deadlift',['w8','6–8'])]},
  {name:'Bröst, biceps och mage',ex:[P('Incline Barbell Press',['w12','w10','w6–8','6']),P('Machine Chest Press',['10','6–8']),P('Incline Dumbbell Fly',['w10','6–8']),P('Cable Fly',['8–10'],'Cable crossover'),P('Incline Dumbbell Curl',['w10','6–8']),P('EZ-Bar Curl',['w10','6–8']),P('Machine Preacher Curl',['6–8']),P('Roman Chair Sit-Up',['20']),P('Crunch',['20','20']),P('Reverse Crunch',['10','10'])]},
  {name:'Ben',ex:[P('Leg Extension',['w15','w12','10–12']),P('Leg Press',['w','w','10–12']),P('Hack Squat',['w12','8–10']),P('Lying Leg Curl',['w','8–10']),P('Stiff-Leg Deadlift',['8–10']),P('Single-Leg Curl',['8–10']),P('Standing Calf Raise',['w','10–12']),P('Seated Calf Raise',['10–12'])]}]},
 {id:'henry-cavill',famous:true,person:'Henry Cavill',title:'Inspirerat av Henry Cavill',sub:'Man of Steel-pass',art:['Man of','Steel'],tone:'a',level:'Avancerad',goal:'Styrka',equip:'Gym',cats:['gym','cardio'],days:'1',rest:150,
  desc:'Ett av de tuffare passen Henry Cavill gjorde inför rollen som Stålmannen (Clark Kent) med tränaren Mark Twight på Gym Jones. Träningen varierade från dag till dag, så det här är ett pass och inget fullständigt veckoschema.',
  schedule:'Uppvärmning: ro 5 min lugnt och sedan 5 min intervaller (10 s spurt, 50 s lugnt). Komplexet görs utan att släppa stången.',
  sources:[{label:'Muscle & Fitness: Train Like the Man of Steel (2013)',url:'https://www.muscleandfitness.com/workouts/workout-routines/train-man-steel/'}],
  passes:[
  {name:'Man of Steel-pass',ex:[P('Barbell Complex',['6','6','4','3'],'Marklyft, skivstångsrodd, frivändning från häng, frontböj, push press och knäböj i följd. 2–3 min vila.'),P('Back Squat',S(10,'3'),'Supersets med 100 m roddspurt'),P('Rowing Sprint',S(10,''),'100 m i spurttempo efter varje knäböjsset'),P('Push-Up',S(5,''),'Till failure, 30 s vila')]}]},
 {id:'arnold-golden-six',famous:true,person:'Arnold Schwarzenegger',title:'Inspirerat av Arnold Schwarzenegger',sub:'Golden Six',art:['Golden','Six'],tone:'d',level:'Nybörjare',goal:'Muskler',equip:'Gym',cats:['gym'],days:'3',rest:90,
  desc:'Helkroppsprogrammet Arnold själv körde för att bygga massa under sina första år, med sex basövningar. Tre pass i veckan med en vilodag emellan, i minst tre månader.',
  schedule:'Tre pass i veckan, varannan dag. Arnold anger 3–4 set per övning men inget repsantal, så välj en vikt du klarar med bra teknik.',
  sources:[{label:'IRONMAN Magazine: The Golden Six by Arnold (2001, ur Arnolds Ultimate Bodybuilding Encyclopedia)',url:'https://www.ironmanmagazine.com/train-to-gain-star-talk/'}],
  passes:[
  {name:'Golden Six',ex:[P('Back Squat',S(4,'')),P('Barbell Bench Press',S(4,''),'Brett grepp'),P('Pull-up',S(4,''),'Eller latsdrag'),P('Behind-the-Neck Press',S(4,'')),P('Barbell Curl',S(3,'')),P('Sit-Up',S(3,''),'Med böjda knän')]}]},
 {id:'reg-park-5x5',famous:true,person:'Reg Park',title:'Inspirerat av Reg Park',sub:'5×5 i tre faser',art:['5×5'],tone:'e',level:'Nybörjare',goal:'Styrka',equip:'Gym',cats:['gym'],days:'3',rest:180,
  desc:'Ett av de första publicerade 5×5-programmen, från Reg Parks manual från 1960. Tre månader per fas, tre pass i veckan. I varje 5×5 är de två första seten uppvärmning och de tre sista på samma vikt.',
  schedule:'Fas 1 i tre månader, sedan fas 2 och fas 3. Vila 3–5 min i fas 1 och 2 min i fas 2 och 3. Inte till failure.',
  sources:[{label:'T Nation: Reg Park\u2019s 5x5 Program (2008)',url:'https://archive.t-nation.com/training/reg-parks-5x5-program/'}],
  passes:[
  {name:'Fas 1',ex:[P('45-Degree Back Extension',S(3,'10')),P('Back Squat',['w5','w5','5','5','5']),P('Barbell Bench Press',['w5','w5','5','5','5']),P('Deadlift',['w5','w5','5','5','5'])]},
  {name:'Fas 2',ex:[P('45-Degree Back Extension',S(4,'10')),P('Front Squat',['w5','w5','5','5','5']),P('Back Squat',['w5','w5','5','5','5']),P('Barbell Bench Press',['w5','w5','5','5','5']),P('Overhead Press',['w5','w5','5','5','5']),P('Clean High Pull',['w5','w5','5','5','5']),P('Deadlift',['w5','w5','5','5','5']),P('Barbell Standing Calf Raise',S(5,'25'))]},
  {name:'Fas 3',ex:[P('45-Degree Back Extension',S(4,'10')),P('Front Squat',['w5','w5','5','5','5']),P('Back Squat',['w5','w5','5','5','5']),P('Overhead Press',['w5','w5','5','5','5']),P('Barbell Bench Press',['w5','w5','5','5','5']),P('Barbell Row',['w5','w5','5','5','5']),P('Deadlift',['w5','w5','5','5','5']),P('Behind-the-Neck Press',['w5','w5','5','5','5']),P('Barbell Curl',['w5','w5','5','5','5']),P('Lying EZ-Bar Triceps Extension',S(5,'8')),P('Barbell Standing Calf Raise',S(5,'25'))]}]}
];
const CATS=[['home','Hemma','home'],['travel','Resa','plane'],['dumbbells','Bara hantlar','dumbbell'],['gym','Gym','gym'],['bodyweight','Kroppsvikt','body'],['cardio','Kondition','pulse']];
const LEVELS=['Nybörjare','Medel','Avancerad'],GOALS=['Muskler','Styrka','Kondition'],EQUIPS=['Gym','Hantlar','Kroppsvikt'];
/* turn a program pass into a routine/template the store accepts */
function passToTemplate(program,pass){
  return{name:(program.famous?program.person:program.title)+' · '+pass.name,exercises:pass.ex.map(e=>{const t=e.sets.map(parseTarget);const work=t.filter(x=>!x.warm&&x.lo);return{name:e.name,rest:program.rest||90,note:e.note||'',targetReps:work.length?work[work.length-1].text:'',sets:t.map(x=>({kg:0,reps:0,warmup:x.warm,tr:x.text}))}})};
}
function filterPrograms(list,f){f=f||{};return list.filter(p=>(!f.level||p.level===f.level||p.level==='Alla nivåer')&&(!f.goal||p.goal===f.goal)&&(!f.equip||p.equip===f.equip)&&(!f.cat||p.cats.includes(f.cat)))}
const api={version:340,SV,MUSCLE,PROGRAMS,FAMOUS,CATS,LEVELS,GOALS,EQUIPS,equipment,parseTarget,passToTemplate,filterPrograms,all:()=>PROGRAMS.concat(FAMOUS),byId:id=>PROGRAMS.concat(FAMOUS).find(p=>p.id===id)||null};
root.EvolvTrainingData=Object.freeze(api);
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
