---
title: What is platform scripting
type: subtopic
category: Scripting
parent: Before you script
description: How ServiceNow is customized with JavaScript, Mozilla Rhino, and ECMAScript standards.
tags: [servicenow, scripting, javascript, rhino, ecmascript]
order: 2
status: draft
updated: 2026-12-11
---

ServiceNow can be changed in two ways: **configuration** (no-code and low-code tools like the Condition Builder and Flow Designer) and **customization** (custom code and **Platform Scripting** with JavaScript).

## Description

When making changes to a ServiceNow instance, use **configuration** tools like the Condition Builder and Flow Designer whenever possible for simple conditions and actions. Use **Platform Scripting** with **JavaScript** only when the logic is too complex for those tools.

**JavaScript** is the most widely used scripting language on the web. It is object-oriented, runs in a browser, and does not need a license. In ServiceNow, JavaScript is used on both the client side (in the user's browser) and the server side (on the platform).

**Mozilla Rhino** is an open-source implementation of JavaScript written in Java. It is designed to be embedded into Java applications so they can run JavaScript. Because ServiceNow's backend runs on Java (the JVM), ServiceNow uses Mozilla Rhino as its **server-side JavaScript engine**.

**ECMA** is the standards organization that defines the official rules for JavaScript—called **ECMAScript**—so the language works consistently everywhere. ServiceNow's JavaScript engine supports both **ECMAScript 5 (ES5)** and **ECMAScript 2021 (ES12)**.

## Questions

Use configuration first because it is upgrade-safe; use JavaScript (run by the browser on the client side and Mozilla Rhino on the server side) only when configuration cannot do the job.

### How can you customize a ServiceNow instance? [interview]

It can be changed in two ways: through **configuration**—using built-in no-code/low-code tools like the Condition Builder and Flow Designer—and through **customization**—writing custom code or scripting with JavaScript when the logic is too complex. ServiceNow officially calls no-code/low-code tools configuration and custom code/changes customization, and recommends configuration first because it's upgrade-safe.

### What is JavaScript? [interview]

JavaScript is the most common scripting language on the web. It's object-oriented, runs in a browser, and doesn't need a license—and in ServiceNow, it's the language we use to write scripts.

### What is Mozilla Rhino? [interview]

Mozilla Rhino is an open-source version of JavaScript written in Java. It's built to sit inside Java applications so they can run JavaScript—and since ServiceNow's server runs on Java, ServiceNow uses Rhino to run our server-side scripts.

### Will running JavaScript need a license? [interview]

No, JavaScript doesn't need a license, and Mozilla Rhino is open-source. You only need a license for ServiceNow itself, not for running JavaScript.

### What is a JavaScript engine? [interview]

A JavaScript engine is the program that reads and runs your JavaScript code. On the client side, your browser's own engine runs it; on the server side in ServiceNow, Mozilla Rhino is the engine that runs it.

### What is ECMA? [interview]

ECMA is the standards organization that makes the official rules for JavaScript—called ECMAScript—so it works the same way everywhere. In ServiceNow, the JavaScript engine supports ECMAScript 5 and ECMAScript 2021.

### Where does Mozilla Rhino run—client-side or server-side? [interview]

Mozilla Rhino only runs on the **server side** (Business Rules, Script Includes, Scheduled Jobs). **Client-side** scripts (Client Scripts, UI Policies) run in the user's browser using the browser's own JavaScript engine.

### What is the difference between ECMAScript 5 and ECMAScript 2021 in ServiceNow? [interview]

Older and global scripts default to **ECMAScript 5 (ES5)**, which only supports older syntax like `var`. Starting with the Tokyo release, **ECMAScript 2021 (ES12)** can be enabled per scoped application (via the **JavaScript Mode** field on `sys_app`) or per script record, letting you use `let`, `const`, arrow functions, and template literals—which ServiceNow transpiles down so Rhino can run them.

### When should you NOT script in ServiceNow? [interview]

Follow **no code first** (Condition Builder), **low code next** (Flow Designer), and **code last**—because every script has to be tested and maintained after every ServiceNow upgrade.
