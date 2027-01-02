/* Compact house rules. State is JSON-serializable so a shot can be undone. */
(part => { (globalThis.Parts ||= []).push(part); part(); })(() => {
  'use strict';
  const poolRule = 'Sau khi chạm đúng bi, phải có bi vào lỗ hoặc chạm băng. Khi phá, nếu không có bi vào lỗ, ít nhất 4 bi mục tiêu phải chạm băng.';
  const foulRule = 'Chạm sai bi, không đủ băng hoặc làm rơi bi cái là lỗi. Người đánh tiếp được đặt lại bi cái trên bàn.';
  const pushRule = 'Push out: chỉ có ở cú đánh ngay sau cú phá hợp lệ. Bấm Push out rồi đánh; cú này không bắt buộc chạm bi nhỏ nhất trước hay chạm băng, bi mục tiêu vào lỗ không được tính. Sau đó đối thủ chọn đánh tiếp hoặc bấm Trả lại để bạn đánh tiếp. Bi cái rơi lỗ hoặc bi văng khỏi bàn vẫn là lỗi.';
  const guardRule = 'Đánh thủ bình thường thì không cần báo: chạm đúng bi, đủ băng là hợp lệ và đổi lượt.';
  const homeRule = 'Phá đủ bếp (tùy chọn): cú phá phải có ít nhất 3 bi mục tiêu vào lỗ hoặc về chạm vạch bếp, là vạch ngang chỗ đặt bi cái. Thiếu thì đổi lượt, đánh tiếp thế bi đang có. Bi thắng vào ở cú phá đó được đặt lại.';
  const rotation3 = ['6','9','10'];
  const eightRules = [
    'Sau cú phá, bàn vẫn mở. Bi đầu tiên vào lỗ ở cú đánh hợp lệ tiếp theo sẽ xác định nhóm trơn (1–7) và sọc (9–15).',
    'Chạm bi nhóm mình trước. Vào bi của mình thì đánh tiếp. Dọn hết nhóm rồi đánh bi 8 ở cú riêng để thắng.',
    'Bi 8 vào khi phá sẽ được đặt lại. Ở các cú sau, vào bi 8 sớm hoặc kèm lỗi là thua.',
    poolRule, foulRule, guardRule
  ];
  const rotation = 'Chạm bi có số nhỏ nhất trên bàn trước. Khi có bi mục tiêu vào lỗ hợp lệ, bạn được đánh tiếp.';
  const caromRule = 'Mỗi cú thành công ghi 1 điểm và được đánh tiếp. Một người đánh bi trắng, người kia đánh bi vàng. Cú khai cuộc phải chạm đỏ trước.';
  const info = {
    '6': {name: '6 bi', desc: 'Ván nhanh, chạm số nhỏ trước', rules: [
      rotation, 'Đưa bi 6 vào lỗ hợp lệ để thắng, kể cả khi đánh phối hợp hoặc phá. Nếu vào bi 6 kèm lỗi hoặc ở cú push out, bi 6 được đặt lại.', poolRule, foulRule, pushRule, guardRule
    ]},
    '8': {name: '8 bi', desc: 'Chọn trơn hoặc sọc, kết thúc với bi 8', rules: [
      ...eightRules, 'Phiên bản này không cần gọi lỗ. Hàng bi dưới tên cho biết nhóm của mỗi người còn những bi nào.'
    ]},
    '9': {name: '9 bi', desc: 'Đánh phối hợp để ăn sớm bi 9', rules: [
      rotation, 'Thắng khi đưa bi 9 vào lỗ hợp lệ, kể cả khi phá hoặc đánh phối hợp. Bi 9 vào kèm lỗi hoặc ở cú push out sẽ được đặt lại.',
      'Xếp bi: bi 1 ở đầu, bi 9 ở giữa, bi 2 ở cuối, các bi khác ngẫu nhiên.',
      'Xếp thấp: bi 1 nằm trên điểm xếp. Bi cái đặt ở đâu sau vạch cũng được. Xếp cao: bi 9 nằm trên điểm xếp, bi cái phải đặt trong ô phá (break box), rộng khoảng 23 cm mỗi bên tính từ giữa bàn.',
      poolRule, homeRule, foulRule, pushRule, guardRule, 'Bản rút gọn không có luật thua sau ba lỗi liên tiếp.'
    ]},
    '10': {name: '10 bi', desc: 'Chạm số nhỏ trước, để bi 10 cuối cùng', rules: [
      rotation, 'Bạn chỉ thắng khi bi 10 là bi mục tiêu duy nhất còn lại trước cú đánh. Bi 10 vào sớm hoặc kèm lỗi sẽ được đặt lại.',
      'Có chỉ lỗ: từ sau cú phá phải chọn bi và lỗ trước khi đánh. Chỉ khi đúng bi vào đúng lỗ mới được đánh tiếp hoặc thắng. Bi vào chỗ khác vẫn nằm trong lỗ và đổi lượt. Riêng bi 10 được đặt lại.',
      'Không chỉ lỗ: bi mục tiêu nào vào lỗ hợp lệ cũng được đánh tiếp.',
      poolRule, homeRule, foulRule, pushRule, guardRule, 'Bản rút gọn không có luật thua sau ba lỗi liên tiếp.'
    ]},
    chinese: {name: 'Chinese Pool', desc: '8 bi trên bàn lỗ hẹp', rules: [
      'Lỗ hẹp hơn bàn Pool nên cần ngắm kỹ hơn, nhất là khi cắt mỏng.', ...eightRules,
      'Bản rút gọn dùng điều kiện phá của 8 bi và không cần gọi lỗ.'
    ]},
    snooker: {name: 'Snooker', desc: 'Đánh xen kẽ bi đỏ và bi màu', rules: [
      'Mỗi bi đỏ được 1 điểm. Vào đỏ thì chọn một bi màu. Sau cú đánh màu, đặt lại bi màu đã vào lỗ rồi quay về đỏ.',
      'Sau bi đỏ cuối và lượt đánh màu kế tiếp, dọn lần lượt vàng (2), xanh lá (3), nâu (4), xanh dương (5), hồng (6), đen (7).',
      'Chạm sai bi đầu tiên, đánh trượt mọi bi hoặc đưa nhầm bi vào lỗ bị phạt 4–7 điểm. Đối thủ nhận điểm phạt. Khi chơi một mình, điểm bị trừ đến mức 0.',
      'Đánh hết bi thì ai nhiều điểm hơn thắng. Nếu hòa, đặt lại bi đen để phân thắng bại.',
      'Bản rút gọn tự chọn màu theo bi chạm đầu tiên, bỏ luật bi tự do và đánh lại. Nếu rơi bi cái, được đặt lại trên cả bàn.'
    ]},
    carom: {name: 'Carom tự do', desc: 'Chạm cả hai bi trong một cú', rules: [
      'Đánh bi cái chạm lần lượt cả hai bi còn lại trong một cú. Không bắt buộc chạm băng.',
      caromRule, 'Chạm mốc 10 điểm để thắng. Bản này không giới hạn số lần ghi điểm ở góc bàn.'
    ]},
    three: {name: 'Carom 3 băng', desc: 'Chạm đủ ba băng trước bi thứ hai', rules: [
      'Bi cái phải chạm cả hai bi còn lại. Trước lần đầu chạm bi mục tiêu thứ hai, bi cái phải chạm băng ít nhất 3 lần.',
      'Các lần chạm băng trước bi thứ nhất cũng được tính. Có thể chạm cùng một băng nhiều lần.',
      caromRule, 'Chạm mốc 5 điểm để thắng.'
    ]},
    practice: {name: 'Tự do', desc: 'Luyện đường bi không giới hạn thứ tự', rules: [
      'Đưa 8 bi mục tiêu vào lỗ theo thứ tự tùy ý. Mỗi bi được 1 điểm, kể cả khi bi cái cũng rơi.',
      'Rơi bi cái thì đặt lại và tiếp tục. Khi chơi hai người, đổi lượt khi đánh hụt hoặc rơi bi cái. Ai nhiều điểm hơn khi bàn trống sẽ thắng.'
    ]}
  };

  const solid = 'Trơn', stripe = 'Sọc';
  const groupOf = id => id > 0 && id < 8 ? solid : id > 8 && id <= 15 ? stripe : '';
  const isEight = mode => mode === '8' || mode === 'chinese';
  const isCarom = mode => mode === 'carom' || mode === 'three';
  const colors = ['Vàng', 'Xanh lá', 'Nâu', 'Xanh dương', 'Hồng', 'Đen'];
  const spots = [[207,331],[207,169],[207,250],[500,250],[750,250],[911,250]];
  const racks = {
    '6': [1,5,2,3,6,4],
    '8': [1,10,3,5,8,12,14,2,9,6,4,11,15,7,13],
    '9': [1,3,6,4,9,5,7,8,2],
    '10': [1,6,5,4,10,3,2,7,8,9]
  };
  const ball = (id,x,y) => ({id,x,y,vx:0,vy:0,out:false});
  // turn: who breaks. In carom each player keeps a ball, and the first one stands aside.
  // high: nine ball with the 9 on the foot spot instead of the 1, two rows further up the table.
  function rack(mode, turn = 0, high = false) {
    if (isCarom(mode)) return [ball(0,250,turn ? 250 : 316), ball(1,250,turn ? 316 : 250), ball(2,750,250)];
    if (mode === 'practice') return [
      ball(0,240,250), ball(1,620,125), ball(2,455,360), ball(3,165,110),
      ball(4,840,290), ball(5,295,410), ball(6,715,385), ball(7,425,85), ball(8,680,245)
    ];
    const snooker = mode === 'snooker';
    const balls = snooker ? [ball(0,167,195), ...spots.map(([x,y],i)=>ball(16+i,x,y))] : [ball(0,240,250)];
    const ids = snooker ? Array.from({length:15},(_,i)=>i+1) : racks[mode === 'chinese' ? '8' : mode];
    const d = 2 * Physics.r + 0.035;
    const x0 = snooker ? 750 + d + 1 : mode === '9' && high ? 750 - 2*d*Math.sqrt(.75) : 750;
    for (let row=0, i=0; i < ids.length; row++) {
      const n = mode === '9' ? 3 - Math.abs(2-row) : row + 1;
      for (let j=0; j<n; j++)
        balls.push(ball(ids[i++], x0+row*d*Math.sqrt(.75), 250+(j-(n-1)/2)*d));
    }
    return balls.sort((a,b)=>a.id-b.id);
  }
  // calls: ten ball with called pockets. home: the break has to bring three balls home.
  function start(mode, solo = true, turn = 0, {calls = false, home = false, high = false} = {}) {
    const s = {mode,solo,high:mode === '9' && !!high,balls:rack(mode,turn,high),turn,cueId:0,score:[0,0],groups:['',''],
      target:'',over:false,winner:null,inHand:false,opening:true,phase:mode === 'snooker' ? 'red' : '',
      calls:mode === '10' && !!calls, home:(mode === '9' || mode === '10') && !!home, call:null};
    refresh(s);
    return s;
  }

  // The physics engine has already removed this shot's potted balls. Include
  // them when evaluating which targets were legal at the start of the shot.
  function legalIds(s, justPotted = []) {
    if (s.over) return [];
    const ids = s.balls.filter(b=>b.id!==s.cueId && (!b.out || justPotted.includes(b.id))).map(b=>b.id);
    if (isCarom(s.mode)) return s.opening ? [2] : ids;
    if (s.mode === 'practice') return ids;
    if (s.mode === 'snooker') {
      if (s.phase === 'red') return ids.filter(id=>id<=15);
      if (s.phase === 'color') return ids.filter(id=>id>15);
    }
    if (isEight(s.mode)) {
      const group = s.groups[s.turn];
      const options = ids.filter(id=>id!==8 && (!group || groupOf(id)===group));
      return options.length ? options : ids.filter(id=>id===8);
    }
    return ids.length ? [Math.min(...ids)] : [];
  }
  function refresh(s) {
    s.cueId = isCarom(s.mode) ? s.turn : 0;
    const first = legalIds(s)[0];
    if (s.over) {s.target='Hết ván'; s.inHand=false;}
    else if (s.mode === 'practice') s.target='Bi bất kỳ';
    else if (isCarom(s.mode)) s.target = s.opening ? 'Chạm đỏ trước' : s.mode === 'three' ? 'Đủ 3 băng' : 'Chạm cả 2 bi';
    else if (s.mode === 'snooker') s.target = s.phase==='red' ? 'Bi đỏ' : s.phase==='color' ? 'Bi màu' : colors[first-16]+' · '+(first-14);
    else if (isEight(s.mode)) s.target = s.opening ? 'Phá bi' : first===8 ? 'Bi số 8' : s.groups[s.turn] || 'Bàn mở';
    else s.target = 'Bi số '+first;
  }

  function spot(s,id) {
    const b = s.balls.find(b=>b.id===id);
    const [x,y] = id===0 ? (s.mode==='snooker' ? [167,195] : [240,250]) : spots[id-16] || [750,250];
    const d = Physics.r * 2 + .15;
    const clear = (a,c) => s.balls.every(other=>other===b || other.out || Math.hypot(other.x-a, other.y-c)>=d);
    let px=x, py=y;
    if (!clear(x,y)) {
      const alt = id>15 && [...spots].reverse().find(p=>clear(...p));
      if (alt) [px,py]=alt;
      else {
        // More than 22 diameters fit along this line, even on a full table.
        for (let delta=1; delta<1000; delta++) {
          if (x+delta<1000-d && clear(x+delta,y)) {px=x+delta; break;}
          if (x-delta>d && clear(x-delta,y)) {px=x-delta; break;}
        }
      }
    }
    Object.assign(b,ball(id,px,py));
  }
  function result(message,success=false,foul=false) {return {message,success,foul};}
  function end(s,winner) {s.winner=winner; s.over=true;}
  function onPoints(s) {end(s,s.solo ? 0 : s.score[0]===s.score[1] ? null : s.score[0]>s.score[1] ? 0 : 1);}
  function practice(s,pots,scratch) {
    s.score[s.turn]+=pots.length;
    if (scratch) {spot(s,0); s.inHand=true;}
    if (!legalIds(s).length) {onPoints(s); return result('Đã dọn hết bàn!',true);}
    if (scratch) return result('Bi cái vào lỗ. Đặt lại để đánh tiếp.');
    return result(pots.length ? 'Vào '+pots.length+' bi!' : 'Chưa có bi vào lỗ.',pots.length>0);
  }
  function carom(s,q) {
    if (s.opening && q.first!==2) return result('Khai cuộc cần chạm bi đỏ trước.',false,true);
    const second = q.hits.find(h=>h.id!==q.first && h.id!==s.cueId);
    if (!second) return result('Bi cái chưa chạm đủ hai bi.');
    if (s.mode==='three' && second.rails<3) return result('Mới chạm '+second.rails+'/3 băng trước bi thứ hai.');
    const goal = s.mode==='three' ? 5 : 10;
    if (++s.score[s.turn]>=goal) end(s,s.turn);
    return result(s.over ? 'Đã đạt '+goal+' điểm!' : 'Chạm đủ! +1 điểm.',true);
  }
  function snooker(s,q,legal,pots,scratch) {
    const red = s.phase==='red', color = s.phase==='color';
    const value = id => id ? Math.max(1,id-14) : 0;
    const lastBlack = !red && !color && legal[0]===21;
    const foul = scratch || !legal.includes(q.first) || pots.some(id=>red ? id>15 : id!==q.first);
    const scored = !foul && pots.length>0;
    const points = foul ? Math.max(4, color ? 0 : value(legal[0]), value(q.first), ...pots.map(value)) :
      pots.reduce((sum,id)=>sum+value(id),0);
    if (foul) {
      if (s.solo) s.score[0]=Math.max(0,s.score[0]-points);
      else s.score[1-s.turn]+=points;
    } else s.score[s.turn]+=points;
    for (const id of pots.filter(id=>id>15).sort((a,b)=>b-a)) if (color || foul) spot(s,id);
    if (scratch) {spot(s,0); s.inHand=true;}
    const redsLeft = s.balls.some(b=>b.id>0 && b.id<=15 && !b.out);
    s.phase = red && scored ? 'color' : redsLeft ? 'red' : 'clear';
    if (lastBlack && (scored || (foul && !s.solo))) {
      if (!s.solo && s.score[0]===s.score[1]) {
        spot(s,21); spot(s,0); s.inHand=true;
        return result('Hòa điểm. Đánh lại bi đen!',false,foul);
      }
      onPoints(s);
    }
    if (foul) return result((scratch ? 'Rơi bi cái' : !q.first ? 'Đánh hụt' : 'Sai bi')+' · Phạt '+points+' điểm.',false,true);
    return result(scored ? '+'+points+' điểm!' : 'Chưa có bi vào lỗ.',scored);
  }

  function eight(s,legal,pots,fault) {
    const black = pots.includes(8);
    if (black && s.opening) spot(s,8);
    const firstGroup = pots.find(id=>id!==8);
    if (!s.opening && !s.groups[s.turn] && !fault && firstGroup && !black) {
      s.groups[s.turn]=groupOf(firstGroup);
      s.groups[1-s.turn]=groupOf(firstGroup)===solid ? stripe : solid;
    }
    if (s.groups[0]) {
      for (const i of [0,1]) s.score[i]=s.balls.filter(b=>b.out && groupOf(b.id)===s.groups[i]).length;
    }
    if (black && !s.opening) {
      const won = !fault && legal.includes(8);
      end(s,won ? s.turn : 1-s.turn);
      if (won) s.score[s.turn]=8;
      return result(won ? 'Vào bi 8 hợp lệ!' : !legal.includes(8) ? 'Bi 8 vào quá sớm. Thua ván.' : 'Vào bi 8 kèm lỗi. Thua ván.',won,!won);
    }
    if (fault) return result(fault,false,true);
    if (s.opening && black) return result('Đặt lại bi 8. Bạn được đánh tiếp.',true);
    const made = s.opening ? pots.length : pots.filter(id=>groupOf(id)===s.groups[s.turn]).length;
    return result(made ? 'Vào '+made+' bi'+(s.opening?'! Bàn vẫn mở.':' nhóm '+s.groups[s.turn].toLowerCase()+'!') :
      pots.length ? 'Chỉ vào bi của đối thủ.' : 'Chưa có bi vào lỗ.',made>0);
  }
  // Six, nine and ten ball. s.push: this is the shot right after a legal break, the only
  // one that may be called a push out: it need not meet the lowest ball nor a rail, and
  // then the other player chooses who goes on (s.offer).
  // s.call, made before the shot: {push} or, with calls, {id, pocket}. 'free' takes
  // any ball in any pocket: the computer weighs its shots that way and names them later.
  function pool(s,q,legal,pots,scratch) {
    const push = !!s.push && !!s.call?.push, named = s.calls && !s.opening && !push && s.call!=='free';
    const right = !named || q.pots.some(p=>p.id===s.call?.id && p.pocket===s.call?.pocket);
    const rails = new Set(q.railBalls.filter(id=>id!==0)).size;
    const flown = q.flown.length ? q.flown.includes(0) ? 'Bi cái văng khỏi bàn.' : 'Bi văng khỏi bàn.' : '';
    const fault = flown ? flown : scratch ? 'Bi cái vào lỗ.' : q.first==null ? 'Bi cái chưa chạm bi nào.' :
      !legal.includes(q.first) ? (legal.length===1 ? 'Cần chạm bi '+legal[0]+' trước.' : 'Chạm sai nhóm bi.') :
      !pots.length && s.opening && rails<4 ? 'Phá thiếu băng ('+rails+'/4 bi).' :
      !pots.length && !q.railsAfter ? 'Thiếu băng sau khi chạm bi.' : '';
    if (scratch) spot(s,0);
    if (push && !flown && !scratch) {
      const key=Number(s.mode), again=pots.includes(key);
      if (again) spot(s,key);
      s.offer=!s.solo;
      return result('Push out'+(pots.length ? ', bi vào lỗ không được tính' : '')+'.'+(again ? ' Bi '+key+' được đặt lại.' : ''));
    }
    if (fault) s.inHand=true;
    if (isEight(s.mode)) return eight(s,legal,pots,fault);
    const key=Number(s.mode), keyPotted=pots.includes(key);
    const early = key===10 && legal[0]!==10;
    const back = new Set([...q.home,...pots].filter(id=>id!==0)).size, weak = s.opening && s.home && back<3;
    const lost = keyPotted && !fault && !early && (weak || named && !(right && s.call?.id===key));
    if (keyPotted && (fault || early || lost)) spot(s,key);
    if (fault) return result(fault,false,true);
    if (weak) return result('Phá chưa đủ bếp ('+back+'/3 bi).'+(lost ? ' Bi '+key+' được đặt lại.' : ''));
    if (named && pots.length && !right) return result(lost ? 'Bi 10 vào sai lỗ đã chỉ, được đặt lại.' : 'Bi vào không đúng lỗ đã chỉ. Đổi lượt.');
    const made = pots.length - Number(keyPotted && (early || lost));
    if (keyPotted && !early && !lost) {
      end(s,s.turn);
      return result('Vào bi '+key+' hợp lệ!',true);
    }
    if (keyPotted) return result(lost ? 'Bi 10 không được chỉ, đã đặt lại.' : 'Bi 10 vào sớm, đã đặt lại.',made>0);
    return result(made ? named ? 'Vào đúng lỗ đã chỉ!' : 'Vào '+made+' bi!' : 'Chưa có bi vào lỗ.',made>0);
  }

  function finish(s,report) {
    if (s.over) return result('Ván đã kết thúc.');
    const q = {first:null,potted:[],pots:[],railBalls:[],railsAfter:0,hits:[],flown:[],home:[],...report};
    const legal = legalIds(s,q.potted);
    const pots = q.potted.filter(id=>id!==s.cueId && !(s.mode==='practice' && q.flown.includes(id)));
    const scratch = q.potted.includes(s.cueId);
    s.inHand=false; s.offer=false;
    const broke = s.opening && rotation3.includes(s.mode);
    const feedback = isCarom(s.mode) ? carom(s,q) : s.mode==='practice' ? practice(s,pots,scratch) :
      s.mode==='snooker' ? snooker(s,q,legal,pots,scratch) : pool(s,q,legal,pots,scratch);
    if (!feedback.success && !s.over && !s.solo) s.turn=1-s.turn;
    s.opening=false; s.call=null;
    s.push=broke && !feedback.foul && !s.over && !s.solo;
    refresh(s);
    return feedback;
  }
  // Time is up: the other player goes on, in pool with the cue ball in hand.
  function pass(s) {
    if (s.over) return;
    if (s.mode==='snooker') {
      s.score[1-s.turn]+=4;
      if (s.phase==='color') s.phase=s.balls.some(b=>b.id>0 && b.id<=15 && !b.out) ? 'red' : 'clear';
    }
    s.turn=1-s.turn; s.call=null; s.offer=s.push=false;
    s.inHand=!s.opening && !isCarom(s.mode);
    refresh(s);
  }
  // After a push out the other player may refuse the table: whoever pushed shoots again.
  function giveBack(s) {
    if (!s.offer || s.over) return false;
    s.turn=1-s.turn; s.offer=false; s.call=null;
    refresh(s);
    return true;
  }
  // The other player gives away what is left of the rack.
  function concede(s,w) { if (!s.over) {end(s,w); s.offer=s.push=false; refresh(s);} }
  // A state that comes from another phone: only what makes sense is taken over.
  function revive(s) {
    const own = Object.keys(info).find(mode=>mode===s?.mode), seat = v => v===1 ? 1 : 0;
    if (!own) return null;
    const t = start(own,false,seat(s.turn),{calls:s.calls,home:s.home,high:s.high}), one = (v,list) => list.includes(v) ? v : list[0];
    for (const b of t.balls) {
      const o = Array.isArray(s.balls) && s.balls.find(o=>o?.id===b.id);
      if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return null;
      Object.assign(b,{x:o.x,y:o.y,out:!!o.out});
    }
    t.score=[0,1].map(i=>Math.round(+s.score?.[i]) || 0);
    t.groups=[0,1].map(i=>one(s.groups?.[i],['',solid,stripe]));
    t.phase=own==='snooker' ? one(s.phase,['red','color','clear']) : '';
    t.opening=!!s.opening; t.inHand=!!s.inHand; t.offer=!!s.offer; t.push=!!s.push && rotation3.includes(own);
    refresh(t);
    if (s.over) {t.over=true; t.winner=s.winner===null ? null : seat(s.winner); refresh(t);}
    return t;
  }
  globalThis.Rules = {start, rack, finish, pass, giveBack, concede, revive, legalIds, info};
});
