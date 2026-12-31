// Reads the resort's public status page and writes status.json for the app. Run by .github/workflows/status.yml
import { readFileSync, writeFileSync } from 'node:fs';
const URL_ = 'https://www.parkcitymountain.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx';
let text;
if (process.argv[2]) text = readFileSync(process.argv[2], 'utf8');
else { const r = await fetch(URL_, { signal: AbortSignal.timeout(30000) }); console.log('HTTP', r.status); if (!r.ok) process.exit(1); text = await r.text(); }
// the page holds the feed twice; use the copy with readable names ("Blue", not 2)
const feeds = [...text.matchAll(/FR\.TerrainStatusFeed\s*=\s*(\{.*\})\s*;?/g)].map(m => { try { return JSON.parse(m[1]); } catch { return null; } });
const feed = feeds.find(f => /^\d{4}-\d\d-\d\dT/.test(f?.Date) && typeof f.GroomingAreas?.[0]?.Trails?.[0]?.Difficulty === 'string');
if (!feed) { console.log('No readable feed. Has the page changed?', text.length, 'characters, title:', text.match(/<title>([^<]*)/)?.[1]?.trim().slice(0, 80), '| mentions of the feed:', text.split('TerrainStatusFeed').length - 1, '| copies parsed:', feeds.map(f => f && f.Date), '| start:', JSON.stringify(text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 600))); process.exit(1); }
const list = feed.Lifts?.length ? feed.Lifts : feed.GroomingAreas.flatMap(a => a.Lifts || []), lifts = {}, trails = {};
for (const l of list) lifts[l.Name.trim()] = [String(l.Status), l.CloseTime || '', Number(l.WaitTimeInMinutes) || 0];
for (const a of feed.GroomingAreas) for (const t of a.Trails) trails[t.Name.trim()] = (t.IsOpen ? 1 : 0) + (t.IsGroomed ? 2 : 0);
if (Object.keys(lifts).length < 20 || Object.keys(trails).length < 100) { console.log('Feed looks incomplete'); process.exit(1); }
writeFileSync('status.json', JSON.stringify({ time: feed.Date, lifts, trails }));
const n = {}; for (const l of Object.values(lifts)) n[l[0]] = (n[l[0]] || 0) + 1;
console.log(feed.Date, JSON.stringify(n), Object.values(trails).filter(x => x & 1).length + ' trails open', Object.values(trails).filter(x => x & 2).length + ' groomed');
