-- ============================================================================
-- Lucky Hardwares - Phase 3: Initial Seed Data
-- Populates the 9 hardware categories and 15 sample products.
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- Run this fourth in the Supabase SQL Editor.
-- ============================================================================

INSERT INTO public.categories (name, slug, description, icon, image_url, display_order)
VALUES
  ('Power Tools', 'power-tools', 'Drills, angle grinders, cutters, and heavy-duty electric tools.', 'Drill', '/images/products/hammer-drill.webp', 1),
  ('Hand Tools', 'hand-tools', 'Spanners, hammers, pliers, screwdrivers, and measuring tapes.', 'Wrench', '/images/products/spanner-set.webp', 2),
  ('Electrical Items', 'electrical-items', 'FR copper wires, modular switches, MCBs, and LED fittings.', 'Zap', '/images/products/copper-wire.webp', 3),
  ('Plumbing Materials', 'plumbing-materials', 'Brass taps, valves, mixers, sink couplings, and sealants.', 'Droplets', '/images/products/brass-tap.webp', 4),
  ('Paints', 'paints', 'Exterior & interior emulsions, primers, brushes, and rollers.', 'Paintbrush', '/images/products/exterior-paint.webp', 5),
  ('Pipes and Fittings', 'pipes-and-fittings', 'CPVC, UPVC, PVC pipes, elbows, tees, and solvent cement.', 'Cylinder', '/images/products/cpvc-pipe.webp', 6),
  ('Building Materials', 'building-materials', 'Tile adhesives, waterproofing compounds, fasteners, and anchors.', 'Bricks', '/images/products/tile-adhesive.webp', 7),
  ('Safety Equipment', 'safety-equipment', 'ISI helmets, grip gloves, safety goggles, and reflective vests.', 'ShieldCheck', '/images/products/safety-kit.webp', 8),
  ('Other Hardware Products', 'other-hardware-products', 'Door locks, stainless hinges, tower bolts, and general fittings.', 'Package', '/images/products/padlock-hinges.webp', 9)
ON CONFLICT (slug) DO NOTHING;

-- Seed 15 realistic sample products linked to their categories
INSERT INTO public.products (
  name, slug, description, category_id, price, stock_status, stock_quantity, is_featured, images
)
SELECT
  v.name,
  v.slug,
  v.description,
  c.id,
  v.price,
  v.stock_status,
  v.stock_quantity,
  v.is_featured,
  v.images
FROM (
  VALUES
    (
      'Heavy-Duty 13mm Hammer Drill (750W)',
      'heavy-duty-13mm-hammer-drill-750w',
      'High-torque 750W hammer drill with variable speed trigger, forward/reverse switch, and ergonomic auxiliary handle. Suitable for masonry, steel, and wood drilling.',
      'power-tools',
      3499.00,
      'in_stock',
      14,
      true,
      ARRAY['/images/products/hammer-drill.webp', '/images/products/angle-grinder.webp']
    ),
    (
      '4-Inch Compact Angle Grinder (850W)',
      '4-inch-compact-angle-grinder-850w',
      'Durable 850W 100mm angle grinder designed for smooth metal cutting, weld grinding, and stone polishing with spindle lock and protective guard.',
      'power-tools',
      2250.00,
      'in_stock',
      18,
      true,
      ARRAY['/images/products/angle-grinder.webp']
    ),
    (
      '12-Piece Chrome Vanadium Spanner Set',
      '12-piece-chrome-vanadium-spanner-set',
      'Drop-forged chrome vanadium combination spanner set (6mm to 22mm) with corrosion-resistant matte finish and roll-up organizer pouch.',
      'hand-tools',
      1180.00,
      'in_stock',
      22,
      true,
      ARRAY['/images/products/spanner-set.webp', '/images/products/claw-hammer.webp']
    ),
    (
      'Claw Hammer with Fiberglass Grip (16 oz)',
      'claw-hammer-fiberglass-grip-16oz',
      'Hardened forged steel head paired with a shock-absorbing non-slip fiberglass handle for carpentry and everyday construction tasks.',
      'hand-tools',
      420.00,
      'in_stock',
      30,
      false,
      ARRAY['/images/products/claw-hammer.webp']
    ),
    (
      'FR-LSH Copper House Wire Coil (1.5 sq.mm, 90m)',
      'fr-lsh-copper-house-wire-1-5-sqmm-90m',
      '99.97% pure electrolytic copper flame-retardant low-smoke house wiring cable, ISI certified for residential and commercial circuits.',
      'electrical-items',
      1890.00,
      'in_stock',
      25,
      true,
      ARRAY['/images/products/copper-wire.webp']
    ),
    (
      'Modular 6A/16A Switch & Socket Combo Pack',
      'modular-6a-16a-switch-socket-combo',
      'Fire-resistant polycarbonate modular plate with heavy-duty brass contacts, indicator switches, and universal 3-pin safety sockets.',
      'electrical-items',
      640.00,
      'in_stock',
      40,
      false,
      ARRAY['/images/products/switch-kit.webp']
    ),
    (
      'Heavy-Duty Brass Bib Cock Tap (15mm)',
      'heavy-duty-brass-bib-cock-tap-15mm',
      'Chrome-plated solid brass quarter-turn bib cock with ceramic disc cartridge for leak-free performance in bathrooms and utility areas.',
      'plumbing-materials',
      520.00,
      'in_stock',
      35,
      true,
      ARRAY['/images/products/brass-tap.webp']
    ),
    (
      'Stainless Steel Basin Mixer Faucet',
      'stainless-steel-basin-mixer-faucet',
      'Brushed SS304 single-lever hot and cold basin mixer with foam-flow aerator for smooth splash-free water delivery.',
      'plumbing-materials',
      1950.00,
      'low_stock',
      4,
      false,
      ARRAY['/images/products/basin-mixer.webp']
    ),
    (
      'WeatherGuard Exterior Emulsion Paint (4 Litres)',
      'weatherguard-exterior-emulsion-4l',
      'High-opacity weather-resistant exterior wall emulsion formulated against harsh sun, rain, and algae growth.',
      'paints',
      1650.00,
      'in_stock',
      16,
      true,
      ARRAY['/images/products/exterior-paint.webp']
    ),
    (
      'Anti-Rust Red Oxide Metal Primer (1 Litre)',
      'anti-rust-red-oxide-metal-primer-1l',
      'Quick-drying zinc-enriched red oxide primer protecting iron gates, grills, and structural steel from rust and corrosion.',
      'paints',
      340.00,
      'in_stock',
      28,
      false,
      ARRAY['/images/products/metal-primer.webp']
    ),
    (
      'CPVC Hot & Cold Water Pipe (1 Inch, 3m)',
      'cpvc-hot-cold-water-pipe-1-inch-3m',
      'SDR-11 heavy-duty CPVC plumbing pipe rated for both hot and cold potable water distribution with high pressure tolerance.',
      'pipes-and-fittings',
      460.00,
      'in_stock',
      50,
      true,
      ARRAY['/images/products/cpvc-pipe.webp']
    ),
    (
      'UPVC Elbow & Tee Plumbing Fitting Pack (10 Pcs)',
      'upvc-elbow-tee-fitting-pack-10pcs',
      'Precision-molded 1-inch UPVC 90-degree elbows, tees, and couplers for tight solvent-weld joints without leakage.',
      'pipes-and-fittings',
      280.00,
      'in_stock',
      45,
      false,
      ARRAY['/images/products/upvc-fittings.webp']
    ),
    (
      'Waterproof Polymer Tile Adhesive Bag (20 kg)',
      'waterproof-polymer-tile-adhesive-20kg',
      'High-bond cementitious tile adhesive suitable for ceramic, vitrified, and wall tiles on interior and exterior surfaces.',
      'building-materials',
      580.00,
      'in_stock',
      20,
      false,
      ARRAY['/images/products/tile-adhesive.webp']
    ),
    (
      'ISI Industrial Safety Helmet & Grip Gloves Kit',
      'isi-industrial-safety-helmet-gloves-kit',
      'High-impact HDPE ratchet-adjustable safety helmet paired with cut-resistant nitrile-coated work gloves for site protection.',
      'safety-equipment',
      490.00,
      'in_stock',
      24,
      true,
      ARRAY['/images/products/safety-kit.webp']
    ),
    (
      'Stainless Steel Heavy-Duty Padlock & Hinges Set',
      'stainless-steel-padlock-hinges-set',
      'Hardened shackle 70mm brass-cylinder padlock bundled with 4-inch SS304 ball-bearing door hinges and mounting screws.',
      'other-hardware-products',
      690.00,
      'in_stock',
      19,
      false,
      ARRAY['/images/products/padlock-hinges.webp']
    )
) AS v(
  name, slug, description, category_slug, price, stock_status, stock_quantity, is_featured, images
)
JOIN public.categories c ON c.slug = v.category_slug
ON CONFLICT (slug) DO NOTHING;
