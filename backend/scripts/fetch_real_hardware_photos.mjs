/**
 * Lucky Hardwares — Strict Real Hardware Photograph Fetcher (v2)
 *
 * Improvements over v1:
 *  1. Purges noisy round-1 matches (long Flickr stories, museum artifacts/watercolor scans,
 *     off-topic descriptions where only tags matched).
 *  2. Enforces STRICT title-only noun matching + rejects MET/Museum/18xx/19xx artifacts.
 *  3. Fixes rule precedence (hose before pipe, adhesive before bucket, glove before spirit level).
 *  4. Adds rich Wikimedia Commons hardware category pools alongside Openverse pages 1-2.
 */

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
  /\b(receipt|invoice|letterhead|patent|catalog|brochure|flyer|poster|newspaper|diagram|schematic|flowchart|blueprint|chart|map|logo|icon|symbol|cartoon|vector|clipart|drawing|sketch|watercolor|engraving|portrait|selfie|wedding|concert|venue|hotel|museum|metropolitan|monument|statue|cemetery|gravestone|astronaut|cassette|vhs|skatepark|locomotive|panzer|sherman|battle\s+tank|military|army|navy|seabees|toy|lego|puppy|kitten|flower|sunset|sunrise|bird|horse|bicycle|motorcycle|accident|crashed|church|boathouse|lodge|crock|firebucket|harness|armorer|medieval|roman|ancient|archaeolog|artifact|painting|glass\s+window|alstonville|memphis)\b|\b(17|18|19)\d{2}\b|\bMET\b|Index of American/i;

const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));

const WIKIMEDIA_CATEGORY_POOLS = {
  valves: ["Category:Valves", "Category:Ball_valves", "Category:Gate_valves"],
  fasteners: [
    "Category:Fasteners",
    "Category:Nuts_(hardware)",
    "Category:Screws",
    "Category:Bolts",
    "Category:Nails_(fasteners)",
  ],
  wrenches: ["Category:Wrenches", "Category:Spanners"],
  tools: [
    "Category:Hand_tools",
    "Category:Pliers",
    "Category:Screwdrivers",
    "Category:Saws",
    "Category:Hammers",
    "Category:Power_tools",
    "Category:Drills",
  ],
  electrical: [
    "Category:Electric_switches",
    "Category:Circuit_breakers",
    "Category:Electrical_cables",
    "Category:Electric_motors",
    "Category:LED_light_bulbs",
    "Category:Electrical_outlets",
  ],
  plumbing: [
    "Category:Plumbing",
    "Category:Pipes",
    "Category:Faucets",
    "Category:Sinks",
    "Category:Toilets",
    "Category:Water_pumps",
    "Category:Pumps",
  ],
  tanks: ["Category:Water_tanks", "Category:Plastic_barrels", "Category:Water_storage"],
  locks: ["Category:Padlocks", "Category:Door_locks", "Category:Hinges", "Category:Door_handles"],
  paints: ["Category:Paint_brushes", "Category:Paint_rollers", "Category:Paint"],
  safety: ["Category:Hard_hats", "Category:Work_gloves", "Category:Safety_goggles", "Category:Personal_protective_equipment"],
  machinery: ["Category:Air_compressors", "Category:Electric_generators", "Category:Welding_equipment", "Category:Chainsaws"],
  garden: ["Category:Garden_hoses", "Category:Irrigation_sprinklers", "Category:Garden_tools", "Category:Ropes"],
  adhesives: ["Category:Adhesives", "Category:Glue", "Category:Adhesive_tape", "Category:Silicone"],
  doors: ["Category:Doors", "Category:Ladders", "Category:Buckets"],
};

function getSearchSpec(item) {
  const text = `${item.name} ${item.subcategory} ${item.category_slug}`.toLowerCase();

  // Order matters: more specific nouns FIRST!
  const rules = [
    // Safety gear FIRST (so "Level B" gloves doesn't match spirit level!)
    [/glove/, ["work gloves leather", "protective gloves"], "safety", /glove/i],
    [/helmet|hard hat/, ["construction hard hat", "yellow safety helmet"], "safety", /helmet|hard\s*hat/i],
    [/goggle|glasses|face shield|welding mask/, ["safety goggles glasses", "protective safety glasses"], "safety", /goggle|glass|shield|visor/i],
    [/ear\s*muff|ear\s*plug/, ["hearing protection earmuffs", "safety ear muffs"], "safety", /ear|muff|hearing/i],
    [/boot|shoe/, ["work boots leather", "safety boots steel"], "safety", /boot|shoe|workboot/i],
    [/vest|harness|cone|respirator|mask/, ["high visibility safety vest", "safety respirator mask"], "safety", /vest|mask|cone|harness|respirator/i],

    // Adhesives & tapes BEFORE buckets & pipes
    [/caulking|sealant|silicone|gap filler/, ["silicone sealant caulk", "caulking gun"], "adhesives", /caulk|silicone|sealant/i],
    [/ptfe|teflon|duct tape|mounting tape|insulation tape|measuring tape/, ["duct tape roll", "tape measure", "adhesive tape"], "adhesives", /tape|roll|measure/i],
    [/glue|adhesive|epoxy|solvent cement/, ["wood glue bottle", "glue tube epoxy", "pvc cement"], "adhesives", /glue|adhesive|epoxy|cement|caulk/i],
    [/lubricant|spray/, ["lubricant spray can", "aerosol oil can"], "adhesives", /spray|oil|lubricant|aerosol/i],

    // Agricultural hoses & sprayers BEFORE pipes
    [/hose/, ["garden hose pipe", "water hose coil"], "garden", /hose/i],
    [/sprayer/, ["garden pump sprayer", "knapsack sprayer"], "garden", /spray/i],
    [/sprinkler|drip|emitter|fogger|irrigation/, ["lawn sprinkler", "drip irrigation"], "garden", /sprinkler|irrigat|drip/i],
    [/shears|trowel|pruning/, ["pruning shears", "garden hand trowel"], "garden", /shear|trowel|prun|garden/i],

    // Power tools
    [/angle grinder/, ["angle grinder", "grinder tool"], "tools", /grinder|angle/i],
    [/tile cutter|marble.*cutter|rotary cutter|cut-off|chop saw/, ["power saw metal", "circular saw"], "tools", /saw|cutter|cut/i],
    [/circular saw|miter saw/, ["circular saw blade", "miter saw"], "tools", /saw|blade/i],
    [/jigsaw/, ["woodwork jigsaw", "jigsaw tool"], "tools", /jigsaw|saw/i],
    [/cordless.*drill|impact.*drill|impact.*driver|drill/, ["cordless drill", "electric power drill"], "tools", /drill|driver/i],
    [/rotary hammer|demolition/, ["rotary hammer drill", "demolition hammer"], "tools", /hammer|drill/i],
    [/planer/, ["wood planer carpentry", "hand plane tool"], "tools", /plan/i],
    [/router/, ["woodworking router", "wood router bit"], "tools", /router/i],
    [/sander/, ["orbital sander", "wood sanding tool"], "tools", /sander|sand/i],
    [/heat gun/, ["heat gun tool", "hot air gun"], "tools", /heat|stripper/i],
    [/blower/, ["air blower tool", "dust blower"], "tools", /blower/i],
    [/bench grinder/, ["bench grinder", "grinding wheel"], "tools", /grinder|wheel/i],

    // Hand tools
    [/claw hammer|ball peen|sledge|mallet|hammer/, ["claw hammer", "carpenter hammer"], "tools", /hammer|mallet/i],
    [/pipe wrench|adjustable wrench|spanner/, ["pipe wrench", "combination spanner wrench"], "wrenches", /wrench|spanner/i],
    [/plier|cutter|nipper/, ["combination pliers", "wire cutter pliers"], "tools", /plier|cutter|nipper/i],
    [/screwdriver/, ["screwdriver set", "screwdrivers tools"], "tools", /screwdriver/i],
    [/hex key|allen/, ["allen hex key wrench", "hex wrench set"], "wrenches", /allen|hex|wrench/i],
    [/socket set|ratchet/, ["socket wrench set", "ratchet socket"], "wrenches", /socket|ratchet|wrench/i],
    [/chisel/, ["wood chisel set", "steel chisel tool"], "tools", /chisel/i],
    [/hacksaw|hand saw|saw/, ["hacksaw metal", "carpenter handsaw"], "tools", /saw|hacksaw/i],
    [/spirit level|measuring/, ["spirit level tool", "tape measure"], "tools", /level|tape|measure/i],

    // Electrical items
    [/mcb|rccb|breaker|distribution board|isolator|stabilizer|voltage/, ["circuit breaker electrical", "electrical distribution panel"], "electrical", /breaker|mcb|panel|switchgear/i],
    [/switch|socket|extension|regulator/, ["wall light switch", "electrical socket outlet"], "electrical", /switch|socket|outlet|plug/i],
    [/wire|cable/, ["copper electrical wire", "insulated power cable"], "electrical", /wire|cable|copper/i],
    [/led|bulb|batten|floodlight/, ["led light bulb", "led lamp bulb"], "electrical", /bulb|led|lamp|light/i],
    [/fan/, ["ceiling fan", "exhaust fan electric"], "electrical", /fan/i],
    [/conduit|electrical/, ["electrical conduit pipe", "pvc conduit"], "electrical", /conduit|pipe/i],

    // Plumbing taps & valves & pipes
    [/bib cock|tap|faucet|pillar cock|mixer|health faucet|shower/, ["chrome water faucet", "kitchen sink faucet tap"], "plumbing", /faucet|tap|shower|mixer/i],
    [/ball valve|gate valve|foot valve|float valve|flush valve|stop cock|non-return|valve/, ["brass ball valve", "gate valve pipe"], "valves", /valve/i],
    [/sink|basin|wc|toilet|cistern|urinal|seat cover/, ["ceramic bathroom sink", "wash basin bathroom"], "plumbing", /sink|basin|toilet|cistern/i],
    [/elbow|tee|coupler|reducer|flange|union|clamp|saddle|trap|grating/, ["pvc pipe fitting", "plumbing pipe elbow"], "plumbing", /pipe|fitting|elbow|tee|valve|plumb/i],
    [/cpvc|upvc|swr|hdpe|pvc pipe|borewell pipe|pipe/, ["pvc water pipe", "plastic plumbing pipes"], "plumbing", /pipe|tube|plumb/i],

    // Paints
    [/brush/, ["paint brush", "paint brushes"], "paints", /brush/i],
    [/roller|tray/, ["paint roller wall", "paint roller tray"], "paints", /roller|paint/i],
    [/putty|primer|emulsion|enamel|varnish|thinner|paint/, ["paint can bucket", "house paint cans"], "paints", /paint|varnish|primer|bucket/i],

    // Water tanks
    [/water tank|loft tank|sump|overhead tank|tank/, ["plastic water tank", "water storage tank"], "tanks", /tank|barrel|drum|water/i],

    // Hardware fittings & Fasteners
    [/bolt|nut|screw|anchor|washer|nail|rivet/, ["bolts nuts screws", "stainless hex bolt", "wood screws"], "fasteners", /bolt|nut|screw|nail|washer|fastener/i],
    [/padlock|mortise|door lock|lock/, ["brass padlock", "door lock latch"], "locks", /lock|padlock/i],
    [/hinge/, ["stainless door hinge", "brass door hinges"], "locks", /hinge/i],
    [/handle|knob|latch|tower bolt|stopper|closer|bracket|channel|castor|wheel/, ["door handle hardware", "castor wheel", "shelf bracket"], "locks", /handle|latch|bracket|castor|wheel|bolt|hook/i],

    // Motors, Pumps, Engines
    [/submersible|borewell|jet pump|monobloc|centrifugal|open-well|booster|pump/, ["centrifugal water pump", "electric water pump"], "plumbing", /pump|motor/i],
    [/electric motor|motor/, ["electric induction motor", "ac electric motor"], "electrical", /motor/i],
    [/compressor/, ["air compressor machine", "portable air compressor"], "machinery", /compressor/i],
    [/welding/, ["arc welding machine", "electric welder"], "machinery", /weld|arc/i],
    [/generator/, ["portable power generator", "diesel generator"], "machinery", /generator|engine/i],
    [/pressure washer/, ["pressure washer cleaning", "high pressure washer"], "machinery", /washer|spray/i],
    [/chainsaw|brush cutter|engine/, ["chainsaw tool", "diesel petrol engine"], "machinery", /chainsaw|engine|cutter/i],

    // Tarpaulins, Ropes, Buckets, Building
    [/tarpaulin|sheet|sack|bag|cover/, ["blue tarpaulin tarp", "waterproof tarp cover"], "doors", /tarp|sheet|cover|sack|canvas/i],
    [/rope|strap|lashing/, ["braided nylon rope", "twisted rope coil"], "garden", /rope|cord|strap/i],
    [/bucket|tub|ghamela/, ["plastic utility bucket", "construction bucket"], "doors", /bucket|pail|tub/i],
    [/door|frame|ventilator/, ["white pvc door", "interior panel door"], "doors", /door|frame|panel/i],
    [/ladder/, ["aluminum step ladder", "extension ladder"], "doors", /ladder/i],
    [/cement|grout|waterproofing|admixture|trowel|concrete/, ["concrete masonry trowel", "cement mixing construction"], "tools", /cement|concrete|mortar|trowel/i],
    [/wire mesh|binding wire/, ["galvanized wire mesh", "steel wire coil"], "fasteners", /mesh|wire|fence/i],
  ];

  for (const [re, queries, wmPoolKey, matchRe] of rules) {
    if (re.test(text)) return { queries, wmPoolKey, matchRe };
  }
  return {
    queries: ["hardware tools workshop", "metal tools wrench"],
    wmPoolKey: "tools",
    matchRe: /tool|hardware|wrench|metal|steel|pipe|paint|door|tank/i,
  };
}

async function queryOpenverse(query, page = 1) {
  const url =
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}` +
    `&category=photograph&license_type=commercial&page_size=20&page=${page}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 429) {
      await SLEEP(3000);
      return [];
    }
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((x) => ({
      source: `openverse:${x.source || "unknown"}`,
      title: String(x.title || ""),
      url: x.url,
      thumb: x.thumbnail || x.url,
      width: Number(x.width || 0),
      height: Number(x.height || 0),
      license: x.license || "",
    }));
  } catch {
    return [];
  }
}

async function queryWikimediaCategory(catTitle) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(
      catTitle
    )}&gcmtype=file&gcmlimit=40&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000&format=json`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0 (dev@luckyhardwares.local)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Object.values(data.query?.pages || {})
      .map((p) => {
        const ii = p.imageinfo?.[0];
        if (!ii) return null;
        return {
          source: "wikimedia",
          title: String(p.title || "").replace(/^File:/i, ""),
          url: ii.thumburl || ii.url,
          thumb: ii.thumburl || ii.url,
          mime: ii.mime || "",
          width: Number(ii.thumbwidth || ii.width || 0),
          height: Number(ii.thumbheight || ii.height || 0),
          license: ii.extmetadata?.LicenseShortName?.value || "CC",
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function queryWikimediaSearch(query) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=20` +
    `&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000&format=json`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0 (dev@luckyhardwares.local)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Object.values(data.query?.pages || {})
      .map((p) => {
        const ii = p.imageinfo?.[0];
        if (!ii) return null;
        return {
          source: "wikimedia",
          title: String(p.title || "").replace(/^File:/i, ""),
          url: ii.thumburl || ii.url,
          thumb: ii.thumburl || ii.url,
          mime: ii.mime || "",
          width: Number(ii.thumbwidth || ii.width || 0),
          height: Number(ii.thumbheight || ii.height || 0),
          license: ii.extmetadata?.LicenseShortName?.value || "CC",
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function isCleanTitle(title, matchRe) {
  if (!title || title.length > 85) return false;
  if (NOISE_RE.test(title)) return false;
  return matchRe.test(title);
}

function scoreCandidate(cand, matchRe) {
  if (!cand.url || cand.url.includes("greenhardwares") || cand.url.includes("fileicon")) return -999;
  if (cand.mime && !["image/jpeg", "image/png", "image/webp"].includes(cand.mime)) return -999;
  if (cand.width && cand.width < 420) return -999;
  if (cand.height && cand.height < 280) return -999;
  if (cand.width && cand.height) {
    const ratio = cand.width / cand.height;
    if (ratio > 2.4 || ratio < 0.45) return -999;
  }
  if (!isCleanTitle(cand.title, matchRe)) return -999;

  let score = 20;
  if (cand.source === "openverse:stocksnap") score += 28;
  else if (cand.source === "wikimedia") score += 24;
  else if (cand.source === "openverse:rawpixel") score += 20;
  else if (cand.source === "openverse:flickr") score += 10;

  if (cand.width >= 800) score += 5;
  return score;
}

async function downloadPhoto(cand, slug) {
  const tryUrls = [cand.url, cand.thumb].filter(Boolean);
  for (const u of tryUrls) {
    try {
      const res = await fetch(u, {
        headers: { "User-Agent": "LuckyHardwaresCatalogBot/1.0" },
        redirect: "follow",
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (!ct.startsWith("image/") || ct.includes("svg") || ct.includes("gif")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 15_000) continue;
      const ext = ct.includes("png") ? ".png" : ct.includes("webp") ? ".webp" : ".jpg";
      const filePath = path.join(cacheDir, `${slug}${ext}`);
      await fs.writeFile(filePath, buf);
      return { filePath, ext, bytes: buf.length, downloadedUrl: u };
    } catch {
      // try next url
    }
  }
  return null;
}

async function main() {
  await fs.mkdir(cacheDir, { recursive: true });

  const items13 = JSON.parse(
    await fs.readFile(path.join(backendDir, "data", "existing-needs-image-13.json"), "utf8")
  );
  const items256 = JSON.parse(
    await fs.readFile(path.join(backendDir, "data", "bulk-catalogue-256.json"), "utf8")
  );
  const allItems = [...items13, ...items256];
  const itemBySlug = new Map(allItems.map((i) => [i.slug, i]));

  // 1. Validate & retain only clean matches from prior manifest; purge noisy cached files
  const retained = new Map();
  const usedUrls = new Set();
  if (fsSync.existsSync(manifestPath)) {
    try {
      const prev = JSON.parse(await fs.readFile(manifestPath, "utf8"));
      for (const entry of prev.assigned || []) {
        const item = itemBySlug.get(entry.slug);
        if (!item) continue;
        const spec = getSearchSpec(item);
        const good =
          entry.title &&
          isCleanTitle(entry.title, spec.matchRe) &&
          entry.cached_file &&
          fsSync.existsSync(entry.cached_file) &&
          !usedUrls.has(entry.source_url || entry.cached_file);
        if (good) {
          retained.set(entry.slug, entry);
          if (entry.source_url) usedUrls.add(entry.source_url);
        } else {
          // Delete noisy cached files for this slug so it gets refreshed cleanly
          for (const ext of [".jpg", ".png", ".webp"]) {
            const p = path.join(cacheDir, `${entry.slug}${ext}`);
            if (fsSync.existsSync(p)) await fs.unlink(p).catch(() => {});
          }
        }
      }
    } catch {
      // ignore corrupted previous manifest
    }
  }

  const remaining = allItems.filter((item) => !retained.has(item.slug));
  console.log(`Retained ${retained.size} clean round-1 photos; fetching ${remaining.length} remaining items...`);

  // 2. Fetch Wikimedia Category pools in parallel batches of 5 (no strict 100/min cap)
  const wmPools = new Map();
  const neededPools = new Set(remaining.map((i) => getSearchSpec(i).wmPoolKey));
  const poolTasks = [];
  for (const key of neededPools) {
    for (const catName of WIKIMEDIA_CATEGORY_POOLS[key] || []) {
      poolTasks.push({ key, catName });
    }
  }
  for (let i = 0; i < poolTasks.length; i += 6) {
    const batch = poolTasks.slice(i, i + 6);
    const results = await Promise.all(batch.map((t) => queryWikimediaCategory(t.catName)));
    batch.forEach((t, idx) => {
      const prev = wmPools.get(t.key) || [];
      wmPools.set(t.key, prev.concat(results[idx]));
    });
  }
  console.log(`Loaded ${poolTasks.length} Wikimedia hardware category pools.`);

  // 3. Query Openverse (page 1 & 2) + Wikimedia Search for distinct query phrases needed
  const queryMap = new Map();
  for (const item of remaining) {
    const spec = getSearchSpec(item);
    for (const q of spec.queries) {
      if (!queryMap.has(q)) queryMap.set(q, []);
    }
  }

  console.log(`Querying ${queryMap.size} clean search terms across Openverse + Wikimedia Search...`);
  let qDone = 0;
  for (const q of queryMap.keys()) {
    qDone++;
    const [ov1, ov2, wm] = await Promise.all([
      queryOpenverse(q, 1),
      queryOpenverse(q, 2),
      queryWikimediaSearch(q),
    ]);
    const seen = new Set();
    const list = [];
    for (const c of [...ov1, ...ov2, ...wm]) {
      if (c.url && !seen.has(c.url)) {
        seen.add(c.url);
        list.push(c);
      }
    }
    queryMap.set(q, list);
    if (qDone % 15 === 0 || qDone === queryMap.size) {
      console.log(`Queried ${qDone}/${queryMap.size} terms...`);
    }
    await SLEEP(1300); // stay smoothly below Openverse 100 req/min limit
  }

  // 4. Match & download remaining items in batches of 4
  const assignments = [...retained.values()];
  const unresolved = [];

  for (let i = 0; i < remaining.length; i++) {
    const item = remaining[i];
    const spec = getSearchSpec(item);
    const poolCands = [
      ...spec.queries.flatMap((q) => queryMap.get(q) || []),
      ...(wmPools.get(spec.wmPoolKey) || []),
    ]
      .filter((c) => !usedUrls.has(c.url))
      .map((c) => ({ ...c, score: scoreCandidate(c, spec.matchRe) }))
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score);

    let chosen = null;
    for (const cand of poolCands.slice(0, 6)) {
      usedUrls.add(cand.url);
      const dl = await downloadPhoto(cand, item.slug);
      if (dl) {
        chosen = {
          slug: item.slug,
          name: item.name,
          category_slug: item.category_slug,
          subcategory: item.subcategory,
          source: cand.source,
          title: cand.title,
          license: cand.license,
          source_url: dl.downloadedUrl,
          cached_file: dl.filePath,
          raw_bytes: dl.bytes,
        };
        break;
      }
    }

    if (chosen) assignments.push(chosen);
    else unresolved.push({ slug: item.slug, name: item.name, queries: spec.queries });

    if ((i + 1) % 30 === 0 || i + 1 === remaining.length) {
      console.log(`Processed ${i + 1}/${remaining.length} remaining -> total assigned ${assignments.length}/269 (unresolved: ${unresolved.length})`);
    }
  }

  await fs.writeFile(
    manifestPath,
    JSON.stringify({ assigned: assignments, unresolved }, null, 2)
  );
  console.log(`\nFINAL v2 RESULT: ${assignments.length}/269 assigned, ${unresolved.length} unresolved.`);
  if (unresolved.length > 0) {
    console.log("Sample unresolved:", unresolved.slice(0, 15));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
