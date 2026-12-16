---
title: Cuboid Applications and Nets
type: subtopic
category: Class 9 Maths
parent: Chapter 10 · Surface Areas and Volumes
description: Solve real-world Class 9 cuboid problems — room painting, open tanks, whole-brick packing — and compare 4 valid 7-cut cuboid nets.
tags: [class-9, mensuration, applications, cuboid, net, packing]
order: 4
status: draft
updated: 2026-12-15
---

```kv-cuboid-apps
```

Switch between the four tabs at the top to explore painting a room, filling an open tank, packing whole bricks, and unfolding 4 different valid cuboid nets.

## See

Real-world cuboid problems rarely ask for a plain 6-face closed box. Instead, you decide **which faces count** and **whether whole items fit without slicing**.

### 1. Painting a room (4 walls + ceiling − cutouts)

When painting a room of length `l`, breadth `b`, and height `h`, you never paint the floor. You count the 4 walls (`2h(l + b)`), add the ceiling (`l × b`) if it is painted, and subtract doors and windows.

**Worked example.** A room measures `5 m × 4 m × 3 m` with `4 m²` of doors and windows. The 4 walls take `2 × 3 × (5 + 4) = 54 m²` and the ceiling takes `5 × 4 = 20 m²`. Subtracting cutouts gives `54 + 20 − 4 = 70 m²`, so at `₹25` per square metre, painting costs `70 × 25 = ₹1750`.

### 2. Open tank or swimming pool (5 faces + partial fill)

An open-top tank has 1 floor (`l × b`) and 4 inner walls (`2h(l + b)`), giving `5` tiled faces with area **`lb + 2h(l + b)`**. When water fills the tank to height `d` (where `d ≤ h`), the water occupies `l × b × d` cubic metres, or `l × b × d × 1000` **litres**.

**Worked example.** An open tank is `6 m × 4 m × 3 m`. Its inner tiled area is `6 × 4 + 2 × 3 × (6 + 4) = 24 + 60 = 84 m²`. When water stands `2 m` deep, it holds `6 × 4 × 2 = 48 m³`, which is `48,000 litres`.

### 3. Whole-brick or box packing (Why volume division fails)

Dividing total crate volume by one brick's volume (`V_crate ÷ V_brick`) assumes you can melt or slice bricks into leftover corners. For rigid whole bricks `(l, b, h)` inside a crate `(L, B, H)`, count how many whole bricks fit along each axis and multiply: **`floor(L ÷ l) × floor(B ÷ b) × floor(H ÷ h)`**.

**Worked example.** Suppose you pack `4 cm × 3 cm × 3 cm` wooden blocks inside a `10 cm × 6 cm × 6 cm` box. Naive volume division gives `(10 × 6 × 6) ÷ (4 × 3 × 3) = 360 ÷ 36 = 10`, yet only `floor(10 ÷ 4) × floor(6 ÷ 3) × floor(6 ÷ 3) = 2 × 2 × 2 = 8` whole blocks fit because a `2 cm` strip along the length is too narrow for another `4 cm` block.

### 4. Four valid 7-cut nets sharing the same area

The textbook's Back-Centered Cross is not the only way to unfold a cuboid. Choosing a different set of `5` fold edges (and cutting the remaining `7` edges) creates the **T-Net**, **Staircase-Net**, or **Z-Net**, and every valid net has the exact same area **`2(lb + bh + hl)`** because all 4 unfold the same 6 faces.

> [!analogy] Tiling a floor without cutting tiles
> Counting whole bricks in a crate is like laying whole rectangular tiles across a hallway. Even if the leftover strip along a wall has enough area for another tile, a rigid uncut tile simply cannot fit inside a narrower gap.

> [!mistake] Common wrong idea
> "To find how many whole boxes fit inside a carton, divide the carton's volume by one box's volume." That works only when the carton's length, breadth, and height are exact multiples of the box's oriented sides.

Revisit [[Surface Area of a Cuboid]], [[Volume of a Cuboid]], or [[Diagonals of a Cuboid]].

## Play

Test each scenario in the studio above before answering the questions below.

```kv-quiz
? A room is 6 m long, 4 m wide, and 3 m high. What is the area of its 4 walls and ceiling combined (before cutouts)?
- 60 m²
+ 84 m²
- 108 m²
> Why: The 4 walls have area 2 × 3 × (6 + 4) = 60 m², and the ceiling has area 6 × 4 = 24 m², giving 60 + 24 = 84 m².

? You want to pack 4 cm × 2 cm × 2 cm erasers inside a 10 cm × 4 cm × 4 cm box, all oriented the same way (4 along 10). How many whole erasers fit?
- 10
+ 8
- 12
> Why: Along 10 cm, floor(10 ÷ 4) = 2 erasers fit; along 4 cm, floor(4 ÷ 2) = 2 fit; along height 4 cm, floor(4 ÷ 2) = 2 fit. That gives 2 × 2 × 2 = 8 whole erasers.

? Which of these changes when you switch from a Back-Centered Cross net to a Staircase-Net for the same cuboid?
- The total surface area
- The number of cut edges (7) and fold edges (5)
+ The flat 2D layout of which faces hinge together
> Why: Every valid cuboid net cuts 7 edges, folds 5 edges, and covers the exact same total area 2(lb + bh + hl); only which edges are cut vs folded changes.

? An open-top rectangular tank measures 5 m × 3 m × 2 m and is filled to 1 m depth. How many litres of water are inside?
- 15 litres
- 30,000 litres
+ 15,000 litres
> Why: The water forms a 5 m × 3 m × 1 m cuboid of volume 15 m³. Since 1 m³ = 1000 litres, the tank holds 15,000 litres.
```

## Questions

Real-world cuboid problems select only the needed faces (4 walls + ceiling for painting, 5 faces for open tanks), pack whole items axis by axis (`floor(L/l) × floor(B/b) × floor(H/h)`), and allow multiple 7-cut nets of equal area `2(lb + bh + hl)`.

### Why do we subtract doors and windows when painting a room?

Paint goes only onto solid wall plaster, never onto wooden doors or glass window panes. Subtracting those cutout areas gives the true surface area that needs paint and sets the accurate cost.

### Why does rotating a brick sometimes let more bricks fit in a crate?

Different orientations line up `(l, b, h)` with `(L, B, H)` differently. A good orientation minimizes leftover gaps along all three crate edges, increasing `floor(L/dx) × floor(B/dy) × floor(H/dz)`.

### Why do all four 7-cut nets have the same surface area?

Switching between the Cross, T-Net, Staircase-Net, and Z-Net only changes which `5` edges stay hinged as folds. None of the 6 rectangular faces change size or overlap, so the total area stays `2(lb + bh + hl)`.

### What makes an open-top tank problem use 5 faces instead of 6?

An open tank has no roof or lid at the top. You tile or waterproof only the bottom floor (`l × b`) and the 4 vertical walls (`2h(l + b)`).
