# Szótárbővítési lista

Alapszavak, amelyeknek ma nincs szókártyája, vagy a kanájukat más szó kártyája foglalja. A lista 2026-12-23-án készült az
Olvasmányok 2.0 felméréséből (kb. 320 kipróbált alapszó), a felhasználó döntése szerint külön feladatként. **Ez csak lista:
egyik szó sincs a szótárban, és szöveg kedvéért sem kerül be.** Egy szó akkor kerülhet be, ha a jelentése, az írásmódja, a
szintje és a témaköre két forrásból ellenőrzött, és a kanája nem ütközik.

## Hiányzik a kártya

| Szó | Kana | Jelentés | Megjegyzés |
|---|---|---|---|
| 母 | はは | (a saját) anyám | a ちち (apám) párja, annak van kártyája |
| お金 | おかね | pénz | a かね (pénz) kártyája megvan; a hétköznapi alak az おかね, a kettő egy kártya legyen (おかね/かね) |
| お客さん | おきゃくさん | vendég, vevő | |
| 男 | おとこ | férfi | a 男の人 (おとこのひと) sincs meg |
| 女 | おんな | nő | a 女の人 (おんなのひと) sincs meg |
| 毎週 | まいしゅう | minden héten | |
| 毎月 | まいつき | minden hónapban | |
| 毎年 | まいとし | minden évben | olvasata まいねん is |
| 背 | せ | termet, hát | a せが たかい szerkezetben alapszó |
| 終わらせる | おわらせる | befejez | az おわる műveltető párja; lehet, hogy csak nyelvtan |
| 掃除 | そうじ | takarítás | a そうじする kártyája megvan; a főnév külön kérdés |
| 葬式 | おそうしき | temetés | az „Étkezés Japánban” szövegben szómagyarázattal; a szintje nincs ellenőrizve |
| いただきます | いただきます | evés előtti köszönetmondás | köszönés; a ごちそうさまでした kártyája megvan |
| ほか | ほか | más, egyéb | a ほかの kártyája megvan |
| おはよう | おはよう | jó reggelt | köszönés; a konbinis és az „Egy napom” szövegben szómagyarázattal |

## Más szó foglalja a kanáját

Az app egy kanához egy kártyát tart, ezért ezek nem vehetők fel egyszerűen új sorként: a meglévő kártyát kell két szót
egyesítő kártyává tenni (ahogy az いか: 以下 és 烏賊), és meg kell nézni, mi lesz a már megtanult kártyával.

| Szó | Kana | Jelentés | Ma ezen a kanán |
|---|---|---|---|
| 今 | いま | most | 居間, nappali |
| 日 | ひ | nap | 火, tűz |
| 紙 | かみ | papír | 髪, haj |
| 立てる | たてる | állít, beleállít | 建てる, (fel)épít; a kártya a két igét már egyesíti, de a leckei jelentés csak az építés |
| 鳴る | なる | megszólal, csörög | なる (成る), válik valamivé |

## Az N3-as szövegekhez hiányzó szavak

A hat N3-as szöveg elkészült (`docs/OLVASMANYOK-ATNEZES-N3.md`). Ezeknek nincs kártyájuk, ezért szómagyarázattal állnak bennük, és a
fedettségben ismeretlennek számítanak:

- hétköznapi szavak: さっき (az imént), 案内 (あんない, tájékoztató), 明かり (あかり, fény), 地元 (じもと, helyi), 工房 (こうぼう, műhely), カフェ,
  タイヤ, SNS, AI, いいね (tetszik jelölés), ため息をつく (ためいきをつく, sóhajt), 生まれ変わる (うまれかわる, átalakul), 閉校する (へいこうする,
  iskola bezár), 書き直す (かきなおす, újraír), 何度 (なんど, hányszor);
- megszólítás és köszönés: もしもし, お久しぶり (おひさしぶり), お前 (おまえ), 兄さん (にいさん), そのとおり;
- az igetőből és a 方 utótagból képzett szavak: 働き方, 作り方, 使い方. Ezek inkább nyelvtan (～かた), mint külön szó.

A tervezéskor listázott, de végül egyik szövegben sem szereplő szavak: 投稿 (とうこう), コメント, 住民 (じゅうみん), 支援 (しえん), 世代
(せだい), 転職 (てんしょく), 在宅 (ざいたく). A 決断 (けつだん) csak az egyik szöveg címében áll.

## Mit érint a bevitel

- a szókincs darabszámait, a golden kimenetet és a JLPT-haladás nevezőjét (`tests/data.test.js`, `UPDATE_GOLDEN=1`);
- az azonos kanájú szavak listáját (`node tools/homographs.mjs`);
- a már meglévő szövegek szómagyarázatait: a 母, a 今 és a 日 ma szómagyarázattal áll a lektorált szövegekben, ezek nem
  módosulnak; a fedettségben a kártya összekötése kézi döntés (`GLOSS_CARDS`, `@card`).
