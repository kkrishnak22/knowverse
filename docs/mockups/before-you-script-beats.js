// The beats of the "Before you script" design mockup: one note sentence (or two) per beat, word for
// word from notes/servicenow/scripting/, with the key word the stage shows. Design mockup only.
window.BEATS = [
  { key: 'Why avoid scripts?', en: "Before we learn scripting, let's see how to avoid it. To understand why, you first need to know how ServiceNow changes over time." },
  { key: 'Instance = your own copy', en: 'Every company that uses ServiceNow has its own copy of it, called an <b>instance</b>.' },
  { key: 'A new version, twice a year', en: 'ServiceNow (the company) keeps improving the software, and twice a year it releases a new version, named after a city: Xanadu, Yokohama, Zurich and so on.' },
  { key: 'Upgrade', en: 'Moving your instance to the new version is called an <b>upgrade</b>. It is like your phone getting a new Android or iOS version. Companies have to upgrade about once a year to keep getting support.' },
  { key: 'A script may break', en: 'Most of the time, your scripts keep working. But if a script uses something ServiceNow changed or removed in the new version, it can break. Just like an old app that stops working after a phone update.' },
  { key: 'Edited = skipped', en: "ServiceNow comes with many scripts of its own. If you edited one of them, the upgrade leaves your copy as it is. That means you don't get ServiceNow's new fixes for it. Someone has to compare your copy with the new one by hand and decide what to keep." },
  { key: '500 scripts to test', en: 'Because of both points, after every upgrade someone must check that every script still does its job. Now imagine a company with 500 scripts. Someone has to test all 500 and fix the ones that broke. That can take weeks.' },
  { key: 'Menus stay safe', en: "Rules built from menus are much safer. ServiceNow built and tested those menus, so they keep working in the new version. ServiceNow's own docs say no-code and low-code logic is easier to debug (find and fix mistakes) and to upgrade." },
  { key: 'Big · maybe not needed', en: 'Scripts have two more problems. They get big: one small script becomes ten, then a hundred. And they may not be needed: ServiceNow keeps adding features, so something that needed a script a few years ago may be a menu option today.' },
  { key: 'No code → Low code → Code', en: "So ServiceNow's advice, in short: <b>no code first</b>, pick options from drop-down menus. <b>Low code next</b>, tools like Flow Designer, where you drag and connect boxes. <b>Code last</b>, a script only when the first two can't do the job." },
  { key: 'The Condition Builder', en: 'Here is the no-code way. An <b>incident</b> is a ticket that says something is broken. Each incident has <b>fields</b>, like Category. The <b>Condition Builder</b> is a row of three menus: a field, a check, and a value. Category, is, Hardware. Then set the Assignment group to Hardware. No code at all.' },
  { key: 'Your turn', en: '<b>Your turn.</b> Make every new Hardware incident go to the Hardware team. Pick the three menus.' },
];
