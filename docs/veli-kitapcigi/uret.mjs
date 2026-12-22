// Veli kitapçığı üretici: node uret.mjs  →  kitapcik.html
import { writeFileSync } from "node:fs";
import { board, reach, glyph } from "./board.mjs";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const SITE = "atolye.ahmetduyar.com/satranc";
const UNIT = {
  1: { name: "Tanışma ve Tahta", c: "#2e9bf0" },
  2: { name: "Taşları Tanıyorum", c: "#12a594" },
  3: { name: "Oyunun Kuralları", c: "#ff6f61" },
  4: { name: "Oyunu Oynuyorum", c: "#7b5cf0" },
};
const unitOf = (w) => (w <= 4 ? 1 : w <= 12 ? 2 : w <= 20 ? 3 : 4);
const mini = (b, cap) => `<figure>${b}<figcaption>${cap}</figcaption></figure>`;
const move = (sq, kind, extra = {}) => board({ fen: { rook: "8/8/8/8/3R4/8/8/8", bishop: "8/8/8/8/3B4/8/8/8", knight: "8/8/8/8/4N3/8/8/8", queen: "8/8/8/8/3Q4/8/8/8", king: "8/8/8/8/4K3/8/8/8" }[kind], dots: reach(sq, kind), width: 150, ...extra });

/* ---------------------------------------------------------------- HAFTALAR */
const W = [
{ n: 1, t: "Satranç ile Tanışıyoruz", e: "👋",
  learn: ["Satranç, iki kişinin sırayla oynadığı bir <b>zekâ oyunudur</b>.", "Amaç, rakibin <b>şah</b> taşını <b>mat</b> etmek; yani kurtulamayacağı bir tuzağa düşürmektir.", "Şans yoktur: zar yok, kart yok. Her şey oyuncunun kararına bağlıdır.", "Herkes <b>16 taşla</b> başlar (toplam 32 taş)."],
  gold: "Satrançta amaç rakibin şahını mat etmektir.",
  fig: [mini(board({ fen: START, coords: false, width: 150 }), "Oyunun başlangıcı: 32 taş")],
  home: ["Çocuğunuzdan size satranç <b>öğretmesini</b> isteyin: “Satranç nedir, amacı ne?” Anlatarak öğrenir.", "Zar ve kart oyunlarıyla karşılaştırın: Hangisinde şans var, hangisinde yok?", "Tahtanız varsa taşları birlikte sayın: 16 + 16 = 32."],
  qa: [["Satrançta amaç nedir?", "Rakibin şahını mat etmek."], ["Satrançta şans var mı?", "Hayır; her şey oyuncunun kararına bağlı."], ["Bir oyuncunun kaç taşı var?", "16."]],
  words: "satranç · şah · mat · zekâ oyunu" },

{ n: 2, t: "Satrancın Hikâyesi", e: "🏛️",
  learn: ["Satranç yaklaşık <b>1500 yıl önce Hindistan’da</b> “çaturanga” adıyla doğdu.", "Oradan <b>İran’a</b> geçti; “şah mat” sözü bu dönemden kalmadır.", "Sonra <b>Arap dünyası</b> ve <b>Avrupa’ya</b> yayıldı; bugünkü kurallarını orada aldı.", "Bugün dünyanın her ülkesinde oynanıyor; Türkiye’de okullarda ders olarak okutuluyor."],
  gold: "Satranç Hindistan’da doğdu, dünyayı dolaşıp bize ulaştı.",
  fig: [`<div class="route"><span>🇮🇳 Hindistan</span><i>→</i><span>🇮🇷 İran</span><i>→</i><span>🕌 Arap dünyası</span><i>→</i><span>🌍 Avrupa</span><i>→</i><span>🌐 Bütün dünya</span></div>`],
  home: ["Haritada ya da küreden Hindistan’ı bulun; satrancın yolculuğunu parmağınızla birlikte izleyin.", "“Çaturanga” kelimesini birlikte tekrar edin; çocuğunuz bu kelimeyi çok sever.", "“Büyükusta” (satrançta çok başarılı oyunculara verilen unvan) kelimesini ona sorun."],
  qa: [["Satranç ilk hangi ülkede ortaya çıktı?", "Hindistan."], ["İlk adı neydi?", "Çaturanga."], ["“Şah mat” sözü hangi dönemden kalmadır?", "Satrancın İran’a geçtiği dönemden."]],
  words: "çaturanga · Hindistan · büyükusta · FIDE" },

{ n: 3, t: "Tahtayı Tanıyorum: 64 Kare", e: "🔲",
  learn: ["Tahta 8 × 8 = <b>64 kareden</b> oluşur.", "Her karenin adı <b>önce sütun harfi (a–h), sonra yatay sayısı (1–8)</b> ile okunur. Örnek: <b>e4</b> = e sütunu, 4. yatay.", "Sütunlar aşağıdan yukarıya, yataylar soldan sağa uzanır.", "Her karenin tek bir adı vardır; tıpkı sınıftaki sıraların numarası gibi."],
  gold: "Kare adı = önce HARF, sonra SAYI.",
  fig: [mini(board({ hl: { e4: "#ffd84d" }, width: 160 }), "Sarı kare: <b>e4</b>")],
  home: ["<b>Kare avı:</b> “c3 nerede?” diye sorun, çocuğunuz parmağıyla göstersin. Sonra rolleri değiştirin; o sizi sınasın.", "<b>Batmaz gemi gibi:</b> Siz “d5!” deyin, o karenin adını bulsun. Doğru bilirse puan kazanır.", "Boş bir kâğıda 8×8 tahta çizip harf ve sayıları birlikte yazın."],
  qa: [["Tahtada kaç kare var?", "64."], ["e4 karesi hangi sütunda, kaçıncı yatayda?", "e sütunu, 4. yatay."], ["Kare adında önce ne gelir?", "Önce harf, sonra sayı."]],
  words: "kare · sütun · yatay · koordinat" },

{ n: 4, t: "Merkez, Renkler ve Kurulum", e: "🎨",
  learn: ["Tahtanın ortasındaki <b>d4, e4, d5, e5</b> kareleri <b>merkez</b>dir; en değerli bölge burasıdır.", "Merkezdeki taş daha çok kareye ulaşır: at merkezde 8, köşede 2 kareye gider.", "Tahtada 32 açık, 32 koyu kare vardır.", "<b>Altın kural:</b> Tahtayı kurarken <b>sağ alt köşe AÇIK</b> renkli olmalıdır."],
  gold: "Sağ alt köşe açık renk olmalı.",
  fig: [mini(board({ hl: { d4: "#ffd84d", e4: "#ffd84d", d5: "#ffd84d", e5: "#ffd84d" }, width: 120 }), "Merkez"), mini(board({ fen: START, hl: { h1: "#7fd6a4" }, coords: false, width: 120 }), "Doğru kurulum")],
  home: ["Tahtayı <b>birlikte kurun</b>. Sağ alt köşeyi çocuğunuz kontrol etsin.", "<b>Hatayı bul:</b> Çocuğunuz arkasını dönerken tahtayı yanlış çevirin (sağ alt koyu olsun). Hatayı bulabilecek mi?", "“Hangi kareler merkez?” sorusunu araba yolculuğunda bile sorabilirsiniz."],
  qa: [["Merkez kareleri hangileri?", "d4, e4, d5, e5."], ["Tahtayı kurarken sağ alt köşe ne renk olmalı?", "Açık renk."], ["Kaç açık, kaç koyu kare var?", "32 açık, 32 koyu."]],
  words: "merkez · açık kare · koyu kare · kurulum" },

{ n: 5, t: "Piyon: Küçük Ama Cesur", e: "♙",
  learn: ["Piyon sadece <b>ileri</b> gider, asla geri dönmez.", "İlk hamlesinde istersen <b>iki kare</b> gidebilir; sonra hep birer kare.", "<b>Dikkat:</b> Düz giderken taş <b>alamaz</b>; taşı <b>çapraz</b> alır.", "Önü kapalıysa hiç ilerleyemez.", "Son yatağa ulaşırsa vezire dönüşür (terfi)."],
  gold: "Piyon düz yürür, çapraz alır.",
  fig: [mini(board({ fen: "8/8/8/8/8/8/4P3/8", dots: ["e3", "e4"], width: 118 }), "Yürüyüş"), mini(board({ fen: "8/8/8/3p1p2/4P3/8/8/8", dots: ["e5"], rings: ["d5", "f5"], width: 118 }), "Taş alma")],
  home: ["<b>Piyon savaşı:</b> Tahtada yalnızca piyonlarla (şahsız) oynayın. Kim önce karşı sıraya ulaşırsa kazanır. Çok eğlencelidir!", "Çocuğunuza sorun: “Piyon neden geri gidemez?” Kendi cümleleriyle anlatsın.", "Önü kapalı piyonu gösterip “Bu piyon ne yapabilir?” diye sorun."],
  qa: [["Piyon taşı nasıl alır?", "Çapraz."], ["Piyon geri gidebilir mi?", "Hayır."], ["İlk hamlede kaç kare gidebilir?", "1 ya da 2 kare."]],
  words: "piyon · terfi · çapraz alma" },

{ n: 6, t: "Kale: Düz Giden Güç", e: "♖",
  learn: ["Kale satır ve sütun boyunca <b>düz</b> gider, istediği kadar kare.", "<b>Çapraz gidemez.</b>", "Yolunda taş varsa geçemez; rakip taşsa onu alabilir.", "Boş tahtada kale her kareye en fazla <b>iki hamlede</b> ulaşır.", "Piyonsuz (açık) sütunlarda çok güçlüdür."],
  gold: "Kale yalnızca düz gider.",
  fig: [mini(move("d4", "rook"), "Kalenin gidebildiği kareler")],
  home: ["<b>Kale yolculuğu:</b> Tahtanın boş olduğunu varsayın; kaleyi a1’den h8’e <b>2 hamlede</b> götürün (örneğin a1 → a8 → h8).", "Tahtaya birkaç piyon dizin; kale kaç taşı alabilir? Çocuğunuz saysın.", "Kale ile çapraz gitmeyi denetip neden olmadığını sorun."],
  qa: [["Kale çapraz gidebilir mi?", "Hayır."], ["Kale bir taşın üstünden geçebilir mi?", "Hayır."], ["Boş tahtada en fazla kaç hamlede her kareye varır?", "2 hamlede."]],
  words: "kale · sütun · yatay · açık sütun" },

{ n: 7, t: "Fil: Çapraz Koşucu", e: "♗",
  learn: ["Fil yalnızca <b>çapraz</b> gider, istediği kadar kare.", "Başladığı karenin rengini <b>asla değiştiremez</b>.", "Herkesin bir açık kare fili, bir koyu kare fili vardır.", "Yolunda taş varsa geçemez.", "Açık tahtada çok güçlüdür, kapalı tahtada sıkışır."],
  gold: "Fil çapraz gider ve hep aynı renkte kalır.",
  fig: [mini(move("d4", "bishop"), "Fil yalnızca çapraz gider")],
  home: ["<b>Renk dedektifi:</b> Filin bir karesini seçin; çocuğunuz filin gidebileceği tüm kareleri parmakla göstersin. Hepsi aynı renk mi?", "Tahtaya fil ve birkaç piyon koyun; fil hangi taşları alabilir?", "Sorun: “Koyu kareli fil, açık kareye geçebilir mi?”"],
  qa: [["Koyu karede başlayan fil açık kareye geçebilir mi?", "Hayır, hep koyu karede kalır."], ["Fil nasıl gider?", "Çapraz."], ["Herkesin kaç fili var?", "2 (biri açık, biri koyu karede)."]],
  words: "fil · çapraz · kare rengi" },

{ n: 8, t: "At: Zıplayan Taş", e: "♘",
  learn: ["At <b>L şeklinde</b> gider: iki kare düz, sonra bir kare yana.", "<b>Taşların üzerinden atlayabilen tek taş</b> attır.", "Her zaman durduğu karenin renginden <b>farklı</b> bir kareye iner.", "Merkezde 8 kareye, köşede sadece 2 kareye gidebilir.", "Etrafı tamamen çevrili olsa bile hapsolmaz."],
  gold: "At L çizer ve herkesin üzerinden atlar.",
  fig: [mini(move("e4", "knight"), "Merkezdeki at 8 kareye gider")],
  home: ["<b>At turu:</b> Boş tahtada atı a1’den h8’e götürmeyi deneyin. Kaç hamlede varabildi?", "Atın etrafını piyonlarla çevirin; at yine de zıplayabiliyor mu? (Evet!)", "“L” harfini havada birlikte çizin; hareketi bedenle öğrenmek kalıcı olur."],
  qa: [["At taşların üzerinden atlar mı?", "Evet; tek o atlar."], ["At nasıl gider?", "L şeklinde: 2 kare düz, 1 kare yana."], ["At köşede kaç kareye gidebilir?", "2."]],
  words: "at · L hareketi · atlama" },

{ n: 9, t: "Vezir: En Güçlü Taş", e: "♕",
  learn: ["Vezir hem <b>düz</b> hem <b>çapraz</b> gider; yani <b>kale + fil</b> demektir.", "Sekiz yöne birden hareket edebilir.", "En güçlü taştır: <b>9 piyon</b> değerindedir.", "Ama sihirli değildir: yolunda taş varsa o da geçemez.", "Çok değerli olduğu için erken çıkarsa rakip onu kovalar."],
  gold: "Vezir = kale + fil.",
  fig: [mini(move("d4", "queen"), "Vezirin gidebildiği kareler")],
  home: ["<b>Vezir mi, kale mi?</b> Tahtada bir kare gösterin; “Vezir oraya tek hamlede gidebilir mi?” diye sorun. Çocuğunuz karar versin.", "d1’den h5’e vezirin tek hamlede gidebildiğini birlikte keşfedin.", "Neden “en güçlü” olduğunu çocuğunuzun kendi sözleriyle anlatmasını isteyin."],
  qa: [["Vezir hangi iki taşın gücünü birleştirir?", "Kale ve fil."], ["Vezirin değeri kaç puan?", "9."], ["Vezir kaç yöne gidebilir?", "8 yöne."]],
  words: "vezir · en güçlü taş · sekiz yön" },

{ n: 10, t: "Şah: En Önemli Taş", e: "♔",
  learn: ["Şah her yöne yalnızca <b>bir kare</b> gider.", "Tehdit altındaki bir kareye <b>asla</b> gidemez.", "Rakip şahın yanına gidemez.", "Korunan bir taşı alamaz.", "Şah alınmaz ama <b>mat olursa oyun biter</b>; bu yüzden en önemli taştır."],
  gold: "Şah bir kare gider ve her zaman korunmalıdır.",
  fig: [mini(move("e4", "king"), "Şahın gidebildiği kareler")],
  home: ["<b>Güvenli kare avı:</b> Tahtaya bir kale koyun; şah için “tehdit altında olmayan” kareleri çocuğunuz bulsun.", "“En güçlü taş vezir ama en önemli taş şah. Neden?” diye tartışın.", "İki şahı yan yana koymayı deneyin; neden olmadığını sorun."],
  qa: [["Şah tehdit altındaki kareye gidebilir mi?", "Asla."], ["Şah kaç kare gider?", "Her yöne bir kare."], ["En önemli taş hangisi?", "Şah; mat olursa oyun biter."]],
  words: "şah · güvenlik · tehdit" },

{ n: 11, t: "Taş Değerleri", e: "💎",
  learn: ["<b>Piyon 1, at 3, fil 3, kale 5, vezir 9</b> puandır.", "Şahın değeri yoktur; paha biçilemez!", "Bu sayılar “takas kârlı mı?” sorusuna cevap verir.", "Örnek: Atını verip kale alırsan (3 verip 5 alırsın) kârlısın.", "Ama sayılar her şey değildir: taşın durduğu yer de önemlidir."],
  gold: "Takas yapmadan önce puanları say.",
  fig: [`<table class="vals"><tr><td>${glyph("P")}</td><td>${glyph("N")}</td><td>${glyph("B")}</td><td>${glyph("R")}</td><td>${glyph("Q")}</td><td>${glyph("K")}</td></tr><tr><th>1</th><th>3</th><th>3</th><th>5</th><th>9</th><th>∞</th></tr></table>`],
  home: ["<b>Alışveriş oyunu:</b> “Atımı verirsem, karşılığında kale alırsam kârlı mıyım?” gibi sorular sorun. Çocuğunuz puanları toplasın.", "Kâğıttan taş kartları yapıp arkasına puanını yazın; kart oyunu gibi eşleştirin.", "Hangi takas kârlı? Fil ↔ At (eşit), Kale ↔ At (kâr), Vezir ↔ Kale (zarar)."],
  qa: [["Vezir kaç puan?", "9."], ["Şah kaç puan?", "Paha biçilemez."], ["Kale mi değerli, at mı?", "Kale (5 puan; at 3)."]],
  words: "değer · takas · puan" },

{ n: 12, t: "Taşlar Ünitesi Değerlendirme", e: "✅",
  learn: ["<b>Piyon</b> düz gider, çapraz alır.", "<b>Kale</b> düz; <b>fil</b> çapraz; <b>at</b> L; <b>vezir</b> hepsi; <b>şah</b> birer kare.", "Unutma: Taşların üzerinden yalnızca <b>at</b> atlar.", "Bugün altı taşın hareketini hatasız göstermeyi hedefledik."],
  gold: "Altı taşı da hatasız hareket ettirebiliyorum.",
  fig: [`<table class="vals sum"><tr><td>${glyph("P")}</td><td>${glyph("R")}</td><td>${glyph("B")}</td><td>${glyph("N")}</td><td>${glyph("Q")}</td><td>${glyph("K")}</td></tr><tr><th>düz,<br>çapraz alır</th><th>düz</th><th>çapraz</th><th>L</th><th>düz +<br>çapraz</th><th>1 kare</th></tr></table>`],
  home: ["<b>Hızlı soru turu:</b> Taş adını söyleyin, çocuğunuz nasıl gittiğini göstersin; sonra rolleri değiştirin.", "<b>Hatalı hamleyi yakala:</b> Bilerek yanlış hamle yapın (örneğin fili düz sürün); çocuğunuz “Olmaz!” desin.", "Tahtaya gözü kapalı bir taş koyup elle hangi taş olduğunu tahmin ettirin."],
  qa: [["Hangi taş atlar?", "At."], ["Hangi taş en güçlü?", "Vezir."], ["Hangi taş yalnızca düz gider?", "Kale."]],
  words: "değerlendirme · tekrar" },

{ n: 13, t: "Şah Çekme", e: "⚠️",
  learn: ["Bir taş rakip şaha saldırıyorsa buna <b>ŞAH</b> denir.", "Şah çekildiğinde rakip <b>başka hiçbir şey yapamaz</b>; önce şahını kurtarmalıdır.", "Şah çekmek her zaman iyi değildir; amaçsız şah çekme!", "Şahı kurtarmanın üç yolu vardır (gelecek hafta)."],
  gold: "Şah çekilince önce şahı kurtarırız.",
  fig: [mini(board({ fen: "R3k3/8/8/8/8/8/8/4K3", arrows: [["a8", "e8", "#d6453d"]], width: 150 }), "Beyaz kale siyah şaha şah çekiyor")],
  home: ["Tahtaya şah ve kale koyun; kaleyi sürüp <b>şah çekin</b>. Çocuğunuz “Şah!” desin.", "Bazı konumlar kurup “Şah var mı?” sorusunu sorun (cevap bazen hayır olsun).", "Kural: Şah çekilen taraf, şahını kurtarmayan hiçbir hamleyi oynayamaz."],
  qa: [["Şah ne demek?", "Bir taşın rakip şaha saldırması."], ["Şah çekilince ne yapmalıyız?", "Önce şahı kurtarmalıyız."], ["Şah çekmek her zaman iyi mi?", "Hayır; amaçsız şah çekilmez."]],
  words: "şah çekme · tehdit" },

{ n: 14, t: "Şahı Kurtarmanın 3 Yolu", e: "🛡️",
  learn: ["<b>1. KAÇ:</b> Şahı tehdit altında olmayan bir kareye götür.", "<b>2. ARAYA GİR:</b> Saldıran taş ile şah arasına kendi taşını koy.", "<b>3. SALDIRANI AL:</b> Şah çeken taşı al.", "<b>At</b> şah çektiğinde araya girilemez (at atlar!): ya kaç ya atı al.", "Üç yoldan hiçbiri yoksa <b>mat</b> olur."],
  gold: "KAÇ – ARAYA GİR – ALDIR!",
  fig: [mini(board({ fen: "R3k3/8/8/8/8/8/8/4K3", dots: ["d7", "e7", "f7"], coords: false, width: 100 }), "1. Kaç"), mini(board({ fen: "R3k3/8/5b2/8/8/8/8/4K3", arrows: [["f6", "d8", "#2a9d6f"]], coords: false, width: 100 }), "2. Araya gir"), mini(board({ fen: "R3k3/8/1n6/8/8/8/8/4K3", arrows: [["b6", "a8", "#2a9d6f"]], coords: false, width: 100 }), "3. Saldıranı al")],
  home: ["<b>Üç yol oyunu:</b> Şah çekilen bir konum kurun. Çocuğunuz “kaçarım, araya girerim ya da alırım” diyerek her yolu bulsun.", "Bazen tek yol vardır, bazen hiç yoktur; “Mat mı?” sorusunu birlikte tartışın."],
  qa: [["Şahı kurtarmanın üç yolu nedir?", "Kaçmak, araya girmek, saldıranı almak."], ["At şah çekerse araya taş koyabilir miyiz?", "Hayır; ya kaçarız ya atı alırız."], ["Hiçbir yol yoksa ne olur?", "Şah mat."]],
  words: "kaçmak · araya girmek · saldıranı almak" },

{ n: 15, t: "Şah Mat: Oyunun Amacı", e: "👑",
  learn: ["Şah tehdit altında <b>ve</b> üç kurtuluş yolu da yoksa bu <b>şah mattır</b>.", "Mat olduğunda oyun <b>o anda biter</b>; satrancın tüm amacı budur.", "En hızlı mat <b>2 hamlede</b> olur (“iki hamlelik mat”)."],
  gold: "Mat = şah tehdit altında + kurtuluş yok. Oyun biter.",
  fig: [mini(board({ fen: "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR", arrows: [["h4", "e1", "#d6453d"]], width: 150 }), "Siyah, iki hamlede mat etti")],
  home: ["Sayfa 15’teki <b>tek hamlede mat</b> bulmacalarını birlikte çözün.", "Çocuğunuzdan “Neden mat?” sorusunu yanıtlamasını isteyin: Kaçabiliyor mu? Araya girilebiliyor mu? Saldıran alınabiliyor mu?", "Mat olunca oyunun bittiğini unutmayın; tahtada “Tebrikler!” diyerek el sıkışın."],
  qa: [["Mat olunca ne olur?", "Oyun biter."], ["Mat için hangi üç şart sağlanmalı?", "Şah tehdit altında, kaçamıyor, engellenemiyor."], ["En hızlı mat kaç hamlede?", "2 hamlede."]],
  words: "şah mat · iki hamlelik mat" },

{ n: 16, t: "Pat ve Beraberlik", e: "🤝",
  learn: ["<b>PAT:</b> Sırası gelen oyuncunun yasal hamlesi yok <b>ama</b> şahı tehdit altında değil.", "Pat <b>beraberliktir</b>; kazanmak değil!", "Kazanıyorsan rakibine hamle bırak; yoksa oyun berabere biter.", "Diğer beraberlikler: 50 hamle kuralı, üç kez tekrar, yetersiz materyal."],
  gold: "Pat = beraberlik, kazanç değil.",
  fig: [mini(board({ fen: "7k/5Q2/6K1/8/8/8/8/8", width: 150 }), "Sıra siyahta: hamle yok, şah da tehditte değil → PAT")],
  home: ["Yukarıdaki konumu tahtada kurun; çocuğunuz siyahın neden hamle yapamadığını anlatsın.", "“Pat ile mat arasındaki fark ne?” sorusunu çocuğunuzla konuşun. Mat: şah tehdit altında. Pat: şah tehdit altında <b>değil</b>.", "Sorun: “Kazanırken pata düşmemek için ne yapmalıyım?”"],
  qa: [["Pat kazanmak mıdır?", "Hayır, beraberliktir."], ["Patta şah tehdit altında mıdır?", "Hayır."], ["Kazanırken pata düşmemek için ne yapmalı?", "Rakibe hamle bırakmalı."]],
  words: "pat · beraberlik · 50 hamle" },

{ n: 17, t: "Kısa Rok", e: "🏰",
  learn: ["Rok, <b>tek hamlede iki taş</b> oynatan özel bir hareket.", "Şah <b>iki kare</b> kaleye doğru gider, kale şahın öbür yanına geçer.", "Şartlar: Şah ve kale <b>hiç oynamamış</b> olmalı, araları <b>boş</b> olmalı.", "Şah tehdit altındayken ya da tehdit altındaki kareden geçerek rok yapılamaz.", "Rok hem şahı güvene alır hem kaleyi oyuna sokar: çifte kazanç!"],
  gold: "Kısa rokta şah g1’e, kale f1’e gider.",
  fig: [mini(board({ fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R", arrows: [["e1", "g1", "#e8590c"], ["h1", "f1", "#2e9bf0"]], coords: false, width: 118 }), "Önce"), mini(board({ fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1", coords: false, width: 118 }), "Sonra")],
  home: ["Rok yapılabilecek bir konum kurun. <b>Önce şaha dokunup</b> g1’e götürün (kurala göre).", "“Rok yapabilir miyim?” oyunu: Şah daha önce oynadıysa, araya taş girdiyse ya da şah tehditteyse cevap “Hayır!”.", "Sorun: “Rok neden iyi bir hamle?”"],
  qa: [["Şah tehdit altındayken rok yapabilir miyiz?", "Hayır."], ["Rok için neler hiç oynamamış olmalı?", "Şah ve kale."], ["Kısa rokta şah nereye gider?", "g1’e (siyahta g8)."]],
  words: "rok · 0-0 · şah güvenliği" },

{ n: 18, t: "Uzun Rok", e: "🏯",
  learn: ["Uzun rok <b>vezir kanadına</b> yapılır.", "Şah e1’den <b>c1’e</b> (iki kare), kale a1’den <b>d1’e</b> (üç kare) gider.", "Aradaki <b>üç karenin</b> de boş olması gerekir.", "Kısa rok daha hızlı ve güvenlidir; uzun rok kaleyi merkeze getirir."],
  gold: "Uzun rokta şah c1’e, kale d1’e gider.",
  fig: [mini(board({ fen: "r3kbnr/pppqpppp/2npb3/8/3PP3/2N1B3/PPPQ1PPP/R3KBNR", arrows: [["e1", "c1", "#e8590c"], ["a1", "d1", "#2e9bf0"]], coords: false, width: 118 }), "Önce"), mini(board({ fen: "r3kbnr/pppqpppp/2npb3/8/3PP3/2N1B3/PPPQ1PPP/2KR1BNR", coords: false, width: 118 }), "Sonra")],
  home: ["Kısa rok ve uzun roku art arda yapın; farkını çocuğunuz anlatsın (kaç kare, hangi kanat?).", "Boş kareleri <b>saydırın</b>: Kısa rokta 2 boş kare, uzun rokta 3 boş kare gerekir.", "“Hangi rok daha güvenli?” diye tartışın."],
  qa: [["Uzun rokta şah hangi kareye gider?", "c1’e (siyahta c8)."], ["Uzun rok için kaç kare boş olmalı?", "Üç kare."], ["Uzun rok hangi kanada yapılır?", "Vezir kanadına."]],
  words: "uzun rok · 0-0-0 · vezir kanadı" },

{ n: 19, t: "Piyon Terfisi", e: "✨",
  learn: ["Piyon son yatağa (8. ya da 1.) ulaşırsa <b>başka bir taşa dönüşür</b>.", "Vezir, kale, fil veya at seçilebilir.", "Neredeyse her zaman <b>vezir</b> seçilir; çünkü en güçlüsüdür.", "Bir oyunda birden fazla vezirin olabilir!", "Oyun sonunda tek bir piyon bile oyunu kazandırabilir."],
  gold: "Son sıraya varan piyon vezir olur.",
  fig: [mini(board({ fen: "8/4P3/8/8/8/8/6k1/4K3", arrows: [["e7", "e8", "#e8590c"]], width: 150 }), "e7’deki piyon e8’e ulaşınca…")],
  home: ["Piyonu e8’e götürüp <b>vezir yapın</b>. Tahtada vezir yoksa bir kâğıttan yapın!", "<b>Terfi yarışı:</b> İki piyonu karşı karşıya yürütün; hangisi önce varır?", "Sayfa 15’teki <b>terfi ile mat</b> bulmacalarını çözün."],
  qa: [["Piyon son sıraya varınca ne olur?", "İstediği taşa dönüşür."], ["Hangi taşı seçmek genelde iyidir?", "Vezir."], ["Şaha dönüşebilir mi?", "Hayır."]],
  words: "terfi · vezir yapmak" },

{ n: 20, t: "Geçerken Alma", e: "🎭",
  learn: ["Piyonun iki kare atlaması, rakip piyonun <b>yanından geçmesini</b> sağlayabilir.", "Rakip, piyon <b>bir kare</b> gitmiş gibi onu alabilir.", "Buna <b>geçerken alma</b> (en passant) denir.", "<b>ÇOK ÖNEMLİ:</b> Bu hak yalnızca <b>hemen sonraki hamlede</b> kullanılır; beklersen kaybolur!"],
  gold: "Geçerken alma: hemen ya da hiç.",
  fig: [mini(board({ fen: "rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR", arrows: [["e5", "d6", "#d6453d"]], rings: ["d5"], width: 150 }), "Siyah d7–d5 oynadı; beyaz e5×d6 ile alır")],
  home: ["Tahtada tam bu konumu kurun: Beyaz piyon e5’te, siyah piyon d7’den d5’e iki kare gitti. Çocuğunuz e5 piyonunu d6’ya sürüp d5’i alsın.", "Hakkın <b>hemen</b> kullanılması gerektiğini vurgulamak için “Beklersen kaybolur!” diye tekrar edin.", "Çocuğunuzdan kuralı size öğretmesini isteyin; bu en garip kuralın anlatması da eğlencelidir."],
  qa: [["Geçerken almanın başka adı nedir?", "En passant."], ["Bu hak ne zaman kullanılır?", "Hemen bir sonraki hamlede."], ["Alınan piyon nerede durur?", "Piyonun bir kare ilerisinde (d6’da)."]],
  words: "geçerken alma · en passant" },

{ n: 21, t: "Oyun Görgüsü ve Kurallar", e: "🤝",
  learn: ["<b>Dokunulan taş:</b> Dokunduğun taşı, yasal hamlesi varsa oynamak zorundasın.", "Taşı düzeltmek istersen önce <b>“düzeltiyorum”</b> demelisin.", "Oyun başında ve sonunda rakiple <b>tokalaşılır</b>.", "Rakip düşünürken sessiz olunur, acele ettirilmez.", "Kaybetmek ayıp değildir; her yenilgi bir derstir."],
  gold: "Önce düşün, sonra dokun. Kaybedince de, kazanınca da saygılı ol.",
  fig: [`<ul class="manners"><li>🤝 Başta ve sonda tokalaş</li><li>🤫 Sessiz oyna</li><li>🧠 Önce düşün, sonra dokun</li><li>🙂 Sonuca saygı göster</li></ul>`],
  home: ["Evde gerçek bir oyun oynayın! Çocuğunuz <b>“dokunulan taş”</b> kuralını hakem gibi uygulasın.", "Oyun sonrası iki soru: “Hangi hamlen iyiydi?”, “Hangi hamleyi değiştirirdin?”", "Kazansa da kaybetse de tokalaşmayı alışkanlık hâline getirin. Yenilgiyi “bir ders” olarak karşılayın."],
  qa: [["Dokunulan taş kuralı nedir?", "Dokunduğun taşı oynamak zorundasın."], ["Taşı düzeltmek için ne söylenir?", "“Düzeltiyorum.”"], ["Oyun sonunda ne yaparız?", "Tokalaşırız."]],
  words: "dokunulan taş · saygı · spor ahlakı" },
];

/* ---------------------------------------------------------------- BİLEŞENLER */
const check = `<div class="done">Tekrar ettik: <b></b><b></b><b></b></div>`;
function week(w) {
  const u = UNIT[unitOf(w.n)];
  return `<section class="week" style="--c:${u.c}">
  <header><span class="num">${w.n}</span><div><h3>${w.t}</h3><small>${u.name}</small></div><span class="emo">${w.e}</span></header>
  <div class="top">
    <div class="learn"><h4>Derste öğrendik</h4><ul>${w.learn.map((x) => `<li>${x}</li>`).join("")}</ul>
      <div class="gold">⭐ ${w.gold}</div></div>
    <div class="fig">${w.fig.join("")}</div>
  </div>
  <div class="bottom">
    <div class="home"><h4>🏠 Evde birlikte yapalım</h4><ol>${w.home.map((x) => `<li>${x}</li>`).join("")}</ol></div>
    <div class="qa"><h4>❓ Çocuğunuza sorun</h4>${w.qa.map(([q, a]) => `<p><b>${q}</b><br><span>→ ${a}</span></p>`).join("")}</div>
  </div>
  <footer><span>Anahtar kelimeler: ${w.words}</span>${check}</footer>
</section>`;
}

const puz = (fen, ans, cap) => `<figure class="pz">${board({ fen, width: 175 })}<figcaption>${cap}<br><small class="ans">Cevap: ${ans}</small></figcaption></figure>`;

const pages = [];
const page = (html, cls = "") => pages.push(`<div class="page ${cls}">${html}</div>`);

const GAMES = `<h3 class="sec">Evde oynayabileceğiniz 6 mini oyun</h3><div class="games">
<div class="gm"><h4>1. Kare Avı</h4><p><b>Konu:</b> Tahta ve kareler (3–4. hafta)<br>Bir kare adı söyleyin; çocuğunuz tahtada gösterir. Sonra rolleri değiştirin.</p></div>
<div class="gm"><h4>2. Piyon Savaşı</h4><p><b>Konu:</b> Piyon (5. hafta)<br>Yalnızca piyonlar oynar. Karşı sıraya ilk ulaşan ya da rakibin tüm piyonlarını alan kazanır.</p></div>
<div class="gm"><h4>3. At Turu</h4><p><b>Konu:</b> At (8. hafta)<br>Atı bir köşeden diğerine en az hamlede götürün. Kim daha kısa yol bulur?</p></div>
<div class="gm"><h4>4. Hatayı Yakala</h4><p><b>Konu:</b> Tüm taşlar (12. hafta)<br>Bilerek kurallara aykırı hamle yapın; çocuğunuz “Olmaz çünkü…” diye açıklasın.</p></div>
<div class="gm"><h4>5. Şah Kurtarma</h4><p><b>Konu:</b> Şah ve mat (13–15. hafta)<br>Şah çekilmiş bir konum kurun; çocuğunuz üç yolu (kaç, araya gir, al) söylesin.</p></div>
<div class="gm"><h4>6. Rok mu, Rok Değil mi?</h4><p><b>Konu:</b> Rok (17–18. hafta)<br>Farklı konumlar gösterin; “Rok yapılabilir mi?” sorusunu cevaplasın. Neden yapılamadığını söylesin.</p></div>
</div>`;
const ROUTINE = `<h3 class="sec">Haftalık 15 dakikalık aile rutini</h3>
<table class="map routine"><tr><th>Dakika</th><th>Ne yapalım?</th></tr>
<tr><td>0–3</td><td>Geçen haftanın konusunu çocuğunuzdan dinleyin (3 soru).</td></tr>
<tr><td>3–8</td><td>Bu haftanın “Evde birlikte yapalım” etkinliğini yapın.</td></tr>
<tr><td>8–13</td><td>Birlikte kısa bir oyun oynayın ya da bir bulmaca çözün.</td></tr>
<tr><td>13–15</td><td>“Bugün ne öğrendin?” diye sorun, kutucuğu işaretleyin, tebrik edin.</td></tr></table>`;
/* KAPAK */
page(`<div class="cover">
  <div class="bigpieces">♞ ♛ ♜</div>
  <h1>Satranç Veli<br>Kitapçığı</h1>
  <p class="sub">1 – 21. Hafta<br>Derste öğrendiklerimizi evde birlikte tekrar edelim</p>
  <div class="cboard">${board({ fen: START, coords: false, width: 260 })}</div>
  <p class="who">Öğrencimizin adı: ______________________________</p>
</div>`, "cover-page");

/* MEKTUP */
page(`<h2 class="ph">Sevgili Veliler,</h2>
<p>Satranç dersinde çocuklarımız taşları, kuralları ve oyunun temel fikirlerini öğreniyor. Bu kitapçık, <b>ilk 21 haftada</b> işlediğimiz konuları sade bir dille anlatır ve her konu için evde yapabileceğiniz kısa çalışmalar önerir.</p>
<p><b>Satranç bilmeniz gerekmiyor.</b> Her sayfada neyin öğretildiği, çocuğunuza sorabileceğiniz sorular ve doğru cevaplar yer alır. Çocuğunuz size <b>öğreten</b> taraf olduğunda en iyi öğrenir.</p>
<div class="cols2">
 <div class="box"><h4>Evde nasıl çalışalım?</h4><ul>
  <li><b>Günde 10–15 dakika</b> yeterlidir; uzun seanslardan kısa ama düzenli tekrar daha etkilidir.</li>
  <li>Her hafta <b>bir konuya</b> bakın: sayfadaki “Evde birlikte yapalım” bölümünden birini seçin.</li>
  <li>Önce çocuğunuza <b>sorun</b>, sonra düzeltin. Cevabı hemen söylemeyin.</li>
  <li>Hatayı eleştirmek yerine “Nasıl düşündün?” diye sorun.</li>
  <li>Kazanma baskısı yapmayın; <b>merak ve keyif</b> ilk hedeftir.</li>
  <li>Tekrar ettiğiniz her konunun yanındaki kutucuğu işaretleyin.</li></ul></div>
 <div class="box"><h4>İhtiyacınız olanlar</h4><ul>
  <li>Bir satranç takımı (ahşap, plastik ya da kâğıttan).</li>
  <li>Takımınız yoksa: <b>8×8 kareli kâğıt</b> ve kâğıttan taşlar.</li>
  <li>Ücretsiz çevrim içi çalışma: <b>${SITE}</b> adresindeki okul platformumuza çocuğunuzun giriş bilgileriyle girebilirsiniz.</li>
  <li>Platformda <i>Satrancı Öğren</i>, <i>Taşları Öğren</i>, <i>Kurallar</i>, <i>Bulmacalar</i> ve <i>Bilgisayara Karşı</i> bölümleri bu kitapçıktaki konularla uyumludur.</li></ul></div>
</div>
<div class="box wide tip"><h4>💡 Küçük ipucu</h4><p>Sayfalardaki yeşil noktalar bir taşın gidebileceği kareleri, turuncu oklar hamleleri, kırmızı çemberler alınan taşları gösterir. Yeşil nokta gördüğünüzde “Bu taş oraya gidebilir” anlamına geldiğini aklınızda tutun.</p></div>`);

/* YOL HARİTASI */
const rows = W.map((w) => `<tr style="--c:${UNIT[unitOf(w.n)].c}"><td class="n">${w.n}</td><td>${w.e} ${w.t}</td><td class="k">${w.words.split(" · ").slice(0, 2).join(", ")}</td><td class="chk">☐</td></tr>`).join("");
page(`<h2 class="ph">21 Haftalık Yol Haritası</h2>
<div class="legend">${Object.values(UNIT).slice(0, 3).map((u) => `<span><i style="background:${u.c}"></i>${u.name}</span>`).join("")}<span><i style="background:${UNIT[4].c}"></i>${UNIT[4].name} (21. hafta)</span></div>
<table class="map"><thead><tr><th>Hafta</th><th>Konu</th><th>Anahtar kelimeler</th><th>Tamam</th></tr></thead><tbody>${rows}</tbody></table>`);

/* HAFTA SAYFALARI: 2 hafta / sayfa */
for (let i = 0; i < 20; i += 2) page(W.slice(i, i + 2).map(week).join(""), "weeks");

page(week(W[20]) + GAMES, "weeks w21");
/* BULMACALAR */
page(`<h2 class="ph">Evde Çözelim: Bulmaca Sayfası</h2>
<p>Aşağıdaki bulmacalar okul platformundaki doğrulanmış bulmacalardan seçildi. Hepsinde <b>beyaz oynar</b> ve <b>tek hamlede mat</b> eder. Çocuğunuz önce “şahın kaçabileceği kare var mı?” diye baksın.</p>
<h3 class="sec">Tek hamlede mat (Hafta 15)</h3>
<div class="pzrow">
${puz("8/7k/5K2/8/6Q1/8/8/8", "Vg7#", "1. Vezir şahı yakalasın.")}
${puz("3Q4/8/8/8/8/5K1k/8/8", "Vh8#", "2. Vezirin uzun yolculuğu.")}
${puz("8/8/8/4Q3/2K4P/k7/8/8", "Va1#", "3. Siyah şah köşeye sıkışmış.")}
${puz("k7/5Q2/8/3K4/8/8/7R/8", "Kh8#", "4. Bu sefer kale mat eder.")}
</div>
<h3 class="sec">Terfi ile mat (Hafta 19)</h3>
<div class="pzrow">
${puz("3k4/1P3K2/8/8/Q7/8/8/8", "b8=V# (piyon b8’de vezir olur)", "5. Piyon son sıraya yürüyor.")}
${puz("2k5/P7/3K4/8/8/R7/8/8", "a8=V#", "6. Piyon yine vezir olup mat ediyor.")}
</div>
<p class="note">Notasyon: V = vezir, K = kale, # = mat. İpucu: Kaçış karelerini sayın, sonra o kareleri kapatan hamleyi arayın.</p>${ROUTINE}`);

/* HIZLI BAŞVURU */
const pc = (ch, name, move, val, kind) => `<div class="qr"><div class="qrh">${glyph(ch)} <b>${name}</b><span class="val">${val}</span></div><p>${move}</p>${kind ? board({ fen: { rook: "8/8/8/8/3R4/8/8/8", bishop: "8/8/8/8/3B4/8/8/8", knight: "8/8/8/8/4N3/8/8/8", queen: "8/8/8/8/3Q4/8/8/8", king: "8/8/8/8/4K3/8/8/8", pawn: "8/8/8/3p1p2/4P3/8/8/8" }[kind], dots: kind === "pawn" ? ["e5"] : reach(kind === "knight" ? "e4" : kind === "king" ? "e4" : "d4", kind), rings: kind === "pawn" ? ["d5", "f5"] : [], coords: false, width: 140 }) : ""}</div>`;
page(`<h2 class="ph">Hızlı Başvuru Kartı</h2>
<p class="note">Bu sayfayı buzdolabına ya da tahtanın yanına asabilirsiniz.</p>
<div class="qrgrid">
${pc("P", "Piyon", "İleri yürür, çapraz alır. İlk hamle 1–2 kare.", "1 puan", "pawn")}
${pc("R", "Kale", "Düz gider (yatay ve dikey).", "5 puan", "rook")}
${pc("B", "Fil", "Çapraz gider; rengini hiç değiştirmez.", "3 puan", "bishop")}
${pc("N", "At", "L çizer; taşların üzerinden atlar.", "3 puan", "knight")}
${pc("Q", "Vezir", "Düz + çapraz (kale + fil).", "9 puan", "queen")}
${pc("K", "Şah", "Her yöne 1 kare; tehdit altına giremez.", "paha biçilemez", "king")}
</div>
<div class="cols2">
<div class="box"><h4>Şahı kurtarmanın 3 yolu</h4><p>1. Kaç &nbsp; 2. Araya gir &nbsp; 3. Saldıranı al</p></div>
<div class="box"><h4>Özel hamleler</h4><p><b>Rok</b> (şah + kale) · <b>Terfi</b> (son sıradaki piyon) · <b>Geçerken alma</b> (hemen sonraki hamlede)</p></div>
<div class="box"><h4>Oyunun sonu</h4><p><b>Mat</b>: oyun biter, hamle yapan kazanır · <b>Pat</b>: berabere</p></div>
<div class="box"><h4>Görgü</h4><p>Tokalaş · Sessiz ol · Dokunduysan oyna · Sonuca saygı göster</p></div>
</div>`);

/* MİNİ SINAV */
const quiz = [
  ["Satrançta amaç nedir?", "Rakibin şahını mat etmek."],
  ["Tahtada kaç kare vardır?", "64."],
  ["Tahtayı kurarken sağ alt köşe hangi renk olmalı?", "Açık renk."],
  ["Merkez kareleri hangileri?", "d4, e4, d5, e5."],
  ["Piyon taşı nasıl alır?", "Çapraz."],
  ["Taşların üzerinden hangi taş atlar?", "At."],
  ["Vezir hangi iki taşın gücünü birleştirir?", "Kale ve fil."],
  ["Hangi taşın değeri “paha biçilemez”dir?", "Şah."],
  ["Kale 5 puan, at 3 puan. Atı verip kale alırsam kârlı mıyım?", "Evet (3 verip 5 alırsın)."],
  ["Şah çekilince ne yapmak zorundayız?", "Şahı kurtarmak (kaç, araya gir, al)."],
  ["Pat kazanmak mıdır?", "Hayır, beraberliktir."],
  ["Rok için şah ve kale nasıl olmalı?", "İkisi de hiç oynamamış, araları boş."],
  ["Piyon son sıraya varınca ne olur?", "İstediği taşa dönüşür (genelde vezir)."],
  ["Geçerken alma hakkı ne zaman kullanılır?", "Hemen sonraki hamlede."],
  ["Dokunulan taşla ne yapılır?", "Yasal hamlesi varsa oynamak zorundayız."],
];
page(`<h2 class="ph">Mini Sınav: 15 Soru</h2>
<p>Çocuğunuza soruları sırayla sorun. Her doğru cevap için ⭐ çizin; 12 yıldızı geçince tebrik edin! Cevaplar sağ sütunda.</p>
<table class="map quiz"><thead><tr><th>#</th><th>Soru</th><th>Cevap</th><th>⭐</th></tr></thead><tbody>${quiz.map(([q, a], i) => `<tr><td class="n">${i + 1}</td><td>${q}</td><td class="a">${a}</td><td class="chk">☆</td></tr>`).join("")}</tbody></table>`);

/* SÖZLÜK + SERTİFİKA */
const gl = [["Şah", "Oyundaki en önemli taş; mat olursa oyun biter."], ["Mat", "Şahın kurtulamayacağı şekilde tehdit edilmesi."], ["Pat", "Hamle yok ama şah tehditte değil; beraberlik."], ["Sütun", "Tahtada dikey sıra (a–h harfleri)."], ["Yatay", "Tahtada yatay sıra (1–8 sayıları)."], ["Merkez", "d4, e4, d5, e5 kareleri."], ["Terfi", "Son sıraya ulaşan piyonun başka bir taşa dönüşmesi."], ["Rok", "Şah ve kalenin tek hamlede birlikte oynaması."], ["Geçerken alma", "Rakip piyonu, iki kare atladığı hamlenin hemen ardından alma."], ["Takas", "İki tarafın birbirinin taşını alması."], ["Çapraz", "Köşegen yönü; fil ve vezir bu yönde gider."], ["Dokunulan taş", "Dokunduğun taşı oynama zorunluluğu."]];
page(`<h2 class="ph">Mini Sözlük</h2>
<dl class="gl">${gl.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
<div class="cert"><h3>🏅 Satranç Gelişim Belgesi</h3><p>_________________________ 21. haftaya kadar işlenen konuları evde tekrar etti.</p><p class="sig">Veli imzası: ____________ &nbsp;&nbsp;&nbsp; Öğretmen imzası: ____________</p></div>
<p class="foot">Sorularınız için öğretmeninizle iletişime geçebilirsiniz. Platform: <b>${SITE}</b></p>`);

const css = `
@page { size: A4; margin: 0 }
*{box-sizing:border-box}
html{ -webkit-print-color-adjust:exact; print-color-adjust:exact }
body{margin:0;font-family:"Avenir Next","Helvetica Neue",Arial,sans-serif;color:#222;font-size:9.6pt;line-height:1.38}
.page{width:210mm;height:297mm;padding:11mm 12mm;page-break-after:always;overflow:hidden;position:relative;background:#fff}
.page:after{content:attr(data-n);position:absolute;bottom:5mm;right:12mm;font-size:8pt;color:#999}
h2.ph{font-size:20pt;margin:0 0 6mm;color:#3b2a6b;border-bottom:3px solid #ffb020;padding-bottom:2mm}
h3.sec{margin:5mm 0 2mm;color:#7b5cf0;font-size:12pt}
h4{margin:0 0 2mm;font-size:11pt;color:var(--c,#3b2a6b)}
.note{font-size:8.5pt;color:#666}
.g{font-family:"Apple Symbols","Segoe UI Symbol","DejaVu Sans",sans-serif;font-size:1.4em;line-height:1}
.gw{color:#fff;-webkit-text-stroke:.8px #222}.gb{color:#222}
svg.board text.pc{font-family:"Apple Symbols","Segoe UI Symbol","DejaVu Sans",sans-serif;font-size:36px;text-anchor:middle;paint-order:stroke}
svg.board text.co{font-family:Arial,sans-serif;font-size:13px;fill:#5b3a1e;text-anchor:middle;font-weight:700}
/* kapak */
.cover-page{background:linear-gradient(160deg,#3b2a6b,#7b5cf0 60%,#2e9bf0);color:#fff;text-align:center;padding-top:28mm}
.bigpieces{font-family:"Apple Symbols",sans-serif;font-size:42pt;letter-spacing:6mm;opacity:.9}
.cover h1{font-size:40pt;line-height:1.05;margin:6mm 0 4mm}
.sub{font-size:14pt;opacity:.95;margin:0 0 12mm}
.cboard{display:inline-block;background:#fff;padding:5mm;border-radius:6mm;box-shadow:0 6px 24px #0005}
.who{position:absolute;left:0;right:0;bottom:22mm;font-size:12pt}
/* mektup */
p{margin:0 0 3mm}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:4mm 0}
.box{border:1.5px solid #e1d9f7;background:#faf8ff;border-radius:3mm;padding:3.5mm 4mm}
.box ul{margin:0;padding-left:4.5mm}.box li{margin-bottom:1.6mm}
.box p{margin:0}.box.wide{margin-top:4mm}.tip{background:#fff7e0;border-color:#ffd27a}
/* harita */
.legend{display:flex;gap:6mm;font-size:8.5pt;margin-bottom:3mm;flex-wrap:wrap}.legend i{display:inline-block;width:3mm;height:3mm;border-radius:50%;margin-right:1.5mm}
table.map{width:100%;border-collapse:collapse;font-size:9.2pt}
table.map th{background:#3b2a6b;color:#fff;text-align:left;padding:1.8mm 2.5mm}
table.map td{padding:1.7mm 2.5mm;border-bottom:1px solid #eee}
table.map td.n{font-weight:800;color:#fff;background:var(--c,#3b2a6b);text-align:center;width:13mm}
table.map td.k{color:#666;font-size:8.5pt}table.map td.chk{text-align:center;font-size:13pt;width:16mm}
table.quiz td.n{background:#3b2a6b}table.quiz td.a{color:#1b7f4b;font-weight:600}
table.routine td:first-child{font-weight:700;width:24mm}
/* hafta */
.page.weeks{display:flex;flex-direction:column;gap:5mm}.w21 .week{flex:none}.w21 .games{margin-top:0}
.week{flex:1;border:2px solid var(--c);border-radius:4mm;padding:0 0 2mm;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.week header{display:flex;align-items:center;gap:3mm;background:var(--c);color:#fff;padding:2.2mm 4mm}
.week header h3{margin:0;font-size:13.5pt;line-height:1.1}.week header small{opacity:.9;font-size:8pt}
.week .num{background:#fff;color:var(--c);font-weight:900;font-size:15pt;width:9.5mm;height:9.5mm;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
.week .emo{margin-left:auto;font-size:19pt;font-family:"Apple Symbols","Apple Color Emoji",sans-serif}
.top{display:grid;grid-template-columns:1fr auto;gap:5mm;padding:3.5mm 4mm 0}
.learn ul{margin:0 0 2mm;padding-left:4.5mm}.learn li{margin-bottom:1.4mm;font-size:10.4pt}
.gold{background:#fff6d6;border-left:3px solid #ffb020;padding:1.8mm 3mm;font-weight:700;font-size:10.4pt;border-radius:1mm}
.fig svg.board{width:36mm}.fig figure:only-child svg.board{width:52mm}.fig figure:first-child:nth-last-child(3) svg.board,.fig figure:nth-child(2):nth-last-child(2) svg.board,.fig figure:nth-child(3):last-child svg.board{width:30mm}.fig{display:flex;gap:2.5mm;align-items:flex-start;justify-content:center;min-width:38mm}
figure{margin:0;text-align:center}figcaption{font-size:8.3pt;color:#555;margin-top:.5mm;line-height:1.2;max-width:55mm}
.week .bottom{display:grid;grid-template-columns:1.35fr 1fr;gap:5mm;padding:3mm 4mm 0;flex:1}
.home ol{margin:0;padding-left:4.5mm}.home li{margin-bottom:1.8mm;font-size:10pt}
.qa p{margin:0 0 2.2mm;font-size:9.8pt;line-height:1.25}.qa span{color:#1b7f4b;font-weight:600}
.week footer{display:flex;justify-content:space-between;align-items:center;padding:0 4mm;font-size:8.2pt;color:#777}
.done{display:flex;align-items:center;gap:1.5mm;font-weight:600;color:#444}.done b{display:inline-block;width:3.6mm;height:3.6mm;border:1.4px solid var(--c);border-radius:1mm}
.route{display:flex;flex-direction:column;align-items:center;gap:.6mm;width:44mm;font-size:9.5pt}.route span{background:#eef7ff;border:1px solid #b9dcf7;border-radius:2mm;padding:1mm 3mm;width:100%;text-align:center}.route i{font-style:normal;color:#2e9bf0;font-weight:700;transform:rotate(90deg);line-height:1}
table.vals{border-collapse:collapse;text-align:center}table.vals td{font-size:26pt;padding:0 2mm}table.vals th{font-size:11pt;color:#12a594;padding:0 1mm;line-height:1.1}table.vals.sum th{font-size:7pt;color:#444}
ul.manners{list-style:none;margin:0;padding:0;font-size:10.5pt;line-height:2.1}
/* bulmaca */
.pzrow{display:flex;gap:4.5mm;flex-wrap:wrap}.pz{width:43mm}.pz svg.board{width:100%}.pz figcaption{font-size:8.3pt;max-width:none}.ans{color:#1b7f4b;font-weight:700;font-size:8pt}
.games{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin-bottom:5mm}.gm{border:1.5px solid #cfe9e3;background:#f2fbf8;border-radius:3mm;padding:3mm 4mm}.gm h4{color:#12a594}.gm p{margin:0;font-size:9pt}
/* hızlı başvuru */
.qrgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:3.5mm;margin-bottom:3mm}
.qr{border:1.5px solid #ddd;border-radius:3mm;padding:2.5mm;text-align:center;background:#fffdf7}.qr p{font-size:8.5pt;margin:1mm 0 1.5mm;min-height:9mm}
.qrh{display:flex;align-items:center;justify-content:center;gap:1.5mm;font-size:11pt}.qrh .val{font-size:8pt;background:#12a594;color:#fff;border-radius:4mm;padding:.3mm 2mm}
.gl{display:grid;grid-template-columns:30mm 1fr;gap:1.6mm 4mm;margin:0 0 6mm;font-size:9.4pt}.gl dt{font-weight:800;color:#7b5cf0}.gl dd{margin:0}
.cert{border:3px double #ffb020;border-radius:4mm;padding:6mm;text-align:center;background:#fffaf0;margin:6mm 0}.cert h3{margin:0 0 3mm;font-size:16pt;color:#b87500}.sig{margin-top:8mm}
.foot{text-align:center;color:#555;font-size:9pt}
`;
const body = pages.map((p, i) => p.replace('class="page ', `data-n="${i === 0 ? "" : i + 1}" class="page `)).join("\n");
writeFileSync(new URL("./kitapcik.html", import.meta.url), `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Satranç Veli Kitapçığı (1–21. Hafta)</title><style>${css}</style></head><body>${body}<script>var n=location.hash.slice(1);if(n){document.querySelectorAll(".page").forEach(function(p,i){if(i+1!=n)p.style.display="none"})}</script></body></html>`);
console.log("sayfa:", pages.length);
