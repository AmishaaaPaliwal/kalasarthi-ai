import { DEMO_UID } from "./auth/config";
import type { Product } from "./types";

const img = (id: string) => `https://images.unsplash.com/${id}?w=400&h=400&fit=crop`;
const day = (d: number) => Date.UTC(2026, 11, d);

type DemoSeed = Omit<Product, "ownerId" | "stock" | "status" | "storyLanguage" | "materials" | "updatedAt"> &
  Partial<Pick<Product, "stock" | "status" | "materials">>;

/** Sample listings shown when no database is configured, so the app runs out of the box. */
const seeds: DemoSeed[] = [
  {
    id: "demo-blue-pottery-vase",
    name: "Blue Pottery Vase",
    artisanName: "Meera Prajapat",
    category: "pottery",
    craft: "Jaipur Blue Pottery",
    region: "Jaipur, Rajasthan",
    price: 2800,
    description:
      "A hand-painted vase in cobalt blue and white, made from quartz-based dough rather than clay and finished with a glassy glaze.",
    story:
      "Meera learned blue pottery from her mother and paints every floral border freehand. Each piece is fired at a low temperature, which gives the glaze its soft shine.",
    descriptionHi:
      "कोबाल्ट नीले और सफ़ेद रंग में हाथ से रंगा गया फूलदान, जो मिट्टी के बजाय क्वार्ट्ज़ के आटे से बना है।",
    tags: ["home decor", "hand-painted", "gift"],
    imageUrl: img("photo-1578662996442-48f60103fc96"),
    createdAt: day(1),
  },
  {
    id: "demo-kanchipuram-silk-saree",
    name: "Pure Kanchipuram Silk Saree",
    artisanName: "Lakshmi Sundaram",
    category: "textiles",
    craft: "Kanchipuram Silk Weaving",
    region: "Kanchipuram, Tamil Nadu",
    price: 2500,
    description:
      "A handwoven mulberry silk saree with a contrasting zari border and a richly patterned pallu.",
    story:
      "Woven on a pit loom over three weeks, the body and border are made separately and interlocked by hand, a technique that has defined Kanchipuram silk for centuries.",
    descriptionHi:
      "विपरीत ज़री बॉर्डर और भरपूर डिज़ाइन वाले पल्लू के साथ हाथ से बुनी शहतूत रेशम की साड़ी।",
    tags: ["saree", "silk", "handloom"],
    materials: ["mulberry silk", "zari"],
    imageUrl: img("photo-1583391733956-3750e0ff4e8b"),
    createdAt: day(2),
  },
  {
    id: "demo-banarasi-silk-dupatta",
    name: "Banarasi Silk Dupatta",
    artisanName: "Imran Ansari",
    category: "textiles",
    craft: "Banarasi Weaving",
    region: "Varanasi, Uttar Pradesh",
    price: 800,
    description: "A lightweight silk dupatta with woven floral buttis and a delicate golden border.",
    story:
      "Imran's family has woven Banarasi silk in the lanes of Madanpura for four generations, using punched-card jacquard looms to create each motif.",
    descriptionHi: "बुने हुए फूलों की बूटियों और नाज़ुक सुनहरे बॉर्डर वाला हल्का रेशमी दुपट्टा।",
    tags: ["dupatta", "silk", "festive"],
    imageUrl: img("photo-1601762603332-db5e4b90cc5d"),
    createdAt: day(3),
  },
  {
    id: "demo-ceramic-bowl-set",
    name: "Traditional Ceramic Bowl Set",
    artisanName: "Gopal Kumhar",
    category: "pottery",
    craft: "Wheel-thrown Ceramics",
    region: "Khurja, Uttar Pradesh",
    price: 3500,
    description: "A set of hand-thrown stoneware bowls with a reactive glaze, so no two are exactly alike.",
    story:
      "Gopal throws every bowl on a kick wheel and glazes them in small batches, letting the kiln decide the final colour of each piece.",
    descriptionHi: "रिएक्टिव ग्लेज़ वाले हाथ से बने स्टोनवेयर कटोरों का सेट, जिसमें कोई भी दो एक जैसे नहीं हैं।",
    tags: ["kitchen", "stoneware", "set of 4"],
    imageUrl: img("photo-1578749556568-bc2c40e68b61"),
    createdAt: day(4),
  },
  {
    id: "demo-traditional-necklace",
    name: "Traditional Necklace",
    artisanName: "Kavita Soni",
    category: "jewelry",
    craft: "Kundan Jewellery",
    region: "Bikaner, Rajasthan",
    price: 8500,
    description: "A statement kundan necklace set with glass stones and finished with meenakari enamel on the reverse.",
    story:
      "Kavita sets each stone by hand in pure gold foil, a slow process that she learned from her grandfather's workshop.",
    descriptionHi: "कांच के नगों से जड़ा कुंदन हार, जिसके पीछे मीनाकारी का काम है।",
    tags: ["wedding", "kundan", "statement"],
    imageUrl: img("photo-1515562141207-7a88fb7ce338"),
    createdAt: day(5),
  },
  {
    id: "demo-silver-earrings",
    name: "Silver Earrings Set",
    artisanName: "Ravi Verma",
    category: "jewelry",
    craft: "Silver Filigree",
    region: "Cuttack, Odisha",
    price: 3500,
    description: "Fine silver filigree earrings made from twisted wire, light enough for everyday wear.",
    story:
      "Cuttack's tarakasi artisans twist and solder hair-thin silver wire into lace-like patterns. Ravi makes each pair entirely by hand.",
    descriptionHi: "मुड़े हुए तार से बने बारीक चांदी के फ़िलिग्री झुमके, रोज़ पहनने लायक हल्के।",
    tags: ["silver", "filigree", "everyday"],
    imageUrl: img("photo-1605100804763-247f67b3557e"),
    createdAt: day(6),
  },
  {
    id: "demo-wooden-spice-box",
    name: "Traditional Wooden Spice Box",
    artisanName: "Suresh Mistry",
    category: "woodwork",
    craft: "Sheesham Woodcraft",
    region: "Saharanpur, Uttar Pradesh",
    price: 300,
    description: "A hand-carved sheesham wood masala box with a sliding lid and seven compartments.",
    story:
      "Saharanpur is known for its wood carving. Suresh cuts and finishes each box by hand and seals it with food-safe oil.",
    descriptionHi: "सात खानों और सरकने वाले ढक्कन वाला हाथ से तराशा शीशम का मसालदान।",
    tags: ["kitchen", "sheesham", "carved"],
    materials: ["sheesham wood", "food-safe oil"],
    imageUrl: img("photo-1586023492125-27b2c045efd7"),
    createdAt: day(7),
  },
  {
    id: "demo-artisan-wall-hanging",
    name: "Artisan Wall Hanging",
    artisanName: "Sunita Jha",
    category: "handicrafts",
    craft: "Madhubani Painting",
    region: "Madhubani, Bihar",
    price: 600,
    description: "A hand-painted wall hanging in natural pigments, showing traditional Madhubani motifs.",
    story:
      "Sunita grinds her own colours from turmeric, indigo and lamp soot, and draws with a bamboo nib, as women in her village have done for generations.",
    descriptionHi: "प्राकृतिक रंगों में हाथ से रंगा दीवार पर टांगने वाला मधुबनी चित्र।",
    tags: ["wall art", "folk art", "natural colours"],
    materials: ["handmade paper", "natural pigments"],
    status: "draft",
    imageUrl: img("photo-1578662996442-48f60103fc96"),
    createdAt: day(8),
  },
];

export const demoProducts: Product[] = seeds.map((p, i) => ({
  ownerId: DEMO_UID,
  stock: [4, 2, 6, 3, 1, 5, 8, 2][i % 8],
  status: "published",
  storyLanguage: "en-IN",
  materials: [],
  updatedAt: p.createdAt,
  ...p,
}));
