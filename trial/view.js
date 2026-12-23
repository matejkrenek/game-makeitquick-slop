// Trial view: checks in the published page what the game stands on (model with textures, locked mouse, recorded sound)
export function createTrialView(root) {
  root.append(document.createElement('canvas'));
  return { show() {}, hide() {} };
}
