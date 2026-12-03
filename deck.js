(()=>{
const builtins=[
{id:"red-dragon",name:"紅蓮の小竜",cost:2,power:2000,color:"fire",kind:"クリーチャー"},
{id:"fire-warrior",name:"火炎の戦士",cost:3,power:3000,color:"fire",kind:"クリーチャー"},
{id:"roaring-dragon",name:"轟きのドラゴン",cost:5,power:6000,color:"fire",kind:"クリーチャー",wBreaker:true},
{id:"swift-soldier",name:"疾風の突撃兵",cost:3,power:3000,color:"fire",kind:"クリーチャー",speedAttacker:true},
{id:"sanctuary-beast",name:"聖域の守護獣",cost:4,power:4000,color:"light",kind:"クリーチャー",sTrigger:true},
{id:"blue-guide",name:"蒼波の案内人",cost:2,power:2000,color:"water",kind:"クリーチャー"},
{id:"forest-bud",name:"森の芽吹き手",cost:2,power:1000,color:"nature",kind:"クリーチャー"},
{id:"light-guardian",name:"光盾の守り手",cost:3,power:3000,color:"light",kind:"ブロッカー"},
{id:"night-hunter",name:"宵闇の狩人",cost:4,power:4000,color:"dark",kind:"クリーチャー"},
{id:"small-flame",name:"小さな火種",cost:1,power:1000,color:"fire",kind:"クリーチャー"},
{id:"light-rescue",name:"光の救援",cost:3,power:0,color:"light",kind:"呪文",sTrigger:true,effect:"カードを1枚引く"}
];
const key="dm-ai-deck-data-v1";
const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{customCards:[],decks:[],selectedDeckId:"starter"}}catch(e){return {customCards:[],decks:[],selectedDeckId:"starter"}}};
let data=read();
const starter=()=>[...builtins.slice(0,9),builtins[10]].flatMap(c=>Array(4).fill(c.id));
if(!data.decks.length)data.decks=[{id:"starter",name:"はじめてのデッキ",cardIds:starter()}];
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
document.getElementById("addCustomCard").onclick=()=>{
 const name=document.getElementById("newCardName").value.trim(),cost=Number(document.getElementById("newCardCost").value),power=Number(document.getElementById("newCardPower").value),color=document.getElementById("newCardColor").value,kind=document.getElementById("newCardKind").value;
 if(!name){alert("カード名を入力してね。");return}
 if(!Number.isInteger(cost)||cost<0||cost>10||!Number.isInteger(power)||power<0||power>99999){alert("コスト・パワーを確認してね。");return}
 data.customCards.push({id:"custom-"+Date.now(),name,cost,power,color,kind,...(kind==="呪文"?{effect:"カードを1枚引く"}:{})});
 save();document.getElementById("newCardName").value="";renderEditor();
};
save();
window.DMDeck={getCardPool:pool,buildSelectedDeck:build,getSelectedDeck:selected};
})();