---
title: 3D Mensuration Chalkboard
type: subtopic
category: CBSE Class 8 Maths
parent: Chapter 9 · Mensuration
description: Rotate 3D solids, unfold them into 2D nets, and test TSA and Volume predictions.
tags: [cbse, class-8, mensuration, 3d, net]
order: 3
status: published
updated: 2026-12-13
---

```kv-mensuration
cuboid
```

Drag the **Unfold Net** slider from `0%` to `100%` to flatten the 3D solid into its 2D faces! Toggle **Chalkboard** for classroom smartboard mode, or **Predict Mode** to test yourself before seeing the answer.

## See

**Total Surface Area (TSA)** is simply the area of the **2D net** when you unfold the box or cylinder flat onto a table.

- **Cuboid**: Unfolding reveals 3 pairs of rectangles → `2(lb + bh + hl)`.
- **Cube**: All 6 faces are identical squares → `6a²`.
- **Cylinder**: Unrolling the curved wall gives a rectangle of width `2πr` and height `h` → CSA `= 2πrh`, plus two circular lids `2πr²`.

> [!analogy] Gift Wrapping vs. Filling Water
> **Surface Area** is how much wrapping paper covers the outside (measured in `cm²`). **Volume** is how much water fits inside (measured in `cm³`).

> [!mistake] Common wrong idea
> "Doubling the side of a cube doubles its volume." Try setting Cube side `a = 2` (Volume = `8 cm³`), then `a = 4` (Volume = `64 cm³`) — volume increases **8×** (`2³`)!

```kv-quiz
? A cube has side 5 cm. What is its Total Surface Area (TSA)?
- 100 cm²
- 125 cm²
+ 150 cm²
> Why: A cube has 6 square faces, each 5 × 5 = 25 cm², so TSA = 6 × 25 = 150 cm².

? If you unroll the curved surface of a cylinder of radius r and height h, what 2D shape do you get?
+ A rectangle of width 2πr and height h
- A triangle of base 2πr and height h
- A circle of radius r + h
> Why: The circumference 2πr becomes the rectangle's width, and h is its height, giving CSA = 2πrh.
```
