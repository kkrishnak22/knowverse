---
title: Mission 3 · Its language
type: subtopic
category: Python
parent: Chapter 1 · What is programming?
description: A computer only understands a programming language, with exact words and rules. Plain English does not work.
tags: [programming, rover, language, syntax]
order: 3
lesson: true
level: rover
mission: 3
status: draft
updated: 2026-11-26
---

## The idea

### 1 · You type the program

This time there are no buttons to drag. You type the program yourself. It starts with a message in plain English: *go to the flag*.

### 2 · The rover does not understand English

To us the message is perfectly clear. To the rover it means nothing. A computer only understands a **programming language**: a small set of words with exact spelling and rules.

### 3 · The rover's language

The rover's language has three commands: `forward()`, `left()` and `right()`. Each one has brackets and goes on its own line. `forward(3)` moves three squares.

### 4 · Exact means exact

One wrong letter, a missing bracket or a capital letter, and the computer stops with an error. It does not guess what you meant. Python and every other programming language work the same way.

### 5 · In a language a computer understands

This is the third part of the definition: programming is writing instructions, step by step, **in a language a computer understands**.

## In detail

### Why not just use English?

English is full of meanings that depend on who is speaking and what they can see. "Go to the flag" leaves out almost everything: which way, how far, around which rocks. People fill in the gaps without noticing. A computer cannot fill in anything. A programming language has no gaps: every command means exactly one thing.

### Rules of a language: syntax

The rules for how commands must be written are called **syntax**. In the rover's language:

| You write | The rover |
|---|---|
| `forward()` | drives one square |
| `forward(3)` | drives three squares |
| `Forward()` | stops: capital letter |
| `forward(` | stops: missing bracket |
| `go forward` | stops: not a command |

When the syntax is wrong, the rover tells you which line it could not understand. That message is your friend: it points at the exact place to fix.

### The same idea in Python

Python has syntax rules too. `print("hello")` works. `Print("hello")` gives an error, because Python is case-sensitive. See [[Your first program]].

## Words to know

- **Programming language**: a set of exact words and rules a computer understands, like Python.
- **Command**: one word of the language that does one thing.
- **Syntax**: the rules for how commands must be written.
- **Error**: the computer's message when it cannot understand a line.
