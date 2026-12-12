---
title: Condition Builder tho scripting avoid cheyandi
description: Simple rules ki Condition Builder vaadandi, complex vaatiki matrame scripts raayandi.
---

```kv-film
before-you-script
look: chip
from: 13
length: 0:30
```

Edaina code raase mundu, "ee pani configuration tho avutunda?" ani okasari aalochinchandi.

## See

**Condition Builder** oka configuration tool. Code type cheyakunda, oka field, oka check, oka value select chesi condition build chestaru, udaharanaki `Category` · `is` · `Hardware`. Condition set chese prati chota ServiceNow Condition Builder ni chupistundi.

Ippudu *"kotta incident Category Hardware ayite, aa incident ni Hardware team ki pampu"* ane rule ni udaharana ga teesukundam.

**No-code way.** Oka Business Rule lo rendu tabs fill chestaru, script emi raayaru.

| Tab | Meeru select chesedi |
|---|---|
| When to run | `Insert` tick cheyandi, appudu rule kotta records ki run avtundi. Filter condition ni `Category` · `is` · `Hardware` ga set cheyandi. |
| Actions | Field value `Assignment group` · `To` · `Hardware` ga set cheyandi. |

**Script way.** Ade rule ni Advanced tab lo script ga raaste, idi ila untundi.

```javascript
// Condition
current.category == 'hardware'

// Script: runs just before the incident is saved,
// so the new team is saved together with it
current.setValue('assignment_group', 'a1b2c3...'); // the Hardware team's sys_id
```

Rendu ade pani chestayi, mari no-code way ne enduku select cheyali?

- **Evaraina chadavochu.** Condition "Category is Hardware" ani plain words laaga kanipistundi. Script ni chadavadaniki maatram JavaScript telisina vallu kaavali.
- **Typos undavu.** List nunchi select chestaru, kabatti edi tappuga spell avvadu. Script lo okka letter tappu ayina, rule silent ga pani cheyadam aapeyochu.
- **Hidden ids undavu.** Condition Builder lo group ni peru chusi select chestaru. Script ki maatram group **sys_id** kaavali. sys_id ante meeru vetiki teesukovalsina oka pedda hidden id.
- **Upgrades tarvata easy.** ServiceNow kotta version ki maarinappudu, tana configuration tools ni pani chesela chusukuntundi. Script ni maatram prati upgrade tarvata meere test cheyyali. Enduko [[Before you script]] lo chudochu.

> [!analogy]
> Condition Builder oka TV remote laantidi, script ante TV open chesi wires maarchadam laantidi. Channel maarchadaniki remote vaadataru, remote lo meeku kaavalsina button lekapote matrame TV open chestaru.

> [!mistake]
> Real developers eppudu scripts raastaru ani chala mandi anukuntaru. ServiceNow lo nijam deeniki ulta. Builder tho pani avutunte manchi developers builder ne vaadataru. Builder cheyyaleni pani ki matrame script raastaru.

## Explain

> [!interview]
> "ServiceNow lo script eppudu raastaru?" — "Configuration tho kudarakapote matrame script raastanu. Condition true ayinappudu oka field set cheyadam lanti simple rule ki, Business Rule lo Condition Builder, Set field values vaadatanu. Builder tho cheppaleni logic ki matrame script raastanu, udaharanaki vere records chudali anna, calculations cheyyali anna."

Tarvata *"Scripts enduku avoid cheyali?"* ani adagochu. Code takkuva unte bugs takkuva, rules ni evaraina chadavagalaru, instance upgrade ayinappudu surprises kuda takkuva ani cheppochu.

## Questions

Simple rule ki, script raayakunda Condition Builder lo condition build cheyyandi.

### Condition Builder ante enti?

Condition Builder ante code lekunda condition build chese configuration tool. Andulo oka field, oka check, oka value select chestaru, `Category` · `is` · `Hardware` laaga.

### Business Rule ante enti?

Business Rule ante oka record save ayinappudu tanantata run ayye rule. Record delete ayinappudu kuda Business Rule run avvochu.

### Record ki field ki teda enti?

Record ante save chesina oka item, oka incident laaga. Field ante aa record form lo oka box, `Category` laaga.

### Simple rule ki script badulu Condition Builder enduku vaadali?

Condition Builder rule ni evaraina chadavagalaru. List nunchi select chestaru kabatti typos undavu. Upgrades tarvata kuda ServiceNow tana configuration tools ni pani chesela chusukuntundi. Script ki maatram JavaScript telisina vaallu kaavali, prati upgrade tarvata aa script ni test cheyyali.

### ServiceNow lo script eppudu raastaru? [interview]

Configuration tho kudarakapote matrame script raastanu. Oka condition true ayinappudu oka field set cheyadam laanti simple rule ki, Condition Builder tho Business Rule vaadatanu. Builder tho cheppaleni logic ki matrame script raastanu, udaharanaki vere records chudali anna, calculations cheyyali anna.
