// Det lille stykke af spillet, som js/figur3d.js skal bruge for at bevæge Anders
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const G = {}, BODY_OF = { anders: { size: 1 } };
// Samme længder og træffetider som i js/moves.js
const SLAG = {
  jab: { clip: 'jab', dur: 14, hit: [4, 8] }, cross: { clip: 'cross', dur: 18, hit: [6, 10] }, krog: { clip: 'hook', dur: 20, hit: [6, 11] },
  spark: { clip: 'high', dur: 22, hit: [7, 11] }, side: { clip: 'side', dur: 21, hit: [6, 11] },
};
