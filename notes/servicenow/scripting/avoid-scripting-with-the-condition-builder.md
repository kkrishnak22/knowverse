---
title: Avoid scripting with the Condition Builder
type: subtopic
category: Scripting
parent: Before you script
description: Use the Condition Builder for simple rules, and keep scripts for complex ones.
tags: [servicenow, scripting, condition-builder, business-rule]
order: 1
status: draft
updated: 2026-12-09
---

```kv-film
before-you-script
look: chip
from: 13
length: 0:30
```

Before you write any code, ask yourself whether configuration can do the job instead.

## See

The **Condition Builder** is a configuration tool. You build a condition by choosing a field, a check and a value, for example `Category` · `is` · `Hardware`, instead of typing code. ServiceNow shows the Condition Builder wherever you set a condition.

As an example, take the rule *"when a new incident's Category is Hardware, send it to the Hardware team."*

**The no-code way.** In a Business Rule, you fill in two tabs and write no script.

| Tab | What you choose |
|---|---|
| When to run | Tick `Insert`, so the rule runs for new records, and set the filter condition to `Category` · `is` · `Hardware`. |
| Actions | Set the field value `Assignment group` · `To` · `Hardware`. |

**The script way.** Written as a script on the Advanced tab, the same rule looks like this.

```javascript
// Condition
current.category == 'hardware'

// Script: runs just before the incident is saved,
// so the new team is saved together with it
current.setValue('assignment_group', 'a1b2c3...'); // the Hardware team's sys_id
```

Both do the same job, so why pick the no-code way?

- **Anyone can read it.** It reads like plain words, "Category is Hardware", while the script needs someone who knows JavaScript.
- **No typos.** You pick from a list, so nothing can be misspelled. In a script, one wrong letter can make the rule quietly stop working.
- **No hidden ids.** In the Condition Builder you pick the group by its name. The script needs the group's **sys_id**, a long hidden id that you have to look up.
- **Easier after upgrades.** When ServiceNow moves to a new version, it keeps its own configuration tools working. A script is yours to test after every upgrade, and [[Before you script]] explains why.

> [!analogy]
> The Condition Builder is like a TV remote, and a script is like opening the TV and rewiring it. You use the remote to change the channel, and you open the TV only when the remote has no button for what you need.

> [!mistake]
> Many people think real developers always write scripts. In ServiceNow it is the other way round, because a good developer uses the builder whenever it can do the job and writes scripts only for what it cannot.

## Explain

> [!interview]
> "When would you write a script in ServiceNow?" — "I write a script only when configuration can't do it. For a simple rule, like setting a field when a condition is true, I use the Condition Builder and Set field values in a Business Rule. I write a script only for logic the builder can't express, such as looking up other records or doing calculations."

They may then ask, *"Why avoid scripts?"* You can answer that less code means fewer bugs, rules that anyone can read, and fewer surprises when the instance is upgraded.

## Questions

For a simple rule, build the condition in the Condition Builder instead of writing a script.

### What is the Condition Builder?

The Condition Builder is a configuration tool for building a condition without code. You choose a field, a check and a value, like `Category` · `is` · `Hardware`.

### What is a Business Rule?

A Business Rule is a rule that runs by itself when a record is saved, and it can also run when a record is deleted.

### What is the difference between a record and a field?

A record is one saved item, like one incident. A field is one box on that record's form, like `Category`.

### Why use the Condition Builder instead of a script for a simple rule?

Anyone can read it, you pick from lists so nothing is misspelled, and ServiceNow keeps its configuration tools working after upgrades. A script needs someone who knows JavaScript, and it must be tested after every upgrade.

### When would you write a script in ServiceNow? [interview]

I write a script only when configuration can't do it. For a simple rule, like setting a field when a condition is true, I use a Business Rule with the Condition Builder. I write a script for logic the builder can't express, like looking up other records or doing calculations.
