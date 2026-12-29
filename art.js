// 沒有照片的款式用向量圖呈現。art = { c: [底色, 配色], n: [四片甲面各自的畫法] }
let uid = 0;
const SHAPE = 'M6 86C3 58 6 26 30 4C54 26 57 58 54 86Q30 97 6 86Z';
const slice = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#f2c200"/><circle r="${r * .86}" fill="#fff6c4"/>${
  Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0 ${-r * .12}L${r * .26} ${-r * .68}Q0 ${-r * .86} ${-r * .26} ${-r * .68}Z" fill="#ffd92e"/>`).join('')}</g>`;
const lemon = (x, y, k = 1, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M2 -13Q14 -24 22 -13Q12 -7 2 -13Z" fill="#3f8f4f"/><path d="M-19 0Q-15 -13 0 -13Q15 -13 19 0Q15 13 0 13Q-15 13 -19 0Z" fill="#ffd21f"/><path d="M-15 4Q-3 15 15 5Q10 13 0 13Q-12 13 -15 4Z" fill="#eab000"/><path d="M-9 -7Q-3 -11 4 -9" stroke="#fff6c4" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
const flower = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})">${
  [0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cy="-8" rx="6" ry="8" fill="${c}"/>`).join('')}<circle r="4" fill="#e79a00"/></g>`;
const kinds = {
  solid: () => '',
  french: c => `<path d="M0 0H60V38Q30 14 0 38Z" fill="${c}"/>`,
  cat: (c, g) => `<rect width="60" height="96" fill="url(#${g})"/>`,
  ombre: (c, g) => `<rect width="60" height="96" fill="url(#${g})"/>`,
  lemon: () => lemon(32, 34, .95, -18) + lemon(22, 68, .8, 24),
  slice: () => slice(30, 40, 19) + slice(10, 80, 12),
  flower: c => flower(24, 36, 1.15, c) + flower(42, 68, .85, c),
  check: c => [10, 30, 50].map(x => `<path d="M${x} 0V96" stroke="${c}" stroke-width="7" opacity=".55"/>`).join('') + [16, 40, 64, 88].map(y => `<path d="M0 ${y}H60" stroke="${c}" stroke-width="7" opacity=".55"/>`).join(''),
  brush: c => `<g fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M30 86C22 66 40 54 28 30"/><path d="M29 62C16 60 14 48 18 42C26 46 30 54 29 62ZM33 50C44 50 48 40 45 32C36 36 32 42 33 50ZM28 30C22 24 24 16 30 12C36 18 34 26 28 30Z" fill="${c}" fill-opacity=".35"/></g>`,
  dots: c => [[18, 34], [40, 30], [29, 50], [14, 62], [44, 58], [30, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`).join(''),
};
function nail(kind, [a, b]) {
  const id = `n${++uid}`;
  const stops = kind === 'cat' ? `<stop offset=".25" stop-color="${b}" stop-opacity="0"/><stop offset=".5" stop-color="${b}"/><stop offset=".75" stop-color="${b}" stop-opacity="0"/>`
    : `<stop offset="0" stop-color="${b}"/><stop offset=".8" stop-color="${b}" stop-opacity="0"/>`;
  return `<defs><clipPath id="${id}c"><path d="${SHAPE}"/></clipPath><linearGradient id="${id}g" ${kind === 'cat' ? 'x1="0" y1=".2" x2="1" y2=".8"' : 'x1="0" y1="0" x2="0" y2="1"'}>${stops}</linearGradient></defs>
  <path d="${SHAPE}" transform="translate(4 5)" fill="#1d3326" opacity=".16"/><g clip-path="url(#${id}c)"><rect width="60" height="100" fill="${a}"/>${(kinds[kind] || kinds.solid)(b, `${id}g`)}<path d="M44 20Q56 52 48 96H60V0Z" fill="#1d3326" opacity=".07"/></g><path d="M15 34Q10 50 12 70" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/>`;
}
export const nailSet = art => `<svg viewBox="0 0 272 128" aria-hidden="true">${
  art.n.map((k, i) => `<g transform="translate(${6 + i * 66} ${[24, 10, 6, 18][i]})">${nail(k, art.c)}</g>`).join('')}</svg>`;
export const heroArt = () => `<svg viewBox="0 0 560 420" aria-hidden="true">${slice(455, 95, 120)}${slice(70, 385, 88)}${
  [['lemon', 34, 150, -14], ['brush', 134, 82, -7], ['slice', 240, 56, 0], ['flower', 346, 82, 7], ['lemon', 442, 152, 14]].map(([k, x, y, r], i) =>
    `<g transform="translate(${x} ${y}) rotate(${r} 50 90) scale(1.9 2.35)">${nail(k, [['#fff', '#f2c200'], ['#fff', '#2f62c9'], ['#cfe8d2', '#fff'], ['#e0446f', '#ffd21f'], ['#fff', '#f2c200']][i])}</g>`).join('')}</svg>`;
