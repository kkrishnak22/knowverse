---
title: Mission 4 · On its own
type: subtopic
category: Python
parent: Chapter 1 · What is programming?
description: Once a program runs, it runs without you. So the thinking happens first, and the computer carries it out.
tags: [programming, rover, planning]
order: 4
lesson: true
level: rover
mission: 4
status: draft
updated: 2026-11-26
---

## The idea

### 1 · Too far to steer

Mars is so far away that a radio signal takes many minutes to get there: between about 3 and 22 minutes, depending on where the two planets are. In this mission it is about 20. There is no way to steer the rover live.

### 2 · Once you transmit, it runs on its own

After you press **Transmit**, the program runs by itself. You cannot pause it, change it or stop it.

### 3 · The thinking happens first

So all the thinking has to happen before anything runs. Plan the whole route around the rocks, step by step.

### 4 · Run it in your head

Programmers do this all the time. They **run the program in their head** and predict where it will end up. Then the computer carries it out, without them.

### 5 · So it can solve a problem on its own

This completes the definition: **programming is writing instructions, step by step, in a language a computer understands, so it can solve a problem on its own.**

## In detail

### The radio link to Mars

```kv-figure
name: rover
earth: Earth · you, at Mission Control
signal: radio signal · about 20 minutes
signalNote: no live steering: the program travels as one message
rover: The rover
computer: Rover's computer · runs your program
wheels: Wheels · forward, left, right
caption: The whole program is sent at once. The rover's own computer carries it out.
```

Because the signal is so slow, the program travels as **one message**. By the time any picture comes back, the rover has already finished. If the plan was wrong, you only find out afterwards.

### Why "on its own" matters everywhere

Most programs run without anyone watching: a phone alarm at 6 in the morning, a game reacting in a split second, a website answering thousands of people at once. Nobody is there to correct them as they go. Whatever the programmer thought of in advance is all the program has.

### How real rovers do it

Real Mars rovers also get their plans from Earth as a batch of commands, then carry them out on their own. Newer rovers can also pick small parts of their path themselves, using programs written for that. Either way, people did the thinking first.

### Predict, then check

In this mission you predict where the rover will stop before it moves. That is the habit to keep: **predict first, then run, then compare**. When your prediction is wrong, you have found exactly what you did not understand yet.

## Words to know

- **Run on its own**: carry out a program without anyone controlling it.
- **Plan**: to work out all the steps before anything runs.
- **Predict**: to work out what a program will do before running it.
- **Bug**: a mistake in a program, a gap between what you meant and what you wrote.
