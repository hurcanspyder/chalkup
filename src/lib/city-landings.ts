export interface CityLandingConfig {
  slug: string;
  name: string;
  state?: string;
  cityNames: string[];
  title: string;
  description: string;
  introduction: string;
}

export const CITY_LANDINGS: CityLandingConfig[] = [
  {
    slug: "shimla",
    name: "Shimla",
    state: "Himachal Pradesh",
    cityNames: ["Shimla"],
    title: "Home Tutors and Teachers in Shimla | ChalkUp",
    description:
      "Looking for a home tutor in Shimla? Review ChalkUp teacher profiles by their listed subjects, location, and teaching format, then confirm service areas directly.",
    introduction:
      "Use this Shimla tutor page to check current educator profiles, compare the subjects and teaching formats they list, and contact a teacher to confirm neighbourhood coverage and availability.",
  },
  {
    slug: "delhi",
    name: "Delhi",
    state: "Delhi",
    cityNames: ["Delhi", "New Delhi", "Delhi NCR"],
    title: "Private Tutors and Teachers in Delhi | ChalkUp",
    description:
      "Search ChalkUp's Delhi tutor profiles by listed subject and teaching format. Review each educator's location and confirm neighbourhood, schedule, and availability directly.",
    introduction:
      "Explore teacher profiles associated with Delhi and compare their listed subjects, locations, and lesson formats. Contact educators to check whether their service area and schedule suit you.",
  },
  {
    slug: "chandigarh",
    name: "Chandigarh",
    state: "Chandigarh",
    cityNames: ["Chandigarh"],
    title: "Find Tutors and Teachers in Chandigarh | ChalkUp",
    description:
      "Explore teacher profiles for Chandigarh on ChalkUp. Compare the subjects, teaching formats, and locations educators list, and confirm local lesson details with them.",
    introduction:
      "Find out which active ChalkUp educators list Chandigarh as a teaching location. Compare their profile details and ask about lesson venues, service areas, and availability.",
  },
  {
    slug: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    cityNames: ["Mumbai"],
    title: "Private Tuition and Tutors in Mumbai | ChalkUp",
    description:
      "Looking for private tuition in Mumbai? Check ChalkUp profiles for listed subjects, teaching modes, and locations, then contact teachers to confirm local availability.",
    introduction:
      "Browse the current ChalkUp teacher profiles associated with Mumbai. Review the subjects and lesson formats each educator lists, then discuss your preferred area and schedule directly.",
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    cityNames: ["Bengaluru", "Bangalore"],
    title: "Online and Home Tutors in Bengaluru | ChalkUp",
    description:
      "Compare Bengaluru tutor profiles on ChalkUp by subject, listed location, and teaching format. Check whether an educator offers online or in-person lessons and confirm availability.",
    introduction:
      "Explore active educator profiles associated with Bengaluru. Compare listed subjects and teaching preferences, and contact a teacher to confirm whether online or local lessons are available.",
  },
  {
    slug: "jaipur",
    name: "Jaipur",
    state: "Rajasthan",
    cityNames: ["Jaipur"],
    title: "Home Tutors and Teachers in Jaipur | ChalkUp",
    description:
      "Find out which ChalkUp teachers list Jaipur as a location. Compare their subjects, teaching formats, and profile details, and confirm the lesson area and schedule directly.",
    introduction:
      "Use this Jaipur page to review current ChalkUp tutor profiles, compare the subjects and lesson formats they list, and ask educators about service areas and availability.",
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    cityNames: ["Hyderabad"],
    title: "Online and Local Tutors in Hyderabad | ChalkUp",
    description:
      "Explore Hyderabad tutor profiles on ChalkUp. Compare listed subjects, teaching formats, and locations, then contact educators to confirm online or in-person availability.",
    introduction:
      "Browse active teacher profiles associated with Hyderabad and compare their listed subjects and teaching formats. Ask each educator to confirm location, schedule, and availability.",
  },
];

export function slugifyCityName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeCityName(name: string): string {
  return name.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

export function getCityLandingConfig(slug: string): CityLandingConfig | undefined {
  return CITY_LANDINGS.find((city) => city.slug === slug);
}

export function getCityLandingConfigForSlug(slug: string): CityLandingConfig | undefined {
  return CITY_LANDINGS.find(
    (city) =>
      city.slug === slug ||
      city.cityNames.some((cityName) => slugifyCityName(cityName) === slug)
  );
}

export function getCityLandingConfigForName(name: string): CityLandingConfig | undefined {
  const normalized = normalizeCityName(name);
  return CITY_LANDINGS.find((city) =>
    city.cityNames.some((cityName) => normalizeCityName(cityName) === normalized)
  );
}

export function cityNameFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function createCityLandingConfig(
  slug: string,
  name: string,
  state?: string
): CityLandingConfig {
  return {
    slug,
    name,
    ...(state ? { state } : {}),
    cityNames: [name],
    title: `Tutors and Teachers in ${name} | ChalkUp`,
    description:
      `Explore ChalkUp educator profiles for ${name}. Compare listed subjects, teaching formats, and locations, then contact a teacher to confirm lesson areas and availability.`,
    introduction:
      `Review active ChalkUp tutor profiles associated with ${name}. Compare each educator's listed subjects and teaching format, and confirm service areas and schedules directly.`,
  };
}
