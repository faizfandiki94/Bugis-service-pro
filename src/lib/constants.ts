import type { SkillCategory, SideJobCategory } from "@/types";

export const OUTLET_ID = process.env.NEXT_PUBLIC_OUTLET_ID || "bugis-junction";

export const DEFAULT_SKILL_CATEGORIES: SkillCategory[] = [
  {
    skillCategoryId: "cashier",
    name: "Cashier",
    description: "Ability to handle POS, payment, bills, and cashier flow",
    order: 1,
    active: true
  },
  {
    skillCategoryId: "greeting_guests",
    name: "Greeting Guests",
    description: "Warm arrival, seating language, and first impression quality",
    order: 2,
    active: true
  },
  {
    skillCategoryId: "tray_carrying",
    name: "Tray Carrying",
    description: "Confident tray handling and safe table delivery",
    order: 3,
    active: true
  },
  {
    skillCategoryId: "order_taking",
    name: "Order Taking",
    description: "Accurate orders, modifiers, timing, and confirmation",
    order: 4,
    active: true
  },
  {
    skillCategoryId: "cleanliness_service_area",
    name: "Cleanliness Service Area",
    description: "Floor awareness, reset rhythm, and side station cleanliness",
    order: 5,
    active: true
  },
  {
    skillCategoryId: "upselling",
    name: "Upselling",
    description: "Suggestive selling that feels natural and guest-led",
    order: 6,
    active: true
  },
  {
    skillCategoryId: "product_knowledge",
    name: "Product Knowledge",
    description: "Menu, ingredients, allergens, and promotion knowledge",
    order: 7,
    active: true
  },
  {
    skillCategoryId: "service_mindset",
    name: "Service Mindset",
    description: "Hospitality, ownership, and guest recovery instincts",
    order: 8,
    active: true
  },
  {
    skillCategoryId: "efficiency",
    name: "Efficiency",
    description: "Speed, prioritization, and smooth peak-hour movement",
    order: 9,
    active: true
  }
];

export const DEFAULT_SIDE_JOBS: SideJobCategory[] = [
  "Cashier",
  "Bill Presenter",
  "Runner Support",
  "Greeting Guests",
  "Beverage Station Refill",
  "Table Setup",
  "Takeaway Packing",
  "Restock Side Station",
  "Hostess Support",
  "Closing Duties",
  "Bar Support",
  "Busser"
].map((name, index) => ({
  sideJobId: name.toLowerCase().replaceAll(" ", "_"),
  name,
  description: `${name} responsibility`,
  active: true,
  order: index + 1
}));

export const DEMO_PASSWORD = "1234";
