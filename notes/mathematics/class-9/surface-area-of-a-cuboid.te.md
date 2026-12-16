---
title: Cuboid Surface Area
description: Cuboid faces lekka petti, twin pairs pattukuni, box ni net ga open chesi TSA, LSA, mariyu open-top formulas ni step by step derive cheyyandi.
---

```kv-film
surface-area-of-a-cuboid
look: chip
length: 0:30
```

```kv-cuboid-surface
```

Kinda unna box oka chinna lab, "Box Lab". Andulo aaru chinna tasks unnayi: parts lekka pettadam, twins ni pattukovadam, cut chesi open cheyyadam, paint veyyadam, formula tayaru cheyyadam, boxes ni compare cheyyadam. Prati task ki oka goal undi, task ayipogane aa task em chupinchindo oka note chebutundi; aaru ayyaka "Manam em kanukkunnam" card motham lesson ni okka chota chupistundi. Box ni drag chesi leda arrow keys tho tippandi, + leda − tho zoom cheyyandi, Move press chesi box ni jarapandi. Options lo prati setting undi (colours, labels, speed, help, motion, sound), Full screen tho lab screen antha nindutundi, class antha kalisi chuse appudu idi upayogapadutundi.

## See

**Cuboid** ante itika, matchbox, tiffin box laanti box shape. Prati side oka flat rectangle, prati corner right angle lo kalustundi. Textbook box measurements length `l = 5 cm`, breadth `b = 3 cm`, height `h = 2 cm`, mariyu corners ki A nunchi H varaku perlu unnayi.

Cuboid ki **6 faces**, **8 vertices** (corners), mariyu **12 edges** untayi. **Face** ante okka flat side, **edge** ante rendu faces kalise straight border, mariyu **vertex** ante moodu edges kalise corner point. Okesari 3 faces kante ekkuva kanipinchavu, endukante migilina 3 faces avatali vaipu tirigi untayi.

Edureduruga unna faces samana size lo unde **twins**. Paina, kinda faces rendu `l × b`, mundu, venaka faces rendu `h × l`, mariyu edama, kudi faces rendu `b × h`. 7 edges ni cut chesi 5 edges ni folds ga unchithe, aaru rectangles flat ga **net** laaga paruchukuntayi, mariyu aa net area ne box **surface area**.

### Total Surface Area (TSA) formula derivation

Mottam 6 faces kalipina **total surface area (TSA)** ni 4 steps lo kanukkundam:

1. **Moodu twin pairs ni chudandi.** Paina-kinda (`l × b`), edama-kudi (`b × h`), mariyu mundu-venaka (`h × l`) pairs ga teesukondi.
2. **Numbers pettandi.** `l = 5 cm`, `b = 3 cm`, `h = 2 cm` tho, ee pairs `2 × (5 × 3) = 30`, `2 × (3 × 2) = 12`, `2 × (2 × 5) = 20` square centimetres istayi.
3. **Symbols lo rayandi.** Moodu pairs kalipithe `2lb + 2bh + 2hl` vastundi.
4. **2 ni common teeyandi.** Common ga unna `2` ni bayataki teesthe **TSA = `2(lb + bh + hl)`** vastundi. Textbook box ki `TSA = 2(15 + 6 + 10) = 62 cm²`.

### Lateral Surface Area (LSA — 4 walls) derivation

**Lateral surface area (LSA)** paina, kinda faces ni vadilesi kevalam 4 side walls ni maatrame lekka pedutundi. Aa 4 walls ni vippi okate podavaina rectangle ga parichinattu oohinchandi.

Ee rectangle width floor **perimeter** (`l + b + l + b = 2(l + b)`) ki samanam, height `h`. `2hl + 2bh` nunchi `2h` ni common teesthe **LSA = `2h(l + b)`** vastundi. `5 cm × 3 cm × 2 cm` box ki `LSA = 2 × 2 × (5 + 3) = 32 cm²`.

### Open-top box (5 faces)

Box ki paina lid lekapothe, 1 kinda base (`l × b`) mariyu 4 side walls (`2h(l + b)`) maatrame lekka pedatamu. Ante **Open-top Area = `lb + 2h(l + b)`**, textbook box ki idi `15 + 32 = 47 cm²` avutundi.

**Worked example.** Oka closed cardboard box measurements `l = 40 cm`, `b = 25 cm`, `h = 15 cm` anukundam. Modata moodu products lekka pettandi: `lb = 40 × 25 = 1000`, `bh = 25 × 15 = 375`, `hl = 15 × 40 = 600`. Veetini add cheste `1975`, kaabatti `TSA = 2 × 1975 = 3950 cm²`.

> [!analogy] Delivery box ni flat cheyyadam
> Cardboard delivery box ni recycling kosam flat chesinappudu, box bayata unna ade cardboard nela meeda flat ga padutundi. Edi kalapaledu, edi teeyaledu, kaabatti flat cardboard area TSA ki samanam, mariyu 4 side walls maatram LSA ki samanam.

> [!mistake] Common ga vache tappu idea
> "TSA kosam `lb + bh + hl` add cheste chaalu." Ala cheste prati pair nunchi okka face maatrame (mottam 3 faces) lekka avuthundi. Cuboid ki 6 faces untayi kaabatti, ee sum ni 2 tho multiply cheyyaali.

Tarvata [[Volume of a Cuboid]], [[Diagonals of a Cuboid]], leda [[Cuboid Applications and Nets]] chudandi.

## Play

Answer chuse mundu, paina unna interactive cuboid lo prati idea ni try cheyyandi.

```kv-quiz
? Box ni meeku ishtam vachinattu tippandi. Okesari ekkuvalo ekkuva enni faces chudagalaru?
- 2
+ 3
- 4
> Why: Prati face ki eduruga oka twin untundi. Oka face meeku kanipiste, aa face twin avatali vaipu tirigi untundi, kaabatti 3 pairs nunchi okkokka face maatrame kanipistundi.

? Oka cuboid ki l = 6 cm, b = 4 cm, h = 3 cm unte, TSA entha?
- 54 cm²
- 72 cm²
+ 108 cm²
> Why: TSA = 2(lb + bh + hl) = 2(6×4 + 4×3 + 3×6) = 2(24 + 12 + 18) = 2 × 54 = 108 cm².

? Cuboid lo 4 side walls ni okate flat rectangle ga vippi parichithe, aa rectangle width mariyu height entha?
+ Width 2(l + b) mariyu height h
- Width (l × b) mariyu height h
- Width (l + b) mariyu height 2h
> Why: 4 walls chuttu nadiste oka length, oka breadth, maro length, maro breadth kalisi perimeter 2(l + b) vastundi. Height h tho multiply cheste LSA = 2h(l + b) vastundi.

? Closed cuboid ni okate connected piece ga flat ga paruchadaniki enni edges cut cheyyaali?
- 5
+ 7
- 12
> Why: Cuboid ki 12 edges untayi. Aaru faces okate piece ga undaalante sarigga 5 edges folds ga undaali, kaabatti 12 − 5 = 7 edges cut chestamu.

? Lid leni oka plastic storage bin measurements l = 5 cm, b = 3 cm, h = 2 cm. Bayati surface area entha?
- 32 cm²
+ 47 cm²
- 62 cm²
> Why: Open-top bin lo 1 floor face (5 × 3 = 15 cm²) mariyu 4 walls (2 × 2 × (5 + 3) = 32 cm²) untayi, motham 15 + 32 = 47 cm².
```

## Questions

Cuboid ki 3 twin pairs lo 6 faces untayi: `TSA = 2(lb + bh + hl)`, 4 walls kosam `LSA = 2h(l + b)`, mariyu paina lid lekapothe `lb + 2h(l + b)`.

### Cuboid lo opposite faces eppudu samanam ga enduku untayi?

Paina, kinda faces rendu motham length mariyu breadth varaku untayi, kaabatti rendu `l × b`. Ade vidhamga mundu, venaka faces `h × l` ga, edama, kudi faces `b × h` ga untayi.

### Okesari 3 faces kante ekkuva enduku kanipinchavu?

Prati face ki avatali vaipu vyatireka disha lo tirigina twin untundi. Ye direction nunchi chusina, 3 twin pairs lo prati pair nunchi goppadi okka face maatrame mee vaipu untundi.

### LSA formula 2h(l + b) ga enduku marutundi?

4 side walls lo `h × l` size unna rendu walls, `b × h` size unna rendu walls untayi. Common height `h` mariyu `2` ni bayataki teesthe `2h(l + b)` vastundi, idi height × base perimeter ki samanam.

### TSA badulu lb + 2h(l + b) eppudu vaadali?

Paina face lenappudu — open cardboard box, open water tank, leda floor ki paint veyyani room laantappudu — 6 faces ki badulu 5 faces maatrame lekka pedatamu.

### 7 edges cut cheste net okate piece ga enduku untundi?

Cuboid ki 12 edges, 6 faces untayi. 6 faces vidipokunda okate piece ga kalisi undaalante `6 − 1 = 5` fold edges kaavali, anduke `12 − 5 = 7` edges cut cheyyaali.

### Okate cuboid prati net ki okate area untunda?

Avunu. Veru veru 7-cut choices valla flat net shape maarachu, kaani prati valid net lo ave 6 rectangles untayi kaabatti mottam area eppudu `2(lb + bh + hl)` ne untundi.
