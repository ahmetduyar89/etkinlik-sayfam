// A fold reflects each moving piece across the perpendicular bisector of
// the source and destination. Both diagrams therefore share one paper state.
const diamond = [[100,20],[180,100],[100,180],[20,100]];
const layer = (points, front = false) => ({points, front});
const sheet = () => [layer(diamond)];
const plainStep = (title, text, before, after, arrows = [], creases = []) =>
    ({title, text, before, after, arrows, creases});

function fold(model, title, text, from, to, behind = false) {
    const before = model.steps.at(-1)?.after ?? sheet();
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const lengthSquared = dx * dx + dy * dy;
    const distance = ([x,y]) => ((x-(from[0]+to[0])/2)*dx + (y-(from[1]+to[1])/2)*dy) / lengthSquared;
    const fixed = [], moving = [], intersections = [];
    for (const face of before) {
        const stay = [], turn = [];
        face.points.forEach((a,i) => {
            const b = face.points[(i+1) % face.points.length];
            const da = distance(a), db = distance(b);
            if (da >= -1e-8) stay.push(a);
            if (da <= 1e-8) turn.push(a);
            if (Math.abs(da) < 1e-8) intersections.push(a);
            if (da * db < -1e-12) {
                const t = da / (da-db);
                const hit = [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];
                stay.push(hit); turn.push(hit); intersections.push(hit);
            }
        });
        if (stay.length >= 3) fixed.push(layer(stay,face.front));
        if (turn.length >= 3) moving.push(layer(turn.map(p => {
            const d = 2 * distance(p);
            return [p[0]-d*dx,p[1]-d*dy];
        }), !face.front));
    }
    intersections.sort((a,b) => (a[0]-b[0])*dy - (a[1]-b[1])*dx);
    moving.reverse();
    const after = behind ? [...moving,...fixed] : [...fixed,...moving];
    model.steps.push(plainStep(title,text,before,after,[[from,to]],[[intersections[0],intersections.at(-1)]]));
    return {fixed, moving};
}

const model = (name,level,color,pale) => ({name,level,color,pale,steps:[]});
const dog = model('Köpek yüzü','Basit','#dd9d57','#fff0ce');
fold(dog,'Üst köşeyi aşağı indir','Kareyi bir köşesi sana bakacak şekilde yerleştir. Açık yüz üstteyken üst köşeyi alt köşeyle birleştir.',[100,20],[100,180]);
fold(dog,'Sol kulağı katla','Sol ucu aşağı doğru katla. Kulağın ucu, üçgenin sol kenarının biraz dışına taşsın.',[20,100],[49,144]);
fold(dog,'Sağ kulağı eşleştir','Sağ ucu da aşağı katla. İki kulağın uçlarını aynı hizaya getir.',[180,100],[151,144]);
fold(dog,'Çeneyi şekillendir','Alttaki sivri ucun iki katını birlikte yukarı kıvır. Yüzü tamamlamak için kalemle iki göz ve bir burun çiz.',[100,180],[100,158]);
dog.decoration='<g fill="#513b31"><circle cx="78" cy="133" r="3"/><circle cx="122" cy="133" r="3"/><path d="M94 149 Q100 146 106 149 L100 155Z"/></g>';

const tulip = model('Lale','Basit','#ed877d','#ffd6c7');
fold(tulip,'Üçgeni oluştur','Açık yüzü yukarı bakan karenin alt köşesini üst köşeye götür. Uzun kenar aşağıda kalsın.',[100,180],[100,20]);
fold(tulip,'Sol taç yaprağı kaldır','Sol köşeyi sağa ve yukarı katla. Ucu, ortadaki sivri ucun solunda kalsın.',[20,100],[65,32]);
fold(tulip,'Sağ taç yaprağı kaldır','Sağ köşeyi de aynı yüksekliğe katla. Üstte üç ayrı uç görmelisin.',[180,100],[135,32]);
fold(tulip,'Çiçeğin tabanını düzelt','En alttaki yatay kenarı yaklaşık bir parmak genişliğinde arkaya katla.',[100,100],[100,86],true);

const heart = model('Kalp','Orta','#e47f92','#ffe0de');
fold(heart,'Üst ucu merkeze getir','Açık yüz üstteyken karenin üst ucunu kâğıdın tam ortasına katla. Ortayı bulmak için karşılıklı köşeleri önce hafifçe birleştirip açabilirsin.',[100,20],[100,100]);
fold(heart,'Alt ucu üst kenara taşı','Alttaki köşeyi ilk katın oluşturduğu yatay kenarın ortasına kadar kaldır.',[100,180],[100,60]);
fold(heart,'Sol yarıyı yukarı kaldır','Alt yatay kenarın orta noktasını sabit tut. Kenarın sol yarısını yukarı katlayıp dikey orta çizgiyle hizala.',[20,100],[80,40]);
fold(heart,'Sağ yarıyı yukarı kaldır','Sağ yarıyı da aynı şekilde katla. Alt kenarın iki yarısı ortada yan yana gelmeli.',[180,100],[120,40]);
fold(heart,'Üst uçları yumuşat','İki üst köşeyi aynı yükseklikten ayrı ayrı arkaya kıvır.',[80,40],[80,54],true);
heart.steps.at(-1).creases = [[[73,47],[87,47]],[[113,47],[127,47]]];
heart.steps.at(-1).arrows.push([[120,40],[120,54]]);
fold(heart,'Sol köşeyi kısalt','Kalbin sol dış köşesini küçük bir üçgen oluşturacak şekilde arkaya katla.',[50,70],[64,70],true);
fold(heart,'Sağ köşeyi kısalt','Sağ dış köşeyi de aynı genişlikte arkaya kıvır ve katları bastır.',[150,70],[136,70],true);

const mark = model('Köşe ayracı','Orta','#74b3ac','#d8eee0');
fold(mark,'Karenin iki ucunu birleştir','Açık yüz yukarıdayken alt köşeyi üst köşeye katla. Üçgenin uzun kenarını kendine çevir.',[100,180],[100,20]);
const triangle = mark.steps[0].after;
const pocket = [layer([[20,100],[100,20],[180,100]],false),layer([[20,100],[60,60],[140,60],[180,100]],true),layer([[60,60],[140,60],[100,100]],false)];
mark.steps.push(plainStep('Cebin ağzını hazırla','Üst uçtaki iki katı ayır. Yalnızca sana yakın olan katın ucunu alt kenarın ortasına indir.',triangle,pocket,[[[100,20],[100,100]]],[[[60,60],[140,60]]]));
fold(mark,'Sol kanadı kaldır','Sol köşeyi en üstteki uca götür. Alt kenarın sol yarısı ortadaki dikey çizgiye oturur.',[20,100],[100,20]);
fold(mark,'Sağ kanadı kaldır','Sağ köşeyi de üst uca katla. Şimdi iki kanadın uçları tepede üst üste gelir.',[180,100],[100,20]);
const wings = mark.steps.at(-1).after;
const base = layer([[100,20],[140,60],[100,100],[60,60]]);
const leftTucked = [base,layer([[60,60],[100,100],[100,60]],true),layer([[100,20],[140,60],[100,100]],true)];
const tucked = [base,layer([[60,60],[100,100],[100,60]],true),layer([[100,60],[100,100],[140,60]],true)];
mark.steps.push(plainStep('Sol kanadı cebe sok','Sol kanadın tepe ucunu öne eğ. Yatay ağızdan içeri kaydırıp cebin dibine kadar it ve bastır.',wings,leftTucked,[[[98,22],[96,87]]],[[[60,60],[100,60]]]));
mark.steps.push(plainStep('Sağ kanadı cebe sok','Sağ kanadı da aynı ağızdan içeri katla. Ayracı kullanmak için bir kitap sayfasının köşesini cebin içine kaydır.',leftTucked,tucked,[[[102,22],[104,87]]],[[[100,60],[140,60]]]));

// Fold one loose flap while the other layers stay in place.
function foldFlap(m, title, text, from, to, faceIndex, behind = false) {
    const before = m.steps.at(-1).after;
    const piece = {steps: [{after: [before[faceIndex]]}]};
    fold(piece, title, text, from, to, behind);
    const step = piece.steps.at(-1);
    const [first, second] = step.after;
    const fixed = [...before.slice(0,faceIndex), behind ? second : first, ...before.slice(faceIndex+1)];
    const after = behind ? [first,...fixed] : [...fixed,second];
    m.steps.push({...step, before, after});
}

const cone = model('Dondurma külahı','Basit','#cb9159','#fff0d3');
const kiteY = 180 - 80 * Math.SQRT2;
fold(cone,'Sol kenarı ortaya getir','Bir köşe sana baksın. Sol köşeyi sağa katlayarak sol alt kenarı dikey orta çizgiyle hizala. Alt uç yerinde kalsın.',[20,100],[100,kiteY]);
fold(cone,'Külahı daralt','Sağ alt kenarı da orta çizgiye getir. İki uzun kenar, külahın sivri ucundan başlayarak yan yana gelmeli.',[180,100],[100,kiteY]);
fold(cone,'Dondurmanın tepesini düzleştir','En üstteki sivri ucu arkaya kıvır. Üstte kalan açık renkli alana dilersen renkli tanecikler çiz.',[100,20],[100,44],true);
cone.decoration='<g stroke-linecap="round" stroke-width="3"><path stroke="#b55264" d="m93 46 3 2 m9 9 3 -2"/><path stroke="#538679" d="m103 42 2 3 m-17 14 3 -1"/></g>';

const envelope = model('Mektup zarfı','Basit','#a395d4','#eee9ff');
fold(envelope,'Sol köşeyi ortaya getir','Kareyi bir köşesi yukarı bakacak şekilde koy. Sol köşeyi kâğıdın merkezine katla.',[20,100],[100,100]);
fold(envelope,'Sağ köşeyi buluştur','Sağ köşeyi de merkeze katla. İki ucun birbirine değdiğini kontrol et.',[180,100],[100,100]);
fold(envelope,'Alt kapağı kaldır','Alt köşeyi iki ucun birleştiği noktanın biraz üstüne katla. Küçük bir notu ortadaki katların arasına yerleştirebilirsin.',[100,180],[100,90]);
fold(envelope,'Zarfı kapat','Üst köşeyi aşağı katlayıp alt kapağın üzerine yatır. İstersen birleşme yerine bir çıkartma yapıştır.',[100,20],[100,111]);

const cup = model('Kâğıt bardak','Orta','#70a7c4','#e0f1f7');
fold(cup,'Üçgenle başla','Alt köşeyi üst köşeye katla. Üçgenin uzun kenarı sana baksın.',[100,180],[100,20]);
const rimY = 100 - 80 * (2 - Math.SQRT2);
const rightRim = [80+rimY,rimY], leftRim = [120-rimY,rimY];
fold(cup,'Sol köşeyi karşı kenara katla','Sol köşeyi sağ eğik kenara taşı. Katlanan parçanın üst kenarı, üçgenin tabanına paralel olmalı.',[20,100],rightRim);
fold(cup,'Sağ köşeyi sola getir','Sağ köşeyi, ilk katın yatay üst kenarının sol ucuna getir. Katların üst kenarları aynı hizada olsun.',[180,100],leftRim);
const lip = [100,2*rimY-20];
foldFlap(cup,'Ön dudağı indir','Tepedeki iki katı ayır. Yalnızca öndeki üçgeni, yan kanatların üst kenarı boyunca kendine doğru katla.',[100,20],lip,1);
foldFlap(cup,'Arka dudağı indir','Tepede kalan üçgeni aynı çizgiden arkaya katla. Bardağın ağzını açmak için üstteki iki dudağı hafifçe birbirinden ayır.',[100,20],lip,0,true);

const frameModel = model('Kare çerçeve','Orta','#68aa91','#e3f1d4');
const corners = [
    ['üst',[100,20],[100,60]], ['sağ',[180,100],[140,100]],
    ['alt',[100,180],[100,140]], ['sol',[20,100],[60,100]],
];
for (const [side,tip] of corners) {
    const label = side[0].toLocaleUpperCase('tr') + side.slice(1);
    fold(frameModel,label+' köşeyi merkeze getir',
        label+' ucu karenin tam ortasına katla. '+(side==='üst'?'Merkezi bulmak için karşılıklı köşeleri hafifçe birleştirip açabilirsin.':'Önceki uçları yerinde tut.'),tip,[100,100]);
}
// Each inward fold leaves its flap on top of the backing sheet, in corner order.
// Fold the loose tips back toward the middle of their respective edges.
for (let i=corners.length-1; i>=0; i--) {
    const [side,,mid] = corners[i];
    const label = side[0].toLocaleUpperCase('tr') + side.slice(1);
    foldFlap(frameModel,label+' kanadı geri katla',
        'Ortada buluşan uçlardan '+side+' kanadın ucunu kaldır. Bu ucu kendi dış kenarının ortasına değdirip katı bastır.'+
        (i===0?' Ortada kalan kareye küçük bir resim çizebilirsin.':''),[100,100],mid,i+1);
}

// Some traditional models start by stacking both side corners on the apex.
function cornerFlaps(m, pointsDown) {
    const tip = [100, pointsDown ? 180 : 20];
    const direction = pointsDown ? 'alt' : 'üst';
    fold(m,'Üçgeni hazırla', 'Açık yüzü yukarı çevir. '+(pointsDown ? 'Üst köşeyi alt' : 'Alt köşeyi üst')+' köşeye götür ve uzun kenarı bastır.',[100,200-tip[1]],tip);
    fold(m,'Sol köşeyi hizala','Üçgenin sol ucunu '+direction+' köşeye getir. Kat izini parmağınla düzleştir.',[20,100],tip);
    fold(m,'Sağ köşeyi hizala','Sağ ucu da '+direction+' köşeye katla. Ortada yan yana duran iki kanat oluşur.',[180,100],tip);
    const layers = m.steps.at(-1).after;
    return {base:layers.slice(0,2), left:layers.slice(2,4), right:layers.slice(4)};
}

// Fold the selected packet as a unit. The turned pieces land on the visible face.
function turnPacket(m, packet, title, text, from, to) {
    const before = m.steps.at(-1).after;
    const local = {steps:[{after:packet}]};
    const {fixed,moving} = fold(local,title,text,from,to);
    const after = before.filter(face => !packet.includes(face));
    after.splice(before.indexOf(packet[0]),0,...fixed);
    after.push(...moving);
    m.steps.push({...local.steps.at(-1),before,after});
    return moving;
}

const cat = model('Kedi yüzü','Basit','#d39864','#ffebcf');
cat.source = 'https://origami.me/cat-face/';
const catParts = cornerFlaps(cat,true);
const catLeft = turnPacket(cat,catParts.left,'Sol kulağı kaldır','Altta buluşan uçlardan soldakini kaldırıp sola aç. Ucu, karenin üst köşesinden biraz yukarı çıksın.',[100,180],[63,94]);
const catRight = turnPacket(cat,catParts.right,'Sağ kulağı kaldır','Sağ kanadı sağa açarak yukarı katla. İki kulağın yüksekliğini karşılaştır.',[100,180],[137,94]);
const forehead = cat.steps.at(-1).after.filter(face => !catLeft.includes(face) && !catRight.includes(face));
turnPacket(cat,forehead,'Alnı düzleştir','Kulakları yerinde tut. Aralarındaki sivri köşeyi aşağı katlayarak düz bir alın oluştur.',[100,100],[100,128]);
const catBack = cat.steps.at(-1).after;
const catFront = catBack.slice().reverse().map(face => layer(face.points.map(([x,y])=>[200-x,y]),!face.front));
cat.steps.push(plainStep('Yüzü tamamla','Kâğıdı sağdan sola çevir. Düz yüze iki göz, küçük bir burun ve bıyıklar çiz.',catBack,catFront,[[[137,115],[63,115]]]));
cat.decoration='<g fill="#533c34"><circle cx="84" cy="136" r="2.8"/><circle cx="116" cy="136" r="2.8"/><path d="m95 146 10 0 -5 5z"/></g><path d="m89 149 -13 -3 m13 6 -11 1 m33 -4 13 -3 m-13 6 11 1" stroke="#533c34" fill="none" stroke-linecap="round"/>';

const cicada = model('Ağustos böceği','Basit','#87a762','#edf1bf');
cicada.source = 'https://origami.me/cicada/';
const bugParts = cornerFlaps(cicada,false);
turnPacket(cicada,bugParts.left,'Sol kanadı aç','Üstteki sol kanadı aşağı ve biraz sola yatır. Ucu gövdenin sol alt kenarını geçsin.',[100,20],[76,99]);
turnPacket(cicada,bugParts.right,'Sağ kanadı aç','Diğer kanadı aşağı ve sağa yatır. Kanat uçları aynı yükseklikte olsun.',[100,20],[124,99]);
turnPacket(cicada,[bugParts.base[1]],'İlk yakayı katla','Tepede kalan iki kattan öndekini ayır. Ucu iki kanadın arasına gelecek şekilde aşağı katla.',[100,20],[100,77]);
turnPacket(cicada,[bugParts.base[0]],'İkinci yakayı katla','Arkada kalan ucu da öne indir. İlk ucun biraz üstünde durunca iki renkli bir şerit görünür.',[100,20],[100,67]);
fold(cicada,'Baş kısmını oluştur','Ortadaki üst kenarı iki katıyla birlikte aşağı kıvır. Küçük bir baş oluşana kadar bastır.',[100,43.5],[100,54.5]);
fold(cicada,'Sol yanı daralt','Gövdenin en soldaki köşesini küçük bir üçgen halinde arkaya kıvır.',[60,60],[72,60],true);
fold(cicada,'Sağ yanı daralt','Sağ köşeyi de aynı genişlikte arkaya katla. İki kanat aşağıya bakmalı.',[140,60],[128,60],true);

const helmet = model('Samuray miğferi','Basit','#788fc2','#ffe7a1');
helmet.source = 'https://origami.me/samurai-helmet/';
const capParts = cornerFlaps(helmet,true);
const hornLeft = turnPacket(helmet,capParts.left,'Sol kanadı yukarı katla','Alt uçta duran sol kanadı kaldır. Ucunu tam üst köşeye değdir.',[100,180],[100,100]);
const hornRight = turnPacket(helmet,capParts.right,'Sağ kanadı yukarı katla','Sağ kanatla aynı katı yap. İki kanadın iç kenarları ortada birleşsin.',[100,180],[100,100]);
turnPacket(helmet,hornLeft,'Sol boynuzu aç','Merkezi sabit tutarak sol kanadın üst ucunu sola doğru katla.',[100,100],[68,116]);
turnPacket(helmet,hornRight,'Sağ boynuzu aç','Sağ kanadın üst ucunu sağa katla. İki boynuzun açısını eşleştir.',[100,100],[132,116]);
turnPacket(helmet,[capParts.base[1]],'Ön siperi kaldır','Alttaki iki kattan öndekini yukarı katla. Ucu boynuzların arasına gelsin. Kat izi yan köşelerin biraz altında kalsın.',[100,180],[100,116]);
const brimStep = helmet.steps.at(-1);
const brimFaces = brimStep.after.filter(face => !brimStep.before.includes(face));
turnPacket(helmet,brimFaces,'Siperin kenarını kıvır','Arkada sarkan üçgeni serbest bırak. Ön siperin alt şeridini iki yan köşeyi birleştiren çizgiden yukarı kıvır.',[100,148],[100,132]);
fold(helmet,'Alt üçgeni yerleştir','Sarkan üçgeni arkaya katla. Miğferi açmak için alt kenardaki katları hafifçe ayır ve üçgeni içeri yatır.',[100,180],[100,100],true);

const models = [dog,tulip,cone,envelope,cat,cicada,helmet,heart,mark,cup,frameModel];
const points = coords => coords.map(p=>p.join(',')).join(' ');
function frame(faces) {
    const vertices = faces.flatMap(face => face.points);
    const xs = vertices.map(p => p[0]), ys = vertices.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const size = Math.max(right-left, bottom-top) * 1.21;
    return [(left+right-size)/2,(top+bottom-size)/2,size,size].join(' ');
}
function diagram(m, faces, guides, finished = false, view = frame(faces)) {
    const paper = faces.map(f=>`<polygon points="${points(f.points)}" fill="${f.front ? m.color : m.pale}" stroke="#475450" stroke-width="1.35" stroke-linejoin="round"/>`).join('');
    const creases = (guides?.creases ?? []).map(pair=>`<polyline points="${points(pair)}" fill="none" stroke="#303f42" stroke-width="2" stroke-dasharray="4 3"/>`).join('');
    const arrows = (guides?.arrows ?? []).map(([a,b])=>{
        const dx=b[0]-a[0], dy=b[1]-a[1];
        const cx=(a[0]+b[0])/2+dy*.19, cy=(a[1]+b[1])/2-dx*.19;
        const angle=Math.atan2(b[1]-cy,b[0]-cx)*180/Math.PI;
        return `<g stroke="#116185" stroke-width="2.7" fill="none"><path d="M${a} Q${cx},${cy} ${b}"/><path transform="translate(${b}) rotate(${angle})" d="M-6,-3 L0,0 -6,3"/></g>`;
    }).join('');
    return `<svg viewBox="${view}" aria-hidden="true">${paper}${finished ? m.decoration ?? '' : ''}${creases}${arrows}</svg>`;
}
let selected = 0, index = 0;
const modelsEl = document.querySelector('#models');
models.forEach((m,i)=>{
    const button = document.createElement('button');
    button.className = 'model';
    button.innerHTML = diagram(m,m.steps.at(-1).after,null,true)+`<strong>${m.name}</strong><small>${m.level} · ${m.steps.length} adım</small>`;
    button.onclick = ()=>{selected=i; index=0; render();};
    modelsEl.append(button);
});
const prev = document.querySelector('#prev'), next = document.querySelector('#next');
function render(){
    const m = models[selected], step = m.steps[index], last = index === m.steps.length-1;
    const view = frame([...step.before,...step.after]);
    Array.from(modelsEl.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    document.querySelector('#lesson').innerHTML = `<h2>${m.name}</h2><p class="counter">Adım ${index+1} / ${m.steps.length}</p><h3>${step.title}</h3><p>${step.text}</p><div class="boards"><figure><figcaption>Katlama yönü</figcaption>${diagram(m,step.before,step,false,view)}</figure><figure><figcaption>${last?'Bitmiş model':'Katladıktan sonra'}</figcaption>${diagram(m,step.after,null,last,view)}</figure></div><p class="legend">Kesik çizgi kat yerini, mavi ok hareket yönünü gösterir.</p>${m.source ? `<p class="legend">Geleneksel model · <a href="${m.source}" target="_blank" rel="noopener noreferrer">Origami.me üzerinde ${m.name} anlatımı</a></p>` : ''}`;
    prev.disabled = index===0;
    next.textContent = last?'Baştan başla ↺':'Sonraki adım →';
}
prev.onclick = ()=>{if(index>0) index--; render();};
next.onclick = ()=>{index=(index+1)%models[selected].steps.length; render();};
render();
