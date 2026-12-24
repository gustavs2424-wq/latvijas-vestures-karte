/* Latvijas Vēstures Karte — notikumu dati (LV + EN)
   Katram notikumam: id, gads, laikmets (era), kategorija (cat), koordinātas,
   mēnesis/diena (ja zināmi — "Šodien vēsturē"), un teksti abās valodās. */

const ERAS = [
  { lv: 'Senā Latvija', en: 'Ancient Latvia', from: -9000, to: 1200,
    range: { lv: 'līdz 1200. gadam', en: 'before 1200' },
    intro: { lv: 'Pirmie cilvēki šeit ieradās pēc ledus laikmeta. Vēlāk izveidojās baltu ciltis un lībieši.', en: 'The first people came after the Ice Age. Later the Baltic tribes and the Livonians formed.' } },
  { lv: 'Viduslaiki un Livonija', en: 'Middle Ages and Livonia', from: 1200, to: 1561,
    range: { lv: '1200 – 1561', en: '1200 – 1561' },
    intro: { lv: 'Vācu krustneši iekaroja Baltiju, un izveidojās Livonija. Rīga kļuva par Hanzas pilsētu.', en: 'German crusaders conquered the Baltic lands and formed Livonia. Riga became a Hanseatic town.' } },
  { lv: 'Lielvaru laiki', en: 'Under foreign powers', from: 1561, to: 1918,
    range: { lv: '1561 – 1918', en: '1561 – 1918' },
    intro: { lv: 'Polija, Zviedrija un Krievija cīnījās par šīm zemēm. 19. gadsimtā latvieši kļuva par tautu.', en: 'Poland, Sweden and Russia fought over these lands. In the 19th century Latvians became a nation.' } },
  { lv: 'Neatkarīgā Latvija', en: 'Independent Latvia', from: 1918, to: 1940,
    range: { lv: '1918 – 1940', en: '1918 – 1940' },
    intro: { lv: 'Latvija kļuva neatkarīga, izcīnīja brīvību un 20 gados izveidoja savu valsti.', en: 'Latvia declared independence, won the war for it and built its own state in 20 years.' } },
  { lv: 'Okupācija', en: 'Occupation', from: 1940, to: 1991,
    range: { lv: '1940 – 1991', en: '1940 – 1991' },
    intro: { lv: 'PSRS un nacistiskā Vācija okupēja Latviju. Desmitiem tūkstošu cilvēku izsūtīja uz Sibīriju.', en: 'The USSR and Nazi Germany occupied Latvia. Tens of thousands were deported to Siberia.' } },
  { lv: 'Atjaunotā Latvija', en: 'Restored Latvia', from: 1991, to: 2026,
    range: { lv: '1991 – mūsdienas', en: '1991 – today' },
    intro: { lv: 'Latvija atguva neatkarību un pievienojās Eiropas Savienībai un NATO.', en: 'Latvia regained independence and joined the European Union and NATO.' } }
];

const CATEGORIES = {
  war:     { lv: 'Kari un konflikti', en: 'Wars and conflicts' },
  city:    { lv: 'Pilsētas', en: 'Cities' },
  state:   { lv: 'Valsts un vara', en: 'State and power' },
  culture: { lv: 'Kultūra', en: 'Culture' },
  repress: { lv: 'Represijas', en: 'Repressions' }
};

const EVENTS = [
  {
    id: 'zvejnieki', year: -7000, era: 0, cat: 'culture', lat: 57.7400, lng: 25.2900,
    lv: {
      date: 'ap 7000. g. p.m.ē.', place: 'Zvejnieki, pie Burtnieku ezera',
      title: 'Zvejnieku kapulauks',
      summary: 'Viens no lielākajiem akmens laikmeta kapulaukiem Ziemeļeiropā.',
      text: ['Pie Burtnieku ezera atrasts akmens laikmeta kapulauks, kurā mirušos apglabāja vairāku tūkstošu gadu garumā.',
             'Arheologi tur atraduši vairāk nekā 300 apbedījumu, kā arī rotaslietas no dzīvnieku zobiem un dzintara. Tas pierāda, ka cilvēki Latvijas teritorijā dzīvoja jau ilgi pirms rakstītās vēstures.'],
      people: 'Akmens laikmeta mednieki un zvejnieki'
    },
    en: {
      date: 'c. 7000 BC', place: 'Zvejnieki, by Lake Burtnieks',
      title: 'Zvejnieki burial ground',
      summary: 'One of the largest Stone Age burial grounds in Northern Europe.',
      text: ['A Stone Age burial ground was found by Lake Burtnieks, where the dead were buried over several thousand years.',
             'Archaeologists found more than 300 burials there, along with ornaments made of animal teeth and amber. It proves that people lived in the territory of Latvia long before written history.'],
      people: 'Stone Age hunters and fishers'
    }
  },
  {
    id: 'riga-1201', year: 1201, era: 1, cat: 'city', lat: 56.9496, lng: 24.1052,
    lv: {
      date: '1201', place: 'Rīga',
      title: 'Rīgas dibināšana',
      summary: 'Bīskaps Alberts pie Rīdzenes upītes dibina Rīgu.',
      text: ['1201. gadā bīskaps Alberts pārcēla bīskapijas centru uz vietu pie Rīdzenes upītes un Daugavas, kur jau pirms tam bija lībiešu apmetne.',
             'Rīga ātri kļuva par svarīgu tirdzniecības pilsētu, jo caur to gāja ceļš pa Daugavu uz Krieviju. Šo gadu uzskata par Rīgas dibināšanas gadu.'],
      people: 'Bīskaps Alberts'
    },
    en: {
      date: '1201', place: 'Riga',
      title: 'Founding of Riga',
      summary: 'Bishop Albert founds Riga on the Rīdzene stream.',
      text: ['In 1201 Bishop Albert moved the centre of his bishopric to a site on the Rīdzene stream and the Daugava river, where a Livonian settlement already existed.',
             'Riga quickly became an important trading town, because the trade route along the Daugava to Russia passed through it. This year is considered the year Riga was founded.'],
      people: 'Bishop Albert'
    }
  },
  {
    id: 'jersika-1209', year: 1209, era: 1, cat: 'war', lat: 56.2050, lng: 26.2000,
    lv: {
      date: '1209', place: 'Jersika',
      title: 'Jersikas iekarošana',
      summary: 'Bīskapa Alberta karaspēks ieņem latgaļu valsts centru Jersiku.',
      text: ['Jersika bija viena no spēcīgākajām latgaļu valstīm pie Daugavas, un to valdīja valdnieks Visvaldis.',
             '1209. gadā bīskapa Alberta karaspēks pili ieņēma un nodedzināja. Visvaldim nācās atzīt bīskapa varu un daļu zemju atdot. Tas bija svarīgs solis vācu krustnešu varas izplatībā.'],
      people: 'Visvaldis, bīskaps Alberts'
    },
    en: {
      date: '1209', place: 'Jersika',
      title: 'Conquest of Jersika',
      summary: 'Bishop Albert’s army takes Jersika, the centre of a Latgalian state.',
      text: ['Jersika was one of the strongest Latgalian states on the Daugava and was ruled by King Visvaldis.',
             'In 1209 Bishop Albert’s army captured and burned the castle. Visvaldis had to accept the bishop’s rule and give up part of his lands. It was an important step in the spread of German crusader power.'],
      people: 'Visvaldis, Bishop Albert'
    }
  },
  {
    id: 'durbe-1260', year: 1260, month: 7, day: 13, era: 1, cat: 'war', lat: 56.5872, lng: 21.3695,
    lv: {
      date: '13.07.1260', place: 'Durbe',
      title: 'Durbes kauja',
      summary: 'Kurši un lietuvieši sakauj Livonijas ordeni.',
      text: ['Durbes kaujā pie Durbes ezera Livonijas ordeņa karaspēks cieta vienu no smagākajiem zaudējumiem savā vēsturē.',
             'Kaujas laikā kurši pārgāja lietuviešu pusē, un tas izšķīra kaujas iznākumu. Pēc kaujas sākās vairāki vietējo cilšu sacelšanās viļņi pret ordeni.'],
      people: 'Kurši, lietuvieši, Livonijas ordenis'
    },
    en: {
      date: '13 July 1260', place: 'Durbe',
      title: 'Battle of Durbe',
      summary: 'The Curonians and Lithuanians defeat the Livonian Order.',
      text: ['At the Battle of Durbe, by Lake Durbe, the army of the Livonian Order suffered one of the worst defeats in its history.',
             'During the battle the Curonians switched to the Lithuanian side, which decided the outcome. After the battle several waves of local uprisings against the Order began.'],
      people: 'Curonians, Lithuanians, Livonian Order'
    }
  },
  {
    id: 'hanza-1282', year: 1282, era: 1, cat: 'city', lat: 56.9474, lng: 24.1068,
    lv: {
      date: '1282', place: 'Rīga',
      title: 'Rīga iestājas Hanzas savienībā',
      summary: 'Rīga kļūst par daļu no lielās Ziemeļeiropas tirdzniecības savienības.',
      text: ['Hanzas savienība bija tirgotāju pilsētu apvienība, kas valdīja pār tirdzniecību Baltijas un Ziemeļu jūrā.',
             'Dalība Hanzā padarīja Rīgu bagātu. Pilsētā attīstījās amati un tirdzniecība, un tika celtas lielas noliktavas un ģildes nami.'],
      people: 'Rīgas tirgotāji'
    },
    en: {
      date: '1282', place: 'Riga',
      title: 'Riga joins the Hanseatic League',
      summary: 'Riga becomes part of the great Northern European trading league.',
      text: ['The Hanseatic League was a union of merchant towns that dominated trade on the Baltic and North Seas.',
             'Membership made Riga rich. Crafts and trade grew in the town, and large warehouses and guild halls were built.'],
      people: 'Riga merchants'
    }
  },
  {
    id: 'reformacija-1522', year: 1522, era: 1, cat: 'culture', lat: 56.9475, lng: 24.1092,
    lv: {
      date: '1522', place: 'Rīga, Pēterbaznīca',
      title: 'Reformācija Rīgā',
      summary: 'Rīgā sāk izplatīties luterticība.',
      text: ['1522. gadā Pēterbaznīcā notika disputs, pēc kura Rīgas rāte atbalstīja Andreasa Knopkena luterisko mācību.',
             'Reformācija mainīja baznīcas dzīvi, un dievkalpojumus sāka noturēt arī vietējo cilvēku valodās. Tas vēlāk veicināja grāmatu izdošanu latviešu valodā.'],
      people: 'Andreass Knopkens'
    },
    en: {
      date: '1522', place: 'Riga, St Peter’s Church',
      title: 'The Reformation in Riga',
      summary: 'Lutheranism begins to spread in Riga.',
      text: ['In 1522 a public dispute was held in St Peter’s Church, after which the Riga town council supported Andreas Knopken’s Lutheran teaching.',
             'The Reformation changed church life, and services began to be held in local languages too. This later helped books to be published in Latvian.'],
      people: 'Andreas Knopken'
    }
  },
  {
    id: 'hercogiste-1561', year: 1561, month: 11, day: 28, era: 2, cat: 'state', lat: 56.6540, lng: 23.7310,
    lv: {
      date: '28.11.1561', place: 'Jelgava (vēlākā galvaspilsēta)',
      title: 'Kurzemes un Zemgales hercogiste',
      summary: 'Livonija sabrūk, un izveidojas Kurzemes un Zemgales hercogiste.',
      text: ['Livonijas karā novājinātā Livonijas konfederācija sabruka. Ar Viļņas ūniju 1561. gadā ordeņa zemes nonāca Polijas-Lietuvas varā.',
             'Pēdējais ordeņa mestrs Gothards Ketlers kļuva par Kurzemes un Zemgales hercogu. Hercogistes galvaspilsēta vēlāk bija Jelgava.'],
      people: 'Gothards Ketlers'
    },
    en: {
      date: '28 November 1561', place: 'Jelgava (later capital)',
      title: 'Duchy of Courland and Semigallia',
      summary: 'Livonia collapses and the Duchy of Courland and Semigallia is created.',
      text: ['Weakened by the Livonian War, the Livonian Confederation collapsed. With the Union of Vilnius in 1561 the Order’s lands came under Polish-Lithuanian rule.',
             'The last Master of the Order, Gotthard Kettler, became Duke of Courland and Semigallia. The duchy’s capital was later Jelgava.'],
      people: 'Gotthard Kettler'
    }
  },
  {
    id: 'cesis-1577', year: 1577, era: 2, cat: 'war', lat: 57.3125, lng: 25.2700,
    lv: {
      date: '1577', place: 'Cēsu pils',
      title: 'Cēsu pils aplenkums',
      summary: 'Pils aizstāvji uzspridzina sevi, lai nepadotos Ivana Bargā karaspēkam.',
      text: ['Livonijas kara laikā Krievijas cara Ivana Bargā karaspēks aplenca Cēsu pili.',
             'Saprotot, ka pili nosargāt nevar, aizstāvji neatdeva to ienaidniekam un uzspridzināja paši sevi. Šis notikums kļuva par drosmes simbolu.'],
      people: 'Ivans IV Bargais'
    },
    en: {
      date: '1577', place: 'Cēsis Castle',
      title: 'Siege of Cēsis Castle',
      summary: 'The defenders blow themselves up rather than surrender to Ivan the Terrible.',
      text: ['During the Livonian War the army of Russian Tsar Ivan the Terrible besieged Cēsis Castle.',
             'Realising the castle could not be held, the defenders refused to hand it over and blew themselves up. The event became a symbol of courage.'],
      people: 'Ivan IV the Terrible'
    }
  },
  {
    id: 'zviedri-1621', year: 1621, era: 2, cat: 'war', lat: 56.9510, lng: 24.1006,
    lv: {
      date: '1621', place: 'Rīga',
      title: 'Zviedri ieņem Rīgu',
      summary: 'Zviedrijas karalis Gustavs II Ādolfs ieņem Rīgu.',
      text: ['Polijas-Zviedrijas kara laikā Zviedrijas karalis Gustavs II Ādolfs aplenca un ieņēma Rīgu.',
             'Sākās tā sauktie „zviedru laiki” Vidzemē. Zviedri dibināja skolas un vēlāk atbalstīja Bībeles tulkošanu latviešu valodā.'],
      people: 'Gustavs II Ādolfs'
    },
    en: {
      date: '1621', place: 'Riga',
      title: 'Sweden captures Riga',
      summary: 'King Gustavus Adolphus of Sweden takes Riga.',
      text: ['During the Polish-Swedish War, King Gustavus II Adolphus of Sweden besieged and captured Riga.',
             'This began the so-called “Swedish times” in Vidzeme. The Swedes founded schools and later supported translating the Bible into Latvian.'],
      people: 'Gustavus II Adolphus'
    }
  },
  {
    id: 'kolonijas-1651', year: 1651, era: 2, cat: 'state', lat: 57.3940, lng: 21.5640,
    lv: {
      date: '1651', place: 'Ventspils',
      title: 'Hercoga Jēkaba kolonijas',
      summary: 'Kurzemes hercogiste iegūst kolonijas Gambijā un vēlāk Tobāgo.',
      text: ['Hercoga Jēkaba laikā Kurzemes hercogiste bija bagāta: Ventspilī būvēja kuģus, un attīstījās manufaktūras.',
             '1651. gadā hercogiste ieguva salu Gambijas upē Āfrikā, bet 1654. gadā – Tobāgo salu Karību jūrā. Tā bija viena no mazākajām valstīm, kurai bija kolonijas.'],
      people: 'Hercogs Jēkabs Ketlers'
    },
    en: {
      date: '1651', place: 'Ventspils',
      title: 'Duke Jacob’s colonies',
      summary: 'The Duchy of Courland gains colonies in Gambia and later Tobago.',
      text: ['Under Duke Jacob the Duchy of Courland was wealthy: ships were built in Ventspils and manufacturing grew.',
             'In 1651 the duchy gained an island in the Gambia River in Africa, and in 1654 the island of Tobago in the Caribbean. It was one of the smallest states ever to have colonies.'],
      people: 'Duke Jacob Kettler'
    }
  },
  {
    id: 'bibele-1689', year: 1689, era: 2, cat: 'culture', lat: 57.4230, lng: 27.0470,
    lv: {
      date: '1689', place: 'Alūksne',
      title: 'Glika Bībeles tulkojums',
      summary: 'Ernsts Gliks pabeidz Bībeles tulkojumu latviešu valodā.',
      text: ['Mācītājs Ernsts Gliks Alūksnē vairākus gadus tulkoja Bībeli latviešu valodā un darbu pabeidza 1689. gadā.',
             'Pilnā Bībele tika iespiesta 1694. gadā. Tā ilgu laiku bija svarīgākā grāmata latviešu valodā un ietekmēja latviešu rakstu valodas attīstību.'],
      people: 'Ernsts Gliks'
    },
    en: {
      date: '1689', place: 'Alūksne',
      title: 'Glück’s Bible translation',
      summary: 'Ernst Glück completes the translation of the Bible into Latvian.',
      text: ['Pastor Ernst Glück spent several years in Alūksne translating the Bible into Latvian and finished in 1689.',
             'The full Bible was printed in 1694. For a long time it was the most important book in Latvian and shaped the development of the written language.'],
      people: 'Ernst Glück'
    }
  },
  {
    id: 'riga-1710', year: 1710, era: 2, cat: 'war', lat: 56.9480, lng: 24.1120,
    lv: {
      date: '1710', place: 'Rīga',
      title: 'Rīga nonāk Krievijas varā',
      summary: 'Lielā Ziemeļu kara laikā Rīga kapitulē Krievijas karaspēkam.',
      text: ['Lielā Ziemeļu kara laikā Krievijas cara Pētera I karaspēks ilgi aplenca Rīgu. Pilsētā plosījās mēris un bads.',
             '1710. gadā Rīga kapitulēja. Vidzeme nonāca Krievijas impērijas sastāvā gandrīz uz diviem gadsimtiem.'],
      people: 'Pēteris I'
    },
    en: {
      date: '1710', place: 'Riga',
      title: 'Riga comes under Russian rule',
      summary: 'During the Great Northern War, Riga surrenders to the Russian army.',
      text: ['During the Great Northern War the army of Russian Tsar Peter I besieged Riga for a long time. Plague and famine raged in the city.',
             'In 1710 Riga surrendered. Vidzeme became part of the Russian Empire for almost two centuries.'],
      people: 'Peter I'
    }
  },
  {
    id: 'kurzeme-1795', year: 1795, era: 2, cat: 'state', lat: 56.6512, lng: 23.7130,
    lv: {
      date: '1795', place: 'Jelgava',
      title: 'Kurzeme pievienota Krievijai',
      summary: 'Kurzemes hercogiste beidz pastāvēt un tiek pievienota Krievijas impērijai.',
      text: ['Pēc Polijas-Lietuvas valsts trešās dalīšanas 1795. gadā Kurzemes un Zemgales hercogiste tika pievienota Krievijas impērijai.',
             'Līdz ar to gandrīz visa mūsdienu Latvijas teritorija nonāca Krievijas varā. Hercogistes vietā izveidoja Kurzemes guberņu.'],
      people: 'Pēdējais hercogs Pēteris Bīrons'
    },
    en: {
      date: '1795', place: 'Jelgava',
      title: 'Courland joins the Russian Empire',
      summary: 'The Duchy of Courland ends and is annexed by the Russian Empire.',
      text: ['After the third partition of Poland-Lithuania in 1795, the Duchy of Courland and Semigallia was annexed by the Russian Empire.',
             'Almost all of present-day Latvia was now under Russian rule. The duchy was replaced by the Governorate of Courland.'],
      people: 'Last duke Peter von Biron'
    }
  },
  {
    id: 'dzimtbusana-1817', year: 1817, era: 2, cat: 'state', lat: 56.6480, lng: 23.7230,
    lv: {
      date: '1817', place: 'Kurzeme',
      title: 'Dzimtbūšanas atcelšana Kurzemē',
      summary: 'Zemnieki Kurzemē kļūst personiski brīvi.',
      text: ['1817. gadā Kurzemē atcēla dzimtbūšanu, 1819. gadā – Vidzemē, bet Latgalē tikai 1861. gadā.',
             'Zemnieki kļuva personiski brīvi, taču zeme joprojām piederēja muižniekiem. Tomēr tas bija pirmais solis ceļā uz latviešu tautas attīstību.'],
      people: 'Kurzemes zemnieki'
    },
    en: {
      date: '1817', place: 'Courland',
      title: 'Serfdom abolished in Courland',
      summary: 'Peasants in Courland become personally free.',
      text: ['Serfdom was abolished in Courland in 1817, in Vidzeme in 1819, and in Latgale only in 1861.',
             'Peasants became personally free, but the land still belonged to the nobility. Even so, it was the first step towards the development of the Latvian nation.'],
      people: 'Peasants of Courland'
    }
  },
  {
    id: 'rlb-1868', year: 1868, era: 2, cat: 'culture', lat: 56.9524, lng: 24.1162,
    lv: {
      date: '1868', place: 'Rīga',
      title: 'Rīgas Latviešu biedrības dibināšana',
      summary: 'Tiek dibināta pirmā lielā latviešu sabiedriskā organizācija.',
      text: ['Jaunlatviešu kustības laikā latvieši sāka apzināties sevi kā tautu. 1868. gadā Rīgā dibināja Rīgas Latviešu biedrību.',
             'Biedrība kļuva par latviešu kultūras centru: tā rīkoja teātra izrādes, koncertus un atbalstīja latviešu grāmatas un izglītību.'],
      people: 'Jaunlatvieši'
    },
    en: {
      date: '1868', place: 'Riga',
      title: 'Riga Latvian Society founded',
      summary: 'The first major Latvian public organisation is founded.',
      text: ['During the Young Latvian movement Latvians began to see themselves as a nation. In 1868 the Riga Latvian Society was founded.',
             'The society became the centre of Latvian culture: it staged plays and concerts and supported Latvian books and education.'],
      people: 'The Young Latvians'
    }
  },
  {
    id: 'dziesmu-svetki-1873', year: 1873, era: 2, cat: 'culture', lat: 56.9617, lng: 24.1067,
    lv: {
      date: '1873', place: 'Rīga',
      title: 'Pirmie Vispārējie latviešu Dziesmu svētki',
      summary: 'Rīgā notiek pirmie latviešu Dziesmu svētki.',
      text: ['1873. gada jūnijā Rīgā notika pirmie Vispārējie latviešu Dziesmu svētki. Tos rīkoja Rīgas Latviešu biedrība.',
             'Svētkos piedalījās ap tūkstoš dziedātāju no visas Latvijas. Kopš tā laika Dziesmu svētki ir kļuvuši par vienu no svarīgākajām latviešu tradīcijām un ir iekļauti UNESCO sarakstā.'],
      people: 'Rīgas Latviešu biedrība'
    },
    en: {
      date: '1873', place: 'Riga',
      title: 'First Latvian Song Festival',
      summary: 'The first Latvian Song Festival takes place in Riga.',
      text: ['In June 1873 the first General Latvian Song Festival took place in Riga, organised by the Riga Latvian Society.',
             'About a thousand singers from all over Latvia took part. Since then the Song Festival has become one of the most important Latvian traditions and is on the UNESCO list.'],
      people: 'Riga Latvian Society'
    }
  },
  {
    id: 'dainas-1894', year: 1894, era: 2, cat: 'culture', lat: 56.9441, lng: 24.0847,
    lv: {
      date: '1894', place: 'Rīga (Dainu skapis LNB)',
      title: 'Iznāk „Latvju dainas”',
      summary: 'Krišjānis Barons sāk izdot latviešu tautasdziesmu krājumu.',
      text: ['Krišjānis Barons gadu desmitiem kārtoja latviešu tautasdziesmas, ko vāca cilvēki no visas Latvijas. Tās glabājās īpašā skapī – Dainu skapī.',
             '1894. gadā iznāca „Latvju dainu” pirmais sējums. Dainu skapis šodien glabājas Latvijas Nacionālajā bibliotēkā un ir iekļauts UNESCO „Pasaules atmiņas” sarakstā.'],
      people: 'Krišjānis Barons'
    },
    en: {
      date: '1894', place: 'Riga (Cabinet of Folksongs, National Library)',
      title: '“Latvju dainas” published',
      summary: 'Krišjānis Barons begins publishing the collection of Latvian folk songs.',
      text: ['For decades Krišjānis Barons sorted Latvian folk songs collected by people from all over Latvia. He kept them in a special cabinet, the Cabinet of Folksongs.',
             'The first volume of “Latvju dainas” appeared in 1894. Today the cabinet is kept in the National Library of Latvia and is on UNESCO’s Memory of the World register.'],
      people: 'Krišjānis Barons'
    }
  },
  {
    id: 'revolucija-1905', year: 1905, month: 1, day: 13, era: 2, cat: 'war', lat: 56.9420, lng: 24.1180,
    lv: {
      date: '13.01.1905', place: 'Rīga, Daugavmala',
      title: '1905. gada revolūcija',
      summary: 'Rīgā karaspēks apšauj miermīlīgu demonstrāciju.',
      text: ['1905. gada 13. janvārī Rīgā pie Daugavas karaspēks atklāja uguni uz strādnieku demonstrāciju. Gāja bojā vairāki desmiti cilvēku.',
             'Revolūcija izplatījās pa visu Latviju, tika dedzinātas muižas. Cara vara to apspieda ar soda ekspedīcijām. Daugavmalā šiem notikumiem ir veltīts piemineklis.'],
      people: 'Strādnieki un zemnieki'
    },
    en: {
      date: '13 January 1905', place: 'Riga, Daugava embankment',
      title: 'The 1905 Revolution',
      summary: 'In Riga, troops open fire on a peaceful demonstration.',
      text: ['On 13 January 1905, by the Daugava in Riga, troops opened fire on a workers’ demonstration. Several dozen people were killed.',
             'The revolution spread across Latvia and manor houses were burned. The Tsar’s government crushed it with punitive expeditions. A monument on the Daugava embankment remembers these events.'],
      people: 'Workers and peasants'
    }
  },
  {
    id: 'ziemassvetku-kaujas-1916', year: 1916, era: 2, cat: 'war', lat: 56.8900, lng: 23.6700,
    lv: {
      date: '1916. g. decembris', place: 'Tīreļpurvs, Ložmetējkalns',
      title: 'Ziemassvētku kaujas',
      summary: 'Latviešu strēlnieki pārrauj vācu frontes līniju.',
      text: ['Pirmā pasaules kara laikā izveidotie latviešu strēlnieku pulki 1916. gada Ziemassvētkos uzbruka vācu pozīcijām Tīreļpurvā.',
             'Strēlnieki pārrāva fronti, taču krievu armijas vadība uzbrukumu neatbalstīja, un tika zaudēti tūkstošiem vīru. Ložmetējkalnā šodien ir muzejs un piemiņas vieta.'],
      people: 'Latviešu strēlnieki'
    },
    en: {
      date: 'December 1916', place: 'Tīreļpurvs, Machine-Gun Hill',
      title: 'The Christmas Battles',
      summary: 'Latvian Riflemen break through the German front line.',
      text: ['At Christmas 1916, Latvian Rifle regiments formed during the First World War attacked German positions in the Tīreļpurvs swamp.',
             'The Riflemen broke through the front, but the Russian army command did not support the attack, and thousands of men were lost. Today there is a museum and memorial on Machine-Gun Hill.'],
      people: 'Latvian Riflemen'
    }
  },
  {
    id: 'proklamesana-1918', year: 1918, month: 11, day: 18, era: 3, cat: 'state', lat: 56.9533, lng: 24.1004,
    lv: {
      date: '18.11.1918', place: 'Rīga, tagadējais Nacionālais teātris',
      title: 'Latvijas Republikas proklamēšana',
      summary: 'Tautas padome pasludina neatkarīgu Latvijas valsti.',
      text: ['1918. gada 18. novembrī Latvijas Tautas padome tagadējā Nacionālā teātra ēkā Rīgā proklamēja neatkarīgo Latvijas Republiku.',
             'Par Pagaidu valdības vadītāju kļuva Kārlis Ulmanis. 18. novembris ir Latvijas valsts svētki – Latvijas Republikas proklamēšanas diena.'],
      people: 'Jānis Čakste, Kārlis Ulmanis'
    },
    en: {
      date: '18 November 1918', place: 'Riga, today’s National Theatre',
      title: 'Proclamation of the Republic of Latvia',
      summary: 'The People’s Council proclaims an independent Latvian state.',
      text: ['On 18 November 1918 the People’s Council of Latvia proclaimed the independent Republic of Latvia in the building that is now the National Theatre in Riga.',
             'Kārlis Ulmanis became head of the Provisional Government. 18 November is Latvia’s national holiday, Proclamation Day.'],
      people: 'Jānis Čakste, Kārlis Ulmanis'
    }
  },
  {
    id: 'cesu-kaujas-1919', year: 1919, month: 6, day: 22, era: 3, cat: 'war', lat: 57.2950, lng: 25.2300,
    lv: {
      date: '22.06.1919', place: 'Cēsis',
      title: 'Cēsu kaujas',
      summary: 'Latviešu un igauņu karaspēks sakauj landesvēru.',
      text: ['Brīvības cīņu laikā pie Cēsīm Igaunijas armija un Ziemeļlatvijas brigāde sakāva vācu landesvēru un Dzelzsdivīziju.',
             'Uzvara bija izšķiroša Latvijas neatkarības nosargāšanai. Par godu tai 22. jūnijs Latvijā ir Varoņu piemiņas diena.'],
      people: 'Ziemeļlatvijas brigāde, Igaunijas armija'
    },
    en: {
      date: '22 June 1919', place: 'Cēsis',
      title: 'Battles of Cēsis',
      summary: 'Latvian and Estonian forces defeat the Landeswehr.',
      text: ['During the War of Independence, near Cēsis, the Estonian army and the North Latvian Brigade defeated the German Landeswehr and the Iron Division.',
             'The victory was decisive for defending Latvia’s independence. In its honour, 22 June is Heroes’ Remembrance Day in Latvia.'],
      people: 'North Latvian Brigade, Estonian army'
    }
  },
  {
    id: 'bermontiade-1919', year: 1919, month: 11, day: 11, era: 3, cat: 'war', lat: 56.9440, lng: 24.0780,
    lv: {
      date: '11.11.1919', place: 'Rīga, Pārdaugava',
      title: 'Uzvara pār Bermontu',
      summary: 'Latvijas armija atbrīvo Pārdaugavu no Bermonta karaspēka.',
      text: ['1919. gada rudenī Pāvela Bermonta-Avalova karaspēks uzbruka Rīgai. Latvijas armija pilsētu nosargāja.',
             '11. novembrī Latvijas karavīri atbrīvoja Pārdaugavu. Šo dienu kopš tā laika atzīmē kā Lāčplēša dienu – Latvijas brīvības cīnītāju piemiņas dienu.'],
      people: 'Latvijas armija, Pāvels Bermonts-Avalovs'
    },
    en: {
      date: '11 November 1919', place: 'Riga, left bank of the Daugava',
      title: 'Victory over Bermondt',
      summary: 'The Latvian army frees the left bank of Riga from Bermondt’s forces.',
      text: ['In autumn 1919 the army of Pavel Bermondt-Avalov attacked Riga. The Latvian army defended the city.',
             'On 11 November Latvian soldiers freed the left bank of the Daugava. The day has since been marked as Lāčplēsis Day, remembering Latvia’s freedom fighters.'],
      people: 'Latvian army, Pavel Bermondt-Avalov'
    }
  },
  {
    id: 'latgale-1920', year: 1920, month: 1, day: 3, era: 3, cat: 'war', lat: 55.8750, lng: 26.5250,
    lv: {
      date: '03.01.1920', place: 'Daugavpils',
      title: 'Latgales atbrīvošana',
      summary: 'Latvijas un Polijas karaspēks atbrīvo Daugavpili.',
      text: ['1920. gada sākumā Latvijas armija kopā ar Polijas karaspēku uzsāka uzbrukumu Sarkanajai armijai Latgalē.',
             '3. janvārī tika atbrīvota Daugavpils, un drīz pēc tam visa Latgale. Tā Latgale kļuva par Latvijas valsts daļu.'],
      people: 'Latvijas armija, Polijas armija'
    },
    en: {
      date: '3 January 1920', place: 'Daugavpils',
      title: 'Liberation of Latgale',
      summary: 'Latvian and Polish forces free Daugavpils.',
      text: ['At the start of 1920 the Latvian army, together with Polish forces, attacked the Red Army in Latgale.',
             'Daugavpils was freed on 3 January, and soon after all of Latgale. This is how Latgale became part of the Latvian state.'],
      people: 'Latvian army, Polish army'
    }
  },
  {
    id: 'satversme-1922', year: 1922, month: 2, day: 15, era: 3, cat: 'state', lat: 56.9508, lng: 24.1033,
    lv: {
      date: '15.02.1922', place: 'Rīga',
      title: 'Satversmes pieņemšana',
      summary: 'Satversmes sapulce pieņem Latvijas konstitūciju.',
      text: ['Tautas ievēlētā Satversmes sapulce 1922. gada 15. februārī pieņēma Latvijas Republikas Satversmi.',
             'Satversme nosaka, ka Latvija ir neatkarīga demokrātiska republika un vara pieder tautai. Tā joprojām ir spēkā un ir viena no vecākajām konstitūcijām Eiropā.'],
      people: 'Satversmes sapulce, Jānis Čakste'
    },
    en: {
      date: '15 February 1922', place: 'Riga',
      title: 'The Constitution is adopted',
      summary: 'The Constitutional Assembly adopts Latvia’s constitution.',
      text: ['On 15 February 1922 the elected Constitutional Assembly adopted the Constitution (Satversme) of the Republic of Latvia.',
             'It states that Latvia is an independent democratic republic and that power belongs to the people. It is still in force and is one of the oldest constitutions in Europe.'],
      people: 'Constitutional Assembly, Jānis Čakste'
    }
  },
  {
    id: 'apversums-1934', year: 1934, month: 5, day: 15, era: 3, cat: 'state', lat: 56.9520, lng: 24.1110,
    lv: {
      date: '15.05.1934', place: 'Rīga',
      title: 'Ulmaņa apvērsums',
      summary: 'Kārlis Ulmanis atlaiž Saeimu un ievieš autoritāru režīmu.',
      text: ['1934. gada 15. maija naktī Ministru prezidents Kārlis Ulmanis ar armijas un aizsargu atbalstu veica valsts apvērsumu.',
             'Saeima tika atlaista un politiskās partijas aizliegtas. Sākās autoritārs režīms, kas ilga līdz 1940. gadam.'],
      people: 'Kārlis Ulmanis'
    },
    en: {
      date: '15 May 1934', place: 'Riga',
      title: 'Ulmanis’s coup',
      summary: 'Kārlis Ulmanis dissolves the parliament and introduces authoritarian rule.',
      text: ['On the night of 15 May 1934, Prime Minister Kārlis Ulmanis carried out a coup with the support of the army and the Home Guard.',
             'The Saeima (parliament) was dissolved and political parties were banned. An authoritarian regime began that lasted until 1940.'],
      people: 'Kārlis Ulmanis'
    }
  },
  {
    id: 'okupacija-1940', year: 1940, month: 6, day: 17, era: 4, cat: 'state', lat: 56.9560, lng: 24.1210,
    lv: {
      date: '17.06.1940', place: 'Rīga',
      title: 'Padomju okupācija',
      summary: 'PSRS karaspēks ienāk Latvijā.',
      text: ['Pēc PSRS ultimāta 1940. gada 17. jūnijā Latvijā ienāca Sarkanās armijas karaspēks.',
             'Notika neleģitīmas vēlēšanas, un augustā Latvija tika iekļauta Padomju Savienībā. Sākās okupācija, kas ilga līdz 1991. gadam.'],
      people: 'PSRS, Sarkanā armija'
    },
    en: {
      date: '17 June 1940', place: 'Riga',
      title: 'Soviet occupation',
      summary: 'Soviet troops enter Latvia.',
      text: ['After a Soviet ultimatum, Red Army troops entered Latvia on 17 June 1940.',
             'Illegitimate elections were held, and in August Latvia was incorporated into the Soviet Union. This began an occupation that lasted until 1991.'],
      people: 'USSR, Red Army'
    }
  },
  {
    id: 'deportacijas-1941', year: 1941, month: 6, day: 14, era: 4, cat: 'repress', lat: 56.9318, lng: 24.0888,
    lv: {
      date: '14.06.1941', place: 'Rīga, Torņakalna stacija',
      title: '14. jūnija deportācijas',
      summary: 'Padomju vara izsūta uz Sibīriju ap 15 000 Latvijas iedzīvotāju.',
      text: ['1941. gada 14. jūnijā padomju vara vienā naktī arestēja un izsūtīja uz Sibīriju ap 15 000 Latvijas iedzīvotāju, arī bērnus un sirmgalvjus.',
             'Daudzi no viņiem nomira nometnēs un izsūtījumā. Pie Torņakalna stacijas, no kurienes atiet vilcieni, šodien ir piemiņas memoriāls.'],
      people: 'Izsūtītie Latvijas iedzīvotāji'
    },
    en: {
      date: '14 June 1941', place: 'Riga, Torņakalns station',
      title: 'The 14 June deportations',
      summary: 'The Soviet regime deports about 15,000 people from Latvia to Siberia.',
      text: ['On 14 June 1941 the Soviet regime arrested and deported about 15,000 people from Latvia to Siberia in a single night, including children and the elderly.',
             'Many of them died in camps and in exile. A memorial now stands at Torņakalns station, where the trains departed.'],
      people: 'Deported residents of Latvia'
    }
  },
  {
    id: 'deportacijas-1949', year: 1949, month: 3, day: 25, era: 4, cat: 'repress', lat: 56.9311, lng: 24.2300,
    lv: {
      date: '25.03.1949', place: 'Visa Latvija (piem., Šķirotavas stacija)',
      title: '25. marta deportācijas',
      summary: 'Uz Sibīriju izsūta vairāk nekā 42 000 cilvēku.',
      text: ['1949. gada 25. martā padomju vara izsūtīja uz Sibīriju vairāk nekā 42 000 Latvijas iedzīvotāju, galvenokārt laukos dzīvojošos.',
             'Mērķis bija salauzt pretestību un piespiest zemniekus stāties kolhozos. 25. marts ir Komunistiskā genocīda upuru piemiņas diena.'],
      people: 'Izsūtītie Latvijas iedzīvotāji'
    },
    en: {
      date: '25 March 1949', place: 'All of Latvia (e.g. Šķirotava station)',
      title: 'The 25 March deportations',
      summary: 'More than 42,000 people are deported to Siberia.',
      text: ['On 25 March 1949 the Soviet regime deported more than 42,000 people from Latvia to Siberia, mostly from the countryside.',
             'The aim was to break resistance and force farmers into collective farms. 25 March is the Day of Remembrance of Victims of Communist Genocide.'],
      people: 'Deported residents of Latvia'
    }
  },
  {
    id: 'ltf-1988', year: 1988, month: 10, day: 8, era: 4, cat: 'state', lat: 56.9547, lng: 24.1112,
    lv: {
      date: '08.10.1988', place: 'Rīga',
      title: 'Latvijas Tautas frontes dibināšana',
      summary: 'Atmodas laikā dibina Latvijas Tautas fronti.',
      text: ['Atmodas laikā 1988. gada 8.–9. oktobrī notika Latvijas Tautas frontes dibināšanas kongress.',
             'Tautas fronte apvienoja simtiem tūkstošu cilvēku un kļuva par galveno spēku, kas mierīgā ceļā cīnījās par Latvijas neatkarības atjaunošanu.'],
      people: 'Dainis Īvāns'
    },
    en: {
      date: '8 October 1988', place: 'Riga',
      title: 'Popular Front of Latvia founded',
      summary: 'The Popular Front of Latvia is founded during the national awakening.',
      text: ['During the national awakening, the founding congress of the Popular Front of Latvia was held on 8–9 October 1988.',
             'The Popular Front united hundreds of thousands of people and became the main force in the peaceful struggle to restore Latvia’s independence.'],
      people: 'Dainis Īvāns'
    }
  },
  {
    id: 'baltijas-cels-1989', year: 1989, month: 8, day: 23, era: 4, cat: 'state', lat: 56.9515, lng: 24.1133,
    lv: {
      date: '23.08.1989', place: 'Tallina – Rīga – Viļņa',
      title: 'Baltijas ceļš',
      summary: 'Ap 2 miljoni cilvēku sadodas rokās no Tallinas līdz Viļņai.',
      text: ['1989. gada 23. augustā aptuveni divi miljoni cilvēku Igaunijā, Latvijā un Lietuvā sadevās rokās, izveidojot vairāk nekā 600 km garu dzīvo ķēdi.',
             'Akcija atgādināja par Molotova–Ribentropa paktu un parādīja pasaulei Baltijas tautu vēlmi būt brīvām. Tā ir iekļauta UNESCO „Pasaules atmiņas” sarakstā.'],
      people: 'Igaunijas, Latvijas un Lietuvas iedzīvotāji'
    },
    en: {
      date: '23 August 1989', place: 'Tallinn – Riga – Vilnius',
      title: 'The Baltic Way',
      summary: 'About 2 million people join hands from Tallinn to Vilnius.',
      text: ['On 23 August 1989 about two million people in Estonia, Latvia and Lithuania joined hands, forming a human chain more than 600 km long.',
             'The protest recalled the Molotov–Ribbentrop Pact and showed the world that the Baltic peoples wanted freedom. It is on UNESCO’s Memory of the World register.'],
      people: 'People of Estonia, Latvia and Lithuania'
    }
  },
  {
    id: 'deklaracija-1990', year: 1990, month: 5, day: 4, era: 4, cat: 'state', lat: 56.9505, lng: 24.1028,
    lv: {
      date: '04.05.1990', place: 'Rīga, Augstākās padomes ēka',
      title: 'Neatkarības atjaunošanas deklarācija',
      summary: 'Augstākā padome pieņem deklarāciju par Latvijas neatkarības atjaunošanu.',
      text: ['1990. gada 4. maijā Latvijas PSR Augstākā padome pieņēma deklarāciju „Par Latvijas Republikas neatkarības atjaunošanu”.',
             'Pie ēkas pulcējās tūkstošiem cilvēku, kas gaidīja balsojuma rezultātu. 4. maijs ir Latvijas valsts svētki.'],
      people: 'Anatolijs Gorbunovs, Dainis Īvāns'
    },
    en: {
      date: '4 May 1990', place: 'Riga, Supreme Council building',
      title: 'Declaration on the Restoration of Independence',
      summary: 'The Supreme Council adopts the declaration restoring Latvia’s independence.',
      text: ['On 4 May 1990 the Supreme Council of the Latvian SSR adopted the declaration “On the Restoration of Independence of the Republic of Latvia”.',
             'Thousands of people gathered outside the building waiting for the result of the vote. 4 May is a national holiday in Latvia.'],
      people: 'Anatolijs Gorbunovs, Dainis Īvāns'
    }
  },
  {
    id: 'barikades-1991', year: 1991, month: 1, day: 13, era: 4, cat: 'war', lat: 56.9490, lng: 24.1048,
    lv: {
      date: '13.01.1991', place: 'Rīga, Doma laukums',
      title: 'Barikāžu laiks',
      summary: 'Iedzīvotāji ceļ barikādes, lai aizsargātu svarīgākās ēkas.',
      text: ['1991. gada janvārī, baidoties no padomju armijas uzbrukuma, tūkstošiem cilvēku no visas Latvijas ieradās Rīgā un uzcēla barikādes ap svarīgākajām ēkām.',
             'Barikādes stāvēja apmēram divas nedēļas. 20. janvārī OMON uzbrukumā Iekšlietu ministrijai gāja bojā cilvēki. Barikāžu laiks parādīja tautas vienotību.'],
      people: 'Barikāžu dalībnieki'
    },
    en: {
      date: '13 January 1991', place: 'Riga, Dome Square',
      title: 'The Barricades',
      summary: 'People build barricades to protect key buildings.',
      text: ['In January 1991, fearing an attack by the Soviet army, thousands of people from all over Latvia came to Riga and built barricades around key buildings.',
             'The barricades stood for about two weeks. On 20 January people were killed in an OMON attack on the Ministry of the Interior. The Barricades showed the unity of the nation.'],
      people: 'Barricade defenders'
    }
  },
  {
    id: 'neatkariba-1991', year: 1991, month: 8, day: 21, era: 5, cat: 'state', lat: 56.9502, lng: 24.1040,
    lv: {
      date: '21.08.1991', place: 'Rīga',
      title: 'Neatkarības atgūšana',
      summary: 'Latvija pilnībā atjauno savu neatkarību.',
      text: ['Pēc neveiksmīgā apvērsuma mēģinājuma Maskavā 1991. gada 21. augustā Augstākā padome pieņēma konstitucionālo likumu „Par Latvijas Republikas valstisko statusu”.',
             'Latvija atguva pilnīgu neatkarību, un drīz to atzina daudzas pasaules valstis. Septembrī Latvija kļuva par ANO dalībvalsti.'],
      people: 'Augstākā padome'
    },
    en: {
      date: '21 August 1991', place: 'Riga',
      title: 'Independence regained',
      summary: 'Latvia fully restores its independence.',
      text: ['After the failed coup attempt in Moscow, on 21 August 1991 the Supreme Council adopted the constitutional law “On the Statehood of the Republic of Latvia”.',
             'Latvia regained full independence and was soon recognised by many countries. In September Latvia became a member of the United Nations.'],
      people: 'Supreme Council'
    }
  },
  {
    id: 'es-nato-2004', year: 2004, month: 5, day: 1, era: 5, cat: 'state', lat: 56.9530, lng: 24.1060,
    lv: {
      date: '01.05.2004', place: 'Rīga',
      title: 'Latvija iestājas ES un NATO',
      summary: 'Latvija kļūst par Eiropas Savienības un NATO dalībvalsti.',
      text: ['2004. gada 29. martā Latvija kļuva par NATO dalībvalsti, bet 1. maijā – par Eiropas Savienības dalībvalsti.',
             'Iestāšanās nostiprināja Latvijas drošību un ciešāk saistīja valsti ar Rietumeiropu. 2014. gadā Latvija ieviesa eiro.'],
      people: 'Latvijas iedzīvotāji (2003. gada referendums)'
    },
    en: {
      date: '1 May 2004', place: 'Riga',
      title: 'Latvia joins the EU and NATO',
      summary: 'Latvia becomes a member of the European Union and NATO.',
      text: ['On 29 March 2004 Latvia became a member of NATO, and on 1 May a member of the European Union.',
             'Membership strengthened Latvia’s security and tied the country more closely to Western Europe. In 2014 Latvia adopted the euro.'],
      people: 'People of Latvia (2003 referendum)'
    }
  }
];

/* Palīgfunkcijas */
function getEvent(id) { return EVENTS.find(e => e.id === id); }
function eventsSorted() { return [...EVENTS].sort((a, b) => a.year - b.year); }
function yearLabel(e, lang) { return e.year < 0 ? (lang === 'en' ? Math.abs(e.year) + ' BC' : Math.abs(e.year) + ' p.m.ē.') : String(e.year); }
