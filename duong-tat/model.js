const RULE = {cars: 40, wide: 25, share: 2, cut: 0, warm: 38};

function times(s, r = RULE) {
    const first = (s[0] + s[2]) / r.share, last = (s[1] + s[2]) / r.share;
    return [first + r.wide, r.wide + last, first + r.cut + last];
}

function move(s, from, to) {
    const n = [...s];
    n[from] -= 1;
    n[to] += 1;
    return n;
}

function better(s, open, r = RULE) {
    const now = times(s, r);
    let best = null;
    for (let i = 0; i < 3; i++) {
        if (!s[i]) continue;
        for (let j = 0; j < (open ? 3 : 2); j++) {
            if (i === j) continue;
            const gain = now[i] - times(move(s, i, j), r)[j];
            if (gain > 1e-9 && (!best || gain > best.gain + 1e-9)) best = {from: i, to: j, gain};
        }
    }
    return best;
}

function settle(s, open, r = RULE, most = 5000) {
    let now = [...s];
    if (!open) {
        now = [now[0] + Math.ceil(now[2] / 2), now[1] + Math.floor(now[2] / 2), 0];
    }
    for (let k = 0; k < most; k++) {
        const b = better(now, open, r);
        if (!b) return now;
        now = move(now, b.from, b.to);
    }
    throw Error('no resting point');
}

function mean(s, r = RULE) {
    const t = times(s, r);
    return s.reduce((a, n, i) => a + n * t[i], 0) / (s[0] + s[1] + s[2]);
}

function compare(r = RULE) {
    const half = [Math.ceil(r.cars / 2), Math.floor(r.cars / 2), 0];
    const closed = settle(half, false, r), open = settle(closed, true, r);
    return {closed, open, before: mean(closed, r), after: mean(open, r)};
}

const say = x => (Math.round(x * 10) / 10).toString().replace('.', ',');

if (typeof module !== 'undefined') module.exports = {RULE, times, move, better, settle, mean, compare, say};
