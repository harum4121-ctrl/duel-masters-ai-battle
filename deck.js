(()=>{
const builtins=[{id:"bolshack-dragon",name:"ボルシャック・ドラゴン",race:"アーマード・ドラゴン",cost:6,power:6000,color:"fire",kind:"クリーチャー",wBreaker:true,attackGraveFirePower:1000},{id:"blaze-claw",name:"凶戦士ブレイズ・クロー",race:"ドラゴノイド",cost:1,power:1000,color:"fire",kind:"クリーチャー",mustAttack:true},
{id:"kokko-lupia",name:"コッコ・ルピア",race:"ファイアー・バード",cost:3,power:1000,color:"fire",kind:"クリーチャー",dragonCostReduction:2},{id:"yuai-no-tenbin",name:"友愛の天秤",cost:2,color:"fire",kind:"呪文",sTrigger:true,discardDraw2:true,destroyPowerLimit:2000},{id:"bolshack-ballista-dragon",name:"ボルシャック・バリスタ・ドラゴン",race:"アーマード・ドラゴン",cost:5,power:5000,color:"fire",kind:"クリーチャー",sTrigger:true,speedAttacker:true,destroyCostLimit:4},
{id:"super-ryu-king-bolshack",name:"超竜キング・ボルシャック",race:"アーマード・ドラゴン",cost:7,power:13000,color:"fire",kind:"進化クリーチャー",evolution:true,evolutionColor:"fire",gZeroBolshackDragon:true,tBreaker:true,powerAttackerPerFireGrave:1000},
{id:"bolshack-fire",name:"ボルシャック・ファイアー",cost:7,color:"fire",kind:"呪文",sTrigger:true,attackChanceBolshack:true,powerBoostPerFireGrave:1000},
{id:"bolshack-galawald",name:"ボルシャック・ガラワルド",race:"アーマード・ドラゴン",cost:8,power:9000,color:"fire",kind:"クリーチャー",speedAttacker:true,wBreaker:true,galawald:true},
{id:"boryu-no-kakusei",name:"暴龍の覚醒",race:"オリジナル",cost:3,color:"fire",kind:"呪文",effect:"自分のシールドを1枚手札に加える。ただし、そのS・トリガーは使えない。その後、自分のクリーチャーを好きな数破壊してもよい。そうして3体以上破壊した場合、手札からドラゴンを持つクリーチャーをコストを支払わずに出してもよい。",boryuAwakening:true},
{id:"kirimomi-yama-arashi",name:"キリモミ・ヤマアラシ",cost:1,color:"fire",kind:"呪文",kirimomiYamaArashi:true}];
const key="dm-ai-deck-data-v2";
const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{customCards:[],decks:[],selectedDeckId:"starter"}}catch(e){return {customCards:[],decks:[],selectedDeckId:"starter"}}};
let data=read();
const starter=()=>builtins.flatMap(c=>Array(4).fill(c.id));
if(!data.decks.length)data.decks=[{id:"starter",name:"はじめてのデッキ",cardIds:starter()}];
const validIds=new Set([...builtins,...data.customCards].map(c=>c.id));
data.decks.forEach(d=>{
 const kept=[],used={};
 (Array.isArray(d.cardIds)?d.cardIds:[]).forEach(id=>{
  if(validIds.has(id)&&(used[id]||0)<4&&kept.length<40){kept.push(id);used[id]=(used[id]||0)+1}
 });
 starter().forEach(id=>{
  if(kept.length<40&&(used[id]||0)<4){kept.push(id);used[id]=(used[id]||0)+1}
 });
 d.cardIds=kept;
});
if(!data.decks.some(d=>d.id===data.selectedDeckId))data.selectedDeckId=data.decks[0].id;
const save=()=>localStorage.setItem(key,JSON.stringify(data));
const pool=()=>[...builtins,...data.customCards];
const selected=()=>data.decks.find(d=>d.id===data.selectedDeckId)||data.decks[0];
const counts=deck=>deck.cardIds.reduce((o,id)=>(o[id]=(o[id]||0)+1,o),{});
const total=deck=>deck.cardIds.length;
const card=id=>pool().find(c=>c.id===id);
const build=()=>{const d=selected();return shuffle(d.cardIds.map(id=>({...card(id),id:Math.random().toString(36).slice(2),tapped:false,summoned:true})).filter(c=>c.name))};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function go(screen){document.getElementById("titleScreen").hidden=true;document.getElementById("gameScreen").hidden=true;document.getElementById("deckSelectScreen").hidden=true;document.getElementById("deckEditorScreen").hidden=true;document.getElementById(screen).hidden=false}
function title(){go("titleScreen")}
function deckSelect(){renderDeckSelect();go("deckSelectScreen")}
function deckEditor(){renderEditor();go("deckEditorScreen")}
function renderDeckSelect(){
 const host=document.getElementById("deckList");host.innerHTML="";
 data.decks.forEach(d=>{const b=document.createElement("button");b.className="deckChoice"+(d.id===data.selectedDeckId?" chosen":"");b.innerHTML="<strong></strong><span></span>";b.querySelector("strong").textContent=d.name;b.querySelector("span").textContent=total(d)+" / 40枚"+(d.id===data.selectedDeckId?" ・選択中":"");b.onclick=()=>{data.selectedDeckId=d.id;save();renderDeckSelect()};host.append(b)});
 document.getElementById("selectedDeckName").textContent=selected().name;
}
function renderEditor(){
 const d=selected(),n=counts(d),host=document.getElementById("deckCards");host.innerHTML="";
 pool().forEach(c=>{const count=n[c.id]||0;const row=document.createElement("div");row.className="deckCardRow";row.innerHTML='<div class="deckCardInfo"><b></b><small></small></div><div class="deckCardControls"><button class="minus">−</button><strong></strong><button class="plus">＋</button></div>';row.querySelector("b").textContent=c.name;row.querySelector("small").textContent=c.color+" / "+c.kind+" / コスト"+c.cost+(c.power?" / "+c.power+" POWER":"");row.querySelector("strong").textContent=count;row.querySelector(".minus").disabled=count===0;row.querySelector(".plus").disabled=count>=4||total(d)>=40;row.querySelector(".minus").onclick=()=>{const i=d.cardIds.indexOf(c.id);if(i>=0)d.cardIds.splice(i,1);save();renderEditor()};row.querySelector(".plus").onclick=()=>{if(count<4&&total(d)<40)d.cardIds.push(c.id);save();renderEditor()};host.append(row)});
 document.getElementById("deckEditorName").textContent=d.name;
 document.getElementById("deckTotal").textContent=total(d)+" / 40枚";
 document.getElementById("deckValidation").textContent=total(d)===40?"デッキ完成！":"あと"+(40-total(d))+"枚追加してください";
 document.getElementById("deckValidation").className=total(d)===40?"valid":"";
}
document.getElementById("openDeckSelect").onclick=deckSelect;
document.getElementById("openDeckEditor").onclick=deckEditor;
document.getElementById("deckSelectBack").onclick=title;
document.getElementById("deckEditorBack").onclick=deckSelect;
document.getElementById("editDeckFromSelect").onclick=deckEditor;
document.getElementById("addDeck").onclick=()=>{const name="デッキ"+(data.decks.length+1);const d={id:"deck-"+Date.now(),name,cardIds:[...selected().cardIds]};data.decks.push(d);data.selectedDeckId=d.id;save();renderDeckSelect()};
document.getElementById("startSelectedDeck").onclick=()=>{if(total(selected())!==40){alert("デッキを40枚にしてね。");return}go("gameScreen");window.startGame("cpu")};
save();
window.DMDeck={getCardPool:pool,buildSelectedDeck:build,getSelectedDeck:selected};
})();