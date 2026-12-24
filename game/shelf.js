// Songs the player has added, kept in this browser (IndexedDB) and sent nowhere. Where the browser does not allow it they last until the page is closed
//   const shelf = createShelf(); await shelf.all(); await shelf.put({ id, title, by, picture, file, gain }); await shelf.drop(id)
export function createShelf(name = 'makeitquick-songs') {
  let opened = null;
  const open = () => opened ??= new Promise((done, failed) => {
    const ask = indexedDB.open(name, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore('songs', { keyPath: 'id' });
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => failed(ask.error);
  });
  const run = async (mode, what) => {
    const db = await open();
    return new Promise((done, failed) => { const t = db.transaction('songs', mode), r = what(t.objectStore('songs')); t.oncomplete = () => done(r.result); t.onabort = t.onerror = () => failed(t.error); });
  };
  return {
    async all() { try { return (await run('readonly', s => s.getAll())).sort((a, b) => a.added - b.added); } catch (e) { console.warn('Own songs can not be read', e); return []; } },
    // false = it is not kept, for example when there is no room
    async put(song) { try { await run('readwrite', s => s.put(song)); return true; } catch (e) { console.warn('The song is not kept', e); return false; } },
    async drop(id) { try { await run('readwrite', s => s.delete(id)); } catch (e) { console.warn(e); } }
  };
}
