// Every number the page shows is worked out here from data.js (Sleeper). Weeks 1-14 = regular season. Tested by tools/test.mjs.
import D from './data.js';
export { D };
export const IDS = Object.keys(D.names).map(Number), REG = 14;
export const name = id => D.names[id], poss = id => name(id) + (/s$/.test(name(id)) ? '’' : '’s');
const S = D.scores, O = D.opp, sum = a => a.reduce((x, y) => x + y, 0), r2 = x => Math.round(x * 100) / 100;
export const f2 = x => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Team `t`'s record if it had played `s`'s 14 opponents (when that opponent is `t` itself, it plays `s`). */
export const swap = (t, s = t) => { let w = 0; for (let i = 0; i < REG; i++) { let o = O[s][i]; if (o === t) o = s; w += S[t][i] > S[o][i]; } return [w, REG - w]; };
export const allPlay = t => { let w = 0; for (let i = 0; i < REG; i++) for (const o of IDS) if (o !== t) w += S[t][i] > S[o][i]; return [w, REG * 11 - w]; };
export const pf = t => r2(sum(S[t].slice(0, REG)));
export const rankPF = t => 1 + IDS.filter(o => pf(o) > pf(t)).length;
export const luck = t => r2(swap(t)[0] - allPlay(t)[0] / 11);
export const weekRank = (t, i) => 1 + IDS.filter(o => S[o][i] > S[t][i]).length;
/** Regular season wins where the opponent had one of the two lowest scores of the week. */
export const softWins = t => S[t].slice(0, REG).filter((x, i) => x > S[O[t][i]][i] && weekRank(O[t][i], i) >= 11).length;
export const rec = a => a.join('-');
export const GRAVES = {
  1: ['Most Points In The League', '2,076.88 And Still 7-7'], 11: ['Won 10 Of His Last 11', 'Then Lost By 5.18'], 8: ['10-4 In The Regular Season', '21.2 Points Died On The Bench'],
  7: ['7-7', 'Missed The Playoffs By 0.80'], 5: ['Buried By The Mirage', 'Week 15, 148.06 To 121.16'], 10: ['4th Most Points', 'Went 6-8 Anyway'],
  2: ['Dropped 163.46 In Week 1', 'Never Did It Again'], 9: ['Scored 146.94 In Week 9', 'Lost Anyway'], 6: ['5-9', 'But He Beat Kareem And Othman'], 12: ['36.58 In Week 8', 'Lowest Score Of The Year'],
};
export const TITLES = { 1: 'The Ghost Commissioner', 2: 'Peaked In Week 1', 3: 'The Mirage', 4: 'The Real One', 5: 'Perfectly Average', 6: 'The Giant Killer', 7: 'Mr. 0.80', 8: 'Luckiest Man Alive', 9: 'Cursed Schedule', 10: 'Robbed', 11: 'One Bench Move Away', 12: 'Rest In Pieces' };
export const LINES = {
  1: 'Dropped 173.20 in Week 16, the best score of the week. He was already out.', 2: 'Opened with 163.46, his best game of the season.', 3: '8-6 on his own schedule. 3-11 on Adnaan’s.',
  4: 'Four top scores of the week. Nobody else had more than two.', 5: 'If everybody played everybody, he is 77-77. Exactly.', 6: 'One top half score all season. Won five games.',
  7: 'Beat Ahsen by 65.76, then lost Week 14 by 0.80.', 8: '2.45 more wins than his scores deserved. Most in the league.', 9: '3-11, with 154.42 in Week 4 to show for it.',
  10: 'Three fewer wins than his scores deserved.', 11: 'Justice Hill had 17.3 on the bench. He lost by 5.18.', 12: 'Put up 155.98 in Week 2 and 36.58 in Week 8.',
};
/** The bench move that would have flipped a semifinal: [benched name, points, starter who sat in the spot, points, new total] */
export const benchFix = (id, inn, out) => { const m = D.semis[id], b = m.bench.find(p => p[0] === inn), s = m.starters.find(p => p[0] === out); return { inn: b, out: s, total: r2(m.total - s[1] + b[1]) }; };
/** One made-up final: each side gets one of its own 16 real weekly scores at random. */
export const playFinal = (rand = Math.random) => { const a = Math.floor(rand() * 16), b = Math.floor(rand() * 16); return { a: S[4][a], aw: a + 1, b: S[3][b], bw: b + 1 }; };
export const ahsenOdds = () => { let w = 0; for (const a of S[4]) for (const b of S[3]) w += a > b; return w / 256; };

/* The real final, Week 17, straight from Sleeper */
export const KICKOFF = Date.UTC(2027, 0, 1, 1, 15), LAST_CALL = Date.UTC(2027, 0, 5, 6, 0); // Thu Dec 31 8:15 PM ET (Ahsen's Bengals); Tue 1 AM ET, after Monday night
export function finalState(matchups, bracket, status, now) {
  const pt = id => matchups?.find(m => m.roster_id === id)?.points || 0, a = pt(4), b = pt(3), last = bracket?.find(g => g.p === 1);
  const done = !!last?.w || ((status === 'complete' || now > LAST_CALL) && a + b > 0);
  return { a, b, state: done ? 'done' : now >= KICKOFF || a + b > 0 ? 'live' : 'pre', winner: done ? last?.w || (a > b ? 4 : 3) : 0 };
}
export async function readFinal(now = Date.now()) {
  const g = p => fetch(`https://api.sleeper.app/v1/league/${D.league}${p}`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  const [m, w, l] = await Promise.all([g('/matchups/17'), g('/winners_bracket'), g('')]); if (!m) return null; return finalState(m, w, l?.status, now);
}
