const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let rule = {...RULE}, state = [20, 20, 0], open = false, carts = [], busy = false;

function bread(hot) {
    const steam = hot ? '<path d="M38 26 q-7 -9 0 -18 M62 24 q-7 -9 0 -18 M86 26 q-7 -9 0 -18" stroke="#f6ecd4" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>' : '';
    const c = hot ? ['#e39a3f', '#fbd58e'] : ['#8f8aa8', '#c9c5dc'];
    $('bread').innerHTML = `<svg viewBox="0 0 124 76">${steam}<path d="M8 54 C10 32 34 30 62 30 S114 32 116 54 C114 70 90 71 62 71 S10 70 8 54Z" fill="${c[0]}" stroke="#0a0710" stroke-width="5"/><path d="M34 60 L44 42 M56 60 L66 42 M78 60 L88 42" stroke="${c[1]}" stroke-width="6" stroke-linecap="round"/></svg>`;
    $('bread').setAttribute('aria-label', hot ? 'Bánh còn nóng' : 'Bánh nguội');
}

function paint(shown = mean(state, rule)) {
    $('map').innerHTML = map(state, open, rule);
    $('time').textContent = say(shown);
    document.querySelector('.clock').classList.toggle('late', shown > rule.warm);
    bread(shown <= rule.warm);
    const box = document.querySelector('.carts'), ways = [];
    state.forEach((n, w) => { for (let k = 0; k < n; k++) ways.push(w); });
    carts = ways.map((w, k) => {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('r', 5.5);
        c.setAttribute('fill', '#ffe2a8');
        c.setAttribute('stroke', '#0a0710');
        c.setAttribute('stroke-width', 2.5);
        box.append(c);
        return {c, w, at: ((k * 0.618) % 1)};
    });
    place(0);
}

function place(dt) {
    const t = times(state, rule), cost = {firstNarrow: (state[0] + state[2]) / rule.share, lastNarrow: (state[1] + state[2]) / rule.share, firstWide: rule.wide, lastWide: rule.wide, cut: Math.max(1, rule.cut)};
    for (const k of carts) {
        const parts = WAYS[k.w], all = parts.reduce((a, p) => a + cost[p], 0);
        k.at = (k.at + dt * 9 / Math.max(6, t[k.w])) % 1;
        let left = k.at * all;
        for (const p of parts) {
            if (left <= cost[p] || p === parts.at(-1)) {
                const path = roads[p], q = path.getPointAtLength(path.getTotalLength() * Math.min(1, left / cost[p]));
                k.c.setAttribute('cx', q.x);
                k.c.setAttribute('cy', q.y);
                break;
            }
            left -= cost[p];
        }
    }
}

const roads = Object.fromEntries(Object.entries(ROADS).map(([n, d]) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    return [n, p];
}));
let last = 0;
function tick(now) {
    place(Math.min(.05, (now - last) / 1000));
    last = now;
    requestAnimationFrame(tick);
}

function tell(title, text, choices = []) {
    $('say').innerHTML = `<h1>${title}</h1><p>${text}</p>`;
    $('act').replaceChildren(...choices.map(([label, go, main]) => {
        const b = document.createElement('button');
        b.textContent = label;
        if (main) b.className = 'main';
        b.onclick = () => { if (!busy) go(); };
        return b;
    }));
}

const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

async function crowd() {
    busy = true;
    for (let k = 1; k <= 40; k++) {
        const b = better(state, true, rule);
        if (!b) break;
        state = move(state, b.from, b.to);
        if (k % 3 === 0 || !better(state, true, rule)) {
            paint();
            await wait(190);
        }
    }
    busy = false;
}

function start() {
    rule = {...RULE}; state = [20, 20, 0]; open = false; paint();
    tell('Làng xin mở một đường tắt.', 'Bốn mươi xe chở bánh từ lò ra chợ, ai cũng mất 35 phút. Mở đường tắt ra, đi mất 0 phút. Bạn đoán cả làng sẽ sao?', [
        ['Tới chợ nhanh hơn', () => first('nhanh hơn')], ['Vẫn 35 phút', () => first('y như cũ')], ['Trễ hơn', () => first('trễ hơn')]]);
}

function first(guess) {
    open = true; state = [19, 20, 1]; paint(times(state, rule)[2]);
    tell('Đêm đầu, chỉ mình bạn đi đường tắt: 20,5 phút.', `Nhanh gần gấp đôi. Bạn đoán cả làng ${guess}. Để coi người ta có đi theo không.`, [['Cho cả làng biết', () => follow(guess), 1]]);
}

async function follow(guess) {
    tell('Xe này rủ xe kia...', 'Mỗi xe chỉ đổi lối khi thấy mình nhanh hơn.');
    await crowd();
    tell('Cả làng đi đường tắt. Ai cũng mất 40 phút.', `${guess === 'trễ hơn' ? 'Bạn đoán trúng.' : 'Ngược với bạn đoán.'} Hai cái hẻm giờ phải chứa đủ 40 xe. Trễ hơn hồi chưa có đường tắt 5 phút, bánh nguội hết. Bạn làm gì?`, [
        ['Một mình quay về lối cũ', alone], ['Chặn đường tắt lại', block]]);
}

function alone() {
    state = [1, 0, 39]; paint(times(state, rule)[0]);
    tell('Quay về một mình: 45 phút.', 'Còn trễ hơn nữa. Nên ai cũng biết đường tắt làm khổ cả làng mà không ai chịu bỏ trước.', [['Chặn đường tắt lại', block, 1]]);
}

function block() {
    open = false; state = settle(state, false, rule); paint();
    tell('Bớt một con đường, cả làng lại 35 phút.', 'Không ai làm sai hết. Ai cũng chọn lối nhanh nhất cho mình, vậy mà cả làng cùng trễ. Chuyện này tên là nghịch lý Braess.', [['Chơi lại từ đầu', start]]);
    $('free').hidden = false;
    sync();
}

function sync() {
    for (const k of ['cars', 'wide', 'cut']) {
        $(k).value = rule[k];
        $('o-' + k).textContent = rule[k] + (k === 'cars' ? ' xe' : ' phút');
    }
    const c = compare(rule), top = Math.max(c.before, c.after);
    $('bars').innerHTML = [['Không đường tắt', c.before, ''], ['Có đường tắt', c.after, 'cut']].map(([n, v, k]) => `<div class="bar"><span>${n}</span><i class="${k}" style="width:${100 * v / top}%">${say(v)} phút</i></div>`).join('');
    const d = c.after - c.before;
    $('verdict').textContent = Math.abs(d) < .05 ? 'Mở hay không cũng vậy.' : d > 0 ? `Mở đường tắt, mỗi xe trễ thêm ${say(d)} phút.` : `Lần này đường tắt giúp thật: mỗi xe bớt ${say(-d)} phút.`;
    return c;
}

for (const k of ['cars', 'wide', 'cut']) $(k).addEventListener('input', () => {
    rule = {...rule, [k]: Number($(k).value)};
    open = true;
    state = sync().open;
    paint();
    tell('Bạn đang xem làng lúc đã mở đường tắt.', 'Thử kéo số xe xuống 20 rồi coi chuyện gì xảy ra.', [['Chơi lại từ đầu', start]]);
});

start();
if (!calm) requestAnimationFrame(tick);
