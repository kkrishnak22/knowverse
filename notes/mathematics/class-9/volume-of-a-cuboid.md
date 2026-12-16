---
title: Volume of a Cuboid
type: subtopic
category: Class 9 Maths
parent: Chapter 10 · Surface Areas and Volumes
description: Pack unit cubes layer by layer to derive Volume = l × b × h, explore k² vs k³ scaling, and convert between cm³, mL, m³, and litres.
tags: [class-9, mensuration, volume, cuboid, capacity]
order: 2
status: draft
updated: 2026-12-15
---

```kv-cuboid-volume
```

Switch between the three tabs at the top to pack **unit cubes** layer by layer, compare scaled cuboids, and convert box dimensions into **litres** and millilitres.

## See

While [[Surface Area of a Cuboid|surface area]] measures the paper covering the outside of a box, **volume** measures the 3D space inside it. We measure volume by counting how many `1 × 1 × 1 cm³` **unit cubes** fit tightly inside with no gaps.

### Deriving Volume = l × b × h step by step

You can build any cuboid of whole-number sides `(l, b, h)` out of unit cubes in four clear steps:

1. **Build 1 row (`l` cubes).** Place unit cubes side by side along the length. For `l = 4 cm`, one row holds `4` cubes.
2. **Fill 1 base layer (`l × b` cubes).** Place `b` identical rows across the breadth to cover the floor. For `l = 4 cm` and `b = 3 cm`, the base layer holds `4 × 3 = 12` cubes.
3. **Stack `h` layers (`(l × b) × h`).** Stack `h` equal layers from bottom to top. For `h = 3 cm`, three layers hold `12 × 3 = 36` cubes.
4. **Write the general formula.** Since each cube is `1 cm³`, **Volume = `l × b × h`** (or base area multiplied by height).

### How scaling affects surface area vs volume

Suppose you multiply every edge `(l, b, h)` by the same scale factor `k`. Each rectangular face multiplies its two sides by `k`, so total surface area grows by **`k²`** (`k × k`).

Meanwhile, the box grows along all three directions — length, breadth, and height — so volume grows by **`k³`** (`k × k × k`). Doubling every edge (`k = 2`) makes surface area `4` times larger, while volume becomes `8` times larger!

### Capacity and metric unit conversions

**Capacity** tells us how much liquid a hollow container can hold. Three metric bridges connect solid volume to liquid **litres**:

- **`1 cm³ = 1 mL`**, so a `10 cm × 5 cm × 20 cm` milk carton has volume `1000 cm³` and holds `1000 mL`, which is **`1 litre`**.
- **`1 m³ = 1000 litres`**, because `1 m = 100 cm`, so `1 m × 1 m × 1 m = 100 × 100 × 100 = 1,000,000 cm³`, and dividing by `1000` gives `1000 litres`.

**Worked example.** A rectangular water tank is `2 m` long, `1.5 m` wide, and `1 m` deep. Its volume is `2 × 1.5 × 1 = 3 m³`, so its full capacity is `3 × 1000 = 3000 litres`.

> [!analogy] Packing sugar cubes in a tin
> Imagine filling a rectangular tin with small `1 cm` sugar cubes. Counting the bottom layer (`l × b`) and multiplying by the number of layers (`h`) gives the exact cube count without opening every single cube out.

> [!mistake] Common wrong idea
> "Doubling the length, breadth, and height of a box doubles its volume." Doubling one side doubles the volume, but doubling all three sides multiplies the volume by `2 × 2 × 2 = 8`.

Continue with [[Diagonals of a Cuboid]] or [[Cuboid Applications and Nets]].

## Play

Try building the layers and testing the scaling slider in the 3D lab above, then answer these questions.

```kv-quiz
? A cuboid holds 5 unit cubes along its length and 4 rows across its breadth. If it has 3 layers high, what is its volume?
- 12 cm³
- 20 cm³
+ 60 cm³
> Why: One base layer holds 5 × 4 = 20 unit cubes. Stacking 3 identical layers gives 20 × 3 = 60 cm³.

? Every edge of a cuboid is multiplied by 3. By what factor does its volume grow?
- 3 times
- 9 times
+ 27 times
> Why: Length, breadth, and height each multiply by 3, so volume multiplies by 3 × 3 × 3 = 3³ = 27 times (while surface area grows by 3² = 9 times).

? A small cuboidal box has volume 2500 cm³. How many litres of juice can it hold?
+ 2.5 litres
- 25 litres
- 250 litres
> Why: Because 1000 cm³ = 1 litre, divide 2500 by 1000 to get 2.5 litres (2500 mL).

? A water tank measures 3 m by 2 m by 1.5 m. How many litres of water fill it completely?
- 9 litres
- 900 litres
+ 9000 litres
> Why: Volume = 3 × 2 × 1.5 = 9 m³. Since 1 m³ = 1000 litres, the tank holds 9 × 1000 = 9000 litres.
```

## Questions

Volume counts how many `1 × 1 × 1` unit cubes fill a cuboid (`V = l × b × h`), scaling grows area by `k²` and volume by `k³`, and `1 m³` equals `1000 litres`.

### Why do we multiply length, breadth, and height for volume?

Multiplying `l × b` counts how many unit cubes cover the floor in one flat layer. Multiplying by `h` counts `h` identical stacked layers, giving every unit cube inside the cuboid.

### What is the difference between volume and capacity?

Volume is the amount of 3D space a solid takes up or encloses, measured in `cm³` or `m³`. Capacity is how much liquid a hollow container can hold, usually measured in millilitres or litres.

### Why does doubling every dimension multiply volume by 8 instead of 2?

Each dimension doubles independently: new length is `2l`, new breadth is `2b`, and new height is `2h`. Multiplying them gives `(2l)(2b)(2h) = 8(lbh)`, which is 8 times the original volume.

### Why does 1 cubic metre hold 1000 litres?

One metre equals `100 cm`, so a `1 m` cube is `100 cm × 100 cm × 100 cm = 1,000,000 cm³`. Since every `1000 cm³` makes `1 litre`, dividing `1,000,000` by `1000` gives `1000 litres`.
