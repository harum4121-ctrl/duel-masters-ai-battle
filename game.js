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
let S,selected=null,cpuTimer=null;
function newGame(){
 if(cpuTimer)clearTimeout(cpuTimer);
 const deck=()=>shuffle(Array.from({length:40},(_,i)=>cloneCard(templates[i%templates.length])));
 S={turn:1,player:"you",myDeck:deck(),cpuDeck:deck(),hand:[],cpuHand:[],myMana:[],cpuMana:[],myField:[],cpuField:[],myShields:[],cpuShields:[],grave:[],drawn:true,charged:false,winner:null};
 for(let i=0;i<5;i++){S.hand.push(S.myDeck.pop());S.cpuHand.push(S.cpuDeck.pop());S.myShields.push(S.myDeck.pop());S.cpuShields.push(S.cpuDeck.pop())}
 // 先攻プレイヤーの第1ターンはドローステップを行わない
 selected=null;message("対戦開始！先攻1ターン目はドローなし。手札からマナを1枚チャージしよう。");render()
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
 $("manaCount").textContent=S.myMana.filter(c=>!c.tapped).length+" / "+S.myMana.length;
 $("manaCards").innerHTML=manaMarkup(S.myMana);
 $("cpuManaCount").textContent=S.cpuMana.filter(c=>!c.tapped).length+" / "+S.cpuMana.length;
 $("cpuManaCards").innerHTML=manaMarkup(S.cpuMana);
 const drawButton=$("draw");
 drawButton.disabled=S.player!=="you"||S.drawn||!!S.winner;
 drawButton.textContent=S.turn===1?"先攻1ターン目はドローなし":"カードを引く";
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
 if(S.player!=="you"||S.drawn||S.winner)return;
 if(!S.myDeck.length){S.winner="cpu";message("山札がなくなったためCPUの勝利！");render();return}
 S.hand.push(S.myDeck.pop());S.drawn=true;message("カードを1枚引いたよ。続けてマナチャージや召喚をしよう。");render()
}
function charge(id){
 if(S.player!=="you"||S.winner)return;
 if(S.charged){message("マナチャージは1ターンに1回までだよ。");return}
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;
 if(S.myMana.length>=10){message("マナは最大10枚までだよ。");return}
 const card=S.hand.splice(i,1)[0];card.tapped=false;S.myMana.push(card);S.charged=true;selected=null;
 message("マナチャージ完了！このターンの追加チャージはできないよ。");render()
}
function tapMana(mana,cost){
 const ready=mana.filter(c=>!c.tapped);
 if(ready.length<cost)return false;
 ready.slice(0,cost).forEach(c=>c.tapped=true);
 return true
}
function summon(id){
 if(S.player!=="you"||S.winner)return;
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;const c=S.hand[i];
 if(S.myMana.filter(m=>!m.tapped).length<c.cost){message("使えるマナが足りないよ。召喚にはコスト分のアンタップ・マナが必要だよ。");return}
 if(S.myField.length>=7){message("バトルゾーンがいっぱいだよ。");return}
 if(!tapMana(S.myMana,c.cost))return;
 S.hand.splice(i,1);c.summoned=true;c.tapped=false;S.myField.push(c);selected=null;
 message(c.name+"を召喚！支払ったマナはタップ状態のまま。次の自分のターンまで再使用できないよ。");render()
}
function attack(id){
 if(S.player!=="you"||S.winner)return;
 const a=S.myField.find(c=>c.id===id);if(!a)return;
 if(a.tapped||a.summoned){message("召喚したターンのクリーチャーやタップ中のクリーチャーは攻撃できないよ。");return}
 const target=S.cpuField.find(c=>!c.tapped&&c.kind==="ブロッカー");
 a.tapped=true;
 if(target){
  target.tapped=true;
  if(a.power>target.power){S.grave.push(target);S.cpuField=S.cpuField.filter(c=>c!==target)}
  else if(a.power<target.power){S.grave.push(a);S.myField=S.myField.filter(c=>c!==a)}
  else{S.grave.push(a,target);S.myField=S.myField.filter(c=>c!==a);S.cpuField=S.cpuField.filter(c=>c!==target)}
  message("ブロッカーとバトルしたよ！");
 }else if(S.cpuField.length){
  message("相手のタップされていないクリーチャーがいる場合の攻撃先選択は、次の開発段階で実装するよ。");a.tapped=false;
 }else if(S.cpuShields.length){
  S.cpuShields.pop();message("シールドを1枚ブレイク！");
 }else{S.winner="you";message("ダイレクトアタック成功！あなたの勝利！")}
 render()
}
function cpuTurn(){
 if(S.player!=="you"||S.winner)return;
 S.player="cpu";message("CPUのターン。CPUもドロー・マナチャージ・召喚を行うよ。");render();
 cpuTimer=setTimeout(()=>{
  // CPUのターン開始：CPUのマナとクリーチャーをアンタップ
  S.cpuMana.forEach(c=>c.tapped=false);S.cpuField.forEach(c=>{c.tapped=false;c.summoned=false});
  // CPUのドロー
  if(S.cpuDeck.length)S.cpuHand.push(S.cpuDeck.pop());else{S.winner="you";message("CPUの山札がなくなった！あなたの勝利！");render();return}
  // CPUのマナチャージ：手札から1枚だけ
  if(S.cpuMana.length<10&&S.cpuHand.length){const m=S.cpuHand.pop();m.tapped=false;S.cpuMana.push(m)}
  // CPUは支払える範囲で最もコストの高いクリーチャーを召喚
  const ready=S.cpuMana.filter(c=>!c.tapped).length;
  const affordable=S.cpuHand.filter(c=>c.cost<=ready).sort((a,b)=>b.power-a.power)[0];
  if(affordable&&S.cpuField.length<7){
   const idx=S.cpuHand.indexOf(affordable);S.cpuHand.splice(idx,1);tapMana(S.cpuMana,affordable.cost);
   affordable.summoned=true;affordable.tapped=false;S.cpuField.push(affordable)
  }
  // CPUの攻撃（召喚したターンのクリーチャーは攻撃しない）
  const attacker=S.cpuField.find(c=>!c.summoned&&!c.tapped);
  if(attacker){
   attacker.tapped=true;
   const blocker=S.myField.find(c=>!c.tapped&&c.kind==="ブロッカー");
   if(blocker){
    blocker.tapped=true;
    if(attacker.power>blocker.power){S.grave.push(blocker);S.myField=S.myField.filter(c=>c!==blocker)}
    else if(attacker.power<blocker.power){S.grave.push(attacker);S.cpuField=S.cpuField.filter(c=>c!==attacker)}
    else{S.grave.push(attacker,blocker);S.cpuField=S.cpuField.filter(c=>c!==attacker);S.myField=S.myField.filter(c=>c!==blocker)}
   }else if(S.myShields.length)S.myShields.pop();
   else S.winner="cpu";
  }
  if(!S.winner){
   // あなたのターン開始：マナとクリーチャーをアンタップ
   S.myMana.forEach(c=>c.tapped=false);S.myField.forEach(c=>{c.tapped=false;c.summoned=false});
   S.player="you";S.turn++;S.drawn=false;S.charged=false;
   message("あなたのターン！マナがアンタップしたよ。ドロー後、マナチャージは1回まで。")
  }else message("CPUのダイレクトアタック！CPUの勝利。");
  render()
 },650)
}
$("draw").onclick=draw;$("endTurn").onclick=cpuTurn;$("restart").onclick=newGame;
$("hand").addEventListener("click",e=>{const el=e.target.closest(".card");if(!el)return;selected=el.dataset.id;render()});
$("myField").addEventListener("click",e=>{const el=e.target.closest(".card");if(el)attack(el.dataset.id)});
newGame();