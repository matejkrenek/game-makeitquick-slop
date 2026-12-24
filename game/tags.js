// What a music file says about itself: title, author and picture out of ID3 (mp3), read here and sent nowhere. No DOM, runs in Node too
//   const { title, by, picture } = await readTags(file)   // picture = a Blob or null; without tags the name of the file is used
const { min } = Math;
const latin = new TextDecoder('windows-1252');
const DECODERS = [latin, new TextDecoder('utf-16'), new TextDecoder('utf-16be'), new TextDecoder('utf-8')];
const size7 = (b, i) => b[i] << 21 | b[i + 1] << 14 | b[i + 2] << 7 | b[i + 3], size8 = (b, i) => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0, size24 = (b, i) => b[i] << 16 | b[i + 1] << 8 | b[i + 2];
// "Author - Title.mp3", numbers of tracks go away
export function fromName(name) {
  const plain = name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim(), parts = plain.replace(/^(\d{1,3}([.)]|\s+-)\s*|0\d\s+)(?=\S)/, '').split(/\s+[-–]\s+/);
  return parts.length > 1 ? { by: parts[0], title: parts.slice(1).join(' - ') } : { by: '', title: parts[0] || plain };
}
function text(b) {
  const said = (DECODERS[b[0]] ?? latin).decode(b[0] === 1 || b[0] === 2 ? b.subarray(1, b.length - (b.length - 1) % 2) : b.subarray(1));
  return said.replace(/^\ufeff/, '').split('\0').filter(Boolean).join(', ').trim();
}
// ff 00 stands for ff
function whole(b) {
  const out = new Uint8Array(b.length); let n = 0;
  for (let i = 0; i < b.length; i++) { out[n++] = b[i]; if (b[i] === 0xff && b[i + 1] === 0) i++; }
  return out.subarray(0, n);
}
function picture(b, old) {
  let i = 1, type = '';
  if (old) { type = latin.decode(b.subarray(1, 4)).toLowerCase(); i = 4; } else { const end = b.indexOf(0, 1); if (end < 0) return null; type = latin.decode(b.subarray(1, end)).toLowerCase(); i = end + 1; }
  const kind = b[i++], wide = b[0] === 1 || b[0] === 2;   // then a description, in the encoding of b[0]
  if (wide) { while (i + 1 < b.length && (b[i] || b[i + 1])) i += 2; i += 2; } else { while (i < b.length && b[i]) i++; i++; }
  const data = b.subarray(i);
  if (data.length < 100) return null;
  const mime = data[0] === 0x89 ? 'image/png' : data[0] === 0xff ? 'image/jpeg' : /png|webp|gif/.test(type) ? 'image/' + type.replace('image/', '') : 'image/jpeg';
  return { kind, blob: new Blob([data], { type: mime }) };
}
export async function readTags(file) {
  const named = fromName(file.name ?? ''), none = { ...named, picture: null }, head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  if (head.length < 10 || latin.decode(head.subarray(0, 3)) !== 'ID3' || head[3] < 2 || head[3] > 4) return none;
  const version = head[3], old = version === 2, length = min(size7(head, 6), file.size - 10);
  let b = new Uint8Array(await file.slice(10, 10 + length).arrayBuffer()), i = 0, art = null;
  if (head[5] & 0x80 && version < 4) b = whole(b);
  if (head[5] & 0x40 && !old) i = version === 4 ? size7(b, 0) : size8(b, 0) + 4;
  const found = {}, step = old ? 6 : 10;
  while (i + step < b.length && b[i]) {
    const id = latin.decode(b.subarray(i, i + (old ? 3 : 4))), size = old ? size24(b, i + 3) : version === 4 ? size7(b, i + 4) : size8(b, i + 4), flags = old ? 0 : b[i + 9];
    if (!/^[A-Z0-9]+$/.test(id) || !size || i + step + size > b.length) break;
    let data = b.subarray(i + step, i + step + size);
    i += step + size;
    if (version === 4) { if (flags & 0x0c) continue; if (flags & 1) data = data.subarray(4); if (flags & 2) data = whole(data); } else if (flags & 0xc0) continue;   // packed or locked
    if (id === 'TIT2' || id === 'TT2') found.title = text(data);
    else if (id === 'TPE1' || id === 'TP1') found.by = text(data);
    else if (id === 'APIC' || id === 'PIC') { const p = picture(data, old); if (p && (!art || p.kind === 3)) art = p; }   // 3 = the front of the cover
  }
  return { title: found.title || named.title, by: found.by || (found.title ? '' : named.by), picture: art?.blob ?? null };
}
