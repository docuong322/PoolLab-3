/* Practice positions: a few to start with and those the player has arranged.
   Balls are written as [number, x, y]; 0 is the cue ball. The bed is 1000 by 500. */
(() => {
  'use strict';
  const MOST = 12;
  const ready = [
    {id: 'pen', name: 'Sút pen', info: 'Bi trên điểm chấm, cắt vào lỗ góc', balls: [[0, 250, 250], [1, 750, 250]]},
    {id: 'straight', name: 'Bi thẳng dài', info: 'Ba điểm thẳng hàng vào lỗ góc', balls: [[0, 400, 200], [1, 700, 350]]},
    {id: 'rail', name: 'Bi sát băng', info: 'Bi nằm sát băng dài', balls: [[0, 440, 110], [1, 720, 12]]},
    {id: 'side', name: 'Cắt lỗ giữa', info: 'Góc hẹp vào lỗ giữa', balls: [[0, 640, 330], [1, 545, 130]]},
    {id: 'jump', name: 'Nhảy bi', info: 'Bay qua bi 8 để vào bi 1', kind: 'jump', balls: [[0, 300, 150], [8, 474, 237], [1, 880, 440]]},
    {id: 'jump2', name: 'Nhảy bi gần', info: 'Bi cản cách 3 cm, dựng cơ thật dốc', kind: 'jump', el: 60, balls: [[0, 62, 200], [8, 95, 212], [1, 330, 297]]},
    {id: 'masse', name: 'Masse', info: 'Bi cái cong vòng qua bi 8 vào bi 1', kind: 'masse', el: 50, sx: .9, turn: -.52, power: .45, balls: [[0, 80, 220], [8, 58, 123], [1, 24, 30]]},
    {id: 'three', name: 'Điều 3 bi', info: 'Vào 1, 2, 3 liên tiếp', once: true, balls: [[0, 430, 330], [1, 660, 130], [2, 820, 390], [3, 300, 110]]}
  ];
  const good = b => Array.isArray(b) && b.length === 3 && b.every(Number.isFinite) && b[0] >= 0 && b[0] <= 15;
  globalThis.createDrills = ({get, put}) => {
    let own = get('layouts', []);
    own = (Array.isArray(own) ? own : []).filter(d => d?.id && d.name && Array.isArray(d.balls) && d.balls.every(good)).slice(0, MOST);
    const keep = () => put('layouts', own);
    return {
      ready, MOST,
      get own() { return own; },
      find: id => ready.find(d => d.id === id) || own.find(d => d.id === id),
      add(name, balls) {
        const d = {id: 'x' + Date.now().toString(36), name, info: balls.length - 1 + ' bi, bạn tự xếp', balls: balls.map(b => [b.id, +b.x.toFixed(1), +b.y.toFixed(1)])};
        // The oldest one makes room.
        own = [d, ...own].slice(0, MOST); keep();
        return d;
      },
      remove(id) { own = own.filter(d => d.id !== id); keep(); }
    };
  };
})();
