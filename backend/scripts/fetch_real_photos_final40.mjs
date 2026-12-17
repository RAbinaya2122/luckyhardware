import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, "..");
const cacheDir = path.join(backendDir, "raw-photos-cache");
const manifestPath = path.join(backendDir, "data", "real-photo-assignments.json");

const NOISE_RE =
  /\(PSF\)|clipart|diagram|schematic|flowchart|blueprint|receipt|invoice|letterhead|patent|catalog|brochure|flyer|poster|newspaper|logo|icon|symbol|cartoon|vector|drawing|sketch|watercolor|engraving|portrait|selfie|wedding|concert|venue|hotel|museum|metropolitan|monument|statue|cemetery|gravestone|astronaut|cassette|vhs|skatepark|locomotive|panzer|sherman|battle\s+tank|military|army|navy|seabees|toy|lego|puppy|kitten|flower|sunset|sunrise|bird|horse|bicycle|motorcycle|accident|crashed|church|boathouse|lodge|crock|firebucket|harness|armorer|medieval|roman|ancient|archaeolog|artifact|painting|\b(17|18|19)\d{2}\b|\bMET\b|Index of American/i;

const GROUPS = [
  {
    matchSlug: /screw|bolt|nut|nail|turnbuckle/i,
    categories: ["Category:Screws", "Category:Bolts", "Category:Nuts_(hardware)", "Category:Nails_(fasteners)", "Category:Fasteners", "Category:Wall_plugs"],
    searches: ["screws bolts", "hex bolt nut", "wood screws", "steel nails", "wall anchor bolt"],
    matchRe: /screw|bolt|nut|nail|fastener|anchor|washer|turnbuckle|plug/i,
  },
  {
    matchSlug: /hinge|bracket|handle|aldrop|catch|latch/i,
    categories: ["Category:Hinges", "Category:Door_handles", "Category:Brackets", "Category:Cabinet_hardware", "Category:Latches"],
    searches: ["door hinge", "shelf bracket", "cabinet handle", "metal hinge", "door latch"],
    matchRe: /hinge|bracket|handle|latch|knob|hardware|steel|door/i,
  },
  {
    matchSlug: /door.*27|door.*30|pvc-door|frp-door/i,
    categories: ["Category:Doors", "Category:Interior_doors"],
    searches: ["white door interior", "panel door", "pvc door"],
    matchRe: /door|panel/i,
  },
  {
    matchSlug: /ladder/i,
    categories: ["Category:Ladders", "Category:Stepladders"],
    searches: ["step ladder aluminum", "ladder construction"],
    matchRe: /ladder/i,
  },
  {
    matchSlug: /castor|wheel/i,
    categories: ["Category:Casters"],
    searches: ["caster wheel", "swivel caster", "industrial wheel"],
    matchRe: /caster|castor|wheel/i,
  },
  {
    matchSlug: /rope|strap|belt/i,
    categories: ["Category:Ropes", "Category:Tie_down_straps", "Category:Cordage"],
    searches: ["rope coil", "braided nylon rope", "ratchet strap", "bungee strap"],
    matchRe: /rope|cord|strap|belt|twine/i,
  },
  {
    matchSlug: /sack/i,
    categories: ["Category:Sacks", "Category:Sandbags"],
    searches: ["sandbag construction", "burlap sack", "woven bag"],
    matchRe: /sack|bag/i,
  },
  {
    matchSlug: /sprayer|delivery-pipe/i,
    categories: ["Category:Agricultural_sprayers", "Category:Sprayers", "Category:Water_hoses"],
    searches: ["knapsack sprayer", "garden sprayer", "water hose pipe", "irrigation hose"],
    matchRe: /spray|sprayer|hose|pipe|irrigat/i,
  },
  {
    matchSlug: /glue|adhesive|epoxy|putty|sealer|foam|lubricant/i,
    categories: ["Category:Adhesives", "Category:Glue", "Category:Lubricants", "Category:Sealants"],
    searches: ["glue bottle", "epoxy glue", "sealant tube", "spray oil can", "polyurethane foam"],
    matchRe: /glue|adhesive|epoxy|sealant|silicone|foam|lubricant|spray|oil|putty|resin/i,
  },
  {
    matchSlug: /chainsaw|miter|drilling|overflow/i,
    categories: ["Category:Chainsaws", "Category:Miter_saws", "Category:Core_drills", "Category:Pipe_fittings"],
    searches: ["chainsaw", "miter saw", "core drill", "pipe flange fitting", "power saw"],
    matchRe: /saw|drill|chainsaw|flange|pipe|fitting|cut/i,
  },
];

async function queryWmCat(cat) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=45&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1000&format=json`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return [];
    const d = await r.json();
    return Object.values(d.query?.pages || {}).map((p) => {
      const ii = p.imageinfo?.[0];
      return ii ? { source: "wikimedia-cat", title: (p.title || "").replace(/^File:/i, ""), url: ii.thumburl || ii.url, thumb: ii.thumburl || ii.url, mime: ii.mime, width: Number(ii.thumbwidth || ii.width || 0), height: Number(ii.thumbheight || ii.height || 0) } : null;
    }).filter(Boolean);
  } catch { return []; }
}

async function queryWmSearch(q) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1000&format=json`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return [];
    const d = await r.json();
    return Object.values(d.query?.pages || {}).map((p) => {
      const ii = p.imageinfo?.[0];
      return ii ? { source: "wikimedia", title: (p.title || "").replace(/^File:/i, ""), url: ii.thumburl || ii.url, thumb: ii.thumburl || ii.url, mime: ii.mime, width: Number(ii.thumbwidth || ii.width || 0), height: Number(ii.thumbheight || ii.height || 0) } : null;
    }).filter(Boolean);
  } catch { return []; }
}

async function queryOpenverse(q) {
  try {
    const r = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&category=photograph&license_type=commercial&page_size=20&page=1`, { headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.results || []).map((x) => ({ source: `openverse:${x.source}`, title: x.title || "", url: x.url, thumb: x.thumbnail || x.url, mime: "image/jpeg", width: Number(x.width || 600), height: Number(x.height || 400) }));
  } catch { return []; }
}

function valid(c, matchRe) {
  if (!c.url || c.url.includes("greenhardwares") || c.url.includes("fileicon")) return false;
  if (c.mime && !["image/jpeg", "image/png", "image/webp"].includes(c.mime)) return false;
  if (c.width && c.width < 360) return false;
  if (!c.title || c.title.length > 90 || NOISE_RE.test(c.title)) return false;
  return matchRe.test(c.title);
}

async function download(cand, slug) {
  for (const u of [cand.url, cand.thumb].filter(Boolean)) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" }, redirect: "follow", signal: AbortSignal.timeout(10000) });
      if (!r.ok) continue;
      const ct = (r.headers.get("content-type") || "").toLowerCase();
      if (!ct.startsWith("image/") || ct.includes("svg") || ct.includes("gif")) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 12000) continue;
      const ext = ct.includes("png") ? ".png" : ct.includes("webp") ? ".webp" : ".jpg";
      const filePath = path.join(cacheDir, `${slug}${ext}`);
      await fs.writeFile(filePath, buf);
      return { filePath, bytes: buf.length, url: u };
    } catch {}
  }
  return null;
}

async function main() {
  const data = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const used = new Set(data.assigned.map((a) => a.source_url).filter(Boolean));
  const unresolved = data.unresolved || [];
  console.log(`Resolving final ${unresolved.length} items...`);

  const groupPools = new Map();
  for (const g of GROUPS) {
    const cands = [];
    const wmCatHits = await Promise.all(g.categories.map(queryWmCat));
    const wmSearchHits = await Promise.all(g.searches.map(queryWmSearch));
    const ovHits = await Promise.all(g.searches.slice(0, 2).map(queryOpenverse));
    for (const arr of [...wmCatHits, ...wmSearchHits, ...ovHits]) {
      for (const item of arr) cands.push(item);
    }
    groupPools.set(g, cands);
  }

  const stillUnresolved = [];
  for (const u of unresolved) {
    const g = GROUPS.find((gr) => gr.matchSlug.test(u.slug)) || GROUPS[0];
    const cands = (groupPools.get(g) || []).filter((c) => !used.has(c.url) && valid(c, g.matchRe));
    let dl = null;
    for (const c of cands.slice(0, 6)) {
      used.add(c.url);
      const got = await download(c, u.slug);
      if (got) {
        dl = {
          slug: u.slug,
          name: u.name,
          source: c.source,
          title: c.title,
          source_url: got.url,
          cached_file: got.filePath,
          raw_bytes: got.bytes,
        };
        break;
      }
    }
    if (dl) data.assigned.push(dl);
    else stillUnresolved.push(u);
  }

  data.unresolved = stillUnresolved;
  await fs.writeFile(manifestPath, JSON.stringify(data, null, 2));
  console.log(`FINAL STATUS: ${data.assigned.length}/269 assigned, ${stillUnresolved.length} unresolved.`);
  if (stillUnresolved.length) console.log(stillUnresolved.map((x) => x.slug));
}

main().catch((e) => { console.error(e); process.exit(1); });
