(function(){
"use strict";
const $app = document.getElementById("app");
const $menu = document.getElementById("menu");
const $stars = document.getElementById("stars");
let stars = parseInt(localStorage.getItem("jd_stars")||"0",10)||0;
$stars.textContent = stars;
function addStar(n){ stars += (n||1); localStorage.setItem("jd_stars", stars); $stars.textContent = stars; }
const fmtR = r => (Math.round(r*100)/100).toString().replace(".", ",");
const rac = hc => hc/10;
const racText = hc => { const r = rac(hc); if(r===0) return "0 raciones (no cuenta)"; return fmtR(r)+(r===1?" ración":" raciones"); };
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function esc(s){ return String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
function h(html){ $app.innerHTML = html; window.scrollTo(0,0); }

const GAMES = [
  ["quiz","📝","Quiz","50 preguntas con explicación"],
  ["pairs","🔗","Emparejar","Une cada alimento con sus raciones"],
  ["plate","🍽️","Rellena el plato","Método del plato"],
  ["higher","⚖️","¿Cuál tiene más?","Compara dos alimentos"],
  ["cuenta","✅","¿Cuenta o no cuenta?","Alimentos con y sin HC"],
  ["calc","🧮","Monta tu comida","Suma raciones y llega al objetivo"],
  ["label","🏷️","Etiquetas","Regla de tres con la etiqueta"],
  ["helados","🍦","Helados","Rápidos o lentos"],
  ["edulcorantes","🍬","Edulcorantes","Azúcar, intensivos y polialcoholes"],
  ["vf","❓","Verdadero o falso","Mitos y verdades"],
  ["navidad","🎄","Navidad","Dulces de fiesta"],
  ["chuleta","📌","Chuleta","Resumen para repasar"],
  ["buscador","🔎","Buscador de alimentos","Tabla de raciones de HC (160 alimentos)"],
];

function buildMenu(cur){
  $menu.innerHTML = '<button data-go="home" class="'+(cur==="home"?"on":"")+'">Inicio</button>' +
    GAMES.map(g=>'<button data-go="'+g[0]+'" class="'+(cur===g[0]?"on":"")+'">'+g[1]+" "+g[2]+"</button>").join("");
}
document.addEventListener("click", e=>{
  const t = e.target.closest("[data-go]");
  if(t){ e.preventDefault(); location.hash = t.getAttribute("data-go")==="home" ? "" : t.getAttribute("data-go"); }
});

function home(){
  buildMenu("home");
  h('<section class="hero"><h1>Aprende jugando a contar raciones</h1>'+
    '<p>Juegos para adultos con diabetes. Practica el contaje de hidratos de carbono (HC), el método del plato, las etiquetas y los dulces de las fiestas.</p>'+
    '<p><b>1 ración = 10 g de hidratos de carbono.</b> Cada acierto suma una estrella ⭐.</p></section>'+
    '<div class="grid">'+GAMES.map(g=>'<button class="tile" data-go="'+g[0]+'"><span class="ic">'+g[1]+'</span><b>'+g[2]+'</b><small>'+g[3]+'</small></button>').join("")+'</div>');
}

// ---------- Quiz ----------
function runQuiz(pool, title, n){
  const qs = shuffle(pool).slice(0, n||10);
  let i=0, ok=0;
  function show(){
    if(i>=qs.length){ return result(); }
    const q = qs[i];
    const order = shuffle(q[1].map((t,k)=>[t,k]));
    h('<h1>'+title+'</h1><div class="bar"><i style="width:'+(i/qs.length*100)+'%"></i></div>'+
      '<div class="card"><span class="tag">Pregunta '+(i+1)+' de '+qs.length+'</span><h2>'+esc(q[0])+'</h2><div class="opts">'+
      order.map((o,idx)=>'<button class="opt" data-k="'+o[1]+'">'+esc(o[0])+'</button>').join("")+'</div><div id="fb"></div></div>');
    $app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
      const k = +b.dataset.k; const good = k===q[2];
      $app.querySelectorAll(".opt").forEach(x=>{ x.disabled=true; if(+x.dataset.k===q[2]) x.classList.add("ok"); });
      if(!good) b.classList.add("bad"); else { ok++; addStar(1); }
      document.getElementById("fb").innerHTML='<div class="fb '+(good?"ok":"bad")+'"><b>'+(good?"¡Correcto!":"No es esa.")+'</b> '+esc(q[3])+'</div><button class="btn" id="nx">'+(i+1<qs.length?"Siguiente":"Ver resultado")+'</button>';
      document.getElementById("nx").onclick=()=>{i++;show();};
    });
  }
  function result(){
    h('<div class="card result"><div class="big">'+(ok>=qs.length*0.8?"🏆":ok>=qs.length*0.5?"👍":"💪")+'</div><h2>'+ok+' de '+qs.length+' aciertos</h2>'+
      '<p>'+(ok>=qs.length*0.8?"Muy bien. Ya cuentas raciones como un experto.":ok>=qs.length*0.5?"Vas bien. Repasa la chuleta y vuelve a intentarlo.":"Buen comienzo. Mira la chuleta y prueba otra vez.")+'</p>'+
      '<button class="btn" id="again">Jugar otra vez</button> <button class="btn sec" data-go="chuleta">Ver chuleta</button></div>');
    document.getElementById("again").onclick=()=>runQuiz(pool,title,n);
  }
  show();
}

// ---------- Emparejar ----------
function runPairs(filter, title){
  let pool = FOODS.filter(f=>!filter || filter(f));
  // alimentos con cantidad de raciones distinta para que las parejas sean únicas
  const picked=[]; const seen=new Set();
  for(const f of shuffle(pool)){ if(!seen.has(f[1])){ seen.add(f[1]); picked.push(f); } if(picked.length===6) break; }
  const right = shuffle(picked.map(f=>f[1]));
  let selL=null, done=0, tries=0;
  h('<h1>'+title+'</h1><p>Toca un alimento y después sus raciones. 1 ración = 10 g de HC.</p><div class="pairs card"><div class="col" id="L">'+
    picked.map((f,i)=>'<button class="chip" data-hc="'+f[1]+'">'+f[2]+' '+esc(f[0])+'</button>').join("")+'</div><div class="col" id="R">'+
    right.map(v=>'<button class="chip" data-hc="'+v+'">'+esc(racText(v))+'</button>').join("")+'</div></div><div id="fb"></div>');
  const L=[...document.querySelectorAll("#L .chip")], R=[...document.querySelectorAll("#R .chip")];
  L.forEach(b=>b.onclick=()=>{ if(b.classList.contains("done"))return; L.forEach(x=>x.classList.remove("sel")); b.classList.add("sel"); selL=b; });
  R.forEach(b=>b.onclick=()=>{
    if(!selL||b.classList.contains("done"))return; tries++;
    if(+b.dataset.hc===+selL.dataset.hc){ b.classList.add("done"); selL.classList.remove("sel"); selL.classList.add("done"); selL=null; done++; addStar(1);
      if(done===picked.length){ document.getElementById("fb").innerHTML='<div class="fb ok"><b>¡Completado!</b> '+tries+' intentos para '+picked.length+' parejas.</div><button class="btn" id="again">Otra ronda</button>'; document.getElementById("again").onclick=()=>runPairs(filter,title); }
    } else { b.classList.add("wrong"); setTimeout(()=>b.classList.remove("wrong"),600); }
  });
}

// ---------- Plato ----------
function runPlate(){
  const byType = t => shuffle(PLATE_ITEMS.filter(i=>i[1]===t));
  const v=byType(0).slice(0,3), hn=byType(1).slice(0,2), pr=byType(2).slice(0,2), fr=byType(3).slice(0,2);
  const chips = shuffle([].concat(v,hn,pr,fr));
  const slots=[[0,"Verdura"],[0,"Verdura"],[1,"Harinas"],[2,"Proteína"],[3,"Postre: fruta"]];
  const filled=[null,null,null,null,null]; const used=new Set(); let sel=null;
  function draw(msg){
    h('<h1>Rellena el plato</h1><p>Método del plato: 2 partes de verdura, 1 de harinas, 1 de proteína y una pieza de fruta de postre. Toca un alimento y después el hueco donde va.</p>'+
      '<div class="plate">'+slots.slice(0,4).map((s,i)=>slotHtml(s,i)).join("")+'</div><div class="plate" style="grid-template-columns:1fr;max-width:210px">'+slotHtml(slots[4],4)+'</div>'+
      '<div class="card"><div class="palette">'+chips.map((c,i)=>'<button class="pal'+(used.has(i)?" used":"")+(sel===i?" sel":"")+'" data-i="'+i+'">'+c[2]+" "+esc(c[0])+'</button>').join("")+'</div></div>'+
      '<div id="fb">'+(msg||"")+'</div>');
    $app.querySelectorAll(".pal").forEach(b=>b.onclick=()=>{ const i=+b.dataset.i; if(used.has(i))return; sel=i; draw(); });
    $app.querySelectorAll(".slot").forEach(b=>b.onclick=()=>{
      const si=+b.dataset.s; if(filled[si]!==null||sel===null)return; const c=chips[sel];
      if(c[1]===slots[si][0]){ filled[si]=c; used.add(sel); sel=null; addStar(1);
        if(filled.every(x=>x)) { draw('<div class="fb ok"><b>¡Plato completo!</b> Las harinas (arroz, pasta, patata, legumbres o 40 g de pan) se cambian entre sí, y la verdura ocupa la mitad del plato. Los alimentos que sobran no caben: solo hay un hueco de harinas y uno de proteína.</div><button class="btn" id="again">Otro plato</button>'); document.getElementById("again").onclick=runPlate; }
        else draw('<div class="fb ok">¡Bien!</div>');
      } else { draw('<div class="fb bad"><b>Ahí no.</b> '+esc(c[0])+' no va en «'+slots[si][1]+'».</div>'); }
    });
  }
  function slotHtml(s,i){ const f=filled[i]; return '<button class="slot'+(f?" filled":"")+'" data-s="'+i+'">'+(f?'<span class="big">'+f[2]+'</span>'+esc(f[0]):'<b>'+s[1]+'</b><small>toca para colocar</small>')+'</button>'; }
  draw();
}

// ---------- Comparar ----------
function runHigher(){
  let round=0, ok=0; const N=10;
  function next(){
    if(round>=N){ h('<div class="card result"><div class="big">'+(ok>=8?"🏆":"👍")+'</div><h2>'+ok+' de '+N+'</h2><button class="btn" id="again">Otra vez</button></div>'); document.getElementById("again").onclick=runHigher; return; }
    let a,b; do{ a=FOODS[Math.floor(Math.random()*FOODS.length)]; b=FOODS[Math.floor(Math.random()*FOODS.length)]; }while(a[1]===b[1]);
    h('<h1>¿Cuál tiene más hidratos de carbono?</h1><div class="bar"><i style="width:'+(round/N*100)+'%"></i></div><div class="vs">'+
      '<button class="opt" data-v="a">'+a[2]+'<br>'+esc(a[0])+'</button><button class="opt" data-v="b">'+b[2]+'<br>'+esc(b[0])+'</button></div><div id="fb"></div>');
    $app.querySelectorAll(".opt").forEach(x=>x.onclick=()=>{
      const pickA = x.dataset.v==="a"; const good = pickA ? a[1]>b[1] : b[1]>a[1];
      $app.querySelectorAll(".opt").forEach(y=>{y.disabled=true; const ya=y.dataset.v==="a"; if((ya?a[1]>b[1]:b[1]>a[1])) y.classList.add("ok");});
      if(!good) x.classList.add("bad"); else {ok++; addStar(1);}
      document.getElementById("fb").innerHTML='<div class="fb '+(good?"ok":"bad")+'"><b>'+(good?"¡Sí!":"No.")+'</b> '+esc(a[0])+': '+fmtR(a[1])+' g de HC ('+racText(a[1])+'). '+esc(b[0])+': '+fmtR(b[1])+' g de HC ('+racText(b[1])+').</div><button class="btn" id="nx">Siguiente</button>';
      document.getElementById("nx").onclick=()=>{round++;next();};
    });
  }
  next();
}

// ---------- Clasificar ----------
function runClassify(key){
  const C = CLASSIFY[key]; const items = shuffle(C.items).slice(0, 10); let i=0, ok=0;
  function show(){
    if(i>=items.length){ h('<div class="card result"><div class="big">'+(ok>=8?"🏆":"👍")+'</div><h2>'+ok+' de '+items.length+'</h2><button class="btn" id="again">Otra vez</button></div>'); document.getElementById("again").onclick=()=>runClassify(key); return; }
    const it = items[i];
    h('<h1>'+C.title+'</h1><div class="bar"><i style="width:'+(i/items.length*100)+'%"></i></div><div class="card"><h2 class="big" style="text-align:center">'+esc(it[0])+'</h2><div class="opts">'+
      C.cats.map((c,k)=>'<button class="opt" data-k="'+k+'">'+esc(c)+'</button>').join("")+'</div><div id="fb"></div></div>');
    $app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
      const good = +b.dataset.k===it[1];
      $app.querySelectorAll(".opt").forEach(x=>{x.disabled=true; if(+x.dataset.k===it[1]) x.classList.add("ok");});
      if(!good) b.classList.add("bad"); else {ok++; addStar(1);}
      document.getElementById("fb").innerHTML='<div class="fb '+(good?"ok":"bad")+'"><b>'+(good?"¡Correcto!":"No.")+'</b> '+esc(it[2])+'</div><button class="btn" id="nx">Siguiente</button>';
      document.getElementById("nx").onclick=()=>{i++;show();};
    });
  }
  show();
}

// ---------- Calculadora / reto ----------
function runCalc(){
  const group = ["lácteos","fruta","pan","cereales","bebidas"];
  const list = FOODS.filter(f=>f[3]!=="navidad" && f[3]!=="fuera de casa" || false).slice(0,60);
  const targets=[3,4,5,6,8,10]; const target = targets[Math.floor(Math.random()*targets.length)];
  const counts = list.map(()=>0);
  function total(){ return counts.reduce((s,c,i)=>s+c*list[i][1],0); }
  function draw(msg){
    h('<h1>Monta tu comida</h1><div class="card"><p><b>Reto:</b> llega a <b>'+target+' raciones</b> ('+target*10+' g de HC), con un margen de media ración. Suma o resta porciones.</p>'+
      list.map((f,i)=>'<div class="row"><span>'+f[2]+' '+esc(f[0])+'<br><small>'+racText(f[1])+'</small></span><span class="ctr"><button data-m="'+i+'" aria-label="quitar">−</button><b>'+counts[i]+'</b><button data-p="'+i+'" aria-label="añadir">+</button></span></div>').join("")+
      '</div><div class="total" id="tot">Total: '+fmtR(total()/10)+' raciones · '+fmtR(total())+' g de HC · '+fmtR(total()/10)+' sobres de azúcar</div><button class="btn" id="chk">Comprobar</button> <button class="btn sec" id="rst">Otro reto</button><div id="fb">'+(msg||"")+'</div>');
    $app.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{counts[+b.dataset.p]++; const y=window.scrollY; draw(); window.scrollTo(0,y);});
    $app.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{const i=+b.dataset.m; if(counts[i]>0)counts[i]--; const y=window.scrollY; draw(); window.scrollTo(0,y);});
    document.getElementById("rst").onclick=runCalc;
    document.getElementById("chk").onclick=()=>{
      const r = total()/10; const good = Math.abs(r-target)<=0.5;
      if(good) addStar(3);
      draw('<div class="fb '+(good?"ok":"bad")+'"><b>'+(good?"¡Conseguido! +3 estrellas.":"Todavía no.")+'</b> Llevas '+fmtR(r)+' raciones y el objetivo es '+target+'.</div>');
    };
  }
  draw();
}

// ---------- Etiquetas ----------
function runLabel(){
  let n=0, ok=0; const N=8;
  function next(){
    if(n>=N){ h('<div class="card result"><div class="big">'+(ok>=6?"🏆":"👍")+'</div><h2>'+ok+' de '+N+'</h2><button class="btn" id="again">Otra vez</button></div>'); document.getElementById("again").onclick=runLabel; return; }
    let per100, grams, ex=null;
    if(n===0){ per100=25.2; grams=210; ex="Ejemplo de pizza: 420 g en total, te comes la mitad."; }
    else { per100 = 5+Math.floor(Math.random()*66); grams = 30+10*Math.floor(Math.random()*28); }
    const hc = per100*grams/100, r = hc/10;
    h('<h1>Calcula con la etiqueta</h1><div class="bar"><i style="width:'+(n/N*100)+'%"></i></div><div class="card"><span class="tag">Reto '+(n+1)+' de '+N+'</span>'+
      (ex?'<p><i>'+ex+'</i></p>':'')+'<p>La etiqueta dice <b>'+fmtR(per100)+' g de hidratos de carbono por 100 g</b>. Vas a comer <b>'+grams+' g</b>. ¿Cuántas raciones son?</p>'+
      '<p><input id="ans" type="number" step="0.1" inputmode="decimal" aria-label="Raciones"> raciones &nbsp; <button class="btn" id="go">Comprobar</button></p><div id="fb"></div></div>');
    document.getElementById("go").onclick=()=>{
      const v = parseFloat(String(document.getElementById("ans").value).replace(",",".")); if(isNaN(v))return;
      const good = Math.abs(v-r)<=0.3; if(good){ok++; addStar(1);}
      document.getElementById("fb").innerHTML='<div class="fb '+(good?"ok":"bad")+'"><b>'+(good?"¡Bien!":"Casi.")+'</b> Regla de tres: '+fmtR(per100)+' x '+grams+' ÷ 100 = '+fmtR(hc)+' g de HC, es decir '+fmtR(r)+' raciones (margen de ±0,3).</div><button class="btn" id="nx">Siguiente</button>';
      document.getElementById("go").disabled=true;
      document.getElementById("nx").onclick=()=>{n++;next();};
    };
  }
  next();
}

// ---------- Navidad ----------
function runNavidad(){
  h('<h1>🎄 Navidad con diabetes</h1><p>Los dulces de las fiestas tienen grasa y azúcar: conviene tomarlos en pequeñas cantidades y en momentos ocasionales. Mira siempre la etiqueta del producto que elijas.</p>'+
    '<div class="grid"><button class="tile" id="n1"><span class="ic">🔗</span><b>Emparejar dulces</b><small>Dulce y sus raciones</small></button>'+
    '<button class="tile" id="n2"><span class="ic">📝</span><b>Quiz de Navidad</b><small>Preguntas de fiestas</small></button></div>'+
    '<div class="card"><h2>Tabla rápida</h2><table><tr><th>Dulce</th><th>HC</th><th>Raciones</th></tr>'+
    FOODS.filter(f=>f[3]==="navidad").map(f=>'<tr><td>'+f[2]+' '+esc(f[0])+'</td><td>'+fmtR(f[1])+' g</td><td>'+fmtR(f[1]/10)+'</td></tr>').join("")+'</table></div>');
  document.getElementById("n1").onclick=()=>runPairs(f=>f[3]==="navidad","Navidad: empareja el dulce");
  const navQ = QUIZ.filter(q=>/mantecado|hojaldre|uvas|roscón|churros|turrón/i.test(q[0]));
  document.getElementById("n2").onclick=()=>runQuiz(navQ,"Quiz de Navidad",navQ.length);
}

// ---------- Verdadero o falso ----------
function runVF(){
  const items = shuffle(VF).slice(0,10); let i=0, ok=0;
  function show(){
    if(i>=items.length){ h('<div class="card result"><div class="big">'+(ok>=8?"🏆":"👍")+'</div><h2>'+ok+' de '+items.length+'</h2><button class="btn" id="again">Otra vez</button></div>'); document.getElementById("again").onclick=runVF; return; }
    const it=items[i];
    h('<h1>Verdadero o falso</h1><div class="bar"><i style="width:'+(i/items.length*100)+'%"></i></div><div class="card"><h2>'+esc(it[0])+'</h2><div class="opts"><button class="opt" data-v="1">✅ Verdadero</button><button class="opt" data-v="0">❌ Falso</button></div><div id="fb"></div></div>');
    $app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
      const good = (b.dataset.v==="1")===it[1];
      $app.querySelectorAll(".opt").forEach(x=>{x.disabled=true; if((x.dataset.v==="1")===it[1]) x.classList.add("ok");});
      if(!good) b.classList.add("bad"); else {ok++; addStar(1);}
      document.getElementById("fb").innerHTML='<div class="fb '+(good?"ok":"bad")+'"><b>'+(it[1]?"Verdadero.":"Falso.")+'</b> '+esc(it[2])+'</div><button class="btn" id="nx">Siguiente</button>';
      document.getElementById("nx").onclick=()=>{i++;show();};
    });
  }
  show();
}

// ---------- Chuleta ----------
function chuleta(){
  h('<h1>📌 Chuleta para repasar</h1>'+
  '<div class="card"><h2>Conceptos básicos</h2><ul><li><b>Ración:</b> 10 g de HC.</li><li><b>Factor de sensibilidad:</b> cuántos mg/dl baja la glucemia con 1 UI de insulina rápida.</li><li><b>Ratio:</b> unidades de insulina rápida por cada ración de HC.</li><li><b>Bolo corrector:</b> (glucemia actual − glucemia objetivo) ÷ factor de sensibilidad.</li><li>Ratio y factor de sensibilidad son personales: los pauta tu equipo.</li></ul></div>'+
  '<div class="card"><h2>Cuentan</h2><p>Lácteos (leche, yogur), cereales, pan, legumbres, patatas, verduras con almidón, fruta y otros productos con azúcar o harina.</p><h2>No hay que contar</h2><p>Queso, huevos, carne, pescado, marisco, aguacate, café solo, té en agua, embutido de pavo o jamón y atún (cocinados al vapor, hervidos, al horno, en papillote…).</p></div>'+
  '<div class="card"><h2>Medidas útiles</h2><table><tr><th>Alimento</th><th>HC</th></tr><tr><td>Vaso de leche 200 ml</td><td>10 g (1 R)</td></tr><tr><td>Yogur natural 125 ml</td><td>5 g (0,5 R)</td></tr><tr><td>Yogur de sabores 125 ml</td><td>15 g (1,5 R)</td></tr><tr><td>Pieza de fruta como la mano</td><td>20 g (2 R)</td></tr><tr><td>Pan</td><td>La mitad de su peso en g de HC</td></tr><tr><td>Vaso medidor</td><td>20 g (2 R)</td></tr><tr><td>1 sobre de azúcar</td><td>10 g (1 R)</td></tr></table></div>'+
  '<div class="card"><h2>Estrategias culinarias</h2><ul><li>Pan integral, congelado y luego tostado.</li><li>Añadir grasa saludable y proteína a los HC.</li><li>Fruta entera, no zumos.</li><li>Empezar la comida por vegetales (fibra) aliñados con vinagre.</li><li>Postre: fruta entera o yogur natural.</li></ul></div>'+
  '<div class="card"><h2>Método del plato</h2><p>Plato en 4 partes: 2 de verdura o ensalada, 1 de harinas (patata, pasta, legumbres, arroz o 40 g de pan) y 1 de proteína. De postre, una pieza de fruta.</p></div>'+
  '<div class="card"><h2>Etiquetas</h2><ul><li>HC en lo que comes = HC por 100 g x gramos ÷ 100. Divide entre 10 para tener raciones.</li><li>«Sin azúcares» no es «sin HC».</li><li>Bajo en azúcares: menos de 5 g por 100 g (sólidos) o 2,5 g por 100 ml (líquidos). Sin azúcares: menos de 0,5 g.</li><li>%VRN: porcentaje de la cantidad diaria recomendada de ciertos nutrientes.</li></ul></div>'+
  '<div class="card"><h2>Edulcorantes</h2><ul><li>Azúcares naturales (sacarosa, fructosa, lactosa): suben la glucemia.</li><li>Polialcoholes (sorbitol, maltitol, xilitol, eritritol): suben la mitad; en exceso, diarrea.</li><li>Intensivos (aspartamo, sacarina, sucralosa, estevia…): no suben la glucemia ni aportan calorías.</li></ul></div>'+
  '<div class="card"><h2>Grasa y proteína (UGP)</h2><p>1 UGP = 150 kcal. 1 g de grasa = 9 kcal; 1 g de proteína = 4 kcal. Aproximadamente 1 UGP: 1 cucharada sopera de aceite de oliva (17 g), 20 g de mantequilla, unos 30 g de frutos secos, 128 g de yogur griego. Comidas como la pizza combinan HC, grasa y proteína. El reparto de insulina lo decide tu equipo, ayudándote de los sensores de glucosa para aprender.</p></div>'+
  '<div class="card"><h2>Helados</h2><p>Rápidos (agua y azúcar): efecto a los 15 min. Lentos (con nata, chocolate, yogur, frutos secos): efecto a los 45 min.</p></div>');
}

// ---------- Buscador ----------
function runBuscador(){
  const T = window.TABLA||[];
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const cats = ["Todas"].concat(T.map(r=>r[0]).filter((c,i,a)=>a.indexOf(c)===i));
  let cat = "Todas", q = "";
  h('<h1>🔎 Buscador de alimentos</h1>'+
    '<div class="card"><p>Busca un alimento y mira cuántos gramos son <b>1 ración (10 g de HC)</b>, sus medidas habituales y su índice glucémico (I.G.).</p>'+
    '<input type="search" id="bq" placeholder="Escribe un alimento (ej. manzana, arroz, pizza)" aria-label="Buscar alimento" style="width:100%;font-size:1.1rem;padding:.6rem;border:2px solid var(--line);border-radius:.6rem">'+
    '<div id="bcats" class="menu" style="margin-top:.6rem"></div></div>'+
    '<div id="bres"></div>'+
    '<div class="card"><h2>Fuente</h2><p>Tabla de raciones de hidratos de carbono del Hospital de Antequera (Área Sanitaria Norte de Málaga, Servicio Andaluz de Salud), cuya bibliografía es la Fundación para la Diabetes. Los datos están copiados tal cual de esa tabla. * Alimentos con alto contenido en grasas no saludables y/o azúcares añadidos: no se recomienda su consumo y nunca deberían desplazar a los alimentos saludables. ** No se recomienda el consumo frecuente de bebidas alcohólicas ni refrescos azucarados. I.G.: verde = bajo (55 o menos), naranja = moderado (56-69), rojo = elevado (70 o más). Las cantidades son orientativas.</p></div>');
  const $q = document.getElementById("bq"), $c = document.getElementById("bcats"), $r = document.getElementById("bres");
  function igBadge(ig){ if(!ig) return ""; const n=+ig; const col = n>=70?"#f87171":n>=56?"#fdba74":"#86efac"; return '<span style="background:'+col+';border-radius:.5rem;padding:.1rem .5rem;font-weight:700;color:#14213d">I.G. '+esc(ig)+'</span>'; }
  function draw(){
    $c.innerHTML = cats.map(c=>'<button data-cat="'+esc(c)+'" class="'+(c===cat?"on":"")+'">'+esc(c)+'</button>').join("");
    const nq = norm(q.trim());
    const list = T.filter(r => (cat==="Todas"||r[0]===cat) && (!nq || norm(r[1]).includes(nq)));
    if(!list.length){ $r.innerHTML='<div class="card"><p>No hay ningún alimento con ese nombre en la tabla.</p></div>'; return; }
    $r.innerHTML = '<p style="color:#4b5a75">'+list.length+' alimento'+(list.length===1?"":"s")+'</p>' + list.map((r,i)=>{
      const g = r[2]==="Libre" ? "<b>Libre</b> (no hace falta contar)" : '1 ración = <b>'+esc(r[2])+' g</b>';
      const meds = r[3].length ? '<ul style="margin:.4rem 0 0;padding-left:1.2rem">'+r[3].map(m=>'<li>'+esc(m[0])+': <b>'+esc(m[1])+'</b> '+(m[1]==="1"?"ración":"raciones")+'</li>').join("")+'</ul>' : "";
      const calc = r[2]!=="Libre" ? '<div style="margin-top:.5rem">Si comes <input type="number" min="0" inputmode="decimal" class="gcalc" data-g="'+esc(r[2])+'" placeholder="g" style="width:5.5rem"> g de este alimento: <b class="gout">–</b></div>' : "";
      return '<div class="card"><h2 style="margin:0 0 .3rem">'+esc(r[1])+(r[5]?' '+esc(r[5]):'')+'</h2><div style="color:#4b5a75;font-size:.85rem">'+esc(r[0])+'</div><p style="margin:.4rem 0">'+g+' '+igBadge(r[4])+'</p>'+meds+calc+'</div>';
    }).join("");
  }
  $q.addEventListener("input", ()=>{ q=$q.value; draw(); });
  $c.addEventListener("click", e=>{ const b=e.target.closest("[data-cat]"); if(b){ cat=b.getAttribute("data-cat"); draw(); } });
  $r.addEventListener("input", e=>{ const i=e.target.closest(".gcalc"); if(!i) return; const g=parseFloat(i.getAttribute("data-g")); const v=parseFloat(i.value.replace(",","."));
    const out=i.parentNode.querySelector(".gout"); if(!(v>=0)){ out.textContent="–"; return; } const rr=v/g; out.textContent = fmtR(rr)+(rr===1?" ración":" raciones")+" ("+fmtR(rr*10)+" g de HC)"; });
  draw();
}

function route(){
  const r = (location.hash||"").replace("#","")||"home";
  if(r==="home"){ return home(); }
  buildMenu(r);
  if(r==="quiz") return runQuiz(QUIZ,"Quiz de raciones",10);
  if(r==="pairs") return runPairs(f=>f[3]!=="navidad","Emparejar alimentos y raciones");
  if(r==="plate") return runPlate();
  if(r==="higher") return runHigher();
  if(r==="calc") return runCalc();
  if(r==="label") return runLabel();
  if(r==="vf") return runVF();
  if(r==="navidad") return runNavidad();
  if(r==="chuleta") return chuleta();
  if(r==="buscador") return runBuscador();
  if(CLASSIFY[r]) return runClassify(r);
  home();
}
window.addEventListener("hashchange", route);
route();
})();
