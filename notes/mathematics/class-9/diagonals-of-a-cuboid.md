---
title: Diagonals of a Cuboid
type: subtopic
category: Class 9 Maths
parent: Chapter 10 · Surface Areas and Volumes
description: Use a 2-stage Pythagoras proof inside a translucent cuboid to derive face diagonals and the space diagonal √(l² + b² + h²).
tags: [class-9, mensuration, diagonal, pythagoras, cuboid]
order: 3
status: draft
updated: 2026-12-15
---

```kv-cuboid-diagonal
```

Drag the translucent cuboid to look inside, toggle X-ray walls, step through the 2-stage proof, and test which rod lengths fit inside the box.

## See

A cuboid has two kinds of diagonals. A **face diagonal** cuts across one flat rectangular face, while a **space diagonal** passes straight through the inside of the box from one corner to the opposite corner.

### Stage 1: Base face diagonal (Right triangle ABF)

Look at the floor `ABFE` of a cuboid with `l = 4 cm`, `b = 3 cm`, and `h = 12 cm`. Segment `AF` is the **hypotenuse** of the **right triangle** `ABF`, where corner `B` is `90°`:

1. **Picture the triangle.** Triangle `ABF` lies flat on the floor with legs `AB = l` and `BF = b`.
2. **Substitute the numbers.** `AF² = AB² + BF² = 4² + 3² = 16 + 9 = 25`.
3. **Take the root.** `AF = √25 = 5 cm`.
4. **General face formulas.** Using the same Pythagoras rule on each rectangular face gives three face diagonals: **`√(l² + b²)`** on top and bottom, **`√(l² + h²)`** on front and back, and **`√(b² + h²)`** on left and right.

### Stage 2: Space diagonal (Right triangle AFG)

Now stand a vertical **right triangle** `AFG` inside the cuboid from floor diagonal `AF` up to corner `G`. Because edge `FG` rises straight up perpendicular to the floor, angle `∠AFG` is `90°`:

1. **Picture the upright triangle.** Its base is `AF = √(l² + b²)` and its vertical leg is `FG = h`.
2. **Substitute the numbers.** `AG² = AF² + FG² = 25 + 12² = 25 + 144 = 169`.
3. **Write with symbols.** Replacing `AF²` with `l² + b²` gives `AG² = l² + b² + h²`.
4. **Factor into the formula.** Taking the root gives the **space diagonal** formula: **`D = √(l² + b² + h²)`**. Here, `AG = √169 = 13 cm`.

### Longest rod that fits inside a box

Since `l² + b² + h²` is greater than any two-term sum, the space diagonal `D` is strictly longer than every edge and every face diagonal. Any straight rigid rod fits inside the box only when its length is at most `√(l² + b² + h²)`.

**Worked example.** Find the longest bamboo stick that fits inside a `12 cm × 9 cm × 8 cm` pencil box. First compute `12² + 9² + 8² = 144 + 81 + 64 = 289`. Since `√289 = 17`, the longest stick that fits is `17 cm`.

> [!analogy] Stretching a cord corner to corner
> Imagine tying a tight cord from the front-bottom-left corner of a room to the back-top-right corner of the ceiling. First a shadow runs diagonally across the floor (`√(l² + b²)`), and then the cord climbs vertically up the wall height `h`, forming a second right triangle in mid-air.

> [!mistake] Common wrong idea
> "The space diagonal of a cuboid is `l + b + h`." Walking along `l`, then `b`, then `h` takes a bent 3-edge path around the walls (`4 + 3 + 12 = 19 cm`), whereas the straight diagonal cuts through empty space (`13 cm`).

Revisit [[Surface Area of a Cuboid]] or [[Volume of a Cuboid]], or continue to [[Cuboid Applications and Nets]].

## Play

Test the triangles and rod lengths in the interactive cuboid above before checking your answers below.

```kv-quiz
? A pencil box measures 4 cm by 3 cm by 12 cm. What is the length of its floor diagonal AF?
- 7 cm
+ 5 cm
- 13 cm
> Why: On the floor, AF = √(4² + 3²) = √(16 + 9) = √25 = 5 cm.

? For the same 4 cm × 3 cm × 12 cm box, what is the longest straight pencil that can fit inside?
+ 13 cm
- 17 cm
- 19 cm
> Why: The space diagonal is D = √(4² + 3² + 12²) = √(16 + 9 + 144) = √169 = 13 cm.

? Why is angle ∠AFG equal to 90° inside the cuboid?
- Because AF and FG are both face diagonals
+ Because edge FG is vertical and perpendicular to every segment on the flat floor, including AF
- Because every corner of a triangle is 90°
> Why: Every vertical edge of a cuboid stands perpendicular to the floor plane, so FG meets floor diagonal AF at a right angle.

? A room is 6 m long, 6 m wide, and 3 m high. What is the length of the longest straight pole that fits inside?
- 15 m
+ 9 m
- 12 m
> Why: Space diagonal D = √(6² + 6² + 3²) = √(36 + 36 + 9) = √81 = 9 m.
```

## Questions

Applying the Pythagoras rule twice — once across the floor (`√(l² + b²)`) and once vertically (`√(d_base² + h²)`) — gives the space diagonal `D = √(l² + b² + h²)`.

### How is a face diagonal different from a space diagonal?

A face diagonal stays flat on one outer rectangular face and uses two dimensions, such as `√(l² + b²)`. A space diagonal passes through the hollow interior between opposite corners and uses all three dimensions: `√(l² + b² + h²)`.

### Why do we apply Pythagoras twice to find the space diagonal?

First, the floor right triangle finds the floor diagonal `d_base` from `l` and `b`. Second, that floor diagonal becomes the horizontal base of an upright right triangle with height `h`, whose hypotenuse is the space diagonal.

### How many face diagonals and space diagonals does a cuboid have?

A cuboid has 6 faces with 2 diagonals on each face, giving 12 face diagonals in total. It has 8 corners paired into 4 opposite pairs, giving 4 equal space diagonals passing through the centre.

### Can a rod longer than every edge still fit inside a cuboid?

Yes. For example, in a `4 cm × 3 cm × 12 cm` box, the longest edge is `12 cm`, yet a `13 cm` rod fits diagonally from one corner to the opposite corner.
