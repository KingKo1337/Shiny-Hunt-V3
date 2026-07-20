const STORAGE_KEY="shiny-hunt-pwa-v7";
const $=id=>document.getElementById(id), fmt=n=>new Intl.NumberFormat("de-DE").format(Number(n)||0);
const now=()=>Date.now(), uid=()=>`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
const defaultState={activeHunts:[],activeHuntId:null,history:[],itemHistory:[],sound:true,vibrate:true,lastBackupAt:null};

const PROFILE_STORAGE_KEY="shiny-hunt-profiles-v1";
const LEGACY_STORAGE_KEY="shiny-hunt-state-v";
let profilesMeta=[];
let activeProfileId="";
let editingProfileId=null;

function makeId(prefix="id"){return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}
function profileStateKey(id){return `shiny-hunt-profile-state-${id}`}
function loadProfilesMeta(){
  try{
    const saved=JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY)||"null");
    if(saved?.profiles?.length){
      profilesMeta=saved.profiles;
      activeProfileId=saved.activeProfileId||profilesMeta[0].id;
      return;
    }
  }catch(e){}
  const first={id:makeId("profile"),name:"Player 1",emoji:"✨",createdAt:Date.now()};
  profilesMeta=[first];
  activeProfileId=first.id;
  localStorage.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profiles:profilesMeta,activeProfileId}));
}
function saveProfilesMeta(){
  localStorage.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profiles:profilesMeta,activeProfileId}));
}
function getActiveProfile(){return profilesMeta.find(p=>p.id===activeProfileId)||profilesMeta[0]}
function cloneDefaultState(){
  try{return JSON.parse(JSON.stringify(defaultState))}catch(e){return {}}
}
function normalizeState(raw){
  const next={...cloneDefaultState(),...(raw||{})};
  next.activeHunts=Array.isArray(next.activeHunts)?next.activeHunts:[];
  next.history=Array.isArray(next.history)?next.history:[];
  next.itemHistory=Array.isArray(next.itemHistory)?next.itemHistory:[];
  next.activeHunts=next.activeHunts.map(h=>({
    ...createHunt(h),...h,
    count:Math.max(0,Number(h.count)||0),
    totalEncounters:Math.max(0,Number(h.totalEncounters)||0),
    targetEncounters:Math.max(0,Number(h.targetEncounters)||0),
    elapsed:Math.max(0,Number(h.elapsed)||0),
    runningSince:h.runningSince?Number(h.runningSince):null
  }));
  if(!next.activeHunts.some(h=>h.id===next.activeHuntId))next.activeHuntId=next.activeHunts[0]?.id||null;
  return next;
}
function loadProfileState(id){
  try{
    const raw=localStorage.getItem(profileStateKey(id));
    if(raw)return normalizeState(JSON.parse(raw));
  }catch(e){}
  return null;
}
function saveCurrentProfileState(){
  if(!activeProfileId||typeof state==="undefined")return;
  try{localStorage.setItem(profileStateKey(activeProfileId),JSON.stringify(state))}catch(e){}
}
function migrateLegacyState(){
  const keyCandidates=Object.keys(localStorage).filter(k=>k.startsWith("shiny-hunt")&&!k.startsWith("shiny-hunt-profile")&&k!==PROFILE_STORAGE_KEY);
  if(localStorage.getItem(profileStateKey(activeProfileId)))return;
  for(const key of keyCandidates){
    try{
      const parsed=JSON.parse(localStorage.getItem(key));
      if(parsed&&typeof parsed==="object"&&(parsed.history||parsed.activeHunts)){
        localStorage.setItem(profileStateKey(activeProfileId),JSON.stringify(parsed));
        return;
      }
    }catch(e){}
  }
}
function switchProfile(id){
  if(id===activeProfileId)return $("profileDialog")?.close();
  saveCurrentProfileState();
  activeProfileId=id;
  saveProfilesMeta();
  const loaded=loadProfileState(id);
  state=loaded||cloneDefaultState();
  renderProfileUI();
  $("profileDialog")?.close();
  render();
}
function renderProfileUI(){
  const p=getActiveProfile();
  if(!p)return;
  $("profileName").textContent=p.name;
  $("profileAvatar").textContent=p.emoji||p.name.slice(0,1).toUpperCase();
  $("profileList").innerHTML=profilesMeta.map(x=>`
    <div class="profile-list-item ${x.id===activeProfileId?"active":""}">
      <button type="button" class="profile-select" data-profile-id="${x.id}">
        <span class="profile-avatar">${esc(x.emoji||x.name.slice(0,1).toUpperCase())}</span>
        <span><strong>${esc(x.name)}</strong><small>${x.id===activeProfileId?"Aktiv":"Profil öffnen"}</small></span>
        ${x.id===activeProfileId?'<span class="profile-check">✓</span>':""}
      </button>
      <button type="button" class="profile-edit" data-profile-edit="${x.id}" aria-label="Profil bearbeiten">•••</button>
    </div>`).join("");
  $("profileList").querySelectorAll("[data-profile-id]").forEach(b=>b.onclick=()=>switchProfile(b.dataset.profileId));
  $("profileList").querySelectorAll("[data-profile-edit]").forEach(b=>b.onclick=()=>openProfileEditor(b.dataset.profileEdit));
}
function openProfileEditor(id=null){
  editingProfileId=id;
  const p=id?profilesMeta.find(x=>x.id===id):null;
  $("profileEditorTitle").textContent=p?"Profil bearbeiten":"Neues Profil";
  $("profileNameInput").value=p?.name||"";
  $("profileEmojiInput").value=p?.emoji||"";
  $("profileDeleteButton").classList.toggle("hidden",!p||profilesMeta.length<=1);
  $("profileDeleteButton").onclick=()=>{if(p){$("profileEditorDialog").close();deleteProfile(p.id)}};
  const selector=$("profileDialog");
  if(selector.open)selector.close();
  requestAnimationFrame(()=>{
    if(!$("profileEditorDialog").open)$("profileEditorDialog").showModal();
    setTimeout(()=>$("profileNameInput").focus(),50);
  });
}
function deleteProfile(id){
  if(profilesMeta.length<=1)return;
  const p=profilesMeta.find(x=>x.id===id);
  if(!p||!confirm(`Profil „${p.name}“ wirklich löschen? Die Hunts und Statistiken dieses Profils werden entfernt.`))return;
  localStorage.removeItem(profileStateKey(id));
  profilesMeta=profilesMeta.filter(x=>x.id!==id);
  if(activeProfileId===id){
    activeProfileId=profilesMeta[0].id;
    state=loadProfileState(activeProfileId)||cloneDefaultState();
  }
  saveProfilesMeta();
  renderProfileUI();
  render();
}

let state=normalizeState(load()),editingHuntId=null,editingHistoryId=null,pendingHuntImage=null,pendingRandomImage=null,pendingHistoryImage=null,audioCtx=null;
function load(){try{const p=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");if(p)return {...defaultState,...p,activeHunts:Array.isArray(p.activeHunts)?p.activeHunts:[],history:Array.isArray(p.history)?p.history:[],itemHistory:Array.isArray(p.itemHistory)?p.itemHistory:[]};const old=JSON.parse(localStorage.getItem("shiny-hunt-pwa-v3")||"null");if(old){const h=createHunt(old);h.count=old.count||0;h.totalEncounters=old.totalEncounters||0;h.targetEncounters=old.targetEncounters||0;h.elapsed=old.elapsedBeforePause||0;return {...defaultState,activeHunts:[h],activeHuntId:h.id,history:old.history||[],sound:old.sound!==false,vibrate:old.vibrate!==false};}}catch{}return structuredClone(defaultState)}
function save(){state=normalizeState(state);saveCurrentProfileState()}
function createHunt(v={}){return {id:uid(),name:v.name||"Mein Shiny Hunt",version:v.version||"Pokémon Feuerrot",image:v.image||null,note:v.note||"",huntType:v.huntType||"direct",targetPokemon:v.targetPokemon||"Ziel-Pokémon",casinoBatchSize:Number(v.casinoBatchSize)||10,spawnRate:Number(v.spawnRate)||null,itemName:v.itemName||"",itemChance:Number(v.itemChance)||null,odds:Number(v.odds)||8192,count:0,totalEncounters:0,targetEncounters:0,elapsed:0,runningSince:null,lastUpdate:null,createdAt:now(),randomShinyIds:[]}}
function active(){return state.activeHunts.find(h=>h.id===state.activeHuntId)||null}
function elapsed(h){return (h?.elapsed||0)+(h?.runningSince?now()-h.runningSince:0)}
function pause(h){if(h?.runningSince){h.elapsed=elapsed(h);h.runningSince=null}}
function start(h){state.activeHunts.forEach(x=>{if(x.id!==h.id)pause(x)});if(!h.runningSince)h.runningSince=now();h.lastUpdate=now();state.activeHuntId=h.id;save()}
function huntSnapshot(h){
  const durationMs=elapsed(h);
  const checks=huntChecks(h);
  pause(h);
  return {duration:durationMs,checks};
}
function duration(ms){let s=Math.floor(Math.max(0,ms)/1000);const h=String(Math.floor(s/3600)).padStart(2,"0"),m=String(Math.floor(s%3600/60)).padStart(2,"0");return `${h}:${m}:${String(s%60).padStart(2,"0")}`}
function parseDuration(value){
  const parts=String(value||"").trim().split(":").map(Number);
  if(parts.some(x=>!Number.isFinite(x)||x<0))return null;
  let seconds=0;
  if(parts.length===3)seconds=parts[0]*3600+parts[1]*60+parts[2];
  else if(parts.length===2)seconds=parts[0]*60+parts[1];
  else if(parts.length===1)seconds=parts[0];
  else return null;
  return Math.round(seconds*1000);
}
function oddsProgress(n,o){return o>0?Math.max(0,n/o*100):0}
function progressLabel(n,o,noun){
  const p=oddsProgress(n,o);
  if(p>=100)return "";
  const nextPercent=(Math.floor(p/25)+1)*25;
  const nextCount=Math.ceil(o*nextPercent/100);
  const remaining=Math.max(0,nextCount-n);
  return `Noch ${fmt(remaining)} ${noun} bis ${fmt(nextPercent)} %`;
}
function setMilestone(el,n,o,noun){
  const text=progressLabel(n,o,noun);
  el.textContent=text;
  el.classList.toggle("hidden",!text);
}
function bar(el,p){
  el.style.width=`${Math.min(100,p)}%`;
  el.dataset.progress=Math.round(p);
  el.className="progress-bar "+(p>=100?"level-gold over-odds":p>=75?"level-green":p>=50?"level-yellow":p>=25?"level-orange":"level-red");
}
function encounterRateComparison(target,total,expected){
  if(total<=0){
    return {
      text:expected?`Erwartet ${Number(expected).toLocaleString("de-DE",{maximumFractionDigits:2})} % │ Aktuell –`:`Aktuell –`,
      className:"rate-neutral"
    };
  }
  const actual=target/total*100;
  const actualText=actual.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2});
  if(!expected)return {text:`Aktuell ${actualText} %`,className:"rate-neutral"};
  return {
    text:`Erwartet ${Number(expected).toLocaleString("de-DE",{maximumFractionDigits:2})} % │ Aktuell ${actualText} %`,
    className:actual>=expected?"rate-above":"rate-below"
  };
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function image(file){return new Promise((res,rej)=>{if(!file)return res(null);const r=new FileReader;r.onerror=rej;r.onload=()=>{const im=new Image;im.onerror=rej;im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.8))};im.src=r.result};r.readAsDataURL(file)})}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),1800)}
function feedback(){if(state.vibrate&&navigator.vibrate)navigator.vibrate(25);if(!state.sound)return;try{audioCtx??=new AudioContext;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=540;g.gain.setValueAtTime(.04,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.08);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.08)}catch{}}
function huntChecks(h){return h.huntType==="wild"?h.totalEncounters:h.count}
function completedChecks(i){return i.huntType==="wild"?i.totalEncounters:i.count}
function huntTypeInfo(type){return type==="wild"?{label:"Wild",icon:"🌿"}:type==="casino"?{label:"Casino",icon:"🎰"}:type==="item"?{label:"Item",icon:"🎒"}:{label:"Direct",icon:"↻"}}
function huntMedia(item,cls="hunt-mini-media"){const info=huntTypeInfo(item.huntType);return item.image?`<img class="${cls}" src="${item.image}" alt="">`:`<span class="${cls} fallback type-${item.huntType}">${info.icon}</span>`}
function versions(){return [...new Set([...state.history,...state.activeHunts].map(x=>x.version).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"))}
function renderActive(){let list=[...state.activeHunts],q=$("activeSearch").value.toLowerCase(),sort=$("activeSort").value;if(q)list=list.filter(h=>(h.name+" "+h.targetPokemon+" "+h.version).toLowerCase().includes(q));if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name,"de"));else if(sort==="count")list.sort((a,b)=>huntChecks(b)-huntChecks(a));else if(sort==="oldest")list.sort((a,b)=>a.createdAt-b.createdAt);else list.sort((a,b)=>(b.lastUpdate||b.createdAt)-(a.lastUpdate||a.createdAt));$("activeHuntsList").innerHTML=list.length?list.map(h=>{const c=huntChecks(h),p=oddsProgress(c,h.odds),active=h.id===state.activeHuntId;const info=huntTypeInfo(h.huntType);return `<button class="active-hunt-card type-${h.huntType} ${active?"selected":""}" data-open-hunt="${h.id}"><div class="active-hunt-main">${huntMedia(h)}<div><strong>${esc(h.huntType==="item"?(h.itemName||h.name):(h.targetPokemon||h.name))}</strong><small><span class="inline-type-icon">${info.icon}</span> ${info.label} │ ${esc(h.version)}</small></div><b>${fmt(c)}</b></div><div class="mini-progress"><i style="width:${Math.min(100,p)}%"></i></div><small>${p.toLocaleString("de-DE",{maximumFractionDigits:1})} % · ${duration(elapsed(h))}</small></button>`}).join(""):'<p class="empty">Noch keine aktiven Hunts.</p>';document.querySelectorAll("[data-open-hunt]").forEach(b=>b.onclick=()=>{const h=state.activeHunts.find(x=>x.id===b.dataset.openHunt);if(h){state.activeHuntId=h.id;save();render()}})}
function renderCurrent(){const h=active();$("currentHuntSection").classList.toggle("hidden",!h);if(!h)return;const wild=h.huntType==="wild",casino=h.huntType==="casino",item=h.huntType==="item";$("huntName").textContent=item?(h.itemName||h.name):h.name;$("versionLabel").textContent=h.version;$("oddsLabel").textContent=item?`${h.targetPokemon} · ${Number(h.itemChance||0).toLocaleString("de-DE",{maximumFractionDigits:2})} % Itemchance · 1:${new Intl.NumberFormat("de-DE",{maximumFractionDigits:2}).format(h.odds)}`:`Odds · 1:${new Intl.NumberFormat("de-DE",{maximumFractionDigits:2}).format(h.odds)}`;$("huntTypeKicker").textContent=item?"🎒 ITEM HUNT":wild?"🌿 WILD HUNT":casino?"🎰 CASINO HUNT":"↻ DIRECT HUNT";
$("oddsExplanation").textContent=item?`100 % entsprechen ungefähr ${fmt(Math.round(h.odds))} Fängen`:`100 % entsprechen ${fmt(Math.round(h.odds))} Versuchen`;$("heroImage").classList.toggle("hidden",!h.image);$("heroFallback").classList.toggle("hidden",!!h.image);if(h.image)$("heroImage").src=h.image;$("directStats").classList.toggle("hidden",wild);$("wildStats").classList.toggle("hidden",!wild);$("directControls").classList.toggle("hidden",wild||casino||item);$("itemControls").classList.toggle("hidden",!item);$("casinoControls").classList.toggle("hidden",!casino);$("wildControls").classList.toggle("hidden",!wild);$("countLabel").textContent=item?"GEFANGENE POKÉMON":casino?"GEPRÜFTE POKÉMON":"RESETS";$("count").textContent=fmt(h.count);$("timer").textContent=duration(elapsed(h));$("wildTimer").textContent=duration(elapsed(h));const running=!!h.runningSince;[$("pauseBtn"),$("casinoPauseBtn"),$("wildPauseBtn"),$("itemPauseBtn")].forEach(x=>x.textContent=running?"Pause":"Fortsetzen");$("timerState").textContent=$("wildTimerState").textContent=running?"Läuft":"Pausiert";$("lastUpdate").textContent=h.lastUpdate?new Date(h.lastUpdate).toLocaleString("de-DE"):"Noch kein Check";const cp=oddsProgress(h.count,h.odds);$("chance").textContent=cp.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" %";bar($("chanceProgress"),cp);setMilestone($("nextMilestone"),h.count,h.odds,item?"Fänge":casino?"Pokémon":"Resets");$("casinoBatchAmount").textContent=fmt(h.casinoBatchSize);const t=h.targetPokemon||"Ziel-Pokémon";$("targetPokemonLabel").textContent=t.toUpperCase();$("targetButtonName").textContent=$("removeTargetButtonName").textContent=t;$("totalEncounters").textContent=fmt(h.totalEncounters);$("targetEncounters").textContent=fmt(h.targetEncounters);$("wildLastUpdate").textContent=h.lastUpdate?new Date(h.lastUpdate).toLocaleString("de-DE"):"Noch keine Begegnung";$("observedRate").textContent=`${fmt(h.targetEncounters)} von ${fmt(h.totalEncounters)} Begegnungen`;
const rateInfo=encounterRateComparison(h.targetEncounters,h.totalEncounters,h.spawnRate);$("observedRateComparison").textContent=rateInfo.text;$("observedRateComparison").className=rateInfo.className;const ap=oddsProgress(h.totalEncounters,h.odds),tp=oddsProgress(h.targetEncounters,h.odds);$("areaShinyChance").textContent=ap.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" %";$("targetShinyChance").textContent=tp.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" %";bar($("areaShinyProgress"),ap);bar($("targetShinyProgress"),tp);setMilestone($("areaChanceMilestone"),h.totalEncounters,h.odds,"Begegnungen");$("targetChanceInfo").textContent=`${fmt(h.targetEncounters)} / ${fmt(Math.round(h.odds))} ${t}-Begegnungen`;setMilestone($("targetChanceMilestone"),h.targetEncounters,h.odds,`${t}-Begegnungen`)}
function historyTypeLabel(i){return i.huntType==="wild"?"Wild":i.huntType==="casino"?"Casino":i.huntType==="item"?"Item":"Direct"}
function historyImageMarkup(i,size="medium"){
  if(i?.image)return `<img class="history-detail-image ${size}" src="${i.image}" alt="${esc(i.name||"Shiny")}">`;
  const icon=i?.huntType==="wild"?"🌿":i?.huntType==="casino"?"🎰":"↻";
  return `<div class="history-detail-image placeholder ${size}" aria-hidden="true">${icon}</div>`;
}
function openHistoryDetail(id){
  const i=state.history.find(x=>x.id===id);
  if(!i)return;
  const random=i.kind==="random"||i.random===true;
  const count=i.huntType==="wild"?(i.targetEncounters??i.totalEncounters??0):(i.count??i.totalEncounters??0);
  const total=i.totalEncounters??i.count??0;
  const oddsProgress=i.odds?((count/i.odds)*100):0;
  const linked=!random?linkedRandomShinies(i):[];
  $("historyDetailContent").innerHTML=`
    <div class="history-detail-head">
      ${historyImageMarkup(i,"large")}
      <div>
        <span class="history-detail-type">${random?"Random Shiny":typeLabel(i.huntType)}</span>
        <h2>${esc(i.name||"Unbenannt")}</h2>
        <p>${esc(i.version||"Keine Version")}</p>
      </div>
    </div>
    <div class="history-detail-grid">
      <article><span>${historyCheckLabel(i)}</span><strong>${fmt(count)}</strong></article>
      ${i.huntType==="wild"?`<article><span>Gesamtbegegnungen</span><strong>${fmt(total)}</strong></article>`:""}
      <article><span>Hunt-Zeit</span><strong>${formatDuration(i.duration||0)}</strong></article>
      <article><span>Odds-Fortschritt</span><strong>${oddsProgress.toLocaleString("de-DE",{maximumFractionDigits:2})} %</strong></article>
    </div>
    ${i.parentHuntName?`<p class="history-detail-context">Gefunden bei: <strong>${esc(i.parentHuntName)}</strong></p>`:""}
    ${linked.length?`<div class="history-detail-randoms"><span>Random Shinys während dieses Hunts</span>${linked.map(x=>`<button type="button" data-open-history="${x.id}">${historyImageMarkup(x,"tiny")}<strong>${esc(x.name)}</strong></button>`).join("")}</div>`:""}
    ${i.note?`<div class="history-detail-note"><span>Notiz</span><p>${esc(i.note)}</p></div>`:""}
  `;
  $("historyDetailEdit").onclick=()=>{$("historyDetailDialog").close();openHistoryDialog(id);};
  $("historyDetailContent").querySelectorAll("[data-open-history]").forEach(b=>b.onclick=()=>openHistoryDetail(b.dataset.openHistory));
  $("historyDetailDialog").showModal();
}
function historyCheckLabel(i){return i.huntType==="wild"?"Begegnungen":i.huntType==="casino"?"geprüfte Pokémon":"Resets"}
function linkedRandomShinies(i){
  const ids=Array.isArray(i.randomShinies)?i.randomShinies:[];
  return ids.map(id=>state.history.find(x=>x.id===id)).filter(Boolean);
}
function renderHistory(){
  const q=$("historySearch").value.toLowerCase(),f=$("historyFilter").value,type=$("historyTypeFilter").value;
  const matchesType=i=>type==="all"||(type==="target"&&i.kind!=="random")||(type==="random"&&i.kind==="random")||(type==="wild"&&i.huntType==="wild"&&i.kind!=="random")||(type==="direct"&&i.huntType==="direct")||(type==="casino"&&i.huntType==="casino");
  const arr=state.history.filter(i=>(f==="all"||i.version===f)&&matchesType(i)&&(!q||(i.name+" "+i.version+" "+(i.parentHuntName||"")+" "+(i.note||"")).toLowerCase().includes(q)));
  $("historyList").innerHTML=arr.length?arr.map(i=>{
    const random=i.kind==="random",checks=completedChecks(i),progress=oddsProgress(checks,i.odds||8192);
    return `<article class="history-item ${random?"random-history":""}">
      <div class="history-media">${i.image?`<img src="${i.image}" alt="${esc(i.name)}">`:'<div class="history-fallback">✦</div>'}</div>
      <div class="history-body">
        <div class="history-title"><div><strong>${esc(i.name)}</strong><small>${esc(i.version)} │ ${historyTypeLabel(i)}</small></div><span>${random?"RANDOM SHINY":"ZIEL-SHINY"}</span></div>
        ${random?`<p class="history-context">Während ${esc(i.parentHuntName||"Wild Hunt")} │ Begegnung #${fmt(i.totalEncounters)}</p>`:""}
        <div class="history-metrics"><b>${fmt(checks)} ${historyCheckLabel(i)}</b><b>${duration(i.duration)}</b><b>${progress.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})} % der Odds</b></div>
        ${!random&&i.randomShinies?.length?(()=>{
          const finds=linkedRandomShinies(i);
          return `<div class="linked-randoms"><span>${finds.length} Random Shiny${finds.length===1?"":"s"} während dieses Hunts</span><div>${finds.map(x=>`<button type="button" data-edit-history="${x.id}">✦ ${esc(x.name)}</button>`).join("")}</div></div>`;
        })():""}
        ${i.note?`<p class="history-note">${esc(i.note)}</p>`:""}
        <button class="history-edit-btn" data-edit-history="${i.id}">Bearbeiten</button>
      </div>
    </article>`
  }).join(""):'<p class="empty">Noch keine Shinys gespeichert.</p>';
  document.querySelectorAll("[data-edit-history]").forEach(b=>b.onclick=()=>openHistoryDialog(b.dataset.editHistory));
}
function timelineEntries(filter="all"){
  const items=state.history.filter(i=>filter==="all"||i.version===filter).slice().sort((a,b)=>(a.date||0)-(b.date||0));
  const previousChecks=new Map(),previousTime=new Map();let cumulativeChecks=0,cumulativeTime=0;
  return items.map((i,index)=>{
    const key=i.huntId||i.id,currentChecks=completedChecks(i),entryTime=Math.max(0,Number(i.duration)||0);
    const checksDelta=Math.max(0,currentChecks-(previousChecks.get(key)||0));
    const timeDelta=Math.max(0,entryTime-(previousTime.get(key)||0));
    previousChecks.set(key,currentChecks);
    previousTime.set(key,Math.max(previousTime.get(key)||0,entryTime));
    cumulativeChecks+=checksDelta;
    // Die gespeicherte Fundzeit bleibt die Zeit seit Hunt-Start. Für die Gesamtzeit zählt
    // je Hunt aber nur der neue Abschnitt seit dem vorherigen Shiny, damit nichts doppelt zählt.
    cumulativeTime+=timeDelta;
    return {...i,order:index+1,cumulativeChecks,cumulativeTime,checksDelta,timeDelta};
  });
}
function openTimeline(kind){
  const filter=$("summaryVersionFilter").value,entries=timelineEntries(filter),checks=kind==="checks";
  $("timelineKicker").textContent=checks?"CHECK-HISTORIE":"ZEIT-HISTORIE";
  $("timelineTitle").textContent=checks?"Shinys nach Checks":"Shinys nach Spielzeit";
  $("timelineIntro").textContent=checks?"Fortlaufender Gesamtstand bei jedem gefundenen Shiny.":"Fortlaufende gesamte Hunt-Zeit bei jedem gefundenen Shiny.";
  $("timelineList").innerHTML=entries.length?entries.map(i=>`<article class="timeline-item">
    <div class="timeline-marker"><span>${i.order}</span></div>
    <div class="timeline-copy"><small>${i.kind==="random"?"Random Shiny":"Ziel-Shiny"} │ ${esc(i.version||"")}</small><strong>${esc(i.name)}</strong><p>${checks?`${fmt(i.cumulativeChecks)} Checks gesamt`:`${duration(i.cumulativeTime)} Gesamtzeit`}</p><em>${checks?`+${fmt(i.checksDelta)} seit dem vorherigen Shiny`:`+${duration(i.timeDelta)} seit dem vorherigen Shiny`}</em></div>
  </article>`).join(""):'<p class="empty">Noch keine Shinys gespeichert.</p>';
  $("timelineDialog").showModal();
}
function renderSummary(){
  const f=$("summaryVersionFilter").value;
  const items=state.history.filter(i=>i.huntType!=="item"&&(f==="all"||i.version===f));
  const completed=items.filter(i=>i.kind!=="random");
  const randoms=items.filter(i=>i.kind==="random");
  const totalShinys=items.length;
  const totalChecks=completed.reduce((a,i)=>a+completedChecks(i),0);
  // Random- und Ziel-Shinys desselben Hunts enthalten kumulative Fundzeiten. Für die
  // Gesamtzeit wird deshalb pro Hunt nur der höchste erreichte Zeitstand gezählt.
  const huntDurations=new Map();
  items.forEach(i=>{const key=i.huntId||i.id;huntDurations.set(key,Math.max(huntDurations.get(key)||0,Math.max(0,Number(i.duration)||0)))});
  const totalDuration=[...huntDurations.values()].reduce((a,v)=>a+v,0);
  $("totalShinys").textContent=fmt(totalShinys);$("totalItems").textContent=fmt(state.itemHistory.length);
  $("totalChecks").textContent=fmt(totalChecks);
  $("totalTime").textContent=duration(totalDuration);
  $("targetShinyTotal").textContent=fmt(completed.length);
  $("randomShinyTotal").textContent=fmt(randoms.length);
  $("activeHuntTotal").textContent=fmt(state.activeHunts.filter(i=>i.huntType!=="item"&&(f==="all"||i.version===f)).length);
  $("averageChecks").textContent=totalShinys&&totalChecks?fmt(Math.round(totalChecks/totalShinys)):"–";
  $("averageTime").textContent=totalShinys&&totalDuration?duration(Math.round(totalDuration/totalShinys)):"–";
  const fastest=items.slice().sort((a,b)=>completedChecks(a)-completedChecks(b))[0];
  const longest=items.slice().sort((a,b)=>(b.duration||0)-(a.duration||0))[0]; window.__fastestHistoryId=fastest?.id||null; window.__longestHistoryId=longest?.id||null;
  $("fastestHuntCard").dataset.historyId=fastest?.id||"";
  $("longestHuntCard").dataset.historyId=longest?.id||"";
  $("fastestHunt").textContent=fastest?`${fastest.name}${fastest.kind==="random"?" · Random Shiny":""} │ ${fmt(completedChecks(fastest))} ${historyCheckLabel(fastest)}`:"Noch kein Fund";
  $("longestHunt").textContent=longest?`${longest.name} │ ${duration(longest.duration||0)}`:"Noch kein Fund";
  $("fastestHuntImage").innerHTML=fastest?historyImageMarkup(fastest,"small"):"✦";
  $("longestHuntImage").innerHTML=longest?historyImageMarkup(longest,"small"):"✦";
  const expected=completed.reduce((a,i)=>a+(completedChecks(i)/Math.max(2,Number(i.odds)||8192)),0);
  if(totalShinys>0&&totalChecks>0){
    const perShiny=totalChecks/totalShinys;
    const expectedText=expected.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2});
    $("lifetimeRate").innerHTML=`<strong>1 Shiny je ${fmt(Math.round(perShiny))} Checks</strong><span>${fmt(totalShinys)} gefunden │ bei diesen Odds wären statistisch etwa ${expectedText} Shinys zu erwarten</span>`;
  }else $("lifetimeRate").innerHTML='<span>Noch keine Lifetime-Quote</span>';
  const lastHunt=state.activeHunts.filter(i=>i.huntType!=="item"&&(f==="all"||i.version===f)).slice().sort((a,b)=>(b.lastUpdate||b.createdAt)-(a.lastUpdate||a.createdAt))[0];
  $("lastHuntSection").classList.toggle("hidden",!lastHunt);
  window.__lastHuntId=lastHunt?.id||null;
  if(lastHunt){
    const info=huntTypeInfo(lastHunt.huntType),checks=huntChecks(lastHunt),progress=oddsProgress(checks,lastHunt.odds);
    $("lastHuntMedia").innerHTML=huntMedia(lastHunt,"last-hunt-image");
    $("lastHuntType").textContent=`${info.icon} ${info.label}`;$("lastHuntType").className=`hunt-type-pill type-${lastHunt.huntType}`;
    $("lastHuntName").textContent=lastHunt.targetPokemon||lastHunt.name;
    $("lastHuntMeta").textContent=`${lastHunt.version} │ ${duration(elapsed(lastHunt))}`;
    $("lastHuntProgress").textContent=`${fmt(checks)} ${lastHunt.huntType==="wild"?"Begegnungen":lastHunt.huntType==="casino"?"geprüfte Pokémon":"Resets"}`;
    $("lastHuntPercent").textContent=`${progress.toLocaleString("de-DE",{maximumFractionDigits:2})} %`;
    $("lastHuntProgressFill").style.width=`${Math.min(progress,100)}%`;
  }
  const opts='<option value="all">Alle Versionen</option>'+versions().map(v=>`<option>${esc(v)}</option>`).join("");
  [$("summaryVersionFilter"),$("historyFilter")].forEach(s=>{const old=s.value;s.innerHTML=opts;s.value=versions().includes(old)?old:"all"});
}

function renderItems(){const done=state.itemHistory||[],activeItems=state.activeHunts.filter(h=>h.huntType==="item");const caught=done.reduce((a,i)=>a+(i.count||0),0),time=done.reduce((a,i)=>a+(i.duration||0),0);$("itemFoundTotal").textContent=fmt(done.length);$("itemCaughtTotal").textContent=fmt(caught);$("itemTimeTotal").textContent=duration(time);$("itemAverageCaught").textContent=done.length?(caught/done.length).toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1}):"–";$("activeItemHuntsList").innerHTML=activeItems.length?activeItems.map(h=>{const p=oddsProgress(h.count,h.odds);return `<button class="active-hunt-card type-item" data-open-item="${h.id}"><div class="active-hunt-main">${huntMedia(h)}<div><strong>${esc(h.itemName||h.name)}</strong><small>🎒 ${esc(h.targetPokemon)} │ ${Number(h.itemChance||0).toLocaleString("de-DE",{maximumFractionDigits:2})} %</small></div><b>${fmt(h.count)}</b></div><div class="mini-progress"><i style="width:${Math.min(100,p)}%"></i></div><small>${p.toLocaleString("de-DE",{maximumFractionDigits:1})} % · ${duration(elapsed(h))}</small></button>`}).join(""):'<p class="empty">Noch keine aktiven Item-Hunts.</p>';document.querySelectorAll("[data-open-item]").forEach(b=>b.onclick=()=>{state.activeHuntId=b.dataset.openItem;save();showView("home");render()});$("itemHistoryList").innerHTML=done.length?done.map(i=>`<article class="history-entry item-history-entry"><div class="history-entry-head">${historyImageMarkup({image:i.image,name:i.itemName},"small")}<div><strong>🎒 ${esc(i.itemName)}</strong><small>${esc(i.pokemon)} │ ${esc(i.version)}</small></div><span>ITEM</span></div><div class="history-metrics"><b>${fmt(i.count)} Fänge</b><b>${duration(i.duration)}</b><b>${oddsProgress(i.count,i.odds).toLocaleString("de-DE",{maximumFractionDigits:2})} % der Odds</b></div>${i.note?`<p class="history-note">${esc(i.note)}</p>`:""}</article>`).join(""):'<p class="empty">Noch keine Items gefunden.</p>';}
let currentView="stats";
function refreshSettingsView(){
  $("soundToggle").checked=state.sound;
  $("vibrateToggle").checked=state.vibrate;
  $("lastBackupLabel").textContent=state.lastBackupAt?`Letztes Backup: ${new Date(state.lastBackupAt).toLocaleString("de-DE")}`:"Noch kein Backup erstellt";
}
function showView(view,scrollToTop=true){
  const allowed=["home","history","stats","items","settings"];
  currentView=allowed.includes(view)?view:"stats";
  const map={home:"homeView",history:"historyView",stats:"statsView",items:"itemsView",settings:"settingsView"};
  Object.entries(map).forEach(([key,id])=>$(id).classList.toggle("hidden",currentView!==key));
  [["statsTabBtn","stats"],["homeTabBtn","home"],["historyTabBtn","history"],["settingsTabBtn","settings"]].forEach(([id,key])=>$(id).classList.toggle("active",currentView===key));
  if(currentView==="history")renderHistory();
  if(currentView==="stats")renderSummary();if(currentView==="items")renderItems();
  if(currentView==="settings")refreshSettingsView();
  if(scrollToTop)window.scrollTo({top:0,behavior:"smooth"});
}
function render(){renderProfileUI();
  const scrollY=window.scrollY;
  renderSummary();renderActive();renderCurrent();renderHistory();renderItems();showView(currentView,false);
  requestAnimationFrame(()=>window.scrollTo({top:scrollY,left:0,behavior:"auto"}));
}
function mutate(fn,msg,{autoStart=false}={}){const h=active();if(!h)return;if(autoStart&&!h.runningSince)start(h);fn(h);h.lastUpdate=now();save();feedback();if(msg)toast(msg);render()}
function toggle(){mutate(h=>h.runningSince?pause(h):start(h))}

document.querySelectorAll("[data-item-inc]").forEach(b=>b.onclick=()=>{const delta=Number(b.dataset.itemInc);mutate(h=>{if(h.huntType==="item")h.count=Math.max(0,h.count+delta)},null,{autoStart:delta>0})});$("itemPauseBtn").onclick=toggle;
document.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>{const delta=Number(b.dataset.inc);mutate(h=>h.count=Math.max(0,h.count+delta),null,{autoStart:delta>0})});$("casinoBatchBtn").onclick=()=>mutate(h=>h.count+=h.casinoBatchSize,null,{autoStart:true});[$("pauseBtn"),$("casinoPauseBtn"),$("wildPauseBtn"),$("itemPauseBtn")].forEach(b=>b.onclick=toggle);$("addTargetBtn").onclick=()=>mutate(h=>{h.totalEncounters++;h.targetEncounters++},null,{autoStart:true});$("addOtherBtn").onclick=()=>mutate(h=>h.totalEncounters++,null,{autoStart:true});$("removeTargetBtn").onclick=()=>mutate(h=>{if(h.targetEncounters>0){h.targetEncounters--;h.totalEncounters=Math.max(h.targetEncounters,h.totalEncounters-1)}});$("removeOtherBtn").onclick=()=>mutate(h=>{if(h.totalEncounters>h.targetEncounters)h.totalEncounters--});

function finishItem(){const h=active();if(!h||h.huntType!=="item")return;const snap=huntSnapshot(h);state.itemHistory.unshift({id:uid(),huntId:h.id,itemName:h.itemName||h.name,pokemon:h.targetPokemon,version:h.version,image:h.image,note:h.note,count:snap.checks,duration:snap.duration,odds:h.odds,itemChance:h.itemChance,date:now()});state.activeHunts=state.activeHunts.filter(x=>x.id!==h.id);state.activeHuntId=state.activeHunts[0]?.id||null;save();feedback();toast("Item gespeichert und Hunt abgeschlossen");render();showView("items");}
$("itemFoundBtn").onclick=finishItem;
function finish(random=false){const h=active();if(!h)return;const snap=huntSnapshot(h);const item={id:uid(),huntId:h.id,name:random?$("randomShinyName").value.trim():h.targetPokemon||h.name,version:h.version,image:random?pendingRandomImage:h.image,note:random?$("randomShinyNote").value.trim():h.note,huntType:h.huntType,kind:random?"random":"target",parentHuntName:h.name,count:h.huntType==="wild"?h.count:snap.checks,totalEncounters:h.totalEncounters,targetEncounters:h.targetEncounters,duration:snap.duration,odds:h.odds,date:now()};if(random){if(!item.name)return alert("Bitte Pokémon-Namen eingeben.");state.history.unshift(item);h.randomShinyIds.push(item.id);h.runningSince=now();save();$("randomShinyDialog").close();toast("Zufallsfund gespeichert – Hunt läuft weiter")}else{item.randomShinies=state.history.filter(x=>h.randomShinyIds.includes(x.id)).map(x=>x.id);state.history.unshift(item);state.activeHunts=state.activeHunts.filter(x=>x.id!==h.id);state.activeHuntId=state.activeHunts[0]?.id||null;save();toast("Shiny gespeichert und Hunt abgeschlossen")}feedback();render()}
$("foundBtn").onclick=$("casinoFoundBtn").onclick=$("targetFoundBtn").onclick=()=>finish(false);$("randomFoundBtn").onclick=()=>{$("randomShinyName").value="";$("randomShinyNote").value="";pendingRandomImage=null;$("randomShinyDialog").showModal()};$("randomShinyImageInput").onchange=async e=>pendingRandomImage=await image(e.target.files[0]);$("saveRandomShinyBtn").onclick=e=>{e.preventDefault();finish(true)};
function openHuntDialog(id=null){editingHuntId=id;const h=id?state.activeHunts.find(x=>x.id===id):createHunt();$("huntDialogTitle").textContent=id?"Hunt bearbeiten":"Neuer Hunt";$("huntNameInput").value=h.name;$("huntTypeSelect").value=h.huntType;$("targetPokemonInput").value=h.targetPokemon;$("casinoBatchInput").value=h.casinoBatchSize;$("spawnRateInput").value=h.spawnRate||"";$("itemNameInput").value=h.itemName||"";$("itemChanceInput").value=h.itemChance||"";$("versionInput").value=h.version;$("oddsInput").value=h.odds;$("huntNoteInput").value=h.note||"";pendingHuntImage=h.image;$("casinoBatchWrap").classList.toggle("hidden",h.huntType!=="casino");$("spawnRateWrap").classList.toggle("hidden",h.huntType!=="wild");$("itemNameWrap").classList.toggle("hidden",h.huntType!=="item");$("itemChanceWrap").classList.toggle("hidden",h.huntType!=="item");$("oddsInputWrap").classList.toggle("hidden",h.huntType==="item");$("huntDialog").showModal()}
$("newHuntBtn").onclick=()=>openHuntDialog();$("editHuntBtn").onclick=()=>openHuntDialog(state.activeHuntId);$("huntTypeSelect").onchange=e=>{
  $("casinoBatchWrap").classList.toggle("hidden",e.target.value!=="casino");
  $("spawnRateWrap").classList.toggle("hidden",e.target.value!=="wild");$("itemNameWrap").classList.toggle("hidden",e.target.value!=="item");$("itemChanceWrap").classList.toggle("hidden",e.target.value!=="item");$("oddsInputWrap").classList.toggle("hidden",e.target.value==="item");
};$("huntImageInput").onchange=async e=>pendingHuntImage=await image(e.target.files[0]);$("saveHuntBtn").onclick=e=>{e.preventDefault();const vals={name:$("huntNameInput").value.trim()||"Mein Shiny Hunt",huntType:$("huntTypeSelect").value,targetPokemon:$("targetPokemonInput").value.trim()||"Ziel-Pokémon",casinoBatchSize:Number($("casinoBatchInput").value)||10,spawnRate:$("spawnRateInput").value?Number($("spawnRateInput").value):null,itemName:$("itemNameInput").value.trim(),itemChance:$("itemChanceInput").value?Number($("itemChanceInput").value):null,version:$("versionInput").value.trim()||"Pokémon-Version",odds:Number($("oddsInput").value),note:$("huntNoteInput").value.trim(),image:pendingHuntImage};if(vals.huntType==="item"){if(!vals.itemName)return alert("Bitte das gesuchte Item eingeben.");if(!Number.isFinite(vals.itemChance)||vals.itemChance<=0||vals.itemChance>100)return alert("Die Itemchance muss zwischen 0,01 % und 100 % liegen.");vals.odds=100/vals.itemChance;vals.name=vals.name||`${vals.itemName} Hunt`;}else if(!Number.isFinite(vals.odds)||vals.odds<2)return alert("Bitte gültige Odds eingeben.");
if(vals.huntType==="wild"&&vals.spawnRate!==null&&(!Number.isFinite(vals.spawnRate)||vals.spawnRate<=0||vals.spawnRate>100))return alert("Die Begegnungsquote muss zwischen 0,01 % und 100 % liegen.");if(editingHuntId){Object.assign(state.activeHunts.find(x=>x.id===editingHuntId),vals)}else{const h=createHunt(vals);state.activeHunts.push(h);start(h)}save();$("huntDialog").close();render()};
$("deleteActiveHuntBtn").onclick=()=>{const h=active();if(h&&confirm(`Hunt „${h.name}“ wirklich löschen?`)){state.activeHunts=state.activeHunts.filter(x=>x.id!==h.id);state.activeHuntId=state.activeHunts[0]?.id||null;save();render()}};
function openHistoryDialog(id){
  const i=state.history.find(x=>x.id===id);if(!i)return;
  editingHistoryId=id;pendingHistoryImage=i.image||null;
  $("historyNameInput").value=i.name||"";$("historyParentHuntInput").value=i.parentHuntName||i.name||"";$("historyVersionInput").value=i.version||"";$("historyOddsInput").value=i.odds||8192;
  $("historyCountInput").value=i.count||0;$("historyTotalInput").value=i.totalEncounters||0;$("historyTargetInput").value=i.targetEncounters||0;
  $("historyDurationInput").value=duration(i.duration||0);$("historyNoteInput").value=i.note||"";$("historyRemoveImage").checked=false;$("historyImageInput").value="";
  const wild=i.huntType==="wild";$("historyParentHuntWrap").classList.toggle("hidden",!wild);$("historyCountWrap").classList.toggle("hidden",wild);$("historyTotalWrap").classList.toggle("hidden",!wild);$("historyTargetWrap").classList.toggle("hidden",!wild||i.kind==="random");
  $("historyEditDialog").showModal();
}
$("historyImageInput").onchange=async e=>{const next=await image(e.target.files[0]);if(next)pendingHistoryImage=next};
$("saveHistoryBtn").onclick=e=>{
  e.preventDefault();const i=state.history.find(x=>x.id===editingHistoryId);if(!i)return;
  const odds=Number($("historyOddsInput").value),ms=parseDuration($("historyDurationInput").value);
  if(!Number.isFinite(odds)||odds<2)return alert("Bitte gültige Odds eingeben.");if(ms===null)return alert("Bitte die Spielzeit als HH:MM:SS eingeben.");
  i.name=$("historyNameInput").value.trim()||i.name;
  const linkedHuntName=$("historyParentHuntInput").value.trim();
  if(i.huntType==="wild"&&linkedHuntName){
    state.history.filter(x=>x.huntId===i.huntId).forEach(x=>x.parentHuntName=linkedHuntName);
    i.parentHuntName=linkedHuntName;
  }
  i.version=$("historyVersionInput").value.trim()||i.version;i.odds=odds;i.duration=ms;i.note=$("historyNoteInput").value.trim();
  if(i.huntType==="wild"){i.totalEncounters=Math.max(0,Number($("historyTotalInput").value)||0);if(i.kind!=="random")i.targetEncounters=Math.min(i.totalEncounters,Math.max(0,Number($("historyTargetInput").value)||0));}
  else i.count=Math.max(0,Number($("historyCountInput").value)||0);
  i.image=$("historyRemoveImage").checked?null:pendingHistoryImage;save();$("historyEditDialog").close();render();toast("Historieneintrag aktualisiert");
};
$("deleteHistoryBtn").onclick=()=>{
  const i=state.history.find(x=>x.id===editingHistoryId);if(!i||!confirm(`„${i.name}“ wirklich aus der Historie löschen?`))return;
  state.history=state.history.filter(x=>x.id!==i.id);state.activeHunts.forEach(h=>h.randomShinyIds=(h.randomShinyIds||[]).filter(id=>id!==i.id));state.history.forEach(x=>{if(Array.isArray(x.randomShinies))x.randomShinies=x.randomShinies.filter(id=>id!==i.id)});
  save();$("historyEditDialog").close();render();toast("Historieneintrag gelöscht");
};
$("settingsBtn").onclick=()=>showView("settings");
$("saveAppSettingsBtn").onclick=()=>{state.sound=$("soundToggle").checked;state.vibrate=$("vibrateToggle").checked;save();toast("Einstellungen gespeichert")};
$("exportBackupBtn").onclick=()=>{state.activeHunts.forEach(pause);state.lastBackupAt=now();save();const blob=new Blob([JSON.stringify({format:"ShinyHuntTrackerBackup",version:1,createdAt:now(),data:state},null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`ShinyTracker_Backup_${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);$("lastBackupLabel").textContent=`Letztes Backup: ${new Date(state.lastBackupAt).toLocaleString("de-DE")}`;toast("Backup erstellt")};
$("importBackupInput").onchange=async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(obj.format!=="ShinyHuntTrackerBackup"||!obj.data)throw 0;if(!confirm("Bestehende App-Daten durch dieses Backup ersetzen?"))return;state={...defaultState,...obj.data,itemHistory:Array.isArray(obj.data.itemHistory)?obj.data.itemHistory:[]};state.activeHunts.forEach(pause);save();render();showView("settings");toast("Backup wiederhergestellt")}catch{alert("Diese Datei ist kein gültiges Shiny-Tracker-Backup.")}};
$("resetAllDataBtn").onclick=()=>{if(confirm("Wirklich alle Hunts, Bilder und Statistiken löschen?")&&confirm("Endgültig löschen? Dieser Schritt kann nicht rückgängig gemacht werden.")){localStorage.removeItem(STORAGE_KEY);state=structuredClone(defaultState);save();render();showView("settings")}};
function openFilteredHistory(type="all"){
  $("historyTypeFilter").value=type;
  showView("history");
}
$("openHistoryFromSummary").onclick=()=>openFilteredHistory("all");
$("openTargetShinys").onclick=()=>openFilteredHistory("target");
$("openRandomShinys").onclick=()=>openFilteredHistory("random");
$("openActiveHunts").onclick=()=>showView("home");
$("openItemsFromSummary").onclick=()=>showView("items");$("itemsBackBtn").onclick=()=>showView("stats");$("newItemHuntBtn").onclick=()=>{openHuntDialog();$("huntTypeSelect").value="item";$("huntTypeSelect").dispatchEvent(new Event("change"));$("huntNameInput").value="Item Hunt";};

function openRecordCard(card){
  const id=card?.dataset?.historyId;
  if(!id){toast("Noch kein Historieneintrag vorhanden");return;}
  const entry=state.history.find(item=>item.id===id);
  if(!entry){toast("Der Historieneintrag wurde nicht gefunden");return;}
  openHistoryDetail(entry.id);
}
$("fastestHuntCard").onclick=()=>openRecordCard($("fastestHuntCard"));
$("longestHuntCard").onclick=()=>openRecordCard($("longestHuntCard"));
function openLastHuntFromDashboard(){const h=state.activeHunts.find(x=>x.id===window.__lastHuntId);if(!h)return;state.activeHuntId=h.id;start(h);showView("home");render()}
$("openLastHunt").onclick=openLastHuntFromDashboard;$("resumeLastHunt").onclick=openLastHuntFromDashboard;
$("openChecksTimeline").onclick=()=>openTimeline("checks");
$("openTimeTimeline").onclick=()=>openTimeline("time");
$("closeTimelineBtn").onclick=()=>$("timelineDialog").close();
$("historyTabBtn").onclick=()=>showView("history");
$("homeTabBtn").onclick=()=>showView("home");
$("statsTabBtn").onclick=()=>showView("stats");
$("settingsTabBtn").onclick=()=>showView("settings");
$("historyBackBtn").onclick=()=>showView("stats");
[$("activeSearch"),$("historySearch")].forEach(x=>x.oninput=render);[$("activeSort"),$("summaryVersionFilter"),$("historyFilter"),$("historyTypeFilter")].forEach(x=>x.onchange=render);setInterval(()=>{if(active()?.runningSince){renderCurrent();renderActive()}},1000);

function bindProfileControls(){
  const profileButton=$("profileButton");
  const quickAdd=$("profileQuickAdd");
  const manage=$("settingsManagePlayers");
  if(profileButton)profileButton.onclick=()=>{renderProfileUI();$("profileDialog").showModal();};
  if(quickAdd)quickAdd.onclick=()=>openProfileEditor();
  if(manage)manage.onclick=()=>{renderProfileUI();$("profileDialog").showModal();};
}

loadProfilesMeta();
migrateLegacyState();
const initialProfileState=loadProfileState(activeProfileId);
if(initialProfileState)state=normalizeState(initialProfileState);else state=normalizeState(state);
renderProfileUI();
bindProfileControls();

$("addProfileButton").onclick=()=>openProfileEditor();
$("profileEditorForm").onsubmit=e=>{
  e.preventDefault();
  const name=$("profileNameInput").value.trim();
  if(!name)return;
  const emoji=$("profileEmojiInput").value.trim()||name.slice(0,1).toUpperCase();
  if(editingProfileId){
    const p=profilesMeta.find(x=>x.id===editingProfileId);
    if(p){p.name=name;p.emoji=emoji}
  }else{
    const p={id:makeId("profile"),name,emoji,createdAt:Date.now()};
    saveCurrentProfileState();
    profilesMeta.push(p);
    activeProfileId=p.id;
    state=cloneDefaultState();
    localStorage.setItem(profileStateKey(p.id),JSON.stringify(state));
  }
  saveProfilesMeta();
  $("profileEditorDialog").close();
  renderProfileUI();
  render();
  requestAnimationFrame(()=>{if(!$("profileDialog").open)$("profileDialog").showModal()});
};
$("profileEditorDialog").addEventListener("close",()=>{editingProfileId=null});

// Safari/PWA: laufende Timer und aktuelle Checks zuverlässig sichern.
addEventListener("pagehide",saveCurrentProfileState);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveCurrentProfileState()});
setInterval(()=>{if(active()?.runningSince)saveCurrentProfileState()},10000);

showView("stats");
render();if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
