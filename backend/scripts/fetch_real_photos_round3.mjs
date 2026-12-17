/**
 * Targeted Cleanup + Round-3 Real Photo Fetcher
 *
 * Audits all current 269 items against strict word-boundary hardware matching,
 * rejects PSF line-art/clipart & false-substring matches ("angLED", "taPe"),
 * and fetches unique real photographs for every remaining/rejected item using
 * Wikimedia Commons Search + Wikimedia Categories + Openverse pages 1-3.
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
  /\(PSF\)|clipart|diagram|schematic|flowchart|blueprint|receipt|invoice|letterhead|patent|catalog|brochure|flyer|poster|newspaper|logo|icon|symbol|cartoon|vector|drawing|sketch|watercolor|engraving|portrait|selfie|wedding|concert|venue|hotel|museum|metropolitan|monument|statue|cemetery|gravestone|astronaut|cassette|vhs|skatepark|locomotive|panzer|sherman|battle\s+tank|military|army|navy|seabees|toy|lego|puppy|kitten|flower|sunset|sunrise|bird|horse|bicycle|motorcycle|accident|crashed|church|boathouse|lodge|crock|firebucket|harness|armorer|medieval|roman|ancient|archaeolog|artifact|painting|glass\s+window|alstonville|\bmemphis\b|\b(17|18|19)\d{2}\b|\bMET\b|Index of American/i;

const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));

function getCleanSpec(item) {
  const name = item.name.toLowerCase();
  const sub = (item.subcategory || "").toLowerCase();

  // Order carefully using word boundaries on short keywords
  if (/\bglove/i.test(name)) return { queries: ["work gloves", "safety gloves leather", "protective gloves"], matchRe: /\bglove/i };
  if (/\bweld.*(helmet|mask)/i.test(name)) return { queries: ["welding helmet", "welder mask"], matchRe: /\bweld|\bhelmet|\bmask/i };
  if (/\b(helmet|hard hat)\b/i.test(name)) return { queries: ["construction hard hat", "safety helmet construction", "yellow hard hat"], matchRe: /\bhelmet|\bhard\s*hat/i };
  if (/\b(goggle|glasses|face shield)\b/i.test(name)) return { queries: ["safety goggles", "protective glasses"], matchRe: /\bgoggle|\bglass|\bshield/i };
  if (/\bear/i.test(name) && /\b(muff|plug)/i.test(name)) return { queries: ["earmuffs protection", "ear plugs safety"], matchRe: /\bear|\bmuff|\bplug/i };
  if (/\b(boot|shoe)/i.test(name)) return { queries: ["work boots", "safety boots"], matchRe: /\bboot|\bshoe/i };
  if (/\b(vest|harness|cone|respirator|dust mask)\b/i.test(name)) return { queries: ["safety vest construction", "respirator mask", "traffic cone"], matchRe: /\bvest|\bharness|\bcone|\bmask|\brespirator/i };

  // Tapes cleanly matched BEFORE taps!
  if (/\btape\b/i.test(name)) return { queries: ["duct tape roll", "caution tape construction", "adhesive tape roll", "masking tape"], matchRe: /\btape|\broll\b/i };
  if (/\bspray\s*(can|lubricant|foam)?\b/i.test(name) && /lubricant|foam/i.test(name)) return { queries: ["spray can aerosol", "wd40 lubricant spray", "spray foam insulation"], matchRe: /\bspray|\baerosol|\bcan\b|\boil\b|\bfoam\b/i };
  if (/\b(glue|adhesive|epoxy|putty|sealant|silicone|caulk|grout sealer)\b/i.test(name)) {
    return {
      queries: ["wood glue bottle", "silicone caulking gun", "epoxy glue resin", "glue tube bottle", "adhesive paste"],
      matchRe: /\bglue|\badhesive|\bepoxy|\bsealant|\bsilicone|\bcaulk|\bputty|\bsealer/i,
    };
  }
  if (/\b(bucket|tub|ghamela)\b/i.test(name) && !/paint/i.test(sub)) return { queries: ["plastic bucket", "construction bucket", "metal bucket pail"], matchRe: /\bbucket|\bpail|\btub\b/i };
  if (/\btarpaulin\b/i.test(name) || /\bpolythene sheet\b/i.test(name) || /\bdust sheet\b/i.test(name)) {
    return { queries: ["blue tarp tarpaulin", "tarp cover sheet", "plastic tarp", "tarpaulin"], matchRe: /\btarp|\btarpaulin|\bsheet\b|\bcover\b|\bcanvas\b/i };
  }
  if (/\bsacks?\b/i.test(name)) return { queries: ["sandbags construction", "woven sack bag", "burlap sacks"], matchRe: /\bsack|\bsandbag|\bbag\b/i };
  if (/\b(rope|strap)\b/i.test(name)) return { queries: ["nylon rope", "twisted rope coil", "ratchet strap", "bungee cord"], matchRe: /\brope|\bcord|\bstrap|\bcoil\b/i };

  if (/\bsprayer\b/i.test(name)) return { queries: ["garden pump sprayer", "backpack sprayer", "hand sprayer bottle"], matchRe: /\bspray|\bsprayer/i };
  if (/\bhose\b/i.test(name) || /\bdelivery pipe\b/i.test(name)) return { queries: ["garden hose", "water hose", "fire hose pipe"], matchRe: /\bhose|\bpipe\b/i };
  if (/\b(sprinkler|drip|emitter|fogger|water.*filter)\b/i.test(name)) return { queries: ["lawn sprinkler", "drip irrigation", "irrigation sprinkler"], matchRe: /\bsprinkler|\birrigat|\bdrip|\bnozzle/i };
  if (/\b(shears|trowel|pruning)\b/i.test(name)) return { queries: ["pruning shears", "garden trowel", "gardening tools"], matchRe: /\bshear|\btrowel|\bprun|\bgarden/i };

  // Painting
  if (/\bbrush\b/i.test(name)) return { queries: ["paint brush", "paint brushes"], matchRe: /\bbrush|\bpaint/i };
  if (/\b(roller|tray)\b/i.test(name)) return { queries: ["paint roller", "painting wall roller"], matchRe: /\broller|\bpaint/i };
  if (/\b(paint|emulsion|enamel|primer|varnish|thinner|wall putty)\b/i.test(name)) return { queries: ["paint bucket can", "paint cans", "house painting"], matchRe: /\bpaint|\bvarnish|\bprimer|\bbucket|\bcan\b/i };

  // Electrical
  if (/\b(mcb|rccb|breaker|distribution|isolator|surge|voltage)\b/i.test(name)) {
    return { queries: ["circuit breaker", "electrical distribution panel", "breaker box", "surge protector"], matchRe: /\bbreaker|\bmcb|\bpanel|\belectrical|\bsurge/i };
  }
  if (/\b(led|bulb|batten|floodlight)\b/i.test(name)) return { queries: ["led light bulb", "led lamp", "floodlight lamp"], matchRe: /\bbulb|\bled\b|\blamp|\blight/i };
  if (/\b(switch|socket|extension|regulator)\b/i.test(name)) return { queries: ["light switch", "electrical outlet socket", "power strip extension"], matchRe: /\bswitch|\bsocket|\boutlet|\bplug|\bpower\b/i };
  if (/\b(wire|cable)\b/i.test(name) && !/mesh/i.test(name)) return { queries: ["copper wire", "electrical cable", "electric wires"], matchRe: /\bwire|\bcable|\bcopper/i };
  if (/\bfan\b/i.test(name)) return { queries: ["ceiling fan", "exhaust fan"], matchRe: /\bfan\b/i };
  if (/\bconduit\b/i.test(name)) return { queries: ["electrical conduit", "pvc conduit pipe", "conduit pipes"], matchRe: /\bconduit|\bpipe\b|\belectrical/i };

  // Plumbing taps & valves & sanitary & pipes
  if (/\b(bib cock|faucet|pillar cock|mixer|health faucet|shower|\btap\b)\b/i.test(name)) {
    return { queries: ["water faucet", "kitchen sink faucet", "chrome bathroom tap", "shower head"], matchRe: /\bfaucet|\btap\b|\bshower|\bsink/i };
  }
  if (/\b(valve|stop cock)\b/i.test(name)) return { queries: ["brass ball valve", "gate valve", "check valve pipe"], matchRe: /\bvalve/i };
  if (/\b(sink|basin|wc|toilet|cistern|urinal|seat cover)\b/i.test(name)) return { queries: ["bathroom sink basin", "ceramic toilet", "kitchen sink"], matchRe: /\bsink|\bbasin|\btoilet/i };
  if (/\bwater\b.*\b(tank|sump)\b|\b(tank|sump)\b/i.test(name)) return { queries: ["water tank plastic", "water storage tank", "plastic water barrel"], matchRe: /\btank|\bbarrel|\bdrum\b|\bwater/i };
  if (/\b(elbow|tee|coupler|reducer|flange|union|clamp|saddle|trap|grating|pipe|cpvc|upvc|swr)\b/i.test(name)) {
    return { queries: ["pvc pipes plumbing", "pipe fitting elbow", "copper pipe fitting", "plumbing pipes", "water pipe"], matchRe: /\bpipe|\bfitting|\belbow|\bplumb|\bcopper|\bpvc/i };
  }

  // Fasteners & Hardware
  if (/\bcastor|wheel\b/i.test(name)) return { queries: ["caster wheel", "swivel caster wheel"], matchRe: /\bcaster|\bcastor|\bwheel/i };
  if (/\b(hex key|allen)\b/i.test(name)) return { queries: ["hex key wrench", "allen wrench"], matchRe: /\bhex|\ballen|\bwrench|\bkey/i };
  if (/\b(wrench|spanner)\b/i.test(name)) return { queries: ["adjustable wrench", "pipe wrench", "combination wrench"], matchRe: /\bwrench|\bspanner/i };
  if (/\b(bolt|nut|screw|anchor|washer|nail|rivet)\b/i.test(name)) {
    return { queries: ["hex bolt nut", "wood screws metal", "stainless steel bolts", "steel nails fasteners", "metal nuts bolts"], matchRe: /\bbolt|\bnut\b|\bnuts\b|\bscrew|\bnail|\bwasher|\bfastener/i };
  }
  if (/\b(padlock|lock)\b/i.test(name)) return { queries: ["brass padlock", "door lock hardware"], matchRe: /\block|\bpadlock/i };
  if (/\bhinge\b/i.test(name)) return { queries: ["door hinge", "stainless hinge"], matchRe: /\bhinge/i };
  if (/\b(bracket|handle|latch|closer|channel|stopper|tower bolt)\b/i.test(name)) {
    return { queries: ["door handle hardware", "metal shelf bracket", "cabinet handle pull", "door latch"], matchRe: /\bhandle|\bbracket|\blatch|\bcloser|\bbolt\b|\bdrawer/i };
  }
  if (/\b(pvc door|frp door|door frame|ventilator)\b/i.test(name)) return { queries: ["white interior door", "panel door wood pvc", "bathroom door"], matchRe: /\bdoor|\bpanel|\bframe/i };

  // Power Tools & Hand Tools & Machinery
  if (/\bchainsaw\b/i.test(name)) return { queries: ["chainsaw tool", "stihl chainsaw"], matchRe: /\bchainsaw/i };
  if (/\bangle grinder\b/i.test(name)) return { queries: ["angle grinder"], matchRe: /\bgrinder/i };
  if (/\b(sander|router|planer|jigsaw|circular saw|miter saw|hacksaw|hand saw|cut-off|tile cutter)\b/i.test(name)) {
    return { queries: ["woodworking power saw", "orbital sander", "wood router tool", "hacksaw tool", "circular saw"], matchRe: /\bsaw\b|\bsander|\brouter|\bplane|\bjigsaw|\bhacksaw/i };
  }
  if (/\b(drill|driver|rotary hammer|demolition)\b/i.test(name)) return { queries: ["cordless drill", "power drill", "hammer drill"], matchRe: /\bdrill|\bdriver|\bhammer/i };
  if (/\b(hammer|mallet)\b/i.test(name)) return { queries: ["claw hammer", "ball peen hammer"], matchRe: /\bhammer|\bmallet/i };
  if (/\b(plier|cutter|nipper)\b/i.test(name)) return { queries: ["pliers tool", "wire cutter pliers"], matchRe: /\bplier|\bcutter/i };
  if (/\bscrewdriver\b/i.test(name)) return { queries: ["screwdriver", "screwdrivers"], matchRe: /\bscrewdriver/i };
  if (/\bchisel\b/i.test(name)) return { queries: ["wood chisel", "chisel tool"], matchRe: /\bchisel/i };
  if (/\bsocket\b/i.test(name)) return { queries: ["socket wrench set"], matchRe: /\bsocket|\bwrench/i };
  if (/\b(spirit level|measuring)\b/i.test(name)) return { queries: ["tape measure", "spirit level"], matchRe: /\btape|\blevel|\bmeasure/i };
  if (/\b(pump|motor|compressor|generator|welding|pressure washer|engine|brush cutter)\b/i.test(name)) {
    return { queries: ["water pump electric", "electric motor", "air compressor", "portable generator", "arc welding"], matchRe: /\bpump|\bmotor|\bcompressor|\bgenerator|\bweld|\bengine|\bwasher/i };
  }
  if (/\b(cement|grout|waterproofing|admixture|concrete|brick|trowel|float)\b/i.test(name)) {
    return { queries: ["cement bag concrete", "masonry trowel", "concrete mortar"], matchRe: /\bcement|\bmortar|\btrowel|\bconcrete|\bbrick/i };
  }
  if (/\b(wire mesh|binding wire)\b/i.test(name)) return { queries: ["wire mesh fence", "galvanized wire"], matchRe: /\bmesh|\bwire/i };
  if (/\bladder\b/i.test(name)) return { queries: ["step ladder aluminum"], matchRe: /\bladder/i };

  return { queries: ["hardware workshop tools", "metal tools wrench"], matchRe: /\btool|\bhardware|\bwrench|\bsteel/i };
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

async function queryWikimediaSearch(query) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=30` +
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

function isValidCandidate(cand, matchRe) {
  if (!cand.url || cand.url.includes("greenhardwares") || cand.url.includes("fileicon")) return false;
  if (cand.mime && !["image/jpeg", "image/png", "image/webp"].includes(cand.mime)) return false;
  if (cand.width && cand.width < 420) return false;
  if (cand.height && cand.height < 280) return false;
  if (cand.width && cand.height) {
    const r = cand.width / cand.height;
    if (r > 2.4 || r < 0.45) return false;
  }
  const title = cand.title || "";
  if (!title || title.length > 85) return false;
  if (NOISE_RE.test(title)) return false;
  return matchRe.test(title);
}

function scoreCand(cand) {
  let s = 20;
  if (cand.source === "openverse:stocksnap") s += 30;
  else if (cand.source === "wikimedia") s += 25;
  else if (cand.source === "openverse:rawpixel") s += 18;
  else if (cand.source === "openverse:flickr") s += 10;
  if (cand.width >= 800) s += 5;
  return s;
}

async function downloadPhoto(cand, slug) {
  for (const u of [cand.url, cand.thumb].filter(Boolean)) {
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
      // Remove any old ext for slug first
      for (const oldExt of [".jpg", ".png", ".webp"]) {
        const op = path.join(cacheDir, `${slug}${oldExt}`);
        if (fsSync.existsSync(op)) await fs.unlink(op).catch(() => {});
      }
      const filePath = path.join(cacheDir, `${slug}${ext}`);
      await fs.writeFile(filePath, buf);
      return { filePath, bytes: buf.length, downloadedUrl: u };
    } catch {
      // retry next
    }
  }
  return null;
}

async function main() {
  const items13 = JSON.parse(await fs.readFile(path.join(backendDir, "data", "existing-needs-image-13.json"), "utf8"));
  const items256 = JSON.parse(await fs.readFile(path.join(backendDir, "data", "bulk-catalogue-256.json"), "utf8"));
  const allItems = [...items13, ...items256];
  const bySlug = new Map(allItems.map((i) => [i.slug, i]));

  const prev = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const kept = new Map();
  const usedUrls = new Set();

  for (const entry of prev.assigned || []) {
    const item = bySlug.get(entry.slug);
    if (!item) continue;
    const spec = getCleanSpec(item);
    const title = entry.title || "";
    const ok =
      title.length <= 85 &&
      !NOISE_RE.test(title) &&
      spec.matchRe.test(title) &&
      entry.cached_file &&
      fsSync.existsSync(entry.cached_file) &&
      !usedUrls.has(entry.source_url || entry.cached_file);
    if (ok) {
      kept.set(entry.slug, entry);
      if (entry.source_url) usedUrls.add(entry.source_url);
    }
  }

  const todo = allItems.filter((i) => !kept.has(i.slug));
  console.log(`Kept ${kept.size} strictly verified photos; fixing ${todo.length} remaining/audited items...`);

  const uniqueQueries = new Set();
  for (const item of todo) {
    for (const q of getCleanSpec(item).queries) uniqueQueries.add(q);
  }

  console.log(`Fetching pools for ${uniqueQueries.size} targeted queries...`);
  const pool = new Map();
  const queryList = [...uniqueQueries];
  // First fetch ALL Wikimedia Search results fast in parallel batches of 6 (takes ~10s)
  for (let i = 0; i < queryList.length; i += 6) {
    const batch = queryList.slice(i, i + 6);
    const wmResults = await Promise.all(batch.map((q) => queryWikimediaSearch(q)));
    batch.forEach((q, idx) => pool.set(q, wmResults[idx]));
  }
  console.log(`Loaded Wikimedia Search results for all ${queryList.length} queries.`);

  // Check how many items still lack a Wikimedia candidate cleanly; query Openverse ONLY for those gaps!
  const needsOpenverse = new Set();
  for (const item of todo) {
    const spec = getCleanSpec(item);
    const wmCount = spec.queries
      .flatMap((q) => pool.get(q) || [])
      .filter((c) => !usedUrls.has(c.url) && isValidCandidate(c, spec.matchRe)).length;
    if (wmCount < 3) {
      for (const q of spec.queries) needsOpenverse.add(q);
    }
  }
  const ovList = [...needsOpenverse].slice(0, 40);
  console.log(`Querying Openverse only for ${ovList.length} under-served queries...`);
  for (let i = 0; i < ovList.length; i++) {
    const q = ovList[i];
    const [ov1, ov2] = await Promise.all([queryOpenverse(q, 1), queryOpenverse(q, 2)]);
    pool.set(q, [...(pool.get(q) || []), ...ov1, ...ov2]);
    if ((i + 1) % 10 === 0 || i + 1 === ovList.length) {
      console.log(`Openverse ${i + 1}/${ovList.length}...`);
    }
    await SLEEP(750);
  }

  const finalAssigned = [...kept.values()];
  const unresolved = [];

  for (let i = 0; i < todo.length; i += 4) {
    const batch = todo.slice(i, i + 4);
    await Promise.all(
      batch.map(async (item) => {
        const spec = getCleanSpec(item);
        const cands = spec.queries
          .flatMap((q) => pool.get(q) || [])
          .filter((c) => !usedUrls.has(c.url) && isValidCandidate(c, spec.matchRe))
          .sort((a, b) => scoreCand(b) - scoreCand(a));

        let matched = null;
        for (const c of cands.slice(0, 6)) {
          if (usedUrls.has(c.url)) continue;
          usedUrls.add(c.url);
          const dl = await downloadPhoto(c, item.slug);
          if (dl) {
            matched = {
              slug: item.slug,
              name: item.name,
              category_slug: item.category_slug,
              subcategory: item.subcategory,
              source: c.source,
              title: c.title,
              license: c.license,
              source_url: dl.downloadedUrl,
              cached_file: dl.filePath,
              raw_bytes: dl.bytes,
            };
            break;
          }
        }
        if (matched) finalAssigned.push(matched);
        else unresolved.push({ slug: item.slug, name: item.name, queries: spec.queries });
      })
    );
    if ((i + 4) % 24 === 0) {
      console.log(`Downloaded batch up to ${Math.min(i + 4, todo.length)}/${todo.length} (assigned: ${finalAssigned.length}, unresolved: ${unresolved.length})`);
    }
  }

  await fs.writeFile(manifestPath, JSON.stringify({ assigned: finalAssigned, unresolved }, null, 2));
  console.log(`\nROUND 3 COMPLETE: ${finalAssigned.length}/269 assigned, ${unresolved.length} unresolved.`);
  if (unresolved.length > 0) console.log(unresolved);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
