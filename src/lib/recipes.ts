import type {
  MealPlanItem,
  MealSlot,
  ProteinType,
  RecipeIngredient,
  VeggieStyle,
} from "@/types/planner";

export interface RecipeTemplate {
  id: string;
  dish_title: string;
  protein_type: ProteinType;
  veggie_style: VeggieStyle;
  ingredients: RecipeIngredient[];
  steps: string[];
  estimated_cost: number;
}

export interface DailyPairTemplate {
  shared_base_note: string;
  pagi: RecipeTemplate;
  malam: RecipeTemplate;
}

export const DAILY_PAIR_TEMPLATES: DailyPairTemplate[] = [
  {
    shared_base_note:
      "Telur, Tahu putih, Kangkung & Tauge — cukup bawang merah, bawang putih, cabai.",
    pagi: {
      id: "telur-dadar-tumis-kangkung",
      dish_title: "Telur Dadar Daun Bawang & Tumis Kangkung Terasi",
      protein_type: "telur",
      veggie_style: "tumis",
      estimated_cost: 16000,
      ingredients: [
        { name: "Telur ayam", qty: 4, unit: "butir", category: "lauk", est_price: 8000 },
        { name: "Kangkung segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Daun bawang", qty: 2, unit: "batang", category: "bumbu", est_price: 1500 },
        { name: "Bawang merah", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
        { name: "Bawang putih", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Cabai merah & rawit", qty: 5, unit: "buah", category: "bumbu", est_price: 500 },
      ],
      steps: [
        "Kocok telur bersama irisan daun bawang, sedikit garam dan merica, lalu goreng dadar hingga matang kecokelatan.",
        "Tumis irisan bawang merah, bawang putih, cabai, dan sedikit terasi hingga harum.",
        "Masukkan kangkung, tambahkan sedikit air, garam, dan gula, aduk cepat 2 menit agar tetap hijau segar.",
      ],
    },
    malam: {
      id: "tahu-kecap-sup-tauge-tahu",
      dish_title: "Tahu Goreng Bumbu Kecap & Sayur Kuah Tauge Tahu",
      protein_type: "tahu",
      veggie_style: "kuah",
      estimated_cost: 13000,
      ingredients: [
        { name: "Tahu putih", qty: 5, unit: "buah", category: "lauk", est_price: 5000 },
        { name: "Tauge segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 3000 },
        { name: "Tomat merah", qty: 1, unit: "buah", category: "bumbu", est_price: 1500 },
        { name: "Bawang merah", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Bawang putih", qty: 2, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Kecap manis", qty: 2, unit: "sdm", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Goreng setengah potong tahu hingga berkulit, sisihkan untuk disiram tumisan bawang, cabai, dan kecap manis.",
        "Rebus air dengan bawang putih geprek dan irisan tomat untuk kuah segar.",
        "Masukkan sisa tahu potong dadu dan tauge menjelang diangkat, bumbui garam dan kaldu.",
      ],
    },
  },
  {
    shared_base_note:
      "1 papan Tempe, Telur, Bayam & Jagung — tempe dibagi dua olahan (goreng & tumis).",
    pagi: {
      id: "tempe-tepung-bening-bayam",
      dish_title: "Tempe Goreng Tepung Krispi & Sayur Bening Bayam Jagung",
      protein_type: "tempe",
      veggie_style: "kuah",
      estimated_cost: 14000,
      ingredients: [
        { name: "Tempe papan", qty: 0.5, unit: "papan", category: "lauk", est_price: 3500 },
        { name: "Bayam segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Jagung manis", qty: 1, unit: "buah", category: "sayur", est_price: 4000 },
        { name: "Tepung bumbu serbaguna", qty: 4, unit: "sdm", category: "bumbu", est_price: 2000 },
        { name: "Bawang merah", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Didihkan air bersama irisan bawang merah dan temu kunci, masukkan jagung pipil/potong sampai empuk.",
        "Masukkan daun bayam, garam, dan sedikit gula, masak sebentar lalu matikan api.",
        "Celupkan irisan tipis tempe ke adonan tepung bumbu dan goreng hingga renyah.",
      ],
    },
    malam: {
      id: "telur-ceplok-tumis-tempe-buncis",
      dish_title: "Telur Ceplok Kecap Pedas & Tumis Tempe Buncis",
      protein_type: "kombinasi",
      veggie_style: "tumis",
      estimated_cost: 16500,
      ingredients: [
        { name: "Telur ayam", qty: 3, unit: "butir", category: "lauk", est_price: 6000 },
        { name: "Tempe papan", qty: 0.5, unit: "papan", category: "lauk", est_price: 3500 },
        { name: "Buncis segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 4000 },
        { name: "Bawang putih", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Cabai merah", qty: 3, unit: "buah", category: "bumbu", est_price: 1000 },
        { name: "Kecap manis", qty: 2, unit: "sdm", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Ceplok telur lalu tumis sebentar dengan bawang putih, cabai, dan kecap manis.",
        "Potong dadu sisa tempe pagi, goreng sebentar agar tidak hancur.",
        "Tumis bawang dan cabai, masukkan buncis serong dan tempe, beri sedikit air dan saus tiram/kecap.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Kembung, Tahu, Wortel, Kol & Buncis — bumbu sop & tumis pakai stok yang sama.",
    pagi: {
      id: "ikan-kembung-sayur-sop",
      dish_title: "Ikan Kembung Goreng Sambal Tomat & Sayur Sop Wortel Kol",
      protein_type: "ikan",
      veggie_style: "kuah",
      estimated_cost: 24000,
      ingredients: [
        { name: "Ikan kembung", qty: 3, unit: "ekor", category: "lauk", est_price: 15000 },
        { name: "Wortel", qty: 2, unit: "buah", category: "sayur", est_price: 3000 },
        { name: "Kol putih", qty: 0.25, unit: "buah", category: "sayur", est_price: 2500 },
        { name: "Tomat merah", qty: 2, unit: "buah", category: "bumbu", est_price: 2000 },
        { name: "Bawang putih", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Lumuri ikan kembung dengan garam dan kunyit/jeruk nipis, goreng hingga matang garing.",
        "Ulek cabai, bawang merah, dan tomat yang sudah digoreng sebentar untuk sambal tomat.",
        "Rebus wortel dan kol dengan tumisan bawang putih geprek serta seledri untuk sayur sop segar.",
      ],
    },
    malam: {
      id: "tahu-bumbu-kuning-tumis-buncis",
      dish_title: "Tahu Ungkep Bumbu Kuning & Tumis Buncis Wortel",
      protein_type: "tahu",
      veggie_style: "tumis",
      estimated_cost: 12000,
      ingredients: [
        { name: "Tahu putih", qty: 5, unit: "buah", category: "lauk", est_price: 5000 },
        { name: "Buncis segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 4000 },
        { name: "Kunyit & ketumbar bubuk", qty: 1, unit: "sachet", category: "bumbu", est_price: 1500 },
        { name: "Bawang merah", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Bawang putih", qty: 2, unit: "siung", category: "bumbu", est_price: 500 },
      ],
      steps: [
        "Rebus tahu sebentar dengan bumbu kuning (kunyit, bawang putih, garam) lalu goreng atau langsung sajikan hangat.",
        "Iris serong buncis dan sisa wortel pagi, tumis dengan bawang merah, bawang putih, garam, dan sedikit merica.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Tongkol/Pindang, Tempe, Sawi hijau & Labu siam — hemat minyak & bumbu.",
    pagi: {
      id: "tongkol-suwir-tumis-sawi",
      dish_title: "Tongkol Suwir Cabai Hijau & Tumis Sawi Bawang Putih",
      protein_type: "ikan",
      veggie_style: "tumis",
      estimated_cost: 20000,
      ingredients: [
        { name: "Ikan tongkol/pindang", qty: 2, unit: "potong", category: "lauk", est_price: 12000 },
        { name: "Sawi hijau", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Cabai hijau besar", qty: 4, unit: "buah", category: "bumbu", est_price: 2000 },
        { name: "Bawang merah", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
        { name: "Bawang putih", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Goreng tongkol sebentar lalu suwir-suwir kasar, tumis bersama irisan bawang, cabai hijau, daun salam, dan sedikit gula garam.",
        "Tumis bawang putih cincang, masukkan batang sawi lalu daunnya, beri sedikit air dan kaldu bubuk.",
      ],
    },
    malam: {
      id: "tempe-bacem-sayur-lodeh-labu",
      dish_title: "Tempe Bacem / Goreng Ketumbar & Sayur Lodeh Labu Siam",
      protein_type: "tempe",
      veggie_style: "kuah",
      estimated_cost: 14500,
      ingredients: [
        { name: "Tempe papan", qty: 1, unit: "papan", category: "lauk", est_price: 6000 },
        { name: "Labu siam", qty: 1, unit: "buah", category: "sayur", est_price: 3500 },
        { name: "Santan instan kecil", qty: 1, unit: "bungkus", category: "bumbu", est_price: 3500 },
        { name: "Gula merah & salam", qty: 1, unit: "porsi", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Ungkep potongan tempe dengan air, gula merah, ketumbar, bawang putih, dan salam hingga meresap, lalu goreng cepat.",
        "Potong korek api labu siam, masak bersama kuah santan encer, bawang merah, lengkuas, dan daun salam hingga empuk.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Lele, Telur, Kangkung & Kacang panjang — variasi goreng sambal dan kuah segar.",
    pagi: {
      id: "lele-goreng-tumis-kangkung",
      dish_title: "Lele Goreng Kremes Sederhana & Tumis Kangkung Saus Tiram",
      protein_type: "ikan",
      veggie_style: "tumis",
      estimated_cost: 22000,
      ingredients: [
        { name: "Ikan lele segar", qty: 4, unit: "ekor", category: "lauk", est_price: 14000 },
        { name: "Kangkung segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Saus tiram sachet", qty: 1, unit: "bungkus", category: "bumbu", est_price: 2500 },
        { name: "Bawang putih", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
        { name: "Cabai rawit", qty: 5, unit: "buah", category: "bumbu", est_price: 500 },
      ],
      steps: [
        "Marinasi lele dengan bawang putih halus, kunyit, dan garam lalu goreng hingga kering matang.",
        "Tumis kangkung dengan bawang putih geprek dan saus tiram selama 2 menit.",
      ],
    },
    malam: {
      id: "telur-balado-sayur-asem",
      dish_title: "Telur Rebus Balado & Sayur Asem Kacang Panjang",
      protein_type: "telur",
      veggie_style: "kuah",
      estimated_cost: 16000,
      ingredients: [
        { name: "Telur ayam", qty: 4, unit: "butir", category: "lauk", est_price: 8000 },
        { name: "Kacang panjang & paket sayur asem", qty: 1, unit: "bungkus", category: "sayur", est_price: 5000 },
        { name: "Cabai merah keriting", qty: 6, unit: "buah", category: "bumbu", est_price: 2000 },
        { name: "Bawang merah", qty: 4, unit: "siung", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Rebus telur, kupas dan goreng sebentar, lalu tumis dengan bumbu balado halus (cabai merah, bawang merah, tomat).",
        "Rebus paket sayur asem dengan asam jawa, lengkuas, salam, gula merah, dan garam hingga sayur empuk.",
      ],
    },
  },
  {
    shared_base_note:
      "Tahu, Tempe, Bayam & Tauge — menu ekonomis kaya protein nabati.",
    pagi: {
      id: "orek-tempe-bening-bayam",
      dish_title: "Orek Tempe Basah Kecap & Sayur Bening Bayam",
      protein_type: "tempe",
      veggie_style: "kuah",
      estimated_cost: 12000,
      ingredients: [
        { name: "Tempe papan", qty: 1, unit: "papan", category: "lauk", est_price: 6000 },
        { name: "Bayam segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Bawang merah", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
        { name: "Kecap manis", qty: 2, unit: "sdm", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Goreng tempe potong dadu setengah matang, lalu tumis dengan irisan bawang, cabai, lengkuas, dan kecap manis.",
        "Buat sayur bening bayam dengan bawang merah iris dan garam.",
      ],
    },
    malam: {
      id: "tahu-orak-arik-tumis-tauge-teri",
      dish_title: "Tahu Orak-Arik Telur & Tumis Tauge Ikan Teri",
      protein_type: "kombinasi",
      veggie_style: "tumis",
      estimated_cost: 15000,
      ingredients: [
        { name: "Tahu putih", qty: 4, unit: "buah", category: "lauk", est_price: 4000 },
        { name: "Telur ayam", qty: 2, unit: "butir", category: "lauk", est_price: 4000 },
        { name: "Tauge segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 3000 },
        { name: "Ikan teri kecil", qty: 0.5, unit: "ons", category: "lauk", est_price: 3000 },
        { name: "Bawang putih", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Hancurkan kasar tahu putih, tumis dengan bawang putih lalu masukkan kocokan telur dan orak-arik hingga matang.",
        "Goreng teri sebentar, masukkan tauge, daun bawang, dan cabai iris, aduk cepat 1 menit.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Nila, Telur, Buncis & Sawi — lauk ikan kuah segar pagi dan telur simpel malam.",
    pagi: {
      id: "nila-kuah-kuning-tumis-buncis",
      dish_title: "Ikan Nila Bumbu Kuning Kuah Segar & Tumis Buncis",
      protein_type: "ikan",
      veggie_style: "tumis",
      estimated_cost: 24000,
      ingredients: [
        { name: "Ikan nila segar", qty: 2, unit: "ekor", category: "lauk", est_price: 16000 },
        { name: "Buncis segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 4000 },
        { name: "Tomat & serai", qty: 1, unit: "porsi", category: "bumbu", est_price: 2000 },
        { name: "Kunyit & kemiri", qty: 1, unit: "porsi", category: "bumbu", est_price: 2000 },
      ],
      steps: [
        "Tumis bumbu halus (kunyit, bawang merah, bawang putih, kemiri) dengan serai dan daun salam, tuang air lalu masukkan ikan nila & tomat.",
        "Tumis buncis dengan irisan bawang putih, cabai merah, dan garam.",
      ],
    },
    malam: {
      id: "telur-rebus-kecap-sop-sawi",
      dish_title: "Telur Rebus Sambal Kecap & Sayur Sop Bening Sawi Putih",
      protein_type: "telur",
      veggie_style: "kuah",
      estimated_cost: 13500,
      ingredients: [
        { name: "Telur ayam", qty: 4, unit: "butir", category: "lauk", est_price: 8000 },
        { name: "Sawi putih", qty: 0.5, unit: "buah", category: "sayur", est_price: 3500 },
        { name: "Bawang putih", qty: 3, unit: "siung", category: "bumbu", est_price: 1000 },
        { name: "Kecap manis & rawit", qty: 1, unit: "porsi", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Rebus telur hingga matang, belah dua dan siram sambal kecap iris (bawang merah, cabai rawit, tomat, kecap).",
        "Didihkan kaldu bawang putih geprek dan merica, masukkan sawi putih iris hingga layu segar.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Teri, Tahu, Telur, Labu siam & Jagung — awet dan hemat.",
    pagi: {
      id: "telur-teri-tumis-labu",
      dish_title: "Telur Dadar Teri Medan & Tumis Labu Siam Ebi/Bawang",
      protein_type: "kombinasi",
      veggie_style: "tumis",
      estimated_cost: 16500,
      ingredients: [
        { name: "Telur ayam", qty: 3, unit: "butir", category: "lauk", est_price: 6000 },
        { name: "Ikan teri nasi", qty: 0.5, unit: "ons", category: "lauk", est_price: 4500 },
        { name: "Labu siam", qty: 1, unit: "buah", category: "sayur", est_price: 3500 },
        { name: "Bawang merah & putih", qty: 4, unit: "siung", category: "bumbu", est_price: 1500 },
        { name: "Cabai merah", qty: 3, unit: "buah", category: "bumbu", est_price: 1000 },
      ],
      steps: [
        "Bilas teri dan goreng sebentar, campurkan ke kocokan telur dengan daun bawang lalu goreng dadar.",
        "Tumis irisan labu siam bersama bawang dan cabai, beri sedikit air hingga empuk.",
      ],
    },
    malam: {
      id: "tahu-santan-kuning-sop-jagung",
      dish_title: "Tahu Kuah Santan Kuning & Sayur Bening Jagung Wortel",
      protein_type: "tahu",
      veggie_style: "kuah",
      estimated_cost: 14000,
      ingredients: [
        { name: "Tahu kuning/putih", qty: 5, unit: "buah", category: "lauk", est_price: 5000 },
        { name: "Jagung manis", qty: 1, unit: "buah", category: "sayur", est_price: 4000 },
        { name: "Wortel", qty: 1, unit: "buah", category: "sayur", est_price: 1500 },
        { name: "Santan instan kecil", qty: 1, unit: "bungkus", category: "bumbu", est_price: 3500 },
      ],
      steps: [
        "Masak tahu dalam kuah santan encer berbumbu kunyit, bawang putih, salam, dan serai.",
        "Rebus jagung pipil dan wortel potong dadu dengan bawang putih geprek dan garam untuk kuah pendamping.",
      ],
    },
  },
  {
    shared_base_note:
      "Ikan Pindang, Tahu, Kacang panjang & Kangkung — praktis 20 menit matang.",
    pagi: {
      id: "pindang-goreng-tumis-kacang-panjang",
      dish_title: "Ikan Pindang Goreng Sambal Bawang & Tumis Kacang Panjang",
      protein_type: "ikan",
      veggie_style: "tumis",
      estimated_cost: 18500,
      ingredients: [
        { name: "Ikan pindang keranjang", qty: 3, unit: "ekor", category: "lauk", est_price: 11000 },
        { name: "Kacang panjang", qty: 1, unit: "ikat", category: "sayur", est_price: 4000 },
        { name: "Bawang merah & putih", qty: 5, unit: "siung", category: "bumbu", est_price: 2000 },
        { name: "Cabai rawit & merah", qty: 6, unit: "buah", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Goreng ikan pindang dengan api sedang (tutup wajan agar tidak meletup), sajikan bersama sambal bawang ulek.",
        "Tumis potongan kacang panjang dengan bawang putih, cabai, dan sedikit kecap manis.",
      ],
    },
    malam: {
      id: "sup-tahu-telur-tumis-kangkung",
      dish_title: "Sup Tahu Telur Serabut Hangat & Tumis Kangkung Polos",
      protein_type: "kombinasi",
      veggie_style: "kuah",
      estimated_cost: 13500,
      ingredients: [
        { name: "Tahu sutra/putih", qty: 4, unit: "buah", category: "lauk", est_price: 4000 },
        { name: "Telur ayam", qty: 2, unit: "butir", category: "lauk", est_price: 4000 },
        { name: "Kangkung segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Bawang putih & daun bawang", qty: 1, unit: "porsi", category: "bumbu", est_price: 2000 },
      ],
      steps: [
        "Didihkan kaldu bawang putih dan jahe geprek, masukkan tahu dadu lalu tuang kocokan telur perlahan sambil diaduk agar berserabut.",
        "Tumis kangkung cepat dengan bawang putih geprek dan garam.",
      ],
    },
  },
  {
    shared_base_note:
      "Telur, Tempe, Sawi hijau, Wortel & Kol — stok sayur dipakai untuk capcay & tumisan.",
    pagi: {
      id: "fuyunghai-telur-capcay-kuah",
      dish_title: "Telur Dadar Tebal Kol Wortel & Sayur Capcay Kuah",
      protein_type: "telur",
      veggie_style: "kuah",
      estimated_cost: 17000,
      ingredients: [
        { name: "Telur ayam", qty: 4, unit: "butir", category: "lauk", est_price: 8000 },
        { name: "Sawi hijau", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Wortel & kol", qty: 1, unit: "porsi", category: "sayur", est_price: 3500 },
        { name: "Bawang putih & saus tomat", qty: 1, unit: "porsi", category: "bumbu", est_price: 2000 },
      ],
      steps: [
        "Campur kocokan telur dengan sebagian kol & wortel parut halus, goreng dadar tebal.",
        "Tumis bawang putih, masukkan sisa wortel, kol, sawi, air, saus tiram/tomat untuk capcay kuah hangat.",
      ],
    },
    malam: {
      id: "tempe-penyet-tumis-kol-wortel",
      dish_title: "Tempe Penyet Sambal Terasi & Tumis Kol Wortel Telur",
      protein_type: "tempe",
      veggie_style: "tumis",
      estimated_cost: 13000,
      ingredients: [
        { name: "Tempe papan", qty: 1, unit: "papan", category: "lauk", est_price: 6000 },
        { name: "Kol & wortel (sisa pagi)", qty: 1, unit: "porsi", category: "sayur", est_price: 3500 },
        { name: "Telur ayam", qty: 1, unit: "butir", category: "lauk", est_price: 2000 },
        { name: "Cabai, terasi, tomat", qty: 1, unit: "porsi", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Goreng tempe berbumbu bawang garam lalu penyet di atas cobek sambal terasi.",
        "Tumis irisan kol & wortel dengan bawang putih dan 1 butir telur orak-arik.",
      ],
    },
  },
  {
    shared_base_note:
      "Tahu, Ikan Tongkol, Bayam & Tauge — kombinasi kuah bening dan balado.",
    pagi: {
      id: "tongkol-balado-sayur-bayam-tauge",
      dish_title: "Tongkol Balado Merah & Sayur Bening Bayam Tauge",
      protein_type: "ikan",
      veggie_style: "kuah",
      estimated_cost: 19500,
      ingredients: [
        { name: "Ikan tongkol potong", qty: 2, unit: "potong", category: "lauk", est_price: 12000 },
        { name: "Bayam segar", qty: 1, unit: "ikat", category: "sayur", est_price: 3500 },
        { name: "Tauge", qty: 0.5, unit: "bungkus", category: "sayur", est_price: 1500 },
        { name: "Cabai merah & tomat", qty: 1, unit: "porsi", category: "bumbu", est_price: 2500 },
      ],
      steps: [
        "Goreng tongkol lalu masak dengan bumbu balado cabai merah, bawang merah, dan tomat.",
        "Rebus bayam dan tauge dalam kuah bening bawang merah yang ringan.",
      ],
    },
    malam: {
      id: "tahu-gejrot-tumis-tauge-kucai",
      dish_title: "Tahu Goreng Crispy & Tumis Tauge Tahu Kuah Tiram",
      protein_type: "tahu",
      veggie_style: "tumis",
      estimated_cost: 10500,
      ingredients: [
        { name: "Tahu putih", qty: 5, unit: "buah", category: "lauk", est_price: 5000 },
        { name: "Tauge", qty: 0.5, unit: "bungkus", category: "sayur", est_price: 2000 },
        { name: "Bawang putih & cabai", qty: 1, unit: "porsi", category: "bumbu", est_price: 2000 },
        { name: "Kecap asin/tiram", qty: 1, unit: "sdm", category: "bumbu", est_price: 1500 },
      ],
      steps: [
        "Goreng setengah tahu hingga garing luarnya.",
        "Tumis sisa tahu potong dadu dengan tauge, bawang putih, dan sedikit saus tiram.",
      ],
    },
  },
  {
    shared_base_note:
      "Telur, Tempe, Buncis & Labu siam — menu semur & lodeh tanpa ribet.",
    pagi: {
      id: "semur-telur-tumis-buncis-tempe",
      dish_title: "Semur Telur Tahu Kecap & Tumis Buncis Bawang Merah",
      protein_type: "telur",
      veggie_style: "kuah",
      estimated_cost: 18000,
      ingredients: [
        { name: "Telur ayam", qty: 4, unit: "butir", category: "lauk", est_price: 8000 },
        { name: "Tahu putih", qty: 3, unit: "buah", category: "lauk", est_price: 3000 },
        { name: "Buncis segar", qty: 1, unit: "bungkus", category: "sayur", est_price: 4000 },
        { name: "Kecap manis & pala/merica", qty: 1, unit: "porsi", category: "bumbu", est_price: 3000 },
      ],
      steps: [
        "Rebus telur dan goreng tahu, masak bersama bumbu bawang, kemiri, kecap manis, dan air hingga kuah mengental.",
        "Tumis buncis dengan irisan bawang merah dan bawang putih.",
      ],
    },
    malam: {
      id: "tempe-garit-sayur-lodeh",
      dish_title: "Tempe Goreng Garit & Sayur Lodeh Labu Kacang Panjang",
      protein_type: "tempe",
      veggie_style: "kuah",
      estimated_cost: 14500,
      ingredients: [
        { name: "Tempe papan", qty: 1, unit: "papan", category: "lauk", est_price: 6000 },
        { name: "Labu siam & kacang panjang", qty: 1, unit: "porsi", category: "sayur", est_price: 5000 },
        { name: "Santan instan kecil", qty: 1, unit: "bungkus", category: "bumbu", est_price: 3500 },
      ],
      steps: [
        "Sayat-sayat tempe, rendam air bawang putih garam ketumbar, lalu goreng hingga keemasan.",
        "Masak labu siam dan kacang panjang dalam kuah santan berbumbu salam dan lengkuas.",
      ],
    },
  },
];

export const GORENGAN_RECIPES_CATALOG: RecipeTemplate[] = [
  {
    id: "gorengan-bakwan-sayur",
    dish_title: "Bakwan Sayur Kol Wortel Renyah",
    protein_type: "kombinasi",
    veggie_style: "tumis",
    estimated_cost: 6500,
    ingredients: [
      { name: "Kol putih", qty: 0.25, unit: "buah", category: "sayur", est_price: 2000 },
      { name: "Wortel", qty: 1, unit: "buah", category: "sayur", est_price: 1500 },
      { name: "Tepung bumbu serbaguna", qty: 5, unit: "sdm", category: "bumbu", est_price: 2000 },
      { name: "Daun bawang", qty: 1, unit: "batang", category: "bumbu", est_price: 1000 },
    ],
    steps: [
      "Iris tipis kol, wortel serut, dan daun bawang lalu campur dengan tepung bumbu serta air secukupnya.",
      "Goreng per sendok sayur dalam minyak panas hingga kuning keemasan dan renyah.",
    ],
  },
  {
    id: "gorengan-bakwan-jagung",
    dish_title: "Bakwan Jagung Manis Krispi",
    protein_type: "telur",
    veggie_style: "tumis",
    estimated_cost: 7500,
    ingredients: [
      { name: "Jagung manis", qty: 1, unit: "buah", category: "sayur", est_price: 3500 },
      { name: "Telur ayam", qty: 1, unit: "butir", category: "lauk", est_price: 2000 },
      { name: "Tepung bumbu serbaguna", qty: 4, unit: "sdm", category: "bumbu", est_price: 1500 },
      { name: "Daun bawang", qty: 1, unit: "batang", category: "bumbu", est_price: 500 },
    ],
    steps: [
      "Pipil jagung manis (ulek kasar sebagian), campur dengan telur, irisan daun bawang, dan tepung bumbu.",
      "Goreng hingga bagian luar renyah dan jagung terasa manis gurih.",
    ],
  },
  {
    id: "gorengan-tempe-mendoan",
    dish_title: "Tempe Mendoan Daun Bawang",
    protein_type: "tempe",
    veggie_style: "tumis",
    estimated_cost: 6500,
    ingredients: [
      { name: "Tempe papan", qty: 0.5, unit: "papan", category: "lauk", est_price: 3000 },
      { name: "Tepung bumbu serbaguna", qty: 5, unit: "sdm", category: "bumbu", est_price: 2000 },
      { name: "Daun bawang", qty: 2, unit: "batang", category: "bumbu", est_price: 1500 },
    ],
    steps: [
      "Iris tipis melebar tempe papan, celup ke adonan tepung bumbu cair + irisan daun bawang.",
      "Goreng sebentar hingga matang lembut (atau agak lama bila suka garing).",
    ],
  },
  {
    id: "gorengan-tahu-isi",
    dish_title: "Tahu Isi Sayur Tauge Wortel",
    protein_type: "tahu",
    veggie_style: "tumis",
    estimated_cost: 7500,
    ingredients: [
      { name: "Tahu putih", qty: 4, unit: "buah", category: "lauk", est_price: 4000 },
      { name: "Tauge segar", qty: 0.5, unit: "bungkus", category: "sayur", est_price: 1500 },
      { name: "Tepung bumbu serbaguna", qty: 4, unit: "sdm", category: "bumbu", est_price: 2000 },
    ],
    steps: [
      "Goreng tahu berkulit lalu belah sisinya dan isi tumisan tauge + wortel.",
      "Celup tahu isi ke adonan tepung berbumbu dan goreng sampai keemasan.",
    ],
  },
  {
    id: "gorengan-perkedel-tahu",
    dish_title: "Perkedel Tahu Telur Gurih",
    protein_type: "kombinasi",
    veggie_style: "tumis",
    estimated_cost: 6500,
    ingredients: [
      { name: "Tahu putih", qty: 3, unit: "buah", category: "lauk", est_price: 3000 },
      { name: "Telur ayam", qty: 1, unit: "butir", category: "lauk", est_price: 2000 },
      { name: "Daun bawang", qty: 1, unit: "batang", category: "bumbu", est_price: 1000 },
      { name: "Bawang putih", qty: 2, unit: "siung", category: "bumbu", est_price: 500 },
    ],
    steps: [
      "Haluskan tahu putih, campur dengan telur, bawang putih halus, daun bawang, garam, dan merica.",
      "Bentuk bulat pipih lalu goreng hingga kecokelatan.",
    ],
  },
  {
    id: "gorengan-martabak-tahu",
    dish_title: "Martabak Tahu Telur Mini",
    protein_type: "kombinasi",
    veggie_style: "tumis",
    estimated_cost: 8000,
    ingredients: [
      { name: "Tahu putih", qty: 3, unit: "buah", category: "lauk", est_price: 3000 },
      { name: "Telur ayam", qty: 2, unit: "butir", category: "lauk", est_price: 4000 },
      { name: "Daun bawang", qty: 2, unit: "batang", category: "bumbu", est_price: 1000 },
    ],
    steps: [
      "Hancurkan tahu, kocok bersama telur, daun bawang iris, dan bumbu kaldu lalu tuang ke kulit lumpia atau goreng dadar tipis.",
      "Goreng dengan api sedang hingga matang kecokelatan di kedua sisi.",
    ],
  },
  {
    id: "gorengan-teri-krispi",
    dish_title: "Teri Tepung Krispi Daun Jeruk",
    protein_type: "ikan",
    veggie_style: "tumis",
    estimated_cost: 7000,
    ingredients: [
      { name: "Ikan teri nasi", qty: 0.5, unit: "ons", category: "lauk", est_price: 4500 },
      { name: "Tepung bumbu serbaguna", qty: 4, unit: "sdm", category: "bumbu", est_price: 2000 },
      { name: "Bawang putih", qty: 2, unit: "siung", category: "bumbu", est_price: 500 },
    ],
    steps: [
      "Bilas teri nasi sebentar lalu baluri dengan tepung bumbu kering dan bawang putih halus.",
      "Goreng dalam minyak panas hingga garing renyah tahan lama.",
    ],
  },
];

export function getGorenganRecipesCatalog(): RecipeTemplate[] {
  return GORENGAN_RECIPES_CATALOG;
}

export function recommendGorenganForMeal(meal: MealPlanItem): RecipeTemplate {
  const ingText = meal.ingredients.map((i) => i.name.toLowerCase()).join(" ");
  if (ingText.includes("jagung")) {
    return GORENGAN_RECIPES_CATALOG[1]; // Bakwan Jagung
  }
  if (ingText.includes("kol") || ingText.includes("wortel")) {
    return GORENGAN_RECIPES_CATALOG[0]; // Bakwan Sayur
  }
  if (ingText.includes("tauge")) {
    return GORENGAN_RECIPES_CATALOG[3]; // Tahu Isi Sayur
  }
  if (meal.protein_type === "ikan" && meal.veggie_style === "kuah") {
    return GORENGAN_RECIPES_CATALOG[2]; // Tempe Mendoan
  }
  if (meal.protein_type === "tempe") {
    return GORENGAN_RECIPES_CATALOG[4]; // Perkedel Tahu
  }
  return GORENGAN_RECIPES_CATALOG[
    (meal.day_number - 1) % GORENGAN_RECIPES_CATALOG.length
  ];
}

export function mergeGorenganIntoMeal(
  meal: MealPlanItem,
  gorengan: RecipeTemplate
): MealPlanItem {
  if (meal.dish_title.toLowerCase().includes(gorengan.dish_title.toLowerCase())) {
    return meal;
  }

  const mergedIngredients: RecipeIngredient[] = meal.ingredients.map((i) => ({
    ...i,
  }));
  for (const gIng of gorengan.ingredients) {
    const existing = mergedIngredients.find(
      (i) =>
        i.name.trim().toLowerCase() === gIng.name.trim().toLowerCase() &&
        i.unit.trim().toLowerCase() === gIng.unit.trim().toLowerCase()
    );
    if (existing) {
      existing.qty = Number((existing.qty + gIng.qty).toFixed(2));
      existing.est_price += gIng.est_price;
    } else {
      mergedIngredients.push({ ...gIng });
    }
  }

  const gorenganSteps = gorengan.steps.map((s) => `[Gorengan] ${s}`);
  return {
    ...meal,
    dish_title: `${meal.dish_title} + ${gorengan.dish_title}`,
    ingredients: mergedIngredients,
    steps: [...meal.steps, ...gorenganSteps],
    estimated_cost: Number(meal.estimated_cost) + Number(gorengan.estimated_cost),
  };
}

export function generate30DayMealPlan(
  householdId: string,
  planMonth: string,
  seedOffset = 0,
  options?: { includeGorengan?: boolean }
): MealPlanItem[] {
  const items: MealPlanItem[] = [];
  const withGorengan = Boolean(options?.includeGorengan);

  for (let day = 1; day <= 30; day++) {
    const idx = (day - 1 + seedOffset) % DAILY_PAIR_TEMPLATES.length;
    const pair = DAILY_PAIR_TEMPLATES[idx];

    const slots: Array<{ slot: MealSlot; recipe: RecipeTemplate }> = [
      { slot: "pagi", recipe: pair.pagi },
      { slot: "malam", recipe: pair.malam },
    ];

    for (const { slot, recipe } of slots) {
      let item: MealPlanItem = {
        id: `${planMonth}-d${day}-${slot}-${recipe.id}`,
        household_id: householdId,
        plan_month: planMonth,
        day_number: day,
        slot,
        recipe_id: recipe.id,
        dish_title: recipe.dish_title,
        protein_type: recipe.protein_type,
        veggie_style: recipe.veggie_style,
        shared_base_note: pair.shared_base_note,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        estimated_cost: recipe.estimated_cost,
        is_cooked: false,
      };

      // Sisipkan lauk gorengan rekomendasi AI pada slot yang cocok (kuah atau selang-seling)
      if (
        withGorengan &&
        ((slot === "pagi" && item.veggie_style === "kuah") ||
          (slot === "malam" && day % 2 === 0 && pair.pagi.veggie_style !== "kuah"))
      ) {
        const recGorengan = recommendGorenganForMeal(item);
        item = mergeGorenganIntoMeal(item, recGorengan);
      }

      items.push(item);
    }
  }

  return items;
}

export function getAllRecipesCatalog(): RecipeTemplate[] {
  const seen = new Set<string>();
  const list: RecipeTemplate[] = [];
  for (const pair of DAILY_PAIR_TEMPLATES) {
    for (const r of [pair.pagi, pair.malam]) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        list.push(r);
      }
    }
  }
  for (const g of GORENGAN_RECIPES_CATALOG) {
    if (!seen.has(g.id)) {
      seen.add(g.id);
      list.push(g);
    }
  }
  return list;
}
