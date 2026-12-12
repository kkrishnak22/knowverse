---
title: Script raase mundu
description: ServiceNow "no code first" ani enduku antundi, code lekunda simple rules ela build cheyali.
---

```kv-film
before-you-script
look: chip
length: 4 min
```

## Description

Manchi ServiceNow developers veelainantha varaku scripts raayaru. Enduku ante, ServiceNow time tho paatu maarutu untundi. Anduke mundu ServiceNow ela maarutundo chuddam.

**Prati company ki sonta copy untundi.** ServiceNow vaade prati company ki oka sonta copy vastundi. Aa copy ni **instance** antaru. Prati instance ki sonta web address untundi. Google ki instance unte, aa address `https://google.service-now.com` avvochu. Zudio instance address `https://zudio.service-now.com` avvochu. Meeku kuda ServiceNow developer site nunchi free ga oka instance dorukutundi, aa instance address `https://dev12345.service-now.com` laaga untundi. Instance gurinchi [[What is an instance]] topic poorthiga explain chestundi.

**Idi ikkada enduku mukhyam?** Oka company ServiceNow lo build chesedi antha, prati rule, prati script, aa company instance lone untundi. Kabatti instance maarite, andulo unnavanni kuda instance tho paatu maarutayi.

**Instance nijanga samvatsaraniki rendu saarlu maarutundi.** ServiceNow company tana software ni improve chestune untundi. Samvatsaraniki rendu saarlu oka kotta version release chestundi. Prati version ki Xanadu, Yokohama, Zurich, Australia laanti oka place peru pedataru. Mee instance ni kotta version ki maarchadanni **upgrade** antaru. Mee phone ki kotta Android leda iOS version vachinatte idi kuda.

**Paata version lone undipovachu kada?** Security holes fixes tho saha, ServiceNow tana fixes anni kotta versions ki matrame pamputundi. Oka version mari paatadi ayite aa version ki fixes raavadam aagipotundi, appudu ServiceNow ye meeku upgrade plan chestundi. Anduke nijaniki prati company samvatsaraniki okasari upgrade chestundi. Aa upgrade instance lo unna prati script ni touch chestundi.

**Upgrade valla mee scripts ki em avutundi?** Chala saarlu mee scripts maamoolu ga pani chestune untayi, kaani anni saarlu kaadu.

- **Mee script pani cheyadam aapeyochu.** Mee script vaade oka ServiceNow bhaagaanni kotta version lo ServiceNow maarchite leda teesesthe, mee script break avvochu, phone update tarvata paata app pani cheyakapoyinattu.
- **Edit chesina ServiceNow scripts skip avtayi.** ServiceNow lo mundu nunche chala scripts untayi. Meeru vaatilo okati edit chesi unte, upgrade mee copy ni alaane vadilestundi, kabatti aa script ki ServiceNow pampe kotta fixes meeku raavu. Tarvata evaro okaru mee copy ni ServiceNow kotta copy tho chetho compare chesi, edi unchalo decide cheyali.
- **Evaro okaru test cheyali.** Anduke prati upgrade tarvata, prati script inka sariga pani chestondo evaro okaru check cheyali.

Ippudu 500 scripts unna oka company ni imagine cheyandi. Prati upgrade tarvata evaro okaru aa 500 ni test chesi, break ayinavi fix cheyyali. Ee pani antha cheyyadaniki weeks pattochu.

**Configuration chala safe.** Configuration ante code raayakunda, ServiceNow lo already unna tools tho ServiceNow pani chese teeru maarchadam. Udaharanaki oka form fill cheyyadam, leka options select cheyyadam. Aa tools ni ServiceNow ye build chesi test chestundi, kabatti avi kotta version lo kuda pani chestayi. ServiceNow docs ye ee maata cheptayi: takkuva code tho leka asalu code lekunda build chesina rules ni **debug** cheyyadam (ante tappulu vetiki fix cheyyadam), upgrade cheyyadam easy.

Scripts ki inka rendu problems unnayi.

- **Avi pedda avtayi.** Years gadiche koddi, oka chinna script padi scripts avutundi, tarvata vanda scripts avutayi.
- **Avasaram undakapovochu.** ServiceNow kotta features add chestune untundi, kabatti konni years kritam script kaavalsina pani ivvala oka ready-made setting avvochu.

Anduke ServiceNow ee moodu steps ni ee order lo follow avvamani cheptundi.

1. **Modata no code.**{.go} Configuration vaadandi, ante ServiceNow lo already unna tools.
2. **Tarvata low code.**{.wait} Flow Designer (ippudu Workflow Studio lo undi) lanti tools vaadandi. Ee tools lo code takkuva ga raastaru, leka asalu raayaru: boxes ni drag chesi connect chestu steps build chestaru.
3. **Chivaraga code.**{.stop} Modati rendu cheyalekapote matrame script raayandi.

Udaharanaki, prati kotta Hardware incident ni Hardware team ki pampadaniki asalu code avasaram ledu. Oka Business Rule lo konni options select chesi set chestaru, appati nunchi ServiceNow ade aa pani chestundi.

## Subtopics

- [[Avoid scripting with the Condition Builder]]

## Questions

Upgrades scripts ni kashtapedatayi, configuration ni kaadu. Anduke **modata no code, tarvata low code, chivaraga code** try cheyyandi.

### ServiceNow developers veelainantha varaku scripts ni enduku avoid chestaru? [interview]

Prati upgrade tarvata prati script ni test cheyali, konnisarlu fix cheyali. Configuration ni maatram ServiceNow ye pani chesela chusukuntundi. Configuration ni chadavadam, debug cheyyadam kuda easy.

### ServiceNow lo configuration ki customization ki teda enti? [interview]

Configuration ante ServiceNow code ni maarchakunda, ServiceNow lo already unna forms, options laanti tools tho ServiceNow pani chese vidhanam maarchadam. Upgrades tarvata kuda configuration pani chesela ServiceNow ye chusukuntundi. Customization ante ServiceNow code ni maarchadam leka mee sonta code add cheyadam, aa code ni meere test chesi chusukovali. ServiceNow modata configuration ne try cheyyamani cheptundi.

### Instance ante enti?

Instance ante oka company ki vache sonta ServiceNow copy. Aa copy ki `https://companyname.service-now.com` laanti sonta web address untundi.

### ServiceNow kotta version entha tarachuga release chestundi?

ServiceNow samvatsaraniki rendu saarlu kotta version release chestundi, prati version ki Zurich, Australia laanti oka place peru untundi. Kotta versions ki matrame fixes vastayi, anduke chala companies samvatsaraniki oka saari upgrade chestayi.

### Instance upgrade ayinappudu, meeru edit chesina ServiceNow script ki em avutundi?

Upgrade aa script ni skip chestundi. Kabatti mee copy alage untundi, ServiceNow pampe kotta fixes aa script ki raavu. Tarvata evaro okaru rendu copies ni chetto compare chesi, mee copy unchala, rendu kalapala, leka ServiceNow kotta copy ki maarala ani decide chestaru.

### ServiceNow ye order lo try cheyyamani cheptundi?

1. Modata configuration try cheyyandi. Configuration ServiceNow lo already unna tools ne vaadutundi, code avasaram ledu.
2. Configuration tho kudarakapote, Flow Designer (ippudu Workflow Studio lo undi) lanti tools tho low code try cheyyandi.
3. Modati rendu cheyyalekapote matrame code raayandi.
