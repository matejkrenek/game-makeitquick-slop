// Versions of the game and what is new in each, for the player, the newest first. The first one is the version of the game: the main menu shows it and the screen Changes lists them all (menu/changes.js).
// Every change that a player can notice belongs here, the rule is in AGENTS.md. Each one is written as [English, Czech]. After a change run `npm run changelog`
export default [
  { version: '0.154.1', date: '2026-12-27', changes: [
    ['Zombies no longer turn into black silhouettes in the middle of a game', 'Zombíci se už uprostřed hry nezmění v černé siluety']
  ] },
  { version: '0.154.0', date: '2026-12-27', changes: [
    ['Show FPS now shows the course of the whole game: a graph with every drop, the average, 1% and 0.1% low and the slowest picture', 'Ukazovat FPS teď ukáže průběh celé hry: graf se všemi propady, průměr, 1% a 0.1% low a nejdelší snímek']
  ] },
  { version: '0.153.0', date: '2026-12-26', changes: [
    ['Zombies with friends: when somebody gets a friend up, both of them see a bar with who it is and how long it still takes', 'Zombíci s kamarády: když někdo zvedá kamaráda, oba vidí ukazatel, o koho jde a jak dlouho to ještě potrvá']
  ] },
  { version: '0.152.0', date: '2026-12-26', changes: [
    ['Zombies with friends: beside each friend you see their level, upgrades, how full their focus is, money and rounds', 'Zombíci s kamarády: u každého kamaráda vidíš jeho úroveň, vylepšení, jak má plný fokus, peníze a náboje']
  ] },
  { version: '0.151.0', date: '2026-12-26', changes: [
    ['Four new upgrades against zombies for quicker levels: Quick learner, Head count, Hard knocks and Homework', 'Čtyři nová vylepšení proti zombíkům na rychlejší úrovně: Chytrá hlava, Počítání hlav, Škola života a Domácí úkol'],
    ['Seven new upgrades for fighting by hand and foot: more damage, further throws, health and stronger weapons for a kill, a guard after a blow, and a kill that knocks others down', 'Sedm nových vylepšení na boj rukama a nohama: větší poškození, delší odhození, životy a silnější zbraně za zabití, kryt po ráně a zabití, které srazí ostatní']
  ] },
  { version: '0.150.6', date: '2026-12-26', changes: [
    ['Loading of a mode is gentler on the graphics card, so the browser on Windows should fail less often', 'Načítání módu je šetrnější ke grafické kartě, takže by prohlížeč ve Windows měl míň často spadnout']
  ] },
  { version: '0.150.5', date: '2026-12-26', changes: [
    ['The game starts also in the first minutes after a new version comes out', 'Hra se spustí i v prvních minutách po vydání nové verze']
  ] },
  { version: '0.150.4', date: '2026-12-26', changes: [
    ['Zombies load much faster, the Skyscraper above all, and other modes a little too', 'Zombíci se načítají mnohem rychleji, hlavně Mrakodrap, a trochu i ostatní módy'],
    ['Whoever comes to a friend against zombies waits for one map only, before it was made twice', 'Kdo jde za kamarádem na zombíky, čeká jen na jednu mapu, dřív se mu stavěla dvakrát']
  ] },
  { version: '0.150.3', date: '2026-12-26', changes: [
    ['The game needs less room on the graphics card: only the mode you play is kept there, so the browser should fail less often and leave a white screen', 'Hra potřebuje míň místa na grafické kartě: drží na ní jen mód, který hraješ, takže by prohlížeč měl míň často selhat a nechat bílou obrazovku'],
    ['When the browser loses the graphics card, the picture comes back by itself, and if it cannot, the game says what to do', 'Když prohlížeč přijde o grafickou kartu, obraz se sám vrátí, a když to nejde, hra řekne, co s tím'],
    ['The menu says when the browser draws without your graphics card and how to repair it', 'Menu řekne, když prohlížeč kreslí bez tvojí grafické karty, a jak to spravit']
  ] },
  { version: '0.150.2', date: '2026-12-26', changes: [
    ['Desert town: beams of houses no longer stick out through the awnings over doors, and each kind of market stall has its own cloth on the counter', 'Pouštní město: trámy domů už netrčí skrz plátěné stříšky nade dveřmi a každý druh stánku má na pultu jinou látku']
  ] },
  { version: '0.150.1', date: '2026-12-26', changes: [
    ['Desert town: rugs in houses no longer sink into the floor', 'Pouštní město: koberce v domech se už nepropadají do podlahy'],
    ['Desert town: each rug has its own pattern', 'Pouštní město: koberce mají různé vzory']
  ] },
  { version: '0.150.0', date: '2026-12-26', changes: [
    ['The map Desert town is back and more than twice as large: three streets, four houses to walk through and two courtyards, with room for five players and for 2v2', 'Mapa Pouštní město je zpátky a víc než dvakrát větší: tři ulice, čtyři průchozí domy a dva dvory, s místem pro pět hráčů i pro 2v2'],
    ['Desert town: detailed houses with real doors and shutters, broken walls of mud bricks, market stalls, a well, carts with goods, jars, rugs and palms', 'Pouštní město: detailní domy se skutečnými dveřmi a okenicemi, zbořené zdi z hliněných cihel, stánky, studna, vozíky se zbožím, džbány, koberce a palmy']
  ] },
  { version: '0.149.3', date: '2026-12-26', changes: [
    ['Skyscraper runs faster: things far away are drawn simpler one by one and those out of the picture are left out, it looks the same', 'Mrakodrap běží rychleji: vzdálené věci se kreslí jednodušeji, každá zvlášť, a co není vidět, se vynechá. Vypadá stejně']
  ] },
  { version: '0.149.2', date: '2026-12-26', changes: [
    ['Every map has a new picture for its loading, in 4K, as it looks now and with much more of the map in it', 'Každá mapa má nový obrázek při načítání, ve 4K, podle toho, jak teď vypadá, a je na něm z mapy mnohem víc']
  ] },
  { version: '0.149.1', date: '2026-12-26', changes: [
    ['Skyscraper: about half as many things stand on a floor and far fewer small ones lie around, so there is more room to run', 'Mrakodrap: na patře stojí asi o polovinu míň věcí a povaluje se mnohem míň drobností, takže je víc místa na pohyb'],
    ['Zombies that end up shut in behind something climb out of there', 'Zombíci, kteří uvíznou zavření za nějakou věcí, z ní vylezou']
  ] },
  { version: '0.149.0', date: '2026-12-26', changes: [
    ['Skyscraper: the hospital next door has a lit emergency entrance, real windows with rooms behind them, and a roof with a helipad and a sign', 'Mrakodrap: nemocnice vedle má osvětlený vchod pro sanitky, skutečná okna s pokoji za nimi a střechu s heliportem a nápisem'],
    ['Skyscraper and hospital: cars down in the city have see-through and broken windows, seats inside, open doors, dents, rust and luggage on the roof. The higher you are, the simpler they get, so the city costs less up there', 'Mrakodrap a nemocnice: auta dole ve městě mají průhledná i rozbitá skla, sedačky, otevřené dveře, promáčkliny, rez a zavazadla na střeše. Čím výš jsi, tím jsou jednodušší, takže tam město bere míň výkonu']
  ] },
  { version: '0.148.4', date: '2026-12-26', changes: [
    ['Skyscraper: detailed air ducts that nobody ever sealed, on the floor and under the ceiling, one can look and shoot into their open ends', 'Mrakodrap: detailní vzduchotechnika, kterou už nikdo neutěsnil, na zemi i pod stropem, do otevřených konců je vidět a dá se do nich střílet'],
    ['New coils of cable, wire and conduit that are really wound, a box of pipe fittings, rolls of glass wool in printed film, one of them open, and foam on the pipes', 'Nové opravdu navinuté cívky kabelů, drátů a chrániček, krabice s trubkovými spojkami, role skelné vaty v potištěné fólii, některé otevřené, a pěna na trubkách']
  ] },
  { version: '0.148.3', date: '2026-12-26', changes: [
    ['Skyscraper: a forklift with levers, chains and a bottle of gas, a dented skip full of rubble and a water tank where you see how much is left. Bullets fly through where there is nothing', 'Mrakodrap: vysokozdvižný vozík s pákami, řetězy a plynovou lahví, otlučený kontejner plný suti a nádrž, na které je vidět, kolik je v ní vody. Kulky proletí tam, kde nic není'],
    ['Skyscraper: the red pipes under the ceiling are held together by couplings with bolts', 'Mrakodrap: červené trubky pod stropem drží pohromadě spojky se šrouby']
  ] },
  { version: '0.148.2', date: '2026-12-26', changes: [
    ['Skyscraper: barriers, the cage with gas bottles, cones, tins of paint, shovels and the weights on the tarpaulins are drawn in detail and in more kinds. Bullets go through the wire of the cage and over the slopes of a barrier', 'Mrakodrap: zábrany, klec s plynovými lahvemi, kužely, plechovky s barvou, lopaty a závaží na plachtách jsou detailní a je jich víc druhů. Střely proletí drátem klece i kolem šikmých stěn zábran']
  ] },
  { version: '0.148.1', date: '2026-12-26', changes: [
    ['Skyscraper: the lift shaft has real lift doors on two sides instead of boards. One pair is shut and still in its blue film, the other stands ajar on a chain and you can look and shoot into the dark shaft', 'Mrakodrap: výtahová šachta má na dvou stranách místo prken skutečné dveře výtahu. Jedny jsou zavřené a ještě v modré fólii, druhé jsou pootevřené na řetězu a dá se jimi koukat i střílet do tmavé šachty'],
    ['Skyscraper: a detailed deck to run over, with planks, beams and posts of a scaffold. Bullets fly under it between the posts', 'Mrakodrap: detailní pódium na přebíhání z fošen, nosníků a stojek lešení. Kulky pod ním prolétnou mezi stojkami']
  ] },
  { version: '0.148.0', date: '2026-12-26', changes: [
    ['Zombies: the film at the end and its replays play the main theme, and it ends when you fall. Saved videos sound the same', 'Zombíci: ve filmu na konci hry i v jeho záznamech hraje hlavní téma a skončí, když padneš. Stažená videa zní stejně']
  ] },
  { version: '0.147.0', date: '2026-12-26', changes: [
    ['Combos: every move adds less and the highest combo is ×4 instead of ×5, so it takes a long and varied line to get there', 'Komba: každý trik přidá míň a nejvyšší kombo je ×4 místo ×5, takže je na něj potřeba dlouhá a pestrá série'],
    ['Combos: wall jumps and wall runs can follow each other from wall to wall as long as you want, repeating them no longer ends the combo. Three of anything else in a row still do', 'Komba: odrazy od zdi a běhy po zdi na sebe můžou navazovat ze zdi na zeď, jak dlouho chceš, jejich opakování už kombo neukončí. Třikrát cokoli jiného za sebou ho ukončí dál'],
    ['Achievements for combos ask for ×1.5, ×2 and ×3 now. What you have already earned stays yours', 'Achievementy za komba teď chtějí ×1.5, ×2 a ×3. Co už máš splněné, ti zůstává']
  ] },
  { version: '0.146.0', date: '2026-12-26', changes: [
    ['Skyscraper: you begin at the bottom, right over the street with cars, tents and zombies, and every ride takes you higher over the city. A new game starts down there again', 'Mrakodrap: začínáš dole, kousek nad ulicí s auty, stany a zombíky, a každá jízda výtahem tě vyveze výš nad město. Nová hra začíná zase tam dole'],
    ['Skyscraper and hospital: cars and zombies down in the city no longer vanish, and no dark or pale patches lie on the ground', 'Mrakodrap a nemocnice: auta a zombíci dole ve městě už nemizí a na zemi neleží tmavé ani bledé plochy']
  ] },
  { version: '0.145.2', date: '2026-12-26', changes: [
    ['Zombies start again on every map, they stopped with "This did not load"', 'Zombíci se zase spustí na všech mapách, končili hláškou „Tohle se nenačetlo“']
  ] },
  { version: '0.145.1', date: '2026-12-26', changes: [
    ['Replays: shots through your own eyes show your whole arms again, not only the gloves, also in the film after you die', 'Záznamy: v záběrech tvýma očima jsou zase vidět celé ruce, ne jen rukavice, i ve filmu po tvé smrti']
  ] },
  { version: '0.145.0', date: '2026-12-26', changes: [
    ['Skyscraper: the stairs behind the gates lead up to a floor above, with a ceiling, rails and a door nailed shut, and its hole is half covered with boards', 'Mrakodrap: schody za branami vedou do patra nad nimi, se stropem, zábradlím a zatlučenými dveřmi, a jeho otvor je napůl zakrytý prkny'],
    ['The stairs themselves are detailed: every step has its own edge, screws, chips and dirt, the rails are screwed to them', 'Samotné schody jsou propracované: každý má svou hranu, šrouby, otlučená místa a špínu, zábradlí je k nim přišroubované'],
    ['New models of the wheelbarrow, hollow blocks, walls laid of them, bags of cement, pallets of bags, planks and crates, on the stairs and on every floor', 'Nové modely kolečka, tvárnic, zdí z nich, pytlů s cementem, palet s pytli, prken a beden, na schodech i po všech patrech']
  ] },
  { version: '0.144.1', date: '2026-12-26', changes: [
    ['Skyscraper: detailed barrels. Oil with a pump, fuel, water, scrap, embers or one on its side with a tap, each with its own dents, rust and labels', 'Mrakodrap: detailní sudy. Olej s pumpou, nafta, voda, odpad, žhavé uhlíky nebo ležící sud s kohoutkem, každý s vlastními promáčklinami, rzí a štítky']
  ] },
  { version: '0.144.0', date: '2026-12-26', changes: [
    ['Skyscraper: the two towers next door are built anew. Floors with everything the builders left there, scaffolding behind torn tarpaulins, flats and offices behind the glass, a mast with its cage, nets and signs for help', 'Mrakodrap: dva sousední mrakodrapy jsou postavené znovu. Patra se vším, co tam po stavbařích zůstalo, lešení za potrhanými plachtami, byty a kanceláře za sklem, stavební výtah s klecí, záchytné sítě a nápisy s prosbou o pomoc'],
    ['Skyscraper: the fire on their floors really burns, with smoke, and lamps light up what is around them', 'Mrakodrap: oheň v jejich patrech opravdu hoří a kouří a lampy osvětlují, co je kolem nich']
  ] },
  { version: '0.143.0', date: '2026-12-26', changes: [
    ['Skyscraper: the lifting platform works, F raises and lowers it with you on it, in co-op too. Zombies climb up after you', 'Mrakodrap: zvedací plošina funguje, F ji zvedne i spustí i s tebou, taky v co-opu. Zombíci za tebou vylezou'],
    ['Skyscraper: the lifting platform is far more detailed and stands on nearly every floor', 'Mrakodrap: zvedací plošina je mnohem podrobnější a stojí skoro na každém patře']
  ] },
  { version: '0.142.1', date: '2026-12-26', changes: [
    ['Skyscraper: the compressor on wheels is modelled anew, with an engine behind its open door, a panel with gauges, taps, hoses, a tow bar and a pneumatic drill', 'Mrakodrap: kompresor na kolečkách má úplně nový model, s motorem za otevřenými dvířky, panelem s budíky, kohouty, hadicemi, ojí a sbíječkou'],
    ['Skyscraper: the electrical cabinets have breakers, a meter, sockets with plugs, a wiring plan and a nail instead of a fuse', 'Mrakodrap: elektrické rozvaděče mají jističe, elektroměr, zásuvky se zástrčkami, plán zapojení a hřebík místo pojistky']
  ] },
  { version: '0.142.0', date: '2026-12-26', changes: [
    ['Skyscraper: six large funny posters with zombies and your character instead of the signs for luxury apartments and safety, on the walls, containers and the towers around', 'Mrakodrap: šest velkých vtipných plakátů se zombíky a tvou postavou místo cedulí o luxusních bytech a bezpečnosti, na zdech, kontejnerech i okolních věžích']
  ] },
  { version: '0.141.3', date: '2026-12-26', changes: [
    ['Skyscraper: the tarpaulin beside the hoist is real cloth now, with folds, eyelets and ropes, tears you can see through, patches and bags of sand on its end. Bullets hit it where you see it', 'Mrakodrap: plachta vedle výtahu je teď opravdová látka se záhyby, oky a provazy, trhlinami, kterými je vidět ven, záplatami a pytli s pískem na konci. Kulky ji trefí tam, kde ji vidíš'],
    ['Skyscraper: the foil at the edge of the floor is folded, torn and taped, it shines and moves in the wind', 'Mrakodrap: fólie u kraje patra je zvrásněná, potrhaná a slepená páskou, leskne se a hýbe se ve větru']
  ] },
  { version: '0.141.2', date: '2026-12-26', changes: [
    ['Skyscraper: seven kinds of buckets instead of a plain one: with mortar and a trowel, open paint, an old zinc one full of nails, a stack of empty ones, a tub of rubble, water for tilers and shut pails', 'Mrakodrap: místo jednoduchého kýble je tu sedm druhů: s maltou a zednickou lžící, otevřená barva, starý pozinkovaný plný hřebíků, stoh prázdných, vana se sutí, voda pro obkladače a zavřené kbelíky']
  ] },
  { version: '0.141.1', date: '2026-12-26', changes: [
    ['Skyscraper: five kinds of lunches instead of two plain boxes: a cooler with cans in ice, a steel box with a flask, a soft bag, plastic boxes with pasta and stacked tins. Leftovers and a newspaper lie around them', 'Mrakodrap: místo dvou obyčejných krabic je tu pět druhů svačin: chladicí box s plechovkami v ledu, plechový kufřík s termoskou, měkká taška, plastové krabičky s těstovinami a jídlonosič. Kolem leží zbytky jídla a noviny']
  ] },
  { version: '0.141.0', date: '2026-12-26', changes: [
    ['Skyscraper: every floor is twice as large, with more to climb, vault and slide under, more lamps and more places where zombies climb over the edge', 'Mrakodrap: každé patro je dvakrát větší, je na něm víc věcí na výlezy, přeskoky a skluzy, víc lamp a víc míst, kudy zombíci lezou přes okraj'],
    ['Skyscraper: the biggest zombies no longer get stuck in the stairs', 'Mrakodrap: největší zombíci se už nezasekávají na schodech']
  ] },
  { version: '0.140.0', date: '2026-12-26', changes: [
    ['Skyscraper: the portable toilets are modelled anew, inside too, and you can open them, walk in and shut the door behind you (F). Friends see the door move as well', 'Mrakodrap: toitoiky mají úplně nový model i zevnitř a dají se otevřít, můžeš vejít a zavřít za sebou (F). Kamarádi dveře vidí taky'],
    ['Nobody is safe in there: a zombie that comes for you tears the door open', 'Nikdo v nich ale není v bezpečí: zombík, který si pro tebe přijde, dveře vytrhne']
  ] },
  { version: '0.139.1', date: '2026-12-26', changes: [
    ['Skyscraper: nobody sits in the helicopter any more, its windows are dark and its doors are shut', 'Mrakodrap: ve vrtulníku už nikdo nesedí, má tmavá okna a zavřené dveře']
  ] },
  { version: '0.139.0', date: '2026-12-26', changes: [
    ['Skyscraper: cement floors, walls, columns and ceilings look like real ones, with joints and holes of the formwork, chipped corners, rusty iron showing through, cracks, patches, damp, puddles and tracks of wheels', 'Mrakodrap: betonové podlahy, stěny, sloupy a stropy vypadají jako skutečné, se spárami a dírami po bednění, otlučenými rohy, rezavou výztuží, prasklinami, záplatami, vlhkem, loužemi a stopami kol']
  ] },
  { version: '0.138.0', date: '2026-12-26', changes: [
    ['Zombies: the film at the end can be watched once more and downloaded as a video, whole or each of its scenes', 'Zombíci: film na konci hry si můžeš pustit znovu a stáhnout jako video, celý i po jednotlivých scénách'],
    ['Zombies: the film at the end has no slow motion any more', 'Zombíci: film na konci hry už nemá zpomalené záběry']
  ] },
  { version: '0.137.3', date: '2026-12-26', changes: [
    ['Hospital: over the blocked service stairs there is a whole floor now, with a lamp and pipes under it, so the stairwell does not end in the dark', 'Nemocnice: nad zatarasenými služebními schody je teď celé patro s lampou a trubkami, takže schodiště nekončí ve tmě'],
    ['Hospital: the stairs, their rails and everything that blocks them are detailed: worn steps, beds, mattresses, cabinets with things inside, chairs and nailed boards', 'Nemocnice: schody, zábradlí i všechno, co je zatarasilo, jsou propracované: ošlapané stupně, postele, matrace, skříně s věcmi uvnitř, židle a přibitá prkna']
  ] },
  { version: '0.137.2', date: '2026-12-26', changes: [
    ['Skyscraper: the helicopter is built anew, a rescue machine with pilots behind the glass, a man in the open door, a winch, an engine with exhausts, a tail rotor and a search light that turns. It flies nose first and comes closer', 'Mrakodrap: vrtulník je postavený znovu, je to záchranářský stroj s piloty za sklem, mužem v otevřených dveřích, navijákem, motorem s výfuky, ocasní vrtulí a otočným světlometem. Letí čumákem napřed a přilétá blíž']
  ] },
  { version: '0.137.1', date: '2026-12-26', changes: [
    ['Skyscraper: bands on pipes and signs on boards say what they should again', 'Mrakodrap: pruhy na trubkách a cedulky na rozvaděčích zase ukazují to, co mají']
  ] },
  { version: '0.137.0', date: '2026-12-26', changes: [
    ['Skyscraper: real pipes and cables. Pipes on the stands are hollow, strapped and capped, water pipes, sprinklers, drains and a tray of cables hang from the ceiling, valves and pipes go up the walls', 'Mrakodrap: opravdové trubky a kabely. Trubky na stojanech jsou duté, stažené páskou a se záslepkami, pod stropem vedou vodovodní trubky, hasicí rozvod, odpady a rošt s kabely, po zdech stoupají trubky s ventily'],
    ['Skyscraper: cables lead over the floor from boards and sockets on the columns, cable drums are really wound and bulbs hang over the floors without a ceiling', 'Mrakodrap: po zemi vedou kabely z rozvaděčů a zásuvek na sloupech, cívky mají opravdu navinutý kabel a nad patry bez stropu visí žárovky']
  ] },
  { version: '0.136.5', date: '2026-12-26', changes: [
    ['Skyscraper: the racks of glass are built anew, steel frames on wheels with bare panes, double glazing or finished windows, belts and labels', 'Mrakodrap: stojany na sklo jsou postavené znovu, ocelové rámy na kolečkách s tabulemi, dvojskly nebo hotovými okny, s popruhy a štítky'],
    ['The glass on them is real: a bullet cracks it, the next one or a kick breaks it, and you can shoot through', 'Sklo na nich je opravdové: kulka ho nakřápne, další nebo kop ho rozbije a dá se střílet skrz']
  ] },
  { version: '0.136.4', date: '2026-12-26', changes: [
    ['Skyscraper: six kinds of toolboxes instead of a plain one, from an old steel one to a stack on wheels. Most are open and full of tools, more tools lie around them', 'Mrakodrap: místo jednoduché bedýnky na nářadí je tu šest druhů, od staré plechové po sestavu na kolečkách. Většina je otevřená a plná nářadí, další se válí kolem']
  ] },
  { version: '0.136.3', date: '2026-12-26', changes: [
    ['Skyscraper: the cement mixer is modelled anew, with a ring of teeth, blades and wet cement inside, a motor, a wheel that tips it, a bucket and a shovel. Bullets fly between its legs', 'Mrakodrap: míchačka má úplně nový model s ozubeným věncem, lopatkami a mokrým betonem uvnitř, motorem, kolem na překlápění, kýblem a lopatou. Střely proletí mezi jejíma nohama']
  ] },
  { version: '0.136.2', date: '2026-12-26', changes: [
    ['Skyscraper: the stands that hold pipes are detailed and come in three kinds, welded steel, scaffold tubes and timber, and bullets fly between their legs', 'Mrakodrap: stojany s trubkami jsou propracované a jsou tří druhů, ze svařené oceli, z lešenářských trubek a ze dřeva, a kulky mezi jejich nohama proletí']
  ] },
  { version: '0.136.1', date: '2026-12-26', changes: [
    ['Skyscraper: the generator is built anew, with an engine behind a missing door, a control panel, sockets with a cable, an exhaust, rust and oil under it', 'Mrakodrap: generátor je postavený znovu, má motor za chybějícími dveřmi, ovládací panel, zásuvky s kabelem, výfuk, rez a pod sebou olej']
  ] },
  { version: '0.136.0', date: '2026-12-26', changes: [
    ['Zombies: stairs in the hospital and the skyscraper no longer end at a wall, they go on up and are shut with beds, lockers, boards, cement and scaffolding', 'Zombíci: schody v nemocnici a mrakodrapu už nekončí ve zdi, vedou dál nahoru a jsou zatarasené postelemi, skříňkami, prkny, cementem a lešením']
  ] },
  { version: '0.135.0', date: '2026-12-26', changes: [
    ['Zombies climb for real: they put both hands on the edge and pull themselves up, get over narrow things and come down again. The Broken runs up the front, dogs jump up', 'Zombíci opravdu lezou: chytí se rukama hrany, vytáhnou se nahoru, úzké věci přelezou a zase seskočí. Zlomená vyběhne nahoru po čele, psi vyskočí'],
    ['Zombies no longer float beside desks, slide over them or fall off and climb up again', 'Zombíci už se nevznášejí vedle stolů, nekloužou po nich a nepadají z nich pořád dokola'],
    ['Crawlers and dogs reach you even on high things, and dogs no longer turn away before they bite', 'Plazivci a psi na tebe dosáhnou i na vysokých věcech a psi se už před kousnutím neotáčejí pryč']
  ] },
  { version: '0.134.3', date: '2026-12-26', changes: [
    ['Logos of companies on the containers of Night port are much smaller and there are only a few of them', 'Loga firem na kontejnerech v Nočním přístavu jsou o hodně menší a je jich jen pár']
  ] },
  { version: '0.134.2', date: '2026-12-26', changes: [
    ['Skyscraper: the hoist has better doors with windows, handles and a lock, a real control panel with a lever and a rail all around', 'Mrakodrap: výtah má hezčí dveře s okny, madly a zámkem, pořádný ovládací panel s pákou a zábradlí dokola'],
    ['Skyscraper: all signs are drawn anew, with pictures, bolts and rust', 'Mrakodrap: všechny cedule jsou nakreslené znovu, mají obrázky, šrouby a rez']
  ] },
  { version: '0.134.1', date: '2026-12-26', changes: [
    ['Night port is calmer: only a few posters are left and no stickers on the containers, just the companies', 'Noční přístav je klidnější: zůstalo jen pár plakátů a na kontejnerech žádné nálepky, jen firmy']
  ] },
  { version: '0.134.0', date: '2026-12-26', changes: [
    ['The Sawmill looks new: a real autumn wood around it, hills behind and a road that leads out through the gates', 'Sawmill vypadá nově: kolem je opravdový podzimní les, za ním kopce a za vraty pokračuje cesta'],
    ['The Sawmill has warmer light, lighter haze and lamps that light up the shed', 'Sawmill má teplejší světlo, lehčí opar a lampy, které rozsvítí halu'],
    ['Logs, boards, sheet metal, machines and the ground of the Sawmill have new surfaces with rust, dirt and fallen leaves', 'Klády, prkna, plechy, stroje i zem na Sawmillu mají nové povrchy s rzí, špínou a spadaným listím']
  ] },
  { version: '0.133.0', date: '2026-12-26', changes: [
    ['Zombies: whoever wants nothing from the merchant can stay in the lift, it goes on by itself after a while', 'Zombíci: kdo od obchodníka nic nechce, zůstane ve výtahu a ten za chvíli jede dál sám'],
    ['Skyscraper: a forklift, skips, an office of the site, a container to run through, a lift shaft and many more new things to vault, climb and slide under, small things lie all over the floor', 'Mrakodrap: vysokozdvižný vozík, kontejnery na suť, stavební buňka, kontejner k proběhnutí, výtahová šachta a spousta dalších věcí na přeskoky, výlezy a skluzy, drobnosti leží po celém patře'],
    ['Skyscraper: floors differ more, each one is in another stage of the work', 'Mrakodrap: patra se víc liší, na každém se zrovna dělá něco jiného'],
    ['Skyscraper: a better hoist with a control panel and a new gate, and more to see on the way up', 'Mrakodrap: hezčí výtah s ovládacím panelem a novou bránou a po cestě nahoru je víc na co koukat'],
    ['Skyscraper: two more unfinished towers stand next door and a helicopter looks for survivors', 'Mrakodrap: vedle stojí další dva nedostavěné mrakodrapy a vrtulník hledá přeživší']
  ] },
  { version: '0.132.2', date: '2026-12-26', changes: [
    ['The left arm no longer bends in an unnatural way when the MP5 is cocked and reloaded', 'Levá ruka se při natahování a přebíjení MP5 už neohýbá nepřirozeně'],
    ['The same on the M249: the hand opens the cover and lays the belt in with a straight wrist', 'Totéž u M249: ruka zvedá víko a vkládá pás s rovným zápěstím']
  ] },
  { version: '0.132.1', date: '2026-12-26', changes: [
    ['Zombies: the map is chosen by its picture, as in the other modes', 'Zombíci: mapa se vybírá podle obrázku jako v ostatních módech']
  ] },
  { version: '0.132.0', date: '2026-12-26', changes: [
    ['Zombies: the plaster patient, from wave 4. He is in plaster from head to feet, limps stiffly with one arm in a splint, and bullets only break pieces off him', 'Zombíci: sádrový pacient, od 4. vlny. Je v sádře od hlavy k patě, ztuhle kulhá s jednou rukou v dlaze a střely z něj jen lámou kusy'],
    ['When enough of the plaster is gone, he tears himself out and runs. Aim where it is missing or into his mouth, a shotgun and kicks break it the fastest', 'Když mu dost sádry odpadne, vytrhne se z ní a rozběhne se. Miř tam, kde chybí, nebo do pusy, nejrychleji ji láme brokovnice a kopy'],
    ['A zombie whose whole arm was shot off no longer has a thin one hanging there', 'Zombíkovi po ustřelení celé ruky už nevisí z ramene tenký zbytek']
  ] },
  { version: '0.131.0', date: '2026-12-26', changes: [
    ['New weapon: the M79 grenade launcher. One grenade blows up a whole crowd, then it needs a reload', 'Nová zbraň: granátomet M79. Jeden granát smete celý dav, pak se musí nabít'],
    ['The explosion hurts you too when you stand close, throws bodies, breaks glass and leaves a black mark', 'Výbuch zblízka zraní i tebe, odhazuje těla, rozbíjí sklo a nechá černou skvrnu'],
    ['It is in crates, the loadout and all duels, and the merchant sells it for $3000', 'Je v bednách, ve výbavě i ve všech soubojích a obchodník ho prodává za $3000']
  ] },
  { version: '0.130.0', date: '2026-12-26', changes: [
    ['The MP5 takes a suppressor, a compensator and a muzzle brake', 'Na MP5 jde nasadit tlumič, kompenzátor a úsťová brzda']
  ] },
  { version: '0.129.0', date: '2026-12-26', changes: [
    ['Zombies: the Siren, a new zombie from wave 5. She stays behind, breathes in and screams, and whoever hears her runs mad for a while: faster, with burning eyes, bullets do not slow them', 'Zombíci: Siréna, nový zombík od 5. vlny. Drží se vzadu, nadechne se a zaječí, a kdo ji slyší, na chvíli se rozběsní: je rychlejší, hoří mu oči a střely ho nezpomalí'],
    ['Zombies: a shot into her throat or a kick stops the scream', 'Zombíci: střela do krku nebo kopnutí její jek utne']
  ] },
  { version: '0.128.1', date: '2026-12-26', changes: [
    ['Zombies: a hitch at the start of the game is gone', 'Zombíci: zmizelo zaseknutí na začátku hry']
  ] },
  { version: '0.128.0', date: '2026-12-26', changes: [
    ['New weapon: the M4, an automatic rifle. It shoots quicker than the AK-47, kicks less and is more accurate, but its hits are weaker', 'Nová zbraň: automatická puška M4. Střílí rychleji než AK-47, méně kope a je přesnější, ale má slabší zásah'],
    ['It comes from crates, can be chosen for a duel and the merchant sells it for $2200', 'Padá z beden, jde vybrat pro 1v1 a obchodník ji prodává za $2200'],
    ['It takes sights, a muzzle brake, grips, a laser and a light', 'Jdou na ni mířidla, úsťová brzda, rukojeti, laser i světlo']
  ] },
  { version: '0.127.1', date: '2026-12-26', changes: [
    ['The M249 takes no attachments any more, only skins', 'Na M249 už nejdou žádné doplňky, jen skiny']
  ] },
  { version: '0.127.0', date: '2026-12-26', changes: [
    ['The Mall looks new: marble, real seats, shelves full of clothes, shoes, books and toys, and small sale signs', 'Mall vypadá nově: mramor, pořádné sedačky, regály plné oblečení, bot, knih a hraček a malé cedule slev'],
    ['The Mall has new posters and shops with jokes, look at the books and into the windows upstairs', 'Mall má nové plakáty a obchody s vtípky, prohlédni si knihy i výlohy nahoře'],
    ['Glass breaks into real pieces: the first shots only crack it, then it falls down and some of it stays in the frame', 'Sklo se rozbije na opravdové střepy: první rány ho jen naprasknou, pak se sesype a kousky zůstanou v rámu']
  ] },
  { version: '0.126.0', date: '2026-12-26', changes: [
    ['A new weapon, the M249 machine gun: a hundred rounds in one belt, automatic fire only. It is in crates, the loadout, duels and at the merchant of the zombies', 'Nová zbraň, kulomet M249: sto nábojů v jednom pásu, střílí jen dávkou. Je v bednách, ve výbavě, v 1v1 a u obchodníka v zombie módu'],
    ['It is heavy and slow to aim, and a new belt takes time: the cover goes up, a new box in, the belt into the weapon and the cover slams shut', 'Je těžký, pomalu míří a nový pás chvíli trvá: zvednout víko, nasadit bednu, vložit pás a víko zaklapnout']
  ] },
  { version: '0.125.0', date: '2026-12-26', changes: [
    ['Zombies: the Broken one crawls in a new way, on hands and feet that hold on, with hips and a back that wind after them', 'Zombíci: Zlomená leze úplně jinak, ruce a nohy se drží a boky a záda se za nimi kroutí'],
    ['Her long hair falls, flies behind her and lies on the ground like real hair, and so does her gown', 'Její dlouhé vlasy padají, vlají a leží na zemi jako skutečné, a košile taky'],
    ['New sounds of her: real bones that crack, bare hands and nails', 'Má nové zvuky: opravdové praskání kostí, dlaně a nehty']
  ] },
  { version: '0.124.0', date: '2026-12-26', changes: [
    ['Zombies: the Defibrillator, a new zombie from wave 7. Its machine charges and the shock jumps into beds, carts and handrails, so stay away from metal', 'Zombíci: Defibrilátor, nový zombík od 7. vlny. Jeho přístroj se nabije a výboj skočí do postelí, vozíků a madel, drž se dál od kovu'],
    ['Zombies: a shot into the machine of the Defibrillator shorts it and stuns every zombie around', 'Zombíci: střela do přístroje Defibrilátora ho zkratuje a omráčí všechny zombíky okolo'],
    ['The handrails in the hospital are of steel', 'Madla v nemocnici jsou z oceli']
  ] },
  { version: '0.123.0', date: '2026-12-26', changes: [
    ['Zombies: a new map, a skyscraper under construction. An open floor high over the night city, another one every time: offices, bare concrete or steel under the sky', 'Zombíci: nová mapa, mrakodrap ve stavbě. Otevřené patro vysoko nad nočním městem, pokaždé jiné: kanceláře, holý beton nebo ocel pod nebem'],
    ['A hoist on the facade takes you to the next floor and you see the city drop away', 'Do dalšího patra tě vyveze stavební klec na fasádě a vidíš, jak pod tebou mizí město'],
    ['Kick a zombie at the railing over the edge and down into the city', 'Zombíka u zábradlí můžeš vykopnout přes okraj dolů do města'],
    ['In the skyscraper you climb onto containers and scaffolding. Zombies climb after you', 'V mrakodrapu vylezeš na kontejnery a lešení. Zombíci lezou za tebou'],
    ['Choose the map of the zombies in the menu again', 'V menu zase vybíráš mapu pro zombíky']
  ] },
  { version: '0.122.0', date: '2026-12-26', changes: [
    ['A new submachine gun: the MP5, slower than the MAC-10, but calm and accurate, with a stock and good sights', 'Nový samopal MP5: pomalejší než MAC-10, zato klidný a přesný, s pažbou a dobrými mířidly'],
    ['After the last round you hang its handle up and slap it down with the palm', 'Po posledním náboji zahákneš páku a sklepneš ji dlaní'],
    ['It comes out of crates and works in every mode, the merchant sells it for $1500', 'Padá z beden a jde ve všech módech, obchodník ho prodává za $1500']
  ] },
  { version: '0.121.0', date: '2026-12-26', changes: [
    ['It rains on Night port: drops light up near lamps, make rings in puddles and run down the containers, and it is heard, most of all inside a container', 'V Nočním přístavu prší: kapky se rozsvěcí u lamp, dělají kruhy v kalužích a stékají po kontejnerech, a je to slyšet, nejvíc uvnitř kontejneru'],
    ['Containers on Night port belong to companies now, such as RATOS Airlines, Mrkvička Transport, Lexiik Logistiik and (: Honzíg :) Express, and posters hang all around', 'Kontejnery v Nočním přístavu teď patří firmám, třeba RATOS Airlines, Mrkvička Transport, Lexiik Logistiik a (: Honzíg :) Express, a všude visí plakáty'],
    ['Night port looks older and more real: rust, wet asphalt, lamps on cables, lit signs and a harbour with a ship behind the fence', 'Noční přístav vypadá starší a opravdovější: rez, mokrý asfalt, lampy na kabelech, svítící cedule a za plotem přístav s lodí']
  ] },
  { version: '0.120.0', date: '2026-12-26', changes: [
    ['Zombies: guard dogs, from wave 6. They hunt in packs of three: the leader stops in front of you and growls while the other two sneak around to your sides and leap', 'Zombíci: hlídači, od 6. vlny. Loví ve smečce po třech: vůdce se před tebou zastaví a vrčí, zatímco druzí dva tě obejdou ze stran a skočí'],
    ['Shoot or kick a dog out of its leap. When the leader dies, the others stand confused for a while', 'Psa můžeš sestřelit nebo skopnout ve skoku. Když padne vůdce, ostatní jsou chvíli zmatení']
  ] },
  { version: '0.119.0', date: '2026-12-26', changes: [
    ['New weapon: the Saiga-12, a shotgun with a magazine of eight shells and no pumping. It is in crates, in duels and at the merchant of the zombies', 'Nová zbraň: Saiga-12, brokovnice se zásobníkem na osm ran, bez pumpování. Je v bednách, v 1v1 i u obchodníka u zombíků'],
    ['It takes the sights, foregrips, laser and light of the AK-47 and the choke and duckbill of the shotgun', 'Jdou na ni mířidla, přední rukojeti, laser a světlo z AK-47 a choke a kachní zobák z brokovnice']
  ] },
  { version: '0.118.0', date: '2026-12-26', changes: [
    ['Choke for the shotgun: its pellets stay close together, so it reaches further', 'Choke na brokovnici: broky zůstanou u sebe, takže dostřelí dál'],
    ['Duckbill for the shotgun: its pellets go out in a wide row and hit more of them side by side', 'Kachní zobák na brokovnici: broky letí v široké řadě a trefí víc cílů vedle sebe'],
    ['Muzzle brake for the AK-47, the MAC-10 and pistols: much less recoil, but very loud', 'Úsťová brzda na AK-47, MAC-10 a pistole: mnohem menší zpětný ráz, ale velký rámus'],
    ['All three come out of crates and the merchant sells them for $450', 'Všechny tři padají z beden a obchodník je prodává za $450']
  ] },
  { version: '0.117.0', date: '2026-12-26', changes: [
    ['The Colt 1911 is back in the whole game: in crates, the loadout, duels and Assembly', 'Colt 1911 je zpátky v celé hře: v bednách, ve výbavě, v soubojích i v rozborce']
  ] },
  { version: '0.116.0', date: '2026-12-26', changes: [
    ['The micro holo sight fits the shotgun, the MAC-10 and the revolver in the loadout and in duels too, not only against zombies', 'Mikro holo jde na brokovnici, MAC-10 a revolver i ve výbavě a v 1v1, nejen proti zombíkům'],
    ['The wide holo sight for the AK-47 and the Desert Eagle comes from crates and works in every mode', 'Široké holo na AK-47 a Desert Eagle padá z beden a funguje ve všech módech']
  ] },
  { version: '0.115.0', date: '2026-12-26', changes: [
    ['Zombies: the Broken one, from wave 3. She crawls along the ceiling, hangs down over you and lets herself fall on you', 'Zombíci: Zlomená, od 3. vlny. Leze po stropě, svěsí se nad tebou a pustí se na tebe'],
    ['Cracking joints and scratching overhead give her away. Step aside in time, or shoot or kick her down and finish her on the ground', 'Prozradí ji praskání kloubů a škrábání nad hlavou. Včas uhni, nebo ji sestřel či skopni a dodělej na zemi']
  ] },
  { version: '0.114.0', date: '2026-12-26', changes: [
    ['Zombies: the merchant has the micro holo sight for the shotgun, the MAC-10 and the revolver too', 'Zombíci: obchodník má mikro holo i na brokovnici, MAC-10 a revolver'],
    ['Zombies: a new wide holo sight for the AK-47 and the Desert Eagle, with a green arrow and a large window', 'Zombíci: nové široké holo na AK-47 a Desert Eagle, se zelenou šipkou a velkým oknem']
  ] },
  { version: '0.113.0', date: '2026-12-26', changes: [
    ['Zombies: the merchant sells the Colt 1911, a pistol with harder shots than the Glock but only seven of them', 'Zombíci: obchodník prodává Colt 1911, pistoli s tvrdšími ranami než Glock, ale jen se sedmi náboji']
  ] },
  { version: '0.112.0', date: '2026-12-26', changes: [
    ['The sign over the Rooftop map says DEADSTUNT now, in large metal letters', 'Nad mapou Rooftop je teď nápis DEADSTUNT z velkých plechových písmen'],
    ['Rooftop is covered in graffiti, bullets tear it off with the wall', 'Rooftop je posprejovaný graffiti, kulky ho odlupují i se zdí'],
    ['Rooftop looks older and more real: new bricks, peeling plaster, rust, rain stains, patched roof and wired glass', 'Rooftop vypadá starší a opravdovější: nové cihly, oprýskaná omítka, rez, stopy deště, záplatovaná střecha a sklo s drátem']
  ] },
  { version: '0.111.0', date: '2026-12-26', changes: [
    ['Under your name in the corner of the menu you see how long you have played. It counts from this version on, only while the game is in sight', 'Pod svým jménem v rohu menu vidíš, jak dlouho hraješ. Počítá se od této verze a jen když je hra vidět']
  ] },
  { version: '0.110.1', date: '2026-12-26', changes: [
    ['Find a game no longer stops when the server that connects players fails for a moment', 'Hledání hry už neskončí, když server, který spojuje hráče, na chvíli vypadne']
  ] },
  { version: '0.110.0', date: '2026-12-26', changes: [
    ['With other players only the host starts the game, everybody else joins by themselves', 'S ostatními hráči hru spouští jen hostitel, všichni ostatní se připojí sami'],
    ['After a game the host plays again or cancels, the others wait for it. When the host leaves you can find another game', 'Po hře dá hostitel Hrát znovu nebo Zrušit a ostatní na něj čekají. Když odejde, můžeš hledat jinou hru'],
    ['The host sets the lobby to Public, Friends or Private, also in the pause of a game', 'Hostitel nastaví lobby na Veřejné, Přátelé nebo Soukromé, i v pauze za hry'],
    ['Searching finds every public lobby with a free place and games that already go on', 'Hledání najde každé veřejné lobby s volným místem i hru, která už běží'],
    ['When your opponent leaves, the lobby stays and somebody else may come', 'Když soupeř odejde, lobby zůstane a může přijít někdo další'],
    ['Nobody shoots before a match any more', 'Před zápasem už nikdo nestřílí']
  ] },
  { version: '0.109.0', date: '2026-12-26', changes: [
    ['Quit in the main menu of the game for Windows and Linux', 'Ukončit v hlavním menu hry pro Windows a Linux']
  ] },
  { version: '0.108.0', date: '2026-12-26', changes: [
    ['In the browser you can download your progress as a file and upload it elsewhere: Settings, Saved game', 'V prohlížeči si můžeš postup stáhnout jako soubor a jinde ho nahrát: Nastavení, Uložená hra']
  ] },
  { version: '0.107.0', date: '2026-12-26', changes: [
    ['Show FPS in Settings, Graphics: how fast the game runs is then in the corner while you play', 'Ukazovat FPS v Nastavení, Grafika: v rohu pak při hře vidíš, jak rychle běží']
  ] },
  { version: '0.106.2', date: '2026-12-26', changes: [
    ['The game for Windows and Linux can be made again', 'Hra pro Windows a Linux se dá znovu vyrobit'],
    ['The game for Windows and Linux can connect you with friends', 'Hra pro Windows a Linux se umí spojit s kámoši'],
    ['The icon of the game on Windows is sharp in small sizes too', 'Ikona hry je na Windows ostrá i v malé velikosti']
  ] },
  { version: '0.106.1', date: '2026-12-26', changes: [
    ['Opening the character in the loadout no longer freezes the whole screen', 'Otevření postavy ve výbavě už nezasekne celou obrazovku'],
    ['The menu does not stop when you leave the loadout and the man in the background takes your weapon', 'Menu se nezastaví, když odejdeš z výbavy a panďulák v pozadí si bere tvou zbraň']
  ] },
  { version: '0.106.0', date: '2026-12-26', changes: [
    ['Behind the main menu the maps go in turn: Hospital, Sawmill, Night port, Rooftop and Mall', 'Za hlavním menu se střídají mapy popořadě: Nemocnice, Pila, Noční přístav, Střecha a Nákupák']
  ] },
  { version: '0.105.2', date: '2026-12-26', changes: [
    ['The music is a choice of the best songs, 16 weaker ones do not play any more', 'V hudbě zůstaly jen vybrané skladby, 16 slabších už nehraje']
  ] },
  { version: '0.105.1', date: '2026-12-26', changes: [
    ['The tutorial no longer has the lesson of a wall run into a vault, the wall run has a longer wall instead', 'V tutoriálu už není lekce běhu po zdi do přeskoku, běh po zdi má místo toho delší zeď']
  ] },
  { version: '0.105.0', date: '2026-12-26', changes: [
    ['Assembly has the new look too: the steps, their names and what to do with the mouse', 'Nový vzhled má i Skládání: kroky, jejich názvy i co dělat myší'],
    ['Assembly has no slow motion and no help from the hands any more, every step is yours', 'Ve Skládání už není zpomalení ani pomoc rukou, každý krok je na tobě'],
    ['On the scoreboard both teams are equally dark, a stripe and a dot in the colours of the lobby tell them apart', 'V tabulce jsou oba týmy stejně tmavé, odliší je proužek a tečka v barvách lobby']
  ] },
  { version: '0.104.8', date: '2026-12-26', changes: [
    ['The chosen map, weapon and mode before a match are red instead of a frame around them', 'Vybraná mapa, zbraň a mód před zápasem jsou červené místo rámečku kolem']
  ] },
  { version: '0.104.7', date: '2026-12-26', changes: [
    ['The chosen card of a mode has no frame either, it is only red', 'Ani vybraná karta módu nemá rámeček, je jen červená']
  ] },
  { version: '0.104.6', date: '2026-12-26', changes: [
    ['Pictures of the loading of the game, of every map and of every mode are new, in 4K and clearly sharper', 'Obrázky při načítání hry, všech map i módů jsou nové, ve 4K a znatelně ostřejší'],
    ['The first loading shows its whole picture at once, only the red line shows how far it is', 'První načítání ukáže celý obrázek hned, jak je daleko, říká jen červená čára']
  ] },
  { version: '0.104.5', date: '2026-12-26', changes: [
    ['More film grain in the picture behind the menu', 'Víc filmového zrna v obrazu na pozadí menu']
  ] },
  { version: '0.104.4', date: '2026-12-26', changes: [
    ['No thin borders on the cards of modes, in the lobby, the pause and windows, nor on badges and keys in the game', 'Bez tenkých rámečků jsou i karty módů, lobby, pauza a okna, a ve hře štítky a klávesy']
  ] },
  { version: '0.104.3', date: '2026-12-26', changes: [
    ['After Assembly the weapon is on the right as in the pause, and the card with the time is short', 'Po Skládání je zbraň vpravo jako v pauze a karta s časem je krátká'],
    ['After a game the brass and the best score are cards as the other numbers, the table has no borders and how it ended is larger', 'Po hře jsou mosaz a nejlepší skóre stejné karty jako ostatní čísla, tabulka je bez okrajů a jak hra dopadla je větší']
  ] },
  { version: '0.104.2', date: '2026-12-26', changes: [
    ['No thin borders around tabs, panels and colours in the menu, the loadout and at the merchant', 'Bez tenkých rámečků kolem záložek, panelů a barev v menu, ve výbavě i u obchodníka']
  ] },
  { version: '0.104.1', date: '2026-12-26', changes: [
    ['The note about a new achievement has no frame', 'Oznámení o novém achievementu nemá rámeček']
  ] },
  { version: '0.104.0', date: '2026-12-26', changes: [
    ['The pause has the same words in every mode: Continue, Loadout, Settings, Start again and Main menu', 'Pauza má ve všech módech stejná slova: Pokračovat, Výbava, Nastavení, Začít znovu a Hlavní menu'],
    ['The loadout opens from the pause of the zombies and the tutorial too, among the zombies only skins and clothes of it count', 'Výbava jde otevřít i z pauzy zombíků a tutoriálu, u zombíků z ní platí jen skiny a oblečení'],
    ['New match, Skip this lesson and Team names are small buttons at the top beside Controls', 'Nový zápas, Přeskočit lekci a Názvy týmů jsou malá tlačítka nahoře vedle Ovládání']
  ] },
  { version: '0.103.0', date: '2026-12-26', changes: [
    ['The first time you open the game it offers fullscreen, later it is at the bottom of the main menu', 'Při prvním spuštění hra nabídne celou obrazovku, později je dole v hlavním menu']
  ] },
  { version: '0.102.1', date: '2026-12-26', changes: [
    ['The fighter in the main menu faces you all the time and moves more naturally: a flying kick, a side flip and a dive, slowly one after another', 'Bojovník v hlavním menu je pořád čelem k tobě a hýbe se přirozeněji: kop ve skoku, salto stranou a skok po hlavě, pomalu jedno po druhém']
  ] },
  { version: '0.102.0', date: '2026-12-26', changes: [
    ['Feedback in the main menu: rate the game, report a bug or write what you would change', 'Zpětná vazba v hlavním menu: ohodnoť hru, nahlas chybu nebo napiš, co bys změnil'],
    ['After about every third game the menu asks how you liked it, only if you share your progress', 'Asi po každé třetí hře se menu zeptá, jak se ti líbila, jen když posíláš svůj postup'],
    ['The questions at the first start have larger texts', 'Otázky při prvním spuštění mají větší texty']
  ] },
  { version: '0.101.2', date: '2026-12-26', changes: [
    ['Songs of the game itself have its logo as their picture', 'Písničky přímo ke hře mají jako obrázek její logo'],
    ['A sharper icon of the game on the tab of the browser', 'Ostřejší ikona hry na záložce prohlížeče']
  ] },
  { version: '0.101.1', date: '2026-12-26', changes: [
    ['The game goes from loading straight to the menu, without the logo of the studio', 'Hra jde z načítání rovnou do menu, bez loga studia']
  ] },
  { version: '0.101.0', date: '2026-12-26', changes: [
    ['After a game in any mode the menu is under each other on the left as in the pause, without the map and difficulty', 'Po hře ve všech módech je nabídka vlevo pod sebou jako v pauze, bez mapy a obtížnosti'],
    ['On the right are all players with their pictures, a few numbers with signs, the brass earned and a new best score', 'Vpravo jsou všichni hráči s obrázky, pár čísel s ikonkami, získaná mosaz a nové nejlepší skóre'],
    ['Crates open after Assembly and the tutorial too', 'Bedny jdou otevřít i po Skládání a tutoriálu']
  ] },
  { version: '0.100.3', date: '2026-12-26', changes: [
    ['The main button of every screen of the menu is red', 'Hlavní tlačítko je v každé obrazovce menu červené'],
    ['The choice of a pistol in Assembly has the look of the new menu', 'Výběr pistole ve Skládání má vzhled nového menu']
  ] },
  { version: '0.100.2', date: '2026-12-26', changes: [
    ['The mask in the picture of a player has the colour the player wears', 'Kukla na obrázku hráče má barvu, kterou má hráč na sobě']
  ] },
  { version: '0.100.1', date: '2026-12-26', changes: [
    ['Controls in the pause are a small button at the top beside your name', 'Ovládání je v pauze malé tlačítko nahoře vedle tvého jména']
  ] },
  { version: '0.100.0', date: '2026-12-26', changes: [
    ['Replays have the look of the new HUD: pictures and health of everybody, who scored and for how much, and how much of it is left', 'Záznamy mají vzhled nového HUDu: obrázky a životy všech, kdo a za kolik bodů skóroval a kolik záznamu zbývá'],
    ['Whom you watch after you fall is on a small black card in the middle, with the buttons that go to the others', 'Koho sleduješ po smrti, je na malé černé kartě uprostřed i s tlačítky na další hráče'],
    ['The end of a match shows points of everybody in one line', 'Konec zápasu ukazuje body všech v jednom řádku']
  ] },
  { version: '0.99.0', date: '2026-12-26', changes: [
    ['A new look of the combo: a large multiplier, the last trick on a plate and what the points of a kill were for', 'Nový vzhled komba: velký násobič, poslední trik na štítku a za co byly body za zabití'],
    ['Messages such as a new wave or who fell are on a leaning plate, the points stand apart', 'Zprávy jako nová vlna nebo kdo padl jsou na šikmém štítku, body jsou zvlášť'],
    ['What an upgrade does looks the same while you play as in the pause', 'Popisek vylepšení vypadá při hře stejně jako v pauze']
  ] },
  { version: '0.98.1', date: '2026-12-26', changes: [
    ['The score is not in the pause any more, it is on the HUD', 'Skóre už v pauze není, je na HUDu']
  ] },
  { version: '0.98.0', date: '2026-12-26', changes: [
    ['The pause has the logo, a picture of the map and weapons without frames', 'V pauze je logo, obrázek mapy a zbraně bez rámečků'],
    ['The table of players is not in the pause any more, it is always on Tab', 'Tabulka hráčů už v pauze není, je vždycky na Tab'],
    ['The pause has only a few numbers of the game, each with its own sign and colour, new is how many of your shots hit', 'V pauze je jen pár čísel ze hry, každé má svoji ikonku a barvu, nově vidíš i podíl zásahů'],
    ['New match, Team names and the code for a friend are at the top beside your name', 'Nový zápas, Názvy týmů a kód pro kamaráda jsou nahoře vedle tvého jména']
  ] },
  { version: '0.97.3', date: '2026-12-26', changes: [
    ['The combo and points you collect have the font and colours of the new HUD', 'Kombo a sbírané body mají písmo a barvy nového HUDu'],
    ['Your card on the left has no background, the life is thinner and blue took the place of yellow', 'Tvoje karta vlevo je bez podkladu, životy jsou užší a místo žluté je modrá'],
    ['Players have the same picture as in the menu: the mask they wear', 'Hráči mají stejný obrázek jako v menu: kuklu, kterou mají na sobě']
  ] },
  { version: '0.97.2', date: '2026-12-26', changes: [
    ['How much brass you have is beside your name before a match, in the pause and on its pages too', 'Kolik máš mosazi, vidíš vedle svého jména i před zápasem, v pauze a na jejích stránkách']
  ] },
  { version: '0.97.1', date: '2026-12-26', changes: [
    ['Weapons in the loadout fill the whole height beside the tabs', 'Zbraně ve výbavě vyplňují celou výšku vedle záložek']
  ] },
  { version: '0.97.0', date: '2026-12-26', changes: [
    ['A new HUD: smaller, black and in a narrow font', 'Nový HUD: menší, černý a s úzkým písmem'],
    ['On the right you see the rounds as they lie in the magazine and how it gets empty', 'Vpravo vidíš náboje, jak leží v zásobníku a jak ubývají'],
    ['On the left is your card with a picture, life and focus, over it your friends', 'Vlevo je tvoje karta s obrázkem, životy a fokusem, nad ní kamarádi'],
    ['The score at the top has pictures and names of players and shows who is close to the win', 'Skóre nahoře má obrázky a jména hráčů a ukazuje, kdo má blízko k výhře'],
    ['The scoreboard on Tab is smaller, with pictures of players and ping in colours', 'Tabulka na Tab je menší, s obrázky hráčů a barevným pingem'],
    ['The combo is smaller, in the same place', 'Kombo je menší, na stejném místě']
  ] },
  { version: '0.96.2', date: '2026-12-26', changes: [
    ['The note about a new achievement is lower and has a smaller picture', 'Oznámení o novém achievementu je nižší a má menší obrázek']
  ] },
  { version: '0.96.1', date: '2026-12-26', changes: [
    ['No grey lines between rows in Settings and Changes', 'V Nastavení a Změnách už nejsou šedé čáry mezi řádky']
  ] },
  { version: '0.96.0', date: '2026-12-26', changes: [
    ['The pause looks like the main menu: everything to choose from is on the left under each other', 'Pauza vypadá jako hlavní menu: všechny volby jsou vlevo pod sebou'],
    ['On the right of the pause are your weapons with what is on them, how the game goes and your upgrades', 'Vpravo jsou v pauze tvoje zbraně i s doplňky, jak si ve hře vedeš a tvoje vylepšení']
  ] },
  { version: '0.95.0', date: '2026-12-26', changes: [
    ['In the menu you fly again: flips and kicks one after another without ever landing, now with your own weapon and its skin', 'V menu zase lítáš: salta a kopy jedno za druhým a nikdy nedopadneš, teď už s vlastní zbraní a jejím skinem']
  ] },
  { version: '0.94.3', date: '2026-12-26', changes: [
    ['No pencil beside your name in the corner of the menu, a click on it still changes it', 'U tvého jména v rohu menu už není tužka, kliknutím ho změníš dál']
  ] },
  { version: '0.94.2', date: '2026-12-26', changes: [
    ['Before a match pictures of weapons have a dark background and names of teams are not underlined', 'Před zápasem mají obrázky zbraní tmavé pozadí a jména týmů nejsou podtržená']
  ] },
  { version: '0.94.1', date: '2026-12-26', changes: [
    ['Sharper pictures of the first loading and of the loading of every map and mode', 'Ostřejší obrázky úvodního načítání i načítání všech map a módů'],
    ['A smaller label of the map while a mode loads', 'Menší štítek s názvem mapy při načítání módu']
  ] },
  { version: '0.94.0', date: '2026-12-26', changes: [
    ['Your name and picture are in the corner of the menu, beside the brass, before a match and in the pause too. A click on them changes the name', 'V rohu menu vedle mosazi je tvůj obrázek a jméno, i před zápasem a v pauze. Kliknutím jméno změníš']
  ] },
  { version: '0.93.0', date: '2026-12-26', changes: [
    ['Before a match weapons are chosen by pictures like maps: your own, a random pistol, a random rifle or one weapon', 'Před zápasem vybíráš zbraně podle obrázků jako mapy: vlastní, náhodná pistole, náhodná puška nebo jedna zbraň'],
    ['Before a match Play is red and each team has a head in its own colour', 'Před zápasem je Hrát červené a každý tým má hlavičku ve své barvě']
  ] },
  { version: '0.92.0', date: '2026-12-26', changes: [
    ['In the menu you do not fall any more, you are alive: you walk about, look around, look your weapon over, and now and then comes a flip, a roll, a slide or a few kicks. Not every flip goes well', 'V menu už nepadáš, ale žiješ: chodíš, rozhlížíš se, prohlížíš si zbraň a občas hodíš salto, kotoul, skluz nebo pár kopů. Některé salto ale nevyjde']
  ] },
  { version: '0.91.6', date: '2026-12-26', changes: [
    ['The flights through maps behind the menu look more like a film: deeper contrast, cold shadows and warm light', 'Průlety mapami za menu vypadají víc jako film: větší kontrast, studené stíny a teplé světlo']
  ] },
  { version: '0.91.5', date: '2026-12-26', changes: [
    ['Cards and panels are black instead of white on every screen of the menu, in upgrades and at the merchant', 'Karty a panely jsou místo bílých černé, ve všech obrazovkách menu, u vylepšení i u obchodníka']
  ] },
  { version: '0.91.4', date: '2026-12-26', changes: [
    ['The note about a new achievement looks like its card in the menu: the picture flips in, its rarity is behind it and the brass it pays is under it', 'Oznámení o novém achievementu vypadá jako jeho karta v menu: obrázek přiletí saltem, za ním je barva vzácnosti a pod ním mosaz, kterou dostaneš']
  ] },
  { version: '0.91.3', date: '2026-12-26', changes: [
    ['The original sounds are back: combos, points for a kill, a new level, upgrades and the menu', 'Zpátky jsou původní zvuky: komba, body za zabití, nový level, vylepšení i menu']
  ] },
  { version: '0.91.2', date: '2026-12-26', changes: [
    ['In the menu you face the other way and fall all the time without ever landing', 'V menu jsi otočený na druhou stranu a pořád padáš, ale nikdy nedopadneš']
  ] },
  { version: '0.91.1', date: '2026-12-26', changes: [
    ['The note about a new achievement shows the same picture as the menu', 'Oznámení o novém achievementu ukazuje stejný obrázek jako menu']
  ] },
  { version: '0.91.0', date: '2026-12-26', changes: [
    ['The game is called Deadstunt now, with a new logo and icon. Everything you have saved stays', 'Hra se teď jmenuje Deadstunt a má nové logo a ikonu. Vše, co máš uložené, zůstává'],
    ['A completely new menu: you leap in front of the maps, dressed as in the loadout and with your weapon and its skin', 'Úplně nové menu: skáčeš v něm před mapami, oblečený jako ve výbavě a se svou zbraní i jejím skinem'],
    ['Find a game looks for players in more modes at once, and Edit beside it says which modes and how many players', 'Hledat hru hledá hráče ve více módech naráz a vedle v Upravit si vybereš módy a počet hráčů'],
    ['New lobby before a match: players, teams, the code for friends and the rules on one page', 'Nové lobby před zápasem: hráči, týmy, kód pro kamarády i pravidla na jedné stránce'],
    ['New screens for modes, loadout, crates, achievements, settings, changes and credits', 'Nové obrazovky módů, výbavy, beden, achievementů, nastavení, změn a titulků'],
    ['The pause, the end of a game, the choice of upgrades and the merchant have the new look too', 'Nový vzhled má i pauza, konec hry, výběr vylepšení a obchodník'],
    ['New light sounds of the menu and a new loading screen', 'Nové lehké zvuky menu a nová načítací obrazovka']
  ] },
  { version: '0.90.2', date: '2026-12-26', changes: [
    ['Combos, kills, a new level and upgrades hit with a growling bass and a hard kick', 'Komba, zabití, nový level a vylepšení teď udeří vrčícím basem a tvrdým kopákem']
  ] },
  { version: '0.90.1', date: '2026-12-26', changes: [
    ['Combos, kills, a new level and upgrades now sound of steel: slammed doors, bolts, concrete and deep blows', 'Komba, zabití, nový level a vylepšení teď zní ocelí: bouchnuté dveře, závěry, beton a hluboké rány']
  ] },
  { version: '0.90.0', date: '2026-12-26', changes: [
    ['Every upgrade in Zombies has a new realistic picture, larger on the cards and also in the corner of the screen', 'Každé vylepšení v Zombících má nový realistický obrázek, větší na kartách a také v rohu obrazovky']
  ] },
  { version: '0.89.0', date: '2026-12-26', changes: [
    ['The tutorial has a part of its own for every move, 20 lessons in a larger yard, each one says what the move is good for', 'Tutoriál má pro každý pohyb vlastní úsek, 20 lekcí na větším cvičišti, a u každé stojí, k čemu je dobrá'],
    ['New lessons: lying down, a jump off a wall, a run along a wall into a vault, kicks, a flying kick and strikes from near', 'Nové lekce: lehnutí, odraz od zdi, běh po zdi do přeskoku, kopy, kop z výskoku a údery zblízka']
  ] },
  { version: '0.88.0', date: '2026-12-26', changes: [
    ['Combos, kills, a new level and upgrades have new heavy sounds: deep bass, hard drums, a dirty cowbell and scratches', 'Komba, zabití, nový level a vylepšení mají nové tvrdé zvuky: hluboké basy, tvrdé bicí, špinavý cowbell a scratche'],
    ['Changing the offered upgrades has a sound of its own', 'Výměna nabídky vylepšení má vlastní zvuk']
  ] },
  { version: '0.87.1', date: '2026-12-26', changes: [
    ['The film grain is finer and the same for everybody, its slider is gone from the settings', 'Filmové zrno je jemnější a pro všechny stejné, posuvník z nastavení zmizel']
  ] },
  { version: '0.87.0', date: '2026-12-26', changes: [
    ['A slider for the strength of the film grain in Settings, Graphics, apart from the film colours', 'Posuvník síly filmového zrna v Nastavení, Grafika, zvlášť od filmových barev']
  ] },
  { version: '0.86.0', date: '2026-12-26', changes: [
    ['New mode Tutorial: a training yard teaches you to sprint, vault, climb, slide, dodge, roll, flip, run along walls and shoot, one move at a time', 'Nový mód Tutoriál: na cvičišti se naučíš sprint, přeskok, výlez, skluz, úhyb, kotoul, salto, běh po zdi i střelbu, jeden pohyb za druhým'],
    ['Whoever plays for the first time is offered the tutorial right at the start and can skip it', 'Kdo hraje poprvé, dostane tutoriál nabídnutý hned na začátku a může ho přeskočit']
  ] },
  { version: '0.85.0', date: '2026-12-26', changes: [
    ['The game asks once whether it may send how far you got, so that it can be made better. Without your yes it sends nothing, and Settings, Share my progress changes it at any time', 'Hra se jednou zeptá, jestli smí posílat, kam ses dostal, aby se dala zlepšovat. Bez tvého souhlasu neposílá nic a kdykoli to změníš v Nastavení, Posílat můj postup']
  ] },
  { version: '0.84.0', date: '2026-12-26', changes: [
    ['The game looks like an old film, with green shadows and coarse grain. It can be switched off in Settings, Graphics', 'Hra vypadá jako starý film, se zelenými stíny a hrubým zrnem. Vypnout to jde v Nastavení, Grafika']
  ] },
  { version: '0.83.0', date: '2026-12-26', changes: [
    ['Thirty more posters and signs in the hospital: pills against a skill issue, a jawline clinic, an aura test, a dating application for zombies, reviews of patients, a horror film, a concert in the morgue and many more', 'Třicet dalších plakátů a cedulí v nemocnici: prášky na skill issue, klinika na čelist, test aury, seznamka pro zombíky, recenze pacientů, horor, koncert v márnici a spousta dalších']
  ] },
  { version: '0.82.0', date: '2026-12-26', changes: [
    ['The FPS limit in Settings, Graphics says what it really does: without one the game follows your monitor, in the desktop version it can be unlimited after a restart', 'Limit FPS v Nastavení, Grafika říká, co opravdu dělá: bez něj se hra řídí monitorem, ve verzi pro počítač jde po restartu neomezeně'],
    ['Many zombies slow the game down less', 'Hodně zombíků zpomaluje hru méně']
  ] },
  { version: '0.81.0', date: '2026-12-26', changes: [
    ['Suits in the crates, with real lapels, a shirt and a tie: Agent, Pinstripe, Tweed and a parade uniform with medals, and a black and an ivory dinner jacket with a bow tie', 'V bednách jsou obleky se skutečnými klopami, košilí a kravatou: Agent, Proužek, Tvíd a přehlídková uniforma s vyznamenáními, a k nim černý a bílý smoking s motýlkem'],
    ['Army tops: a field jacket with four pockets and a plate carrier with magazines, both in any colour or camouflage, and Field, Covert and Assault ones. They match the trousers, boots, hats and gloves of the same name', 'Armádní vršky: polní bunda se čtyřmi kapsami a nosič plátů se zásobníky, obojí v libovolné barvě i maskáčích, a k tomu Polní maskáče, Utajení a Útočné. Ladí s kalhotami, botami, čepicemi a rukavicemi stejného jména']
  ] },
  { version: '0.80.1', date: '2026-12-26', changes: [
    ['Zombie mode is much faster in the hospital: rooms, zombies and parts of the city that you cannot see are not drawn and things far away are simpler, everything looks the same', 'Zombie mód je v nemocnici mnohem rychlejší: pokoje, zombíci a části města, na které není vidět, se nekreslí a vzdálené věci jsou jednodušší, vypadá všechno stejně']
  ] },
  { version: '0.80.0', date: '2026-12-26', changes: [
    ['A serious line of hats in the crates: fedoras, tweed flat caps, peaked caps of officers, combat helmets with a headset and a helmet with night vision goggles', 'Seriózní řada čepic v bednách: fedory, tvídové bekovky, důstojnické čepice, bojové helmy se sluchátky a helma s brýlemi pro noční vidění'],
    ['New masks: an agent with sunglasses and an earpiece, gas masks and two army camouflages', 'Nové masky: agent se slunečními brýlemi a sluchátkem v uchu, plynové masky a dvoje armádní maskáče']
  ] },
  { version: '0.79.0', date: '2026-12-26', changes: [
    ['Twenty new gloves in the crates', 'Dvacet nových rukavic v bednách'],
    ['For agents and soldiers: black driving gloves with a silver snap, thin leather of an assassin, white ones for a tailcoat, four camouflages and black for the night', 'Pro agenty a vojáky: černé řidičské se stříbrným cvočkem, tenká kůže nájemného vraha, bílé k fraku, čtyři maskáče a černé na noc'],
    ['For a show: a television show, gloves of banknotes with golden knuckles, a mirror ball and bones as on an X-ray', 'Na parádu: televizní show, rukavice z bankovek se zlatými klouby, diskokoule a kosti jako na rentgenu'],
    ['For fun: cat paws with claws, hands from a cartoon, yellow ones for washing up, a monster with googly eyes, hot dogs with mustard, a watermelon, a cow and a stitched zombie', 'Pro legraci: kočičí tlapky s drápky, ruce z kresleného filmu, žluté na nádobí, příšerka s vykulenýma očima, párky s hořčicí, meloun, kráva a sešitý zombík']
  ] },
  { version: '0.78.0', date: '2026-12-26', changes: [
    ['All posters and papers on the walls of the hospital are new: seven advertisements that are not quite serious, an eye chart, a calendar with notes and metal signs with rust. They are folded, stained, torn and held by tape', 'Všechny plakáty a papíry na zdech nemocnice jsou nové: sedm ne úplně vážných reklam, oční tabule, kalendář s poznámkami a plechové cedule s rzí. Jsou přeložené, zašlé, potrhané a drží na lepicí pásce'],
    ['Nine drawings in crayon, in the handwriting of children, hang where children were', 'Tam, kde byly děti, visí devět kreseb voskovkami i s dětským písmem']
  ] },
  { version: '0.77.0', date: '2026-12-26', changes: [
    ['Everything that lies on the floor of the hospital has a new detailed model: patient records one can read, tins, medicine with labels, crumpled linen, shoes, toys, tools of a surgeon, a mop with its bucket and more', 'Všechno, co leží na zemi v nemocnici, má nový detailní model: chorobopisy, které se dají číst, konzervy, léky s etiketami, zmuchlané prádlo, boty, hračky, nástroje chirurga, mop s kbelíkem a další'],
    ['Fans, air ducts, radiators and clocks of the hospital are made anew too, down to their screws', 'I větráky, vzduchotechnika, radiátory a hodiny v nemocnici jsou úplně nové, do posledního šroubku']
  ] },
  { version: '0.76.0', date: '2026-12-26', changes: [
    ['Dress shoes for a suit in the crates: Oxfords in any colour, Agent, Brogue, Two-tone and High roller', 'Společenské polobotky k obleku v bednách: polobotky v libovolné barvě, Agent, Brogue, Dvoubarevné a Velký hráč'],
    ['Six new boots of the army: Field, Covert, Jungle, Parade, Veteran and Arctic', 'Šestery nové armádní boty: Polní maskáče, Utajení, Džungle, Přehlídka, Veterán a Arktida']
  ] },
  { version: '0.75.1', date: '2026-12-26', changes: [
    ['Laundry carts and baskets, wall bars and boards with tools in the hospital have new detailed models, and on the hooks hang real coats, scarves, umbrellas and stethoscopes', 'Prádelní vozíky a koše, žebřiny a tabule s nářadím v nemocnici mají nové detailní modely a na věšácích visí opravdové kabáty, šály, deštníky a stetoskopy'],
    ['The isolation room has quilted cushions along all of its walls, some of them torn or scratched', 'Izolace má po celých stěnách prošívané polstrování, místy roztržené nebo poškrábané']
  ] },
  { version: '0.75.0', date: '2026-12-26', changes: [
    ['Serious trousers in the crates: suit trousers with pressed creases that fall over the shoe, in agent black, pinstripe, tweed, gala with a satin stripe, parade with a gold one, or in your own colour', 'Seriózní kalhoty v bednách: oblekové s puky, které padají přes botu, v agentské černé, s proužkem, tvídové, gala se saténovým lampasem, přehlídkové se zlatým, nebo ve tvé barvě'],
    ['Army trousers in a new field camouflage and covert ones, black on black', 'Armádní kalhoty v nových polních maskáčích a utajené, černé na černé']
  ] },
  { version: '0.74.1', date: '2026-12-26', changes: [
    ['Writing on the walls of the hospital is really smeared there in blood by hand: strokes of fingers that run dry, trickles down the wall, smudges and hand prints', 'Nápisy na zdech nemocnice jsou opravdu namazané krví rukou: tahy prstů, které zasychají, stékající kapky, šmouhy a otisky dlaní'],
    ['Signs over doors and to the lift are metal boards with a frame, bolts and room numbers. Some are dented, rusty, shot through or hang on one side', 'Cedule nad dveřmi a k výtahu jsou plechové tabule s rámem, šrouby a číslem pokoje. Některé jsou promáčklé, rezavé, prostřelené nebo visí na jedné straně']
  ] },
  { version: '0.74.0', date: '2026-12-26', changes: [
    ['After every boss of the zombie mode the lift stops at a merchant: he sells weapons, sights, muzzles, grips and lasers, and puts your skins on them for free', 'Po každém bossovi v zombie módu zastaví výtah u obchodníka: prodává zbraně, mířidla, nástavce, rukojeti a lasery a zadarmo ti nasadí tvoje skiny'],
    ['Zombies pay cash: more for stronger ones and for bosses, a half for those your friends finish. It lasts until the end of the game', 'Za zombíky jsou peníze: za silnější a za bosse víc, za ty, které dorazí kamarádi, polovina. Platí do konce hry'],
    ['Weapons and attachments are no longer among the upgrades for levels and bosses, only the merchant has them', 'Zbraně a doplňky už nejsou mezi vylepšeními za levely a bosse, má je jen obchodník'],
    ['Seven new upgrades for better earnings: Bounty, Skull money, Payday, Haggler, Savings, Prize fighter and Trophy hunter', 'Sedm nových vylepšení na lepší výdělek: Odměna za hlavu, Hlavy se platí, Výplata, Smlouvání, Úspory, Rváč za peníze a Lovec trofejí']
  ] },
  { version: '0.73.2', date: '2026-12-26', changes: [
    ['Screens in the hospital show only the best: Snake, a crashed computer, brain scans, a sample under a microscope, a pulse and no pulse', 'Obrazovky v nemocnici ukazují jen to nejlepší: hada, spadlý počítač, skeny mozku, vzorek pod mikroskopem, pulz a žádný pulz']
  ] },
  { version: '0.73.1', date: '2026-12-26', changes: [
    ['First aid and ammunition in the zombie mode have new detailed models: an open case with bandages, bottles and a syringe, and an army can full of rounds. A light stick beside them shows where they lie in the dark', 'Lékárničky a náboje v zombie módu mají nové detailní modely: otevřený kufřík s obvazy, lahvičkami a stříkačkou a armádní bedýnku plnou nábojů. Ve tmě je prozradí svítící tyčinka vedle nich']
  ] },
  { version: '0.73.0', date: '2026-12-26', changes: [
    ['The film at the end of a zombie game is far more dramatic: through the eyes of each player, through the eyes of a zombie, with the bullet to its target and from the ground up at those who got you', 'Film na konci hry proti zombíkům je mnohem dramatičtější: očima každého hráče, očima zombíka, s kulkou až k cíli a ze země vzhůru na ty, kdo tě dostali'],
    ['Time slows at every kill, a heart beats before a fall, and the last one loses its colours and music', 'Při každém zabití se čas zpomalí, před pádem tluče srdce a poslední pád ztratí barvy i hudbu'],
    ['The Down key has its right name in Czech again', 'Klávesa Dolů se zase jmenuje správně']
  ] },
  { version: '0.72.0', date: '2026-12-26', changes: [
    ['14 new tops in crates: a game show jersey, a printed tuxedo, a printed body of a bodybuilder, a holiday shirt, a shark, a pizza, a hoodie of banknotes, a cat with laser eyes, rubber ducks and a high visibility shirt', '14 nových vršků v bednách: dres ze soutěže, natištěný smoking, natištěné tělo kulturisty, havajská košile, žralok, pizza, mikina z bankovek, kočka s laserovýma očima, gumové kačenky a reflexní triko'],
    ['Puffer jackets: one in any colour or camouflage, a bumblebee, a retro ski one and a golden one', 'Péřovky: jedna v libovolné barvě i maskáčích, čmelák, retro lyžařská a zlatá']
  ] },
  { version: '0.71.0', date: '2026-12-26', changes: [
    ['Seventeen new hats in the crates. Some of them are not quite serious: a rubber duck, a traffic cone, a frog, a cap with a propeller and a fried egg', 'Sedmnáct nových čepic v bednách. Některé nejsou úplně vážné: gumová kachnička, dopravní kužel, žába, kšiltovka s vrtulí a volské oko'],
    ['A bucket hat and a cowboy hat come in any colour, and there is a royal crown for the lucky ones', 'Rybářský a kovbojský klobouk jdou obarvit a na šťastlivce čeká královská koruna']
  ] },
  { version: '0.70.0', date: '2026-12-26', changes: [
    ['Halls of the hospital end with old lifts: zombies slide their doors apart and come out of a wrecked cabin', 'Chodby nemocnice končí starými výtahy: zombíci rozrazí dveře a vylezou z rozbité kabiny'],
    ['The lift to the next floor has a new model: a steel portal, doors with rivets and stickers and a cabin with more in it', 'Výtah do dalšího patra má nový model: ocelový portál, dveře s nýty a nálepkami a propracovanější kabinu'],
    ['Zombies come into rooms from service stairs, not from an empty black hole', 'Do pokojů chodí zombíci ze služebního schodiště, ne z prázdné černé díry']
  ] },
  { version: '0.69.0', date: '2026-12-26', changes: [
    ['13 new trousers in crates: Contestant, Grand Prix, Hologram, Disco ball, Cash, Pizza, Rubber ducks, Banana, Cow, Arcade carpet, Cardboard box, Do not cross and No trousers', '13 nových kalhot v bednách: Soutěžící, Velká cena, Hologram, Diskokoule, Prachy, Pizza, Gumové kachničky, Banán, Kráva, Koberec z herny, Krabice, Zákaz vstupu a Bez kalhot']
  ] },
  { version: '0.68.0', date: '2026-12-26', changes: [
    ['Twelve new pairs of boots in the crates. Seven are not quite serious: duck slippers, bunny slippers, clown shoes, watermelon, cow, pizza and boots out of a cartoon', 'Dvanáct nových párů bot v bednách. Sedm z nich není úplně vážných: kachní a králičí bačkory, klaunské boty, meloun, kráva, pizza a boty jako z kresleného filmu'],
    ['Sneakers of a game show in three looks: Contestant, Cashout in gold and Glitch. And boots with a leopard pattern and with hazard stripes', 'Tenisky jako z televizní soutěže ve třech podobách: Soutěžící, zlatá Výplata a Glitch. A k tomu boty s levhartím vzorem a s výstražnými pruhy']
  ] },
  { version: '0.67.1', date: '2026-12-26', changes: [
    ['The alarm in the hospital comes with every boss now, no longer in a random wave, and ends when the boss is dead', 'Poplach v nemocnici teď přichází s každým bossem, ne v náhodné vlně, a skončí jeho smrtí']
  ] },
  { version: '0.67.0', date: '2026-12-26', changes: [
    ['Alarm in the hospital: during one wave on every floor the power goes out, red lights flash and a siren howls until the wave is over', 'Poplach v nemocnici: při jedné vlně na každém patře vypadne proud, blikají červená světla a houká siréna, dokud vlna neskončí']
  ] },
  { version: '0.66.3', date: '2026-12-26', changes: [
    ['The bed of the intensive care in the hospital is drawn in detail: moulded rails, a bent mattress, folds of the blanket, wheels with brakes and a chart at the feet', 'Lůžko na JIP v nemocnici je propracované: tvarované bočnice, ohnutá matrace, záhyby deky, kolečka s brzdami a karta pacienta v nohách'],
    ['So is the wheelchair: wheels with spokes, a sagging seat, brakes, footrests and handles', 'Stejně tak invalidní vozík: kola s dráty, prověšený sedák, brzdy, stupačky a madla']
  ] },
  { version: '0.66.2', date: '2026-12-26', changes: [
    ['X-rays in the hospital are real ones: a chest, a skull, a hand and a scan of a head', 'Rentgenové snímky v nemocnici jsou skutečné: hrudník, lebka, ruka a CT hlavy']
  ] },
  { version: '0.66.1', date: '2026-12-26', changes: [
    ['Basins in the hospital are real ones now: a bowl with a drain, chromed taps, a mirror that may be cracked, a toothbrush somebody left. In some there is still water, or blood', 'Umyvadla v nemocnici jsou teď opravdová: mísa s odtokem, chromované baterie, zrcadlo, občas prasklé, zapomenutý kartáček. V některých zůstala voda, nebo krev'],
    ['Washing machines in the laundry have a drum you can see into, a glass door, buttons and a display. Some are still running, from others linen hangs out', 'Pračky v prádelně mají buben, do kterého je vidět, skleněná dvířka, tlačítka a displej. Některé ještě běží, z jiných visí prádlo']
  ] },
  { version: '0.66.0', date: '2026-12-26', changes: [
    ['Computers and machines in the hospital show something at last, and it moves: patient records, a night log, security cameras, Snake, motion sensors, a running pulse, a brain scan and more', 'Počítače a přístroje v nemocnici konečně něco ukazují a hýbe se to: karta pacienta, noční deník, bezpečnostní kamery, Snake, čidla pohybu, běžící tep, sken mozku a další']
  ] },
  { version: '0.65.0', date: '2026-12-26', changes: [
    ['A game against zombies ends with a short film: the best moment of every player and how each of you fell, in slow motion. Space or a shot skips it', 'Hra proti zombíkům končí krátkým filmem: nejlepší moment každého hráče a jak kdo padl, zpomaleně. Mezerník nebo výstřel ho přeskočí'],
    ['Who falls alone now sees the fall to the ground, the results come after it', 'Když padneš sám, uvidíš pád na zem a výsledky přijdou až po něm']
  ] },
  { version: '0.64.4', date: '2026-12-26', changes: [
    ['Dentist chairs in the hospital are far more detailed: stitched cushions, a water unit with a bowl, a jointed lamp, drills on hoses and a tray with tools and teeth', 'Zubařská křesla v nemocnici jsou mnohem detailnější: prošívané polstrování, plivátko, kloubová lampa, vrtačky na hadicích a tácek s nástroji a zuby']
  ] },
  { version: '0.64.3', date: '2026-12-26', changes: [
    ['The machine with a screen in the hospital is a real anaesthetic machine: drawers, gas bottles, dials, bellows, hoses with a mask and a screen on an arm', 'Přístroj s obrazovkou v nemocnici je opravdový anesteziologický přístroj: zásuvky, lahve s plynem, budíky, měch, hadice s maskou a obrazovka na rameni']
  ] },
  { version: '0.64.2', date: '2026-12-26', changes: [
    ['Vending machines in the hospital are full of real goods behind glass: crisps, chocolate bars, biscuits, cans and bottles, each machine sells something else', 'Automaty v nemocnici mají za sklem skutečné zboží: chipsy, tyčinky, sušenky, plechovky a lahve, v každém je něco jiného']
  ] },
  { version: '0.64.1', date: '2026-12-26', changes: [
    ['Televisions in the hospital really have no signal: the old ones are full of moving snow, on the flat ones the words float over a blue screen', 'Televize v nemocnici opravdu nemají signál: na starých se hýbe zrnění, na plochých pluje nápis po modré obrazovce']
  ] },
  { version: '0.64.0', date: '2026-12-26', changes: [
    ['The end of a zombie game shows the scoreboard: kills, headshots, score and, with friends, falls and how many you killed together', 'Na konci hry se zombíky je tabulka hráčů: zabití, zásahy do hlavy, skóre a s kamarády i pády a kolik jste jich zabili dohromady']
  ] },
  { version: '0.63.0', date: '2026-12-26', changes: [
    ['Getting a friend up in the zombie mode has an animation: you go down on a knee, put a hand on them and they rise from the ground', 'Oživení kamaráda v zombie módu má animaci: klekneš si, položíš na něj ruku a on se zvedne ze země'],
    ['A step, a shot or aiming gets you off the knee at once and the getting up goes on. Zombies cannot hurt you while you rise', 'Krokem, výstřelem nebo zamířením hned vstaneš z kleku a zvedání běží dál. Než se zvedneš ze země, zombíci tě nezraní']
  ] },
  { version: '0.62.0', date: '2026-12-26', changes: [
    ['With friends against zombies, rounds and first aid are again only for whoever takes them', 'Když hraješ s kamarády proti zombíkům, náboje a lékárničky má zase jen ten, kdo je sebere'],
    ['New upgrade Team player: friends get 25 % of the boxes you take, up to all of it', 'Nové vylepšení Týmový hráč: kamarádi dostanou 25 % z bedýnek, které sebereš, postupně až všechno']
  ] },
  { version: '0.61.0', date: '2026-12-26', changes: [
    ['Settings, Graphics: choose the resolution, such as 1920 × 1080 or 1280 × 720. A lower one gives more FPS, texts stay sharp, and Quality no longer changes what you chose', 'Nastavení, Grafika: vyber si rozlišení, třeba 1920 × 1080 nebo 1280 × 720. Nižší přidá FPS, texty zůstanou ostré a Kvalita ti ho už nezmění']
  ] },
  { version: '0.60.0', date: '2026-12-26', changes: [
    ['When you are down and watch the others, a click goes to the next player and the right button to the previous one, against zombies and in duels', 'Když ležíš a sleduješ ostatní, kliknutím přepneš na dalšího hráče a pravým tlačítkem na předchozího, u zombíků i v soubojích'],
    ['Against zombies you see the name and health of whom you watch', 'U zombíků vidíš jméno a životy toho, koho sleduješ'],
    ['In duels only the jump key skips the rest of a round now, a click does not', 'V soubojích teď zbytek kola přeskočí jen klávesa skoku, kliknutí už ne']
  ] },
  { version: '0.59.0', date: '2026-12-26', changes: [
    ['After every wave of zombies the map is clean again: bodies, blood, bullet holes, cases and broken glass are gone. Boxes with rounds and first aid stay', 'Po každé vlně zombíků je mapa zase čistá: zmizí těla, krev, díry po kulkách, nábojnice i rozbité sklo. Bedýnky s náboji a lékárničky zůstanou']
  ] },
  { version: '0.58.1', date: '2026-12-26', changes: [
    ['Zombies and bosses get tougher much more slowly: health, blows, speed and rest between blows grow less with every wave', 'Zombíci i bossové tuhnou mnohem pomaleji: životy, síla ran, rychlost i tempo útoků rostou s každou vlnou míň']
  ] },
  { version: '0.58.0', date: '2026-12-26', changes: [
    ['Phonk against zombies instead of the eerie music: it grows with the fight, from a quiet beat between waves to a drop when they are close', 'Proti zombíkům hraje místo tísnivé hudby phonk a graduje s bojem: od klidného beatu mezi vlnami až po drop, když jsou blízko'],
    ['Every wave has another song, and bosses have their own, harder from half of their health', 'Každá vlna má jinou skladbu a bossové mají vlastní, od poloviny jejich života ještě tvrdší']
  ] },
  { version: '0.57.2', date: '2026-12-26', changes: [
    ['Zombies are heard from where they are: from the sides, from behind and from above, best in headphones. The sound stays with them when you turn', 'Zombíky slyšíš odtud, kde jsou: ze stran, zezadu i shora, nejlíp ve sluchátkách. Zvuk u nich zůstane, i když se otočíš'],
    ['A zombie far away is much quieter and duller than one that is near', 'Vzdálený zombík je mnohem tišší a tlumenější než ten, co je blízko']
  ] },
  { version: '0.57.1', date: '2026-12-26', changes: [
    ['Handrails in the hospital corridors no longer go across doors, where you could walk through them', 'Dřevěná madla v chodbách nemocnice už nevedou přes dveře, kde se jimi dalo projít']
  ] },
  { version: '0.57.0', date: '2026-12-26', changes: [
    ['Against zombies, flips and other moves now protect you: the more different ones you link, the less zombies hurt you, up to 60 % less', 'Proti zombíkům tě teď salta a další triky chrání: čím víc různých navážeš, tím míň tě zombíci zraní, až o 60 %'],
    ['During a flip and a second after it you take much less damage still, so you can get out of a crowd. Rolls, slides, dodges and vaults do it a little too', 'Při saltu a vteřinu po něm dostaneš ještě mnohem menší zranění, abys mohl z davu utéct. Trochu to umí i kotoul, skluz, úhyb a přeskok'],
    ['Points in the zombie mode are only for killing zombies, moves do not multiply them any more. Best scores start again', 'Body jsou v zombie módu jen za zabití zombíků, triky je už nenásobí. Nejlepší skóre se počítá znovu od začátku']
  ] },
  { version: '0.56.0', date: '2026-12-26', changes: [
    ['Zombies have their own music, seven new songs: eerie and quiet between waves, hard when they are close, and one for bosses', 'Zombíci mají vlastní hudbu, sedm nových skladeb: tichá a tísnivá mezi vlnami, tvrdá, když jsou blízko, a jedna pro bosse'],
    ['A song you pick yourself still plays to its end, and with shuffle off the new ones stay silent', 'Písnička, kterou si vybereš sám, dohraje do konce, a s vypnutým mícháním se nové nepouští']
  ] },
  { version: '0.55.0', date: '2026-12-26', changes: [
    ['Zombies on the ground can be finished with a stomp on the head: F when one crawls or lies in front of you', 'Zombíky na zemi můžeš dorazit dupnutím na hlavu: F, když se před tebou plazí nebo leží'],
    ['It kills anything but a boss with one blow, with an empty magazine too, and your friends see it', 'Kromě bosse zabije každého jednou ranou, i s prázdným zásobníkem a kamarádi to vidí']
  ] },
  { version: '0.54.0', date: '2026-12-26', changes: [
    ['Cars outside the hospital windows have real shapes: round bodies, wheels, glass, lights and plates, ambulances too', 'Auta za okny nemocnice mají skutečné tvary: oblé karoserie, kola, skla, světla i značky, sanitky taky'],
    ['The zombies walking down there have real bodies and a real dragging walk, and cast shadows', 'Zombíci, co tam dole chodí, mají skutečná těla, opravdovou šouravou chůzi a vrhají stíny'],
    ['Houses across the street have balconies, fire escapes, cornices, shops and windows set deep in the walls, with rooms behind those that are lit', 'Domy naproti mají balkony, požární schodiště, římsy, obchody a okna hluboko ve zdi, za rozsvícenými jsou vidět pokoje']
  ] },
  { version: '0.53.0', date: '2026-12-26', changes: [
    ['With friends against zombies, rounds and first aid that one of you finds are for all of you', 'Když hraješ s kamarády proti zombíkům, náboje a lékárničky, které jeden najde, dostanou všichni'],
    ['You see the level of each friend in the corner', 'V rohu vidíš i level každého kamaráda']
  ] },
  { version: '0.52.1', date: '2026-12-26', changes: [
    ['The range opens again', 'Střelnice se zase otevře']
  ] },
  { version: '0.52.0', date: '2026-12-26', changes: [
    ['Zombies and bosses look much more real from near: dead skin with veins, torn and muddy clothes, wounds down to the flesh and blood that ran down', 'Zombíci i bossové vypadají zblízka mnohem skutečněji: mrtvá kůže s žilami, roztrhané a zablácené oblečení, rány až na maso a stékající krev'],
    ['They are easier to see in the dark, and so are the wounds you make', 'Ve tmě jsou líp vidět oni i rány, které jim uděláš'],
    ['No more hole in the neck of the zombie in a suit', 'Zombík v obleku už nemá díru v krku']
  ] },
  { version: '0.51.0', date: '2026-12-26', changes: [
    ['13 new kinds of rooms in the hospital: intensive care, emergency, children, a chapel, laundry, a boiler room, a dentist, washrooms, therapy, an archive, a kitchen, a staff room and isolation', 'V nemocnici je 13 nových druhů místností: intenzivní péče, pohotovost, dětské oddělení, kaple, prádelna, kotelna, zubař, umývárny, rehabilitace, archiv, kuchyně, sesterna a izolace'],
    ['Every floor is another department, so with a ride up the hospital really changes', 'Každé patro patří jinému oddělení, takže se nemocnice po jízdě výtahem opravdu promění'],
    ['Almost 60 new things in rooms and corridors, posters, boards and X-rays on walls, open doors, and small things lying on the floor', 'Skoro 60 nových věcí v pokojích a na chodbách, na stěnách plakáty, nástěnky a rentgeny, otevřené dveře a drobnosti rozházené po zemi']
  ] },
  { version: '0.50.0', date: '2026-12-26', changes: [
    ['Zombies have a scoreboard: hold Tab to see kills, headshots and score, with friends also who fell how many times and how many you killed together', 'Zombíci mají tabulku hráčů: podrž Tab a uvidíš zabití, zásahy do hlavy a skóre, s kamarády i kdo kolikrát padl a kolik jste jich zabili dohromady'],
    ['Until you have an upgrade, you can look around while holding Tab', 'Dokud nemáš žádné vylepšení, můžeš se při držení Tabu rozhlížet']
  ] },
  { version: '0.49.0', date: '2026-12-26', changes: [
    ['The hospital looks real: worn tiles, peeling plaster, terrazzo and chequered floors made from photographs', 'Nemocnice vypadá jako skutečná: ošoupané dlaždice, oprýskaná omítka, teraco a šachovnicové podlahy podle fotek'],
    ['Lamps there cast shadows, their light bounces off the walls and no longer shines through them', 'Lampy v ní vrhají stíny, světlo se odráží od stěn a už skrz ně neprosvítá'],
    ['Dirt, stains, hand prints and blood on walls and floors', 'Špína, skvrny, otisky rukou a krev na stěnách i podlahách']
  ] },
  { version: '0.48.0', date: '2026-12-26', changes: [
    ['With friends against zombies you see in the corner the weapon, the rounds and the upgrades of each of them', 'Když hraješ s kamarády proti zombíkům, vidíš v rohu u každého jeho zbraň, náboje a vylepšení']
  ] },
  { version: '0.47.0', date: '2026-12-26', changes: [
    ['Ten new upgrades for rounds against zombies. Small ones: a reload that keeps rounds, fuller boxes that come sooner, rounds from the dead, rounds back for head shots, or all of them back once', 'Deset nových vylepšení na náboje proti zombíkům. Malá: přebití, které náboje nezahodí, plnější a častější balíčky, náboje od mrtvých, náboj zpátky za hlavu nebo jednou všechny zpátky'],
    ['Big ones: shots that cost no round, a last round that hurts three times more, magazines after every wave and rounds for killing by hand or foot', 'Velká: výstřely, které nestojí náboj, poslední náboj s trojnásobnou ranou, zásobníky po každé vlně a náboje za zabití zblízka']
  ] },
  { version: '0.46.0', date: '2026-12-26', changes: [
    ['There is a city at night behind the windows of the hospital: streets, burning cars, ambulances and those who walk among them. With every ride up you see it from higher', 'Za okny nemocnice je noční město: ulice, hořící auta, sanitky a ti, kdo mezi nimi bloudí. S každou jízdou nahoru ho vidíš z větší výšky'],
    ['Windows of the hospital have real glass that breaks when you shoot it, bars, blinds and curtains', 'Okna nemocnice mají opravdové sklo, které jde rozstřelit, mříže, žaluzie a závěsy'],
    ['A new lift: a cabin of steel, doors with narrow windows and the shaft behind them. On the way it jerks and the light goes out for a moment', 'Nový výtah: ocelová kabina, dveře s úzkými okénky a za nimi ubíhající šachta. Cestou sebou škubne a na chvíli zhasne']
  ] },
  { version: '0.45.0', date: '2026-12-26', changes: [
    ['Zombies move like the dead: they drag a leg behind them, their heads and arms hang and twitch, and each body walks in its own way', 'Zombíci se hýbou jako mrtví: táhnou za sebou nohu, hlava a ruce jim visí a škubou sebou a každé tělo chodí po svém'],
    ['Those without legs haul themselves over the ground hand over hand and reach for your ankles', 'Ti bez nohou se po zemi přitahují rukama a sahají ti po kotnících'],
    ['Up close their hands really go for you, and whoever catches you has you by the shoulders, face to face', 'Zblízka po tobě ruce opravdu jdou, a kdo tě chytí, drží tě za ramena, tváří v tvář']
  ] },
  { version: '0.44.0', date: '2026-12-26', changes: [
    ['Zombies have living faces: their eyes watch you, they blink, bare their teeth when they are near and scream when they strike', 'Zombíci mají živé obličeje: sledují tě očima, mrkají, zblízka cení zuby a při útoku řvou'],
    ['You see it in their faces when you hit them, and their eyes roll up when they die', 'Zásah je jim vidět ve tváři a po smrti obrátí oči v sloup']
  ] },
  { version: '0.43.0', date: '2026-12-26', changes: [
    ['Zombies can catch you: one holds you and bites until you push it off with V, kick it or shoot it', 'Zombíci tě můžou chytit: drží tě a kouše, dokud ho neodstrčíš klávesou V, neodkopneš nebo nezastřelíš'],
    ['Whoever does not get it off in time is pulled down on the back, and can shoot from there', 'Kdo se včas nevysvobodí, toho strhne na záda. Střílet jde i odtud'],
    ['A heavy blow of a brute or a boss throws you off your feet, a dodge or a jump saves you', 'Těžká rána hromotluka nebo bosse tě srazí na zem, zachrání tě úhyb nebo skok']
  ] },
  { version: '0.42.0', date: '2026-12-26', changes: [
    ['New theme song Stack It, the music of the new trailer', 'Nová hlavní písnička Stack It, hudba z nového traileru']
  ] },
  { version: '0.41.0', date: '2026-12-26', changes: [
    ['V pushes back up to three zombies in front of you at once, and they need longer to come back', 'V odstrčí až tři zombíky před tebou najednou a trvá jim déle, než se vrátí']
  ] },
  { version: '0.40.0', date: '2026-12-26', changes: [
    ['Zombies can be played together, up to four players: with friends by a code, or with strangers by a search', 'Zombíky můžete hrát spolu, až ve čtyřech: s kamarády přes kód, nebo s cizími přes hledání'],
    ['A friend may come in the middle of a game, and the code can be written right on the Play screen', 'Kamarád může přijít i uprostřed hry a kód jde napsat rovnou na obrazovce Hrát'],
    ['Whoever falls is got up by a friend who stands beside them for three seconds, or after the wave', 'Kdo padne, toho zvedne kamarád, když u něj tři vteřiny stojí, nebo vstane po vlně'],
    ['With more players more zombies come and bosses last longer', 'Ve víc hráčích chodí víc zombíků a bossové víc vydrží']
  ] },
  { version: '0.39.2', date: '2026-12-26', changes: [
    ['Fewer boxes of rounds and first aid kits come against zombies, so save both', 'Proti zombíkům se objevuje méně bedýnek s náboji i lékárniček, tak s nimi šetři']
  ] },
  { version: '0.39.1', date: '2026-12-26', changes: [
    ['Legs and arms of zombies really come off now: two or three shots of a pistol, one of a strong weapon, and without a leg they crawl on', 'Zombíkům jde opravdu ustřelit noha i ruka: dvě až tři rány z pistole, jedna ze silné zbraně, a bez nohy se plazí dál']
  ] },
  { version: '0.39.0', date: '2026-12-26', changes: [
    ['Against zombies you lose the rounds left in a magazine when you change it, so load at the right moment', 'Když proti zombíkům přebiješ, přijdeš o náboje, které v zásobníku zbyly. Vybírej si, kdy přebít'],
    ['Boxes of rounds have no marks on the screen any more, look for their light', 'Bedýnky s náboji už nemají na obrazovce značky, hledej je podle světla']
  ] },
  { version: '0.38.0', date: '2026-12-26', changes: [
    ['Every upgrade against zombies has its icon, a weapon or a thing on it its own picture', 'Každé vylepšení proti zombíkům má svou ikonu, zbraň nebo doplněk svůj obrázek'],
    ['Icons of all you have are on the screen while you play. Hold Tab and go over them with the mouse to see what they do, in a pause the mouse is enough', 'Ikony všeho, co máš, jsou při hře na obrazovce. Podrž Tab a najeď na ně myší, ukáže se, co umí, v pauze stačí myš']
  ] },
  { version: '0.37.0', date: '2026-12-26', changes: [
    ['The hospital is another one in every game: its rooms, corridors and things are put together anew', 'Nemocnice je v každé hře jiná: pokoje, chodby i vybavení se skládají znovu'],
    ['After every five waves a boss comes. There are three, and each fights in its own way', 'Po každých pěti vlnách přijde boss. Jsou tři a každý bojuje jinak'],
    ['When the boss falls, a big upgrade is yours and a lift takes you to the next floor', 'Když boss padne, vybereš si velké vylepšení a výtah tě odveze do dalšího patra']
  ] },
  { version: '0.36.1', date: '2026-12-26', changes: [
    ['The menu does not freeze when you choose a mode, a map, more players or weapons', 'Menu se nezasekne, když vybíráš mód, mapu, víc hráčů nebo zbraně'],
    ['Free for all and 2 v 2 open without a long stop', 'Sám za sebe a 2 na 2 se otevřou bez dlouhého zaseknutí']
  ] },
  { version: '0.36.0', date: '2026-12-26', changes: [
    ['Against zombies health no longer comes back by itself after a wave, find first aid or choose healing', 'Proti zombíkům se životy po vlně už nedoplňují samy, hledej lékárničky nebo si vyber léčení'],
    ['New small upgrades: health back after every wave, or all of it at once and only once', 'Nová malá vylepšení: část životů po každé vlně, nebo jednorázově všechny'],
    ['Two more small upgrades against zombies: carry more rounds, and first aid that heals more', 'Dvě další malá vylepšení proti zombíkům: uneseš víc nábojů a lékárnička víc vyléčí']
  ] },
  { version: '0.35.0', date: '2026-12-26', changes: [
    ['Rounds are no longer endless against zombies: beside the magazine is how many you have left', 'Proti zombíkům už nejsou náboje nekonečné: vedle zásobníku vidíš, kolik ti jich zbývá'],
    ['Boxes of rounds appear around the map, the more zombies fall, the more of them. With almost nothing left another one always comes', 'Po mapě se objevují bedýnky s náboji, čím víc zombíků padne, tím víc jich je. Když ti skoro nic nezbývá, vždycky přijde další'],
    ['First aid kits heal during a wave too', 'Lékárničky tě vyléčí i během vlny'],
    ['Marks show where the boxes are and how far', 'Značky ukazují, kde bedýnky leží a jak jsou daleko']
  ] },
  { version: '0.34.0', date: '2026-12-26', changes: [
    ['Upgrades against zombies can be a sight, a suppressor, a compensator, a grip, a laser or a light for the weapon you hold', 'Mezi vylepšeními proti zombíkům je i zaměřovač, tlumič, kompenzátor, rukojeť, laser nebo světlo na zbraň, kterou máš'],
    ['With luck you also find a new weapon among them, and it is yours until you fall', 'Se štěstím mezi nimi najdeš i novou zbraň a máš ji, dokud nepadneš']
  ] },
  { version: '0.33.0', date: '2026-12-26', changes: [
    ['Levels in the zombie mode: points fill them, the more style the faster', 'Levely v zombie módu: plní je body, čím víc stylu, tím rychleji'],
    ['Every level brings one of three small upgrades after the wave, chosen by 1, 2 and 3, and it lasts until you fall', 'Za každý level si po vlně vybereš jedno ze tří malých vylepšení klávesami 1, 2 a 3 a platí, dokud nepadneš'],
    ['A pause and the end of the game show what you have', 'Pauza i konec hry ukážou, co všechno máš'],
    ['Small upgrades: more damage, health, rounds, speed or luck, faster loading and Focus. With luck a rare one: burning or electric rounds, a riot vest, a shockwave after a flip', 'Malá vylepšení: víc poškození, životů, nábojů, rychlosti nebo štěstí, rychlejší přebíjení a Fokus. Se štěstím i vzácné: zápalné nebo elektrické náboje, vesta, tlaková vlna po saltu']
  ] },
  { version: '0.32.0', date: '2026-12-26', changes: [
    ['Against zombies everybody begins with a bare Glock, whatever is in the loadout. Skins stay', 'Proti zombíkům začíná každý s holým Glockem, ať má v loadoutu cokoli. Skiny zůstávají']
  ] },
  { version: '0.31.0', date: '2026-12-26', changes: [
    ['Zombies have no end, you play until you fall. No wave gets stuck: who cannot reach you comes again from elsewhere', 'Zombíci nemají konec, hraje se, dokud nepadneš. Žádná vlna se nezasekne: kdo se k tobě nedostane, přijde odjinud'],
    ['The last spitters of a wave come to you instead of waiting far away', 'Poslední plivači ve vlně přijdou za tebou a nečekají v dálce'],
    ['The best score is kept during the game, so you do not lose it by leaving, and so is the furthest wave', 'Nejlepší skóre se ukládá už během hry, takže o něj odchodem nepřijdeš, a s ním i nejvyšší vlna']
  ] },
  { version: '0.30.0', date: '2026-12-26', changes: [
    ['Against zombies health no longer comes back during a wave, only after it, and then all of it', 'Proti zombíkům se životy během vlny už nedoplňují, až po ní, a to všechny']
  ] },
  { version: '0.29.0', date: '2026-12-26', changes: [
    ['Zombies get tougher with every wave: more health, stronger blows and less rest between them', 'Zombíci jsou s každou vlnou tužší: víc životů, silnější rány a mezi nimi míň oddechu'],
    ['The tougher they are, the more their eyes glow', 'Čím jsou tužší, tím víc jim svítí oči']
  ] },
  { version: '0.28.0', date: '2026-12-26', changes: [
    ['Achievements for zombies, on a page of their own: waves, heads, legs, windows, one shot for two and more', 'Achievementy za zombíky na vlastní záložce: vlny, hlavy, nohy, okna, dva jednou ranou a další'],
    ['Bare knuckles is for any wave cleared without a shot', 'Achievement Holýma rukama je za kteroukoli vlnu bez výstřelu']
  ] },
  { version: '0.27.0', date: '2026-12-26', changes: [
    ['Zombies are played only in the hospital now, and it is darker and bloodier: alarm lights, barricades, body bags, writing on the walls', 'Zombíci se teď hrají jen v nemocnici a ta je temnější a krvavější: poplašná světla, barikády, pytle s mrtvými, nápisy na zdech'],
    ['The first wave has 20 zombies, the next ones even more, and all kinds come sooner', 'První vlna má 20 zombíků, další ještě víc a všechny druhy chodí dřív'],
    ['Zombies climb in through broken windows', 'Zombíci lezou dovnitř rozbitými okny'],
    ['A cleared wave brings more brass', 'Za přežitou vlnu je víc mosazi']
  ] },
  { version: '0.26.2', date: '2026-12-26', changes: [
    ['Zombies climb onto things after you and squeeze into gaps, no place is safe', 'Zombíci za tebou vylezou na věci a protáhnou se i mezerou, nikde není bezpečno']
  ] },
  { version: '0.26.1', date: '2026-12-26', changes: [
    ['Special thanks in the credits to (: Honzíg :), Lexiik and Mrkvička for playtesting and ideas', 'Zvláštní poděkování v titulcích: (: Honzíg :), Lexiik a Mrkvička za testování a nápady']
  ] },
  { version: '0.26.0', date: '2026-12-26', changes: [
    ['Green laser for every weapon: the dot shows where the shot goes, and shooting from the hip is more accurate', 'Zelený laser na každou zbraň: tečka ukazuje, kam střela půjde, a střelba od boku je přesnější'],
    ['Weapon light for every weapon: it lights dark places and dazzles opponents who look into it', 'Světlo na každou zbraň: posvítí do tmy a oslní soupeře, který se do něj dívá'],
    ['Both come from crates, L switches them on and off', 'Obojí padá z beden, L je zapíná a vypíná']
  ] },
  { version: '0.25.0', date: '2026-12-26', changes: [
    ['Zombies instead of the arena: hold out against wave after wave', 'Zombíci místo arény: braň se vlnu za vlnou'],
    ['Six kinds: walkers, crawlers, runners, spitters, bloaters that burst, and brutes', 'Šest druhů: chodci, plazivci, běžci, plivači, nafouklí, co vybuchují, a hromotluci'],
    ['Three maps of their own: Cemetery, Hospital and Gas station', 'Tři vlastní mapy: Hřbitov, Nemocnice a Benzínka'],
    ['Shoot off their arms and legs, they come on without them', 'Ustřel jim ruce i nohy, jdou dál i bez nich']
  ] },
  { version: '0.24.1', date: '2026-12-26', changes: [
    ['A match starts again on the web, it stopped with "The duel did not load"', 'Zápas na webu se zase spustí, končil hláškou „The duel did not load“']
  ] },
  { version: '0.24.0', date: '2026-12-26', changes: [
    ['The game speaks Czech too, the language is in the settings', 'Hra umí i česky, jazyk se přepíná v nastavení']
  ] },
  { version: '0.23.1', date: '2026-12-26', changes: [
    ['Wall jumps, wall runs and flips no longer throw you through a wall when you hit the ceiling', 'Odraz od zdi, běh po zdi ani salto tě už neprohodí zdí, když narazíš do stropu'],
    ['Up on something close under the ceiling you stay crouched', 'Na věci těsně pod stropem zůstaneš v dřepu']
  ] },
  { version: '0.23.0', date: '2026-12-26', changes: [
    ['Three grips under the handguard of the AK-47, Dragunov and SSG 10, the left hand holds them', 'Tři přední rukojeti na AK-47, Dragunov a SSG 10, levá ruka je drží'],
    ['With a grip the rifle kicks less, find them in crates and put them on in the loadout', 'S rukojetí puška míň kope, padají z beden a nasazují se ve výbavě']
  ] },
  { version: '0.22.0', date: '2026-12-26', changes: [
    ['Skins go on the body, the barrel or slide, and the attachments each on its own', 'Skiny jdou nanést zvlášť na tělo zbraně, na hlaveň nebo závěr a na doplňky'],
    ['The skins you had chosen stay on the whole weapon', 'Skiny, které máš vybrané, zůstávají na celé zbrani']
  ] },
  { version: '0.21.0', date: '2026-12-26', changes: [
    ['The main menu shows the version of the game, a click opens the list of all changes', 'Hlavní menu ukazuje verzi hry a po kliknutí seznam všech změn'],
    ['Credits in the main menu: who made the game, music, sounds and licences', 'Titulky v hlavním menu: kdo hru udělal, hudba, zvuky a licence']
  ] },
  { version: '0.20.0', date: '2026-12-26', changes: [
    ['Run along walls and jump off them', 'Běhej po zdech a odrážej se od nich'],
    ['Climb up onto higher things', 'Vylez i na vyšší věci'],
    ['Your opponents do both too', 'Obojí umí i soupeři'],
    ['Four maps, eight weapons and seven attachments for now, the others come back later', 'Zatím čtyři mapy, osm zbraní a sedm doplňků, ostatní se vrátí později']
  ] },
  { version: '0.19.0', date: '2026-12-25', changes: [
    ['Achievements that pay brass, in the main menu', 'Achievementy v hlavním menu, vyplácejí mosaz'],
    ['Names of players and teams, and a scoreboard on Tab', 'Jména hráčů a týmů a tabulka výsledků na Tab'],
    ['After you fall you can watch the others, also through their eyes', 'Když padneš, můžeš sledovat ostatní, i jejich očima'],
    ['The loadout is easier to look through', 'Ve výbavě se líp hledá']
  ] },
  { version: '0.18.0', date: '2026-12-25', changes: [
    ['Free for all of 2 to 5 players and 2 v 2, with friends or against the computer', 'Každý proti každému pro 2 až 5 hráčů a 2 na 2, s kamarády i proti počítači'],
    ['Search for an opponent online', 'Hledání soupeře online'],
    ['Choose the weapons of a match: own loadout, only pistols, only long ones or a single one', 'Vyber zbraně zápasu: vlastní výbava, jen pistole, jen dlouhé, nebo jedna pro všechny'],
    ['New weapons: MAC-10 and Dragunov SVD', 'Nové zbraně: MAC-10 a Dragunov SVD']
  ] },
  { version: '0.17.0', date: '2026-12-25', changes: [
    ['Keys can be changed in the settings, aim and sprint can be held or switched', 'Klávesy jdou změnit v nastavení, míření a sprint můžeš držet nebo přepínat'],
    ['The camera flies through maps behind the main menu', 'Za hlavním menu prolétá kamera mapami'],
    ['Shortcuts of the browser no longer end a game', 'Zkratky prohlížeče už neukončí hru'],
    ['Ten phonk songs', 'Deset phonkových písniček']
  ] },
  { version: '0.16.0', date: '2026-12-25', changes: [
    ['A match is won by points and tricks before a kill multiply them', 'Zápas se vyhrává na body a triky před zásahem je násobí'],
    ['Every round once more as a film, after a match a montage you can save', 'Každé kolo znovu jako film, po zápase sestřih, který si můžeš uložit'],
    ['New maps made for moves: Rooftop, Park and Mall', 'Nové mapy pro pohyb: Rooftop, Park a Mall'],
    ['Cases, holes and broken glass stay until the end of a match', 'Nábojnice, díry a rozbité sklo zůstávají až do konce zápasu']
  ] },
  { version: '0.15.0', date: '2026-12-25', changes: [
    ['You look out of the eyes of your fighter, so you feel every move', 'Díváš se přímo očima své postavy, takže cítíš každý pohyb'],
    ['Bullets go through thin things and break pieces off walls', 'Kulky prolétnou tenkými věcmi a ulamují kusy zdí'],
    ['Fighters move with the whole body and fall like real people', 'Postavy se hýbou celým tělem a padají jako skuteční lidé']
  ] },
  { version: '0.14.0', date: '2026-12-25', changes: [
    ['Dodge, rolls and flips to all sides, lying down', 'Úhyb, kotouly a salta do všech stran, ležení'],
    ['Slides chain with jumps and keep their speed', 'Skluzy navazují na skoky a drží rychlost'],
    ['Focus: style fills it, T slows the time down', 'Focus: plní se stylem a T zpomalí čas'],
    ['The opponent slides, jumps and dodges too', 'Soupeř také klouže, skáče a uhýbá']
  ] },
  { version: '0.13.0', date: '2026-12-25', changes: [
    ['Assembly, a mode where you take a pistol apart and put it together by hand', 'Assembly, mód, ve kterém rukama rozebereš a složíš pistoli'],
    ['A new weapon: R8 revolver', 'Nová zbraň: revolver R8'],
    ['Maps have surfaces made from photos', 'Mapy mají povrchy z fotek'],
    ['Ten new songs', 'Deset nových písniček']
  ] },
  { version: '0.12.0', date: '2026-12-25', changes: [
    ['Kicks, pushes and blows with the pistol', 'Kopy, odstrčení a údery pistolí'],
    ['A sniper rifle with a scope: SSG 10', 'Odstřelovačka se zaměřovačem: SSG 10'],
    ['Three large maps: Sawmill, Night port and Grand hotel', 'Tři velké mapy: Sawmill, Night port a Grand hotel']
  ] },
  { version: '0.11.0', date: '2026-12-25', changes: [
    ['Brass for playing, crates and things to unlock', 'Mosaz za hraní, bedny a věci k odemčení'],
    ['Skins for weapons and everything on them', 'Skiny na zbraně a všechno, co je na nich'],
    ['Steps sound by what is under your feet', 'Kroky znějí podle toho, po čem jdeš']
  ] },
  { version: '0.10.0', date: '2026-12-24', changes: [
    ['You see your own body, shoes and shadow', 'Vidíš vlastní tělo, boty a stín'],
    ['Jump over walls and crates', 'Přeskakuj zídky a bedny'],
    ['Graphics in the settings: fullscreen, FPS limit and details', 'Grafika v nastavení: celá obrazovka, limit FPS a detaily']
  ] },
  { version: '0.9.0', date: '2026-12-24', changes: [
    ['Dress your character: masks, hats, tops, trousers, boots and gloves', 'Obleč si postavu: kukly, čepice, svetry, kalhoty, boty a rukavice'],
    ['A music player in the menu, with your own songs too', 'Přehrávač hudby v menu, i s vlastními písničkami'],
    ['Play opens pictures of all modes', 'Po Play vybíráš mód z obrázků']
  ] },
  { version: '0.8.0', date: '2026-12-24', changes: [
    ['1 v 1 with a friend', '1 na 1 s kamarádem'],
    ['A new fighter who reacts to hits', 'Nová postava, která reaguje na zásahy']
  ] },
  { version: '0.7.0', date: '2026-12-24', changes: [
    ['Loadout: choose weapons and what is on them, in 3D', 'Výbava: vyber si zbraně a co na nich je, ve 3D'],
    ['AK-47, Desert Eagle and Colt 1911', 'AK-47, Desert Eagle a Colt 1911']
  ] },
  { version: '0.6.0', date: '2026-12-23', changes: [
    ['New weapons: pump shotgun, CZ P-10 C and Walther PDP', 'Nové zbraně: pumpovací brokovnice, CZ P-10 C a Walther PDP'],
    ['Suppressor, compensator, muzzle brake and new sights', 'Tlumič, kompenzátor, úsťová brzda a nová mířidla']
  ] },
  { version: '0.5.0', date: '2026-12-23', changes: [
    ['1 v 1 against the computer', '1 na 1 proti počítači'],
    ['Maps Desert town, Garage and Christmas square', 'Mapy Desert town, Garage a Christmas square'],
    ['Songs that follow how tense it is', 'Písničky podle toho, jak je to napínavé']
  ] },
  { version: '0.4.0', date: '2026-12-23', changes: [
    ['Main menu, settings and a new look of everything over the picture', 'Hlavní menu, nastavení a nový vzhled všeho na obrazovce'],
    ['Slide out of a run', 'Skluz z běhu'],
    ['More ways to reload the Glock and to look it over', 'Víc způsobů, jak Glock přebít a prohlédnout si ho']
  ] },
  { version: '0.3.0', date: '2026-12-23', changes: [
    ['Arena: waves of crash test dummies', 'Aréna: vlny testovacích figurín'],
    ['Crouch and jump', 'Dřep a skok']
  ] },
  { version: '0.2.0', date: '2026-12-23', changes: [
    ['Two hands hold the weapon and reload it', 'Zbraň drží a přebíjejí dvě ruce'],
    ['Gloves and sights to choose from', 'Rukavice a mířidla na výběr']
  ] },
  { version: '0.1.0', date: '2026-12-23', changes: [
    ['A shooting range with the Glock 19', 'Střelnice s Glockem 19']
  ] }
];
