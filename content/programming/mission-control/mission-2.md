---
title: Mission 2 · Step by step
type: subtopic
category: Python
parent: Chapter 1 · What is programming?
description: A computer runs instructions one at a time, in exactly the order you wrote them. Change the order and you change the result.
tags: [programming, rover, order]
order: 2
lesson: true
level: rover
mission: 2
status: draft
updated: 2026-11-26
---

## The idea

### 1 · The right instructions, mixed up

In this mission the instructions are already chosen for you. They are the right ones. The only problem is their **order**.

### 2 · One at a time, from the top

A computer runs a program **step by step**: the first instruction, then the second, then the third, exactly in the order they are written. It never reorders them to "make more sense".

### 3 · Which way is the rover facing?

`forward()` means "forward from where you face now". So turning first and then driving goes somewhere completely different from driving first and then turning.

### 4 · Same steps, different result

The same instructions in a different order make a different program, with a different result. To get the order right, picture the rover moving through each step before you place it.

### 5 · Instructions, step by step

This is the second part of the definition: programming is writing **instructions, step by step**. The order is part of the program.

## In detail

### One command, two different results

Here are the same two commands in two different orders. Both start at the grey dot.

```kv-figure
name: order
first: forward() then right()
firstSub: ends here
second: right() then forward()
secondSub: ends somewhere else
caption: Two programs with the same commands. Only the order is different, and so is where the rover ends.
```

### Why the order matters so much

Each instruction changes the rover's **state**: where it stands and which way it faces. The next instruction starts from that new state. So every step depends on the steps before it. Move one instruction and every step after it starts from somewhere else.

This is true in every program. A recipe that says "pour the kettle" before "boil the kettle" gives you cold tea, even though every step is a correct step. You can try this in the tea game in [[What is a program?]].

### A good habit: trace it

Programmers check order by **tracing**: going through the program one line at a time and writing down what changes. For the rover, put your finger on its square and move it for each command. If your finger ends on the flag, the program works.

## Words to know

- **Step by step**: one instruction at a time, in order. Also called *sequence*.
- **State**: what is true right now, like where the rover is and which way it faces.
- **Trace**: to follow a program line by line to see what it does.
