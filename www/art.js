'use strict';
/* Zeichnungen der beiden Belohnungen. c = Gehäusefarbe. Das graue Bild liegt unten, das farbige wächst darüber. */

const machineSvg = c => `<svg viewBox="0 0 220 230" aria-hidden="true">
<rect x="62" y="10" width="30" height="20" rx="3" fill="#f3f1ec" stroke="#b9bdba"/><path d="M92 14h5a5 5 0 0 1 0 10h-5" fill="none" stroke="#b9bdba" stroke-width="3"/>
<rect x="104" y="10" width="30" height="20" rx="3" fill="#f3f1ec" stroke="#b9bdba"/><path d="M134 14h5a5 5 0 0 1 0 10h-5" fill="none" stroke="#b9bdba" stroke-width="3"/>
<rect x="34" y="28" width="142" height="5" rx="2" fill="#8d9693"/>
<path d="M28 33h154a6 6 0 0 1 6 6v168H22V39a6 6 0 0 1 6-6z" fill="${c}"/>
<path d="M28 33h154a6 6 0 0 1 6 6v3H22v-3a6 6 0 0 1 6-6z" fill="#fff" opacity=".22"/>
<path d="M36 104h138v84H36z" fill="#1d2120"/><path d="M36 104h138v7H36z" fill="#000" opacity=".35"/>
<rect x="34" y="50" width="94" height="38" rx="3" fill="#c9cfcc"/>
<g><rect x="41" y="56" width="22" height="26" rx="2" fill="#1d2120"/><rect x="70" y="56" width="22" height="26" rx="2" fill="#1d2120"/><rect x="99" y="56" width="22" height="26" rx="2" fill="#1d2120"/>
<path d="M44 59h16v9H44zM73 59h16v9H73zM102 59h16v9h-16z" fill="#4a514e"/><circle cx="52" cy="76" r="2.2" fill="#f0a33a"/><circle cx="81" cy="76" r="2.2" fill="#f0a33a"/><circle cx="110" cy="76" r="2.2" fill="#f0a33a"/></g>
<text x="158" y="73" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="600" font-size="13" letter-spacing=".6" fill="#fff">GAGGIA</text>
<path d="M70 104h62v13a7 7 0 0 1-7 7H77a7 7 0 0 1-7-7z" fill="#aeb6b3"/><path d="M70 104h62v5H70z" fill="#dfe4e1"/>
<path d="M66 124h70v6a6 6 0 0 1-6 6H72a6 6 0 0 1-6-6z" fill="#d5dad8"/>
<path d="M90 134h22v12a11 11 0 0 1-22 0z" fill="#17191a"/><ellipse cx="101" cy="139" rx="8" ry="6" fill="#34393a"/>
<path d="M94 157h4v6h-4zM104 157h4v6h-4z" fill="#aeb6b3"/>
<path d="M95.5 163v8M106.5 163v8" stroke="#8a4b1e" stroke-width="2"/>
<path d="M86 170h30v9a8 8 0 0 1-8 8H94a8 8 0 0 1-8-8z" fill="#f3f1ec"/><path d="M116 173h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#f3f1ec" stroke-width="3"/>
<path d="M156 104v16q0 5 3 10l6 34" fill="none" stroke="#d5dad8" stroke-width="5" stroke-linecap="round"/><path d="M160 134l3 16" stroke="#1d2120" stroke-width="8" stroke-linecap="round"/>
<rect x="188" y="56" width="10" height="22" rx="3" fill="#1d2120"/>
<path d="M30 188h150v19H30z" fill="#c9cfcc"/><path d="M36 192h138M36 196h138" stroke="#7d8683" stroke-width="2"/>
<path d="M18 207h174v9H18z" fill="${c}"/><path d="M18 207h174v9H18z" fill="#000" opacity=".18"/>
<rect x="30" y="216" width="20" height="6" rx="2" fill="#1d2120"/><rect x="160" y="216" width="20" height="6" rx="2" fill="#1d2120"/></svg>`;

const grinderSvg = () => `<svg viewBox="0 0 160 230" aria-hidden="true">
<path d="M52 12h50v7H52z" fill="#1d2120"/><path d="M55 19h44l6 27H49z" fill="#b9c4c2" opacity=".75"/><path d="M61 34h33l3 12H58z" fill="#6b3d1e"/>
<path d="M45 46h64v16H45z" fill="#c9cfcc"/><path d="M49 49v10M55 49v10M61 49v10M67 49v10M73 49v10M79 49v10M85 49v10M91 49v10M97 49v10M103 49v10" stroke="#6f7976" stroke-width="1.5"/><path d="M74 46h6v16h-6z" fill="#c0392b"/>
<path d="M40 62h74a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8V70a8 8 0 0 1 8-8z" fill="#2f3433"/><path d="M40 62h74a8 8 0 0 1 8 8v3H32v-3a8 8 0 0 1 8-8z" fill="#fff" opacity=".14"/>
<text x="77" y="93" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="600" font-size="15" letter-spacing="1" fill="#eef1ef">DF54</text>
<path d="M60 112h34l-5 20H65z" fill="#aeb6b3"/>
<path d="M104 112h18v92h-18z" fill="#2f3433"/><path d="M104 112h6v92h-6z" fill="#000" opacity=".3"/>
<path d="M50 158h54v5H50z" fill="#8d9693"/><path d="M58 138h38v14a8 8 0 0 1-8 8H66a8 8 0 0 1-8-8z" fill="#d5dad8"/><path d="M58 138h38v5H58z" fill="#f1f4f2"/><path d="M58 144H26a5 5 0 0 0 0 10h32z" fill="#17191a"/>
<circle cx="113" cy="130" r="4" fill="#f0a33a"/>
<path d="M30 204h98a6 6 0 0 1 6 6v8H24v-8a6 6 0 0 1 6-6z" fill="#2f3433"/><rect x="32" y="218" width="16" height="5" rx="2" fill="#17191a"/><rect x="110" y="218" width="16" height="5" rx="2" fill="#17191a"/></svg>`;

/** pct 0..1: Anteil, der von unten her farbig ist. */
function rewardArt(kind, pct, color, photo, label) {
  const img = photo ? `<img src="${photo}" alt="">` : kind === 'machine' ? machineSvg(color) : grinderSvg();
  const cut = ((1 - pct) * 100).toFixed(1);
  return `<div class="art ${kind}${photo ? ' photo' : ''}" role="img" aria-label="${label}"><div class="ghost">${img}</div><div class="real" style="clip-path:inset(${cut}% 0 0 0)">${img}</div>${pct > 0 && pct < 1 ? `<i style="top:${cut}%"></i>` : ''}</div>`;
}
