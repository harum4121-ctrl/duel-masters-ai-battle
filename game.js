const $=id=>document.getElementById(id);
const templates=window.DMDeck.getCardPool();
const cloneCard=t=>({...t,id:Math.random().toString(36).slice(2),tapped:false,summoned:true});
const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let S,selected=null,selectedField=null,lastFieldTapId=null,lastFieldTapAt=0,cpuTimer=null,pendingTrigger=null,pendingBlock=null,cpuFinishLog=null,pendingShieldQueue=null,pendingSpell=null,pendingEntryEffect=null,pendingEvolution=null,pendingFireSpell=null,pendingGalawald=null,pendingAwakening=null,kirimomiBoostPending=false;
function newGame(){
 if(cpuTimer)clearTimeout(cpuTimer);
 const deck=()=>shuffle(Array.from({length:40},(_,i)=>cloneCard(templates[i%templates.length])));
 S={turn:1,player:"you",phase:"main",mainActionStarted:false,myDeck:window.DMDeck.buildSelectedDeck().map(c=>({...c,owner:"you"})),cpuDeck:deck().map(c=>({...c,owner:"cpu"})),hand:[],cpuHand:[],myMana:[],cpuMana:[],myField:[],cpuField:[],myShields:[],cpuShields:[],grave:[],drawn:true,charged:false,winner:null};
 for(let i=0;i<5;i++){S.hand.push(S.myDeck.pop());S.cpuHand.push(S.cpuDeck.pop());S.myShields.push(S.myDeck.pop());S.cpuShields.push(S.cpuDeck.pop())}
 selected=null;selectedField=null;pendingTrigger=null;pendingBlock=null;cpuFinishLog=null;pendingShieldQueue=null;pendingSpell=null;pendingEntryEffect=null;pendingEvolution=null;pendingFireSpell=null;pendingGalawald=null;pendingAwakening=null;kirimomiBoostPending=false;message("対戦開始！先攻1ターン目はドローなし。手札からマナを1枚チャージしよう。");render()
}
function message(t){$("message").textContent=t}
function cardAbilities(c){
 const out=[];
 if(c.evolution)out.push("進化：自分の火のドラゴン1体の上に重ねて置く。");
 if(c.gZeroBolshackDragon)out.push("G・ゼロ：自分のバトルゾーンに「ボルシャック・ドラゴン」があれば、コストを支払わずに召喚してもよい。");
 if(c.sTrigger)out.push("S・トリガー：シールドから手札に加える時、コストを支払わずに使ってもよい。");
 if(c.speedAttacker)out.push("スピードアタッカー：召喚したターンに攻撃できる。");
 if(c.wBreaker)out.push("W・ブレイカー：シールドを2枚ブレイクする。");
 if(c.tBreaker)out.push("T・ブレイカー：シールドを3枚ブレイクする。");
 if(c.mustAttack)out.push("可能なら毎ターン攻撃する。");
 if(c.dragonCostReduction)out.push("自分のドラゴンの召喚コストを"+c.dragonCostReduction+"少なくする（コストは1より少なくならない）。");
 if(c.attackGraveFirePower)out.push("攻撃中、このクリーチャーのパワーは自分の墓地にある火のカード1枚につき+"+c.attackGraveFirePower+"される。");
 if(c.powerAttackerPerFireGrave)out.push("攻撃中、このクリーチャーのパワーは自分の墓地にある火のカード1枚につき+"+c.powerAttackerPerFireGrave+"される。");
 if(c.powerBoostPerFireGrave)out.push("自分の墓地にある火のカード1枚につき、選んだ自分のクリーチャーのパワーを+"+c.powerBoostPerFireGrave+"する。その後、相手のクリーチャー1体とバトルさせる。");
 if(c.attackChanceBolshack)out.push("アタック・チャンス：ボルシャックが攻撃する時、この呪文をコストを支払わずに唱えてもよい。");
 if(c.destroyCostLimit)out.push("登場時：相手のコスト"+c.destroyCostLimit+"以下のクリーチャー1体を破壊する。");
 if(c.galawald)out.push("このクリーチャーを召喚するコストは、両方のプレイヤーのバトルゾーンにあるクリーチャー1体につき1少なくなる（最低1）。登場時または攻撃する時、相手のクリーチャー1体を選び、このクリーチャーとバトルさせてもよい。バトルに勝った時、カードを1枚引いてもよい。");
 if(c.discardDraw2)out.push("次のうち1つを選ぶ。・自分の手札を1枚捨て、カードを2枚引く。・相手のパワー2000以下のクリーチャー1体を破壊する。");
 if(c.destroyPowerLimit)out.push("相手のパワー"+c.destroyPowerLimit+"以下のクリーチャー1体を破壊する。");
 if(c.boryuAwakening)out.push("自分のシールドを1枚手札に加える（その「S・トリガー」は使えない）。その後、自分のクリーチャーを好きな数破壊してもよい。3体以上破壊した場合、手札からドラゴンを持つクリーチャー1体をコストを支払わずに出してもよい。");
 if(c.kirimomiYamaArashi)out.push("このターン、次に召喚する自分のクリーチャーのコストを1少なくし、スピードアタッカーを与える（コストは1より少なくならない）。");
 if(c.effect)out.push(c.effect);
 return out;
}
function cardMarkup(c,field=false){
 const civilization={fire:"火",water:"水",nature:"自然",light:"光",dark:"闇"}[c.color]||"？";
 const kind=c.kind==="進化クリーチャー"?"進化クリーチャー":c.kind==="呪文"?"呪文":"クリーチャー";
 const rules=cardAbilities(c);
 const power=c.power?(c.attackGraveFirePower||c.powerAttackerPerFireGrave?c.power+"＋":String(c.power)):"";
 const classes='card '+(c.color||"")+(field&&c.tapped?" tapped":"")+((selected===c.id||selectedField===c.id)?" selected":"");
 if(field){
  return '<div class="'+classes+' battleCard" data-id="'+c.id+'">'+
   '<div class="battleCardHead"><span class="cost">'+c.cost+'</span><strong class="cardName">'+c.name+'</strong></div>'+
   '<div class="battleCardRace">'+(c.race||kind)+'</div>'+
   '<div class="battleCardFoot">'+(c.power?'<strong class="battlePower">'+power+'</strong>':'<strong class="battlePower spellPower">呪文</strong>')+
   '<span class="battleState">'+(c.tapped?"タップ中":"行動可")+'</span></div>'+
   '<span class="battleCivilization">'+civilization+'</span></div>';
 }
 return '<div class="'+classes+'" data-id="'+c.id+'">'+
 '<div class="cardHeader"><span class="cost">'+c.cost+'</span><strong class="cardName">'+c.name+'</strong></div>'+
 '<div class="cardRace">'+(c.race||"") +'</div><div class="cardArtwork"><span class="artGlyph">'+(c.kind==="呪文"?"✦":"") +'</span></div>'+
 '<div class="cardInfo"><span class="cardType">'+kind+'</span><div class="cardRules">'+(rules.length?rules.map(x=>'<div>■'+x+'</div>').join(""):"") +'</div>'+
 (c.power?'<strong class="power">'+power+'</strong>':"") +'<span class="cardCivilization">'+civilization+'</span></div></div>';
}
function manaMarkup(mana){return mana.map(c=>'<i class="manaOrb '+(c.tapped?'manaTapped':'')+'" title="'+c.name+(c.tapped?'（タップ中）':'（アンタップ）')+'"></i>').join('')||'<span class="empty">まだマナはありません</span>'}
function openZone(title,cards){
 $("zoneModalTitle").textContent=title;
 $("zoneModalContent").innerHTML=cards.length?cards.map(c=>cardMarkup(c,true)).join(""):'<p class="zoneEmpty">このゾーンにカードはありません。</p>';
 $("zoneModal").hidden=false;
}

function showCardDetail(card){
 if(!card)return;
 const civilization={fire:"火",water:"水",nature:"自然",light:"光",dark:"闇"}[card.color]||"不明";
 const details=[card.kind,card.race||"","文明："+civilization,"コスト："+card.cost,card.power?"パワー："+card.power:"",...cardAbilities(card),card.tapped?"タップ状態":"アンタップ状態"].filter(Boolean);
 $("zoneModalTitle").textContent=card.name;
 $("zoneModalContent").innerHTML='<div class="detailCard">'+cardMarkup(card,false)+'</div><div class="detailText">'+details.map(x=>'<p>'+x+'</p>').join("")+'</div>';
 $("zoneModal").hidden=false;
}

function render(){
 $("turnLabel").textContent=S.winner?(S.winner==="you"?"あなたの勝利！":"CPUの勝利"):S.player==="you"?"あなたのターン":"CPUのターン";
 $("turnNumber").textContent="TURN "+S.turn;
 $("phaseLabel").textContent=S.player==="you"?(S.phase==="main"?"メインフェイズ":"バトルフェイズ"):"CPUのターン";
 $("endTurn").textContent=S.player==="you"&&S.phase==="main"?"バトルフェイズへ":"ターン終了";
 $("hand").innerHTML=S.hand.map(c=>cardMarkup(c)).join("")||'<span class="empty">手札がありません</span>';
 $("myField").innerHTML=S.myField.map(c=>cardMarkup(c,true)).join("")||'<span class="empty">クリーチャーはいません</span>';
 $("cpuField").innerHTML=S.cpuField.map(c=>cardMarkup(c,true)).join("")||'<span class="empty">クリーチャーはいません</span>';
 $("myShields").innerHTML=S.myShields.map(()=>'<i class="shield"></i>').join("");
 $("cpuShields").innerHTML=S.cpuShields.map(()=>'<i class="shield"></i>').join("");
 $("myDeck").textContent=S.myDeck.length;$("cpuDeck").textContent=S.cpuDeck.length;
 $("myShieldsCount").textContent=S.myShields.length;$("cpuShieldsCount").textContent=S.cpuShields.length;
 $("graveCount").textContent=S.grave.filter(c=>c.owner!=="cpu").length;$("cpuGraveCount").textContent=S.grave.filter(c=>c.owner==="cpu").length;$("handCount").textContent=S.hand.length+"枚";
 $("manaCount").textContent=S.myMana.filter(c=>!c.tapped).length+" / "+S.myMana.length;
 $("manaCards").innerHTML=manaMarkup(S.myMana);
 $("cpuManaCount").textContent=S.cpuMana.filter(c=>!c.tapped).length+" / "+S.cpuMana.length;
 $("cpuManaCards").innerHTML=manaMarkup(S.cpuMana);
 $("endTurn").disabled=S.player!=="you"||!!S.winner;
 renderSelection()
}
function renderSelection(){
 const p=$("selectedPanel"),c=S.hand.find(x=>x.id===selected),a=S.myField.find(x=>x.id===selectedField);
 if(pendingAwakening){
  const q=pendingAwakening;
  const dragons=S.hand.filter(c=>c.kind!=="呪文"&&c.race&&c.race.includes("ドラゴン"));
  p.innerHTML="<b>暴龍の覚醒</b><br>自分のクリーチャーを破壊した数："+q.destroyed+"体<br>"+S.myField.map(c=>"<button class='action warn' data-awaken-destroy='"+c.id+"'>"+c.name+"を破壊</button>").join("")+"<button class='action good' id='awaken-finish'>破壊を終える</button>";
  p.querySelectorAll("[data-awaken-destroy]").forEach(b=>b.onclick=()=>{const i=S.myField.findIndex(c=>c.id===b.dataset.awakenDestroy);if(i>=0){S.grave.push(S.myField.splice(i,1)[0]);q.destroyed++;message("自分のクリーチャーを破壊したよ。");render()}});
  $("awaken-finish").onclick=()=>finishAwakening();
  return
 }
 if(pendingBlock){
  p.innerHTML='<b>CPUの攻撃！</b><br>「'+pendingBlock.blockerName+'」でブロックする？<br><button class="action good" id="blockAttack">ブロックする</button><button class="action" id="allowAttack">ブロックしない</button>';
  $("blockAttack").onclick=()=>resolvePlayerBlock(true);$("allowAttack").onclick=()=>resolvePlayerBlock(false);return
 }
 if(pendingEvolution){
  const card=pendingEvolution;
  const targets=S.myField.filter(c=>c.color===card.evolutionColor&&c.race&&c.race.includes("ドラゴン"));
  p.innerHTML="<b>"+card.name+"の進化先を選んでね。</b><br>自分の火のドラゴンの上に置くよ。"+targets.map(c=>"<button class='action' data-evolve='"+c.id+"'>"+c.name+"</button>").join("");
  p.querySelectorAll("[data-evolve]").forEach(b=>b.onclick=()=>completeEvolution(card,b.dataset.evolve));
  return
 }
 if(pendingEntryEffect){
  const card=pendingEntryEffect;
  const targets=S.cpuField.filter(c=>c.cost<=card.destroyCostLimit);
  p.innerHTML="<b>"+card.name+"の登場時能力</b><br>破壊する相手のコスト4以下のエレメントを選んでね。"+targets.map(c=>'<button class="action" data-entry-destroy="'+c.id+'">'+c.name+"（コスト"+c.cost+"）</button>").join("");
  p.querySelectorAll("[data-entry-destroy]").forEach(b=>b.onclick=()=>resolveEntryEffect("you",card,b.dataset.entryDestroy));
  return
 }
 if(pendingGalawald){
  const foe=pendingGalawald.owner==="you"?S.cpuField:S.myField;
  p.innerHTML="<b>"+pendingGalawald.card.name+"の能力</b><br>バトルさせる相手クリーチャーを選んでね。"+foe.map(c=>"<button class='action' data-galawald='"+c.id+"'>"+c.name+"</button>").join("")+"<button class='action' id='galawaldSkip'>使わない</button>";
  p.querySelectorAll("[data-galawald]").forEach(b=>b.onclick=()=>resolveGalawald(b.dataset.galawald));
  $("galawaldSkip").onclick=()=>resolveGalawald(null);return
 }
 if(pendingFireSpell){
  const own=S.myField,foe=S.cpuField;
  if(!pendingFireSpell.boostId){
   p.innerHTML="<b>ボルシャック・ファイアー</b><br>パワーを上げる自分のクリーチャーを選んでね。"+own.map(c=>"<button class='action' data-fire-own='"+c.id+"'>"+c.name+"</button>").join("");
   p.querySelectorAll("[data-fire-own]").forEach(b=>b.onclick=()=>{pendingFireSpell.boostId=b.dataset.fireOwn;render()});
  }else{
   p.innerHTML="<b>バトルさせる相手クリーチャーを選んでね。</b><br>"+foe.map(c=>"<button class='action' data-fire-foe='"+c.id+"'>"+c.name+"</button>").join("");
   p.querySelectorAll("[data-fire-foe]").forEach(b=>b.onclick=()=>resolveBolshackFire(b.dataset.fireFoe));
  }
  return
 }
 if(pendingSpell){
  const card=pendingSpell;
  p.innerHTML="<b>"+card.name+"の効果を選んでね。</b><br><button class=\"action good\" id=\"spellDiscard\">手札を1枚捨てて2枚引く</button><button class=\"action\" id=\"spellDestroy\">相手のパワー2000以下を1体破壊</button>";
  $("spellDiscard").onclick=()=>{if(!S.hand.length){message("捨てる手札がないため、この効果は選べないよ。");return}p.innerHTML="<b>捨てるカードを選んでね。</b>"+S.hand.map(c=>"<button class=\"action\" data-discard=\""+c.id+"\">"+c.name+"</button>").join("");p.querySelectorAll("[data-discard]").forEach(b=>b.onclick=()=>resolveYuai(card,"draw",b.dataset.discard))};
  $("spellDestroy").onclick=()=>{const targets=S.cpuField.filter(c=>c.power<=2000);if(!targets.length){message("破壊できる相手クリーチャーがいないよ。");return}p.innerHTML="<b>破壊するクリーチャーを選んでね。</b>"+targets.map(c=>"<button class=\"action\" data-destroy=\""+c.id+"\">"+c.name+"</button>").join("");p.querySelectorAll("[data-destroy]").forEach(b=>b.onclick=()=>resolveYuai(card,"destroy",b.dataset.destroy))};return
 }
 if(pendingTrigger){
  const card=pendingTrigger;
  const civilization={fire:"火",water:"水",nature:"自然",light:"光",dark:"闇"}[card.color]||"不明";
  const details=[card.kind,card.race||"","文明："+civilization,"コスト："+card.cost,card.power?"パワー："+card.power:"",...cardAbilities(card)].filter(Boolean);
  $("zoneModalTitle").textContent="シールドからカードを公開！";
  $("zoneModalContent").innerHTML='<div class="detailCard">'+cardMarkup(card,false)+'</div><div class="detailText"><p><b>'+(card.sTrigger?"S・トリガーを持つカードだよ！":"S・トリガーは持っていないカードだよ。") +'</b></p>'+details.map(x=>"<p>"+x+"</p>").join("")+'<div class="triggerChoices">' +(card.sTrigger?'<button class="action good" id="useTrigger">S・トリガーを使う（コストなし）</button>':"") +'<button class="action" id="keepTrigger">'+(card.sTrigger?"使わずに手札へ":"手札に加える") +'</button></div></div>';
  $("closeZoneModal").hidden=true;
  $("zoneModal").hidden=false;
  if(card.sTrigger)$("useTrigger").onclick=()=>finishTrigger(true);
  $("keepTrigger").onclick=()=>finishTrigger(false);
  p.innerHTML="<b>シールドから公開されたカードを確認してね。</b>";
  return
 }
 if(c){
  if(S.phase!=="main"){p.innerHTML="<b>"+c.name+"</b><br>バトルフェイズ中は手札から召喚・マナチャージできないよ。";return}
  p.innerHTML='<b>'+c.name+'</b>　コスト '+c.cost+(c.kind==="呪文"?"　S・トリガー":"　パワー "+c.power)+'<br>'+(c.kind==="呪文"?'<span>'+c.effect+'</span><br><button class="action good" id="castSpell">呪文を使う</button>':'<button class="action good" id="summon">召喚する</button>')+'<button class="action" id="charge">マナに置く</button>';
  if(c.kind==="呪文")$("castSpell").onclick=()=>useSpell(c.id);else $("summon").onclick=()=>summon(c.id);$("charge").onclick=()=>charge(c.id);return
 }
 if(a){
  if(S.phase!=="battle"){p.innerHTML="<b>"+a.name+"</b><br>バトルフェイズに移行すると攻撃できるよ。";return}
  if(a.tapped||a.summoned){p.innerHTML='<b>'+a.name+'</b>　'+(a.tapped?"タップ中":"召喚したターンは攻撃できないよ。");return}
  const targets=S.cpuField.filter(x=>x.tapped);
  p.innerHTML='<b>'+a.name+'</b>　攻撃先を選んでね。<br><button class="action warn" id="attackPlayer">相手プレイヤーを攻撃</button>'+
   targets.map(t=>'<button class="action" data-target="'+t.id+'">'+t.name+'（タップ中）を攻撃</button>').join("");
  $("attackPlayer").onclick=()=>attack(a.id,"player");
  if($("attackChance"))$("attackChance").onclick=()=>castBolshackFire(fire.id,a.id);
  p.querySelectorAll("[data-target]").forEach(b=>b.onclick=()=>attack(a.id,b.dataset.target));return
 }
 p.textContent="手札のカードを選ぶと召喚・マナチャージ、バトルゾーンのカードを選ぶと攻撃操作が表示されるよ。"
}
function resolveEntryEffect(owner,card,targetId){
 pendingEntryEffect=null;
 const targets=owner==="you"?S.cpuField:S.myField;
 const victim=targets.find(c=>c.id===targetId&&c.cost<=card.destroyCostLimit);
 if(victim){removeFrom(targets,victim);S.grave.push(victim);message(card.name+"の登場時能力で「"+victim.name+"」を破壊！")}
 else message(card.name+"の登場時能力：破壊できる相手のエレメントがなかったよ。");
 if(pendingShieldQueue)continueShieldQueue();else if(cpuFinishLog!==null){const log=cpuFinishLog;cpuFinishLog=null;completeCpuTurn(log)}else render()
}
function enterBattleZone(owner,card){
 const field=owner==="you"?S.myField:S.cpuField;
 if(field.length>=7)return false;
 card.tapped=false;card.summoned=!card.speedAttacker;field.push(card);
 if(card.galawald){
  if(owner==="you"){pendingGalawald={owner,card,afterAttack:null};message(card.name+"の登場時能力！相手クリーチャーとバトルさせる？");render();return true}
  const target=S.myField.slice().sort((a,b)=>effectivePower(a)-effectivePower(b))[0];
  if(target){const result=battle(card,target,S.cpuField,S.myField,false);message(card.name+"の登場時能力："+result);if(S.cpuField.includes(card)&&!S.winner&&S.cpuDeck.length)S.cpuHand.push(S.cpuDeck.pop());}
  return false
}
 if(card.destroyCostLimit!==undefined){
  const targets=(owner==="you"?S.cpuField:S.myField).filter(c=>c.cost<=card.destroyCostLimit);
  if(targets.length){
   if(owner==="you"){pendingEntryEffect=card;message(card.name+"の登場時能力！破壊する相手のエレメントを選んでね。");render();return true}
   const victim=targets.sort((a,b)=>a.cost-b.cost)[0];removeFrom(owner==="you"?S.cpuField:S.myField,victim);S.grave.push(victim);
   message(card.name+"の登場時能力で「"+victim.name+"」を破壊！")
  }else message(card.name+"の登場時能力：破壊できる相手のエレメントがなかったよ。")
 }
 return false
}
function applyTriggerEffect(owner,card){
 if(card.discardDraw2){
  const hand=owner==="you"?S.hand:S.cpuHand,deck=owner==="you"?S.myDeck:S.cpuDeck;
  const target=owner==="you"?S.cpuField:S.myField;
  if(target.some(c=>c.power<=card.destroyPowerLimit)){const victim=target.filter(c=>c.power<=card.destroyPowerLimit).sort((a,b)=>a.power-b.power)[0];removeFrom(target,victim);S.grave.push(victim)}
  else if(hand.length){S.grave.push(hand.pop());for(let i=0;i<2&&deck.length;i++)hand.push(deck.pop())}
  return;
 }
 if(card.effect==="カードを1枚引く"){
  const deck=owner==="you"?S.myDeck:S.cpuDeck,hand=owner==="you"?S.hand:S.cpuHand;
  if(deck.length)hand.push(deck.pop());else if(owner==="you")S.winner="cpu";else S.winner="you";
 }
}
function shieldBreak(owner,card){
 if(!card)return "シールドがブレイクされた。";
 if(owner==="you"){
  pendingTrigger=card;
  return card.sTrigger?"シールドからS・トリガー！公開したカードを確認してね。":"シールドからカードを公開！確認して手札に加えてね。";
 }
 if(card.sTrigger){
  if(card.kind==="クリーチャー"||card.kind==="ブロッカー"){enterBattleZone("cpu",card)}else applyTriggerEffect("cpu",card);return "CPUのS・トリガー「"+card.name+"」が発動！";
 }
 S.cpuHand.push(card);
 return "CPUのシールドがブレイクされ、カードを手札に加えた。";
}
function castBolshackFire(cardId,attackerId){
 const i=S.hand.findIndex(c=>c.id===cardId),a=S.myField.find(c=>c.id===attackerId);
 if(i<0||!a||!a.name.includes("ボルシャック"))return;
 const card=S.hand.splice(i,1)[0];S.grave.push(card);pendingFireSpell={card,attackerId,source:"attack"};
 message("アタック・チャンス！ボルシャック・ファイアーを唱えたよ。");render()
}
function resolveBolshackFire(targetId){
 if(!pendingFireSpell)return;
 const pending=pendingFireSpell;pendingFireSpell=null;
 const attacker=S.myField.find(c=>c.id===pending.boostId),defender=S.cpuField.find(c=>c.id===targetId);
 if(!attacker||!defender){message("対象が見つからなかったよ。");render();return}
 const bonus=S.grave.filter(c=>c.owner==="you"&&c.color==="fire").length*pending.card.powerBoostPerFireGrave;
 attacker.temporaryPowerBonus=bonus;
 const result=battle(attacker,defender,S.myField,S.cpuField,false);
 delete attacker.temporaryPowerBonus;
 message("ボルシャック・ファイアー！"+attacker.name+"のパワー+"+bonus+"。"+result);
 render()
}
function finishTrigger(use){
 if(!pendingTrigger)return;
 const card=pendingTrigger;pendingTrigger=null;
 $("zoneModal").hidden=true;$("closeZoneModal").hidden=false;
 use=!!use&&!!card.sTrigger;
 if(use){if(card.attackChanceBolshack){pendingFireSpell={card,source:"trigger"};message("S・トリガー「"+card.name+"」！効果を解決するよ。");render();return}else if(card.kind==="クリーチャー"||card.kind==="ブロッカー"){if(S.myField.length<7){const waiting=enterBattleZone("you",card);if(waiting)return}else S.hand.push(card)}else if(card.kirimomiYamaArashi){kirimomiBoostPending=true;selected=null;message(card.name+"を使用！次に召喚するクリーチャーのコストを1少なくし、スピードアタッカーを与えるよ。");render();return}
 if(card.boryuAwakening){pendingAwakening={card,destroyed:0};selected=null;message(card.name+"を使用！破壊するクリーチャーを選んでね。");render();return}
 if(card.discardDraw2){pendingSpell=card;message("S・トリガー「"+card.name+"」を使用！効果を選んでね。");render();return}else applyTriggerEffect("you",card);message("S・トリガー「"+card.name+"」をコストなしで使用！"+(card.kind==="呪文"?card.name+"の効果を解決したよ。":"バトルゾーンに出したよ。"))}
 else{S.hand.push(card);message("S・トリガーを使わず、"+card.name+"を手札に加えたよ。")}
 if(pendingShieldQueue){continueShieldQueue()}else if(cpuFinishLog!==null){const log=cpuFinishLog;cpuFinishLog=null;completeCpuTurn(log)}else render()
}
function charge(id){
 if(S.player!=="you"||S.winner)return;
 if(S.phase!=="main"||S.mainActionStarted){message("メインフェイズの行動を始めた後はマナチャージできないよ。");return}
 if(S.charged){message("マナチャージは1ターンに1回までだよ。");return}
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;
 if(S.myMana.length>=10){message("マナは最大10枚までだよ。");return}
 const card=S.hand.splice(i,1)[0];card.tapped=false;S.myMana.push(card);S.charged=true;selected=null;selectedField=null;
 message("マナチャージ完了！");render()
}
function tapMana(mana,cost){
 const ready=mana.filter(c=>!c.tapped);if(ready.length<cost)return false;
 ready.slice(0,cost).forEach(c=>c.tapped=true);return true
}
function summon(id){
 if(S.player!=="you"||S.winner)return;
 if(S.phase!=="main"){message("クリーチャーを召喚できるのはメインフェイズだよ。");return}
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;const c=S.hand[i];
 if(c.kind==="呪文"){message("呪文はクリーチャーのように召喚できないよ。");return}
 const evolutionTargets=S.myField.filter(x=>x.color==="fire"&&x.race&&x.race.includes("ドラゴン"));
 const gZero=c.gZeroBolshackDragon&&S.myField.some(x=>x.name.includes("ボルシャック")&&x.race&&x.race.includes("ドラゴン"));
 const freeEvolution=c.evolution&&gZero&&evolutionTargets.length>0;
 const baseCost=freeEvolution?0:effectiveSummonCost(c,"you");
 const cost=kirimomiBoostPending?Math.max(1,baseCost-1):baseCost;
 if(c.evolution&&!evolutionTargets.length){message("進化元にできる自分の火のドラゴンがいないよ。");return}
 if(S.myMana.filter(m=>!m.tapped).length<cost){message("使えるマナが足りないよ。（必要マナ："+cost+"）");return}
 if(S.myField.length>=7){message("バトルゾーンがいっぱいだよ。");return}
 if(cost)tapMana(S.myMana,cost);S.mainActionStarted=true;S.hand.splice(i,1);selected=null;selectedField=null;if(kirimomiBoostPending){if(!c.speedAttacker){c.speedAttacker=true;c.kirimomiTempSpeed=true}c.summoned=false;kirimomiBoostPending=false}if(c.evolution){pendingEvolution=c;message((freeEvolution?"G・ゼロ！":"")+"進化元にする火のドラゴンを選んでね。");render();return}const waiting=enterBattleZone("you",c);if(!waiting){message(c.name+"を召喚！"+(c.speedAttacker?"スピードアタッカーなので召喚したターンに攻撃できるよ。":"召喚したターンは攻撃できないよ。"));render()}
}
function finishAwakening(){
 const q=pendingAwakening;if(!q)return;
 pendingAwakening=null;
 if(q.destroyed<3){message("暴龍の覚醒：3体以上破壊していないため、ドラゴンは出せないよ。");render();return}
 const dragons=S.hand.filter(c=>c.kind!=="呪文"&&c.race&&c.race.includes("ドラゴン"));
 if(!dragons.length){message("暴龍の覚醒：手札にドラゴンを持つクリーチャーがいないよ。");render();return}
 const p=$("selectedPanel");
 p.innerHTML="<b>手札からコストを支払わずに出すドラゴンを選んでね。</b>"+dragons.map(c=>"<button class='action good' data-awaken-dragon='"+c.id+"'>"+c.name+"</button>").join("");
 p.querySelectorAll("[data-awaken-dragon]").forEach(b=>b.onclick=()=>{const i=S.hand.findIndex(c=>c.id===b.dataset.awakenDragon);if(i<0)return;const card=S.hand[i];if(S.myField.length>=7){message("バトルゾーンがいっぱいで出せないよ。");render();return}S.hand.splice(i,1);if(card.evolution){const bases=S.myField.filter(c=>c.color===card.evolutionColor&&c.race&&c.race.includes("ドラゴン"));if(!bases.length){S.hand.push(card);message("進化元がいないため、このドラゴンは出せないよ。");render();return}pendingEvolution=card;message("コストを支払わずに進化クリーチャーを出すよ。進化元を選んでね。");render();return}enterBattleZone("you",card);message("暴龍の覚醒："+card.name+"をコストを支払わずに出したよ。");render()});
}
function resolveYuai(card,mode,targetId){
 pendingSpell=null;
 if(mode==="draw"){
  const i=S.hand.findIndex(c=>c.id===targetId);if(i>=0)S.grave.push(S.hand.splice(i,1)[0]);
  for(let n=0;n<2;n++){if(S.myDeck.length)S.hand.push(S.myDeck.pop());else{S.winner="cpu";break}}
  message("友愛の天秤：手札を1枚捨て、カードを2枚引いたよ。");
 }else{
  const i=S.cpuField.findIndex(c=>c.id===targetId&&c.power<=2000);
  if(i>=0){const victim=S.cpuField.splice(i,1)[0];S.grave.push(victim);message("友愛の天秤："+victim.name+"を破壊したよ。")}
 }
 if(pendingShieldQueue){continueShieldQueue();return}
 if(cpuFinishLog!==null){const log=cpuFinishLog;cpuFinishLog=null;completeCpuTurn(log);return}
 render();
}
function useSpell(id){
 if(S.player!=="you"||S.winner||S.phase!=="main"){message("呪文を使えるのは自分のメインフェイズだよ。");return}
 const i=S.hand.findIndex(c=>c.id===id);if(i<0)return;
 const card=S.hand[i];
 if(card.kind!=="呪文"){message("このカードは呪文ではないよ。");return}
 if(!card.discardDraw2&&!card.attackChanceBolshack&&!card.boryuAwakening&&!card.kirimomiYamaArashi&&card.effect!=="カードを1枚引く"){message("この呪文の効果はまだ実装されていないよ。");return}
 if(S.myMana.filter(m=>!m.tapped).length<card.cost){message("使えるマナが足りないよ。");return}
 if(!tapMana(S.myMana,card.cost))return;
 S.mainActionStarted=true;S.hand.splice(i,1);S.grave.push(card);
 if(card.discardDraw2){pendingSpell=card;selected=null;message(card.name+"を使用！効果を選んでね。");render();return}
 if(card.boryuAwakening){
  const shield=S.myShields.pop();
  if(shield){S.hand.push(shield);message(card.name+"を使用！自分のシールドを1枚手札に加えたよ（S・トリガーは使えない）。");}
  else message(card.name+"を使用！自分のシールドはなかったよ。");
  pendingAwakening={card,destroyed:0};selected=null;selectedField=null;render();return
 }
 if(card.kirimomiYamaArashi){kirimomiBoostPending=true;selected=null;message(card.name+"を使用！次に召喚するクリーチャーのコストを1少なくし、スピードアタッカーを与えるよ。");render();return}
 let result=card.name+"を使用！"+card.effect+"。";
 if(S.myDeck.length){S.hand.push(S.myDeck.pop());if(S.myDeck.length===0){S.winner="cpu";result+=" 山札が0枚になったためCPUの勝利！";}}
 else{S.winner="cpu";result+=" 山札がないためCPUの勝利！";}
 selected=null;selectedField=null;message(result);render()
}
function removeFrom(field,card){const i=field.indexOf(card);if(i>=0)field.splice(i,1)}
function effectiveSummonCost(card,owner){
 if(card.galawald){
  const creatures=S.myField.length+S.cpuField.length;
  return Math.max(1,card.cost-creatures);
 }
 if(!card.race||!card.race.includes("ドラゴン"))return card.cost;
 const field=owner==="you"?S.myField:S.cpuField;
 const reduction=field.filter(c=>c.dragonCostReduction).reduce((sum,c)=>sum+c.dragonCostReduction,0);
 return Math.max(1,card.cost-reduction)
}
function effectivePower(card){
 const graveFire=S.grave.filter(c=>c.owner===card.owner&&c.color==="fire").length;
 const field=card.owner==="you"?S.myField:S.cpuField;
 const king=field.some(c=>c.powerAttackerPerFireGrave);
 const kingBonus=king?graveFire*1000:0;
 const ownBonus=card.attackGraveFirePower?graveFire*card.attackGraveFirePower:0;
 return card.power+ownBonus+kingBonus+(card.temporaryPowerBonus||0)
}
function completeEvolution(card,baseId){
 const i=S.myField.findIndex(c=>c.id===baseId&&c.color==="fire"&&c.race&&c.race.includes("ドラゴン"));
 if(i<0){pendingEvolution=null;render();return}
 const base=S.myField[i];card.evolutionBase=base;card.tapped=base.tapped;card.summoned=false;S.myField[i]=card;pendingEvolution=null;
 message("「"+base.name+"」の上に進化！");render()
}
function battle(attacker,defender,attackerField,defenderField,tapForBattle=true){
 if(tapForBattle){attacker.tapped=true;defender.tapped=true;}
 const attackPower=effectivePower(attacker),defensePower=effectivePower(defender);
 if(attackPower>defensePower){removeFrom(defenderField,defender);S.grave.push(defender);return attacker.name+"が"+defender.name+"とのバトルに勝利！"}
 if(attackPower<defensePower){removeFrom(attackerField,attacker);S.grave.push(attacker);return defender.name+"がバトルに勝利！"}
 removeFrom(attackerField,attacker);removeFrom(defenderField,defender);S.grave.push(attacker,defender);return "相打ち！両方のクリーチャーが墓地へ。"
}
function continueShieldQueue(){
 if(!pendingShieldQueue)return;
 const q=pendingShieldQueue;
 while(q.remaining>0&&q.ownerShield.length){
  const shield=q.ownerShield.pop();q.remaining--;
  const result=shieldBreak(q.defender,shield);q.log+=" "+result;
  if(pendingTrigger){message(q.log);render();return}
 }
 const log=q.log;pendingShieldQueue=null;
 if(q.done)q.done(log);else{message(log);render()}
}
function startShieldBreaks(defender,count,log,done){
 const ownerShield=defender==="you"?S.myShields:S.cpuShields;
 pendingShieldQueue={defender,ownerShield,remaining:count,log,done};
 continueShieldQueue()
}
function resolveGalawald(targetId){
 if(!pendingGalawald)return;
 const pending=pendingGalawald;pendingGalawald=null;
 const own=pending.owner==="you"?S.myField:S.cpuField,foe=pending.owner==="you"?S.cpuField:S.myField;
 const attacker=own.find(c=>c.id===pending.card.id);
 const defender=foe.find(c=>c.id===targetId);
 let won=false;
 if(attacker&&defender){const before=foe.includes(defender);const result=battle(attacker,defender,own,foe,false);won=before&&!foe.includes(defender)&&own.includes(attacker);message(pending.card.name+"の能力："+result)}
 else message(pending.card.name+"の能力を使用しなかったよ。");
 if(won){const deck=pending.owner==="you"?S.myDeck:S.cpuDeck,hand=pending.owner==="you"?S.hand:S.cpuHand;if(deck.length)hand.push(deck.pop());else S.winner=pending.owner==="you"?"cpu":"you";message(pending.card.name+"がバトルに勝利！カードを1枚引いたよ。")}
 if(pending.afterAttack&&pending.owner==="you"&&!S.winner){const target=pending.afterAttack.target;const a=S.myField.find(c=>c.id===pending.card.id);if(a){if(target==="player"){if(S.cpuShields.length){const breaks=Math.min(a.tBreaker?3:a.wBreaker?2:1,S.cpuShields.length);startShieldBreaks("cpu",breaks,"攻撃を続行！シールドを"+breaks+"枚ブレイク！",null)}else{S.winner="you";message("ダイレクトアタック成功！あなたの勝利！")}}else{const d=S.cpuField.find(c=>c.id===target&&c.tapped);if(d)message("攻撃を続行！"+battle(a,d,S.myField,S.cpuField,false));}}}
 render();
}
function attack(id,target){
 if(S.player!=="you"||S.winner||pendingTrigger||pendingBlock||pendingGalawald||S.phase!=="battle")return;
 const a=S.myField.find(c=>c.id===id);if(!a||a.tapped||(a.summoned&&!a.speedAttacker))return;
 if(a.galawald&&!a._galawaldAttackUsed){
  a._galawaldAttackUsed=true;a.tapped=true;pendingGalawald={owner:"you",card:a,afterAttack:{target}};message(a.name+"の攻撃時能力！相手クリーチャーとバトルさせる？");render();return
 }
 a._galawaldAttackUsed=false;
 a.tapped=true;
 const blocker=S.cpuField.find(c=>c.kind==="ブロッカー"&&!c.tapped);
 const attackPower=effectivePower(a);const cpuShouldBlock=blocker && (blocker.power>=attackPower && (S.cpuShields.length<=2 || blocker.power>attackPower));
 if(cpuShouldBlock){
  blocker.tapped=true;
  const result=battle(a,blocker,S.myField,S.cpuField);
  message("CPUがブロッカー「"+blocker.name+"」でブロック！"+result);selectedField=null;render();return
 }
 if(target==="player"){
  if(S.cpuShields.length){const breaks=Math.min(a.tBreaker?3:a.wBreaker?2:1,S.cpuShields.length);startShieldBreaks("cpu",breaks,"シールドを"+breaks+"枚ブレイク！",null)}
  else{S.winner="you";message("ダイレクトアタック成功！あなたの勝利！")}
 }else{
  const d=S.cpuField.find(c=>c.id===target&&c.tapped);
  if(!d){a.tapped=false;message("攻撃できるのはタップされている相手クリーチャーだよ。")}
  else message(battle(a,d,S.myField,S.cpuField))
 }
 selectedField=null;render()
}
function completeCpuTurn(log){
 if(pendingTrigger){cpuFinishLog=log;render();return}
 cpuFinishLog=null;
 if(!S.winner){
  S.myMana.forEach(c=>c.tapped=false);S.myField.forEach(c=>{c.tapped=false;c.summoned=false;c._galawaldAttackUsed=false;if(c.kirimomiTempSpeed){c.speedAttacker=false;c.kirimomiTempSpeed=false}});
  S.player="you";S.phase="main";S.mainActionStarted=false;S.turn++;S.drawn=true;S.charged=false;
  if(S.myDeck.length)S.hand.push(S.myDeck.pop());
  else{S.winner="cpu";message("あなたの山札がなくなったためCPUの勝利！");render();return}
  message(log+" あなたのターン！カードを1枚自動で引いたよ。マナがアンタップしたよ。");
 }else message(log);
 render()
}
function resolveCpuAttack(attacker,log){
 const blocker=S.myField.find(c=>c.kind==="ブロッカー"&&!c.tapped);
 if(blocker){
  pendingBlock={attackerId:attacker.id,blockerId:blocker.id,blockerName:blocker.name};
  cpuFinishLog=log;message("CPUの攻撃！ブロッカーを使うか選んでね。");render();return
 }
 if(S.myShields.length){const breaks=Math.min(attacker.tBreaker?3:attacker.wBreaker?2:1,S.myShields.length);startShieldBreaks("you",breaks,log+" CPUの攻撃！シールドを"+breaks+"枚ブレイクされた。",completeCpuTurn)}
 else{S.winner="cpu";log+=" CPUのダイレクトアタック！CPUの勝利。";completeCpuTurn(log)}
}
function resolvePlayerBlock(shouldBlock){
 if(!pendingBlock)return;
 const pending=pendingBlock;pendingBlock=null;
 const attacker=S.cpuField.find(c=>c.id===pending.attackerId);
 const blocker=S.myField.find(c=>c.id===pending.blockerId);
 let log=cpuFinishLog||"CPUは攻撃したよ。";
 if(shouldBlock&&attacker&&blocker&&!blocker.tapped){
  log+=" あなたのブロッカー「"+blocker.name+"」がブロック！"+battle(attacker,blocker,S.cpuField,S.myField);
 }else if(S.myShields.length){
  const breaks=Math.min(attacker.wBreaker?2:1,S.myShields.length);startShieldBreaks("you",breaks,log+" ブロックせず、シールドを"+breaks+"枚ブレイクされた。",completeCpuTurn);return;
 }else{S.winner="cpu";log+=" ブロックせず、ダイレクトアタックを受けた！CPUの勝利。"}
 completeCpuTurn(log)
}
function cpuTurn(){
 if(S.player!=="you"||S.winner||pendingTrigger||pendingBlock||S.phase!=="battle")return;
 S.player="cpu";S.phase="main";message("CPUのターン。");render();
 cpuTimer=setTimeout(()=>{
  S.cpuMana.forEach(c=>c.tapped=false);S.cpuField.forEach(c=>{c.tapped=false;c.summoned=false;c._galawaldAttackUsed=false});
  if(S.cpuDeck.length)S.cpuHand.push(S.cpuDeck.pop());else{S.winner="you";message("CPUの山札がなくなった！あなたの勝利！");render();return}
  if(S.cpuMana.length<10&&S.cpuHand.length){const m=S.cpuHand.pop();m.tapped=false;S.cpuMana.push(m)}
  const ready=S.cpuMana.filter(c=>!c.tapped).length;
  const affordable=S.cpuHand.filter(c=>effectiveSummonCost(c,"cpu")<=ready&&c.kind!=="呪文"&&!c.evolution).sort((a,b)=>b.power-a.power)[0];
  if(affordable&&S.cpuField.length<7){const cost=effectiveSummonCost(affordable,"cpu");S.cpuHand.splice(S.cpuHand.indexOf(affordable),1);tapMana(S.cpuMana,cost);enterBattleZone("cpu",affordable)}
  S.phase="battle";
  const attacker=S.cpuField.find(c=>c.mustAttack&&(!c.summoned||c.speedAttacker)&&!c.tapped)||S.cpuField.find(c=>(!c.summoned||c.speedAttacker)&&!c.tapped);
  if(attacker){attacker.tapped=true;resolveCpuAttack(attacker,"CPUはターンを進めたよ。");}
  else completeCpuTurn("CPUはターンを進めたよ。");
 },650)
}
function showTitle(){
 if(cpuTimer)clearTimeout(cpuTimer);
 cpuTimer=null;S=null;selected=null;selectedField=null;pendingTrigger=null;pendingBlock=null;pendingShieldQueue=null;pendingSpell=null;pendingEntryEffect=null;pendingEvolution=null;pendingFireSpell=null;pendingGalawald=null;cpuFinishLog=null;
 $("gameScreen").hidden=true;$("titleScreen").hidden=false;
}
function startGame(mode){
 if(mode!=="cpu")return;
 if(window.DMDeck.getSelectedDeck().cardIds.length!==40){alert("デッキを40枚にしてから対戦を始めてね。");return}
 $("titleScreen").hidden=true;$("gameScreen").hidden=false;
 newGame();
}
window.startGame=startGame;
$("cpuMode").onclick=()=>startGame("cpu");
$("backToTitle").onclick=showTitle;
$("endTurn").onclick=advancePhase;$("restart").onclick=newGame;
$("hand").addEventListener("click",e=>{if(Date.now()<suppressCardClickUntil)return;const el=e.target.closest(".card");if(!el)return;selected=el.dataset.id;selectedField=null;render()});

let longPressTimer=null,longPressTarget=null,longPressStartX=0,longPressStartY=0,suppressCardClickUntil=0;
function bindCardLongPress(container,getCards){
 container.addEventListener("pointerdown",e=>{
  const el=e.target.closest(".card");if(!el)return;
  clearTimeout(longPressTimer);longPressTarget=el;
  longPressStartX=e.clientX;longPressStartY=e.clientY;
  const id=el.dataset.id;
  longPressTimer=setTimeout(()=>{
   const card=getCards().find(c=>c.id===id);
   if(card){suppressCardClickUntil=Date.now()+900;showCardDetail(card)}
  },550);
 });
 const cancel=()=>{clearTimeout(longPressTimer);longPressTimer=null;longPressTarget=null};
 container.addEventListener("pointermove",e=>{
  if(!longPressTarget)return;
  if(Math.abs(e.clientX-longPressStartX)>12||Math.abs(e.clientY-longPressStartY)>12)cancel();
 });
 container.addEventListener("pointerup",cancel);
 container.addEventListener("pointercancel",cancel);
 container.addEventListener("contextmenu",e=>{if(e.target.closest(".card"))e.preventDefault()});
}
bindCardLongPress($("hand"),()=>S.hand);
bindCardLongPress($("myField"),()=>S.myField);
bindCardLongPress($("cpuField"),()=>S.cpuField);

$("closeZoneModal").onclick=()=>$("zoneModal").hidden=true;
$("zoneModal").addEventListener("click",e=>{if(e.target===$("zoneModal")&&!pendingTrigger)$("zoneModal").hidden=true});

$("openMyMana").onclick=()=>openZone("あなたのマナゾーン",S.myMana);
$("openCpuMana").onclick=()=>openZone("CPUのマナゾーン",S.cpuMana);
$("openMyGrave").onclick=()=>openZone("あなたの墓地",S.grave.filter(c=>c.owner!=="cpu"));
$("openCpuGrave").onclick=()=>openZone("CPUの墓地",S.grave.filter(c=>c.owner==="cpu"));
$("myField").addEventListener("click",e=>{if(Date.now()<suppressCardClickUntil)return;const el=e.target.closest(".battleCard");if(!el){if(!e.target.closest(".card"))openZone("あなたのバトルゾーン",S.myField);return}handleFieldCardTap(el.dataset.id,S.myField,true)});
$("cpuField").addEventListener("click",e=>{if(Date.now()<suppressCardClickUntil)return;const el=e.target.closest(".battleCard");if(!el){if(!e.target.closest(".card"))openZone("CPUのバトルゾーン",S.cpuField);return}handleFieldCardTap(el.dataset.id,S.cpuField,false)});
function advancePhase(){
 if(S.player!=="you"||S.winner||pendingTrigger||pendingBlock||pendingSpell||pendingEntryEffect||pendingEvolution||pendingFireSpell)return;
 if(S.phase==="main"){
  S.phase="battle";selected=null;selectedField=null;
  message("バトルフェイズに移行したよ。メインフェイズには戻れないよ。");render();return;
 }
 const mustAttack=S.myField.find(c=>c.mustAttack&&!c.tapped&&(!c.summoned||c.speedAttacker));
 if(mustAttack){message("「"+mustAttack.name+"」は可能なら毎ターン攻撃しなければならないよ。先にこのクリーチャーで攻撃してね。");selectedField=mustAttack.id;selected=null;render();return}
 cpuTurn();
}
showTitle();