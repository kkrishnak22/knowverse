---
title: Before you script
type: topic
category: Scripting
parent: Scripting in ServiceNow
description: Why ServiceNow says "no code first", and how to build simple rules without code.
tags: [servicenow, scripting]
order: 1
status: draft
updated: 2026-12-09
---

```kv-film
before-you-script
look: chip
length: 4 min
```

## Description

Good ServiceNow developers avoid writing scripts whenever they can. The reason lies in how ServiceNow changes over time, so that is where we start.

**Every company has its own copy.** Each company that uses ServiceNow gets its own copy of it, called an **instance**. Each instance has its own web address. If Google had one, it could be `https://google.service-now.com`, and Zudio's could be `https://zudio.service-now.com`. You can get a free one too, from ServiceNow's developer site, with an address like `https://dev12345.service-now.com`. [[What is an instance]] explains it in full.

**Why does that matter here?** Everything a company builds in ServiceNow, every rule and every script, lives inside its instance. So when the instance changes, everything inside it changes with it.

**And the instance does change, twice a year.** ServiceNow, the company, keeps improving its software. Twice a year it releases a new version, and each version is named after a place, such as Xanadu, Yokohama, Zurich and Australia. Moving your instance to a new version is called an **upgrade**, and it is like your phone getting a new Android or iOS version.

**Why not just stay on the old version?** ServiceNow sends fixes, including fixes for security holes, only for its newest versions. When a version gets too old, it stops getting fixes, and ServiceNow plans the upgrade for you. So in practice every company upgrades about once a year, and every script inside the instance goes through that upgrade.

**What an upgrade does to your scripts.** Most of the time your scripts keep working, but not always.

- **Your script may stop working.** If it uses something that ServiceNow changed or removed in the new version, it can break, like an old app that stops working after a phone update.
- **Edited ServiceNow scripts are skipped.** ServiceNow comes with many scripts of its own. If you edited one of them, the upgrade leaves your copy as it is, so you don't get ServiceNow's new fixes for it. Someone then has to compare your copy with the new one by hand and decide what to keep.
- **Someone has to test.** Because of this, after every upgrade someone must check that every script still does its job.

Now imagine a company with 500 scripts. After every upgrade, someone has to test all 500 and fix the ones that broke, and that can take weeks.

**Configuration is much safer.** It means changing how ServiceNow works with the tools it already has, like filling in a form or choosing options, instead of writing code. ServiceNow builds and tests those tools, so they keep working in the new version. ServiceNow's own docs say that rules built with little or no code are easier to **debug** (find and fix mistakes) and easier to upgrade.

Scripts have two more problems.

- **They get big.** Over the years, one small script becomes ten, and then a hundred.
- **They may not be needed.** ServiceNow keeps adding features, so something that needed a script a few years ago may be a ready-made setting today.

That is why ServiceNow advises three steps, in this order.

1. **No code first.**{.go} Use configuration, which means the tools ServiceNow already has.
2. **Low code next.**{.wait} Use tools like Flow Designer (now inside Workflow Studio), where you build the steps by dragging and connecting boxes, with little or no code.
3. **Code last.**{.stop} Write a script only when the first two can't do the job.

For example, sending every new Hardware incident to the Hardware team needs no code at all. You set it up in a Business Rule by choosing a few options, and from then on ServiceNow does it by itself.

## Subtopics

- [[Avoid scripting with the Condition Builder]]
- [[What is platform scripting]]

## Questions

Upgrades are hard on scripts and easy on configuration, so try **no code first, then low code, and code last**.

### Why do ServiceNow developers avoid scripts when they can? [interview]

Every script must be tested, and sometimes fixed, after each upgrade. Configuration is kept working by ServiceNow, and it is easier to read and to debug.

### What is the difference between configuration and customization in ServiceNow? [interview]

Configuration changes how ServiceNow works by using the tools it already has, like forms and options, without changing its code, and ServiceNow keeps it working through upgrades. Customization means changing ServiceNow's code or adding your own, and you have to test and look after it yourself. ServiceNow advises configuration first.

### What is an instance?

An instance is a company's own copy of ServiceNow, with its own web address, like `https://companyname.service-now.com`.

### How often does ServiceNow release a new version?

ServiceNow releases a new version twice a year, and each one is named after a place, such as Zurich or Australia. Only the newest versions get fixes, so most companies upgrade about once a year.

### What happens to a ServiceNow script you edited, when the instance upgrades?

The upgrade skips it, so your copy stays as it is and misses ServiceNow's new fixes. Someone compares the two by hand and decides whether to keep yours, merge the two, or go back to ServiceNow's.

### What does ServiceNow advise, in order?

1. First, try configuration, which uses the tools ServiceNow already has and needs no code.
2. If that can't do it, try low code, with tools like Flow Designer (now inside Workflow Studio).
3. Write code only when the first two can't do the job.
