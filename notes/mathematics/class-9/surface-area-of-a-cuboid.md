---
title: Surface Area of a Cuboid
type: subtopic
category: Class 9 Maths
parent: Chapter 10 · Surface Areas and Volumes
description: Count a box's faces, find its twin pairs, unfold it into a net, and derive the TSA, LSA, and open-top surface area formulas step by step.
tags: [class-9, mensuration, surface-area, cuboid, net]
order: 1
status: draft
updated: 2026-12-16
---

```kv-film
surface-area-of-a-cuboid
look: chip
length: 0:30
```

```kv-cuboid-surface
```

The box below is a small lab, "Box Lab", with six short tasks: count its parts, find the twins, cut it open, paint it, build the formula, and compare boxes. Each task has a goal, and when you finish one, a note tells you what it showed; after all six, "What we found out" puts the whole lesson on one card. Drag the cuboid or use the arrow keys to turn it, zoom with + and −, and press Move to slide it round its space. Options holds every setting (colours, labels, speed, help, motion and sound), and Full screen gives the lab the whole screen, which helps when a class watches together.

## See

A **cuboid** is a box shape, like a brick, a matchbox or a tiffin box. Every side is a flat rectangle, and every corner meets at a right angle. The textbook's box has length `l = 5 cm`, breadth `b = 3 cm`, and height `h = 2 cm`, with corners named A to H.

A cuboid has **6 faces**, **8 vertices** (corners) and **12 edges**. A **face** is one flat side, an **edge** is the straight boundary where two faces meet, and a **vertex** is the corner point where three edges meet. You can never see more than 3 faces at once, because the other 3 point away from you.

Faces opposite each other are **twins** of equal size. The top and bottom are both `l × b`, the front and back are both `h × l`, and the left and right are both `b × h`. Cutting 7 edges leaves 5 edges as folds and lays all 6 rectangles flat as a **net**, whose area is the box's **surface area**.

### Deriving Total Surface Area (TSA)

To find the **total surface area (TSA)** of all 6 faces, add the 3 twin pairs step by step:

1. **Picture the 3 pairs.** Pair up top and bottom (`l × b`), left and right (`b × h`), and front and back (`h × l`).
2. **Substitute the numbers.** For `l = 5 cm`, `b = 3 cm`, and `h = 2 cm`, the pairs give `2 × (5 × 3) = 30`, `2 × (3 × 2) = 12`, and `2 × (2 × 5) = 20` square centimetres.
3. **Write with symbols.** Adding all three pairs gives `2lb + 2bh + 2hl`.
4. **Factor out 2.** Pulling out the common `2` gives **TSA = `2(lb + bh + hl)`**. For the textbook's box, `TSA = 2(15 + 6 + 10) = 62 cm²`.

### Deriving Lateral Surface Area (LSA — 4 walls)

The **lateral surface area (LSA)** counts only the 4 side walls and leaves out the top and bottom faces. Imagine unrolling those 4 walls into one long strip of height `h`.

The strip's width equals the **perimeter** of the floor (`l + b + l + b = 2(l + b)`), and its height is `h`. Writing `2hl + 2bh` and factoring out `2h` gives **LSA = `2h(l + b)`**. For the `5 cm × 3 cm × 2 cm` box, `LSA = 2 × 2 × (5 + 3) = 32 cm²`.

### Open-top box (5 faces)

When a box has no top lid, you count 1 bottom base (`l × b`) plus the 4 side walls (`2h(l + b)`). That gives **Open-top Area = `lb + 2h(l + b)`**, which equals `15 + 32 = 47 cm²` for the textbook's box.

**Worked example.** Suppose a closed cardboard box measures `l = 40 cm`, `b = 25 cm`, and `h = 15 cm`. First find the three products: `lb = 40 × 25 = 1000`, `bh = 25 × 15 = 375`, and `hl = 15 × 40 = 600`. Adding them gives `1975`, so `TSA = 2 × 1975 = 3950 cm²`.

> [!analogy] Flattening a delivery box
> When a cardboard delivery box is flattened for recycling, the same cardboard that covered the outside now lies flat on the floor. Nothing was added or removed, so the flat cardboard's area equals the TSA, while the 4 side flaps alone match the LSA.

> [!mistake] Common wrong idea
> "To find TSA, add `lb + bh + hl`." That counts only 3 faces (one from each pair). Every cuboid has 6 faces, so you must multiply that sum by 2 to count the twin on the opposite side.

Continue with [[Volume of a Cuboid]], [[Diagonals of a Cuboid]], or [[Cuboid Applications and Nets]].

## Play

Test each idea in the interactive cuboid above before checking your answers below.

```kv-quiz
? Turn the box any way you like. What is the greatest number of faces you can see at once?
- 2
+ 3
- 4
> Why: Each face has a twin on the opposite side. When one face points towards you, its twin points away, so you see at most 1 face from each of the 3 pairs.

? A cuboid has l = 6 cm, b = 4 cm, and h = 3 cm. What is its Total Surface Area (TSA)?
- 54 cm²
- 72 cm²
+ 108 cm²
> Why: TSA = 2(lb + bh + hl) = 2(6×4 + 4×3 + 3×6) = 2(24 + 12 + 18) = 2 × 54 = 108 cm².

? If you unroll the 4 side walls of a cuboid into one flat rectangle, what are its width and height?
+ Width 2(l + b) and height h
- Width (l × b) and height h
- Width (l + b) and height 2h
> Why: Walking around all 4 walls covers one length, one breadth, another length, and another breadth, which is the perimeter 2(l + b). Multiplying by height h gives LSA = 2h(l + b).

? How many edges must be cut to lay a closed cuboid flat in one connected piece?
- 5
+ 7
- 12
> Why: A cuboid has 12 edges. Exactly 5 edges must remain as folds to hold all 6 faces together in one piece, leaving 12 − 5 = 7 cuts.

? A plastic storage bin has no lid and measures l = 5 cm, b = 3 cm, h = 2 cm. What is its outside surface area?
- 32 cm²
+ 47 cm²
- 62 cm²
> Why: An open-top bin has 1 floor face (5 × 3 = 15 cm²) plus 4 walls (2 × 2 × (5 + 3) = 32 cm²), giving 15 + 32 = 47 cm².
```

## Questions

A cuboid has 6 faces in 3 twin pairs, giving `TSA = 2(lb + bh + hl)`, `LSA = 2h(l + b)` for the 4 walls, and `lb + 2h(l + b)` when the top lid is open.

### Why are opposite faces of a cuboid always equal?

The top and bottom both span the full length and full breadth of the box, so both measure `l × b`. In the same way, front and back both span `h × l`, and left and right both span `b × h`.

### Why can't you see more than 3 faces at once?

Every face has a twin on the opposite side pointing in the opposite direction. From any viewpoint, at most one face from each of the 3 twin pairs can face towards you.

### Why does LSA simplify to 2h(l + b)?

The 4 side walls consist of two walls of area `h × l` and two walls of area `b × h`. Factoring out the common height `h` and `2` leaves `2h(l + b)`, which is the height multiplied by the base perimeter.

### When do we use lb + 2h(l + b) instead of TSA?

Whenever the top face is missing, such as an open cardboard box, an open water tank, or a room whose floor is not painted, only 5 faces are counted instead of 6.

### Why does cutting 7 edges keep the net in one piece?

A cuboid has 12 edges and 6 faces. To connect 6 faces without forming closed rings or breaking apart, you need `6 − 1 = 5` fold edges, which leaves `12 − 5 = 7` edges to cut.

### Does every net of the same cuboid have the same area?

Yes. Different 7-cut choices arrange the 6 faces into different flat shapes, but every valid net contains the exact same 6 rectangles, so the total area is always `2(lb + bh + hl)`.
