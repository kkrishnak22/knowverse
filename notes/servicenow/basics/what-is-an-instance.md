---
title: What is an instance
type: topic
category: Basics
parent: ServiceNow basics
description: An instance is ServiceNow running for one company alone, with its own data, settings and web address.
tags: [servicenow, basics, instance]
order: 1
status: draft
updated: 2026-12-09
---

```kv-film
what-is-an-instance
look: chip
length: 4 min
```

## Description

**ServiceNow is a website that companies use for their work.** You open it in a web browser, the same way you open Zomato, Amazon or Flipkart, but it is for the things you need at work. Employees open it to ask for a new laptop or phone, to report a broken laptop, or to keep track of their work. A report like this is called a **ticket**, and someone from the IT team picks it up and fixes it. ServiceNow, the company, runs this software on its own computers, so the companies that use it don't install anything.

**Think of a game friends play online.** Lakhs of people have the same game, but each group of friends plays in its own private world, kept separate on the game company's computers.

**An instance is ServiceNow running for one company alone.** When a company starts using ServiceNow, ServiceNow sets up one running copy of the software just for that company. That copy is called an **instance**. It holds the company's own data, like its employees, its tickets and its rules, and its own settings.

**Nothing in an instance is shared with other companies.** Each instance keeps its data in its own **database**, the place where all of its records are stored. ServiceNow's own papers say that a company with four instances has four completely separate databases. So if two companies, Acme and Globex, both used ServiceNow, Acme's tickets could never show up in Globex's instance, and work done on Globex's instance would not affect Acme's.

**Each instance has its own web address.** You open an instance in a browser, usually at an address made from its name, like `https://acme.service-now.com`. The name before `.service-now.com` tells you which instance you are in.

**Most companies have more than one instance.** They want to try a change safely before real people see it, so they keep separate instances for each stage. A common set has three.

1. **Development**{.wait} is where developers build something new.
2. **Test**{.wait} is where the new thing is checked.
3. **Production**{.go} is the real instance that employees use every day.

A change goes from development to test, and only then to production. That way a mistake is caught before it reaches the people who depend on ServiceNow for their work.

**You can get an instance too.** ServiceNow gives a free one, called a **personal developer instance**, to anyone who joins its developer program on its developer site. Each member can have one, and it is the instance you will practise on.

**Why this matters for everything else.** Everything a company builds in ServiceNow, every rule, every form and every script, lives inside one of its instances. When ServiceNow brings out a new version, each instance is upgraded on its own, and everything inside it goes through that upgrade. The next topic, [[Before you script]], shows why that matters so much for scripts.

## Questions

An instance is ServiceNow running for one company alone, with its own data, settings and web address, and most companies keep several of them, for development, test and production.

### What is a ServiceNow instance? [interview]

An instance is one running copy of ServiceNow set up for a single company. It has the company's own data, its own settings and its own web address, like `https://companyname.service-now.com`.

### Is an instance shared with other companies? [interview]

No. Each instance has its own database, so one company's data is kept apart from every other company's, and work on one instance does not affect another.

### Why do companies have more than one instance? [interview]

They build changes in a development instance, check them in a test instance, and only then move them to production, the instance employees use every day. That way mistakes are caught before they reach real users.

### How can you get an instance to practise on?

Join ServiceNow's developer program on its developer site and ask for a personal developer instance. It is free, and each member can have one.
