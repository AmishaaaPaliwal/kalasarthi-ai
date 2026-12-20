import type { Product } from "./types";

/** Sample listings shown when no database is configured, so the app runs out of the box. */
export const demoProducts: Product[] = [
  {
    id: "demo-blue-pottery-vase",
    name: "Jaipur Blue Pottery Vase",
    artisanName: "Meera Prajapat",
    craft: "Blue Pottery",
    region: "Jaipur, Rajasthan",
    price: 1450,
    description:
      "A hand-painted vase in cobalt blue and white, made from quartz-based dough rather than clay and finished with a glassy glaze.",
    story:
      "Meera learned blue pottery from her mother and paints every floral border freehand. Each piece is fired at a low temperature, which gives the glaze its soft shine.",
    descriptionHi:
      "कोबाल्ट नीले और सफ़ेद रंग में हाथ से रंगा गया फूलदान, जो मिट्टी के बजाय क्वार्ट्ज़ के आटे से बना है।",
    tags: ["home decor", "hand-painted", "gift"],
    imageUrl: "/demo/blue-pottery.svg",
    createdAt: Date.UTC(2026, 11, 1),
  },
  {
    id: "demo-madhubani-painting",
    name: "Madhubani Fish Painting",
    artisanName: "Sunita Jha",
    craft: "Madhubani Painting",
    region: "Madhubani, Bihar",
    price: 2200,
    description:
      "Natural-pigment painting on handmade paper showing a pair of fish, a traditional symbol of good fortune.",
    story:
      "Sunita grinds her own colours from turmeric, indigo and lamp soot, and draws with a bamboo nib, as women in her village have done for generations.",
    descriptionHi:
      "हाथ से बने कागज़ पर प्राकृतिक रंगों से बनी मछलियों की जोड़ी, जो सौभाग्य का प्रतीक है।",
    tags: ["wall art", "folk art", "natural colours"],
    imageUrl: "/demo/madhubani.svg",
    createdAt: Date.UTC(2026, 11, 2),
  },
  {
    id: "demo-channapatna-toys",
    name: "Channapatna Wooden Spinning Tops",
    artisanName: "Ravi Kumar",
    craft: "Channapatna Toys",
    region: "Channapatna, Karnataka",
    price: 650,
    description:
      "A set of three lathe-turned spinning tops in ivory wood, coloured with vegetable dyes and lacquer. Safe for children.",
    story:
      "Ravi's workshop has turned toys on the same lathe for forty years. The colours come from lac mixed with natural dyes, so there are no harmful paints.",
    descriptionHi:
      "आइवरी लकड़ी से बने तीन लट्टुओं का सेट, सब्ज़ी के रंगों और लाख से रंगा हुआ। बच्चों के लिए सुरक्षित।",
    tags: ["toys", "eco-friendly", "kids"],
    imageUrl: "/demo/channapatna.svg",
    createdAt: Date.UTC(2026, 11, 3),
  },
];
