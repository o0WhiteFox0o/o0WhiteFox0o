// Vẽ mọi thẻ SVG (sáng và tối) rồi ghi README.md. Sửa nội dung ở config.json, không cần sửa file này.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const OUT = process.env.CARDS_DIR || path.join(HERE, 'cards');
const cfg = JSON.parse(await fs.readFile(path.join(HERE, 'config.json'), 'utf8'));
const DATA_FILE = process.env.DATA_FILE || path.join(HERE, 'data/github.json');
const gh = await fs.readFile(DATA_FILE, 'utf8').then(JSON.parse, () => null);
const BOLD = await fs.readFile(path.join(HERE, 'fonts/Mali-Bold.ttf'));
const MED = await fs.readFile(path.join(HERE, 'fonts/Mali-Medium.ttf'));

const THEMES = {
  light: { card: '#FFF9EC', line: '#3F2716', ink: '#3F2716', soft: '#7A5C44', well: '#FFF0CC', tile: '#FFFFFF', green: '#4A7F27', leaf: '#7FBF4D',
    grass: ['#E3CF9B', '#BFE09A', '#8FCB5C', '#5FA133', '#3B7420'], halo: '#FFF9EC', pill: '#D7EFC3' },
  dark: { card: '#1D2340', line: '#5B6799', ink: '#FFF4D6', soft: '#B9C0E0', well: '#2A3258', tile: '#2A3258', green: '#A3D67A', leaf: '#7FBF4D',
    grass: ['#414C80', '#3F6B4A', '#569A4C', '#7FC957', '#C3F08A'], halo: '#171C38', pill: '#2C4F3C' },
};
const PINK = '#FF86A8';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n == null ? '–' : Number(n).toLocaleString('vi-VN'));

const art = {};
for (const f of await fs.readdir(path.join(HERE, 'art'))) {
  if (f.endsWith('.webp')) art[f.slice(0, -5)] = 'data:image/webp;base64,' + (await fs.readFile(path.join(HERE, 'art', f))).toString('base64');
}
const img = (n, x, y, w, h, extra = 'preserveAspectRatio="xMidYMax meet"') => `<image href="${art[n]}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
const txt = (x, y, size, s, { fill, w = 500, anchor = 'start', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" class="${w > 600 ? 'b' : 'm'}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const wrap = (s, max) => s.split(' ').reduce((l, w) => {
  if (l.length && (l.at(-1) + ' ' + w).length <= max) l[l.length - 1] += ' ' + w; else l.push(w);
  return l;
}, []);
const halo = (t, n = 9) => `stroke="${t.halo}" stroke-width="${n}" stroke-linejoin="round" paint-order="stroke"`;

async function card(name, w, h, alt, draw) {
  for (const [mode, t] of Object.entries(THEMES)) {
    const { css = '', body } = draw(t, mode);
    const chars = [...new Set([...body.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join('') + ' ')].join('');
    const face = async (buf, fam) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${(await subsetFont(buf, chars, { targetFormat: 'woff2' })).toString('base64')})}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(alt)}">
<style>${await face(BOLD, 'MB')}${await face(MED, 'MM')}.b{font-family:MB,sans-serif}.m{font-family:MM,sans-serif}
.bob{animation:bob 3.2s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-7px)}}
${css}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<clipPath id="r"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="24"/></clipPath>
<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="24" fill="${t.card}"/><g clip-path="url(#r)">${body}</g>
<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="24" fill="none" stroke="${t.line}" stroke-width="3"/></svg>`;
    await fs.writeFile(path.join(OUT, `${name}-${mode}.svg`), svg);
  }
}

/* ---------- số liệu ---------- */
const s = gh?.stats ?? {};
const days = (gh?.calendar?.weeks ?? []).flat();
const total = gh ? gh.calendar.totalContributions : null;
let best = 0, run = 0;
for (const d of days) { run = d.count ? run + 1 : 0; best = Math.max(best, run); }
let now = 0;
for (let i = days.length - 1; i >= 0; i--) { if (days[i].count) now++; else if (i < days.length - 1) break; }
const waiting = 'Chờ lần cập nhật đầu tiên';
const note = !gh ? waiting : gh.sample ? 'Số mẫu' : '';
const noteText = (t, x, y) => (note ? txt(x, y, 16, note, { fill: t.soft, anchor: 'end' }) : '');

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });

/* ---------- 1. Đầu trang ---------- */
await card('header', 880, 380, `${cfg.name}. ${cfg.role}. ${cfg.roleEn}.`, (t, mode) => {
  const n = cfg.bubbles.length, T = n * 4;
  const css = `.sp{opacity:0;animation:say ${T}s infinite}.sp:first-of-type{opacity:1}
@keyframes say{0%,${(100 / n - 4).toFixed(1)}%{opacity:1}${(100 / n).toFixed(1)}%,96%{opacity:0}100%{opacity:1}}
.hop{animation:hop 2.6s ease-in-out infinite}@keyframes hop{0%,60%,100%{transform:none}75%{transform:translateY(-16px)}}
.fly{animation:fly 7s ease-in-out infinite}@keyframes fly{0%,100%{transform:none;opacity:.25}50%{transform:translate(18px,-26px);opacity:1}}`;
  const bits = Array.from({ length: 16 }, (_, i) => {
    const x = (i * 137 + 40) % 860, y = 150 + ((i * 71) % 190);
    return `<circle class="fly" style="animation-delay:-${(i * 1.3) % 7}s" cx="${x}" cy="${y}" r="${mode === 'dark' ? 3.5 : 2.6}" fill="${mode === 'dark' ? '#FFE680' : '#FFFFFF'}"/>`;
  }).join('');
  const says = cfg.bubbles.map((b, i) => `<g class="sp" style="animation-delay:${i * 4 - (i ? T : 0)}s">${txt(504, 82, 23, b, { fill: '#3F2716', w: 700, anchor: 'middle' })}</g>`).join('');
  const pet = (p, x, h, d) => `<ellipse cx="${x + h * 0.4}" cy="352" rx="${h * 0.34}" ry="7" fill="#000" opacity=".18"/><g class="hop" style="animation-delay:-${d}s">${img(p, x, 354 - h, h * 0.8, h)}</g>`;
  return { css, body: `${img(mode === 'dark' ? 'sky_night' : 'sky_day', 0, 0, 880, 380, 'preserveAspectRatio="xMidYMid slice"')}${mode === 'dark' ? '<rect width="880" height="380" fill="#121A44" opacity=".58"/><path d="M330 34a30 30 0 1 0 28 40a25 25 0 0 1-28-40z" fill="#FFF1B8"/>' : ''}${bits}
${txt(44, 157, 54, cfg.name, { fill: t.ink, w: 700, extra: halo(t, 12) })}
${txt(46, 199, 26, cfg.role, { fill: t.ink, w: 700, extra: halo(t, 9) })}${txt(46, 230, 20, cfg.roleEn, { fill: t.ink, w: 700, extra: halo(t, 8) })}
${pet('foxie', 50, 104, 0)}${pet('pingu', 150, 96, 0.9)}${pet('mimi', 244, 98, 1.7)}
<ellipse cx="722" cy="360" rx="96" ry="11" fill="#000" opacity=".2"/><g class="bob">${img('cow_junior', 604, 48, 236, 312)}</g>
<path d="M392 44h224a20 20 0 0 1 20 20v2l22 14-22 6v2a20 20 0 0 1-20 20H392a20 20 0 0 1-20-20V64a20 20 0 0 1 20-20z" fill="#fff" stroke="#3F2716" stroke-width="3" stroke-linejoin="round"/>${says}` };
});

/* ---------- 2. Thẻ tra từ ---------- */
await card('about', 880, 396, `${cfg.about.word}, ${cfg.about.kind}. ${cfg.about.senses.join(' ')} ${cfg.about.sensesEn.join(' ')} Ví dụ: ${cfg.about.example}`, (t) => {
  const a = cfg.about;
  const css = `.key{animation:key 1.1s steps(2) infinite}@keyframes key{50%{transform:translateY(-3px)}}.w{animation:w 2.4s ease-out infinite}@keyframes w{0%{opacity:0}30%,70%{opacity:1}100%{opacity:0}}`;
  const senses = a.senses.map((x, i) => `<circle cx="54" cy="${137 + i * 62}" r="14" fill="${t.leaf}"/>${txt(54, 143.5 + i * 62, 18, i + 1, { fill: '#1F3310', w: 700, anchor: 'middle' })}${txt(80, 144 + i * 62, 21, x, { fill: t.ink })}${txt(80, 169 + i * 62, 17, a.sensesEn[i], { fill: t.soft })}`).join('');
  return { css, body: `${txt(40, 84, 50, a.word, { fill: t.ink, w: 700 })}${txt(148, 82, 23, a.ipa, { fill: t.soft })}
<rect x="232" y="56" width="172" height="36" rx="18" fill="${t.pill}"/>${txt(318, 80.5, 19, a.kind, { fill: t.green, w: 700, anchor: 'middle' })}
<g transform="translate(66 0)" fill="none" stroke="${t.green}" stroke-width="3.5" stroke-linecap="round"><path d="M360 68h7l10-8v28l-10-8h-7z" fill="${t.green}" stroke-linejoin="round"/><path class="w" d="M386 67q6 7 0 14"/><path class="w" style="animation-delay:.3s" d="M393 61q11 13 0 26"/></g>
${senses}<rect x="40" y="258" width="6" height="56" rx="3" fill="${PINK}"/>${txt(60, 279, 20, a.example, { fill: t.ink })}${txt(60, 306, 17, a.exampleEn, { fill: t.soft })}
<g class="key">${img('cow_desk', 588, 124, 268, 196)}</g>
<rect y="338" width="880" height="60" fill="${t.leaf}"/><path d="M42 366l8 9 16-18" fill="none" stroke="#1F3310" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${txt(80, 374, 21, a.footer, { fill: '#1F3310', w: 700 })}` };
});

/* ---------- 3. Cowdi lớn lên ---------- */
const forms = [['cow_egg', 'Trứng · Egg', 96], ['cow_baby', 'Baby', 112], ['cow_junior', 'Junior', 132], ['cow_super', 'Super', 136], ['cow_leg', 'Huyền thoại', 150, 'Legendary']];
const lv = total == null ? -1 : cfg.growth.findLastIndex((g) => total >= g);
await card('growth', 880, 342, total == null ? 'Cowdi lớn theo số đóng góp trong năm.' : `Cowdi đang ở bậc ${forms[lv][1]} với ${num(total)} đóng góp trong một năm.`, (t) => {
  const X = (i) => 104 + i * 168;
  const seg = lv < 0 ? 0 : lv >= 4 ? 4 : lv + Math.min(1, (total - cfg.growth[lv]) / (cfg.growth[lv + 1] - cfg.growth[lv]));
  const css = `.fill{transform-origin:${X(0)}px 0;animation:fill 12s ease-out infinite}@keyframes fill{0%,80%,100%{transform:none}84%{transform:scaleX(0)}}`;
  const items = forms.map(([a, n, h, en], i) => `<g ${i === lv ? 'class="bob"' : i > lv ? 'opacity=".32"' : ''}>${img(a, X(i) - 76, 232 - h, 152, h)}</g>
<circle cx="${X(i)}" cy="256" r="12" fill="${i <= lv ? t.leaf : t.well}" stroke="${t.line}" stroke-width="3"/>${txt(X(i), 298, 20, n, { fill: i === lv ? t.green : t.soft, w: i === lv ? 700 : 500, anchor: 'middle' })}${en ? txt(X(i), 320, 16, en, { fill: t.soft, anchor: 'middle' }) : ''}`);
  return { css, body: `${txt(40, 54, 28, 'Mỗi đóng góp là một bó cỏ', { fill: t.ink, w: 700 })}${txt(40, 82, 18, 'Every contribution is a bunch of grass', { fill: t.soft })}${noteText(t, 840, 52)}
<rect x="${X(0)}" y="250" width="672" height="12" rx="6" fill="${t.well}"/>${seg ? `<rect class="fill" x="${X(0)}" y="250" width="${seg * 168}" height="12" rx="6" fill="${t.leaf}"/>` : ''}${items.join('')}` };
});

/* ---------- 4. Đồng cỏ ---------- */
await card('pasture', 880, 304, total == null ? 'Đồng cỏ đóng góp trong một năm.' : `${num(total)} đóng góp trong một năm, chuỗi hiện tại ${now} ngày, chuỗi dài nhất ${best} ngày.`, (t) => {
  const weeks = gh?.calendar?.weeks?.slice(-53) ?? Array.from({ length: 53 }, () => Array.from({ length: 7 }, (_, weekday) => ({ weekday, level: 0 })));
  const T = 30, x0 = 42;
  const css = `.c{transform-box:fill-box;transform-origin:50% 100%;animation:graze ${T}s linear infinite}
@keyframes graze{0%{opacity:1}1%,10%{opacity:.12}24%,100%{opacity:1}}
.cow{animation:walk ${T}s linear infinite}@keyframes walk{from{transform:translateX(-90px)}to{transform:translateX(900px)}}
.mun{animation:mun .7s ease-in-out infinite}@keyframes mun{50%{transform:translateY(-4px)}}`;
  const cols = weeks.map((w, i) => {
    const x = x0 + i * 15.1, at = ((x - 70 + 90) / 990) * T;
    return `<g class="c" style="animation-delay:${(at - T).toFixed(2)}s">${w.map((d) => {
      const y = 124 + d.weekday * 17.5, h = d.level ? 7 + d.level * 2.6 : 4;
      return `<path d="M${x.toFixed(1)} ${y + 12}q1-${h * 0.6} -1-${h}q4 ${h * 0.3} 4.5 ${h * 0.6}q0-${h * 0.8} 2-${h * 1.15}q1.500 ${h * 0.5} 1.500 ${h * 0.7}q2-${h * 0.5} 4.500-${h * 0.6}q-2 ${h * 0.6} -1.500 ${h}z" fill="${t.grass[d.level]}"/>`;
    }).join('')}</g>`;
  }).join('');
  const stat = (x, v, l, en) => `${txt(x, 58, 34, v, { fill: t.green, w: 700 })}${txt(x, 84, 17, l, { fill: t.ink })}${txt(x, 106, 16, en, { fill: t.soft })}`;
  return { css, body: `${stat(40, num(total), 'đóng góp trong một năm', 'contributions in a year')}${stat(330, gh ? `${now} ngày` : '–', 'chuỗi hiện tại', 'day streak now')}${stat(540, gh ? `${best} ngày` : '–', 'chuỗi dài nhất', 'longest day streak')}${noteText(t, 840, 46)}
<g transform="translate(0 22)"><path d="M0 122q220-20 440-6t440-6v180H0z" fill="${t.well}"/>${cols}
<g class="cow"><g class="mun">${img('cow_eat', 0, 142, 112, 120)}</g></g></g>` };
});

/* ---------- 5. Số liệu, ngôn ngữ ---------- */
const rows = [['res_milk', 'Commit trong năm', s.commits, 'Commits this year'], ['shop_contract', 'Yêu cầu gộp code', s.prs, 'Pull requests'], ['ui_search', 'Vấn đề đã báo', s.issues, 'Issues opened'], ['res_coin', 'Sao nhận được', s.stars, 'Stars earned'], ['ui_dex', 'Repo công khai', s.repos, 'Public repos']];
await card('stats', 434, 340, 'Số liệu GitHub: ' + rows.map((r) => `${r[1]} ${num(r[2])}`).join(', '), (t) => ({
  css: rows.map((_, i) => `.i${i}{animation:bob 3.2s ${i * 0.25}s ease-in-out infinite}`).join(''),
  body: `${txt(30, 50, 25, 'Túi đồ', { fill: t.ink, w: 700 })}${txt(120, 50, 18, 'Backpack', { fill: t.soft })}${noteText(t, 406, 48)}` + rows.map(([a, l, v, en], i) => `<g class="i${i}">${img(a, 30, 72 + i * 51, 38, 38, 'preserveAspectRatio="xMidYMid meet"')}</g>${txt(84, 90 + i * 51, 19, l, { fill: t.ink })}${txt(84, 110 + i * 51, 16, en, { fill: t.soft })}${txt(404, 101 + i * 51, 27, num(v), { fill: t.green, w: 700, anchor: 'end' })}`).join(''),
}));

const LANG = ['#7FBF4D', '#FF86A8', '#F5B83D', '#6FB7E9', '#A58BE8', '#D6A78A'];
const top = (gh?.languages ?? []).slice(0, 5).map((l) => ({ name: l.name, p: l.percent }));
const rest = 100 - top.reduce((a, l) => a + l.p, 0);
if (top.length && rest > 0.5) top.push({ name: 'Khác · Other', p: rest });
await card('languages', 434, 340, 'Ngôn ngữ dùng nhiều: ' + (top.map((l) => `${l.name} ${l.p.toFixed(0)}%`).join(', ') || waiting), (t) => {
  let y = 314;
  const bands = top.map((l, i) => { const h = (l.p / 100) * 184; y -= h; return `<rect x="30" y="${y.toFixed(1)}" width="130" height="${(h + 0.6).toFixed(1)}" fill="${LANG[i]}"/>`; }).join('');
  const css = `.milk{animation:milk 12s ease-out infinite}@keyframes milk{0%,76%,100%{transform:none}82%{transform:translateY(190px)}}`;
  return { css, body: `${txt(30, 50, 25, 'Bình sữa ngôn ngữ', { fill: t.ink, w: 700 })}${txt(186, 78, 17, 'Languages I use', { fill: t.soft })}
<clipPath id="bt"><path d="M66 96h56v20q32 12 32 44v136q0 18-18 18H52q-18 0-18-18V160q0-32 32-44z"/></clipPath>
<path d="M66 96h56v20q32 12 32 44v136q0 18-18 18H52q-18 0-18-18V160q0-32 32-44z" fill="${t.tile}"/><g clip-path="url(#bt)"><g class="milk">${bands}</g><rect x="46" y="150" width="10" height="136" rx="5" fill="#fff" opacity=".45"/></g>
<path d="M66 96h56v20q32 12 32 44v136q0 18-18 18H52q-18 0-18-18V160q0-32 32-44z" fill="none" stroke="${t.line}" stroke-width="4"/><rect x="58" y="76" width="72" height="24" rx="8" fill="#6FB7E9" stroke="${t.line}" stroke-width="4"/>
${top.length ? top.map((l, i) => `<rect x="186" y="${102 + i * 37}" width="20" height="20" rx="6" fill="${LANG[i]}" stroke="${t.line}" stroke-width="2"/>${txt(216, 119 + i * 37, 19, l.name, { fill: t.ink })}${txt(404, 119 + i * 37, 19, `${l.p < 1 ? '<1' : l.p.toFixed(0)}%`, { fill: t.soft, w: 700, anchor: 'end' })}`).join('') : wrap(waiting, 16).map((l, i) => txt(186, 190 + i * 28, 20, l, { fill: t.soft })).join('')}` };
});

/* ---------- 6. Bộ thẻ công nghệ ---------- */
const lum = (h) => { const v = parseInt(h, 16); return ((v >> 16) * 0.299 + ((v >> 8) & 255) * 0.587 + (v & 255) * 0.114) / 255; };
await card('stack', 880, 342, 'Công nghệ hay dùng: ' + cfg.stack.map((x) => x[0]).join(', '), (t, mode) => ({
  css: `.f{transform-box:fill-box;transform-origin:center;animation:flip 14s ease-in-out infinite}@keyframes flip{0%,4%,100%{transform:none}2%{transform:scaleX(0)}}`,
  body: txt(40, 54, 28, 'Bộ thẻ từ hay dùng', { fill: t.ink, w: 700 }) + txt(840, 53, 18, 'My everyday flashcards', { fill: t.soft, anchor: 'end' }) + cfg.stack.map(([n, k], i) => {
    const x = 40 + (i % 8) * 101.5, y = 78 + Math.floor(i / 8) * 122, ic = icons['si' + k];
    let c = ic ? ic.hex : '9B4F96';
    if (mode === 'dark' && lum(c) < 0.35) c = 'FFF4D6';
    if (mode === 'dark' && (k === 'Mysql' || k === 'Python')) c = '7DB6E0';
    if (mode === 'light' && lum(c) > 0.7) c = k === 'Javascript' ? 'C9A800' : k === 'React' ? '149ECA' : '3F2716';
    const mark = ic ? `<path transform="translate(${x + 27} ${y + 16}) scale(1.5)" d="${ic.path}" fill="#${c}"/>` : txt(x + 45, y + 48, 34, n, { fill: mode === 'dark' ? '#D9A6E8' : '#' + c, w: 700, anchor: 'middle' });
    return `<g class="f" style="animation-delay:${(i * 0.18).toFixed(2)}s"><rect x="${x}" y="${y}" width="90" height="108" rx="14" fill="${t.tile}" stroke="${t.line}" stroke-width="2.5"/>${mark}${txt(x + 45, y + 88, n.length > 9 ? 13.5 : 15, n, { fill: t.ink, w: 700, anchor: 'middle' })}</g>`;
  }).join(''),
}));

/* ---------- 7. Dự án ---------- */
await card('feature', 880, 380, `${cfg.feature.name}: ${cfg.feature.description} ${cfg.feature.descriptionEn}`, (t, mode) => {
  const f = cfg.feature;
  return { css: `.go{animation:go 2s ease-in-out infinite}@keyframes go{50%{transform:translateX(5px)}}`, body: `${img('river', 0, 0, 880, 380, 'preserveAspectRatio="xMidYMid slice"')}${mode === 'dark' ? '<rect width="880" height="380" fill="#141A3C" opacity=".5"/>' : ''}
<rect x="28" y="28" width="516" height="324" rx="22" fill="${t.card}" stroke="${t.line}" stroke-width="3"/>
${txt(56, 82, 38, f.name, { fill: t.ink, w: 700 })}${wrap(f.description, 42).map((l, i) => txt(56, 116 + i * 28, 20, l, { fill: t.ink })).join('')}${wrap(f.descriptionEn, 50).map((l, i) => txt(56, 204 + i * 24, 17, l, { fill: t.soft })).join('')}
<rect x="56" y="284" width="172" height="46" rx="23" fill="${t.leaf}" stroke="#2F5517" stroke-width="3"/>${txt(80, 314, 20, f.button, { fill: '#1F3310', w: 700 })}<path class="go" d="M198 299l8 8-8 8" fill="none" stroke="#1F3310" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="712" cy="350" rx="112" ry="10" fill="#000" opacity=".22"/><g class="bob">${img('cow_leg', 596, 60, 232, 290)}</g>` };
});
const scene = (n, mode, w, h, dim) => `${img(n, 0, 0, w, h, 'preserveAspectRatio="xMidYMid slice"')}${mode === 'dark' ? `<rect width="${w}" height="${h}" fill="#141A3C" opacity="${dim}"/>` : ''}`;
await card('heading', 880, 92, `${cfg.heading.title}. ${cfg.heading.titleEn}.`, () => ({
  body: `<rect width="880" height="92" fill="#7FBF4D"/><g class="bob">${img('res_coin', 34, 22, 48, 48)}</g>${txt(100, 58, 34, cfg.heading.title, { fill: '#1F3310', w: 700 })}${txt(842, 57, 22, cfg.heading.titleEn, { fill: '#1F3310', w: 700, anchor: 'end' })}`,
}));
await card('dict', 880, 380, `${cfg.dict.name}: ${cfg.dict.description} ${cfg.dict.descriptionEn}`, (t, mode) => {
  const f = cfg.dict;
  return { css: `.go{animation:go 2s ease-in-out infinite}@keyframes go{50%{transform:translateX(5px)}}`, body: `${scene('library', mode, 880, 380, 0.5)}
<g class="bob" style="animation-duration:4.5s"><rect x="40" y="24" width="308" height="332" rx="15" fill="#fff" stroke="${t.line}" stroke-width="3"/><clipPath id="pp"><rect x="42" y="26" width="304" height="328" rx="13"/></clipPath><image href="${art.dict_popup}" x="42" y="26" width="304" height="332" clip-path="url(#pp)" preserveAspectRatio="none"/></g>
<rect x="386" y="28" width="466" height="324" rx="22" fill="${t.card}" stroke="${t.line}" stroke-width="3"/>
${txt(414, 82, 38, f.name, { fill: t.ink, w: 700 })}${wrap(f.description, 37).map((l, i) => txt(414, 116 + i * 28, 20, l, { fill: t.ink })).join('')}${wrap(f.descriptionEn, 44).map((l, i) => txt(414, 204 + i * 24, 17, l, { fill: t.soft })).join('')}
<rect x="414" y="284" width="222" height="46" rx="23" fill="${t.leaf}" stroke="#2F5517" stroke-width="3"/>${txt(438, 314, 20, f.button, { fill: '#1F3310', w: 700 })}<path class="go" d="M606 299l8 8-8 8" fill="none" stroke="#1F3310" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<g class="bob">${img('cow_super', 712, 250, 130, 102)}</g>` };
});
for (const [i, p] of cfg.projects.entries()) {
  await card(`project-${i}`, 434, 372, `${p.name}: ${p.description} ${p.descriptionEn}`, (t, mode) => {
    const vi = wrap(p.description, 40), w = p.tag.length * 9.4 + 30;
    return { body: `${scene(p.scene, mode, 434, 196, 0.42)}
<ellipse cx="217" cy="186" rx="66" ry="8" fill="#000" opacity=".25"/><g class="bob" style="animation-delay:-${i * 0.7}s">${img(p.pet, 117, 18, 200, 170)}</g>
<rect y="196" width="434" height="180" fill="${t.card}"/><path d="M0 196h434" stroke="${t.line}" stroke-width="3"/>
${txt(26, 238, 28, p.name, { fill: t.ink, w: 700 })}${vi.map((l, j) => txt(26, 268 + j * 24, 18.5, l, { fill: t.ink })).join('')}${wrap(p.descriptionEn, 47).map((l, j) => txt(26, 268 + vi.length * 24 + j * 21, 16, l, { fill: t.soft })).join('')}
<rect x="16" y="16" width="${w}" height="32" rx="16" fill="${t.card}" stroke="${t.line}" stroke-width="2.5"/>${txt(16 + w / 2, 38, 16, p.tag, { fill: t.green, w: 700, anchor: 'middle' })}` };
  });
}

/* ---------- 8. Chân trang ---------- */
await card('footer', 880, 210, `${cfg.footer.title} ${cfg.footer.text} ${cfg.footer.textEn}`, (t, mode) => ({
  css: `.wv{transform-origin:760px 210px;animation:wv 1.8s ease-in-out infinite}@keyframes wv{50%{transform:rotate(3deg)}}`,
  body: `${img(mode === 'dark' ? 'space' : 'cloud', 0, 0, 880, 210, 'preserveAspectRatio="xMidYMid slice"')}${mode === 'dark' ? '<rect width="880" height="210" fill="#141A3C" opacity=".45"/>' : ''}
${txt(44, 88, 38, cfg.footer.title, { fill: t.ink, w: 700, extra: halo(t) })}${txt(46, 128, 21, cfg.footer.text, { fill: t.ink, w: 700, extra: halo(t, 7) })}${txt(46, 160, 18, `Thanks for stopping by! ${cfg.footer.textEn}`, { fill: t.ink, w: 700, extra: halo(t, 7) })}
<g class="wv">${img('cow_write', 630, 26, 210, 188)}</g>`,
}));

/* ---------- README ---------- */
const pic = (n, alt, width, url) => {
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
  return url ? `<a href="${esc(url)}">${p}</a>` : p;
};
const P = cfg.projects, block = (...a) => `<p align="center">\n  ${a.join('\n  ')}\n</p>\n`;
if (!process.env.CARDS_DIR) await fs.writeFile(path.join(ROOT, 'README.md'), [
  '<!-- File này do profile/render.mjs ghi ra. Muốn đổi nội dung thì sửa profile/config.json. -->\n',
  block(pic('header', `${cfg.name}. ${cfg.role}. ${cfg.roleEn}.`, '100%')),
  block(pic('heading', `${cfg.heading.title}. ${cfg.heading.titleEn}.`, '100%')),
  block(pic('feature', `${cfg.feature.name}: ${cfg.feature.description} ${cfg.feature.descriptionEn}`, '100%', cfg.feature.url)),
  block(pic('dict', `${cfg.dict.name}: ${cfg.dict.description} ${cfg.dict.descriptionEn}`, '100%', cfg.dict.url)),
  ...[0, 2].map((i) => block(...[i, i + 1].filter((j) => P[j]).map((j) => pic(`project-${j}`, `${P[j].name}: ${P[j].description} ${P[j].descriptionEn}`, '49%', P[j].url)))),
  block(pic('about', `${cfg.about.word}: ${cfg.about.senses.join(' ')} ${cfg.about.sensesEn.join(' ')}`, '100%')),
  block(pic('stack', 'Công nghệ hay dùng: ' + cfg.stack.map((x) => x[0]).join(', '), '100%')),
  block(pic('growth', 'Cowdi lớn theo số đóng góp trong năm. Cowdi grows with contributions.', '100%')),
  block(pic('pasture', 'Đồng cỏ đóng góp trong một năm. A year of contributions as a pasture.', '100%')),
  block(pic('stats', 'Số liệu GitHub. GitHub stats.', '49%'), pic('languages', 'Ngôn ngữ dùng nhiều. Most used languages.', '49%')),
  block(pic('footer', `${cfg.footer.title} ${cfg.footer.text} ${cfg.footer.textEn}`, '100%', cfg.footer.url)),
].join('\n'));
console.log('Đã vẽ xong vào', OUT);
