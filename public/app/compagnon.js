/* Compagnon de bord : moteur de l'application. Généré par tools/import-compagnon.py, ne pas modifier à la main. */
window.startCompagnon = function(DATA){
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  $(".hero-name").innerHTML = esc(DATA.vehicle.heroPrefix||"")+" <span>"+esc(DATA.vehicle.heroName||"")+"</span>";
  function dlogoHtml(){return DATA.dealer.logoUrl ? '<div class="dlogo img'+(DATA.dealer.website?' link':'')+'" title="Site de la concession"><img src="'+esc(DATA.dealer.logoUrl)+'" alt=""></div>' : '<div class="dlogo" aria-hidden="true">'+esc(dealerInitials())+'</div>'}
  function dealerInitials(){return (DATA.dealer.name||"").split(/\s+/).filter(function(w){return w.length>2}).slice(0,2).map(function(w){return w.charAt(0)}).join("").toUpperCase() || "CDB"}
  $$(".dlogo").forEach(function(d){if(DATA.dealer.logoUrl){d.innerHTML = '<img src="'+esc(DATA.dealer.logoUrl)+'" alt="">'; d.classList.add("img")} else d.textContent = dealerInitials()});
  // Dealership logo (header and dealership card) opens its website.
  function dealerSite(e){var l = e.target.closest(".top .dlogo, .card .dlogo"); if(!l || !DATA.dealer.website) return; e.preventDefault(); e.stopPropagation(); window.open(DATA.dealer.website, "_blank", "noopener")}
  document.addEventListener("click", dealerSite, true);
  if(DATA.dealer.website) $$(".top .dlogo").forEach(function(d){d.classList.add("link"); d.setAttribute("role","link"); d.setAttribute("title","Site de "+(DATA.dealer.name||"la concession"))});
  (function(){var im = $("#planSvg image"); im.setAttribute("href",DATA.vehicle.planUrl || (DATA.vehicle.spots.length ? "/app/plan-van.svg" : "")); if(!DATA.vehicle.planUrl && !DATA.vehicle.spots.length) im.remove()})();
  var titles = {home:"Compagnon de bord",daily:"Gestes du quotidien",equip:"Mes équipements",rdv:"Rendez-vous atelier",weight:"Poids et charge",hand:"Mise en main",what:"C'est quoi, ça ?",diag:"J'ai un souci",game:"Conseils & Astuces"};
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  var toastTimer;
  function toast(msg){var t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.hidden=true},2600)}

  function go(id){
    $$(".screen").forEach(function(s){s.hidden = s.id !== id});
    $("#title").textContent = titles[id];
    $("#back").hidden = id === "home";
    $$(".nav button").forEach(function(b){b.setAttribute("aria-current", b.dataset.go === id ? "true" : "false")});
    if(id==="what") renderWhat();
    if(id==="equip") renderEquip();
    if(id==="rdv") renderRdv();
    if(id==="weight") renderWeight();
    if(id==="hand") renderHand();
    if(id==="daily") renderChecks();
    if(typeof updateCount==="function") updateCount();
    if(id==="diag") renderDiagList();
    if(id==="game") renderGame();
    window.scrollTo(0,0);
  }
  document.addEventListener("click",function(e){
    var b = e.target.closest("[data-go]");
    if(b){go(b.dataset.go)}
  });
  $("#back").addEventListener("click",function(){go("home")});

  /* ---------- Gestes du quotidien ---------- */
  var LISTS = DATA.lists;
  var REMINDERS = DATA.reminders;
  var OWN_ALIAS = DATA.config.OWN_ALIAS;
  function ownA(i){return own[i] || (OWN_ALIAS[i] && own[OWN_ALIAS[i]])}
  function RL(){return REMINDERS.filter(function(r){return !r.needs || r.needs.some(function(i){return ownA(i)})})}
  var activeList = null; // null: the menu of the lists
  var checked = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_chk")||"{}")||{}}catch(e){} return o})();
  function chkSave(){lsSet("cdb_chk",JSON.stringify(checked))}
  var LIST_NAMES = {arrivee:"Arrivée",depart:"Départ"};
  var SECTIONS = [["route","Sur la route","À cocher à chaque étape"],["saison","Saisons et entretien","Les routines de l’année"]];
  var PLACES = [["camping","Camping ou aire de service"],["libre","Stationnement libre"]];
  function listTitle(k){return (LISTS[k] && LISTS[k].title) || LIST_NAMES[k] || k}
  function listSection(k){var s = LISTS[k] && LISTS[k].section; return s==="route" || s==="saison" ? s : (k==="arrivee"||k==="depart" ? "route" : "saison")}
  function meta(n){checked[n] = (checked[n] && typeof checked[n]==="object") ? checked[n] : {}; return checked[n]}
  function place(){return checked._w==="libre" ? "libre" : "camping"}
  // A list unticks itself: « jour » = the day after it was started, a number = that many days after.
  function dayOf(t){var d = new Date(t); return d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate()}
  function expired(k){
    var r = LISTS[k] && LISTS[k].reset, t = meta("_t")[k]; if(!r || !t) return false;
    return r==="jour" ? dayOf(t)!==dayOf(Date.now()) : Date.now()-t > Number(r)*86400000;
  }
  function freshen(){var ch = false; Object.keys(LISTS).forEach(function(k){if(expired(k)){checked[k] = {}; delete meta("_t")[k]; delete meta("_d")[k]; ch = true}}); if(ch) chkSave()}
  function resetText(k){var r = LISTS[k] && LISTS[k].reset; return !r ? "" : r==="jour" ? "Elle se décoche toute seule le lendemain." : "Elle se décoche toute seule "+(Number(r)%30===0 && Number(r)>=30 ? (Number(r)/30)+" mois" : r+" jours")+" après le début."}
  // The lines for this vehicle: « eq » = at least one of these pieces of equipment (lines of the same « group »: all
  // shown if the customer ticked none of them, e.g. the battery type not known), « variant » = [question, answer],
  // « where » = only for a stop in a campsite or service area, or only for free parking.
  function listItems(k){
    var L = LISTS[k] || {}, items = L.items || [], O = (typeof own==="object" && own) || {}, V = (typeof vars==="object" && vars) || {}, w = place();
    var has = function(ids){return (ids||[]).some(function(i){return O[i] || (OWN_ALIAS && OWN_ALIAS[i] && O[OWN_ALIAS[i]])})};
    var groupKnown = {};
    items.forEach(function(it){if(it && it.group && has(it.eq)) groupKnown[it.group] = true});
    return items.map(function(it,i){return {i:i, t: typeof it==="string" ? it : it.t, it:it}}).filter(function(x){
      var it = x.it; if(typeof it==="string") return true;
      if(L.places && it.where && it.where!==w) return false;
      if(it.variant && V[it.variant[0]] && V[it.variant[0]]!=="ns" && V[it.variant[0]]!==it.variant[1]) return false;
      if(it.eq && it.eq.length && !has(it.eq)) return it.group ? !groupKnown[it.group] : false;
      return true;
    });
  }
  function counts(k){var shown = listItems(k), done = checked[k] || {}; return {n: shown.length, d: shown.filter(function(x){return done[x.i]}).length}}
  function itemHtml(t){var m = /^(.{3,90}?) : (.+)$/.exec(t); return m ? '<b>'+esc(m[1])+' :</b> '+esc(m[2]) : esc(t)}
  function renderMenu(){
    var seg = $("#dailyseg");
    seg.innerHTML = SECTIONS.map(function(S){
      var ks = Object.keys(LISTS).filter(function(k){return listSection(k)===S[0]}); if(!ks.length) return "";
      return '<p class="eyebrow dmenu-h">'+esc(S[1])+' <span>'+esc(S[2])+'</span></p><div class="dmenu">'+ks.map(function(k){
        var c = counts(k), state = c.n && c.d===c.n ? '<span class="dchip ok">Fait</span>' : c.d ? '<span class="dchip">'+c.d+' sur '+c.n+'</span>' : '<span class="dchip mut">'+c.n+' gestes</span>';
        return '<button type="button" class="dmenu-item" data-list="'+esc(k)+'"><span class="dmenu-t"><strong>'+esc(listTitle(k))+'</strong>'+(LISTS[k].goal ? '<small>'+esc(LISTS[k].goal)+'</small>' : '')+'</span>'+state+'<span class="go" aria-hidden="true">›</span></button>';
      }).join("")+'</div>';
    }).join("");
  }
  function renderChecks(){
    freshen();
    var menu = !activeList || !LISTS[activeList];
    $("#checkpart").hidden = menu; $("#dailynote").hidden = menu;
    var g = $("#dailygoal");
    if(menu){activeList = null; g.hidden = true; renderMenu(); return}
    var L = LISTS[activeList], ul = $("#checks"), done = checked[activeList] || {};
    $("#dailyseg").innerHTML = '<button type="button" class="lnk dback" data-menu>‹ Toutes les listes</button><h2 class="dtitle">'+esc(listTitle(activeList))+'</h2>'+
      (L.places ? '<p class="eyebrow">Où vous arrêtez-vous ?</p><div class="seg dplace" role="group" aria-label="Où vous arrêtez-vous">'+PLACES.map(function(p){return '<button type="button" data-place="'+p[0]+'" aria-pressed="'+(place()===p[0])+'">'+esc(p[1])+'</button>'}).join("")+'</div>'+
        (place()==="libre" ? '<p class="dplace-tip">Stationné, pas campé : rien ne doit dépasser du véhicule, rien ne doit couler, et la durée est souvent limitée par la commune.</p>' : '') : '');
    g.hidden = !L.goal; g.innerHTML = L.goal ? '<b>Le but :</b> '+esc(L.goal) : '';
    ul.innerHTML = listItems(activeList).map(function(x){
      return '<li><label><input type="checkbox" data-i="'+x.i+'"'+(done[x.i]?' checked':'')+'><span>'+itemHtml(x.t)+'</span></label></li>';
    }).join("");
    $("#dailynote").innerHTML = [L.note ? esc(L.note) : '', esc(resetText(activeList))].filter(Boolean).join(' ') + ' <button class="lnk" type="button" id="chkreset">Tout décocher</button>';
    updateProgress(false);
  }
  function updateProgress(announce){
    var c = counts(activeList), pct = c.n ? Math.round(c.d/c.n*100) : 0;
    $("#plabel").textContent = c.d + " sur " + c.n;
    $("#ppct").textContent = pct + " %";
    $("#pbar").style.width = pct + "%";
    if(c.n && c.d===c.n){ if(!meta("_d")[activeList]){meta("_d")[activeList] = Date.now(); chkSave()} } else if(meta("_d")[activeList]){delete meta("_d")[activeList]; chkSave()}
    if(announce && c.d===c.n && c.n>0) toast(activeList==="depart" ? "Liste complétée. Bon voyage !" : "Liste complétée. Bravo !");
  }
  $("#checks").addEventListener("change",function(e){
    var i = e.target.dataset.i; if(i===undefined) return;
    checked[activeList] = checked[activeList] || {};
    if(e.target.checked){ checked[activeList][i] = 1; if(!meta("_t")[activeList]) meta("_t")[activeList] = Date.now() } else delete checked[activeList][i];
    if(!Object.keys(checked[activeList]).length) delete meta("_t")[activeList];
    chkSave(); updateProgress(true);
  });
  $("#daily").addEventListener("click",function(e){
    var b = e.target.closest("#dailyseg [data-list]");
    if(b){activeList = b.dataset.list; renderChecks(); window.scrollTo(0,0); return}
    if(e.target.closest("[data-menu]")){activeList = null; renderChecks(); return}
    var pl = e.target.closest("[data-place]");
    if(pl){checked._w = pl.dataset.place; chkSave(); renderChecks(); return}
    if(e.target.closest("#chkreset")){checked[activeList] = {}; delete meta("_t")[activeList]; delete meta("_d")[activeList]; chkSave(); renderChecks(); toast("Liste remise à zéro.")}
  });
  renderChecks();

  /* ---------- Stockage local facultatif (jamais requis) ---------- */
  function lsGet(k){try{return window.localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{window.localStorage.setItem(k,v)}catch(e){} if(window.CDB_SYNC) window.CDB_SYNC.changed(k,v)}
  function lsDel(k){try{window.localStorage.removeItem(k)}catch(e){} if(window.CDB_SYNC) window.CDB_SYNC.changed(k,null)}
  function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}

  /* ---------- Photo du véhicule ---------- */
  var PH = DATA.vehicle.photos.map(function(p){return p.url});
  var PIT = DATA.vehicle.photos.map(function(p,n){return {id:p.id,n:n}});
  var PHOTOS = {};
  var HERO = DATA.vehicle.heroUrl || "";
  var DEFAULT_PHOTO = HERO;
  function setPhoto(url){
    $("#vphoto").src = url || DEFAULT_PHOTO;
    $("#vimg").classList.add("custom");
    $("#vreset").hidden = !url;
  }
  function loadPhoto(file){
    if(!file) return;
    var fr = new FileReader();
    fr.onload = function(){
      var im = new Image();
      im.onload = function(){
        var m = 720, sc = Math.min(1, m/Math.max(im.width,im.height));
        var c = document.createElement("canvas"); c.width = Math.round(im.width*sc); c.height = Math.round(im.height*sc);
        c.getContext("2d").drawImage(im,0,0,c.width,c.height);
        var url = c.toDataURL("image/jpeg",0.82);
        setPhoto(url); lsSet("cdb_photo",url); toast("Photo remplacée et sauvegardée.");
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  $("#vcam").addEventListener("click",function(){$("#fcam").click()});
  $("#vlib").addEventListener("click",function(){$("#flib").click()});
  $("#fcam").addEventListener("change",function(e){loadPhoto(e.target.files[0]); e.target.value=""});
  $("#flib").addEventListener("change",function(e){loadPhoto(e.target.files[0]); e.target.value=""});
  $("#vreset").addEventListener("click",function(){setPhoto(null); lsDel("cdb_photo")});
  (function(){var p = lsGet("cdb_photo"); setPhoto(p || null)})();

  /* ---------- Catalogue des équipements ---------- */
  var CATS = DATA.cats;
  var EQUIP = DATA.equipment.map(function(q){return Object.assign({img:"",kw:"",tip:""},q)});
  EQUIP.forEach(function(q){q.idx = norm(q.name+" "+q.kw+" "+q.text); if(!q.spot) q.spot = null});
  function eqById0(id){return EQUIP.filter(function(q){return q.id===id})[0]}
  PIT.forEach(function(p){if(eqById0(p.id)) PHOTOS[p.id] = p.n});
  var SPOT_V114 = DATA.vehicle.spotOverrides || {};
  EQUIP.forEach(function(q){if(SPOT_V114[q.id]) q.spot = SPOT_V114[q.id]});
  var V114_EXTRA = DATA.vehicle.extra || [];
  /* ---------- Équipements et photos ajoutés à la main (V39) ---------- */
  var UPH = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_uph")||"{}")||{}}catch(e){} return o})();
  var UEQ = (function(){var a = []; try{a = JSON.parse(lsGet("cdb_ueq")||"[]")||[]}catch(e){} return Array.isArray(a)?a:[]})();
  function uphSave(){var v = JSON.stringify(UPH); try{window.localStorage.setItem("cdb_uph",v)}catch(e){if(!window.CDB_SYNC) return false} if(window.CDB_SYNC) window.CDB_SYNC.changed("cdb_uph",v); return true}
  function ueqSave(){lsSet("cdb_ueq",JSON.stringify(UEQ))}
  function addCustom(c){var q = {id:c.id,cat:c.cat,name:c.name,base:false,spot:null,text:c.text||"Équipement ajouté par vous. Notez son modèle et ajoutez une photo pour le retrouver facilement.",tip:"",img:"",kw:"",custom:true}; q.idx = norm(q.name+" "+q.text); EQUIP.push(q); return q}
  UEQ.forEach(addCustom);
  var KIDS = {};
  EQUIP.forEach(function(q){if(q.grp && q.grp!==q.id && eqById0(q.grp)) (KIDS[q.grp] = KIDS[q.grp]||[]).push(q)});
  EQUIP.forEach(function(q){if(KIDS[q.id]) q.idx += " "+norm(KIDS[q.id].map(function(k){return k.name+" "+(k.kw||"")}).join(" "))});
  function isEns(id){return !!KIDS[id]}
  function isKid(q){return !!(q && q.grp && KIDS[q.grp])}
  function kidsOf(id){return (KIDS[id]||[]).filter(function(k){return !DATA.config.HIDDEN_EQ[k.id]})}
  function ensOn(id){kidsOf(id).forEach(function(k){if(k.role==="always" && !k.noimpl) own[k.id] = true})}
  function ensOff(id){kidsOf(id).forEach(function(k){delete own[k.id]})}
  function syncEnsembles(){Object.keys(KIDS).forEach(function(id){if(!own[id] && kidsOf(id).some(function(k){return own[k.id]})) own[id] = true; if(own[id]) ensOn(id);
    // The choice made in an ensemble (AGM, gel or lithium battery) is also its type, for the diagnostics and the lists.
    var V = DATA.config.VARIANTS[id]; if(V && V.pick){var p = kidsOf(id).filter(function(k){return k.role==="pick" && own[k.id]})[0]; var cur = (typeof vars==="object" && vars) ? vars[id] : null; if(p && cur!==p.id && typeof vars==="object"){vars[id] = p.id; varSave()}}})}
  function pickOn(k){kidsOf(k.grp).forEach(function(o){if(o.pick===k.pick && o.id!==k.id) delete own[o.id]})}
  var DATES = (function(){try{var o = JSON.parse(lsGet("cdb_dates")||"{}"); return o && typeof o==="object" ? o : {}}catch(e){return {}}})();
  function addMonths(ym,n){var p = String(ym).split("-"), y = +p[0], m = +p[1]-1+n; return new Date(y+Math.floor(m/12), ((m%12)+12)%12, 1)}
  function dueOf(q){
    var d = q.dated, v = DATES[q.id]; if(!d || !v) return null;
    if(d.kind==="until") return addMonths(v,0);
    if(d.kind==="made") return addMonths(v,12*(d.years||10));
    return addMonths(v,d.months||12);
  }
  function dueText(q){
    var w = q.dated.what, due = dueOf(q);
    if(!due) return w ? "Notez cette date : l'appli vous rappellera de renouveler la "+esc(w)+"." : q.dated.kind==="every" ? "Notez la date du dernier changement : l'appli vous le rappellera." : "Notez la date marquée dessus : l'appli vous rappellera de le changer.";
    var label = due.toLocaleDateString("fr-FR",{month:"long",year:"numeric"}), late = due <= new Date();
    if(w) return late ? '<b class="klate">⚠️ À renouveler : date dépassée ('+esc(label)+').</b>' : 'À renouveler avant <b>'+esc(label)+'</b>. Un rappel arrivera dans le carnet d\'entretien.';
    return late ? '<b class="klate">⚠️ À changer : date dépassée ('+esc(label)+').</b>' : 'À changer avant <b>'+esc(label)+'</b>. Un rappel arrivera dans le carnet d\'entretien.';
  }
  function dateBlock(q){
    if(!q.dated) return "";
    return '<div class="kdate"><label>'+esc(q.dated.label || (q.dated.kind==="every" ? "Date du dernier changement" : "Date marquée dessus"))+'<input class="search" type="month" data-date="'+q.id+'" value="'+esc(DATES[q.id]||"")+'"></label><small class="kdue">'+dueText(q)+'</small></div>';
  }

  function baseOwn(){var o = {}; (DATA.vehicle.equipment||[]).forEach(function(i){if(eqById0(i)) o[i]=true}); return o}
  var own = (function(){
    var s = lsGet("cdb_own"); if(s){try{var o = JSON.parse(s); if(o && typeof o==="object") return o}catch(e){}}
    return baseOwn();
  })();
  function saveOwn(){lsSet("cdb_own",JSON.stringify(own))}
  /* ---------- Équipements implicites (V40) : cocher le parent coche d'office ses éléments ---------- */
  var IMPL = DATA.config.IMPL;
  var APP_VARS = DATA.config.APP_VARS;
  var IMPL_VISIBLE = DATA.config.IMPL_VISIBLE;
  var HIDDEN_EQ = DATA.config.HIDDEN_EQ;
  var IMPL_REV = {};
  Object.keys(IMPL).forEach(function(p){IMPL[p].forEach(function(c){(IMPL_REV[c] = IMPL_REV[c]||[]).indexOf(p)<0 && IMPL_REV[c].push(p)})});
  function isHidden(id){if(isKid(eqById0(id))) return true; if(KIDS[id]) return !!HIDDEN_EQ[id]; return !!HIDDEN_EQ[id] || (!!IMPL_REV[id] && !IMPL_VISIBLE[id])}
  function syncImplied(){
    delete own.comp;
    Object.keys(IMPL_REV).forEach(function(c){
      if(IMPL_VISIBLE[c] || !eqById(c)) return;
      if(IMPL_REV[c].some(function(p){return ownA(p)})) own[c] = true; else delete own[c];
    });
  }
  function implOn(parent){(IMPL[parent]||[]).forEach(function(c){if(eqById(c)) own[c] = true})}
  function ownCount(){return EQUIP.filter(function(q){return own[q.id] && !isHidden(q.id)}).length}
  function eqById(id){return EQUIP.filter(function(q){return q.id===id})[0]}
  function updateCount(){
    renderDims();
    var n = ownCount();
    $("#eqcount").textContent = n + " équipement" + (n>1?"s":"") + " dans votre véhicule. Touchez pour modifier.";
    $("#eqtotal").textContent = n + " équipement" + (n>1?"s":"") + " coché" + (n>1?"s":"");
  }


  /* ---------- Dimensions du véhicule selon les équipements ---------- */
  var MODEL = DATA.vehicle.model;
  var DIMS = DATA.config.DIMS;
  var dimv = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_dim")||"{}")||{}}catch(e){} return o})();
  function dimVal(id){var v = dimv[id]; return (typeof v==="number" && v>=0) ? v : DIMS[id].v}
  function fm(x){return x.toFixed(2).replace(".",",")+" m"}
  function dimCell(k,icon,base,key){
    var best = null;
    Object.keys(DIMS).forEach(function(id){
      var d = DIMS[id]; if(d.t!==key || !own[id]) return;
      var v = dimVal(id); if(v>0 && (!best || v>best.v)) best = {v:v,n:d.n};
    });
    var tot = base + (best ? best.v/100 : 0);
    return '<button type="button" class="dim'+(dimOpen===key?' on':'')+'" data-dimk="'+key+'" aria-expanded="'+(dimOpen===key)+'"><span class="k">'+icon+k+'</span><span class="v">'+fm(tot)+'</span><span class="d">'+(best ? 'Base '+fm(base)+' + <b>'+best.v+' cm</b> ('+esc(best.n)+', la plus grande mesure)' : 'Base '+fm(base)+', sans équipement ajouté')+'</span><span class="dimgo">Voir et ajuster ›</span></button>';
  }
  var dimOpen = null;
  // What adds to the length (or height): each piece of equipment checked, with its size, adjustable to the real one.
  function renderDimPanel(){
    var p = $("#dimpanel"); if(!p) return;
    p.hidden = !dimOpen; if(!dimOpen) return;
    var key = dimOpen, base = key==="l" ? MODEL.l : MODEL.h;
    var ids = Object.keys(DIMS).filter(function(id){return DIMS[id].t===key && own[id]});
    var h = '<p class="eyebrow">'+(key==="l"?"Ce qui dépasse à l'arrière":"Ce qui dépasse du toit")+'</p>' +
      '<div class="ln"><span>'+(key==="l"?"Longueur":"Hauteur")+' du véhicule, sans équipement</span><b>'+fm(base)+'</b></div>';
    if(ids.length){
      h += ids.map(function(id){
        return '<div class="fld dimfld"><label for="dp_'+id+'">'+esc((eqById(id)||{name:DIMS[id].n}).name)+'</label><span class="dimin"><input id="dp_'+id+'" type="number" inputmode="numeric" min="0" max="300" step="1" data-dp="'+id+'" value="'+dimVal(id)+'"> cm</span></div>';
      }).join("") + '<p class="sub">Mesurez sur votre véhicule et corrigez si besoin. Seul l\'équipement qui dépasse le plus compte : '+(key==="l"?"un porte-vélos et une boule d'attelage ne s'additionnent pas.":"une antenne et un coffre de toit ne s'additionnent pas.")+'</p>';
    } else h += '<p class="sub">Aucun équipement coché ne dépasse. Un porte-vélos, une boule d\'attelage, une antenne ou un coffre de toit se cochent dans « Mes équipements ».</p>';
    h += '<div class="dimclose"><button class="btn alt" type="button" data-dimclose="1">Fermer</button><button class="btn alt" type="button" data-go="equip">Mes équipements</button></div>';
    p.innerHTML = h;
  }
  function renderDims(){
    if(typeof renderHomeLoad==="function") renderHomeLoad();
    var el = $("#dims"); if(!el) return;
    if(!$("#dimpanel")){
      var pn = document.createElement("div"); pn.id = "dimpanel"; pn.className = "card dimpanel"; pn.hidden = true;
      el.parentNode.insertBefore(pn, el.nextSibling);
      el.addEventListener("click",function(e){
        var b = e.target.closest("[data-dimk]"); if(!b) return;
        dimOpen = dimOpen===b.dataset.dimk ? null : b.dataset.dimk; renderDims(); renderDimPanel();
      });
      pn.addEventListener("click",function(e){
        if(e.target.closest("[data-dimclose]") || e.target.closest("[data-go]")){dimOpen = null; renderDims(); renderDimPanel()}
      });
      pn.addEventListener("input",function(e){
        var id = e.target.dataset.dp; if(!id) return;
        var n = parseFloat(e.target.value);
        if(isNaN(n) || n<0) delete dimv[id]; else dimv[id] = Math.min(300,Math.round(n));
        lsSet("cdb_dim",JSON.stringify(dimv)); renderDims();
        var di = $("#di_"+id); if(di) di.value = dimVal(id);
      });
    }
    var ar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    el.innerHTML = dimCell("Longueur", ar+'<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/></svg>', MODEL.l, "l") +
                   dimCell("Hauteur", ar+'<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/></svg>', MODEL.h, "h");
  }

  /* ---------- Poids et charge ---------- */
  var WT = DATA.config.WT;
  var W_DEFAULT = DATA.vehicle.weights;
  var wt = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_wt")||"{}")||{}}catch(e){} o.opt = o.opt||{}; return o})();
  function wdrv(){return wt.drv!==false}
  function wv(k){var v = wt[k]; return (typeof v==="number" && v>=0) ? v : W_DEFAULT[k]}
  function wopt(id){var v = wt.opt[id]; return (typeof v==="number") ? v : WT[id]}
  function wtSave(){lsSet("cdb_wt",JSON.stringify(wt))}
  function waff(){return Array.isArray(wt.aff) ? wt.aff : []}
  // Set in the back-office (« Contenus de l'appli » → « Ce que j'emporte »).
  var AFF_IDEAS = (DATA.carry || []).map(function(x){return [x.n, x.kg]});
  function loadCalc(){
    var FACT = {}; (DATA.vehicle.equipment||[]).forEach(function(i){FACT[i] = true});
    var inc = Object.keys(WT).filter(function(id){return own[id] && FACT[id] && eqById(id)}).map(function(id){return eqById(id).name});
    var opts = Object.keys(WT).filter(function(id){return own[id] && !FACT[id]}).map(function(id){return {id:id,n:eqById(id).name,kg:wopt(id)}});
    var optSum = opts.reduce(function(a,o){return a+o.kg},0);
    var lines = [
      {n:"Masse en ordre de marche (carte grise)",kg:wv("mom")},
      {n:"Conducteur (75 kg)",kg:wdrv()?0:75},
      {n:"Équipements ajoutés",kg:optSum},
      {n:"Passagers en plus du conducteur ("+wv("pax")+" × 75 kg)",kg:wv("pax")*75},
      {n:"Eau en plus des 20 L d'origine ("+wv("eau")+" L)",kg:wv("eau")},
      {n:"Gaz en plus de la dotation d'origine",kg:wv("gaz")},
      (function(){var on = waff().filter(function(a){return a.on}); return {n:"Ce que j'emporte ("+(on.length ? on.length+" coché"+(on.length>1?"s":"") : "rien de coché")+")",kg:on.reduce(function(t,a){return t+a.kg},0)}})()
    ];
    var total = lines.reduce(function(a,l){return a+l.kg},0), ptac = wv("ptac"), rest = ptac - total;
    var st = rest < 0 ? "bad" : (rest < 100 ? "warn" : "ok");
    return {inc:inc,opts:opts,lines:lines,total:total,ptac:ptac,rest:rest,st:st,pct:Math.max(0,Math.min(100,ptac?total/ptac*100:0))};
  }
  function kg(n){return Math.round(n).toLocaleString("fr-FR")+" kg"}
  function stText(c){
    return c.st==="bad" ? "Surcharge de "+kg(-c.rest)+". Délestez avant de rouler : c'est une contravention de 4e classe (90 € pour les 500 premiers kg de dépassement), et un risque pour la sécurité et l'assurance."
         : c.st==="warn" ? "Il reste peu de marge. Pensez à alléger ou à vérifier par une pesée."
         : "Vous êtes dans la limite autorisée.";
  }
  function renderHomeLoad(){
    var el = $("#loadcard"); if(!el) return;
    var c = loadCalc();
    el.className = "loadcard is-"+c.st;
    el.innerHTML = '<span class="lc-top"><span class="lc-h">⚖️ Poids du véhicule</span><span class="lc-badge is-'+c.st+'">'+(c.st==="bad"?"Trop lourd":(c.st==="warn"?"Peu de marge":"Dans la limite"))+'</span></span>' +
      '<span class="lc-top"><span class="lc-v '+c.st+'">'+(c.rest<0?"−":"")+kg(Math.abs(c.rest))+'</span><span class="lc-sub">'+(c.rest<0?"de trop":"encore possibles")+'</span></span>' +
      '<span class="gauge" aria-hidden="true"><i class="'+c.st+'" style="width:'+c.pct.toFixed(0)+'%"></i></span>' +
      '<span class="lc-sub">Estimé '+kg(c.total)+' sur '+kg(c.ptac)+' autorisés.</span><span class="lc-more">Avant de partir : cochez ce que vous emportez ›</span>';
  }
  function fld(id,label,val,unit,hint,dis){
    return '<div class="fld"><label for="'+id+'">'+label+'</label><span class="dimin"><input id="'+id+'" type="number" inputmode="numeric" min="0" max="9999" step="1" value="'+val+'"'+(dis?' disabled':'')+'> '+unit+'</span>'+(hint?'<small>'+hint+'</small>':'')+'</div>';
  }
  function renderWeight(){
    var c = loadCalc();
    var h = '<div class="card" id="wgauge"></div>' +
      '<h3 class="sech">Votre véhicule</h3><div class="card">' +
      fld("w_ptac","PTAC (poids total autorisé en charge)",wv("ptac"),"kg",hand.code?"Fourni et vérifié par votre concession.":"Carte grise, rubrique F.2 : la limite à ne jamais dépasser. Valeur d'exemple.",!!hand.code) +
      fld("w_mom","Masse en ordre de marche (masse en service)",wv("mom"),"kg",hand.code?"Fourni et vérifié par votre concession.":"Carte grise, rubrique G.1 : véhicule de série avec carburant à 90 %, 20 L d'eau propre et gaz. Valeur d'exemple, à vérifier.",!!hand.code) +
      '<label class="eqitem"><input type="checkbox" id="w_drv"'+(wdrv()?' checked':'')+(hand.code?' disabled':'')+'><span><b>Ma valeur inclut déjà le conducteur (75 kg)</b><small>Les sources divergent entre G et G.1. Vérifiez sur votre certificat de conformité ; si le conducteur n\'y est pas, décochez.</small></span></label></div>' +
      '<h3 class="sech">Chargement</h3><div class="card">' +
      fld("w_pax","Passagers en plus du conducteur",wv("pax"),"pers.","75 kg par personne. Chaque passager réduit la charge utile, même si le véhicule a 4 places homologuées.") +
      fld("w_eau","Eau propre en plus des 20 L d'origine",wv("eau"),"L","La plupart des véhicules sont homologués avec 20 L seulement. 1 litre = 1 kg. Réservoir plein de 50 L : mettez 30.") +
      fld("w_gaz","Gaz en plus de la dotation d'origine",wv("gaz"),"kg","Bouteilles supplémentaires ou plus grosses que celles prévues d'origine (gaz plus bouteille vide). Sinon laissez 0.") +
      '</div>' +
      '<h3 class="sech">Ce que j\'emporte</h3><div class="card" id="waff"></div>' +
      '<h3 class="sech">Équipements ajoutés</h3>';
    if(c.opts.length){
      h += '<div class="card">'+c.opts.map(function(o){return fld("wo_"+o.id,esc(o.n),o.kg,"kg","")}).join("")+'<small class="picnote">Poids d\'exemple, à remplacer par ceux de la facture ou de la fiche technique. Tout ce qui est ajouté après la sortie d\'usine réduit la charge utile. Les équipements de série sont déjà dans la masse en ordre de marche.</small></div>';
    } else h += '<div class="empty"><p>Aucun équipement ajouté depuis la livraison. Ce que vous ajoutez dans « Mes équipements » (porte-vélos, panneau solaire…) compte ici son poids.</p><button class="btn" data-go="equip">Mes équipements</button></div>';
    if(c.inc.length) h += '<p class="sub">Déjà compris dans la masse en ordre de marche (présents sur le véhicule à la livraison) : '+esc(c.inc.join(", "))+'.</p>';
    h += '<h3 class="sech">Détail du calcul</h3><div class="card" id="wlines"></div><p class="sub">Estimation à partir de ce que vous avez noté. Dépasser le PTAC est interdit.</p><details class="cat"><summary><span>À savoir sur le poids</span></summary><div class="card"><small class="picnote">Les essieux comptent aussi : le total peut être bon alors qu’un essieu dépasse sa limite, par exemple avec une charge lourde à l’arrière (vélos, soute). Répartissez les charges lourdes.<br><br>Permis B : jusqu’à 3,5 t de PTAC. Au-delà, il faut un permis poids lourd (C1 jusqu’à 7,5 t). Surcharger reste interdit avec n’importe quel permis.<br><br>Remorque : le PTRA figure en F.3 de la carte grise (case vide : pas d’attelage autorisé). Au-delà de 3,5 t de PTRA, 80 km/h sur route et 90 km/h sur autoroute.</small></div></details><p class="wtiny">Pour un poids exact : un pont-bascule, par exemple dans une coopérative agricole.</p>';
    $("#weightbody").innerHTML = h;
    renderAff();
    renderWeightSummary();
  }
  function renderWeightSummary(){
    var c = loadCalc(), g = $("#wgauge"); if(!g) return;
    g.innerHTML = '<p class="eyebrow">Charge restante</p><p class="lc-v big '+c.st+'">'+(c.rest<0?"−":"")+kg(Math.abs(c.rest))+'</p><span class="gauge"><i class="'+c.st+'" style="width:'+c.pct.toFixed(0)+'%"></i></span><p class="'+(c.st==="ok"?"ok":(c.st==="warn"?"safety":"badmsg"))+'">'+esc(stText(c))+'</p>';
    $("#wlines").innerHTML = c.lines.map(function(l){return '<div class="ln"><span>'+esc(l.n)+'</span><b>'+kg(l.kg)+'</b></div>'}).join("") + '<div class="ln tot"><span>Total estimé</span><b>'+kg(c.total)+'</b></div><div class="ln"><span>PTAC</span><b>'+kg(c.ptac)+'</b></div>';
    renderHomeLoad();
  }
  function renderAff(){
    var el = $("#waff"); if(!el) return;
    var A = waff(), on = A.filter(function(a){return a.on}), h = '';
    if(A.length){
      h += '<p class="sub">Cochez ce qui part avec vous pour ce voyage.</p>' + A.map(function(a,i){
        return '<div class="affrow"><label class="affchk"><input type="checkbox" id="af_on_'+i+'"'+(a.on?' checked':'')+'><span>'+esc(a.n)+'</span></label>' +
          '<span class="dimin"><input id="af_kg_'+i+'" type="number" inputmode="numeric" min="0" max="999" step="1" value="'+a.kg+'" aria-label="Poids : '+esc(a.n)+'"> kg</span>' +
          '<button class="affdel" type="button" data-aff="del" data-i="'+i+'" aria-label="Retirer '+esc(a.n)+'">✕</button></div>';
      }).join("") + '<div class="ln tot"><span>Total coché</span><b id="afftot">'+kg(on.reduce(function(t,a){return t+a.kg},0))+'</b></div>' +
        '<div class="affbtns"><button class="lnk" type="button" data-aff="none">Tout décocher (nouveau voyage)</button><button class="lnk" type="button" data-aff="all">Tout cocher</button></div>';
    } else h += '<p class="sub">Comme un petit carnet : notez une fois le poids de vos affaires, puis cochez avant chaque départ ce que vous emportez. L\'application fait le calcul pour vous.</p>';
    var have = {}; A.forEach(function(a){have[a.n] = true});
    var ideas = AFF_IDEAS.filter(function(x){return !have[x[0]]});
    if(ideas.length) h += '<p class="eyebrow">Ajouter en un geste</p><div class="affideas">'+ideas.map(function(x){return '<button class="lnk" type="button" data-aff="idea" data-n="'+esc(x[0])+'" data-kg="'+x[1]+'">＋ '+esc(x[0])+' ('+x[1]+' kg)</button>'}).join("")+'</div>';
    h += '<details class="cat"'+(A.length?'':' open')+'><summary><span>＋ Autre chose</span></summary><div class="card">' +
      '<div class="fld"><label for="af_n">Quoi</label><input id="af_n" class="search" maxlength="60" placeholder="Kayak, groupe de froid, réserves…"></div>' +
      fld("af_k","Poids",'',"kg","Le poids de l'objet, ou une estimation.") +
      '<button class="btn" type="button" data-aff="add" style="width:100%">Ajouter à ma liste</button></div></details>';
    el.innerHTML = h;
  }
  function affAdd(n,k){
    n = String(n||"").trim().slice(0,60); k = Math.max(0,Math.min(999,Math.round(k||0)));
    if(!n){toast("Indiquez ce que vous emportez."); return false}
    wt.aff = waff().concat([{n:n,kg:k,on:true}]).slice(0,40); wtSave(); return true;
  }
  $("#weightbody").addEventListener("click",function(e){
    var b = e.target.closest("[data-aff]"); if(!b) return;
    var a = b.dataset.aff, A = waff().slice(), first = !A.length;
    if(a==="idea"){ if(!affAdd(b.dataset.n, +b.dataset.kg)) return; }
    else if(a==="add"){ if(!affAdd(($("#af_n")||{}).value, parseFloat(($("#af_k")||{}).value))) return; toast("Ajouté à votre liste."); }
    else if(a==="del"){ A.splice(+b.dataset.i,1); wt.aff = A; wtSave(); }
    else if(a==="none" || a==="all"){ A.forEach(function(x){x.on = a==="all"}); wt.aff = A; wtSave(); }
    if(first !== !waff().length) renderWeight(); else { renderAff(); renderWeightSummary(); }
  });
  $("#weightbody").addEventListener("input",function(e){
    var id = e.target.id; if(!id) return;
    var am = /^af_(on|kg)_(\d+)$/.exec(id);
    if(am){
      var A = waff(), x = A[+am[2]]; if(!x) return;
      if(am[1]==="on") x.on = e.target.checked; else x.kg = Math.max(0,Math.min(999,Math.round(parseFloat(e.target.value)||0)));
      wtSave(); renderWeightSummary();
      var t = $("#afftot"); if(t) t.textContent = kg(A.reduce(function(s,a){return s+(a.on?a.kg:0)},0));
      return;
    }
    var n = parseFloat(e.target.value); if(isNaN(n)) n = 0;
    n = Math.max(0,Math.min(9999,Math.round(n)));
    if(id==="w_drv"){wt.drv = e.target.checked; wtSave(); renderWeightSummary(); return}
    var map = {w_ptac:"ptac",w_mom:"mom",w_pax:"pax",w_eau:"eau",w_gaz:"gaz"};
    if(map[id]) wt[map[id]] = n;
    else if(id.indexOf("wo_")===0) wt.opt[id.slice(3)] = Math.round(parseFloat(e.target.value)||0);
    else return;
    wtSave(); renderWeightSummary();
  });

  /* ---------- Écran Mes équipements ---------- */
  var eqMode = "all";
  function matches(q,query){
    if(!query) return true;
    return query.split(" ").every(function(w){return !w || q.idx.indexOf(w) >= 0});
  }
  function implRow(q){
    var ch = (IMPL[q.id]||[]).filter(function(c){return eqById(c)}).map(function(c){return eqById(c).name});
    if(!ch.length || KIDS[q.id]) return '';
    return '<div class="implrow" data-impl="'+q.id+'"'+(own[q.id]?'':' hidden')+'><b>Compris d\'office :</b> '+esc(ch.join(", "))+'.</div>';
  }
  function kidsRow(q){
    var ks = kidsOf(q.id); if(!ks.length) return '';
    var picks = q.picks || {}, done = {}, h = q.note ? '<p class="ensnote">'+esc(q.note)+'</p>' : '';
    ks.forEach(function(k){
      if(k.role==="pick"){
        if(done[k.pick]) return; done[k.pick] = 1;
        h += '<div class="kpick"><span class="vq">'+esc(picks[k.pick]||"Lequel ?")+'</span><div class="vchips">'+ks.filter(function(o){return o.role==="pick" && o.pick===k.pick}).map(function(o){return '<button type="button" class="vchip" data-kp="'+o.id+'" aria-pressed="'+(!!own[o.id])+'">'+esc(o.name)+'</button>'}).join("")+'</div></div>'+
          ks.filter(function(o){return o.role==="pick" && o.pick===k.pick && own[o.id]}).map(varRow).join("");
      } else if(k.role==="always"){
        if(k.noimpl && !own[k.id]) return;
        h += '<div class="kitem kalways"><span>✓ '+esc(k.name)+'</span><small>compris</small></div>'+varRow(k);
      } else {
        h += '<label class="kitem"><input type="checkbox" data-k="'+k.id+'"'+(own[k.id]?' checked':'')+'><span>'+esc(k.name)+'</span></label>'+varRow(k);
      }
    });
    return '<div class="kids" data-kids="'+q.id+'"'+(own[q.id]?'':' hidden')+'>'+h+'</div>';
  }
  function redrawKids(id){var b = $('[data-kids="'+id+'"]'); if(b && eqById(id)) b.outerHTML = kidsRow(eqById(id))}
  function choosePick(id){
    var k = eqById(id); if(!k) return;
    own[id] = true; pickOn(k); implOn(id);
    if(VARIANTS[k.grp] && VARIANTS[k.grp].pick){vars[k.grp] = id; varSave()}
    if(APP_VARS[id]){Object.keys(APP_VARS[id]).forEach(function(v){vars[v] = APP_VARS[id][v]}); varSave()}
    syncImplied(); saveOwn(); redrawKids(k.grp); refreshCats(); toast("Enregistré");
  }
  function renderEquip(){
    var query = norm($("#esearch").value).trim(), html = "", total = 0;
    CATS.forEach(function(c){
      var all = EQUIP.filter(function(q){return q.cat===c[0] && !isHidden(q.id)});
      var items = all.filter(function(q){return matches(q,query) && (eqMode==="all" || own[q.id])});
      if(!items.length) return;
      total += items.length;
      var have = all.filter(function(q){return own[q.id]}).length;
      html += '<details class="cat" data-c="'+c[0]+'"'+((query||eqMode==="mine")?' open':'')+'><summary><span>'+esc(c[1])+'</span><span class="cnt" data-cc="'+c[0]+'">'+have+' sur '+all.length+'</span></summary>' +
        items.map(function(q){
          var row = '';
          if(DIMS[q.id]){
            var lab = DIMS[q.id].t==="l" ? "Dépassement à l'arrière" : "Hauteur au-dessus du toit";
            row = '<div class="dimrow" data-dr="'+q.id+'"'+(own[q.id]?'':' hidden')+'><label for="di_'+q.id+'">'+lab+'</label><span class="dimin"><input id="di_'+q.id+'" type="number" inputmode="numeric" min="0" max="300" step="1" data-di="'+q.id+'" value="'+dimVal(q.id)+'"> cm</span><small>Mesurez sur votre véhicule. La plus grande valeur est retenue pour la '+(DIMS[q.id].t==="l"?'longueur':'hauteur')+' totale.</small></div>';
          }
          return '<label class="eqitem"><input type="checkbox" data-e="'+q.id+'"'+(own[q.id]?' checked':'')+'><span><b>'+esc(q.name)+'</b>'+'</span></label>'+row+varRow(q)+implRow(q)+kidsRow(q);
        }).join("") + '</details>';
    });
    if(!total) html = '<div class="empty"><p>'+(eqMode==="mine" && !query ? "Aucun équipement coché pour le moment." : "Aucun équipement ne correspond. Essayez un autre mot, par exemple « chauffage », « batterie » ou « antenne ».")+'</p></div>';
    $("#eqlist").innerHTML = html;
    updateCount();
  }
  function refreshCats(){
    CATS.forEach(function(c){
      var el = $('[data-cc="'+c[0]+'"]'); if(!el) return;
      var all = EQUIP.filter(function(q){return q.cat===c[0] && !isHidden(q.id)});
      el.textContent = all.filter(function(q){return own[q.id]}).length + " sur " + all.length;
    });
    updateCount();
  }
  $("#eqlist").addEventListener("change",function(e){
    var kk = e.target.dataset.k;
    if(kk){if(e.target.checked){own[kk] = true; implOn(kk)} else delete own[kk]; syncImplied(); var kv = $('[data-vr="'+kk+'"]'); if(kv) kv.hidden = !e.target.checked; saveOwn(); refreshCats(); return}
    var id = e.target.dataset.e; if(!id) return;
    if(e.target.checked){own[id] = true; implOn(id); if(APP_VARS[id]){Object.keys(APP_VARS[id]).forEach(function(k){vars[k] = APP_VARS[id][k]}); varSave()}} else delete own[id];
    if(isEns(id)){if(e.target.checked) ensOn(id); else ensOff(id)}
    syncImplied();
    var ir = $('[data-impl="'+id+'"]'); if(ir) ir.hidden = !e.target.checked;
    var dr = $('[data-dr="'+id+'"]'); if(dr) dr.hidden = !e.target.checked;
    var vr = $('[data-vr="'+id+'"]'); if(vr) vr.hidden = !e.target.checked;
    saveOwn(); refreshCats(); redrawKids(id);
  });
  $("#eqlist").addEventListener("input",function(e){
    var id = e.target.dataset.di; if(!id) return;
    var n = parseFloat(e.target.value);
    if(isNaN(n) || n<0) delete dimv[id]; else dimv[id] = Math.min(300,Math.round(n));
    lsSet("cdb_dim",JSON.stringify(dimv)); renderDims(); renderDimPanel();
  });
  $("#eqlist").addEventListener("click",function(e){
    var kp = e.target.closest("[data-kp]"); if(kp){choosePick(kp.dataset.kp); return}
    var b = e.target.closest("[data-vv]"); if(!b) return;
    var id = b.dataset.vv; vars[id] = b.dataset.v; varSave();
    var row = b.closest(".varrow");
    row.querySelectorAll(".vchip").forEach(function(c){c.setAttribute("aria-pressed", c===b ? "true":"false")});
    var o = varOpt(id), h = row.querySelector(".vh"); if(h) h.textContent = (o && o[2]) ? o[2] : "Touchez la réponse qui correspond : l'appli adaptera ses conseils et son diagnostic.";
    toast("Enregistré");
  });
  $("#esearch").addEventListener("input",renderEquip);
  function setMode(m){
    eqMode = m;
    $("#mAll").setAttribute("aria-pressed", m==="all"?"true":"false");
    $("#mMine").setAttribute("aria-pressed", m==="mine"?"true":"false");
    renderEquip();
  }
  $("#mAll").addEventListener("click",function(){setMode("all")});
  $("#mMine").addEventListener("click",function(){setMode("mine")});
  (function(){
    var sel = $("#ae_cat"); sel.innerHTML = CATS.map(function(c){return '<option value="'+c[0]+'">'+esc(c[1])+'</option>'}).join("");
    var pending = null;
    $("#ae_file").addEventListener("change",function(e){
      var f = e.target.files && e.target.files[0]; if(!f) return;
      resizeImg(f,function(d){
        if(!d){toast("Cette photo n'a pas pu être lue.");return}
        pending = d; var p = $("#ae_prev"); p.src = d; p.hidden = false;
        $("#ae_phl").firstChild.nodeValue = "Changer la photo";
      });
    });
    $("#ae_ok").addEventListener("click",function(){
      var name = $("#ae_name").value.trim();
      if(!name){toast("Écrivez d'abord le nom de l'équipement.");$("#ae_name").focus();return}
      var id = "u_"+Date.now().toString(36);
      var c = {id:id,cat:$("#ae_cat").value,name:name.slice(0,60)};
      UEQ.push(c); ueqSave(); addCustom(c); own[id] = true; saveOwn();
      if(pending){UPH[id] = pending; if(!uphSave()){delete UPH[id]; toast("Équipement ajouté, mais la photo n'a pas pu être gardée (mémoire pleine).")} else toast("Équipement et photo ajoutés")} else toast("Équipement ajouté");
      pending = null; $("#ae_name").value = ""; $("#ae_prev").hidden = true; $("#ae_phl").firstChild.nodeValue = "Prendre ou choisir une photo";
      $("#addeq").open = false; $("#esearch").value = ""; renderEquip();
    });
  })();
  

  /* ---------- C'est quoi, ça ? : plan réel du V114 vu du dessus ---------- */
  var SPOTS = DATA.vehicle.spots;
  var FULL = {x:0,y:0,w:800,h:360}, vb = {x:0,y:0,w:800,h:360}, selSpot = null, anim = null;
  function spotById(id){return SPOTS.filter(function(z){return z.id===id})[0]}
  var PORD = {}; PIT.forEach(function(p,k){PORD[p.id]=k});
  function ownedAt(id){return EQUIP.filter(function(q){return own[q.id] && !isKid(q) && (!DATA.config.HIDDEN_EQ[q.id] || (DATA.config.PHOTO_VIEWS||[]).indexOf(q.id)>=0) && (q.spot===id || kidsOf(q.id).some(function(k){return own[k.id] && k.spot===id}))}).sort(function(a,b){return (PORD[a.id]==null?999:PORD[a.id])-(PORD[b.id]==null?999:PORD[b.id])})}
  function ownedNoSpot(){return EQUIP.filter(function(q){return !q.spot && own[q.id] && !isKid(q)})}

  function drawSpots(){
    $("#planSpots").innerHTML = SPOTS.map(function(s){
      var empty = ownedAt(s.id).length===0;
      return '<g class="spot'+(empty?' empty':'')+(selSpot===s.id?' sel':'')+'" data-id="'+esc(s.id)+'" tabindex="0" role="button" aria-label="'+esc(s.n+'. '+s.name)+'"><circle r="38" fill="transparent"/><circle class="dot" r="26"/><text>'+esc(s.n)+'</text></g>';
    }).join("");
    applyVb();
  }
  function applyVb(){
    $("#planSvg").setAttribute("viewBox", vb.x+" "+vb.y+" "+vb.w+" "+vb.h);
    var k = vb.w/FULL.w;
    $$("#planSpots .spot").forEach(function(g){
      var s = spotById(g.dataset.id);
      g.setAttribute("transform","translate("+s.x+" "+s.y+") scale("+k.toFixed(3)+")");
    });
  }
  function animateTo(t){
    if(anim) cancelAnimationFrame(anim);
    if(reduce){vb = {x:t.x,y:t.y,w:t.w,h:t.h}; applyVb(); return}
    var from = {x:vb.x,y:vb.y,w:vb.w,h:vb.h}, t0 = null, D = 450;
    function step(ts){
      if(t0===null) t0 = ts;
      var p = Math.min(1,(ts-t0)/D), e = 1-Math.pow(1-p,3);
      vb = {x:from.x+(t.x-from.x)*e, y:from.y+(t.y-from.y)*e, w:from.w+(t.w-from.w)*e, h:from.h+(t.h-from.h)*e};
      applyVb();
      if(p<1) anim = requestAnimationFrame(step);
    }
    anim = requestAnimationFrame(step);
  }
  var CAM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var X_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function photoWrap(it,media,has){
    return '<div class="phwrap">'+media+'<div class="phact">'+(has?'<button type="button" class="phcam" data-phdel="'+it.id+'" aria-label="Retirer ma photo" title="Retirer ma photo">'+X_SVG+'</button>':'')+'<label class="phcam" title="'+(has?'Changer ma photo':'Ajouter ma photo')+'" aria-label="'+(has?'Changer ma photo':'Ajouter ma photo')+'">'+CAM_SVG+'<input type="file" accept="image/*" data-ph="'+it.id+'" hidden></label></div></div>';
  }
  function photoExtra(it){return it.custom ? '<p class="phdel"><button type="button" class="linkbtn" data-eqdel="'+it.id+'">Supprimer cet équipement</button></p>' : ''}
  function photoBox(it){
    if(KIDS[it.id] && !UPH[it.id] && PHOTOS[it.id]==null && !it.img){var pk = kidsOf(it.id).filter(function(k){return own[k.id] && (UPH[k.id] || PHOTOS[k.id]!=null || k.img)})[0]; if(pk) return photoBox(pk)}
    if(UPH[it.id]){return photoWrap(it,'<img class="pic" src="'+UPH[it.id]+'" alt="'+esc(it.name)+'">',true)+'<p class="picnote">Votre photo. Touchez-la pour l\'agrandir.</p>'+photoExtra(it)}
    if(PHOTOS[it.id]!=null){return photoWrap(it,'<img class="pic" src="'+PH[PHOTOS[it.id]]+'" alt="'+esc(it.name)+'">',false)+'<p class="picnote">Photo de votre '+esc(DATA.vehicle.fullName)+'. Touchez-la pour l\'agrandir.</p>'+photoExtra(it)}
    if(it.img) return photoWrap(it,'<img class="pic" src="'+it.img+'" alt="'+esc(it.name)+'" loading="lazy">',false)+'<p class="picnote">Touchez la photo pour l\'agrandir.</p>'+photoExtra(it);
    return photoWrap(it,'<div class="photo">'+CAM_SVG+'<span>Pas encore de photo</span><span>'+esc(it.name)+'</span></div>',false)+photoExtra(it);
  }
  function resizeImg(file,cb){
    var r = new FileReader();
    r.onerror = function(){cb(null)};
    r.onload = function(){
      var im = new Image();
      im.onerror = function(){cb(null)};
      im.onload = function(){
        var m = 1000, w = im.width, h = im.height, k = Math.min(1,m/Math.max(w,h));
        var c = document.createElement("canvas"); c.width = Math.round(w*k); c.height = Math.round(h*k);
        c.getContext("2d").drawImage(im,0,0,c.width,c.height);
        var out; try{out = c.toDataURL("image/jpeg",0.72)}catch(e){out = null}
        cb(out);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function setUserPhoto(id,file,done){
    resizeImg(file,function(d){
      if(!d){toast("Cette photo n'a pas pu être lue.");return}
      var prev = UPH[id]; UPH[id] = d;
      if(!uphSave()){ if(prev) UPH[id] = prev; else delete UPH[id]; toast("Mémoire pleine : retirez une photo avant d'en ajouter."); return }
      toast("Photo enregistrée"); if(done) done();
    });
  }
  var mods = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_mod")||"{}")||{}}catch(e){} var vm = DATA.vehicle.models||{}; Object.keys(vm).forEach(function(k){var m = o[k] = o[k]||{}; if(!m.name && vm[k]) m.name = vm[k]}); return o})();
  function modSave(){lsSet("cdb_mod",JSON.stringify(mods))}
  window.CDB_PARTINFO = function(id){var it = eqById(id); if(!it) return null; var m = mods[id]||{}; return {id:id, name: isKid(it) ? it.name+" ("+eqById(it.grp).name+")" : it.name, userPhoto: UPH[id] || null, genericPhoto: PHOTOS[id]!=null ? PH[PHOTOS[id]] : (it.img||null), model:m.name||"", ref:m.ref||""}};
  window.CDB_SETMOD = function(id,name,ref){if(!eqById(id)) return; var m = mods[id] = mods[id]||{}; m.name = String(name||"").slice(0,80); m.ref = String(ref||"").slice(0,80); modSave()};
  var PLATE = DATA.config.PLATE;
  var VARIANTS = DATA.config.VARIANTS;
  var V114_VARS = DATA.vehicle.vars || {};
  var vars = (function(){var o = null; try{var t = lsGet("cdb_var"); if(t) o = JSON.parse(t)}catch(e){} if(!o||typeof o!=="object"){o = {}; Object.keys(V114_VARS).forEach(function(k){o[k]=V114_VARS[k]})} return o})();
  function varSave(){lsSet("cdb_var",JSON.stringify(vars))}
  function varOpt(id){var V = VARIANTS[id], v = vars[id]; if(!V || !v) return null; return V.o.filter(function(o){return o[0]===v})[0]||null}
  function varRow(q){
    var V = VARIANTS[q.id]; if(!V || V.pick) return "";
    var sel = vars[q.id], o = varOpt(q.id);
    return '<div class="varrow" data-vr="'+q.id+'"'+(own[q.id]?'':' hidden')+'><span class="vq">'+esc(V.q)+'</span><div class="vchips">'+
      V.o.map(function(x){return '<button type="button" class="vchip" data-vv="'+q.id+'" data-v="'+x[0]+'" aria-pressed="'+(sel===x[0])+'">'+esc(x[1])+'</button>'}).join("")+'</div>'+
      '<small class="vh">'+(o && o[2] ? esc(o[2]) : "Touchez la réponse qui correspond : l'appli adaptera ses conseils et son diagnostic.")+'</small></div>';
  }
  function modLabel(id){var m = mods[id]; if(!m || (!m.name && !m.ref)) return ""; return [m.name,m.ref&&("réf. "+m.ref)].filter(Boolean).join(", ")}
  function modBlock(it){
    var m = mods[it.id]||{}, ml = modLabel(it.id);
    return '<details class="mod"><summary>'+(ml?'Mon modèle : <b>'+esc(ml)+'</b>':'Afficher / noter le modèle et le numéro de série')+'</summary>'+
      '<label>Marque et modèle<input class="search" type="text" data-mod="'+it.id+'" data-f="name" autocomplete="off" placeholder="Ex. marque et nom du modèle" value="'+esc(m.name||"")+'"></label>'+
      '<label>Numéro de série ou référence (si l\'équipement en a un)<input class="search" type="text" data-mod="'+it.id+'" data-f="ref" autocomplete="off" placeholder="Facultatif" value="'+esc(m.ref||"")+'"></label>'+
      '<small>À relever '+esc(PLATE[it.id]||"sur l'étiquette ou la plaque de l'équipement, ou dans la notice")+'. Beaucoup de pièces (bonde, joint…) n\'ont pas de numéro : notez alors seulement la marque, ou prenez-les en photo. Tout s\'enregistre tout seul sur ce téléphone, vous n\'avez rien à valider.</small><p class="saved" aria-live="polite" hidden>✓ Enregistré</p></details>';
  }
  function kidsCard(it){
    var ks = kidsOf(it.id).filter(function(k){return own[k.id]}); if(!ks.length) return "";
    return '<p class="eyebrow kidshead">Ses éléments ('+ks.length+')</p>'+ks.map(function(k){
      var o = varOpt(k.id), vl = o && o[0]!=="ns" ? o[1] : "";
      return '<details class="kid" data-kid="'+k.id+'"><summary><b>'+esc(k.name)+'</b>'+(vl?'<span>'+esc(vl)+'</span>':'')+(k.dated && dueOf(k) && dueOf(k)<=new Date()?'<span class="klate">⚠️ date dépassée</span>':'')+'</summary>'+
        photoBox(k)+'<p>'+esc(k.text||"")+'</p>'+(k.tip?'<div class="tip">'+esc(k.tip)+'</div>':'')+(k.note?'<p class="ensnote">'+esc(k.note)+'</p>':'')+varRow(k)+dateBlock(k)+modBlock(k)+noticeBlock(k)+
        '<button class="btn alt partbtn" type="button" data-part="'+k.id+'">🛒 Pièce ou remplacement</button></details>';
    }).join("");
  }
  /* Notices des appareils : un lien vers la notice du fabricant (jamais une copie), choisie d'après le modèle noté. */
  var NOTICES = DATA.notices || [];
  function noticesFor(ids, text, brand){
    var t = norm(text||""), l = NOTICES.filter(function(n){return (n.eq||[]).some(function(e){return ids.indexOf(e)>=0}) && (!brand || norm(n.brand)===norm(brand))});
    var hit = l.filter(function(n){return (n.match||[]).some(function(w){return w && t.indexOf(norm(w))>=0})});
    return {hit:hit.slice(0,3), all:l};
  }
  function noticeLinks(list){return list.map(function(n){return '<a class="btn alt notice" href="'+esc(n.url)+'" target="_blank" rel="noopener">📘 '+esc(n.title)+(n.lang && n.lang!=="fr" ? ' <span class="mut">('+(n.lang==="en"?"en anglais":"en allemand")+')</span>' : '')+'</a>'}).join("")}
  function noticeBlock(it){
    var r = noticesFor([it.id], modLabel(it.id)+" "+it.name);
    if(r.hit.length) return '<div class="notices"><b>Ma notice</b>'+noticeLinks(r.hit)+'</div>';
    if(r.all.length) return '<details class="notices"><summary>Trouver la notice de mon modèle ('+r.all.length+')</summary>'+noticeLinks(r.all)+'<p class="sub">Notez la marque et le modèle de l\'appareil dans sa fiche : l\'appli choisira la bonne notice.</p></details>';
    return '';
  }
  function card(it){
    return '<div class="card">'+photoBox(it)+'<h3>'+esc(it.name)+'</h3><p>'+esc(it.text)+'</p>'+(it.tip?'<div class="tip">'+esc(it.tip)+'</div>':'')+(it.note?'<p class="ensnote">'+esc(it.note)+'</p>':'')+(varOpt(it.id) && varOpt(it.id)[0]!=="ns" ? '<p class="vline">Votre type : '+esc(varOpt(it.id)[1])+'</p>' : '')+dateBlock(it)+kidsCard(it)+modBlock(it)+noticeBlock(it)+'<button class="btn alt partbtn" type="button" data-part="'+it.id+'">🛒 Pièce ou remplacement</button></div>';
  }
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
  function zoomTo(s){
    $("#whint").hidden = true;
    animateTo({x:clamp(s.x-120,0,560),y:clamp(s.y-54,0,252),w:240,h:108});
  }
  function selectSpot(id){
    selSpot = id;
    var s = spotById(id), mine = ownedAt(id);
    var rest = EQUIP.filter(function(q){return q.spot===id && !own[q.id] && !isKid(q) && !isHidden(q.id)});
    $$("#planSpots .spot").forEach(function(g){g.classList.toggle("sel", g.dataset.id===id)});
    zoomTo(s);
    var h = '<div class="detail"><button class="btn alt" id="zback" style="width:100%">← Revenir au plan</button><p class="eyebrow">Zone '+s.n+'</p><h2>'+esc(s.name)+'</h2>';
    if(mine.length) h += mine.map(card).join("");
    else h += '<div class="empty"><p>Aucun équipement coché dans cette zone.</p><button class="btn" data-go="equip">Modifier mes équipements</button></div>';
    if(rest.length) h += '<p class="sub">Possible aussi ici, non coché : '+rest.map(function(q){return esc(q.name)}).join(", ")+'. <a href="#" data-go="equip" style="color:var(--accent)">Ajouter</a></p>';
    h += '<p class="sub">Selon le modèle, voir aussi la notice du constructeur.</p></div>';
    $("#whatbody").innerHTML = h;
    var d = $("#whint"); if(d.scrollIntoView) d.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
  }
  function showItem(id){
    var it = eqById(id); if(!it) return;
    window.CDB_TRACK&&window.CDB_TRACK("equip",{id:id,label:it.name});
    if(isKid(it) && own[it.grp] && own[id]){showItem(it.grp); var kd = $('[data-kid="'+id+'"]'); if(kd){kd.open = true; if(kd.scrollIntoView) kd.scrollIntoView({block:"center"})} return}
    if(it.spot){selectSpot(it.spot); return}
    selSpot = null; $$("#planSpots .spot").forEach(function(g){g.classList.remove("sel")});
    $("#whatbody").innerHTML = '<div class="detail"><button class="btn alt" id="zback" style="width:100%">← Retour à la liste</button><p class="eyebrow">Emplacement variable selon le modèle</p>'+card(it)+'</div>';
    window.scrollTo(0,0);
  }
  window.CDB_SHOW_EQ = function(id){go("what"); showItem(id)};
  function resetPlan(){
    selSpot = null;
    $("#whint").hidden = false;
    $$("#planSpots .spot").forEach(function(g){g.classList.remove("sel")});
    animateTo({x:FULL.x,y:FULL.y,w:FULL.w,h:FULL.h});
    renderWhatList();
  }
  function renderWhatList(){
    var query = norm($("#wsearch").value).trim(), h = "";
    if(query){
      var res = EQUIP.filter(function(q){return own[q.id] && matches(q,query)});
      h = '<p class="eyebrow">'+res.length+' résultat'+(res.length>1?'s':'')+' dans vos équipements</p>';
      if(res.length){
        h += '<div class="list" style="margin-top:8px">'+res.map(function(q){
          var zq = isKid(q) ? eqById(q.grp) : q, zs = zq.spot && spotById(zq.spot); var z = (zs ? 'Zone '+zs.n+' · '+zs.name : 'Emplacement variable') + (isKid(q) ? ' · '+zq.name : '');
          return '<button class="row" data-e="'+q.id+'"><span>'+esc(q.name)+'<small>'+esc(z)+'</small></span><span aria-hidden="true">›</span></button>';
        }).join("")+'</div>';
      } else {
        h += '<div class="empty" style="margin-top:8px"><p>Rien ne correspond dans vos équipements. Il manque peut-être à la liste.</p><button class="btn" data-go="equip">Ouvrir Mes équipements</button></div>';
      }
      $("#whatbody").innerHTML = h; return;
    }
    h = '<p class="eyebrow">Ou choisissez dans la liste</p><div class="list" style="margin-top:8px">' +
      SPOTS.map(function(s){var n = ownedAt(s.id).length; return '<button class="row" data-id="'+s.id+'"><span>'+s.n+'. '+esc(s.name)+'<small>'+n+' équipement'+(n>1?'s':'')+'</small></span><span aria-hidden="true">›</span></button>'}).join("") + '</div>';
    var ns = ownedNoSpot();
    if(ns.length){
      h += '<p class="eyebrow" style="margin-top:16px">Sans emplacement sur le plan ('+ns.length+')</p><div class="list" style="margin-top:8px">'+
        ns.map(function(q){return '<button class="row" data-e="'+q.id+'"><span>'+esc(q.name)+'</span><span aria-hidden="true">›</span></button>'}).join("")+'</div>';
    }
    var kept = EQUIP.filter(function(q){return modLabel(q.id)});
    if(kept.length) h += '<p class="eyebrow" style="margin-top:16px">Mes modèles mémorisés ('+kept.length+')</p><div class="card">'+kept.map(function(q){return '<div class="mem"><b>'+esc(q.name)+'</b><span>'+esc(modLabel(q.id))+'</span></div>'}).join("")+'</div>';
    h += '<p class="sub" style="margin-top:12px">Ce qui apparaît ici dépend de vos équipements cochés. Photos du véhicule : rapportez-vous aux « Photo à ajouter » pour les compléter.</p>';
    $("#whatbody").innerHTML = h;
  }
  function renderWhat(){
    drawSpots();
    if(selSpot) selectSpot(selSpot); else renderWhatList();
  }
  $("#wsearch").addEventListener("input",function(){
    if(selSpot){selSpot = null; $("#whint").hidden = false; animateTo({x:0,y:0,w:800,h:360}); drawSpots()}
    renderWhatList();
  });
  $("#planSpots").addEventListener("click",function(e){
    var g = e.target.closest(".spot"); if(g){$("#wsearch").value=""; selectSpot(g.dataset.id)}
  });
  $("#planSpots").addEventListener("keydown",function(e){
    if(e.key==="Enter" || e.key===" "){var g = e.target.closest(".spot"); if(g){e.preventDefault(); $("#wsearch").value=""; selectSpot(g.dataset.id)}}
  });
  $("#whatbody").addEventListener("input",function(e){
    var t = e.target; if(!t.dataset || !t.dataset.mod) return;
    var m = mods[t.dataset.mod] = mods[t.dataset.mod]||{}; m[t.dataset.f] = t.value.slice(0,80); modSave();
    var d = t.closest("details"); if(!d) return;
    var sm = d.querySelector("summary"), ml = modLabel(t.dataset.mod);
    sm.innerHTML = ml ? 'Mon modèle : <b>'+esc(ml)+'</b>' : 'Afficher / noter le modèle et le numéro de série';
    var sv = d.querySelector(".saved"); sv.hidden = true; clearTimeout(d._t);
    d._t = setTimeout(function(){sv.hidden = false}, 700);
  });
  $("#whatbody").addEventListener("change",function(e){
    var dt = e.target.dataset && e.target.dataset.date;
    if(dt){if(e.target.value) DATES[dt] = e.target.value.slice(0,7); else delete DATES[dt]; lsSet("cdb_dates",JSON.stringify(DATES)); var due = e.target.closest(".kdate").querySelector(".kdue"); if(due) due.innerHTML = dueText(eqById(dt)); toast("Date enregistrée"); return}
    var t = e.target; if(!t.dataset || !t.dataset.ph || !t.files || !t.files[0]) return;
    var id = t.dataset.ph;
    setUserPhoto(id,t.files[0],function(){showItem(id)});
  });
  $("#whatbody").addEventListener("click",function(e){
    var vb = e.target.closest("[data-vv]"); if(vb){vars[vb.dataset.vv] = vb.dataset.v; varSave(); vb.closest(".vchips").querySelectorAll(".vchip").forEach(function(c){c.setAttribute("aria-pressed", c===vb ? "true":"false")}); toast("Enregistré"); return}
    var pb = e.target.closest("[data-part]"); if(pb){window.CDB_CLOUD.partRequest(pb.dataset.part); return}
    var im = e.target.closest("img.pic"); if(im){im.classList.toggle("full"); if(im.parentNode.tagName==="FIGURE") im.parentNode.classList.toggle("full"); return}
    var pd = e.target.closest("[data-phdel]"); if(pd){delete UPH[pd.dataset.phdel]; uphSave(); toast("Photo retirée"); showItem(pd.dataset.phdel); return}
    var ed = e.target.closest("[data-eqdel]"); if(ed){
      var id = ed.dataset.eqdel;
      EQUIP = EQUIP.filter(function(q){return q.id!==id}); UEQ = UEQ.filter(function(q){return q.id!==id});
      delete own[id]; delete UPH[id]; ueqSave(); uphSave(); saveOwn(); toast("Équipement supprimé");
      $("#wsearch").value=""; resetPlan(); renderEquip(); window.scrollTo(0,0); return}
    if(e.target.closest("#zback")){$("#wsearch").value=""; resetPlan(); window.scrollTo(0,0); return}
    if(e.target.closest("[data-go]")) return;
    var q = e.target.closest("[data-e]"); if(q){showItem(q.dataset.e); return}
    var r = e.target.closest("[data-id]"); if(r){selectSpot(r.dataset.id)}
  });
  syncEnsembles(); syncImplied(); updateCount();

  /* ---------- Rendez-vous atelier ---------- */
  var DEALER = DATA.dealer;
  var MOTIFS = DATA.motifs;
  var rdv = {m:null,ctx:"",msg:"",sent:false,period:"15 jours"};
  function ownsAny(ids){return ids.some(function(i){return ownA(i)})}
  function motifById(id){return MOTIFS.filter(function(m){return m.id===id})[0]}
  function motifsFor(){return MOTIFS.filter(function(m){return !m.needs || ownsAny(m.needs)})}
  function buildMsg(){
    var m = motifById(rdv.m); if(!m) return "";
    var t = "Bonjour, je souhaite prendre rendez-vous pour : " + (rdv.m==="souci" ? "un souci sur mon véhicule" : m.t) + ".";
    if(rdv.m==="souci" && rdv.ctx) t += "\nMon souci : " + rdv.ctx;
    else if(m.why) t += "\nPourquoi : " + m.why;
    t += "\nVéhicule : "+DATA.vehicle.fullName+".";
    if(m.needs){
      var n = EQUIP.filter(function(q){return m.needs.indexOf(q.id)>=0 && own[q.id]}).map(function(q){return q.name});
      if(n.length) t += "\nÉquipement concerné : " + n.join(", ") + ".";
    }
    return t;
  }
  function openRdv(id,ctx){rdv.m = motifById(id) ? id : "souci"; rdv.ctx = ctx||""; rdv.msg = buildMsg(); rdv.sent = false; go("rdv")}
  function dealerCard(){
    return '<div class="card" style="flex-direction:row;align-items:center;gap:14px">'+dlogoHtml()+'<div><b style="font-family:var(--font-display);font-size:18px">'+esc(DEALER.name)+'</b><p class="sub">'+esc(DEALER.hours)+'<br>'+esc(DEALER.tel)+'</p></div></div>';
  }
  function renderRdv(){
    var b = $("#rdvbody");
    if(rdv.sent){
      b.innerHTML = dealerCard()+'<div class="ok"><b>Demande envoyée.</b> '+esc(DEALER.name)+' vous répond ici, dans « Mes demandes ». Délai souhaité : '+esc(rdv.period)+'.</div><div id="cloudreq" class="cloud-block"></div><button class="btn alt" id="rnew" style="width:100%">Faire une autre demande</button>';
      if(window.CDB_CLOUD && window.CDB_CLOUD.rdvRendered) window.CDB_CLOUD.rdvRendered();
      return;
    }
    var h = dealerCard() + '<div id="cloudreq" class="cloud-block"></div><p class="eyebrow">Nouvelle demande</p><div class="opts">' +
      motifsFor().map(function(m){return '<button class="opt'+(rdv.m===m.id?' sel':'')+'" data-m="'+m.id+'" aria-pressed="'+(rdv.m===m.id)+'">'+esc(m.t)+'</button>'}).join("") + '</div>';
    if(rdv.m){
      h += '<label class="eyebrow" for="rmsg">Message pour l\'atelier (modifiable)</label><textarea class="search" id="rmsg" rows="10" style="line-height:1.4"></textarea>' +
        '<p class="eyebrow">Quand ?</p><div class="seg" role="group" aria-label="Délai">' +
        ["Cette semaine","15 jours","Ce mois-ci"].map(function(p){return '<button data-p="'+p+'" aria-pressed="'+(rdv.period===p)+'">'+p+'</button>'}).join("") + '</div>' +
        '<label class="eyebrow" for="rtel">Votre numéro (facultatif)</label><input class="search" id="rtel" type="tel" inputmode="tel" placeholder="06 00 00 00 00" autocomplete="off">' +
        '<button class="btn" id="rsend" style="width:100%">Envoyer ma demande</button><p class="sub">La demande part vers l\'atelier de votre concession.</p>';
    }
    b.innerHTML = h;
    if(rdv.m) $("#rmsg").value = rdv.msg;
    if(window.CDB_CLOUD && window.CDB_CLOUD.rdvRendered) window.CDB_CLOUD.rdvRendered();
  }
  $("#rdvbody").addEventListener("click",function(e){
    var m = e.target.closest("[data-m]");
    if(m){rdv.m = m.dataset.m; rdv.ctx = rdv.m==="souci" ? rdv.ctx : ""; rdv.msg = buildMsg(); renderRdv(); var t=$("#rmsg"); if(t&&t.scrollIntoView) t.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"}); return}
    var p = e.target.closest("[data-p]");
    if(p){rdv.period = p.dataset.p; $$("#rdvbody [data-p]").forEach(function(x){x.setAttribute("aria-pressed", x===p?"true":"false")}); return}
    if(e.target.closest("#rsend")){var rb = e.target.closest("#rsend"), rm = motifById(rdv.m); rb.disabled = true; window.CDB_CLOUD.sendRequest({title: rdv.m==="souci" ? "Un souci sur mon véhicule" : rm.t, message: rdv.msg, period: rdv.period, phone: ($("#rtel")||{}).value || ""}).then(function(){rdv.sent = true; renderRdv(); window.scrollTo(0,0)}).catch(function(err){rb.disabled = false; toast(err.message)}); return}
    if(e.target.closest("#rnew")){rdv = {m:null,ctx:"",msg:"",sent:false,period:"15 jours"}; renderRdv()}
  });
  $("#rdvbody").addEventListener("input",function(e){if(e.target.id==="rmsg") rdv.msg = e.target.value});
  document.addEventListener("click",function(e){
    var r = e.target.closest("[data-rdv]");
    if(r) openRdv(r.dataset.rdv, r.dataset.ctx || "");
  });

  /* ---------- Espace concession : mise en main ---------- */
  var hand = (function(){var o = {}; try{o = JSON.parse(lsGet("cdb_hand")||"{}")||{}}catch(e){} o.steps = o.steps||{}; o.name = o.name||""; o.vin = o.vin||""; return o})();
  function handSave(){lsSet("cdb_hand",JSON.stringify(hand))}
  function dimTot(key,base){
    var best = 0;
    Object.keys(DIMS).forEach(function(id){var d = DIMS[id]; if(d.t===key && own[id]) best = Math.max(best,dimVal(id))});
    return base + best/100;
  }
  var HSTEPS = [
    {k:"eq",t:"Équipements du véhicule",go:"equip",goLabel:"Ouvrir la liste",sum:function(){return ownCount()+" équipements cochés pour ce véhicule. Comparez avec le bon de commande et ajustez la liste."}},
    {k:"wt",t:"Poids et PTAC",go:"weight",goLabel:"Ouvrir le poids",sum:function(){var c = loadCalc(); return "PTAC "+kg(c.ptac)+", masse en ordre de marche "+kg(wv("mom"))+". À comparer avec la fiche technique."}},
    {k:"dim",t:"Longueur et hauteur",go:"home",goLabel:"Voir l'accueil",sum:function(){return "Longueur "+fm(dimTot("l",MODEL.l))+", hauteur "+fm(dimTot("h",MODEL.h))+". Mesures des accessoires saisies ?"}},
    {k:"liv",t:"Points oubliés par les premiers clients",go:"daily",goLabel:"Voir les gestes",sum:function(){return "Clim : 230 V uniquement, réversible (chaud et froid), avec télécommande. Stores et rideaux : se manipulent doucement, sans crainte. Départ : câble P17, cales, marchepied, antenne, lanterneaux."}},
    {k:"expl",t:"Explications données au client",go:"daily",goLabel:"Ouvrir les gestes",sum:function(){return "Arrivée, départ, entretien, gaz et électricité, eaux, rendez-vous atelier : tout a été montré sur le véhicule."}}
  ];
  function renderHand(){
    var b = $("#handbody"), left = HSTEPS.filter(function(s){return !hand.steps[s.k]}).length;
    var h = '<div class="card"><p class="eyebrow">Espace concession</p><p>Mise en main de <b>'+esc(DEALER.name)+'</b>. Vérifiez chaque point avec le client, puis générez son code d\'accès. Cet écran est réservé à la concession : son code est demandé pour valider.</p></div>';
    h += '<div class="card">'+
      '<div class="fld"><label for="h_name">Prénom du client (facultatif)</label><input class="search" id="h_name" type="text" autocomplete="off" value="'+esc(hand.name)+'"></div>'+
      '<div class="fld"><label for="h_vin">Numéro de série du véhicule (VIN)</label><input class="search" id="h_vin" type="text" autocomplete="off" autocapitalize="characters" placeholder="17 caractères" value="'+esc(hand.vin)+'"><small class="sub">Reste sur ce téléphone, jamais enregistré sur nos serveurs.</small></div></div>';
    h += '<p class="eyebrow">À vérifier avec le client</p>';
    h += HSTEPS.map(function(s){
      var on = !!hand.steps[s.k];
      return '<div class="card hstep'+(on?' done':'')+'"><div class="hrow"><h3>'+esc(s.t)+'</h3><span class="hchk" aria-hidden="true">'+(on?'✓':'')+'</span></div><p class="sub">'+esc(s.sum())+'</p><div class="btns"><button class="btn alt" data-go="'+s.go+'">'+esc(s.goLabel)+'</button><button class="btn'+(on?' alt':'')+'" data-hs="'+s.k+'" aria-pressed="'+on+'">'+(on?'Vérifié, annuler':'Marquer vérifié')+'</button></div></div>';
    }).join("");
    if(hand.code){
      h += '<div class="result"><p class="eyebrow">Code d\'accès client</p><p class="lc-v big" style="font-size:30px;letter-spacing:.02em;white-space:nowrap">'+esc(hand.code)+'</p><p>Remis le '+esc(hand.date)+(hand.name?' à '+esc(hand.name):'')+'. Avec son nom, ce code permet au client de retrouver ses données sur un autre téléphone. Valable 2 ans.</p><button class="btn alt" id="hreset" style="width:100%">Nouvelle mise en main</button></div>';
    } else {
      h += '<button class="btn" id="hgen" style="width:100%"'+(left?' disabled':'')+'>Valider et générer le code</button>'+(left?'<p class="sub">Il reste '+left+' point'+(left>1?'s':'')+' à vérifier.</p>':'');
    }
    b.innerHTML = h;
  }
  function renderVerified(){
    var el = $("#verified"); if(!el) return;
    el.hidden = !hand.code;
    if(hand.code) el.textContent = "✓ Vérifié par "+DEALER.name+" le "+hand.date;
  }
  $("#handbody").addEventListener("click",function(e){
    var s = e.target.closest("[data-hs]");
    if(s){hand.steps[s.dataset.hs] = !hand.steps[s.dataset.hs]; handSave(); renderHand(); return}
    if(e.target.closest("#hgen")){
      var hb = e.target.closest("#hgen"); hb.disabled = true;
      window.CDB_CLOUD.accessCode({firstName:hand.name, vin:hand.vin}).then(function(r){
        if(!r){hb.disabled = false; return}
        hand.code = r.code; hand.date = r.date; hand.expires = r.expiresAt; handSave(); renderHand(); renderVerified(); window.scrollTo(0,document.body.scrollHeight);
      }).catch(function(err){hb.disabled = false; toast(err.message)});
      return;
    }
    if(e.target.closest("#hreset")){hand = {steps:{},name:"",vin:"",code:null,date:null}; handSave(); renderHand(); renderVerified()}
  });
  $("#handbody").addEventListener("input",function(e){
    if(e.target.id==="h_name") hand.name = e.target.value; else if(e.target.id==="h_vin") hand.vin = e.target.value; else return;
    handSave();
  });
  renderVerified();

  /* ---------- Diagnostic ---------- */
  var DCATS = [["eau","Eau"],["elec","Électricité et batteries"],["gaz","Gaz et cuisine"],["chauf","Chauffage et eau chaude"],["frigo","Réfrigérateur"],["wc","Toilettes et odeurs"],["hum","Humidité et étanchéité"],["ext","Extérieur, porteur et accessoires"]];
  var SAFE_PRO = "Cette intervention relève de l'atelier. Les vérifications ci-dessus ne demandent aucun démontage.";
  var SOUCIS = DATA.diagnostics;
  var diag = {i:-1,ans:[],auto:[],h:[]};
  function autoAdvance(){
    for(var g=0; g<8; g++){
      var n = diagNode();
      if(!(n.n && n.vk)) return;
      var val = vars[n.vk]; if(!val || val==="ns") return;
      var idx = -1; n.vv.forEach(function(p,i){if(p.split("|").indexOf(val)>=0) idx = i});
      if(idx<0) return;
      diag.ans.push(idx); diag.auto[diag.ans.length-1] = VARIANTS[n.vk].q + " : " + varOpt(n.vk)[1];
    }
  }
  function causeOn(c){var v; if(c.only){v = vars[c.only[0]]; if(v && v!=="ns" && c.only[1].indexOf(v)<0) return false} if(c.not){v = vars[c.not[0]]; if(v && c.not[1].indexOf(v)>=0) return false} return true}
  function elimState(s){
    var E = s.elim, rem = E.causes.filter(causeOn).map(function(c){return c.k}), asked = {}, conf = null, nq = 0;
    diag.h.forEach(function(h){
      if(h.q!=null){
        asked[h.q] = 1; nq++;
        var o = E.qs[h.q].k[h.a], nr = rem;
        if(Array.isArray(o)) nr = rem.filter(function(x){return o.indexOf(x)>=0});
        else if(o && o.no) nr = rem.filter(function(x){return o.no.indexOf(x)<0});
        if(nr.length) rem = nr;
      } else if(h.y) conf = h.c; else rem = rem.filter(function(x){return x!==h.c});
    });
    return {rem:rem,asked:asked,conf:conf,nq:nq};
  }
  function elimCause(s,k){return s.elim.causes.filter(function(c){return c.k===k})[0]}
  function elimNext(s,st){
    if(st.rem.length<2) return -1;
    var E = s.elim;
    for(var i=0;i<E.qs.length;i++){
      if(st.asked[i]) continue;
      var q = E.qs[i];
      if(q.need && !q.need.some(function(x){return st.rem.indexOf(x)>=0})) continue;
      var useful = q.k.some(function(o){
        var nr = Array.isArray(o) ? st.rem.filter(function(x){return o.indexOf(x)>=0}) : (o && o.no ? st.rem.filter(function(x){return o.no.indexOf(x)<0}) : st.rem);
        return nr.length && nr.length < st.rem.length;
      });
      if(useful) return i;
    }
    return -1;
  }
  function elimChips(s,st,cur){
    var on = s.elim.causes.filter(causeOn);
    return '<div class="cwrap"><p class="eyebrow">Causes possibles : '+st.rem.length+' sur '+on.length+'</p><div class="cch">'+on.map(function(c){
      var alive = st.rem.indexOf(c.k)>=0;
      return '<span class="cc'+(alive?'':' off')+(c.k===cur?' cur':'')+'"'+(alive?'':' aria-label="'+esc(c.n)+' : écartée"')+'>'+(alive?'':'✕ ')+esc(c.n)+'</span>';
    }).join("")+'</div></div>';
  }
  function renderElim(s){
    var b = $("#diagbody"), st = elimState(s), back = '<button class="btn alt" data-back="1" style="margin-top:14px;width:100%">← Retour</button>';
    if(st.conf){
      var c = elimCause(s,st.conf);
      b.innerHTML = resultHTML(s,c.r,back,"",'<div class="tip">Vérifié : '+esc(c.yes)+'</div>');
      return;
    }
    if(!st.rem.length){
      b.innerHTML = '<div class="result"><p class="eyebrow">Pas de cause simple trouvée</p><h3>'+esc(s.label)+'</h3><div class="block"><p>Les vérifications à votre portée n\'ont rien révélé. Le problème est plus profond ou demande des mesures : mieux vaut un contrôle à l\'atelier.</p></div><div class="btns"><button class="btn" data-act="rdv">Rendez-vous atelier</button></div></div>'+back+'<button class="btn alt" id="dagain" style="width:100%;margin-top:12px">Un autre souci</button>';
      return;
    }
    var qi = elimNext(s,st);
    if(qi>=0){
      var q = s.elim.qs[qi];
      b.innerHTML = '<p class="eyebrow">'+esc(s.label)+' · question '+(st.nq+1)+'</p><h2 style="font-size:23px;margin:6px 0 14px">'+esc(q.t)+'</h2><div class="opts">'+
        q.o.map(function(o,k){return '<button class="opt" data-eq="'+qi+'" data-ea="'+k+'">'+esc(o)+'</button>'}).join("")+'</div>'+elimChips(s,st,"")+back;
      return;
    }
    var rem = st.rem.map(function(k){return elimCause(s,k)}).sort(function(a,b){return a.p-b.p}), c0 = rem[0];
    b.innerHTML = '<p class="eyebrow">'+esc(s.label)+' · vérification</p><h2 style="font-size:23px;margin:6px 0 8px">À vérifier : '+esc(c0.n)+'</h2>'+
      '<p class="sub">'+(rem.length>1 ? 'Plusieurs causes restent possibles. On les vérifie une par une, des plus simples aux plus techniques.' : 'Par élimination, il ne reste qu\'une cause. Vérifions-la pour en être sûr.')+'</p>'+
      '<div class="block"><b>Comment vérifier</b><p>'+esc(c0.test)+'</p></div>'+
      '<div class="block"><b>Ce qui confirme</b><p>'+esc(c0.yes)+'</p></div>'+(c0.cx?'<div class="tip">'+esc(c0.cx)+'</div>':'')+
      '<div class="opts" style="margin-top:12px"><button class="opt" data-ec="'+c0.k+'" data-ey="1">Oui, c\'est ça</button><button class="opt" data-ec="'+c0.k+'" data-ey="0">Non, rien d\'anormal, ou impossible à vérifier</button></div>'+elimChips(s,st,c0.k)+back;
  }
  function diagNode(){
    var s0 = SOUCIS[diag.i];
    if(s0 && s0.elim){var st0 = elimState(s0); return st0.conf ? elimCause(s0,st0.conf).r : {cause:"",geste:"",prod:"Aucun",sec:null}}
    var n = SOUCIS[diag.i].tree;
    for(var k=0;k<diag.ans.length;k++){ if(!n.n) break; n = n.n[diag.ans[k]]; }
    return n;
  }
  function keepBlock(s,r){
    if(!s.eq || r.prod.indexOf("Aucun")===0) return "";
    var it = eqById(s.eq), ml = modLabel(s.eq);
    return '<div class="shop keep"><b>À retenir avant d\'aller en magasin</b><p>'+esc(it?it.name:"")+' : '+(ml?'<strong>'+esc(ml)+'</strong>':'modèle non renseigné.')+'</p>'+
      (ml?'<div class="btns"><button class="btn alt" data-act="copy">Copier cette fiche</button></div>':'<div class="btns"><button class="btn alt" data-act="fill">Renseigner mon modèle</button></div>')+'</div>';
  }
  function keepText(s,r){
    var it = eqById(s.eq);
    return s.label+". Équipement : "+(it?it.name:"")+", modèle : "+modLabel(s.eq)+". Pièce à demander : "+r.prod.split(" (")[0]+".";
  }
  function treeText(n){
    if(!n) return "";
    if(!n.n) return (n.cause||"")+" "+(n.geste||"");
    return n.t+" "+n.o.join(" ")+" "+n.n.map(treeText).join(" ");
  }
  var STOP = "le la les un une des de du d l au aux et ou a ai as ont est sont mon ma mes ton ta ses son sa je j tu il elle on nous vous ils elles ne n pas plus ca ce cet cette qui que qu quoi dans sur sous avec sans pour par en y se s m t c quand tres trop bien mal fait fais font veut veux peut peux comment pourquoi puis alors aussi encore toujours jamais rien tout tous toute meme apres avant depuis cest jai marche fonctionne".split(" ");
  var SYN = {skydome:"lanterneau aerateur",ficelle:"store plisse cordon",cordon:"store plisse",rideau:"store plisse occultant",chaudiere:"chauffage",boiler:"eau chaude chauffe-eau",radiateur:"chauffage",froid:"refroidit",frigidaire:"frigo",refrigerateur:"frigo",glaciere:"frigo",courant:"electricite 12v 230",electricite:"electricite 12v 230",jus:"batterie",batt:"batterie",ampoule:"led lumiere",lumiere:"led 12v",lumieres:"led 12v",puante:"odeur",pue:"odeur",puent:"odeur",senteur:"odeur",sent:"odeur",coule:"fuite",goutte:"fuite",gouttes:"fuite",inonde:"fuite",tuyau:"fuite",moisissure:"moisi humidite",humide:"humidite",buee:"condensation",toilette:"wc",toilettes:"wc cassette",chiotte:"wc",chiottes:"wc",rechaud:"plaque gaz",feux:"plaque gaz",gaz:"gaz bouteille",bouteille:"gaz",marchepied:"marche pied",demarre:"allume demarrage",demarrer:"allume demarrage",allume:"allumage demarre",panne:"souci",bloque:"coince",coince:"bloque",tele:"tv",pneus:"pneu",crevaison:"pneu",gonfle:"pression pneu",coupe:"disjoncte",saute:"disjoncte",grille:"fusible",voyant:"voyant tableau",orange:"voyant",rouge:"voyant",alarme:"detecteur alarme",bip:"detecteur",hiver:"hivernage",hivernage:"hivernage sortie",parabole:"tv satellite antenne",clim:"climatisation clim",climatiseur:"climatisation clim"};
  Object.assign(SYN,{fuient:"fuite",fuit:"fuite",fuite:"fuite",brule:"brule fumee",fume:"fumee",chauffe:"chauffe",prise:"230",prises:"230",borne:"230 branche",branche:"branche 230",robinet:"robinet eau",goutte:"fuite",gout:"gout",douche:"douche eau",froide:"froide chaude tiede",vide:"decharge",television:"tv",tele:"tv",demarre:"demarre demarrage moteur",velo:"velo",jauge:"niveau"});
  Object.assign(SYN,{crame:"brule fumee",cramé:"brule fumee",diesel:"gasoil",gazole:"gasoil",gasoil:"gasoil","12v":"12 v","12volts":"12 v","220":"230","220v":"230 v","230v":"230 v","240":"230",sat:"satellite",image:"tv tele",jus:"batterie courant decharge",sec:"seche seches",coincee:"bloquee",coince:"bloque",penche:"niveau droit",rentre:"rentre entre infiltration",fiamma:"store porte velo",thule:"store porte velo",victron:"batterie lithium chargeur convertisseur solaire",ecoflow:"station nomade",bluetti:"station nomade",jackery:"station nomade",truma:"truma chauffage eau chaude",webasto:"webasto chauffage diesel",eberspacher:"chauffage diesel",autoterm:"chauffage diesel",thetford:"thetford toilettes cassette",dometic:"dometic frigo clim store",clim:"clim climatisation chaud",climatisation:"clim climatisation"});
  STOP = STOP.filter(function(w){return w!=="avant"}).concat(["camping","car","cc","campingcar","vehicule"]);
  function stem(w){return w.length>5 ? w.slice(0,5) : w.replace(/[sx]$/,"")}
  function qTokens(q){
    var out = [];
    norm(q).replace(/(^|[^a-z0-9])([efnw])\s*-?\s*0*(\d{1,3})\s*[ha]?(?![a-z0-9])/g,function(m,a,l,d){return a+l+d+" "+l+(d.length<2?"0"+d:d)+" code "+d+" "}).replace(/[’']/g," ").split(/[^a-z0-9]+/).forEach(function(w){
      if(!w || STOP.indexOf(w)>=0) return;
      out.push({w:w});
      if(SYN[w]) SYN[w].split(" ").forEach(function(x){if(x && !out.some(function(o){return o.w===x})) out.push({w:x,syn:true})});
    });
    return out;
  }
  function wset(t){var o = {}; norm(t).replace(/[’']/g," ").split(/[^a-z0-9]+/).forEach(function(w){if(w && STOP.indexOf(w)<0) o[stem(w)] = 1}); return o}
  function topText(n,d){return (n && n.n && d<2) ? n.o.join(" ")+" "+n.n.map(function(x){return topText(x,d+1)}).join(" ") : ""}
  var DF = null;
  function dIndex(s){
    if(s._ix) return s._ix;
    var cat = DCATS.filter(function(c){return c[0]===s.cat})[0], eq = s.eq && eqById(s.eq);
    s._ix = {a:wset(s.label), b:wset((s.kw||"")+" "+(eq?eq.name:"")+" "+(cat?cat[1]:"")+" "+topText(s.tree,0)), c:wset(treeText(s.tree))};
    s._ix.na = Object.keys(s._ix.a).length;
    return s._ix;
  }
  function idf(w){
    if(!DF){DF = {}; SOUCIS.forEach(function(s){var ix = dIndex(s), all = {}; [ix.a,ix.b,ix.c].forEach(function(x){Object.keys(x).forEach(function(k){all[k] = 1})}); Object.keys(all).forEach(function(k){DF[k] = (DF[k]||0)+1})})}
    return Math.log(1 + SOUCIS.length/(DF[w]||SOUCIS.length));
  }
  function dScore(s,toks){
    var ix = dIndex(s), sc = 0, hit = 0, inLabel = 0, seen = {};
    toks.forEach(function(t){
      var st = stem(t.w), k = t.syn ? 0.6 : 1, h = 0;
      if(seen[st]) return; seen[st] = 1;
      if(ix.a[st]){h = 3; inLabel++} else if(ix.b[st]) h = 1.5; else if(ix.c[st]) h = 0.4;
      if(h){sc += h*idf(st)*k; hit++}
    });
    if(!hit) return 0;
    sc += 2.5*inLabel/Math.max(1,ix.na) + (relevant(s)?1:0);
    if(s.urgent && inLabel>=2) sc += 6;
    return sc;
  }
  function present(id){return !!ownA(id)}
  function vOK(s){if(!s.vonly) return true; var v = vars[s.vonly[0]]; return !v || v==="ns" || s.vonly[1].indexOf(v)>=0}
  function relevant(s){return (!s.eq || present(s.eq)) && vOK(s)}
  function eqName(s){var it = s.eq && eqById(s.eq); return it ? it.name : "Autres"}
  function groupBtns(list){var cur = null, h = ""; list.forEach(function(s){var n = eqName(s); if(n!==cur){cur = n; h += '<p class="eyebrow" style="margin:12px 0 4px">'+esc(n)+'</p>'} h += dBtn(s)}); return h}
  function dBtn(s){var i = SOUCIS.indexOf(s); return '<button class="opt'+(s.urgent?' urg':'')+'" data-s="'+i+'">'+(s.urgent?'<span class="urgtag">Urgent</span> ':'')+esc(s.label)+(relevant(s)?'':' <span class="mut">(autre équipement)</span>')+'</button>'}
  /* Codes d'erreur des appareils (Truma, Dometic, Thetford, Alde, Webasto…) : tapé dans la recherche, le code ouvre sa solution directement. */
  var CODES = DATA.codes || [];
  var CODE_KIND = {frigo:"frigo refrigerateur frigidaire",chauffage:"chauffage chauffe chaudiere radiateur",eauchaude:"eau chaude chauffe boiler",clim:"clim climatisation climatiseur",wc:"wc toilette toilettes cassette",energie:"batterie chargeur solaire panneau"};
  function ckey(t){return norm(t).replace(/[^a-z0-9]/g,"").replace(/([a-z])0+(\d)/g,"$1$2")}
  function codeRel(c){var e = c.eq||[]; if(!e.length) return 0; if(!e.some(present)) return -1; if(c.variant){var v = vars[c.variant[0]]; if(v && v!=="ns" && c.variant[1].indexOf(v)<0) return -1} return 1}
  function codeFind(q){
    var cands = {}, nums = {};
    q.replace(/(^|[^a-z0-9])([a-z]{0,4})\s*[-.:]?\s*0*(\d{1,3})\s*([a-z]?)(?![a-z0-9])/g,function(m,a,l,d,x){if(l && l!=="code"){cands[ckey(l+d+x)] = 1; cands[ckey(l+d)] = 1} nums[d] = 1; if(/clign/.test(q)){cands[d+"clignotements"] = 1; cands[d+"clignotement"] = 1} return m});
    var qk = ckey(q); q.replace(/(^|[^a-z0-9])(0\d{1,2})(?![a-z0-9])/g,function(m,a,d){cands[d] = 1; return m});
    var res0 = CODES.map(function(c){
      var keys = [c.code].concat(c.aliases||[]).map(ckey).filter(function(x){return !/^code\d+$/.test(x)}), dg = (String(c.code).match(/\d+/)||[""])[0].replace(/^0+(?=\d)/,"");
      var brand = norm(c.brand).split(/[^a-z]+/).some(function(w){return w.length>2 && q.indexOf(w)>=0}), kind = (CODE_KIND[c.kind]||"").split(" ").some(function(w){return w && q.indexOf(w)>=0}), k = 0;
      if(keys.some(function(x){return cands[x] || (x.length>=6 && !/\d/.test(x) && qk.indexOf(x)>=0)})) k = 20; else if(qk.length>=8 && keys.some(function(x){return !/\d/.test(x) && x.indexOf(qk)>=0})) k = 15; else if(dg && nums[dg] && (brand || kind)) k = 6;
      if(!k) return null;
      var r = codeRel(c), mb = (c.eq||[]).some(function(e){return norm(modLabel(e)).indexOf(norm(c.brand))>=0});
      var at = norm(c.appliance+" "+(c.models||"")), aw = q.split(/[^a-z0-9]+/).some(function(w){return w.length>=5 && at.indexOf(w)>=0});
      return {c:c, b:brand, k:k + (brand?3:0) + (kind?2:0) + (aw?3:0) + (r>0?3:r<0&&!brand?-4:0) + (mb?3:0)};
    }).filter(function(x){return x && x.k>=6});
    // A brand typed in the search keeps its own codes only.
    var byBrand = res0.filter(function(x){return x.b});
    return (byBrand.length ? byBrand : res0).sort(function(a,b){return b.k-a.k}).map(function(x){return x.c});
  }
  function cname(c){return /^code\b/i.test(c.code) ? c.code : "Code "+c.code}
  function codeSouci(c){return {id:"code:"+c.id, label:cname(c)+" · "+c.brand+" "+c.appliance, eq:(c.eq||[]).filter(present)[0]||(c.eq||[])[0]||null, tree:{cause:c.meaning, geste:(c.steps||[]).join(" "), prod:c.product||"Aucun produit nécessaire", sec:c.safety||null, rdv:c.rdv||"souci"}}}
  function codeHTML(c,others){
    var none = !c.product || c.product.indexOf("Aucun")===0, st = c.steps||[];
    return '<div class="result coderes"><p class="eyebrow">'+esc(cname(c))+' · '+esc(c.brand)+'</p><h3>'+esc(c.appliance)+'</h3>'+(c.models?'<p class="sub">'+esc(c.models)+'</p>':'') +
      '<div class="block"><b>Ce que veut dire ce code</b><p>'+esc(c.meaning)+'</p></div>' +
      (st.length ? '<div class="block"><b>Ce que vous pouvez vérifier, dans l\'ordre</b><ol>'+st.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ol></div>' : '') +
      (c.workshop ? '<div class="block"><b>Si rien n\'a suffi</b><p>'+esc(c.workshop)+'</p></div>' : '') +
      (c.safety ? '<div class="safety">'+esc(c.safety)+'</div>' : '') +
      (none ? '' : '<div class="shop"><b>Ce qui peut vous aider</b><p>'+esc(c.product)+'</p></div>') +
      '<div class="btns">'+(none?'':'<button class="btn" data-act="shop">Demander conseil au magasin</button>')+'<button class="btn'+(none?'':' alt')+'" data-act="rdv">Rendez-vous atelier</button></div>' +
      (function(){var r = noticesFor(c.eq||[], c.appliance+" "+(c.models||""), c.brand); return r.hit.length ? '<div class="notices"><b>Notice du fabricant</b>'+noticeLinks(r.hit)+'</div>' : ''})() +
      (codeRel(c)<0 ? '<p class="sub">Cet appareil n\'est pas coché dans votre fiche : vérifiez la marque écrite sur l\'appareil.</p>' : '') +
      '<p class="sub diagnote">Ce diagnostic est une aide : il ne remplace pas l\'avis d\'un professionnel. En cas de doute, contactez votre atelier.</p></div>' +
      (others.length ? '<p class="eyebrow" style="margin-top:14px">Le même code sur un autre appareil</p><div class="opts" style="margin-top:8px">'+others.map(function(o){return '<button class="opt" data-code="'+CODES.indexOf(o)+'">'+esc(cname(o))+' · '+esc(o.brand)+' '+esc(o.appliance)+'</button>'}).join("")+'</div>' : '');
  }
  function drawDiagList(q){
    var el = $("#dlist"), h = ""; if(!el) return;
    if(q){
      var tk = qTokens(q), res = SOUCIS.map(function(s){return {s:s,k:dScore(s,tk)}}).filter(function(x){return x.k>0}).sort(function(a,b){return b.k-a.k || (a.s.urgent?1:0)-(b.s.urgent?1:0)}); var top = res.length ? res[0].k : 0; res = res.filter(function(x){return x.k >= Math.max(top*0.55,1)}).slice(0,8).map(function(x){return x.s}); window.CDB_TRACK&&window.CDB_TRACK("search",{q:q,n:res.length});
      var cf = codeFind(q); diag.code = cf.length ? codeSouci(cf[0]) : null;
      el.innerHTML = (cf.length ? codeHTML(cf[0],cf.slice(1,5)) + (res.length ? '<p class="eyebrow" style="margin-top:18px">Autres pistes</p>' : '') : '') + (res.length ? '<p class="eyebrow">'+res.length+' proposition'+(res.length>1?'s':'')+', la plus proche en premier</p><div class="opts" style="margin-top:8px">'+res.map(dBtn).join("")+'</div><p class="sub" style="margin-top:12px">Ce n\'est pas tout à fait ça ? Reformulez avec d\'autres mots, ou passez à l\'atelier.</p><button class="btn alt" data-act="rdvfree" style="width:100%">Rendez-vous atelier</button>' : cf.length ? '' : '<div class="empty"><p>Aucun souci ne correspond. Essayez un autre mot, par exemple « gaz », « batterie » ou « odeur », ou passez à l\'atelier.</p><button class="btn" data-act="rdvfree">Rendez-vous atelier</button></div>');
      return;
    }
    var urg = SOUCIS.filter(function(s){return s.urgent && relevant(s)});
    h = '<p class="eyebrow">Urgences : danger</p><div class="opts">'+urg.map(dBtn).join("")+'</div>';
    DCATS.forEach(function(c){
      var its = SOUCIS.filter(function(s){return s.cat===c[0] && !s.urgent && relevant(s)}).sort(function(a,b){return eqName(a).localeCompare(eqName(b),"fr")});
      if(its.length) h += '<details class="cat"><summary><span>'+esc(c[1])+'</span><span class="cnt">'+its.length+'</span></summary><div class="opts" style="margin-top:8px">'+groupBtns(its)+'</div></details>';
    });
    var oth = SOUCIS.filter(function(s){return !relevant(s)}).sort(function(a,b){return eqName(a).localeCompare(eqName(b),"fr")});
    if(oth.length) h += '<details class="cat"><summary><span>Autres équipements (pas dans mon véhicule)</span><span class="cnt">'+oth.length+'</span></summary><div class="opts" style="margin-top:8px">'+oth.map(dBtn).join("")+'</div><p class="sub">Un équipement manque ? Cochez-le dans « Mes équipements ».</p></details>';
    el.innerHTML = h;
  }
  function diagNeedsOk(){var C = window.CDB_CLOUD; if(C && C.diagAccepted) return !C.diagAccepted(); return !lsGet("cdb_diag_ok")}
  function renderDiagGate(){
    $("#diagbody").innerHTML = '<div class="card diaggate"><h3>Avant de commencer</h3>' +
      '<p>Ces diagnostics vous aident à repérer d\'où peut venir un problème et ce que vous pouvez vérifier vous-même, sans démonter. Ils <b>ne remplacent en aucun cas l\'avis d\'un professionnel</b> : votre atelier ou votre magasin.</p>' +
      '<p><b>En cas de doute, n\'hésitez pas : contactez directement votre atelier.</b></p>' +
      '<div class="safety">Odeur de gaz, fumée, étincelles ou fil qui chauffe : coupez, aérez et appelez un professionnel. Ne cherchez pas la cause vous-même.</div>' +
      '<label class="eqitem diagok"><input type="checkbox" id="dgok"><span>J\'ai compris : ces diagnostics sont une aide et ne remplacent pas l\'avis d\'un professionnel.</span></label>' +
      '<button class="btn" id="dggo" disabled style="width:100%">Continuer</button>' +
      '<button class="btn alt" data-act="rdvfree" style="width:100%;margin-top:8px">Contacter mon atelier</button></div>';
  }
  function renderDiagList(){
    if(diagNeedsOk()){renderDiagGate(); return}
    var b = $("#diagbody"); diag = {i:-1,ans:[],auto:[],h:[]};
    b.innerHTML = '<p class="sub">Dites-nous ce qui se passe. On pose quelques questions, comme au comptoir. Exemple : « mon frigo ne refroidit plus » ou « ça sent mauvais ».</p>' +
      '<input class="search" id="dsearch" type="search" placeholder="Décrivez votre problème en quelques mots" autocomplete="off" style="margin:12px 0">' +
      '<div id="dlist"></div>' +
      '<div class="safety" style="margin-top:14px">Odeur de gaz, étincelles, fumée ou fil qui chauffe : coupez, aérez et appelez un professionnel. Ne cherchez pas la cause vous-même.</div>';
    drawDiagList("");
  }
  function resultHTML(s,r,back,autoTxt,vnote){
    var pro = r.pro || s.pro, none = r.prod.indexOf("Aucun")===0;
    return '<div class="result"><p class="eyebrow">'+(s.urgent?"Danger : agissez maintenant":r.achat?"Notre conseil":"Cause probable")+'</p><h3>'+esc(s.label)+'</h3>' +
        '<div class="block"><b>Ce qui se passe sans doute</b><p>'+esc(r.cause)+'</p></div>' +
        '<div class="block"><b>Ce que vous pouvez faire</b><p>'+esc(r.geste)+'</p></div>' + vnote + autoTxt +
        (pro ? '<div class="safety"><b>À faire faire par un professionnel.</b> '+esc(SAFE_PRO)+'</div>' : '') +
        (r.sec ? '<div class="safety">'+esc(r.sec)+'</div>' : '') +
        (none ? '' : '<div class="shop"><b>Ce qui peut vous aider</b><p>'+esc(r.prod)+'</p></div>') + keepBlock(s,r) +
        '<div class="btns">'+(none?'':'<button class="btn" data-act="shop">Demander conseil au magasin</button>')+'<button class="btn'+(none?'':' alt')+'" data-act="rdv">Rendez-vous atelier</button></div>' +
        (r.achat ? '<p class="sub">Le magasin peut vous aider à choisir le modèle adapté à votre véhicule.</p>' : '<p class="sub">Diagnostic probable, pas une certitude.</p>') + '<p class="sub diagnote">Ce diagnostic est une aide : il ne remplace pas l\'avis d\'un professionnel. En cas de doute, contactez votre atelier.</p></div>' + back +
        '<button class="btn alt" id="dagain" style="width:100%;margin-top:12px">Un autre souci</button>';
  }
  function renderDiagStep(){
    if(SOUCIS[diag.i].elim){renderElim(SOUCIS[diag.i]); return}
    autoAdvance(); var s = SOUCIS[diag.i], b = $("#diagbody"), n = diagNode();
    var back = '<button class="btn alt" data-back="1" style="margin-top:14px;width:100%">← Question précédente</button>';
    var autos = diag.auto.filter(Boolean), autoTxt = autos.length ? '<p class="sub">D\'après votre fiche : '+autos.map(esc).join(" ; ")+'.</p>' : "";
    var vo = s.eq && varOpt(s.eq), vnote = vo && vo[3] ? '<div class="tip">Selon votre équipement : '+esc(vo[3])+'</div>' : "";
    if(n.n){
      b.innerHTML = '<p class="eyebrow">'+esc(s.label)+' · question '+(diag.ans.length+1)+'</p><h2 style="font-size:23px;margin:6px 0 14px">'+esc(n.t)+'</h2>'+autoTxt+'<div class="opts">' +
        n.o.map(function(o,k){return '<button class="opt" data-a="'+k+'">'+esc(o)+'</button>'}).join("") + '</div>' + back;
    } else {
      b.innerHTML = resultHTML(s,n,back,autoTxt,vnote); window.CDB_TRACK&&window.CDB_TRACK("result",{id:s.id,label:n.cause,prod:n.prod.indexOf("Aucun")===0?null:n.prod});
    }
  }
  $("#diagbody").addEventListener("change",function(e){if(e.target.id==="dgok"){var g = $("#dggo"); if(g) g.disabled = !e.target.checked}});
  $("#diagbody").addEventListener("click",function(e){if(e.target.id!=="dggo" || !$("#dgok") || !$("#dgok").checked) return; lsSet("cdb_diag_ok","1"); var C = window.CDB_CLOUD; if(C && C.diagConsent) C.diagConsent(); renderDiagList(); window.scrollTo(0,0)});
  $("#diagbody").addEventListener("input",function(e){if(e.target.id==="dsearch") drawDiagList(norm(e.target.value).trim())});
  $("#diagbody").addEventListener("click",function(e){
    var s = e.target.closest("[data-s]");
    var cd = e.target.closest("[data-code]");
    if(cd){var c = CODES[+cd.dataset.code]; diag.code = codeSouci(c); $("#dlist").innerHTML = codeHTML(c,[]) + '<button class="btn alt" id="dagain" style="width:100%;margin-top:12px">Un autre souci</button>'; window.scrollTo(0,0); return}
    if(s){diag.code = null; diag.i = +s.dataset.s; diag.ans = []; diag.auto = []; diag.h = []; window.CDB_TRACK&&window.CDB_TRACK("diag",{id:SOUCIS[diag.i].id,label:SOUCIS[diag.i].label}); renderDiagStep(); window.scrollTo(0,0); return}
    if(e.target.closest("[data-back]")){ if(SOUCIS[diag.i].elim){ if(diag.h.length){diag.h.pop(); renderDiagStep()} else renderDiagList(); window.scrollTo(0,0); return } do{diag.ans.pop(); diag.auto.length = Math.min(diag.auto.length, diag.ans.length+1); var wasAuto = diag.auto[diag.ans.length]; diag.auto[diag.ans.length] = undefined}while(diag.ans.length && wasAuto); diag.auto.length = diag.ans.length; if(diag.ans.length || SOUCIS[diag.i].tree.n){ if(!diag.ans.length && SOUCIS[diag.i].tree.vk && vars[SOUCIS[diag.i].tree.vk] && vars[SOUCIS[diag.i].tree.vk]!=="ns"){renderDiagList()} else renderDiagStep()} else renderDiagList(); window.scrollTo(0,0); return}
    var ea = e.target.closest("[data-ea]");
    if(ea){diag.h.push({q:+ea.dataset.eq,a:+ea.dataset.ea}); renderDiagStep(); window.scrollTo(0,0); return}
    var ey = e.target.closest("[data-ey]");
    if(ey){diag.h.push({c:ey.dataset.ec,y:ey.dataset.ey==="1"}); renderDiagStep(); window.scrollTo(0,0); return}
    var an = e.target.closest("[data-a]");
    if(an){diag.ans.push(+an.dataset.a); renderDiagStep(); window.scrollTo(0,0); return}
    var a = e.target.closest("[data-act]");
    if(a){
      var sj = diag.code || SOUCIS[diag.i], rr = diag.code ? diag.code.tree : (sj ? diagNode() : null);
      if(a.dataset.act==="rdv"){openRdv(rr.rdv || "souci", sj.label + ". Cause probable : " + rr.cause + (sj.eq && modLabel(sj.eq) ? " Mon modèle : " + modLabel(sj.eq) + "." : ""))}
      else if(a.dataset.act==="rdvfree"){openRdv("souci","")}
      else if(a.dataset.act==="fill"){$("#wsearch").value = ""; go("what"); showItem(sj.eq)}
      else if(a.dataset.act==="copy"){var tx = keepText(sj,rr); try{navigator.clipboard.writeText(tx).then(function(){toast("Fiche copiée")},function(){toast(tx)})}catch(err){toast(tx)}}
      else if(a.dataset.act==="shop"){window.CDB_TRACK&&window.CDB_TRACK("shop",{id:sj.id,label:sj.label,prod:rr.prod}); window.CDB_CLOUD.partRequest(sj.eq||null, rr.prod.split(" (")[0], rr.achat ? "accessoire" : null)}
      return;
    }
    if(e.target.closest("#dagain")){renderDiagList()}
  });

  /* ---------- Conseils & Astuces ---------- */
  var TIPS = DATA.tips || [], TCATS = DATA.tipCategories || [];
  var tipState = {cat:"", open:null, sharing:false, photo:null, sent:false, busy:false};
  function tipTrack(t){if(window.CDB_TRACK) window.CDB_TRACK("tip",{id:String(t.id),label:t.title})}
  function catName(id){var c = TCATS.filter(function(x){return x[0]===id})[0]; return c ? c[1] : ""}
  function tipMedia(t){
    if(t.videoUrl) return '<div class="tipvid"><iframe src="'+esc(t.videoUrl)+'" title="'+esc(t.title)+'" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    if(t.imageUrl) return '<img class="tipimg" src="'+esc(t.imageUrl)+'" alt="">';
    return '';
  }
  function tipCard(t){
    var open = tipState.open === t.id;
    return '<article class="card tipcard'+(open?' open':'')+'" id="tip-'+t.id+'">' +
      '<button class="tiphead" type="button" data-tip="'+t.id+'" aria-expanded="'+open+'"><span class="tipt"><span class="tipcat">'+esc(catName(t.category))+'</span><b>'+esc(t.title)+'</b>'+(t.author?'<span class="tipby">L\'astuce de '+esc(t.author)+'</span>':'')+'</span><span class="tipgo" aria-hidden="true">'+(open?'−':'+')+'</span></button>' +
      (open ? tipMedia(t) + '<p class="tiptext">'+esc(t.body).replace(/\n/g,'<br>')+'</p>' +
        (t.storeTip ? '<div class="tipstore"><p class="eyebrow">💡 Le conseil d’expert</p><p>'+esc(t.storeTip)+'</p>'+(window.CDB_CLOUD && window.CDB_CLOUD.partRequest ? '<button class="btn alt" type="button" data-tipshop="'+t.id+'">Demander conseil au magasin</button>' : '')+'</div>' : '') : '') +
      '</article>';
  }
  function shareBlock(){
    if(!window.CDB_CLOUD || !window.CDB_CLOUD.shareTip) return '';
    if(tipState.sent) return '<div class="ok"><b>Merci pour votre astuce !</b> Elle sera relue par la concession, puis publiée pour les autres camping-caristes.</div><button class="lnk" type="button" id="tipagain">Partager une autre astuce</button>';
    if(!tipState.sharing) return '<button class="btn tipshare" type="button" id="tipshare">💬 Partager mon astuce</button>';
    return '<div class="card tipform"><h3>Partager mon astuce</h3>' +
      '<div class="fld"><label for="tp_t">Titre</label><input id="tp_t" class="search" maxlength="80" placeholder="Ex. : Ranger les cales sans les oublier"></div>' +
      '<div class="fld"><label for="tp_c">Thème</label><select id="tp_c" class="search">'+TCATS.map(function(c){return '<option value="'+esc(c[0])+'">'+esc(c[1])+'</option>'}).join("")+'</select></div>' +
      '<div class="fld"><label for="tp_b">Votre astuce</label><textarea id="tp_b" class="search" rows="5" maxlength="1500" placeholder="Expliquez simplement ce que vous faites."></textarea></div>' +
      '<div class="fld"><label for="tp_p">Une photo (facultatif)</label><input id="tp_p" type="file" accept="image/*">'+(tipState.photo?'<img class="tipimg" src="'+tipState.photo+'" alt="Votre photo">':'')+'</div>' +
      '<p class="sub">Votre astuce est relue avant d\'être publiée. Seul votre prénom apparaît.</p>' +
      '<div class="tipbtns"><button class="btn" type="button" id="tipsend"'+(tipState.busy?' disabled':'')+'>Envoyer</button><button class="btn alt" type="button" id="tipcancel">Annuler</button></div></div>';
  }
  function renderGame(){
    var b = $("#gamebody");
    var cats = TCATS.filter(function(c){return TIPS.some(function(t){return t.category===c[0]})});
    var list = TIPS.filter(function(t){return !tipState.cat || t.category===tipState.cat});
    var h = '<p class="sub">Les bons gestes, expliqués simplement par votre concession et par d\'autres camping-caristes. Touchez une astuce pour la lire.</p>';
    if(cats.length > 1) h += '<div class="tipcats"><button type="button" class="vchip" data-tcat="" aria-pressed="'+(!tipState.cat)+'">Tout</button>'+cats.map(function(c){return '<button type="button" class="vchip" data-tcat="'+esc(c[0])+'" aria-pressed="'+(tipState.cat===c[0])+'">'+esc(c[1])+'</button>'}).join("")+'</div>';
    h += list.length ? list.map(tipCard).join("") : '<div class="empty"><p>Aucune astuce pour le moment.</p></div>';
    h += shareBlock();
    b.innerHTML = h;
  }
  function openTip(id){
    var t = TIPS.filter(function(x){return x.id===id})[0];
    tipState.cat = ""; tipState.open = t ? id : null; go("game");
    if(t){tipTrack(t); var el = $("#tip-"+id); if(el && el.scrollIntoView) el.scrollIntoView({block:"start"})}
  }
  $("#gamebody").addEventListener("click",function(e){
    var h = e.target.closest("[data-tip]");
    if(h){var id = +h.dataset.tip; tipState.open = tipState.open===id ? null : id; if(tipState.open){var t = TIPS.filter(function(x){return x.id===id})[0]; if(t) tipTrack(t)} renderGame(); var el = $("#tip-"+id); if(el && tipState.open && el.scrollIntoView) el.scrollIntoView({block:"nearest"}); return}
    var c = e.target.closest("[data-tcat]");
    if(c){tipState.cat = c.dataset.tcat; tipState.open = null; renderGame(); return}
    var sh = e.target.closest("[data-tipshop]");
    if(sh){var ts = TIPS.filter(function(x){return x.id===+sh.dataset.tipshop})[0]; if(ts) window.CDB_CLOUD.partRequest(null, ts.title, "accessoire"); return}
    if(e.target.closest("#tipshare")){tipState.sharing = true; tipState.sent = false; renderGame(); var f = $("#tp_t"); if(f) f.focus(); return}
    if(e.target.closest("#tipcancel")){tipState.sharing = false; tipState.photo = null; renderGame(); return}
    if(e.target.closest("#tipagain")){tipState.sent = false; tipState.sharing = true; renderGame(); return}
    if(e.target.closest("#tipsend")){
      var data = {title:($("#tp_t").value||"").trim(), category:$("#tp_c").value, body:($("#tp_b").value||"").trim(), photo:tipState.photo};
      if(!data.title){toast("Donnez un titre à votre astuce."); return}
      if(data.body.length < 10){toast("Expliquez votre astuce en quelques mots."); return}
      tipState.busy = true; e.target.closest("#tipsend").disabled = true;
      window.CDB_CLOUD.shareTip(data).then(function(){tipState.busy = false; tipState.sharing = false; tipState.photo = null; tipState.sent = true; renderGame(); toast("Astuce envoyée, merci !")}).catch(function(err){tipState.busy = false; var sb = $("#tipsend"); if(sb) sb.disabled = false; toast(err && err.message ? err.message : "Envoi impossible, réessayez.")});
    }
  });
  $("#gamebody").addEventListener("change",function(e){
    if(e.target.id !== "tp_p" || !e.target.files || !e.target.files[0]) return;
    var keep = {t:$("#tp_t").value, c:$("#tp_c").value, b:$("#tp_b").value};
    window.CDB_CLOUD.compress(e.target.files[0]).then(function(url){tipState.photo = url; renderGame(); $("#tp_t").value = keep.t; $("#tp_c").value = keep.c; $("#tp_b").value = keep.b}).catch(function(){toast("Photo illisible, essayez-en une autre.")});
  });

  // « À la une »: the banner of the home screen, set in the back-office (a tip, a page of the app, a web page or an announcement).
  function renderFeatured(){
    var el = $("#featured"); if(!el) return;
    var f = DATA.featured;
    if(!f || !f.title){el.innerHTML = ""; return}
    el.innerHTML = '<button class="mission feat" type="button" id="featbtn"><span class="stamp" aria-hidden="true">'+esc(f.icon||"💡")+'</span><span class="mtxt"><small>À la une</small><strong>'+esc(f.title)+'</strong>'+(f.subtitle?'<span>'+esc(f.subtitle)+'</span>':'')+'</span><span class="go" aria-hidden="true">›</span></button>';
  }
  function featPopup(f){
    var m = document.createElement("div"); m.className = "featpop";
    m.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-label="'+esc(f.title)+'"><p class="eyebrow">'+esc(f.icon||"📣")+' '+esc(f.eyebrow||"À la une")+'</p><h2>'+esc(f.title)+'</h2><p>'+esc(f.text||"").replace(/\n/g,'<br>')+'</p><button class="btn" type="button" data-featclose="1">Fermer</button></div>';
    m.addEventListener("click",function(e){if(e.target === m || e.target.closest("[data-featclose]")) m.remove()});
    document.body.appendChild(m);
  }
  // What a banner (or a notification touched on the phone) opens: a tip, a screen of the app, a web page or a message.
  function openAction(f){
    if(!f) return;
    if(f.action==="tip") openTip(f.tipId);
    else if(f.action==="screen"){ if(f.screen==="tips") go("game"); else if(f.screen==="carnet"){ if(window.CDB_CLOUD && window.CDB_CLOUD.openCarnet) window.CDB_CLOUD.openCarnet() } else if(titles[f.screen]) go(f.screen) }
    else if(f.action==="link" && f.url) window.open(f.url, "_blank", "noopener");
    else if(f.action==="home") go("home");
    else featPopup(f);
  }
  window.CDB_OPEN_ACTION = openAction;
  document.addEventListener("click",function(e){
    if(!e.target.closest("#featbtn")) return;
    openAction(DATA.featured);
  });
  renderFeatured();
  // The banner for this customer today, asked again at each start (dates, time since the handover).
  window.CDB_SET_FEATURED = function(f){DATA.featured = f || null; renderFeatured()};
};
