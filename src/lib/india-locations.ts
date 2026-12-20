export const INDIAN_CITIES_BY_STATE: Record<string, string[]> = {
  "Andhra Pradesh": [
    "Anantapur",
    "Guntur",
    "Kakinada",
    "Kurnool",
    "Nellore",
    "Rajahmundry",
    "Tirupati",
    "Vijayawada",
    "Visakhapatnam",
  ],
  "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Pasighat", "Tawang"],
  Assam: ["Dibrugarh", "Guwahati", "Jorhat", "Silchar", "Tezpur", "Tinsukia"],
  Bihar: ["Bhagalpur", "Darbhanga", "Gaya", "Muzaffarpur", "Patna", "Purnia"],
  Chhattisgarh: ["Bhilai", "Bilaspur", "Durg", "Korba", "Raipur"],
  Goa: ["Mapusa", "Margao", "Panaji", "Vasco da Gama"],
  Gujarat: [
    "Ahmedabad",
    "Anand",
    "Bhavnagar",
    "Gandhinagar",
    "Jamnagar",
    "Junagadh",
    "Rajkot",
    "Surat",
    "Vadodara",
    "Vapi",
  ],
  Haryana: [
    "Ambala",
    "Faridabad",
    "Gurugram",
    "Hisar",
    "Karnal",
    "Panipat",
    "Panchkula",
    "Rohtak",
    "Sonipat",
  ],
  "Himachal Pradesh": [
    "Dharamshala",
    "Kullu",
    "Mandi",
    "Shimla",
    "Solan",
  ],
  Jharkhand: ["Bokaro", "Deoghar", "Dhanbad", "Jamshedpur", "Ranchi"],
  Karnataka: [
    "Belagavi",
    "Bengaluru",
    "Davanagere",
    "Dharwad",
    "Hubballi",
    "Kalaburagi",
    "Mangaluru",
    "Mysuru",
    "Shivamogga",
    "Tumakuru",
    "Udupi",
  ],
  Kerala: [
    "Alappuzha",
    "Kannur",
    "Kochi",
    "Kollam",
    "Kottayam",
    "Kozhikode",
    "Palakkad",
    "Thiruvananthapuram",
    "Thrissur",
  ],
  "Madhya Pradesh": [
    "Bhopal",
    "Gwalior",
    "Indore",
    "Jabalpur",
    "Rewa",
    "Sagar",
    "Ujjain",
  ],
  Maharashtra: [
    "Amravati",
    "Chhatrapati Sambhajinagar",
    "Jalgaon",
    "Kolhapur",
    "Mumbai",
    "Nagpur",
    "Nanded",
    "Nashik",
    "Navi Mumbai",
    "Pune",
    "Sangli",
    "Solapur",
    "Thane",
  ],
  Manipur: ["Imphal", "Thoubal"],
  Meghalaya: ["Shillong", "Tura"],
  Mizoram: ["Aizawl"],
  Nagaland: ["Dimapur", "Kohima"],
  Odisha: ["Bhubaneswar", "Berhampur", "Cuttack", "Rourkela", "Sambalpur"],
  Punjab: [
    "Amritsar",
    "Bathinda",
    "Jalandhar",
    "Ludhiana",
    "Mohali",
    "Patiala",
  ],
  Rajasthan: [
    "Ajmer",
    "Alwar",
    "Bikaner",
    "Jaipur",
    "Jodhpur",
    "Kota",
    "Udaipur",
  ],
  Sikkim: ["Gangtok", "Namchi"],
  "Tamil Nadu": [
    "Chennai",
    "Coimbatore",
    "Erode",
    "Madurai",
    "Salem",
    "Thanjavur",
    "Thoothukudi",
    "Tiruchirappalli",
    "Tirunelveli",
    "Tiruppur",
    "Vellore",
  ],
  Telangana: ["Hyderabad", "Karimnagar", "Khammam", "Nizamabad", "Warangal"],
  Tripura: ["Agartala"],
  "Uttar Pradesh": [
    "Agra",
    "Aligarh",
    "Bareilly",
    "Ghaziabad",
    "Gorakhpur",
    "Kanpur",
    "Lucknow",
    "Mathura",
    "Meerut",
    "Moradabad",
    "Noida",
    "Prayagraj",
    "Varanasi",
  ],
  Uttarakhand: [
    "Dehradun",
    "Haldwani",
    "Haridwar",
    "Nainital",
    "Rishikesh",
    "Roorkee",
  ],
  "West Bengal": [
    "Asansol",
    "Darjeeling",
    "Durgapur",
    "Howrah",
    "Kharagpur",
    "Kolkata",
    "Siliguri",
  ],
  "Andaman and Nicobar Islands": ["Port Blair"],
  Chandigarh: ["Chandigarh"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Daman", "Silvassa"],
  Delhi: ["Delhi", "Delhi NCR", "New Delhi"],
  "Jammu and Kashmir": ["Jammu", "Srinagar"],
  Ladakh: ["Kargil", "Leh"],
  Lakshadweep: ["Kavaratti"],
  Puducherry: ["Karaikal", "Puducherry"],
};

export const INDIAN_STATES = Object.keys(INDIAN_CITIES_BY_STATE);

function normalizeLocationPart(value: string): string {
  return value.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

export function getIndianCitiesForState(state: string): string[] {
  return INDIAN_CITIES_BY_STATE[state] ?? [];
}

export function getIndianStateForCity(city: string): string | undefined {
  const normalizedCity = normalizeLocationPart(city);
  return INDIAN_STATES.find((state) =>
    INDIAN_CITIES_BY_STATE[state].some(
      (candidate) => normalizeLocationPart(candidate) === normalizedCity
    )
  );
}

export function resolveIndianLocation(
  city: string,
  state: string
): { city: string; state: string } | undefined {
  const normalizedCity = normalizeLocationPart(city);
  const normalizedState = normalizeLocationPart(state);
  const matchedState = INDIAN_STATES.find(
    (candidate) => normalizeLocationPart(candidate) === normalizedState
  );
  if (!matchedState) return undefined;
  const matchedCity = INDIAN_CITIES_BY_STATE[matchedState].find(
    (candidate) => normalizeLocationPart(candidate) === normalizedCity
  );
  return matchedCity ? { city: matchedCity, state: matchedState } : undefined;
}

export function parseIndianLocationLabel(
  value: string
): { city: string; state: string } | undefined {
  const separatorIndex = value.lastIndexOf(",");
  if (separatorIndex < 0) return undefined;
  return resolveIndianLocation(
    value.slice(0, separatorIndex),
    value.slice(separatorIndex + 1)
  );
}

export function formatIndianLocation(city: string, state: string): string {
  const location = resolveIndianLocation(city, state);
  return location ? `${location.city}, ${location.state}` : "";
}

export function isValidInstructorLocation(city: string, state: string): boolean {
  return city.trim().toLocaleLowerCase() === "online"
    ? state.trim() === ""
    : Boolean(resolveIndianLocation(city, state));
}
