// Keys and buttons of the mouse that the player may change, for all places at once, remembered in this browser. A gamepad stays as it is. No DOM is needed, runs in Node too.
//   keys.bind('crouch', 'ControlLeft'); keys.name('crouch') === 'Ctrl'; fill('2× @dodge') === '2× Caps Lock'; const off = keys.join(stage.input)
import { tr } from '../lang/index.js';

const KEY = 'keys';
// What each of them has at the start: event.code, Mouse0 left, Mouse1 the wheel, Mouse2 right, Mouse3 and Mouse4 at the side. Actions up to `lie` are read by the engine, the others by range/shooter.js
export const FIRST = {
  up: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'], down: ['KeyS', 'ArrowDown'], right: ['KeyD', 'ArrowRight'], run: ['ShiftLeft', 'ShiftRight'], jump: ['Space'], crouch: ['KeyC'], dodge: ['CapsLock', 'Mouse3', 'Mouse4'], leanLeft: ['KeyQ'], leanRight: ['KeyE'], aim: ['Mouse2'], lie: ['KeyZ'],
  kick: ['KeyF'], shove: ['KeyV'], fire: ['Mouse0'], weapon0: ['Digit1'], weapon1: ['Digit2'], load: ['KeyR'], unload: ['KeyX'], mode: ['KeyB'], muzzle: ['KeyK'], beam: ['KeyL'], inspect: ['KeyI'], slow: ['KeyT'], gloves: ['KeyH'], paper: ['KeyG'], board: ['Tab']
};
const NAMES = {
  Mouse0: 'Left button', Mouse1: 'Mouse 3', Mouse2: 'Right button', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', CapsLock: 'Caps Lock', Tab: 'Tab', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter'
};
// Esc is the menu, the others belong to the browser and the system. Right Alt writes special letters and says it is Ctrl too
const NEVER = /^(Escape|AltRight|Meta.*|OS.*|ContextMenu|F\d+|PrintScreen|Pause|Unidentified|)$/;

export function createKeys(store = globalThis.localStorage) {
  let changed = {}, layout = null;
  const heard = new Set(), own = action => changed[action] ?? FIRST[action];
  const good = codes => Array.isArray(codes) && codes.length && codes.every(code => typeof code === 'string' && keys.may(code));
  const tell = () => { try { store.setItem(KEY, JSON.stringify(changed)); } catch {} for (const f of heard) f(); };
  const keys = {
    asking: '',      // the action whose new key is waited for
    may: code => !NEVER.test(code),
    of: own,
    // The key gets this action alone. Who loses its last key by that gets the one that was here
    bind(action, code) {
      if (!FIRST[action] || !keys.may(code)) return false;
      const before = own(action), next = { ...changed, [action]: [code] };
      for (const other of Object.keys(FIRST)) {
        if (other === action || !own(other).includes(code)) continue;
        const left = own(other).filter(c => c !== code);
        next[other] = left.length ? left : [before[0]];
      }
      changed = next;
      tell();
      return true;
    },
    reset() { changed = {}; tell(); },
    // As it is written on the keyboard of the player, where the browser tells it: Z and Y change places on a Czech one
    say(code) {
      const letter = layout?.get(code);
      if (/^Key|^Intl|^(Backquote|Minus|Equal|Bracket.*|Backslash|Semicolon|Quote|Comma|Period|Slash)$/.test(code) && letter?.length === 1) return letter.toUpperCase();
      return NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace(/([a-z])([A-Z])/g, '$1 $2');
    },
    name: action => keys.say(own(action)[0]),
    names: action => own(action).map(keys.say),
    know(map) { layout = map; },
    // Controls of a stage follow the choice. An action the place does not use has no codes there and gets none
    join(input) {
      const follow = () => {
        for (const action of Object.keys(FIRST)) {
          const now = input.actions[action];
          if (now?.length) input.actions[action] = [...own(action), ...now.filter(code => code.startsWith('Pad'))];
        }
      };
      heard.add(follow);
      follow();
      return () => heard.delete(follow);
    }
  };
  try { for (const [action, codes] of Object.entries(JSON.parse(store.getItem(KEY)) ?? {})) if (Object.hasOwn(FIRST, action) && good(codes)) changed[action] = codes; } catch {}
  return keys;
}
export const keys = createKeys();
// @action in a text is its key
export const fill = text => text.replace(/@(\w+)/g, (all, action) => FIRST[action] ? tr(keys.name(action)) : all);
try { globalThis.navigator?.keyboard?.getLayoutMap?.().then(keys.know, () => {}); } catch {}
