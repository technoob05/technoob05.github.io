const ROADS = {
    firstNarrow: 'M200 470 C120 450 130 400 84 372 C50 350 60 300 40 262',
    firstWide: 'M200 470 L360 262',
    lastWide: 'M40 262 L200 54',
    lastNarrow: 'M360 262 C340 222 350 174 316 152 C270 124 280 74 200 54',
    cut: 'M40 262 L360 262',
};
const WAYS = [['firstNarrow', 'lastWide'], ['firstWide', 'lastNarrow'], ['firstNarrow', 'cut', 'lastNarrow']];

function map(s, open, r = RULE) {
    const a = s[0] + s[2], b = s[1] + s[2];
    const heat = n => `hsl(${30 - 26 * Math.min(1, n / r.cars)} ${45 + 50 * Math.min(1, n / r.cars)}% ${62 - 8 * Math.min(1, n / r.cars)}%)`;
    const narrow = (d, n) => `<path d="${d}" fill="none" stroke="#0a0710" stroke-width="26" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${heat(n)}" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#0a0710" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" opacity=".55"/>`;
    const wide = d => `<path d="${d}" stroke="#0a0710" stroke-width="42" stroke-linecap="round"/><path d="${d}" stroke="#57406a" stroke-width="33" stroke-linecap="round"/><path d="${d}" stroke="#d9c9e6" stroke-width="3" stroke-dasharray="13 15"/>`;
    const tag = (x, y, t, c = '#f6ecd4') => `<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="17" font-weight="800" stroke="#0a0710" stroke-width="5" paint-order="stroke">${t}</text>`;
    const cut = open
        ? `<path d="${ROADS.cut}" stroke="#0a0710" stroke-width="27"/><path d="${ROADS.cut}" stroke="#ff4b2e" stroke-width="18"/>${tag(200, 244, 'ĐƯỜNG TẮT', '#ff7a5c')}`
        : `<path d="${ROADS.cut}" stroke="#4a3a55" stroke-width="5" stroke-dasharray="6 13"/>`;
    return `<svg viewBox="-38 -14 476 580" role="img" aria-label="Bản đồ từ lò bánh tới chợ. Hẻm đầu ${a} xe, hẻm cuối ${b} xe.">
<circle cx="398" cy="34" r="27" fill="#c9a084"/>
${wide(ROADS.firstWide)}${wide(ROADS.lastWide)}${narrow(ROADS.firstNarrow, a)}${narrow(ROADS.lastNarrow, b)}${cut}
<circle cx="40" cy="262" r="14" fill="#d8cdbb" stroke="#0a0710" stroke-width="5"/><circle cx="360" cy="262" r="14" fill="#d8cdbb" stroke="#0a0710" stroke-width="5"/>
<g stroke="#0a0710" stroke-width="4"><path d="M150 40 L160 4 L240 4 L250 40Z" fill="#7d2331"/><rect x="160" y="38" width="80" height="26" fill="#241a2c"/></g>${tag(200, 28, 'CHỢ')}
<g stroke="#0a0710" stroke-width="4"><path d="M146 482 L164 446 L236 446 L254 482Z" fill="#a2352f"/><rect x="156" y="480" width="88" height="52" fill="#6b2430"/><path d="M180 532 V512 a20 20 0 0 1 40 0 V532Z" fill="#ffb347"/></g>${tag(200, 557, 'LÒ BÁNH')}
${tag(54, 426, `hẻm ${say(a / r.share)}'`)}${tag(374, 408, `đường lớn ${r.wide}'`)}${tag(22, 126, `đường lớn ${r.wide}'`)}${tag(362, 112, `hẻm ${say(b / r.share)}'`)}
<g class="carts"></g></svg>`;
}
