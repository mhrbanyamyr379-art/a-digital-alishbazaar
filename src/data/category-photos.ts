import cars from "@/assets/categories/cars.webp.asset.json";
import property from "@/assets/categories/property.webp.asset.json";
import jobs from "@/assets/categories/jobs.webp.asset.json";
import electronics from "@/assets/categories/electronics.webp.asset.json";
import mobiles from "@/assets/categories/mobiles.webp.asset.json";
import services from "@/assets/categories/services.webp.asset.json";
import fashion from "@/assets/categories/fashion.webp.asset.json";
import home from "@/assets/categories/home.webp.asset.json";
import business from "@/assets/categories/business.webp.asset.json";
import education from "@/assets/categories/education.webp.asset.json";
import agriculture from "@/assets/categories/agriculture.webp.asset.json";
import animals from "@/assets/categories/animals.webp.asset.json";
import others from "@/assets/categories/others.webp.asset.json";
import baby from "@/assets/categories/baby.webp.asset.json";
import sports from "@/assets/categories/sports.webp.asset.json";

/** Static Home category photography; taxonomy remains in categories.ts. */
export const CATEGORY_PHOTOS: Record<string, string> = {
  cars: cars.url,
  property: property.url,
  jobs: jobs.url,
  electronics: electronics.url,
  mobiles: mobiles.url,
  services: services.url,
  fashion: fashion.url,
  home: home.url,
  business: business.url,
  education: education.url,
  agriculture: agriculture.url,
  animals: animals.url,
  others: others.url,
  baby: baby.url,
  sports: sports.url,
};
