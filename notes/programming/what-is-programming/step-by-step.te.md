---
title: Mission 2 · Step by step
description: Computer instructions ni okkokkati ga, nuvvu raasina exact order lone run chestundi. Order maaristhe result maarutundi.
---

## The idea

### 1 · Correct instructions, kaani kalisipoyayi

Ee mission lo instructions already neeku ichesam. Avi correct ve. Problem okkate: vaati **order**.

### 2 · Okkokkati ga, paina nunchi

Computer program ni **step by step** run chestundi: modati instruction, tarvata rendodi, tarvata moododi, raasina order lone. "Inka baaga untundi" ani vaatini eppudu maarchadu.

### 3 · Rover e vaipu choostundi?

`forward()` ante "ippudu choostunna vaipu munduku". Anduke mundu tirigi tarvata vellatam, mundu velli tarvata tiragatam, rendu poorthiga vere chotlaki teesukeltayi.

### 4 · Ade steps, vere result

Ade instructions vere order lo unte adi vere program, vere result. Order correct ga raavaalante, prathi step pette mundu rover aa step lo ela kadulutundo oohinchu.

### 5 · Instructions, step by step

Idi definition lo rendo part: programming ante **instructions ni step by step** raayadam. Order kuda program lo bhaagame.

## In detail

### Okate commands, rendu vere results

Ikkada ade rendu commands rendu vere orders lo unnayi. Rendu grey dot nunchi modalavutayi.

```kv-figure
name: order
first: forward() tarvata right()
firstSub: ikkada aagutundi
second: right() tarvata forward()
secondSub: vere chota aagutundi
caption: Ade commands unna rendu programs. Order matrame vere, anduke rover aage chotu kuda vere.
```

### Order enduku antha mukhyam

Prathi instruction rover **state** ni maarustundi: adi ekkada undi, e vaipu choostundi. Tarvati instruction aa kotha state nunche modalavutundi. Anduke prathi step tana mundu unna steps meeda depend avutundi. Okka instruction ni jarupu, aa instruction tarvata unna prathi step vere chota nunchi modalavutundi.

Idi prathi program lo nijam. Recipe lo "kettle boil cheyyi" kanna mundu "kettle pour cheyyi" unte, prathi step correct ainaa challa tea vastundi. [[What is a program?]] lo tea game lo idi try cheyyochu.

### Manchi alavaatu: trace cheyyi

Programmers order ni **trace** chesi check chestaru: program ni okko line ga chadivi, em maarutundo raasukuntaru. Rover kosam, nee velu rover unna square meeda petti prathi command ki kadupu. Velu flag meeda aagithe, program pani chestundi.

## Words to know

- **Step by step**: okko saari okka instruction, order lo. Deenini *sequence* ani kuda antaru.
- **State**: ippudu em nijam, rover ekkada undi, e vaipu choostundi laaga.
- **Trace**: program em chestundo choodadaniki aa program ni line by line follow avvadam.
