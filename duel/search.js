// Looks for somebody unknown who wants a duel at the same moment. It goes on while the player does something else, a room that was found is for friend.meet()
//   const search = createSearch({ find, change, done }); search.start({ map, to, game }); search.offer({ map, to }); search.stop(); search.on
// find({ data, signal }) = findRoom() of the engine, data = what the duel is about when this player becomes the host. change() after every start and end, done(promise of the room) when it is over: found, or why it could not be
export function createSearch({ find, change, done }) {
  let now = null;   // { data, ends }
  const end = () => { now = null; change(); };
  const search = {
    get on() { return !!now; },
    start(data) {
      search.stop();
      const mine = now = { data: { ...data }, ends: new AbortController() }, found = find({ data: mine.data, signal: mine.ends.signal });
      change();
      const over = () => { if (now === mine) { end(); done(found); } };
      // Found in the very moment it was called off
      found.then(room => { if (now === mine) over(); else room.leave(); }, over);
    },
    // Only until somebody comes, then the room itself says what changes
    offer(data) { if (now) Object.assign(now.data, data); },
    stop() { if (now) { now.ends.abort(); end(); } }
  };
  return search;
}
