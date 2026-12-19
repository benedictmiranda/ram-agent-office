// What they say. Small talk only: nobody ever claims that work was done, or mentions a customer, a price or a number.
const december = new Date().getMonth() === 11;

// [who may start it, lines (A and B take turns), what they do after]
export const CHATS = [
  ['any', ['Kumain ka na?', 'Hindi pa. Ikaw?', 'Hindi pa rin. Tara, merienda!', 'Sige, sabay tayo.'], 'table'],
  ['any', ['Ang init ngayon, grabe.', 'Oo nga. Buti may puno tayo.', 'Doon muna tayo sa lilim?', 'Tara!'], 'table'],
  ['any', ['Pagod na yung mata ko.', 'Labas ka muna, tingin sa malayo.', 'Samahan mo ko?', 'Sige na nga.'], 'fields'],
  ['any', ['Hinog na yata yung saging sa likod.', 'Talaga? Pwede nang turon?', 'Turon agad?', 'Syempre!', 'Tignan natin.'], 'garden'],
  ['any', ['Uy, saan ka galing?', 'Diyan lang, nagpahangin.', 'Ayos ah. Ako naman.']],
  ['any', ['Narinig mo yung ibon kanina?', 'Akala ko ringtone mo yun.', 'Haha, hindi ah!']],
  ['any', ['Pang-ilang kape mo na yan?', 'Pangalawa pa lang.', 'Pa lang?', 'Maaga pa eh.']],
  ['any', ['May nakita akong tagak sa bukid.', 'Anong ginagawa?', 'Nakatayo lang. Nag-iisip.', 'Parang ikaw.']],
  ['any', ['Nakita mo yung screwdriver?', 'Hindi ako ang huling gumamit!', 'Wala pa akong sinasabi.', '...Hahanapin ko na.']],
  ['any', ['Bakit ka nakangiti?', 'Wala, may naalala lang.', 'Ano yun?', 'Secret.']],
  ['any', ['Nakatulog ka ba nang maayos?', 'Oo, kaso napanaginipan ko na naman yung meeting.', 'Haha, pati ba naman sa tulog?']],
  ['any', ['May load ka pa?', 'May Wi-Fi tayo dito.', 'Ay, oo nga pala.']],
  ['any', ['Marunong ka mag-gitara?', 'Tatlong chords lang.', 'Pwede na yan, pang-harana!']],
  ['any', ['Naglalaro ka pa ng basketball?', 'Oo, sa panaginip.', 'Magaling ka naman?', 'MVP.']],
  ['any', ['Ang tahimik mo ngayon.', 'Nag-iisip lang.', 'Ng ano?', 'Ng ulam mamaya.', 'Importante nga yan.']],
  ['any', ['Anong pinakikinggan mo?', 'Yung mga kuliglig.', 'Wala ka namang earphones.', 'Kaya nga eh.']],
  ['marketing', ['Ang ganda ng ilaw ngayon, oh.', 'Pang-reel na naman yan.', 'Pang-reel talaga!']],
  ['marketing', ['Picture tayo!', 'Teka, ayusin ko buhok ko.', 'Wala namang magbabago.', 'Grabe ka.']],
  ['prototypes', ['Kung may robot kang pwedeng gawin, ano?', 'Yung taga-hugas ng pinggan.', 'Dishwasher yun.', 'E di yung may mukha.']],
  ['prototypes', ['Alam mo ba, kuryente yung araw?', 'Init yung araw.', 'Sa solar panel, kuryente.', 'Panalo ka na.']],
  ['manager', ['Uminom ka na ng tubig?', 'Kape, counted ba?', 'Hindi.', 'Sige na nga, tubig na.']],
  ['manager', ['Kumusta ka naman?', 'Ayos lang. Ikaw?', 'Ayos din. Pahinga ka rin ha.', 'Opo.']],
  ['any', ['Nakita mo yung mga isda?', 'Ang dami na nila.', 'Silipin natin?', 'Tara!'], 'pond'],
  ...(december ? [['any', ['Malapit na mag-Pasko!', 'Oo nga. Sino nabunot mo?', 'Bawal sabihin!', 'Clue lang.']], ['any', ['Magsi-Simbang Gabi ka?', 'Kung magising ako.', 'Para sa bibingka?', 'Syempre para sa bibingka.']]] : []),
];
export const TABLE = [
  ['Sarap ng hangin dito.', 'Oo, parang probinsya.', 'Probinsya naman talaga ito.', 'Ay, oo nga.'],
  ['Turon na lang ang kulang dito.', 'At kape.', 'May kape na tayo.', 'E di turon na lang talaga.'],
  ['Ano paborito mong ulam?', 'Sinigang. Yung maasim talaga.', 'Hipon o baboy?', 'Kahit ano, basta may sabaw.'],
  ['Naririnig mo yung dahon?', 'Oo. Nakakaantok.', 'Huwag kang matutulog dito ha.', 'Limang minuto lang.'],
  ['Kung magbabakasyon ka, saan?', 'Sa dagat.', 'Ang layo ng dagat dito.', 'Kaya nga bakasyon.'],
  ['Ang ganda na ng bakuran natin.', 'Oo nga. Sarap tumambay.', 'Dito na lang tayo lagi.'],
];
export const GUARD = [
  ['Kumusta, Boss?', 'Ayos naman. Tahimik ngayon.', 'Buti naman. Ingat ha.'],
  ['Boss, hindi ka naiinitan?', 'Sanay na. May hangin naman.', 'Inom ka ng tubig ha.', 'Salamat!'],
  ['Boss, ganda ng panahon no?', 'Oo, masarap maglakad.', 'Kaya nga ako nandito.'],
];
export const SOLO = {
  pool: ['Ang linaw ng pool.', 'Ang ganda ng mga halaman sa gilid.', 'Ang taas ng pader, ha.', 'Sarap siguro lumangoy dito.'],
  pond: ['Kain na, mga isda.', 'Ayun, may tumalon!', 'Ang linaw ng tubig.', 'Huwag kayong mag-agawan.', 'Ang sarap tumitig sa tubig.'],
  planter: ['Inom din kayo.', 'May bagong dahon na.', 'Ang gaganda niyo.'],
  solar: ['Ang taas ng araw ngayon.', 'Hello, araw. Salamat ha.', 'Kuryente galing sa langit... astig pa rin.', 'Malinis pa naman yung panel.'],
  fields: ['Ang lawak talaga dito.', 'Sarap ng hangin.', 'Ang tahimik. Gusto ko ito.', 'Parang painting.', 'Kailan kaya ang ani?'],
  bench: ['Nasaan na nga ba yung pliers...', 'Ito? Hindi. Ito? Hindi rin.', 'Ay, kanina ko pa pala hawak.', 'Hmm, kasya kaya ito?'],
  garden: ['Inom ka, saging.', 'Konti pa... ayan.', 'Lumaki ka agad ha.', 'Good job, halaman.'],
  moto: ['Punas muna, para makintab.', 'Kintab!', 'Konting punas pa.'],
  steps: ['Upo muna saglit.', 'Hay... sarap umupo.', 'Ang ganda ng langit.'],
  books: ['Mukhang interesting ito.', 'Nasaan na nga ba ako... sa huling pahina?', 'Ang kapal naman nito.', 'Ahh, kaya pala.'],
  tv: ['Ano kayang magandang panoorin?', 'Napanood ko na ito eh.', 'Ang ganda ng kulay.'],
  board: ['Hmm... paano kung...', 'Kailangan natin ng mas malaking board.', 'Sino nag-drawing nito? Ako yata.'],
  parts: ['Ang daming drawer.', 'Bakit laging nasa huling drawer?', 'Resistor, resistor... ayun.'],
  table: ['Ah, sarap.', 'Kape muna.', 'Dito na lang ako forever.'],
  rest: ['Pahinga muna sa likod.', 'Ang presko dito.', 'Dapat may duyan dito.'],
  road: ['Ang haba ng kalsada.', 'May dadaan kaya?', 'Presko dito sa labas.'],
  phone: ['Haha, ang kulit!', 'Low batt na naman.', 'Isang video na lang. Promise.'],
  stretch: ['Hay, likod ko...', 'Isa... dalawa... okay na yan.'],
  think: ['Ano nga ulit yun?', 'Hmm...', 'Ah, alam ko na! ...Hindi pala.'],
  walk: ['Ano nga ulit gagawin ko?', 'La la la...', 'Lakad-lakad muna.', 'Saan ko ba nilagay yung bolpen?', 'Hmm hmm hmm...'],
  guard: ['Tahimik ngayon.', 'Ang ganda ng panahon.', 'Makalakad nga saglit.'],
};
export const EVENING = ['Ang lamig na ng hangin.', 'Ang daming bituin.', 'Ang ganda ng mga ilaw.', 'Gabi na pala.', 'Naririnig mo yung mga kuliglig?'];
export const PET = ['Uy, Kal!', 'Good boy, Kal.', 'Kal, upo!', 'Gutom ka na ba, Kal?', 'Ang cute mo, Kal.', 'Halika dito, Kal!'];
export const HELLO = ['Uy!', 'Hello!', 'Yo!', 'Oy!', 'Hi!'];
export const CALLED = ['Ay, may gagawin na!', 'Balik muna sa desk!', 'Teka, tawag na ako.'];
export const BED = ['Tulog na tayo.', 'Good night!', 'Antok na ako...'];
