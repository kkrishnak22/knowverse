---
title: Mission 1 · Instructions
type: subtopic
category: Python
parent: Chapter 1 · What is programming?
description: A computer does nothing on its own. A program is a list of exact instructions that tells it what to do.
tags: [programming, rover, instructions]
order: 1
lesson: true
level: rover
mission: 1
status: draft
updated: 2026-11-26
---

## The idea

### 1 · The rover is a machine

The rover is like a computer on wheels. It is powerful, but on its own it does **nothing at all**. It cannot decide where to go. It waits to be told.

### 2 · It understands only a few instructions

The rover knows exactly three words: `forward()`, `left()` and `right()`. Each one is an **instruction**: one small action, done exactly the same way every time.

### 3 · Your program is the list

A **program** is a list of instructions, written down in order. There is nothing magic about it. When you press Run, the rover reads your list and does each instruction.

### 4 · It cannot see the goal

The rover does not know the flag is there. It cannot look around and find it. Every step that gets it to the flag has to come from you.

### 5 · Programming is writing instructions

This is the first part of what programming means: **programming is writing instructions**. The next missions add the rest of the sentence.

## In detail

### What happens inside when you press Run

Every computer, from a phone to the rover, works the same basic way. Your program is stored in **memory**. The **processor** reads it one instruction at a time and does exactly what each one says.

```kv-figure
name: computer
input: You · build the program
memory: Memory · the program waits here
reads: reads
processor: Processor · one instruction at a time
output: Wheels · the action
caption: The program waits in memory; the processor does it one line at a time.
```

The processor does not understand *why* you wrote a line. It only does it. If you tell the rover to drive forward three times when the flag is two squares away, it drives three squares. It does not stop and think "that seems wrong".

### Why the rover cannot just "go to the flag"

To you, "go to the flag" is obvious: you see the flag and the rocks, and you plan a path without noticing. The rover sees nothing and plans nothing. Someone has to break the big goal into small exact steps: forward, forward, turn right, forward. **That breaking down is the real work of programming.**

### The same idea in Python

In Python, a program is also a list of instructions run from the top:

```python
print("Boil water")
print("Add tea leaves")
print("Pour into a cup")
```

Each line is one instruction. The computer does line 1, then line 2, then line 3. See [[What is a program?]] for more.

## Words to know

- **Instruction**: one exact action the computer can do, like `forward()`.
- **Program**: a list of instructions, in order.
- **Processor**: the part of a computer that reads and does the instructions.
- **Memory**: where the program is kept while it runs.
