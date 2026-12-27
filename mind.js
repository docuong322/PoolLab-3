/* The computer thinks beside the game, not in between its pictures: a worker made of the
   very same rules, balls and player (each of those files hands its body to Parts). */
(() => {
  'use strict';
  const helper = Helper(() => Parts, ({mode, make, state, level, way}) => {
    Physics.configure(mode, make);
    const g = CPU.think(state, level, way); let n; do n = g.next(); while (!n.done);
    return [n.value];
  });
  // done gets the shot, or null when it has to be thought out here after all.
  globalThis.Mind = {start: helper.start, ask(state, level, way, mode, make, done) {
    helper.ask(JSON.parse(JSON.stringify({mode, make, state, level, way}))).then(done, () => done(null));
  }};
})();
