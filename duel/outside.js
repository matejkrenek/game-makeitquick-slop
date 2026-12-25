// The player as others see them, for another camera than the own eyes. The own body is made for the eyes in its head: the world sees only its shadow, and other meshes of it are under the eyes. From the outside it is the other way round.
//   const outside = createOutside(person, body); outside(true) before the picture, outside(false) before anything moves the body
// The other way round for somebody else, whose whole body is there: through their eyes everything of their own head is out of the picture. Layers and not `visible`, because a replay remembers what was visible.
//   const inside = createInside(); inside(figure) before the picture, inside() before anything else looks at the body
export const FACE = ['cap', 'mask', 'face', 'eyes'];   // meshes of a figure that are in the way of its own eyes
export function createInside() {
  const layers = new Map();
  return (figure = null) => {
    for (const [o, mask] of layers) o.layers.mask = mask;
    layers.clear();
    figure?.body.root.traverse(o => { if (FACE.includes(o.name)) o.traverse(m => { if (!layers.has(m)) { layers.set(m, m.layers.mask); m.layers.mask = 0; } }); });
  };
}
export function createOutside(person, body) {
  const layers = new Map();
  return on => {
    for (const [o, mask] of layers) o.layers.mask = mask;
    layers.clear();
    if (on) for (const root of [person.hand, body.body.root]) root.traverse(o => {
      if (o.userData.inside) o.visible = false;   // body.draw() decides about it every time
      else { layers.set(o, o.layers.mask); o.layers.mask = 1; }
    });
  };
}
