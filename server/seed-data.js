/**
 * Demo (seed) ma'lumotlar - saytga "tirik" ko'rinish berish uchun.
 * Baza bo'sh bo'lsa, server ishga tushganda avtomatik yuklanadi.
 */
const avatar = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=200&h=200&q=70`;
const photo = (id, w = 1080) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const VIDEO_FLOWER = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const VIDEO_BUNNY = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4';
const VIDEO_JELLY = 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4';

const demoUsers = [
  {
    username: 'zamin_demo',
    name: 'Zamin Yusupov',
    bio: 'InstaZamin asoschisi ✨\nToshkent • hayot, sayohat, taom',
    avatar: avatar('1500648767791-00dcc994a43e'),
    verified: true,
    website: 'https://instazamin.uz',
  },
  {
    username: 'tashkent_vibe',
    name: 'Aziz Rahimov',
    bio: "Toshkent ko'chalari va kayfiyati 📍\nHar kuni yangi manzil",
    avatar: avatar('1494790108377-be9c29b29330'),
    verified: true,
  },
  {
    username: 'sardor.dev',
    name: 'Sardor Aliyev',
    bio: 'Frontend dasturchi • React + TS 💻\nKod, kofe va yaxshi musiqa',
    avatar: avatar('1535713875002-d1d0cf377fde'),
    verified: true,
  },
  {
    username: 'madina_travel',
    name: 'Madina Karimova',
    bio: 'Sayohatchi ✈️ 24 mamlakat\nKeyingi manzil: Samarqand',
    avatar: avatar('1529626455594-4ff0802cfb7e'),
    verified: true,
  },
  {
    username: 'samarkand_uz',
    name: 'Samarqand UZ',
    bio: 'Registon • Samarqand 🇺🇿\nAfsonalar shahri',
    avatar: avatar('1506794778202-cad84cf45f1d'),
    verified: true,
  },
  {
    username: 'uzb_cars',
    name: 'UZB Cars',
    bio: 'Avto yangiliklar va test-drive 🚗\nToshkent',
    avatar: avatar('1507003211169-0a1dd7228f2d'),
    verified: false,
  },
  {
    username: 'bukhara_art',
    name: 'Kamola Sobirova',
    bio: "Buxoro me'morchiligi va san'ati 📸\nTarix nafasi",
    avatar: avatar('1524504388940-b1c1722653e1'),
    verified: true,
  },
  {
    username: 'dilshod_chef',
    name: 'Dilshod Ergashev',
    bio: 'Oshpaz 🍚 Palov - hayot mazasi\nHar juma uy oshi',
    avatar: avatar('1544005313-94ddf0286df2'),
    verified: true,
  },
  {
    username: 'nilufar_style',
    name: 'Nilufar Yusupova',
    bio: 'Moda va uslub ✨\nToshkent',
    avatar: avatar('1534528741775-53994a69daeb'),
    verified: true,
  },
  {
    username: 'it_park_uz',
    name: 'IT Park Uzbekistan',
    bio: 'IT Park Uzbekistan 💻\nStartap va texnologiya markazi • Toshkent',
    avatar: avatar('1517841905240-472988babdf9'),
    verified: true,
  },
  {
    username: 'fergana_nature',
    name: 'Umida Ismoilova',
    bio: "Farg'ona vodiysi tabiati 🍇\nTog'lar, bog'lar va mehr",
    avatar: avatar('1438761681033-6461ffad8d80'),
    verified: false,
  },
];

const demoPosts = [
  {
    user: 'madina_travel',
    kind: 'post',
    media: [
      { url: photo('1501785888041-af3ef285b470'), type: 'image' },
      { url: photo('1476514525535-07fb3b4ae5f1'), type: 'image' },
    ],
    caption: "Chorvoqdagi quyosh chiqishi - so'z bilan aytib bo'lmaydi 🌅",
    location: 'Chorvoq, Toshkent viloyati',
    comments: [
      { user: 'tashkent_vibe', text: "Zo'r kadr! 🔥" },
      { user: 'sardor.dev', text: 'Qaysi joyda olingan? 📍' },
      { user: 'samarkand_uz', text: 'Juda chiroyli 😍' },
    ],
  },
  {
    user: 'tashkent_vibe',
    kind: 'post',
    media: [{ url: photo('1444723121867-7a241cacace9'), type: 'image' }],
    caption: "Toshkent kechqurun yana o'ziga tortadi 🌃",
    location: "Toshkent, O'zbekiston",
    comments: [
      { user: 'madina_travel', text: 'Shahar juda chiroyli chiqqan!' },
      { user: 'it_park_uz', text: "Kofe ichgani kelamiz ☕" },
    ],
  },
  {
    user: 'samarkand_uz',
    kind: 'post',
    media: [{ url: photo('1449824913935-59a10b8d2000'), type: 'image' }],
    caption: 'Registon sari yol ✨ Har bir tosh tarix',
    location: "Samarqand, O'zbekiston",
    comments: [
      { user: 'madina_travel', text: 'Sevimli shahrim! 🕌' },
      { user: 'zamin_demo', text: 'Tez orada tashrif buyurish kerak' },
    ],
  },
  {
    user: 'dilshod_chef',
    kind: 'post',
    media: [{ url: photo('1504674900247-0877df9cc836'), type: 'image' }],
    caption: 'Bugun uy oshim tayyor! Kim oshi? 🍚',
    location: "Toshkent, O'zbekiston",
    comments: [
      { user: 'uzb_cars', text: 'Menga ham bittasi! 😋' },
      { user: 'tashkent_vibe', text: "Mazali ko'rinyapti 👏" },
      { user: 'zamin_demo', text: 'Qachon kelamiz deb aytaman!' },
    ],
  },
  {
    user: 'it_park_uz',
    kind: 'post',
    media: [{ url: photo('1495474472287-4d71bcdd2085'), type: 'image' }],
    caption: 'Ertalabki flat white - kun boshlanishi ☕',
    location: 'Tashkent City',
    comments: [
      { user: 'sardor.dev', text: 'Menga ham olib kel! 💻' },
      { user: 'nilufar_style', text: 'Eng sevimli joyim ☕' },
    ],
  },
  {
    user: 'uzb_cars',
    kind: 'post',
    media: [
      { url: photo('1503376780353-7e6692767b70'), type: 'image' },
      { url: photo('1494976388531-d1058494cdd8'), type: 'image' },
    ],
    caption: 'Yangi model taqdimoti 🔥 Fikringiz?',
    location: 'Toshkent',
    comments: [
      { user: 'sardor.dev', text: 'Dizayni zo\'r ekan 👍' },
      { user: 'zamin_demo', text: 'Narxi qancha?' },
    ],
  },
  {
    user: 'nilufar_style',
    kind: 'post',
    media: [{ url: photo('1529139574466-a303027c1d8b'), type: 'image' }],
    caption: 'Kuzgi uslub: issiq ranglar 🍂',
    location: 'Toshkent',
    comments: [
      { user: 'tashkent_vibe', text: 'Juda zamonaviy! ✨' },
      { user: 'madina_travel', text: 'Bu qayerdan? 😍' },
    ],
  },
  {
    user: 'bukhara_art',
    kind: 'post',
    media: [{ url: photo('1476514525535-07fb3b4ae5f1'), type: 'image' }],
    caption: 'Buxoro atrofida tabiat va xotirjamlik 🕌',
    location: "Buxoro, O'zbekiston",
    comments: [
      { user: 'samarkand_uz', text: 'Qadimiy shahrimiz go\'zal 🕌' },
      { user: 'zamin_demo', text: 'Sokin joylarni yaxshi ko\'raman' },
    ],
  },
  {
    user: 'sardor.dev',
    kind: 'post',
    media: [{ url: photo('1498050108023-c5249f4df085'), type: 'image' }],
    caption: 'Kechki kod yozish sessiyasi tugadi... endi dam olish 💻🌙',
    location: 'Toshkent',
    comments: [
      { user: 'uzb_cars', text: 'Juda tanish holat 😄' },
      { user: 'it_park_uz', text: 'Kofesiz bo\'lmaydi ☕' },
    ],
  },
  {
    user: 'zamin_demo',
    kind: 'post',
    media: [{ url: photo('1469474968028-56623f02e42e'), type: 'image' }],
    caption: "Tabiatda dam olish eng zo'r terapiya 🌿",
    location: 'Chimyon, Toshkent viloyati',
    comments: [
      { user: 'madina_travel', text: 'Bu joy juda sokin ko\'rinadi' },
      { user: 'tashkent_vibe', text: 'Yaxshi dam oldingizmi? 😊' },
    ],
  },
  {
    user: 'zamin_demo',
    kind: 'post',
    media: [{ url: photo('1551024506-0bccd828d307'), type: 'image' }],
    caption: "Shirinliksiz kun o'tmaydi 🍰",
    location: 'Toshkent',
    comments: [
      { user: 'dilshod_chef', text: 'Retsept bilan o\'rtoqlashing! 😋' },
      { user: 'nilufar_style', text: 'Ko\'rinishi ham shirin! ✨' },
    ],
  },
  {
    user: 'tashkent_vibe',
    kind: 'post',
    media: [{ url: photo('1477959858617-67f85cf4f1df'), type: 'image' }],
    caption: 'Shahar markazidagi yangi joylar 🏙️',
    location: "Toshkent, O'zbekiston",
    comments: [
      { user: 'it_park_uz', text: 'Qaysi biri eng yaxshi? 📍' },
      { user: 'madina_travel', text: 'Shanba kuni boramiz!' },
    ],
  },
  {
    user: 'madina_travel',
    kind: 'reel',
    media: [{ url: VIDEO_FLOWER, type: 'video' }],
    caption: 'Bahor gullari yana qaytdi 🌸',
    location: 'Toshkent',
    comments: [
      { user: 'tashkent_vibe', text: 'Go\'zal! 😍' },
      { user: 'fergana_nature', text: 'Bahor nafasi 🌸' },
    ],
  },
  {
    user: 'zamin_demo',
    kind: 'reel',
    media: [{ url: VIDEO_BUNNY, type: 'video' }],
    caption: 'Kun hazil bilan boshlansin 🐰',
    location: 'InstaZamin',
    comments: [
      { user: 'madina_travel', text: 'Kulib yubordim 😂' },
      { user: 'dilshod_chef', text: 'Quyonchaga osh bering! 🍚' },
    ],
  },
  {
    user: 'tashkent_vibe',
    kind: 'reel',
    media: [{ url: VIDEO_JELLY, type: 'video' }],
    caption: 'Suv osti dunyosi - jim va go\'zal 🪼',
    location: 'Toshkent akvarium',
    comments: [
      { user: 'madina_travel', text: 'Juda chiroyli video! 🎬' },
      { user: 'uzb_cars', text: 'Ranglar ajoyib 🪼' },
    ],
  },
  {
    user: 'fergana_nature',
    kind: 'post',
    media: [{ url: photo('1469474968028-56623f02e42e'), type: 'image' }],
    caption: "Farg'ona vodiysida bahor 🌿 Tog'lar yashil gilamga o'ralgan",
    location: "Farg'ona, O'zbekiston",
    comments: [
      { user: 'madina_travel', text: "Tabiat juda go'zal! 😍" },
      { user: 'dilshod_chef', text: 'Bu yerda osh yanada mazali boladi' },
    ],
  },
  {
    user: 'fergana_nature',
    kind: 'post',
    media: [{ url: photo('1470071459604-3b5ec3a7fe05'), type: 'image' }],
    caption: 'Tonggi tuman va jimlik 🌫️',
    location: "Rishton, Farg'ona",
    comments: [
      { user: 'sardor.dev', text: "Kadr juda zo'r!" },
      { user: 'bukhara_art', text: 'Tuman ortida nimadir bor 🌫️' },
    ],
  },
  {
    user: 'samarkand_uz',
    kind: 'reel',
    media: [{ url: photo('1449824913935-59a10b8d2000'), type: 'image' }],
    caption: 'Registon: har bir burchakda tarix 🕌',
    location: 'Samarqand',
    comments: [
      { user: 'madina_travel', text: "Bu joyni juda sog'indim!" },
      { user: 'bukhara_art', text: 'Naqshlar ajoyib ✨' },
    ],
  },
  {
    user: 'bukhara_art',
    kind: 'reel',
    media: [{ url: photo('1476514525535-07fb3b4ae5f1'), type: 'image' }],
    caption: "Buxoro bo'ylab sekin sayr 📸",
    location: 'Buxoro',
    comments: [
      { user: 'fergana_nature', text: 'Ranglar juda iliq!' },
      { user: 'tashkent_vibe', text: 'Bu kadrni ramkaga solish kerak 🖼️' },
    ],
  },
];

const demoStories = [
  { user: 'tashkent_vibe', image: photo('1444723121867-7a241cacace9', 720), text: 'Bugun Toshkentda ☀️' },
  { user: 'madina_travel', image: photo('1501785888041-af3ef285b470', 720), text: 'Tog\'lar chaqirmoqda ⛰️' },
  { user: 'dilshod_chef', image: photo('1504674900247-0877df9cc836', 720), text: 'Osh tayyor! 🍚' },
  { user: 'uzb_cars', image: photo('1503376780353-7e6692767b70', 720), text: 'Yangi test-drive 🚗' },
  { user: 'nilufar_style', image: photo('1529139574466-a303027c1d8b', 720), text: 'Yangi kolleksiya ✨' },
  { user: 'it_park_uz', image: photo('1495474472287-4d71bcdd2085', 720), text: 'Ertalabki kofe ☕' },
  { user: 'zamin_demo', image: photo('1469474968028-56623f02e42e', 720), text: 'Dam olish kuni 🌿' },
  { user: 'samarkand_uz', image: photo('1449824913935-59a10b8d2000', 720), text: 'Samarqandda oqshom 🌇' },
  { user: 'bukhara_art', image: photo('1476514525535-07fb3b4ae5f1', 720), text: 'Buxoro naqshlari 🕌' },
  { user: 'fergana_nature', image: photo('1470071459604-3b5ec3a7fe05', 720), text: "Tonggi Farg'ona 🌫️" },
];

const demoHighlights = [
  { user: 'zamin_demo', title: 'Sayohat', image: photo('1501785888041-af3ef285b470', 400) },
  { user: 'zamin_demo', title: 'Loyihalar', image: photo('1498050108023-c5249f4df085', 400) },
  { user: 'zamin_demo', title: 'Yangiliklar', image: photo('1444723121867-7a241cacace9', 400) },
  { user: 'tashkent_vibe', title: 'Shahar', image: photo('1444723121867-7a241cacace9', 400) },
  { user: 'tashkent_vibe', title: 'Kecha', image: photo('1477959858617-67f85cf4f1df', 400) },
  { user: 'madina_travel', title: 'Sayohat', image: photo('1501785888041-af3ef285b470', 400) },
  { user: 'dilshod_chef', title: 'Taomlar', image: photo('1504674900247-0877df9cc836', 400) },
  { user: 'uzb_cars', title: 'Avto', image: photo('1503376780353-7e6692767b70', 400) },
  { user: 'it_park_uz', title: 'Kofe', image: photo('1495474472287-4d71bcdd2085', 400) },
];

const demoNotes = [
  { user: 'tashkent_vibe', text: 'Bugun yangi joy ochdik! 📍' },
  { user: 'sardor.dev', text: 'Code review kuni... ☕' },
  { user: 'madina_travel', text: 'Yangi marshrut tayyor ✈️' },
  { user: 'dilshod_chef', text: 'Osh damlanyapti 🍚' },
  { user: 'uzb_cars', text: 'Yangi video chiqdi 🚗' },
];

/** zamin_demo akkaunti uchun 5 ta tayyor suhbat. */
const demoConversations = [
  {
    with: 'madina_travel',
    unread: 1,
    messages: [
      { from: 'them', text: "Salom! Chorvoq rasmlari zo'r chiqdi 🔥" },
      { from: 'me', text: "Rahmat! O'zingiz ham boribsizmi?" },
      { from: 'them', text: "Ha, o'tgan yozda. Endi Samarqandga reja bor ✨" },
      { from: 'them', text: 'Keling, birga boramiz!' },
    ],
  },
  {
    with: 'sardor.dev',
    unread: 0,
    messages: [
      { from: 'them', text: 'Loyihaning yangi versiyasi tayyormi?' },
      { from: 'me', text: 'Ha, deyarli. Bugun kechqurun push qilaman 🚀' },
      { from: 'them', text: "Zo'r, keyin ko'rib chiqaman 👀" },
    ],
  },
  {
    with: 'tashkent_vibe',
    unread: 2,
    messages: [
      { from: 'them', text: "Yangi joy topdim: Tashkent City'dagi rooftop ☕" },
      { from: 'me', text: 'Ajoyib! Shanba kuni boramizmi?' },
      { from: 'them', text: 'Kelishdik! 18:00 da ✅' },
      { from: 'them', text: 'Manzilni yuboraman' },
    ],
  },
  {
    with: 'dilshod_chef',
    unread: 0,
    messages: [
      { from: 'them', text: 'Osh tayyor! Kelasizmi? 🍚' },
      { from: 'me', text: 'Albatta, 20 daqiqada yetib boraman 😄' },
    ],
  },
  {
    with: 'uzb_cars',
    unread: 1,
    messages: [
      { from: 'them', text: 'Yangi test-drive videosi chiqdi 🚗' },
      { from: 'me', text: "Ko'rdim, juda zo'r! Narxi qanday?" },
      { from: 'them', text: 'Hozircha faqat oldindan buyurtma 💬' },
    ],
  },
];

module.exports = {
  demoUsers,
  demoPosts,
  demoStories,
  demoHighlights,
  demoNotes,
  demoConversations,
};
