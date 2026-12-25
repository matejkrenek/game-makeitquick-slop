// The player as others see them, for another camera than the own eyes. The own body is made for the eyes in its head: the world sees only its shadow, and other meshes of it are under the eyes. From the outside it is the other way round.
//   const outside = createOutside(person, body); outside(true) before the picture, outside(false) before anything moves the body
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
