const $=id=>document.getElementById(id);
const templates=[
 {name:"紅蓮の小竜",cost:2,power:2000,color:"fire",kind:"クリーチャー"},
 {name:"火炎の戦士",cost:3,power:3000,color:"fire",kind:"クリーチャー"},
 {name:"轟きのドラゴン",cost:5,power:6000,color:"fire",kind:"クリーチャー"},
 {name:"蒼波の案内人",cost:2,power:2000,color:"water",kind:"クリーチャー"},
 {name:"森の芽吹き手",cost:2,power:1000,color:"nature",kind:"クリーチャー"},
 {name:"光盾の守り手",cost:3,power:3000,color:"light",kind:"ブロッカー"},
 {name:"宵闇の狩人",cost:4,power:4000,color:"dark",kind:"クリーチャー"},
 {name:"小さな火種",cost:1,power:1000,color:"fire",kind:"クリーチャー"}
];
const cloneCard=t=>({...t,id:Math.random().toString(36).slice(2),tapped:false,summoned:true});
const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let S,selected=null;
function newGame(){
 const deck=()=>shuffle(Array.from({length:40},(_,i)=>cloneCard(templates[i%templates.length])));
 S={turn:1,player:"you",myDeck:deck(),cpuDeck:deck(),hand:[],myMana:[],cpuMana:[],myField:[],cpuField:[],myShields:[],cpuShields:[],grave:[],drawn:false,charged:false,winner:null};
 for(let i=0;i<5;i++){S.hand.push(S.myDeck.pop());S.myShields.push(S.myDeck.pop());S.cpuShields.push(S.cpuDeck.pop())}
 for(let i=0;i<5;i++)S.cpuDeck.pop();
 selected=null;message("対戦開始！カードを1枚引いて、マナチャージをしよう。");render()
}
function message(t){$("message").textContent=t}
function cardMarkup(c,field=false){return '<div class="card '+c.color+(field&&c.tapped?' tapped':'')+(!field&&selected===c.id?' selected':'')+'" data-id="'+c.id+'"><span class="cost">'+c.cost+'</span><strong>'+c.name+'</strong><span>'+c.kind+'</span><span class="power">'+c.power+' POWER</span></div>'}
function manaMarkup(mana){return mana.map(c=>'<i class="manaOrb '+(c.tapped?'manaTapped':'')+'" title="'+c.name+(c.tapped?'（タップ中）':'（アンタップ）')+'"></i>').join('')||'<span class="empty">まだマナはありません</span>'}
function render(){
 $("turnLabel").textContent=S.winner?(S.winner==="you"?"あなたの勝利！":"CPUの勝利"):S.player==="you"?"あなたのターン":"CPUのターン";
 $("turnNumber").textContent="TURN "+S.turn;
 $("hand").innerHTML=S.hand.map(c=>cardMarkup(c)).join("")||'<span class="empty">手札がありません</span>';
 $("myField").innerHTML=S.myField.map(c=>cardMarkup(c,true)).join("")||'<span class="empty">クリーチャーはいません</span>';
 $("cpuField").innerHTML=S.cpuField.map(c=>cardMarkup(c,true)).join("")||'<span class="empty">クリーチャーはいません</span>';
 $("myShields").innerHTML=S.myShields.map(()=>'<i class="shield"></i>').join("");
 $("cpuShields").innerHTML=S.cpuShields.map(()=>'<i class="shield"></i>').join("");
 $("myDeck").textContent=S.myDeck.length;$("cpuDeck").textContent=S.cpuDeck.length;
 $("myShieldsCount").textContent=S.myShields.length;$("cpuShieldsCount").textContent=S.cpuShields.length;
 $("graveCount").textContent=S.grave.length;$("handCount").textContent=S.hand.length+"枚";
 const myReady=S.myMana.filter(c=>!c.tapped).length;
 const cpuReady=S.cpuMana.filter(c=>!c.tapped).length;
 $("manaCount").textContent=myReady+" / "+S.myMana.length;
 $("manaCards").innerHTML=manaMarkup(S.myMana);
 $("cpuManaCount").textContent=cpuReady+" / "+S.cpuMana.length;
 $("cpuManaCards").innerHTML=manaMarkup(S.cpuMana);
 $("draw").disabled=S.player!=="you"||S.drawn||!!S.winner;
 $("endTurn").disabled=S.player!=="you"||!!S.winner;
 renderSelection()
}
function renderSelection(){
 const p=$("selectedPanel"),c=S.hand.find(x=>x.id===selected);
 if(!c){p.textContent="手札のカードを選ぶと、ここに操作が表示されるよ。";return}
 p.innerHTML='<b>'+c.name+'</b>　コスト '+c.cost+'　パワー '+c.power+'<br><button class="action good" id="summon">召喚する</button><button class="action" id="charge">マナに置く</button>';
 $("summon").onclick=()=>summon(c.id);$("charge").onclick=()=>charge(c.id)
}
function draw(){
 if(!S.myDeck.length){S.winner="cpu";message("山札がなくなったためCPUの勝利！");render();return}
 S.hand.push(S.myDeck.pop());S.drawn=true;
 message("カードを引いたよ。マナチャージは各ターン1回まで。");render()
}
function charge(id){
 if(S.player!=="you"||S.winner)return;
 if(S.charged){message("マナチャージは1ターンに1回までだよ。");return}
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;
 if(S.myMana.length>=10){message("マナは最大10枚までだよ。");return}
 const card=S.hand.splice(i,1)[0];card.tapped=false;S.myMana.push(card);S.charged=true;selected=null;
 message("マナチャージしたよ！このターンのマナチャージは完了。");render()
}
function tapMana(mana,cost){const ready=mana.filter(c=>!c.tapped);if(ready.length<cost)return false;ready.slice(0,cost).forEach(c=>c.tapped=true);return true}
function summon(id){
 if(S.player!=="you"||S.winner)return;
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;const c=S.hand[i];
 if(S.myMana.filter(m=>!m.tapped).length<c.cost){message("使えるマナが足りないよ。マナをアンタップしてから召喚しよう。");return}
 if(S.myField.length>=7){message("バトルゾーンがいっぱいだよ。");return}
 tapMana(S.myMana,c.cost);S.hand.splice(i,1);c.summoned=true;c.tapped=false;S.myField.push(c);selected=null;
 message(c.name+"を召喚した！支払ったマナはタップされたままだよ。召喚したターンは攻撃できないよ。");render()
}
function attack(id){
 if(S.player!=="you"||S.winner)return;
 const a=S.myField.find(c=>c.id===id);if(!a||a.tapped||a.summoned){message("このクリーチャーはまだ攻撃できないよ。");return}
 a.tapped=true;
 const target=S.cpuField.find(c=>!c.tapped&&c.kind==="ブロッカー");
 if(target){target.tapped=true;if(a.power>target.power){S.grave.push(target);S.cpuField=S.cpuField.filter(c=>c!==target)}else if(a.power<target.power){S.grave.push(a);S.myField=S.myField.filter(c=>c!==a)}else{S.grave.push(a,target);S.myField=S.myField.filter(c=>c!==a);S.cpuField=S.cpuField.filter(c=>c!==target)}message("ブロッカーとバトルしたよ！")}
 else if(S.cpuField.length){message("相手クリーチャーがいるときは、今はシールドを攻撃できない簡易ルールだよ。");a.tapped=false}
 else if(S.cpuShields.length){S.cpuShields.pop();message("シールドを1枚ブレイク！")}
 else{S.winner="you";message("ダイレクトアタック成功！あなたの勝利！")}
 render()
}
function cpuTurn(){
 if(S.player!=="you"||S.winner)return;
 S.player="cpu";render();
 setTimeout(()=>{
  S.cpuMana.forEach(c=>c.tapped=false);
  if(S.cpuDeck.length)S.cpuDeck.pop();
  if(S.cpuDeck.length&&S.cpuMana.length<10){const manaCard=S.cpuDeck.pop();manaCard.tapped=false;S.cpuMana.push(manaCard)}
  const affordable=templates.filter(c=>c.cost<=S.cpuMana.filter(m=>!m.tapped).length).sort((a,b)=>b.power-a.power)[0];
  if(affordable&&S.cpuField.length<7&&tapMana(S.cpuMana,affordable.cost))S.cpuField.push({...cloneCard(affordable),summoned:false,tapped:false});
  const attacker=S.cpuField.find(c=>!c.summoned&&!c.tapped);
  if(attacker){attacker.tapped=true;if(S.myShields.length)S.myShields.pop();else S.winner="cpu"}
  if(!S.winner){
   S.cpuField.forEach(c=>{c.summoned=false;c.tapped=false});
   S.myField.forEach(c=>{c.summoned=false;c.tapped=false});
   S.myMana.forEach(c=>c.tapped=false);
   S.player="you";S.turn++;S.drawn=false;S.charged=false;
   if(S.myDeck.length)S.hand.push(S.myDeck.pop());else S.winner="cpu";
   message(S.winner?"山札がなくなったためCPUの勝利！":"あなたのターン！マナがアンタップされ、マナチャージも再び1回できるよ。")
  }else message("CPUのダイレクトアタック！CPUの勝利。");
  render()
 },600)
}
$("draw").onclick=draw;$("endTurn").onclick=cpuTurn;$("restart").onclick=newGame;
$("hand").addEventListener("click",e=>{const el=e.target.closest(".card");if(!el)return;selected=el.dataset.id;render()});
$("myField").addEventListener("click",e=>{const el=e.target.closest(".card");if(el)attack(el.dataset.id)});
newGame();