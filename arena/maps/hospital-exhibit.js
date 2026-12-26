// Everything in the hospital one by one, for the Objects view: what stands in rooms, hangs on walls, lies on the floor, every paper and sign, and what the building is made of. Drawn by the same code as in the game.
// HOSPITAL is only names, so it costs nothing until somebody opens one. Whatever is new in PIECES, HANG, LIE or SHEETS needs its name here, a test looks after it
//   weapons: [...hospitalObjects()]
export const HOSPITAL = {
  'Hospital beds': { piece: {
    bed: 'Bed with a locker', bedside: 'Bed with a drip', care: 'Bed of the intensive care', smallbed: 'Bed for a child', crib: 'Crib', bunk: 'Bunk bed of the staff', restraint: 'Bed with straps', thrown: 'Bed on its side', gurney: 'Gurney', along: 'Gurney along a wall', bay: 'Bay of the emergency', curtain: 'Curtain on a rail', wheelchair: 'Wheelchair', strapped: 'Chair with straps' },
    part: { bag: 'Body bag', body: 'Somebody under a sheet' } },
  'Hospital medical': { piece: {
    operating: 'Operating table with its lamp', trolley: 'Trolley with tools', monitor: 'Machine with a screen', ventilator: 'Ventilator', crash: 'Crash cart', oxygen: 'Oxygen bottles', xray: 'X-ray table', scanner: 'Scanner', screen: 'Lead glass screen', dental: 'Dentist chair', shock: 'Shock machine', fume: 'Fume cupboard', island: 'Laboratory island', bench: 'Laboratory bench', autopsy: 'Autopsy table', drawers: 'Drawers for the dead', tray: 'Drawers, one pulled out', bars: 'Bars for walking', treadmill: 'Treadmill', bike: 'Exercise bike', balls: 'Rack with balls' } },
  'Hospital furniture': { piece: {
    reception: 'Reception', stall: 'Counter of the merchant', armoury: 'Weapons of the merchant', desk: 'Desk', table: 'Table with chairs', meeting: 'Meeting table', reading: 'Reading table', coffee: 'Coffee table', chairs: 'Three chairs', chairs4: 'Four chairs', sofa: 'Sofa', tv: 'Television on a cabinet', locker: 'Locker', wide: 'Wide locker', stafflockers: 'Lockers of the staff', files: 'Filing cabinet', bookcase: 'Bookcase', stacks: 'Shelves of the archive', shelf: 'Shelf', long: 'Long shelf', counter: 'Counter', copier: 'Copier', plant: 'Plant', bin: 'Bin', vending: 'Vending machine', kiosk: 'Kiosk', pillar: 'Pillar', pew: 'Pew', altar: 'Altar', candles: 'Candles', lectern: 'Lectern', coffin: 'Coffin' } },
  'Hospital children': { piece: {
    toys: 'Shelf with toys', horse: 'Rocking horse', playtable: 'Play table', dollhouse: 'Doll house' } },
  'Hospital technical': { piece: {
    stove: 'Stove with a hood', steeltable: 'Steel table', fridge: 'Fridge', buffet: 'Buffet', basin: 'Basin with a mirror', sinks: 'Row of sinks', cubicles: 'Toilet cubicles', urinals: 'Urinals', bath: 'Bath', washer: 'Washing machine', washers: 'Large washing machines', sheets: 'Sheets on a line', basket: 'Laundry basket', cart: 'Laundry cart', ironing: 'Ironing board', cleaning: 'Cleaning cart', boiler: 'Boiler', tank: 'Tank', pump: 'Pump', switchboard: 'Switchboard', generator: 'Generator', drums: 'Drums', pallet: 'Pallet', boxes: 'Cardboard boxes', heap: 'Barricade' } },
  'Hospital walls': { wall: {
    notices: 'Notice board', whiteboard: 'Whiteboard', lightbox: 'X-rays on a lamp', drawings: 'Drawings of children', eyes: 'Eye chart in a frame', body: 'Human body in a frame', plan: 'Evacuation plan in a frame', picture: 'Picture of a lake', saint: 'Picture of a saint', calendar: 'Calendar', danger: 'Warning', voltage: 'High voltage', extinguisher: 'Fire extinguisher', hose: 'Fire hose', phone: 'Phone', aid: 'First aid cabinet', soap: 'Soap', gases: 'Sockets for oxygen', cupboard: 'Wall cupboard', shelf: 'Small shelf', hooks: 'Hooks with coats', fuses: 'Fuse box', pipes: 'Pipes', vent: 'Vent', tv: 'Television', cross: 'Cross', glass: 'Coloured glass', padding: 'Padded wall', ladder: 'Wall bars', tools: 'Board with tools' } },
  'Hospital papers': { sheet: {
    eyes: 'Poster: eye chart', body: 'Poster: the human body', hands: 'Poster: wash your hands', escape: 'Poster: evacuation plan', smoking: 'Poster: no smoking', heart: 'Poster: your heart', missing: 'Poster: missing nurse', calendar: 'Paper: calendar', house: 'Drawing: house', family: 'Drawing: family', monster: 'Drawing: monster', note: 'Paper: note', lake: 'Picture: lake', saint: 'Picture: saint', danger: 'Sign: biohazard', voltage: 'Sign: high voltage' },
    lit: { chest: 'X-ray: chest', skull: 'X-ray: skull', hand: 'X-ray: hand', brain: 'Scan: brain', window: 'Glass of the chapel' },
    part: { page: 'Loose paper', plate: 'Signs over doors', arrow: 'Sign to the lift', blood: 'Writing in blood', marks: 'Blood and dirt' } },
  'Hospital screens': { screen: {
    records: 'Computer: patient records', log: 'Computer: night log', cameras: 'Computer: security cameras', snake: 'Computer: Snake', crash: 'Computer: crashed', radar: 'Computer: motion sensors', pulse: 'Machine: pulse', flat: 'Machine: no pulse', brain: 'Machine: brain scan', culture: 'Machine: sample under a microscope', breath: 'Machine: ventilator', run: 'Machine: treadmill' } },
  'Hospital floor': { floor: {
    files: 'Files and papers', rubble: 'Rubble', shards: 'Broken glass', bottles: 'Bottles', pills: 'Pills', linen: 'Linen', toys: 'Toys', ball: 'Ball and a drawing', shoes: 'Shoes', crutches: 'Crutches', fallen: 'Fallen drip', cable: 'Cable', cans: 'Cans and a tray', bucket: 'Bucket', bones: 'Tools of a surgeon' },
    part: { puddle: 'Puddle', ammo: 'Box of rounds', firstaid: 'First aid' } },
  'Hospital building': { part: {
    door: 'Door', gate: 'Service stairs', halllift: 'Broken lift', window: 'Window', broken: 'Broken window', ledge: 'Landing of the fire stairs', lift: 'Lift', lamp: 'Lamp', fan: 'Fan', duct: 'Air duct', hot: 'Pipes of the boiler room', tray: 'Tray with cables', panel: 'Panel that hangs down', wire: 'Wire that hangs down', radiator: 'Radiator', rail: 'Handrail', clock: 'Clock' } }
};
export const hospitalObjects = () => Object.entries(HOSPITAL).flatMap(([folder, kinds]) => Object.entries(kinds).flatMap(([kind, names]) => Object.entries(names).map(([id, name]) => ({
  id: `hospital-${kind}-${id}`, name, folder, side: kind === 'floor' || FLAT.has(id) ? 'Top' : 'Front', live: () => import('./hospital-pieces.js').then(m => m.createPiece(kind, id))
}))));
// Those of `part` that lie on the floor
const FLAT = new Set(['page', 'marks', 'puddle']);
