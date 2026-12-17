/**
 * Generates backend/data/bulk-catalogue-256.json containing exactly 256 unique,
 * realistic hardware store products distributed across all 17 Lucky Hardwares
 * categories (bringing 44 existing + 256 new = 300 total products).
 *
 * Run: node backend/scripts/generate_bulk_catalogue_data.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const outDir = path.join(repoRoot, "backend", "data");
fs.mkdirSync(outDir, { recursive: true });

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// Existing 44 slugs to strictly avoid any collision
const EXISTING_SLUGS = new Set([
  "heavy-duty-13mm-hammer-drill-750w",
  "4-inch-compact-angle-grinder-850w",
  "12-piece-chrome-vanadium-spanner-set",
  "claw-hammer-fiberglass-grip-16oz",
  "fr-lsh-copper-house-wire-1-5-sqmm-90m",
  "modular-6a-16a-switch-socket-combo",
  "heavy-duty-brass-bib-cock-tap-15mm",
  "stainless-steel-basin-mixer-faucet",
  "weatherguard-exterior-emulsion-4l",
  "anti-rust-red-oxide-metal-primer-1l",
  "cpvc-hot-cold-water-pipe-1-inch-3m",
  "upvc-elbow-tee-fitting-pack-10pcs",
  "waterproof-polymer-tile-adhesive-20kg",
  "isi-industrial-safety-helmet-gloves-kit",
  "stainless-steel-padlock-hinges-set",
  "new",
  "nut-bolts",
  "sintex-premium-printed-pvc-door-leaf",
  "finolex-flowguard-plus-cpvc-pipe-1inch",
  "ashirvad-ringfit-swr-drainage-pipe-110mm",
  "havells-fabio-modular-switch-plate-combo",
  "polycab-pvc-insulated-copper-wire-1-5sqmm",
  "asian-paints-royale-luxury-emulsion-4l",
  "berger-weathercoat-long-life-exterior-paint-10l",
  "vectus-granito-4-layer-water-tank-1000l",
  "vectus-triple-layer-water-tank-500l",
  "godrej-nav-tal-brass-padlock-70mm",
  "crompton-mini-champ-plus-0-5hp-pump",
  "texmo-submersible-pump-1hp-4inch",
  "bosch-gws-600-professional-angle-grinder-100mm",
  "kirloskar-agricultural-portable-diesel-engine-5hp",
  "jaquar-alive-brass-chrome-bib-cock",
  "watertec-deluxe-chrome-health-faucet-set",
  "dr-fixit-pidiproof-lw-plus-waterproofing-5l",
  "silpaulin-heavy-gsm-hdpe-tarpaulin-18x12",
  "stanley-claw-hammer-570g",
  "taparia-combination-spanner-set-12pcs",
  "bosch-gsb-600-impact-drill",
  "3m-h-700-series-safety-helmet",
  "karam-safety-cut-resistant-gloves",
  "supreme-reinforced-garden-hose-pipe-20m",
  "finolex-adjustable-spray-nozzle-garden",
  "fevicol-marine-waterproof-wood-adhesive-5kg",
  "m-seal-standard-epoxy-putty-100g",
]);

const CATALOGUE_TEMPLATES = {
  // 1. power-tools (14 needed -> total 18)
  "power-tools": [
    ["14-Inch Heavy Cut-Off Saw", "Rotary Cutters", "ProCut", "CO-355", "2200W | 355mm Disc", 7850],
    ["Cordless 12V Lithium Drill Driver", "Cordless Drills", "VoltCraft", "CD-12V", "12V | 10mm Chuck | 2 Batteries", 3290],
    ["Cordless 20V Brushless Impact Driver", "Impact Drivers", "VoltCraft", "ID-20V", "20V | 180 Nm Torque", 5450],
    ["26mm SDS-Plus Rotary Hammer Drill", "Rotary Hammers", "Kango", "RH-26", "800W | 3 Modes", 4690],
    ["5-Inch Variable Speed Orbital Sander", "Sanders", "AeroFinish", "OS-125", "300W | 125mm Pad", 2150],
    ["7-Inch Circular Wood Cutting Saw", "Circular Saws", "TimberMax", "CS-185", "1400W | 185mm Blade", 4120],
    ["4-Inch Marble & Granite Tile Cutter", "Tile Cutters", "StoneEdge", "TC-110", "1200W | 110mm Wet/Dry", 2890],
    ["Variable Speed Electric Jigsaw", "Jigsaws", "TimberMax", "JS-550", "550W | 65mm Wood Cut", 2380],
    ["82mm Electric Wood Planer", "Planers", "TimberMax", "EP-82", "650W | 2mm Depth", 3150],
    ["2000W Dual-Temp Heat Gun", "Heat Guns", "ThermoPro", "HG-2000", "2000W | 350°C / 550°C", 1450],
    ["600W Electric Air Blower & Dust Vacuum", "Blowers", "AeroForce", "AB-600", "600W | 3.5 m³/min", 1320],
    ["16mm Bench Pillar Drill Press", "Bench Tools", "IronWorks", "DP-16", "550W | 5-Speed", 9400],
    ["12mm Heavy-Duty Electric Wood Router", "Routers", "TimberMax", "WR-12", "1600W | 12mm Collet", 5200],
    ["180mm Heavy-Duty Angle Grinder", "Angle Grinders", "ProCut", "AG-180", "2000W | 180mm Disc", 4850],
  ],
  // 2. hand-tools (16 needed -> total 20)
  "hand-tools": [
    ["8-Inch Heavy Insulated Combination Pliers", "Pliers", "GripMaster", "PL-200", "200mm | Cr-V Steel", 290],
    ["6-Inch Long Nose Precision Pliers", "Pliers", "GripMaster", "LN-150", "150mm | Serrated Jaw", 260],
    ["10-Inch Water Pump Tongue & Groove Pliers", "Pliers", "GripMaster", "WP-250", "250mm | 7-Position", 440],
    ["12-Inch Heavy Pipe Wrench", "Pipe Wrenches", "IronGrip", "PW-300", "300mm | Drop-Forged Jaw", 580],
    ["18-Inch Heavy Pipe Wrench", "Pipe Wrenches", "IronGrip", "PW-450", "450mm | Heavy Duty", 960],
    ["10-Inch Adjustable Wrench (Chromium)", "Adjustable Wrenches", "GripMaster", "AW-250", "250mm | 30mm Jaw", 410],
    ["8-Piece Insulated Screwdriver Set", "Screwdrivers", "TorquePro", "SD-08", "Flat & Phillips | 1000V", 520],
    ["9-Piece Long Arm Allen Hex Key Set", "Hex Keys", "TorquePro", "AK-09", "1.5mm to 10mm", 310],
    ["12-Inch Tubular Steel Hacksaw Frame", "Saws", "BladeEdge", "HS-300", "300mm | Includes 2 Blades", 360],
    ["18-Inch Hardened Tooth Hand Saw", "Saws", "TimberMax", "TS-450", "450mm | Comfort Grip", 450],
    ["5m Rubberized Measuring Tape (19mm)", "Measuring Tools", "MeasurePro", "MT-5M", "5 Meter | Auto Lock", 180],
    ["24-Inch Magnetic Aluminum Spirit Level", "Measuring Tools", "MeasurePro", "SL-600", "600mm | 3 Vials", 490],
    ["500g Drop-Forged Ball Peen Hammer", "Hammers", "IronGrip", "BH-500", "500g | Hickory Handle", 340],
    ["3 lb Heavy Sledge Club Hammer", "Hammers", "IronGrip", "CH-1500", "1.5 kg | Fiberglass Handle", 620],
    ["4-Piece Wood Chisel Set (6–25mm)", "Chisels", "TimberMax", "WC-04", "6, 12, 18, 25mm", 540],
    ["24-Socket 1/2-Inch Drive Ratchet Set", "Socket Sets", "TorquePro", "RS-24", "8mm to 32mm | Case", 2490],
  ],
  // 3. electrical-items (18 needed -> total 22)
  "electrical-items": [
    ["FR-LSH Copper House Wire Coil (1.0 sq.mm, 90m)", "House Wiring Cables", "VoltLine", "CW-10", "1.0 sq.mm | 90m Roll", 1320],
    ["FR-LSH Copper House Wire Coil (2.5 sq.mm, 90m)", "House Wiring Cables", "VoltLine", "CW-25", "2.5 sq.mm | 90m Roll", 2950],
    ["FR-LSH Copper House Wire Coil (4.0 sq.mm, 90m)", "House Wiring Cables", "VoltLine", "CW-40", "4.0 sq.mm | 90m Roll", 4480],
    ["3-Core Submersible Flat Cable (2.5 sq.mm, 50m)", "Submersible Cables", "VoltLine", "SC-25", "2.5 sq.mm | 50m Coil", 3650],
    ["16A Single-Pole B-Curve MCB", "Circuit Protection", "SafeTrip", "MCB-16SP", "16A | 10kA Breaking", 195],
    ["32A Double-Pole Isolator MCB", "Circuit Protection", "SafeTrip", "MCB-32DP", "32A | 240V AC", 460],
    ["40A 30mA Double-Pole RCCB Breaker", "Circuit Protection", "SafeTrip", "RCCB-40", "40A | Earth Leakage", 1680],
    ["8-Way Double-Door SPN Distribution Board", "Distribution Boards", "SafeTrip", "DB-8SPN", "8-Way | Metal Enclosure", 1420],
    ["20mm Rigid PVC Electrical Conduit Pipe (3m)", "Conduits & Accessories", "ConduGuard", "EC-20", "20mm | Heavy Gauge | 3m", 115],
    ["25mm Rigid PVC Electrical Conduit Pipe (3m)", "Conduits & Accessories", "ConduGuard", "EC-25", "25mm | Heavy Gauge | 3m", 155],
    ["15W Slim Round Recessed LED Panel Light", "LED Lighting", "LumiBright", "LP-15W", "15W | 6500K Cool Day", 340],
    ["20W 4-Foot LED Batten Tube Light", "LED Lighting", "LumiBright", "LB-20W", "20W | 2000 Lumens", 260],
    ["50W IP66 Outdoor LED Floodlight", "LED Lighting", "LumiBright", "FL-50W", "50W | Waterproof IP66", 1180],
    ["20A Metal-Clad Industrial Socket & Plug", "Industrial Sockets", "VoltLine", "MS-20A", "20A | 2P+E | Metal Box", 480],
    ["3-Socket 6A Spike Guard Extension Strip (2m)", "Extension Boards", "VoltLine", "EB-03", "6A | Master Switch | 2m", 390],
    ["Digital AC Voltage & Surge Protector", "Voltage Protection", "SafeTrip", "VP-16A", "16A | LED Display", 950],
    ["Heavy PVC Electrical Insulation Tape Pack (5 Rolls)", "Electrical Consumables", "VoltLine", "IT-05", "18mm x 8m | Pack of 5", 110],
    ["1200mm High-Speed Ceiling Fan (Copper Motor)", "Fans", "AeroBreeze", "CF-1200", "48 Inch | 52W", 2290],
  ],
  // 4. plumbing-materials (16 needed -> total 20)
  "plumbing-materials": [
    ["15mm Chrome Brass Concealed Stop Cock", "Valves & Stop Cocks", "FlowCraft", "SC-15", "15mm | Heavy Brass", 640],
    ["15mm Brass Angular Stop Valve with Flange", "Valves & Stop Cocks", "FlowCraft", "AV-15", "1/2 Inch | Quarter Turn", 460],
    ["1-Inch Brass Horizontal Non-Return Check Valve", "Valves & Stop Cocks", "FlowCraft", "NRV-25", "25mm | Heavy Brass", 720],
    ["25mm Brass Full-Bore Gate Valve", "Valves & Stop Cocks", "FlowCraft", "GV-25", "1 Inch | Threaded", 690],
    ["8-Inch Stainless Steel Overhead Rain Shower", "Showers", "FlowCraft", "RS-200", "200mm | SS304", 1150],
    ["15mm Brass Swan-Neck Kitchen Sink Tap", "Kitchen Faucets", "FlowCraft", "KT-15", "Swivel Spout | Chrome", 1280],
    ["Brass Wall-Mounted Bathroom Wall Mixer 2-in-1", "Mixers", "FlowCraft", "WM-02", "With Crutch & Bend", 2750],
    ["Dual-Flush PVC Toilet Cistern Tank (10L)", "Sanitaryware", "AquaFlush", "FC-10L", "10 Litre | Dual Flush", 1390],
    ["Ceramic Wall-Hung Corner Wash Basin (White)", "Sanitaryware", "AquaFlush", "WB-40", "450 x 350 mm | Vitreous", 1650],
    ["4-Inch SS304 Anti-Cockroach Floor Drain Trap", "Drainage Accessories", "FlowCraft", "FT-100", "100 x 100mm | Cockroach Trap", 280],
    ["32mm Heavy PVC Sink Waste Coupling & Pipe", "Drainage Accessories", "AquaFlush", "WC-32", "Full Assembly | SS Cup", 220],
    ["18-Inch SS Braided Flexible Inlet Connection Pipe", "Hoses & Connectors", "FlowCraft", "FP-450", "450mm | 1/2 Inch Nuts", 190],
    ["15mm Brass Garden Hose Bib Cock with Nozzle", "Taps & Bib Cocks", "FlowCraft", "HB-15", "1/2 Inch | Brass Body", 480],
    ["3/4-Inch Heavy Brass Float Ball Valve Assembly", "Tank Valves", "FlowCraft", "FV-20", "20mm | Copper Rod & Float", 560],
    ["15mm Brass Two-Way Twin Bib Cock Tap", "Taps & Bib Cocks", "FlowCraft", "TB-15", "Dual Outlet | Chrome", 780],
    ["Heavy-Duty Hydraulic Toilet Seat Cover (White)", "Sanitaryware", "AquaFlush", "TS-SC", "Soft-Close PP Seat", 890],
  ],
  // 5. paints (16 needed -> total 20)
  "paints": [
    ["Interior Acrylic Matte Wall Emulsion (4 Litres)", "Interior Emulsions", "ColorShield", "IE-4L", "4L Bucket | Low VOC", 1180],
    ["Interior Acrylic Matte Wall Emulsion (10 Litres)", "Interior Emulsions", "ColorShield", "IE-10L", "10L Bucket | Washable", 2750],
    ["Weatherproof Exterior Emulsion Paint (20 Litres)", "Exterior Emulsions", "ColorShield", "EE-20L", "20L Drum | Anti-Algal", 5600],
    ["Water-Based Interior Wall Primer (4 Litres)", "Primers", "ColorShield", "WP-4L", "4L Can | High Opacity", 760],
    ["Exterior Alkali-Resistant Wall Primer (10 Litres)", "Primers", "ColorShield", "EP-10L", "10L Bucket | Deep Seal", 1740],
    ["High-Gloss Synthetic Enamel Metal & Wood Paint (1L)", "Enamels", "ColorShield", "SE-1L", "1L Tin | Gloss Finish", 390],
    ["High-Gloss Synthetic Enamel Metal & Wood Paint (4L)", "Enamels", "ColorShield", "SE-4L", "4L Tin | Weather Proof", 1420],
    ["Zinc Chromate Yellow Metal Primer (1 Litre)", "Primers", "ColorShield", "ZP-1L", "1L Tin | Anti-Corrosive", 360],
    ["Clear Polyurethane Gloss Wood Varnish (1 Litre)", "Wood Finishes", "ColorShield", "WV-1L", "1L Tin | UV Clear", 490],
    ["Wood Filler & Grain Sealer Putty (1 kg)", "Wood Finishes", "ColorShield", "WF-1K", "1 kg Pack | Natural Teak", 240],
    ["9-Inch Microfiber Paint Roller with Extension Handle", "Painting Tools", "BrushCraft", "PR-09", "9 Inch | Heavy Frame", 280],
    ["4-Inch Pure Bristle Flat Painting Brush", "Painting Tools", "BrushCraft", "PB-100", "100mm | Wood Handle", 160],
    ["2-Inch Angled Sash Painting Brush", "Painting Tools", "BrushCraft", "PB-50", "50mm | Fine Bristles", 95],
    ["Waterproof Silicon Carbide Sandpaper Pack (10 Sheets)", "Surface Prep", "BrushCraft", "SP-10", "Grit 120/220/320 Mix", 180],
    ["Heavy-Duty Plastic Paint Roller Tray (10 Inch)", "Painting Tools", "BrushCraft", "PT-10", "10 Inch | Deep Well", 140],
    ["Acrylic Exterior Crack-Seal Wall Putty (5 kg)", "Wall Putty", "ColorShield", "CP-5K", "5 kg Tub | Flexible", 460],
  ],
  // 6. pipes-and-fittings (18 needed -> total 22)
  "pipes-and-fittings": [
    ["CPVC SDR-11 Hot & Cold Water Pipe (3/4 Inch, 3m)", "CPVC Pipes", "FlowLine", "CP-20", "20mm (3/4 Inch) | 3m", 320],
    ["CPVC SDR-11 Hot & Cold Water Pipe (1.5 Inch, 3m)", "CPVC Pipes", "FlowLine", "CP-40", "40mm (1.5 Inch) | 3m", 780],
    ["CPVC 90-Degree Elbow Pack (1 Inch, 10 Pcs)", "CPVC Fittings", "FlowLine", "CE-25", "25mm | Pack of 10", 290],
    ["CPVC Brass Female Threaded Elbow (3/4 x 1/2 Inch)", "CPVC Fittings", "FlowLine", "CB-20", "20x15mm | Brass Insert", 165],
    ["CPVC Tank Nipple Connector with Washer (1 Inch)", "CPVC Fittings", "FlowLine", "CT-25", "25mm | Heavy Thread", 130],
    ["UPVC ASTM Schedule-40 Cold Water Pipe (1 Inch, 3m)", "UPVC Pipes", "FlowLine", "UP-25", "25mm | Sch-40 | 3m", 340],
    ["UPVC ASTM Schedule-80 Pressure Pipe (1.5 Inch, 3m)", "UPVC Pipes", "FlowLine", "UP-40", "40mm | Sch-80 | 3m", 620],
    ["UPVC Ball Valve Solvent Socket (1 Inch)", "UPVC Valves", "FlowLine", "UBV-25", "25mm | Heavy Handle", 240],
    ["UPVC Union Joint Coupling (1 Inch)", "UPVC Fittings", "FlowLine", "UU-25", "25mm | O-Ring Seal", 145],
    ["PVC Rigid Pressure Pipe 6 kg/cm² (2 Inch, 3m)", "PVC Pipes", "FlowLine", "PV-50", "50mm | 6 kg/cm² | 3m", 460],
    ["PVC Borewell Casing Pipe (5 Inch, 3m)", "Borewell Pipes", "FlowLine", "BC-125", "125mm | Threaded Ends", 1680],
    ["SWR PVC 110mm Door Tee with Inspection Cap", "SWR Fittings", "FlowLine", "SDT-110", "110mm | Ring-Fit", 290],
    ["SWR PVC 75mm 87.5-Degree Bend (Elbow)", "SWR Fittings", "FlowLine", "SB-75", "75mm | Type B", 145],
    ["SWR PVC 110mm Nahani Floor Trap with Jali", "SWR Fittings", "FlowLine", "SNT-110", "110 x 75mm", 210],
    ["HDPE Agricultural Water Pipe Coil (32mm, 30m)", "HDPE Pipes", "FlowLine", "HD-32", "32mm | PN-6 | 30m Roll", 2150],
    ["Medium-Body CPVC Solvent Cement Tin (237 ml)", "Solvent Cements", "FlowLine", "CSC-237", "237 ml | ASTM F493", 310],
    ["Heavy-Duty UPVC Solvent Cement Tin (250 ml)", "Solvent Cements", "FlowLine", "USC-250", "250 ml | Brush Top", 240],
    ["GI Threaded Plumbing Pipe Nipple & Socket Pack (1/2 Inch, 6 Pcs)", "GI Fittings", "FlowLine", "GIN-15", "15mm | Galvanized Iron", 270],
  ],
  // 7. building-materials (14 needed -> total 16)
  "building-materials": [
    ["Superfine White Cement Bag (5 kg)", "White Cement", "BuildCrete", "WC-5K", "5 kg Bag | High Whiteness", 190],
    ["Polymer-Modified White Wall Putty (20 kg Bag)", "Wall Putty", "BuildCrete", "WP-20K", "20 kg Bag | Interior/Exterior", 620],
    ["Two-Component Acrylic Elastomeric Roof Waterproofing (4L)", "Waterproofing", "BuildCrete", "RW-4L", "4L Kit | Terrace Coat", 1480],
    ["Non-Shrink Epoxy Tile Grout Pack (1 kg, Ivory)", "Tile Grouts", "BuildCrete", "EG-1K", "1 kg Pack | Stain Proof", 440],
    ["SBR Latex Concrete Bonding Polymer (1 Litre)", "Admixtures", "BuildCrete", "SBR-1L", "1L Bottle | Repair Bond", 380],
    ["Galvanized Welded GI Wire Mesh Roll (1/2 Inch, 15m)", "Wire Mesh & Fencing", "BuildSteel", "WM-15M", "3 ft x 15m | GI Mesh", 1850],
    ["20-Gauge Annealed MS Binding Wire Coil (5 kg)", "Binding Wire", "BuildSteel", "BW-5K", "5 kg Coil | Soft Annealed", 480],
    ["4-Inch Concrete Masonry Steel Cut-Off Wheel Pack (5 Pcs)", "Cutting Discs", "AbrasiMax", "CW-105", "105mm | Pack of 5", 290],
    ["4-Inch Segmented Diamond Tile & Stone Blade", "Diamond Blades", "AbrasiMax", "DB-110", "110mm | Wet/Dry", 360],
    ["10-Inch Forged Steel Bricklayer Masonry Trowel", "Masonry Tools", "IronGrip", "MT-250", "250mm | Wood Grip", 240],
    ["Heavy-Duty Stainless Steel Plastering Float Trowel", "Masonry Tools", "IronGrip", "PF-280", "280 x 120mm", 320],
    ["Solid Brass Plumb Bob with Nylon Line (250g)", "Masonry Tools", "MeasurePro", "PB-250", "250g | Precision Tip", 290],
    ["Heavy-Duty Steel Wheelbarrow Construction Tray (65L)", "Site Equipment", "BuildSteel", "WB-65L", "65L | Pneumatic Wheel", 3950],
    ["12-Foot Aluminium Twin-Step Heavy Folding Ladder", "Ladders", "SafeClimb", "AL-12F", "12 Steps | 150 kg Load", 5400],
  ],
  // 8. safety-equipment (13 needed -> total 16)
  "safety-equipment": [
    ["Anti-Fog Clear Polycarbonate Safety Goggles", "Eye Protection", "ShieldSafe", "SG-01", "UV400 | Indirect Vent", 180],
    ["Auto-Darkening Solar Welding Helmet Mask", "Welding Safety", "ShieldSafe", "WH-01", "DIN 9-13 | Solar", 1650],
    ["High-Visibility Reflective Construction Safety Vest", "High-Visibility Wear", "ShieldSafe", "SV-HV", "Neon Orange | 2-Inch Tape", 160],
    ["Steel-Toe Leather Industrial Safety Shoes (Pair)", "Safety Footwear", "ShieldSafe", "SS-08", "IS 15298 | Oil Resistant", 1150],
    ["Knee-High Waterproof PVC Gumboots (Pair)", "Safety Footwear", "ShieldSafe", "GB-10", "Heavy Cleated Sole", 580],
    ["KN95 Particulate Dust Respirator Masks (Pack of 10)", "Respiratory Protection", "ShieldSafe", "DM-10", "5-Layer | Pack of 10", 250],
    ["Dual-Cartridge Chemical & Paint Spray Respirator", "Respiratory Protection", "ShieldSafe", "CR-02", "Organic Vapor Filters", 680],
    ["Heavy-Duty Noise Reduction Ear Muffs (28 dB)", "Hearing Protection", "ShieldSafe", "EM-28", "SNR 28 dB | Padded", 420],
    ["Full-Body Industrial Safety Harness with Lanyard", "Fall Protection", "ShieldSafe", "FBH-01", "Double Lanyard | 2m", 1890],
    ["Full-Face Clear Polycarbonate Grinding Visor", "Face Protection", "ShieldSafe", "FV-01", "Ratchet Headgear", 460],
    ["Heavy Leather Welding Gauntlet Gloves (Pair)", "Hand Protection", "ShieldSafe", "WG-14", "14-Inch Split Leather", 340],
    ["28-Inch Reflective Traffic & Site Safety Cone", "Site Safety", "ShieldSafe", "TC-700", "700mm | Heavy Base", 520],
    ["300-Meter Red & White Caution Barricade Tape", "Site Safety", "ShieldSafe", "BT-300", "75mm x 300m Roll", 290],
  ],
  // 9. other-hardware-products (14 needed -> total 16)
  "other-hardware-products": [
    ["M8 x 40mm Stainless Steel Hex Bolts & Nuts (25 Sets)", "Nuts, Bolts & Fasteners", "FastenPro", "HB-M840", "M8 x 40mm | SS304 | 25 Sets", 320],
    ["M10 x 50mm Galvanized Hex Bolts, Nuts & Washers (20 Sets)", "Nuts, Bolts & Fasteners", "FastenPro", "HB-M1050", "M10 x 50mm | GI | 20 Sets", 360],
    ["M12 x 75mm Heavy Concrete Expansion Anchor Bolts (10 Pcs)", "Anchor Fasteners", "FastenPro", "AB-M1275", "12 x 75mm | Pack of 10", 390],
    ["8 x 38mm Drywall Black Phosphate Screws (200 Pcs Box)", "Screws", "FastenPro", "DS-38", "38mm | Box of 200", 240],
    ["4 x 25mm Stainless Steel Wood & Hinge Screws (100 Pcs)", "Screws", "FastenPro", "WS-25", "SS304 | Box of 100", 210],
    ["2-Inch Mild Steel Wire Nails Pack (1 kg)", "Nails", "FastenPro", "WN-50", "50mm | 1 kg Pack", 145],
    ["3-Inch Concrete Hardened Masonry Nails (500g)", "Nails", "FastenPro", "CN-75", "75mm | 500g Pack", 160],
    ["6-Inch Heavy-Duty Galvanized Gate Tower Bolt", "Tower Bolts", "SecureFit", "TB-150", "150mm | Heavy Rod", 180],
    ["4-Inch Stainless Steel Aldrop Door Latch Set", "Door Latches", "SecureFit", "AL-250", "10-Inch | SS304 Finish", 420],
    ["Heavy-Duty Rubber Door Stopper Wedge Pack (4 Pcs)", "Door Accessories", "SecureFit", "DSW-04", "Non-Slip | Pack of 4", 150],
    ["2-Inch Heavy-Duty Swivel Castor Wheels (Set of 4)", "Castor Wheels", "LoadRoll", "CW-50", "50mm | PU Wheel | Brake", 680],
    ["4-Inch Heavy Industrial Iron Castor Wheels (Set of 4)", "Castor Wheels", "LoadRoll", "CW-100", "100mm | 400 kg Load", 1450],
    ["Galvanized Mild Steel Turnbuckle Tensioner (10mm)", "Wire Hardware", "FastenPro", "TBK-10", "M10 | Hook & Eye", 190],
    ["Heavy-Duty Brass Padlock & Hasps Security Kit", "Padlocks & Hasps", "SecureFit", "PH-60", "60mm Padlock + 5\" Hasp", 590],
  ],
  // 10. pvc-doors-fittings (13 needed -> total 14)
  "pvc-doors-fittings": [
    ['Ivory Plain Waterproof PVC Bathroom Door (27" x 75")', "PVC Doors", "DoorCraft", "PD-2775", '27 x 75 Inches | 25mm', 2150],
    ['Digital Printed Floral PVC Door Leaf (30" x 78")', "PVC Doors", "DoorCraft", "PD-DP30", '30 x 78 Inches | 30mm', 2890],
    ['Heavy-Duty Multi-Chamber PVC Door Frame Set (7 ft)', "PVC Door Frames", "DoorCraft", "PF-7FT", "7 ft x 3 ft | Reinforced", 1450],
    ['Walnut Finish Louvered PVC Ventilator Door (30" x 78")', "PVC Doors", "DoorCraft", "PD-LV30", '30 x 78 Inches | Air Louvers', 2950],
    ['FRP Moulded Waterproof Bathroom Door (30" x 78")', "FRP Doors", "DoorCraft", "FD-3078", '30 x 78 Inches | 32mm FRP', 3650],
    ['ABS Plastic Cylindrical Bathroom Door Knob Lock', "PVC Door Locks", "DoorCraft", "DK-01", "Keyless Privacy Turn", 420],
    ['4-Inch Stainless Steel PVC Door Butt Hinges (Set of 3)', "PVC Door Hinges", "DoorCraft", "DH-100", "100mm | SS304 | 3 Pcs", 340],
    ['6-Inch Aluminium Powder-Coated Door Handle (Pair)', "Door Handles", "DoorCraft", "HA-150", "150mm | White/Brown", 240],
    ['6-Inch Heavy PVC Tower Bolt Latch (White, Pack of 2)', "Door Latches", "DoorCraft", "PTB-150", "150mm | Pack of 2", 180],
    ['Magnetic PVC Door Catch & Buffer Stopper Set', "Door Accessories", "DoorCraft", "DMC-02", "Strong Magnet | 2 Pcs", 140],
    ['4-Inch Stainless Steel Baby Latch for Bathroom Doors', "Door Latches", "DoorCraft", "BL-100", "SS304 | Indicator Bolt", 260],
    ['39-Inch Under-Door Silicone Draft & Dust Seal Strip', "Door Seals", "DoorCraft", "DS-100", "1 Meter | Self-Adhesive", 195],
    ['Aluminium Ventilator Exhaust Louver Frame (12" x 18")', "Ventilators", "DoorCraft", "VL-1218", '12 x 18 Inches | Glass Slats', 780],
  ],
  // 11. vectus-water-tanks-products (12 needed -> total 14)
  "vectus-water-tanks-products": [
    ["3-Layer UV-Stabilized Overhead Water Tank (750L)", "Overhead Tanks", "AquaStore", "WT-3L750", "750 Litres | 3 Layers", 4950],
    ["4-Layer Foam-Insulated Overhead Water Tank (1500L)", "Overhead Tanks", "AquaStore", "WT-4L1500", "1500 Litres | 4 Layers", 10400],
    ["4-Layer Foam-Insulated Overhead Water Tank (2000L)", "Overhead Tanks", "AquaStore", "WT-4L2000", "2000 Litres | 4 Layers", 13800],
    ["5-Layer Heat-Guard Antimicrobial Water Tank (1000L)", "Overhead Tanks", "AquaStore", "WT-5L1000", "1000 Litres | 5 Layers", 7650],
    ["Heavy-Duty Loft Rectangular Water Tank (300L)", "Loft Tanks", "AquaStore", "LT-300", "300 Litres | Indoor Loft", 2650],
    ["Heavy-Duty Loft Rectangular Water Tank (500L)", "Loft Tanks", "AquaStore", "LT-500", "500 Litres | Indoor Loft", 4100],
    ["Underground Ribbed HDPE Water Sump Tank (2000L)", "Underground Sumps", "AquaStore", "UT-2000", "2000 Litres | Ribbed", 16500],
    ["16-Inch Threaded Heavy Water Tank Inspection Lid", "Tank Accessories", "AquaStore", "TL-400", "400mm | UV Black", 390],
    ["1-Inch Brass Tank Connector Nipple with Double Gasket", "Tank Accessories", "AquaStore", "TCN-25", "25mm | Heavy Brass", 240],
    ["1.5-Inch CPVC Tank Overflow & Outlet Flange Set", "Tank Accessories", "AquaStore", "TOF-40", "40mm | EPDM Seal", 190],
    ["Automatic Water Tank Overflow Alarm & Level Controller", "Tank Automation", "AquaStore", "WLC-01", "230V | Stainless Sensors", 1150],
    ["Insulated Weatherproof Overhead Water Tank Jacket (1000L)", "Tank Accessories", "AquaStore", "TJ-1000", "1000L | Reflective Foil", 1350],
  ],
  // 12. hardware-fittings (21 needed -> total 22)
  "hardware-fittings": [
    ["SS304 Heavy-Duty Mortise Door Lock Set with 3 Keys", "Mortise Locks", "SecureFit", "ML-200", "200mm Plate | Satin SS", 1490],
    ["Rim Night Latch Cylindrical Door Lock (Brass Cylinder)", "Door Locks", "SecureFit", "NL-01", "3 Keys | Deadbolt", 980],
    ["5-Inch SS304 Ball-Bearing Door Hinges (Pair)", "Hinges", "SecureFit", "BBH-125", "125 x 75 x 3mm | Pair", 380],
    ["3-Inch Soft-Close Hydraulic Cabinet Concealed Hinges (Pair)", "Cabinet Hardware", "SecureFit", "CH-75", "Full Overlay | Pair", 290],
    ["18-Inch Heavy Telescopic Soft-Close Drawer Channel (Pair)", "Drawer Channels", "SecureFit", "DC-450", "450mm | 45 kg Load", 620],
    ["12-Inch Heavy-Duty L-Shape Folding Shelf Brackets (Pair)", "Shelf Brackets", "SecureFit", "SB-300", "300mm | 80 kg Load", 540],
    ["8-Inch Powder-Coated Steel Angle Shelf Brackets (Pair)", "Shelf Brackets", "SecureFit", "AB-200", "200mm | Pair", 210],
    ["1-Inch Stainless Steel Curtain Rod Bracket Supports (Pair)", "Curtain Hardware", "SecureFit", "CB-25", "25mm Rod | Satin SS", 260],
    ["Heavy-Duty Hydraulic Door Closer (45–65 kg Doors)", "Door Closers", "SecureFit", "DCL-65", "Dual Speed Valve", 1280],
    ["6-Inch Brass Finish Heavy-Duty Barrel Tower Bolt", "Tower Bolts", "SecureFit", "BTB-150", "150mm | Solid Brass", 460],
    ["10-Inch SS304 Heavy Main-Door Aldrop Set", "Door Latches", "SecureFit", "ALD-250", "250mm | 16mm Rod", 580],
    ["M6 x 30mm Hex Bolts & Nylock Nuts (50 Sets)", "Nuts, Bolts & Fasteners", "FastenPro", "HB-M630", "M6 x 30mm | 50 Sets", 280],
    ["M8 x 60mm Carriage Cup-Head Bolts & Nuts (25 Sets)", "Nuts, Bolts & Fasteners", "FastenPro", "CB-M860", "M8 x 60mm | 25 Sets", 340],
    ["M10 Heavy Structural Hex Nuts & Spring Washers (50 Pcs)", "Nuts, Bolts & Fasteners", "FastenPro", "HN-M10", "M10 | Pack of 50", 290],
    ["10 x 50mm Self-Drilling Metal Roofing Screws with EPDM Washer (100 Pcs)", "Screws", "FastenPro", "RS-50", "50mm | Hex Washer | 100 Pcs", 380],
    ["6 x 25mm Nylon Wall Plugs & Screws Combo (100 Sets)", "Wall Plugs & Screws", "FastenPro", "WP-625", "6mm Plug + Screw | 100", 190],
    ["8 x 40mm Nylon Wall Plugs & Heavy Screws (50 Sets)", "Wall Plugs & Screws", "FastenPro", "WP-840", "8mm Plug + Screw | 50", 220],
    ["4-Inch Heavy-Duty Stainless Steel Gate Latch Hook", "Gate Hardware", "SecureFit", "GLH-100", "100mm | SS304", 160],
    ["6-Inch Stainless Steel D-Shape Cabinet Pull Handles (Pack of 4)", "Cabinet Hardware", "SecureFit", "CPH-150", "150mm | Pack of 4", 360],
    ["Heavy-Duty Magnetic Cupboard Door Catch (Pack of 6)", "Cabinet Hardware", "SecureFit", "MCC-06", "6 Pcs | Brown/White", 180],
    ["4-Inch Brass Finish Window Stay & Casement Fastener", "Window Hardware", "SecureFit", "WS-100", "100mm | Solid Brass", 320],
  ],
  // 13. motors-pumps (14 needed -> total 16)
  "motors-pumps": [
    ["1.0 HP Self-Priming Domestic Monobloc Pump", "Monobloc Pumps", "HydroFlow", "MP-10", "1.0 HP | Copper Winding", 5450],
    ["0.5 HP Open-Well Horizontal Submersible Pump", "Open-Well Pumps", "HydroFlow", "OW-05", "0.5 HP | Head 18m", 6850],
    ["1.0 HP Open-Well Vertical Submersible Pump", "Open-Well Pumps", "HydroFlow", "OW-10", "1.0 HP | Head 28m", 8900],
    ["2.0 HP Agricultural Open-Well Submersible Pump", "Open-Well Pumps", "HydroFlow", "OW-20", "2.0 HP | High Discharge", 13600],
    ["1.5 HP Borewell 4-Inch Submersible Pump Set", "Borewell Pumps", "HydroFlow", "BW-15", "1.5 HP | 12 Stage", 14900],
    ["0.5 HP Automatic Domestic Pressure Booster Pump", "Pressure Boosters", "HydroFlow", "PB-05", "0.5 HP | 24L Tank", 8450],
    ["1.0 HP Centrifugal High-Flow Irrigation Pump", "Centrifugal Pumps", "HydroFlow", "CP-10", "1.0 HP | 50x50 mm", 6200],
    ["0.75 HP Shallow-Well Jet Water Pump", "Jet Pumps", "HydroFlow", "JP-075", "0.75 HP | 12m Suction", 7400],
    ["Single-Phase Borewell Pump Starter Panel Box (1–2 HP)", "Pump Control Panels", "HydroFlow", "SP-12", "MCB + Volt/Amp Meter", 1650],
    ["Dry-Run Automatic Water Pump Controller Unit", "Pump Control Panels", "HydroFlow", "DR-01", "Auto Cut-Off | 230V", 1290],
    ["1.0 HP Three-Phase Industrial Induction Electric Motor", "Electric Motors", "HydroFlow", "IM-10", "1.0 HP | 1440 RPM", 6900],
    ["2.0 HP Single-Phase Heavy Workshop Electric Motor", "Electric Motors", "HydroFlow", "IM-20", "2.0 HP | 1440 RPM", 10800],
    ["1-Inch Brass Suction Foot Valve with Strainer", "Pump Accessories", "HydroFlow", "FV-25", "25mm | Brass Mesh", 380],
    ["2-Inch Heavy Cast-Iron Suction Foot Valve", "Pump Accessories", "HydroFlow", "FV-50", "50mm | Flanged/Threaded", 640],
  ],
  // 14. engines-machinery (12 needed -> total 14)
  "engines-machinery": [
    ["7 HP 4-Stroke Petrol Agricultural Power Weeder Engine", "Agricultural Engines", "PowerDrive", "PE-70", "7 HP | 212cc OHV", 14500],
    ["2-Inch Portable Petrol Water Pump Engine Set (5.5 HP)", "Engine Pump Sets", "PowerDrive", "EP-50", "5.5 HP | 50mm Inlet", 13200],
    ["20-Litre Battery-Operated Agricultural Knapsack Sprayer", "Sprayers", "AgroTech", "KS-20B", "12V 12Ah | Dual Pump", 3450],
    ["26cc 2-Stroke Petrol Crop & Garden Brush Cutter", "Brush Cutters", "AgroTech", "BC-26", "26cc | Metal + Nylon Head", 8900],
    ["16-Inch Heavy-Duty Petrol Wood Chainsaw", "Chainsaws", "PowerDrive", "CS-16P", "52cc | 16-Inch Bar", 7600],
    ["11 kg Heavy Demolition Breaker Hammer Machine", "Demolition Hammers", "IronWorks", "DH-11", "1500W | Hex Chuck", 9800],
    ["200A IGBT Inverter Arc Welding Machine", "Welding Machines", "WeldMax", "WM-200", "200 Amp | Digital", 5850],
    ["24-Litre Oil-Free Direct-Drive Air Compressor", "Air Compressors", "AirForce", "AC-24L", "2.0 HP | 8 Bar Max", 9600],
    ["2.8 kVA Portable Silent Petrol Power Generator", "Generators", "PowerDrive", "PG-2800", "2.8 kVA | Recoil Start", 24800],
    ["120-Bar High-Pressure Electric Car & Site Washer", "Pressure Washers", "HydroJet", "PW-120", "1800W | 120 Bar", 5900],
    ["10-Inch Heavy-Duty Miter Wood & Aluminium Saw", "Miter Saws", "TimberMax", "MS-255", "1800W | 255mm Blade", 9200],
    ["Concrete Needle Vibrator Motor with 4m Shaft", "Construction Machinery", "BuildTech", "CV-40", "1100W | 40mm Needle", 6750],
    ["Portable Core Concrete Drilling Stand & Rig (160mm)", "Core Drilling", "BuildTech", "CD-160", "Up to 160mm Bit", 18400],
  ],
  // 15. tarpaulins-ropes-utility (14 needed -> total 15)
  "tarpaulins-ropes-utility": [
    ["Cross-Laminated HDPE Waterproof Tarpaulin (12ft x 9ft)", "HDPE Tarpaulins", "TarpGuard", "TG-1209", "12 x 9 Feet | 120 GSM", 680],
    ["Cross-Laminated HDPE Waterproof Tarpaulin (24ft x 18ft)", "HDPE Tarpaulins", "TarpGuard", "TG-2418", "24 x 18 Feet | 150 GSM", 2250],
    ["Heavy-Duty Truck & Paddy Cover Tarpaulin (30ft x 24ft)", "HDPE Tarpaulins", "TarpGuard", "TG-3024", "30 x 24 Feet | 200 GSM", 3850],
    ["Blue UV-Stabilized Woven Poly Tarpaulin (15ft x 12ft)", "Woven Tarpaulins", "TarpGuard", "WT-1512", "15 x 12 Feet | Eyelets", 940],
    ["10mm Braided Nylon Utility Rope Coil (30 Meters)", "Ropes & Cords", "RopeMaster", "NR-1030", "10mm | 30m Coil", 490],
    ["6mm Polypropylene Twisted Rope Bundle (50 Meters)", "Ropes & Cords", "RopeMaster", "PR-0650", "6mm | 50m Bundle", 260],
    ["14mm Heavy-Duty Twisted Marine & Pull Rope (25m)", "Ropes & Cords", "RopeMaster", "MR-1425", "14mm | 25m Coil", 840],
    ["20-Litre Heavy-Duty Plastic Mortar & Water Bucket", "Utility Buckets & Tubs", "UtilityPro", "UB-20L", "20L | Steel Handle", 240],
    ["45-Litre Reinforced Masonry Mixing Tub (Ghamela)", "Utility Buckets & Tubs", "UtilityPro", "MT-45L", "45L | Virgin HDPE", 380],
    ["12-Foot Clear UV Greenhouse Polythene Sheet (4m Wide)", "Protective Sheets", "TarpGuard", "GS-200", "200 Micron | UV Film", 1650],
    ["10-Meter Heavy Bungee Cargo Elastic Tie-Down Strap Set (4 Pcs)", "Tie-Down Straps", "RopeMaster", "BC-04", "Steel Hooks | Pack of 4", 290],
    ["Heavy-Duty Woven PP Sand & Debris Sacks (Pack of 25)", "Utility Bags", "UtilityPro", "SB-25", "50 kg Capacity | 25 Pcs", 420],
    ["400-Square-Foot Floor Protection Dust Sheet Roll", "Protective Sheets", "TarpGuard", "DS-400", "Paint & Dust Cover", 340],
    ["Heavy-Duty Polyester Ratchet Lashing Cargo Belt (5m x 35mm)", "Tie-Down Straps", "RopeMaster", "RB-05", "5m | 1500 kg Load", 460],
  ],
  // 16. agricultural-watering-supplies (15 needed -> total 17)
  "agricultural-watering-supplies": [
    ["Braided PVC Flexible Water Hose Pipe (3/4 Inch, 30m)", "Garden & Farm Hoses", "AgroFlow", "AH-2030", "3/4 Inch | 30m Roll", 1680],
    ["1-Inch Transparent Heavy PVC Suction & Delivery Hose (15m)", "Suction Hoses", "AgroFlow", "SH-2515", "1 Inch | 15m Coil", 1350],
    ["2-Inch Heavy-Duty Lay-Flat PVC Delivery Pipe (30m)", "Delivery Pipes", "AgroFlow", "LF-5030", "2 Inch | 30m Roll", 2450],
    ["16mm Inline Drip Irrigation Lateral Pipe (100m Roll)", "Drip Irrigation", "AgroFlow", "DL-16100", "16mm | 40cm Spacing", 1420],
    ["4 LPH Pressure-Compensating Drip Emitters (Pack of 100)", "Drip Irrigation", "AgroFlow", "DE-100", "4 LPH | Pack of 100", 380],
    ["16mm Drip Barbed Tee & Joiner Fittings Kit (50 Pcs)", "Drip Fittings", "AgroFlow", "DF-50", "16mm | 50 Assorted", 320],
    ["360-Degree Rotating Brass Impact Lawn Sprinkler", "Sprinklers", "AgroFlow", "LS-360", "1/2 Inch Male | Brass", 460],
    ["3-Arm Rotary Garden Lawn Sprinkler on Spike Base", "Sprinklers", "AgroFlow", "GS-03", "Up to 10m Radius", 310],
    ["Quick-Release 1/2-Inch Hose Connector & Tap Adapter Kit (4 Pcs)", "Hose Connectors", "AgroFlow", "HC-04", "Universal 4-Pc Kit", 240],
    ["5-Litre Manual Pressure Garden Pump Sprayer", "Garden Sprayers", "AgroFlow", "PS-5L", "5L | Brass Lance", 690],
    ["16-Litre Manual Lever Knapsack Crop Sprayer", "Crop Sprayers", "AgroFlow", "KS-16M", "16L | 3 Nozzles", 1580],
    ["5-Inch Heavy Stainless Steel Pruning & Hedge Shears", "Garden Tools", "AgroFlow", "HS-05", "Hardened Blade", 440],
    ["Heavy-Duty Forged Steel Garden Hand Trowel & Cultivator Set", "Garden Tools", "AgroFlow", "GT-02", "2-Piece Tool Kit", 360],
    ["1.5-Inch Plastic Screen Drip Water Line Filter", "Drip Filtration", "AgroFlow", "WF-40", "40mm | 120 Mesh", 790],
    ["Heavy-Duty Brass Mist Fogger Nozzle Pack (10 Pcs)", "Drip Irrigation", "AgroFlow", "MN-10", "Low Flow | Pack of 10", 350],
  ],
  // 17. adhesives-sealants-household-utility (15 needed -> total 17)
  "adhesives-sealants-household-utility": [
    ["Synthetic White PVA Wood Glue Bottle (1 kg)", "Wood Adhesives", "BondPro", "WG-1K", "1 kg Bottle | Fast Dry", 280],
    ["Synthetic White PVA Wood Glue Bucket (2 kg)", "Wood Adhesives", "BondPro", "WG-2K", "2 kg Tub | Carpentry", 540],
    ["Neoprene Contact Rubber Adhesive for Laminates (1 Litre)", "Contact Adhesives", "BondPro", "CA-1L", "1L Tin | Heat Resistant", 420],
    ["Clear Neutral-Cure Acetoxy Silicone Sealant (280 ml)", "Silicone Sealants", "BondPro", "SS-280C", "280 ml Cartridge | Clear", 210],
    ["White Sanitary Anti-Fungal Silicone Sealant (280 ml)", "Silicone Sealants", "BondPro", "SS-280W", "280 ml | Bathroom Grade", 230],
    ["Heavy-Duty Steel Ratchet Silicone Caulking Gun", "Applicator Tools", "BondPro", "CG-01", "9-Inch Skeleton Gun", 195],
    ["Two-Part Structural Epoxy Metal & Ceramic Adhesive (180g)", "Epoxy Adhesives", "BondPro", "EA-180", "180g Twin Pack", 290],
    ["Instant Cyanoacrylate Super Glue Gel Pack (20g)", "Instant Adhesives", "BondPro", "SG-20G", "20g Precision Tip", 95],
    ["White & Steel Fast-Cure Epoxy Putty Stick (250g)", "Epoxy Putty", "BondPro", "EP-250", "250g Pack | Pipe Repair", 110],
    ["PTFE Teflon Plumbing Thread Seal Tape (Pack of 10 Rolls)", "Thread Sealants", "BondPro", "TT-10", "12mm x 10m | 10 Rolls", 140],
    ["Heavy-Duty Waterproof Silver Duct Cloth Tape (48mm x 25m)", "Utility Tapes", "BondPro", "DT-25M", "48mm x 25m Roll", 240],
    ["2-Inch Double-Sided Acrylic Foam Mounting Tape (5m)", "Utility Tapes", "BondPro", "MT-5M", "18mm x 5m | Strong Hold", 160],
    ["300ml Polyurethane Expanding Foam Gap Filler Aerosol", "Gap Fillers", "BondPro", "PF-300", "300 ml | With Straw", 360],
    ["Multi-Purpose Rust Penetrating Lubricant Spray (400 ml)", "Maintenance Sprays", "BondPro", "LS-400", "400 ml Aerosol", 320],
    ["Waterproof Acrylic Tile & Stone Grout Sealer (500 ml)", "Tile Sealants", "BondPro", "GS-500", "500 ml Bottle | Clear", 340],
  ],
};

const generated = [];
const usedSlugs = new Set(EXISTING_SLUGS);

for (const [categorySlug, items] of Object.entries(CATALOGUE_TEMPLATES)) {
  for (const [name, subcategory, brand, model, variants, price] of items) {
    let slug = slugify(`${brand}-${name}`);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${slugify(model)}`;
    }
    if (usedSlugs.has(slug)) {
      throw new Error(`Slug collision detected: ${slug}`);
    }
    usedSlugs.add(slug);

    generated.push({
      name,
      slug,
      category_slug: categorySlug,
      subcategory,
      brand,
      model_number: model,
      variants,
      description: `${name} (${brand} ${model}). Specifications: ${variants}. Suitable for residential, commercial, and contractor hardware requirements.`,
      specifications: {
        Brand: brand,
        Model: model,
        "Variant / Size": variants,
        Category: subcategory,
        image_type: "Representative Demo Visual",
      },
      price,
      is_sample_price: true,
      stock_status: "in_stock",
      stock_quantity: 20,
      is_featured: false,
      is_active: true,
    });
  }
}

if (generated.length !== 256) {
  throw new Error(`Expected exactly 256 products, got ${generated.length}`);
}

const outPath = path.join(outDir, "bulk-catalogue-256.json");
fs.writeFileSync(outPath, JSON.stringify(generated, null, 2));
console.log(`Generated ${generated.length} unique products -> ${outPath}`);
