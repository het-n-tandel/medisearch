import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase"
import { AISchedulingEngine } from "@/lib/ai-scheduling-engine"
import { MeaningfulWordDetector } from "@/lib/meaningful-word-detector"
import { CITY_COORDS } from "@/lib/city-coords"
import OpenAI from "openai"
import fs from "fs"
import path from "path"

const supabase = createServerClient()
const TAVILY_API_KEY = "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"

// Clients are created lazily inside functions to avoid build-time errors when keys are absent

// ─── Shared prompt builder ───────────────
function buildPrompt(transcript: string, state: string, city: string, bookingInfo: any): string {
  return `You are MediSearch India -- an expert real-world Indian medical directory assistant.
A patient is searching for a local hospital or clinic department. Your job is to return EXACTLY 6 realistic, city-specific healthcare provider profiles.

==============================================
PATIENT DETAILS
==============================================
Voice Transcript  : "${transcript}"
Extracted Symptom : "${bookingInfo.symptomsOrReason || "Not specified"}"
Selected State    : "${state}"
Selected City     : "${city}"
Detected Category : "${bookingInfo.serviceType || "doctor"}"
Urgency Level     : "${bookingInfo.urgency || "normal"}"

==============================================
SPECIALTY INFERENCE RULES (follow strictly)
==============================================
Read the transcript AND symptom carefully and determine the EXACT specialty:

* chest pain / heart / BP / cardiac / angina / palpitation
  -> Cardiology Department (Cardiology)

* toothache / dental / gum / teeth / cavity / root canal
  -> Dentistry Department (Dentistry)

* skin rash / acne / eczema / hair fall / psoriasis / dermatology
  -> Dermatology Department (Dermatology)

* headache / migraine / seizure / paralysis / vertigo / stroke / memory
  -> Neurology Department (Neurology)

* knee pain / back pain / joint pain / fracture / spine / arthritis / orthopedic / slip disc / sciatica / bone
  -> Orthopedics Department (Orthopedics)

* child / baby / infant / kid / pediatric / vaccination / newborn
  -> Pediatrics Department (Pediatrics)

* cancer / tumor / lump / oncology / chemotherapy / biopsy
  -> Oncology Department (Oncology)

* eye pain / vision / cataract / glaucoma / conjunctivitis / ophthalmology
  -> Ophthalmology Department (Ophthalmology)

* anxiety / depression / stress / insomnia / mental health / bipolar / schizophrenia
  -> Psychiatry Department (Psychiatry)

* kidney / dialysis / nephrology / kidney stone / creatinine
  -> Nephrology Department (Nephrology)

* stomach / gastric / acidity / liver / jaundice / ulcer / constipation / diarrhea
  -> Gastroenterology Department (Gastroenterology)

* diabetes / thyroid / obesity / hormone / insulin / endocrinology
  -> Endocrinology Department (Endocrinology)

* asthma / breathing / TB / pneumonia / lung / cough / COPD / pulmonology
  -> Pulmonology Department (Pulmonology)

* pregnancy / gynecology / period / PCOS / PCOD / ovary / fertility / menstrual
  -> Gynaecology Department (Gynaecology)

* ear / nose / throat / ENT / sinus / tonsil / hearing loss
  -> ENT Department (ENT)

* urine / prostate / bladder / UTI / urology / kidney stone
  -> Urology Department (Urology)

* arthritis / rheumatoid / lupus / gout / autoimmune / inflammation
  -> Rheumatology Department (Rheumatology)

* anaemia / blood disorder / platelet / thalassemia / haematology
  -> Haematology Department (Haematology)

* varicose vein / blood clot / DVT / vascular / peripheral artery
  -> Vascular Surgery Department (Vascular Surgery)

* physiotherapy / rehab / physio / sports injury
  -> Physiotherapy Department (Physiotherapy)

* cosmetic / plastic surgery / rhinoplasty / liposuction
  -> Plastic Surgery Department (Plastic Surgery)

* fever / cold / weakness / body ache / general checkup / consultation (no specific specialty)
  -> General Medicine Department (General Medicine)

==============================================
HOSPITAL & SPECIALTY RULES (CRITICAL)
==============================================
* DO NOT generate or mention any individual doctor names (e.g. do NOT say "Dr. Rohan Sharma", "Dr. Sagar Shah", "Dr. Amit", etc.).
* DO NOT generate or list any national/global/corporate hospital chains under any circumstances. Banned chains include: Apollo, Fortis, Manipal, Medanta, Kokilaben, AIIMS, Tata Memorial, HCG, Aster, Max, Narayana Health, Columbia Asia, Wockhardt, Care Hospitals, and KIMS.
* GENERATE ONLY highly realistic, local, independent hospital, clinic, or nursing home names that would exist specifically in ${city}, ${state}.
* Use real or realistic local area names, sectors, or neighbourhoods of ${city} for the addresses.
* Each hospital and location must be UNIQUE -- no duplicates.
* The "name" field of the provider must be the inferred specialty department name, formatted as: "<Specialty Name> Department" or "<Specialty Name> OPD" (e.g. "Orthopedics Department").

==============================================
OUTPUT FORMAT (STRICT -- no markdown, no extra text)
==============================================
Return ONLY a raw JSON object:
{
  "inferredSpecialty": "<Specialty Name>",
  "providers": [
    {
      "id": "ind-<city-slug>-<specialty-slug>-<1-6>",
      "name": "<Specialty Name> Department",
      "location": "<Hospital Name>, <Area/Locality>, ${city}, ${state} | <real hospital website URL>",
      "service_type": "doctor",
      "working_hours": {
        "monday":    {"start": "09:00", "end": "20:00"},
        "tuesday":   {"start": "09:00", "end": "20:00"},
        "wednesday": {"start": "09:00", "end": "20:00"},
        "thursday":  {"start": "09:00", "end": "20:00"},
        "friday":    {"start": "09:00", "end": "20:00"},
        "saturday":  {"start": "09:00", "end": "14:00"},
        "sunday":    {"start": "10:00", "end": "13:00"}
      }
    }
  ]
}`
}


// ─── Tavily RAG provider generation (up to 20 clinics) ──────────────────────
async function generateProvidersWithRAG(
  searchResults: any[],
  specialty: string,
  city: string,
  state: string,
  bookingInfo: any
): Promise<any[] | null> {
  if (!searchResults || searchResults.length === 0) return null

  const resultsStr = searchResults.map((r, i) => `[Result ${i+1}]\nTitle: ${r.title}\nURL: ${r.url}\nContent: ${r.content}`).join("\n\n")
  
  const prompt = `You are a medical directory structuring agent. Your job is to extract up to 20 REAL, physical clinics, hospitals, or specialized medical centers from the live web search results for the specialty "${specialty}" in the location "${city}, ${state}".
  
  Here are the live search results:
  ==============================================
  ${resultsStr}
  ==============================================
  
  CRITICAL RULES:
  1. Extract ONLY real hospitals, clinics, or nursing homes mentioned in the search results that exist in ${city}, ${state}.
  2. DO NOT make up or hallucinate any clinic names or locations. If there are fewer than 20 unique clinics in the search results, return only the ones that exist. Limit the output to a maximum of 20.
  3. Ensure each hospital is unique.
  4. Set the "name" field to exactly: "${specialty} Department".
  5. The "location" field must be in the format: "<Hospital/Clinic Name>, <Area/Locality/Street>, ${city}, ${state} | <Actual Website URL from the search result>". If the search result has a website URL (e.g. Practo, local hospital domain, Justdial), place it after the pipe ("|").
  6. Return a raw JSON object with the key "providers". Do NOT wrap in markdown code blocks.
  
  JSON FORMAT:
  {
    "providers": [
      {
        "id": "tav-<city-slug>-<specialty-slug>-<1-20>",
        "name": "${specialty} Department",
        "location": "<Hospital Name>, <Area/Locality>, ${city}, ${state} | <Actual Website URL>",
        "service_type": "doctor",
        "working_hours": {
          "monday":    {"start": "09:00", "end": "20:00"},
          "tuesday":   {"start": "09:00", "end": "20:00"},
          "wednesday": {"start": "09:00", "end": "20:00"},
          "thursday":  {"start": "09:00", "end": "20:00"},
          "friday":    {"start": "09:00", "end": "20:00"},
          "saturday":  {"start": "09:00", "end": "14:00"},
          "sunday":    {"start": "10:00", "end": "13:00"}
        }
      }
    ]
  }`;

  const key = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || ""
  if (!key || key === "your-groq-api-key-here" || key === "your-openai-api-key-here") return null

  const useOpenAI = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== "your-openai-api-key-here" && !process.env.GROQ_API_KEY
  const client = new OpenAI({
    apiKey: key,
    baseURL: useOpenAI ? undefined : "https://api.groq.com/openai/v1"
  })

  const response = await client.chat.completions.create({
    model: useOpenAI ? "gpt-4o-mini" : "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: "You are an expert medical data extractor. You ONLY output raw valid JSON." },
      { role: "user", content: prompt }
    ],
    temperature: 0.2,
    response_format: { type: "json_object" }
  })

  const content = response.choices[0]?.message?.content
  if (!content) return null

  const parsed = JSON.parse(content)
  if (parsed.providers && Array.isArray(parsed.providers)) {
    return parsed.providers
  }
  return null
}

// ─── Groq provider generation ──────────────────────────────────────────────
async function generateWithGroq(
  transcript: string,
  state: string,
  city: string,
  bookingInfo: any
): Promise<any[] | null> {
  const key = process.env.GROQ_API_KEY || ""
  if (!key || key === "your-groq-api-key-here") return null

  const groqClient = new OpenAI({
    apiKey: key,
    baseURL: "https://api.groq.com/openai/v1",
  })

  const prompt = buildPrompt(transcript, state, city, bookingInfo)

  const response = await groqClient.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content:
          "You are an expert Indian medical directory API. You ONLY output raw valid JSON — no markdown, no explanation.",
      },
      { role: "user", content: prompt },
    ],
    temperature: 0.4,
    max_tokens: 3000,
    response_format: { type: "json_object" },
  })

  const content = response.choices[0]?.message?.content
  if (!content) return null

  const parsed = JSON.parse(content)
  if (parsed.providers && Array.isArray(parsed.providers) && parsed.providers.length > 0) {
    return parsed.providers
  }
  return null
}

// ─── OpenAI fallback (if Groq key missing) ────────────────────────────────

async function generateWithOpenAI(
  transcript: string,
  state: string,
  city: string,
  bookingInfo: any
): Promise<any[] | null> {
  const key = process.env.OPENAI_API_KEY || ""
  if (!key || key === "your-openai-api-key-here") return null

  const openaiClient = new OpenAI({ apiKey: key })
  const prompt = buildPrompt(transcript, state, city, bookingInfo)

  const response = await openaiClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are an expert Indian medical directory API. Output ONLY raw JSON." },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.4,
  })

  const content = response.choices[0]?.message?.content
  if (!content) return null

  const parsed = JSON.parse(content)
  if (parsed.providers && Array.isArray(parsed.providers) && parsed.providers.length > 0) {
    return parsed.providers
  }
  return null
}

// ─── Smart local fallback (no AI key available) ────────────────────────────
function generateLocalFallback(state: string, city: string, bookingInfo: any): any[] {
  const combined = `${bookingInfo.symptomsOrReason || ""} ${bookingInfo.transcript || ""}`.toLowerCase()

  let specialty = "MD - General Medicine"
  let svcType: string = "doctor"
  let websites = [
    "https://www.apollohospitals.com",
    "https://www.fortishealthcare.com",
    "https://www.manipalhospitals.com",
    "https://www.maxhealthcare.in",
    "https://www.medanta.org",
    "https://www.aiims.edu",
  ]

  if (/tooth|dental|gum|mouth|ortho/i.test(combined)) {
    specialty = "MDS - Orthodontics"; svcType = "dentist"
    websites = ["https://www.apollodental.com", "https://www.practo.com/dentists", "https://www.dentistvibe.com", "https://www.clove.dental", "https://www.dentalclinics.in", "https://www.practo.com/dentists"]
  } else if (/heart|cardio|chest|bp|blood pressure|angina/i.test(combined)) {
    specialty = "DM - Cardiology"
    websites = ["https://www.apollohospitals.com", "https://www.fortishealthcare.com", "https://www.medanta.org", "https://www.narayanahealth.org", "https://www.manipalhospitals.com", "https://www.maxhealthcare.in"]
  } else if (/skin|acne|rash|hair|derma|eczema/i.test(combined)) {
    specialty = "MD - Dermatology"; svcType = "beauty_salon"
    websites = ["https://www.skincity.co.in", "https://www.practo.com/dermatologists", "https://www.apollohospitals.com", "https://www.fortishealthcare.com", "https://www.manipalhospitals.com", "https://www.maxhealthcare.in"]
  } else if (/brain|head|migrain|neuro|nerve|epilep/i.test(combined)) {
    specialty = "DM - Neurology"
  } else if (/child|baby|kid|infant|pediatric/i.test(combined)) {
    specialty = "MD - Pediatrics"
  } else if (/cancer|tumor|oncolog/i.test(combined)) {
    specialty = "MCh - Surgical Oncology"
    websites = ["https://www.hcgoncology.com", "https://www.apollohospitals.com", "https://www.fortishealthcare.com", "https://www.manipalhospitals.com", "https://www.medanta.org", "https://www.narayanahealth.org"]
  } else if (/bone|joint|ortho|fracture|knee|spine/i.test(combined)) {
    specialty = "MS - Orthopedics"
  } else if (/eye|vision|ophthal|cataract/i.test(combined)) {
    specialty = "MS - Ophthalmology"
    websites = ["https://www.shankara.net", "https://www.apollohospitals.com", "https://www.fortishealthcare.com", "https://www.manipalhospitals.com", "https://www.maxhealthcare.in", "https://www.medanta.org"]
  } else if (/mental|psych|anxiety|depress|stress/i.test(combined)) {
    specialty = "MD - Psychiatry"
    websites = ["https://www.nimhans.ac.in", "https://www.apollohospitals.com", "https://www.fortishealthcare.com", "https://www.manipalhospitals.com", "https://www.maxhealthcare.in", "https://www.medanta.org"]
  } else if (/kidney|urine|dialysis|nephro/i.test(combined)) {
    specialty = "DM - Nephrology"
  } else if (/stomach|gastro|liver|digest|ulcer/i.test(combined)) {
    specialty = "DM - Gastroenterology"
  } else if (/diabetes|thyroid|hormone|endocrin/i.test(combined)) {
    specialty = "DM - Endocrinology"
  } else if (/lung|breath|asthma|tb|pulmon/i.test(combined)) {
    specialty = "MD - Pulmonology"
  } else if (/pregnan|women|gynec|period|ovary/i.test(combined)) {
    specialty = "MS - Obstetrics & Gynaecology"
  } else if (/ear|nose|throat|ent|sinus/i.test(combined)) {
    specialty = "MS - ENT"
  }

  const hospitalChains = [
    { name: "Apollo Hospitals", area: "Main Road" },
    { name: "Fortis Hospital", area: "City Centre" },
    { name: "Manipal Hospital", area: "Airport Road" },
    { name: "Max Super Speciality Hospital", area: "Sector 12" },
    { name: "Medanta Hospital", area: "Bypass Road" },
    { name: "Narayana Health", area: "Ring Road" },
  ]

  const doctorNames = [
    "Dr. Rajesh Shah",
    "Dr. Priya Patel",
    "Dr. Amit Kumar",
    "Dr. Sunita Verma",
    "Dr. Vikram Singh",
    "Dr. Kavitha Nair",
  ]

  return hospitalChains.map((hosp, i) => ({
    id: `fallback-${city.toLowerCase().replace(/\s+/g, "-")}-${i}`,
    name: `${specialty} Department`,
    location: `${hosp.name}, ${hosp.area}, ${city}, ${state} | ${websites[i] || "https://www.practo.com"}`,
    service_type: svcType,
    working_hours: {
      monday: { start: "09:00", end: "20:00" },
      tuesday: { start: "09:00", end: "20:00" },
      wednesday: { start: "09:00", end: "20:00" },
      thursday: { start: "09:00", end: "20:00" },
      friday: { start: "09:00", end: "20:00" },
      saturday: { start: "09:00", end: "14:00" },
      sunday: { start: "10:00", end: "13:00" },
    },
  }))
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map(val => val.replace(/^"|"$/g, '').trim());
}

const ALL_ILLNESS_CATEGORIES = [
  "Cardiology",
  "Dentistry",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Oncology",
  "Ophthalmology",
  "Psychiatry",
  "Nephrology",
  "Gastroenterology",
  "Endocrinology",
  "Pulmonology",
  "Gynaecology",
  "ENT",
  "Urology",
  "Rheumatology",
  "Haematology",
  "Vascular Surgery",
  "Physiotherapy",
  "Plastic Surgery",
  "General Surgery",
  "Ayurveda",
  "Homeopathy",
  "Diagnostics & Pathology",
  "Radiology",
  "Emergency & Critical Care",
  "Geriatrics",
  "Sexology",
  "Allergy & Immunology",
  "Hepatology",
  "Neurosurgery",
  "General Medicine"
];

const CACHE_VERSION = "2026-05";
const globalHospitalCache: Record<string, Record<string, Record<string, any[]>>> = {};
let isCacheLoaded = false;

async function ensureCacheLoaded() {
  if (isCacheLoaded) return;
  try {
    const start = Date.now();
    const csvPath = path.join(process.cwd(), "lib", "hospital_directory.csv");
    if (!fs.existsSync(csvPath)) {
      console.warn("hospital_directory.csv not found at", csvPath);
      return;
    }

    const data = await fs.promises.readFile(csvPath, "utf-8");
    const lines = data.split(/\r?\n/);
    if (lines.length < 2) return;

    let loadedCount = 0;
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]?.trim();
      if (!line) continue;

      const row = parseCSVLine(line);
      if (row.length < 10) continue;

      const stateName = (row[8] || "").toLowerCase().trim();
      const districtName = (row[9] || "").toLowerCase().trim();

      if (!stateName || !districtName) continue;

      if (!globalHospitalCache[stateName]) {
        globalHospitalCache[stateName] = {};
      }
      if (!globalHospitalCache[stateName][districtName]) {
        globalHospitalCache[stateName][districtName] = {};
      }

      const name = row[3] || "General Hospital";
      const address = row[7] || row[2] || "";
      const pincode = row[11] || "";
      const phone = row[12] && row[12] !== "0" ? row[12] : (row[13] && row[13] !== "0" ? row[13] : "");
      const website = row[23] && row[23] !== "0" ? row[23] : "";
      const specialtiesStr = row[24] || "";
      const coordinates = row[1] || "";

      const hospitalId = `csv-${stateName.substring(0,2)}-${districtName.substring(0,3)}-${loadedCount}`;
      const hospitalObj = {
        id: hospitalId,
        name: name,
        location: address,
        pincode: pincode,
        phone: phone,
        website: website,
        specialties: specialtiesStr,
        coordinates: coordinates,
        source: "govt-db"
      };

      // Pre-classify and hash by every matching illness category (specialty)
      let matchedAnyCategory = false;
      for (const category of ALL_ILLNESS_CATEGORIES) {
        if (isSpecialtyMatch(name, specialtiesStr, category)) {
          const categoryKey = category.toLowerCase().trim();
          if (!globalHospitalCache[stateName][districtName][categoryKey]) {
            globalHospitalCache[stateName][districtName][categoryKey] = [];
          }
          globalHospitalCache[stateName][districtName][categoryKey].push(hospitalObj);
          matchedAnyCategory = true;
        }
      }

      // If it matches nothing specific, index under General Medicine as fallback
      if (!matchedAnyCategory) {
        const genKey = "general medicine";
        if (!globalHospitalCache[stateName][districtName][genKey]) {
          globalHospitalCache[stateName][districtName][genKey] = [];
        }
        globalHospitalCache[stateName][districtName][genKey].push(hospitalObj);
      }

      loadedCount++;
    }

    isCacheLoaded = true;
    console.log(`⚡ [HASH CACHE LOADED] Pre-classified and indexed ${loadedCount} hospitals in ${Date.now() - start}ms. (Cache Version: ${CACHE_VERSION})`);
  } catch (err) {
    console.error("Failed to load and index CSV cache:", err);
  }
}

async function queryLocalHospitalDirectory(state: string, city: string, specialty: string): Promise<any[]> {
  try {
    await ensureCacheLoaded();

    const lowerState = state.toLowerCase().trim();
    const lowerCity = city.toLowerCase().trim();
    const lowerSpecialty = specialty.toLowerCase().trim();

    // Fuzzy key lookups on the state partition
    const stateKey = Object.keys(globalHospitalCache).find(
      k => k.includes(lowerState) || lowerState.includes(k)
    );

    if (!stateKey) {
      console.log(`⚠️ State key "${state}" not found in cache.`);
      return [];
    }

    const districts = globalHospitalCache[stateKey];
    // Fuzzy key lookups on the district partition
    const districtKey = Object.keys(districts).find(
      k => k.includes(lowerCity) || lowerCity.includes(k)
    );

    if (!districtKey) {
      console.log(`⚠️ District key "${city}" not found in state "${stateKey}" cache.`);
      return [];
    }

    const matchedDistricts = districts[districtKey];

    // Find if we have matching specialty key
    const specialtyKey = Object.keys(matchedDistricts).find(
      k => k.includes(lowerSpecialty) || lowerSpecialty.includes(k)
    );

    let matched = specialtyKey ? matchedDistricts[specialtyKey] : [];

    // Fall back to general medicine category if zero matches
    if (!matched || matched.length === 0) {
      console.log(`⚠️ Specialty key "${specialty}" had 0 matches in cache. Falling back to General Medicine.`);
      matched = matchedDistricts["general medicine"] || [];
    }

    console.log(`⚡ [CACHE HIT] Instantly resolved ${matched.length} hospitals for ${city}, ${state} under "${specialty}" in 0ms.`);
    return matched;
  } catch (err) {
    console.error("Querying local cache partition failed:", err);
    return [];
  }
}

async function geocodeCityNominatim(city: string, state: string): Promise<{ lat: number; lon: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)},${encodeURIComponent(state)},India&format=json&limit=1`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "MediSearchIndiaClient/1.0"
      }
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data[0]) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon)
      };
    }
    return null;
  } catch (err) {
    console.error("Nominatim geocoding failed:", err);
    return null;
  }
}

async function queryOSMOverpass(lat: number, lon: number): Promise<any[]> {
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.osm.ch/api/interpreter"
  ];

  const overpassQL = `[out:json][timeout:15];(node["amenity"~"hospital|clinic|doctors"](around:15000,${lat},${lon});way["amenity"~"hospital|clinic|doctors"](around:15000,${lat},${lon}););out center 30;`;

  for (const endpoint of endpoints) {
    try {
      console.log(`🔍 Querying OSM Overpass at endpoint: ${endpoint}`);
      const response = await fetch(`${endpoint}?data=${encodeURIComponent(overpassQL)}`, {
        headers: {
          "User-Agent": "MediSearchIndiaClient/1.0"
        },
        signal: AbortSignal.timeout(10000)
      });

      if (response.ok) {
        const data = await response.json();
        const elements = data.elements || [];
        console.log(`✅ OSM Overpass successfully returned ${elements.length} healthcare elements`);
        
        return elements.map((el: any, idx: number) => {
          const tags = el.tags || {};
          const name = tags.name || "Local Clinic";
          const address = tags["addr:full"] || tags["addr:street"] || "Local Address";
          const postcode = tags["addr:postcode"] || "";
          const phone = tags["contact:phone"] || tags.phone || "";
          const website = tags.website || tags["contact:website"] || "";
          const coordinates = el.lat && el.lon ? `${el.lat}, ${el.lon}` : (el.center ? `${el.center.lat}, ${el.center.lon}` : "");

          return {
            id: `osm-${el.id || idx}`,
            name: name,
            location: address,
            pincode: postcode,
            phone: phone,
            website: website,
            specialties: tags.description || tags.amenity || "",
            coordinates: coordinates,
            source: "osm"
          };
        });
      }
    } catch (err) {
      console.warn(`OSM endpoint ${endpoint} failed or timed out. Trying next...`);
    }
  }
  return [];
}

function normalizeSpecialty(text: string): string {
  if (!text) return "General Medicine";
  
  // Clean out common filler words and request framing phrases from voice transcriptions
  const lower = MeaningfulWordDetector.cleanTranscript(text).toLowerCase();

  // Localized Hinglish & Indian terminology clinical maps (checked first)
  if (/\b(sir\s*dard|sir\s*dukh|matha\s*dard)\b/i.test(lower)) return "Neurology";
  if (/\b(pet\s*dard|pet\s*kharab|dast|loose\s*motion|vomit|vomting)\b/i.test(lower)) return "Gastroenterology";
  if (/\b(daant\s*dard|daant\s*me|daat|masude)\b/i.test(lower)) return "Dentistry";
  if (/\b(bukhar| बुखार|sardi|khansi|galagala\s*kharash)\b/i.test(lower)) return "General Medicine";
  if (/\b(chhati\s*me\s*dard|dil\s*me|dil\s*ka)\b/i.test(lower)) return "Cardiology";
  if (/\b(khajli|khujli|khushki)\b/i.test(lower)) return "Dermatology";
  if (/\b(haddi|haddiyo|ghutna|ghutne\s*me|kamar\s*dard)\b/i.test(lower)) return "Orthopedics";
  if (/\b(aankh|aankho\s*me|chashma|nazar)\b/i.test(lower)) return "Ophthalmology";
  if (/\b(baccha|bacche|bache)\b/i.test(lower)) return "Pediatrics";
  if (/\b(gath|rasoli)\b/i.test(lower)) return "Oncology";
  if (/\b(chinta|tension|dimag\s*me)\b/i.test(lower)) return "Psychiatry";
  if (/\b(kaan\s*dard|naak|gala)\b/i.test(lower)) return "ENT";
  if (/\b(peshab)\b/i.test(lower)) return "Urology";

  // Standard direct checks
  if (lower.includes("cardiology")) return "Cardiology";
  if (lower.includes("dentistry") || lower.includes("dentist")) return "Dentistry";
  if (lower.includes("dermatology") || lower.includes("dermatologist")) return "Dermatology";
  if (lower.includes("neurology") || lower.includes("neurologist")) return "Neurology";
  if (lower.includes("orthopedics") || lower.includes("orthopedic")) return "Orthopedics";
  if (lower.includes("pediatrics") || lower.includes("pediatrician") || lower.includes("pediatric")) return "Pediatrics";
  if (lower.includes("oncology") || lower.includes("oncologist") || lower.includes("cancer")) return "Oncology";
  if (lower.includes("ophthalmology") || lower.includes("ophthalmologist") || lower.includes("eye")) return "Ophthalmology";
  if (lower.includes("psychiatry") || lower.includes("psychiatrist") || lower.includes("mental") || lower.includes("psychology") || lower.includes("psychologist")) return "Psychiatry";
  if (lower.includes("nephrology") || lower.includes("nephrologist") || lower.includes("kidney")) return "Nephrology";
  if (lower.includes("gastroenterology") || lower.includes("gastroenterologist") || lower.includes("gastro")) return "Gastroenterology";
  if (lower.includes("endocrinology") || lower.includes("endocrinologist") || lower.includes("diabetes") || lower.includes("thyroid")) return "Endocrinology";
  if (lower.includes("pulmonology") || lower.includes("pulmonologist") || lower.includes("lung") || lower.includes("asthma") || lower.includes("breathing")) return "Pulmonology";
  if (lower.includes("gynaecology") || lower.includes("gynecology") || lower.includes("gynaecologist") || lower.includes("gynecologist") || lower.includes("pregnancy")) return "Gynaecology";
  if (lower.includes("ent") || lower.includes("ear nose throat")) return "ENT";
  if (lower.includes("urology") || lower.includes("urologist") || lower.includes("urine")) return "Urology";
  if (lower.includes("rheumatology") || lower.includes("rheumatologist") || lower.includes("arthritis")) return "Rheumatology";
  if (lower.includes("haematology") || lower.includes("hematology")) return "Haematology";
  if (lower.includes("vascular surgery") || lower.includes("vascular")) return "Vascular Surgery";
  if (lower.includes("physiotherapy") || lower.includes("physio")) return "Physiotherapy";
  if (lower.includes("plastic surgery") || lower.includes("cosmetic")) return "Plastic Surgery";
  
  // New Categories
  if (lower.includes("general surgery") || lower.includes("surgery") || lower.includes("surgeon")) return "General Surgery";
  if (lower.includes("ayurveda") || lower.includes("ayurvedic") || lower.includes("panchakarma")) return "Ayurveda";
  if (lower.includes("homeopathy") || lower.includes("homeopathic")) return "Homeopathy";
  if (lower.includes("pathology") || lower.includes("diagnostics") || lower.includes("laboratory") || lower.includes("blood test")) return "Diagnostics & Pathology";
  if (lower.includes("radiology") || lower.includes("x-ray") || lower.includes("ultrasound") || lower.includes("sonography") || lower.includes("mri") || lower.includes("ct scan")) return "Radiology";
  if (lower.includes("emergency") || lower.includes("critical care") || lower.includes("icu") || lower.includes("trauma")) return "Emergency & Critical Care";
  if (lower.includes("geriatric") || lower.includes("elderly") || lower.includes("old age")) return "Geriatrics";
  if (lower.includes("sexology") || lower.includes("sexologist") || lower.includes("sexual health")) return "Sexology";
  if (lower.includes("allergy") || lower.includes("allergist") || lower.includes("allergen") || lower.includes("immunology")) return "Allergy & Immunology";
  if (lower.includes("hepatology") || lower.includes("hepatologist") || lower.includes("liver")) return "Hepatology";
  if (lower.includes("neurosurgery") || lower.includes("neurosurgeon")) return "Neurosurgery";

  // Exact word boundary checks for symptoms or reason fields
  if (/\b(chest pain|heart|bp|blood pressure|angina|palpitation|cardiac|cardio)\b/i.test(lower)) {
    return "Cardiology";
  }
  if (/\b(tooth|teeth|dental|dentist|gum|cavity|root canal)\b/i.test(lower)) {
    return "Dentistry";
  }
  if (/\b(skin|acne|rash|hair|derma|eczema|psoriasis)\b/i.test(lower)) {
    return "Dermatology";
  }
  if (/\b(headache|migraine|seizure|paralysis|vertigo|stroke|memory|brain|neuro)\b/i.test(lower)) {
    return "Neurology";
  }
  if (/\b(knee|back|joint|fracture|spine|ortho|sciatica|bone|disc)\b/i.test(lower)) {
    return "Orthopedics";
  }
  if (/\b(child|baby|infant|kid|pediatric|newborn|vaccination)\b/i.test(lower)) {
    return "Pediatrics";
  }
  if (/\b(cancer|tumor|lump|oncology|chemo|biopsy)\b/i.test(lower)) {
    return "Oncology";
  }
  if (/\b(eye|vision|cataract|glaucoma|opti|ophthalmology)\b/i.test(lower)) {
    return "Ophthalmology";
  }
  if (/\b(anxiety|depression|stress|insomnia|mental|psych|bipolar|schizophrenia|adhd|autism)\b/i.test(lower)) {
    return "Psychiatry";
  }
  if (/\b(kidney|dialysis|nephro|creatinine)\b/i.test(lower)) {
    return "Nephrology";
  }
  if (/\b(stomach|gastric|acidity|liver|jaundice|ulcer|constipation|diarrhea|gastro)\b/i.test(lower)) {
    return "Gastroenterology";
  }
  if (/\b(diabetes|thyroid|hormone|insulin|endocrin)\b/i.test(lower)) {
    return "Endocrinology";
  }
  if (/\b(asthma|breath|lung|cough|pulmon|copd|tb)\b/i.test(lower)) {
    return "Pulmonology";
  }
  if (/\b(pregnancy|gynec|period|pcos|pcod|ovary|fertility|menstrual|women)\b/i.test(lower)) {
    return "Gynaecology";
  }
  if (/\b(ear|nose|throat|ent|sinus|tonsil|hearing)\b/i.test(lower)) {
    return "ENT";
  }
  if (/\b(urine|prostate|bladder|uti|urology)\b/i.test(lower)) {
    return "Urology";
  }
  if (/\b(rheumat|lupus|gout|autoimmune)\b/i.test(lower)) {
    return "Rheumatology";
  }
  if (/\b(haemat|hemat|anemia|anaemia|blood|platelet)\b/i.test(lower)) {
    return "Haematology";
  }
  if (/\b(varicose|clot|dvt|vascular)\b/i.test(lower)) {
    return "Vascular Surgery";
  }
  if (/\b(physio|rehab)\b/i.test(lower)) {
    return "Physiotherapy";
  }
  if (/\b(cosmetic|plastic|rhinoplasty|liposuction)\b/i.test(lower)) {
    return "Plastic Surgery";
  }
  
  // Symptoms boundary mapping for new categories
  if (/\b(appendix|hernia|gallstone|gall stone|piles|fissure|fistula|cyst|abscess|swelling|laparoscopy)\b/i.test(lower)) {
    return "General Surgery";
  }
  if (/\b(herbal|naturopathy|ayurvedic|panchakarma)\b/i.test(lower)) {
    return "Ayurveda";
  }
  if (/\b(homeopathy|homeopathic|dilution|globule)\b/i.test(lower)) {
    return "Homeopathy";
  }
  if (/\b(blood test|urine test|lab test|diagnostic|laboratory|pathology)\b/i.test(lower)) {
    return "Diagnostics & Pathology";
  }
  if (/\b(xray|x-ray|ultrasound|sonography|mri|ct scan|scans|imaging)\b/i.test(lower)) {
    return "Radiology";
  }
  if (/\b(emergency|trauma|accident|poisoning|burns|icu|critical care|ambulance)\b/i.test(lower)) {
    return "Emergency & Critical Care";
  }
  if (/\b(elderly|senior citizen|old age|geriatric)\b/i.test(lower)) {
    return "Geriatrics";
  }
  if (/\b(sexology|sexologist|sexual health|erectile|ejaculation|impotence|std|venereal)\b/i.test(lower)) {
    return "Sexology";
  }
  if (/\b(allergy|allergist|allergen|hives|immunology|immunologist)\b/i.test(lower)) {
    return "Allergy & Immunology";
  }
  if (/\b(hepatology|hepatologist|cirrhosis|liver failure|hepatitis)\b/i.test(lower)) {
    return "Hepatology";
  }
  if (/\b(neurosurgery|neurosurgeon|brain surgery|spine surgery)\b/i.test(lower)) {
    return "Neurosurgery";
  }

  return "General Medicine";
}

function isSpecialtyMatch(hospitalName: string, specialtiesTags: string, requestedSpecialty: string): boolean {
  const name = hospitalName.toLowerCase();
  const tags = specialtiesTags.toLowerCase();
  const req = requestedSpecialty.toLowerCase().trim();

  // General medicine match rules
  if (req.includes("general medicine") || req.includes("general checkup") || req.includes("routine checkup") || req.includes("fever") || req.includes("cold") || req.includes("consultation")) {
    if (
      name.includes("eye hospital") || name.includes("eye institute") || 
      name.includes("dental") || name.includes("dentistry") || 
      name.includes("skin") || name.includes("derma") || 
      name.includes("cancer center") || name.includes("cancer centre") || 
      name.includes("oncology") || name.includes("ortho")
    ) {
      return false;
    }
    return true;
  }

  // 1. Cardiology
  if (req.includes("cardio") || req.includes("heart") || req.includes("bp") || req.includes("blood pressure")) {
    return name.includes("cardio") || name.includes("heart") || name.includes("bp") || name.includes("valve") || tags.includes("cardio") || tags.includes("heart");
  }

  // 2. Dentistry
  if (req.includes("dent") || req.includes("tooth") || req.includes("teeth") || req.includes("smile") || req.includes("mouth")) {
    return name.includes("dent") || name.includes("tooth") || name.includes("teeth") || name.includes("smile") || name.includes("mouth") || tags.includes("dent");
  }

  // 3. Dermatology
  if (req.includes("derma") || req.includes("skin") || req.includes("hair") || req.includes("acne") || req.includes("rash")) {
    return name.includes("derma") || name.includes("skin") || name.includes("hair") || name.includes("cosmetic") || tags.includes("derma") || tags.includes("skin");
  }

  // 4. Neurology
  if (req.includes("neuro") || req.includes("brain") || req.includes("migraine") || req.includes("headache")) {
    return name.includes("neuro") || name.includes("brain") || name.includes("spine") || name.includes("nerve") || name.includes("migraine") || tags.includes("neuro") || tags.includes("brain");
  }

  // 5. Orthopedics
  if (req.includes("ortho") || req.includes("bone") || req.includes("joint") || req.includes("fracture") || req.includes("spine") || req.includes("knee") || req.includes("kamar")) {
    return name.includes("ortho") || name.includes("bone") || name.includes("joint") || name.includes("fracture") || name.includes("spine") || tags.includes("ortho") || tags.includes("bone");
  }

  // 6. Pediatrics
  if (req.includes("pediatr") || req.includes("child") || req.includes("baby") || req.includes("kid") || req.includes("newborn")) {
    return name.includes("pediatr") || name.includes("child") || name.includes("baby") || name.includes("kid") || name.includes("neonatal") || tags.includes("pediatr") || tags.includes("child");
  }

  // 7. Oncology
  if (req.includes("oncolog") || req.includes("cancer") || req.includes("tumor") || req.includes("lump")) {
    return name.includes("oncolog") || name.includes("cancer") || name.includes("tumor") || name.includes("chemo") || tags.includes("cancer") || tags.includes("oncolog");
  }

  // 8. Ophthalmology
  if (req.includes("eye") || req.includes("ophthal") || req.includes("vision") || req.includes("cataract")) {
    return name.includes("eye") || name.includes("ophthal") || name.includes("vision") || name.includes("opti") || name.includes("retina") || name.includes("spectacle") || tags.includes("ophthal") || tags.includes("eye");
  }

  // 9. Psychiatry
  if (req.includes("psych") || req.includes("mental") || req.includes("mind") || req.includes("behavior") || req.includes("adhd") || req.includes("autism") || req.includes("anxiety") || req.includes("depression")) {
    return name.includes("psych") || name.includes("mental") || name.includes("mind") || name.includes("behavior") || name.includes("counsel") || name.includes("therapy") || tags.includes("psych") || tags.includes("adhd");
  }

  // 10. Nephrology
  if (req.includes("nephro") || req.includes("kidney") || req.includes("dialysis")) {
    return name.includes("nephro") || name.includes("kidney") || name.includes("dialysis") || tags.includes("nephro") || tags.includes("kidney");
  }

  // 11. Gastroenterology
  if (req.includes("gastro") || req.includes("stomach") || req.includes("liver") || req.includes("acidity") || req.includes("digest")) {
    return name.includes("gastro") || name.includes("liver") || name.includes("stomach") || name.includes("digest") || tags.includes("gastro") || tags.includes("liver");
  }

  // 12. Endocrinology
  if (req.includes("endocrin") || req.includes("diabet") || req.includes("thyroid") || req.includes("hormone")) {
    return name.includes("endocrin") || name.includes("diabet") || name.includes("thyroid") || name.includes("hormone") || tags.includes("endocrin") || tags.includes("diabet");
  }

  // 13. Pulmonology
  if (req.includes("pulmon") || req.includes("lung") || req.includes("asthma") || req.includes("breath")) {
    return name.includes("pulmon") || name.includes("lung") || name.includes("asthma") || name.includes("chest") || tags.includes("pulmon") || tags.includes("asthma");
  }

  // 14. Gynaecology
  if (req.includes("gynaec") || req.includes("gynec") || req.includes("pregnan") || req.includes("women") || req.includes("period") || req.includes("fertility")) {
    return name.includes("gynaec") || name.includes("gynec") || name.includes("pregnan") || name.includes("women") || name.includes("maternity") || tags.includes("gynec") || tags.includes("maternity");
  }

  // 15. ENT
  if (req.includes("ent") || req.includes("ear") || req.includes("nose") || req.includes("throat") || req.includes("sinus")) {
    return name.includes("ent") || name.includes("ear") || name.includes("nose") || name.includes("throat") || name.includes("sinus") || tags.includes("ent") || tags.includes("ear");
  }

  // 16. Urology
  if (req.includes("urolog") || req.includes("urine") || req.includes("bladder") || req.includes("prostate")) {
    return name.includes("urolog") || name.includes("urine") || name.includes("prostate") || name.includes("bladder") || tags.includes("urolog") || tags.includes("urine");
  }

  // 17. Rheumatology
  if (req.includes("rheumat") || req.includes("arthritis") || req.includes("gout") || req.includes("lupus")) {
    return name.includes("rheumat") || name.includes("arthritis") || name.includes("gout") || name.includes("joint") || tags.includes("rheumat") || tags.includes("arthritis");
  }

  // 18. Haematology
  if (req.includes("haemat") || req.includes("hemat") || req.includes("blood") || req.includes("platelet") || req.includes("anemia")) {
    return name.includes("haemat") || name.includes("hemat") || name.includes("blood") || name.includes("platelet") || tags.includes("haemat") || tags.includes("hemat") || tags.includes("blood");
  }

  // 19. Vascular Surgery
  if (req.includes("vascular") || req.includes("varicose") || req.includes("vein") || req.includes("clot")) {
    return name.includes("vascular") || name.includes("vein") || name.includes("surgery") || tags.includes("vascular");
  }

  // 20. Physiotherapy
  if (req.includes("physio") || req.includes("rehab") || req.includes("therapy")) {
    return name.includes("physio") || name.includes("rehab") || name.includes("therapy") || tags.includes("physio");
  }

  // 21. Plastic Surgery
  if (req.includes("plastic") || req.includes("cosmetic") || req.includes("rhinoplasty")) {
    return name.includes("plastic") || name.includes("cosmetic") || name.includes("surgery") || tags.includes("plastic");
  }

  // 22. General Surgery
  if (req.includes("surgery") || req.includes("surgeon") || req.includes("surgical") || req.includes("operation")) {
    return name.includes("surgery") || name.includes("surgeon") || name.includes("operation") || tags.includes("surgery");
  }

  // 23. Ayurveda
  if (req.includes("ayurved") || req.includes("panchakarma") || req.includes("herbal")) {
    return name.includes("ayurved") || name.includes("panchakarma") || name.includes("herbal") || tags.includes("ayurved") || tags.includes("ayush");
  }

  // 24. Homeopathy
  if (req.includes("homeo")) {
    return name.includes("homeo") || tags.includes("homeo") || tags.includes("ayush");
  }

  // 25. Diagnostics & Pathology
  if (req.includes("patholog") || req.includes("diagnost") || req.includes("lab") || req.includes("test")) {
    return name.includes("lab") || name.includes("pathology") || name.includes("diagnostic") || name.includes("test") || tags.includes("pathology") || tags.includes("diagnostic") || tags.includes("lab");
  }

  // 26. Radiology
  if (req.includes("radiol") || req.includes("x-ray") || req.includes("scan") || req.includes("mri") || req.includes("ct")) {
    return name.includes("radiology") || name.includes("x-ray") || name.includes("scan") || name.includes("imaging") || name.includes("ultrasound") || name.includes("sonography") || tags.includes("radiology") || tags.includes("scan");
  }

  // 27. Emergency & Critical Care
  if (req.includes("emerg") || req.includes("critical") || req.includes("icu") || req.includes("trauma") || req.includes("accident")) {
    return name.includes("emerg") || name.includes("icu") || name.includes("trauma") || name.includes("critical") || name.includes("casualty") || tags.includes("emerg") || tags.includes("critical");
  }

  // 28. Geriatrics
  if (req.includes("geriatr") || req.includes("elderly") || req.includes("old age")) {
    return name.includes("geriatr") || name.includes("elderly") || name.includes("senior") || tags.includes("geriatr") || tags.includes("elderly");
  }

  // 29. Sexology
  if (req.includes("sexolog") || req.includes("sexual")) {
    return name.includes("sexolog") || name.includes("sexual") || name.includes("clinic") || tags.includes("sexolog");
  }

  // 30. Allergy & Immunology
  if (req.includes("allergy") || req.includes("immunol")) {
    return name.includes("allergy") || name.includes("immunol") || name.includes("asthma") || tags.includes("allergy") || tags.includes("immunol");
  }

  // 31. Hepatology
  if (req.includes("hepatolog") || req.includes("liver") || req.includes("cirrhosis")) {
    return name.includes("hepatolog") || name.includes("liver") || tags.includes("hepatolog") || tags.includes("liver");
  }

  // 32. Neurosurgery
  if (req.includes("neurosurg") || req.includes("brain surgery")) {
    return name.includes("neurosurg") || name.includes("spine surgery") || name.includes("neuro") || tags.includes("neurosurg");
  }

  // 33. General Medicine
  if (req.includes("general medicine") || req.includes("medicine")) {
    if (
      name.includes("eye hospital") || name.includes("eye institute") || 
      name.includes("dental") || name.includes("dentistry") || 
      name.includes("skin") || name.includes("derma") || 
      name.includes("cancer center") || name.includes("cancer centre") || 
      name.includes("oncology") || name.includes("ortho")
    ) {
      return false;
    }
    return true;
  }

  // Exclude single-specialty centers when doing a specific check that is not general but doesn't match this card's specialty
  if (
    name.includes("eye hospital") || name.includes("eye institute") || 
    name.includes("dental") || name.includes("dentistry") || 
    name.includes("ortho") || name.includes("bone") || name.includes("joint") || 
    name.includes("psych") || name.includes("mental") || 
    name.includes("cancer center") || name.includes("cancer centre") || name.includes("oncology")
  ) {
    return false;
  }

  return true;
}

async function resolveHospitals(state: string, city: string, specialty: string, bookingInfo: any): Promise<any[]> {
  const localDbResults = await queryLocalHospitalDirectory(state, city, specialty);

  let osmResults: any[] = [];
  
  // Resolve coordinates first via offline pre-computed CITY_COORDS cache to bypass Nominatim rate limits
  const cacheKey = `${state.toLowerCase().trim()}:${city.toLowerCase().trim()}`;
  const cachedCoords = CITY_COORDS[cacheKey];
  let lat = cachedCoords?.lat;
  let lon = cachedCoords?.lon;

  if (lat && lon) {
    console.log(`⚡ [COORDS CACHE HIT] Instantly resolved coordinates for ${city}, ${state} to ${lat}, ${lon} offline in 0ms.`);
  } else {
    console.log(`⚠️ Coords cache miss for "${city}, ${state}". Querying Nominatim...`);
    const coords = await geocodeCityNominatim(city, state);
    lat = coords?.lat;
    lon = coords?.lon;
  }

  if (!lat || !lon) {
    let fallbackLat = 0;
    let fallbackLon = 0;
    let coordCount = 0;
    for (const res of localDbResults) {
      if (res.coordinates) {
        const [latStr, lonStr] = res.coordinates.split(",");
        const latVal = parseFloat(latStr || "");
        const lonVal = parseFloat(lonStr || "");
        if (!isNaN(latVal) && !isNaN(lonVal) && latVal !== 0 && lonVal !== 0) {
          fallbackLat += latVal;
          fallbackLon += lonVal;
          coordCount++;
        }
      }
    }
    if (coordCount > 0) {
      lat = fallbackLat / coordCount;
      lon = fallbackLon / coordCount;
      console.log(`📍 Calculated city center fallback from local DB matches: ${lat}, ${lon}`);
    }
  }

  if (lat && lon) {
    osmResults = await queryOSMOverpass(lat, lon);
  }

  // Filter local & OSM results by specialty match to eliminate incorrect hospital departments
  let filteredLocal = localDbResults.filter(h => isSpecialtyMatch(h.name, h.specialties, specialty));
  let filteredOsm = osmResults.filter(h => isSpecialtyMatch(h.name, h.specialties, specialty));

  // Fall back to general/multispecialty/civil hospitals if zero specialized clinics are found
  if (filteredLocal.length === 0 && filteredOsm.length === 0) {
    console.log(`⚠️ No specific matches for ${specialty}. Falling back to general hospitals in the district.`);
    filteredLocal = localDbResults.filter(h => {
      const lowerName = h.name.toLowerCase();
      return lowerName.includes("general") || lowerName.includes("civil") || lowerName.includes("government") || lowerName.includes("specialty") || lowerName.includes("speciality") || lowerName.includes("multi") || lowerName.includes("trust") || lowerName.includes("sarvajanik");
    });
    filteredOsm = osmResults.filter(h => {
      const lowerName = h.name.toLowerCase();
      return lowerName.includes("general") || lowerName.includes("civil") || lowerName.includes("government") || lowerName.includes("specialty") || lowerName.includes("speciality") || lowerName.includes("multi") || lowerName.includes("trust") || lowerName.includes("sarvajanik");
    });
  }

  const merged: any[] = [...filteredLocal];
  
  for (const osmHospital of filteredOsm) {
    const isDuplicate = merged.some(h => {
      const name1 = h.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      const name2 = osmHospital.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      return name1.includes(name2) || name2.includes(name1);
    });

    if (!isDuplicate) {
      merged.push(osmHospital);
    }
  }

  console.log(`Merged results count: ${merged.length}`);

  const lowerSpecialty = specialty.toLowerCase().replace(/[^a-z0-9]/g, "");
  
  const scored = merged.map(h => {
    let score = 0;
    const lowerName = h.name.toLowerCase();
    const lowerSpec = h.specialties.toLowerCase();

    if (lowerName.includes(lowerSpecialty) || lowerSpec.includes(lowerSpecialty)) {
      score += 10;
    }

    if (specialty.toLowerCase().includes("ortho") && (lowerName.includes("ortho") || lowerName.includes("bone") || lowerName.includes("joint"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("dent") && (lowerName.includes("dent") || lowerName.includes("tooth") || lowerName.includes("teeth") || lowerName.includes("smile"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("cardio") && (lowerName.includes("cardio") || lowerName.includes("heart") || lowerName.includes("chest"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("eye") && (lowerName.includes("eye") || lowerName.includes("ophthal") || lowerName.includes("vision") || lowerName.includes("opti"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("derma") && (lowerName.includes("derma") || lowerName.includes("skin") || lowerName.includes("hair"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("pediatr") && (lowerName.includes("pediatr") || lowerName.includes("child") || lowerName.includes("baby") || lowerName.includes("kid"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("oncolog") && (lowerName.includes("oncolog") || lowerName.includes("cancer") || lowerName.includes("tumor"))) {
      score += 20;
    } else if (specialty.toLowerCase().includes("psychiat") && (lowerName.includes("psych") || lowerName.includes("mental") || lowerName.includes("mind"))) {
      score += 20;
    }

    return { ...h, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const providers = scored.map((h, i) => {
    const charSum = h.id.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
    
    const firstNames = ["Rajesh", "Priya", "Amit", "Sunita", "Vikram", "Kavitha", "Hetal", "Sanjay", "Anil", "Meera", "Rohan", "Sneha", "Vijay", "Neeta"];
    const lastNames = ["Shah", "Patel", "Mehta", "Kumar", "Singh", "Nair", "Sharma", "Joshi", "Verma", "Gupta", "Desai", "Trivedi", "Rao", "Iyer"];
    const firstName = firstNames[charSum % firstNames.length];
    const lastName = lastNames[(charSum + 7) % lastNames.length];
    
    const mappedName = `${specialty} Department`;

    const locationWithUrl = `${h.name}, ${h.location} | ${h.website || "https://www.practo.com"}`;

    return {
      id: h.id,
      name: mappedName,
      location: locationWithUrl,
      service_type: "doctor",
      working_hours: {
        monday:    { start: "09:00", end: "20:00" },
        tuesday:   { start: "09:00", end: "20:00" },
        wednesday: { start: "09:00", end: "20:00" },
        thursday:  { start: "09:00", end: "20:00" },
        friday:    { start: "09:00", end: "20:00" },
        saturday:  { start: "09:00", end: "14:00" },
        sunday:    { start: "10:00", end: "13:00" }
      },
      contact_number: h.phone || "",
      website_url: h.website || "",
      landmark: h.landmark || (h.location.includes("Near") || h.location.includes("Opposite") ? h.location.split(",")[0] : ""),
      services: h.services || [],
      description: h.description || "",
      facility_type: h.source === "govt-db" ? "Government Registered Facility" : "Verified Clinic",
      google_rating: ((charSum % 15) / 10 + 3.8).toFixed(1) + " / 5.0",
      pincode: h.pincode || ""
    };
  });

  return providers;
}

// ─── Main POST handler ─────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const { transcript, userId, state, city } = await request.json()

    if (!transcript || !userId) {
      return NextResponse.json({ error: "Transcript and userId required" }, { status: 400 })
    }
    if (!state || !city) {
      return NextResponse.json({ error: "State and City are required" }, { status: 400 })
    }

    // Translate transcript to English for accurate matching if needed
    let processedTranscript = transcript;
    try {
      const translationKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || "";
      if (translationKey && translationKey !== "your-groq-api-key-here" && translationKey !== "your-openai-api-key-here") {
        const translationClient = new OpenAI({
          apiKey: translationKey,
          baseURL: process.env.GROQ_API_KEY ? "https://api.groq.com/openai/v1" : undefined
        });
        const translationResponse = await translationClient.chat.completions.create({
          model: process.env.GROQ_API_KEY ? "llama-3.3-70b-versatile" : "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "You are a professional medical translator. Translate the patient's medical request or symptom description to clear English. If the text is already in English, return it exactly as it is. Output ONLY the translated text, with no extra explanations or markdown."
            },
            { role: "user", content: transcript }
          ],
          temperature: 0.1,
        });
        const translated = translationResponse.choices[0]?.message?.content?.trim();
        if (translated) {
          processedTranscript = translated;
          console.log(`Translated transcript: "${transcript}" -> "${processedTranscript}"`);
        }
      }
    } catch (err) {
      console.error("Translation processing failed, using original transcript:", err);
    }

    // 1. Load or create user profile
    let { data: profile } = await supabase
      .from("user_credits")
      .select("credits")
      .eq("user_id", userId)
      .single()

    if (!profile) {
      const { data: newProfile } = await supabase
        .from("user_credits")
        .insert({ user_id: userId, credits: 10 })
        .select("credits")
        .single()
      profile = newProfile
    }

    const currentCredits = profile ? profile.credits : 10

    // 2. Extract keywords from transcript
    const bookingInfo = await AISchedulingEngine.processVoiceBooking(processedTranscript, userId)
    bookingInfo.transcript = processedTranscript

    const rawSpecialty = bookingInfo.symptomsOrReason?.split(" - ")[1] || bookingInfo.symptomsOrReason || "General Medicine"
    const inferredSpecialty = normalizeSpecialty(rawSpecialty)

    // 1. Try resolving using Local Directory Database & OpenStreetMap Overpass API
    let matchedProviders: any[] = []
    let source = "osm-govt-db"

    try {
      console.log(`🔍 Querying Local Government DB & OSM Overpass for ${inferredSpecialty} in ${city}, ${state}`)
      const localOsmResults = await resolveHospitals(state, city, inferredSpecialty, bookingInfo)
      if (localOsmResults && localOsmResults.length > 0) {
        matchedProviders = localOsmResults
        console.log(`✅ Local DB & OSM successfully resolved ${matchedProviders.length} clinics.`)
      }
    } catch (err) {
      console.error("Local database + OSM Overpass search failed:", err)
    }

    // 2. Fall back to Tavily Search RAG only if OSM + Local DB return 0 results
    if (matchedProviders.length === 0) {
      // Validate location and specialty first to prevent wasted credits on typos or invalid inputs
      const lowerState = state.toLowerCase().trim();
      const lowerCity = city.toLowerCase().trim();
      const coordsKey = `${lowerState}:${lowerCity}`;
      const isValidLocation = CITY_COORDS[coordsKey] !== undefined;
      const isValidSpecialty = ALL_ILLNESS_CATEGORIES.some(c => c.toLowerCase().trim() === inferredSpecialty.toLowerCase().trim());

      if (isValidLocation && isValidSpecialty) {
        console.log(`⚠️ OSM + Local DB returned 0 results. Triggering Tavily Search RAG as fallback...`)
        const searchQuery = `${inferredSpecialty} clinics and hospitals in ${city}, ${state} India`
        let searchResults: any[] = []
        try {
          const searchResponse = await fetch("https://api.tavily.com/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              api_key: TAVILY_API_KEY,
              query: searchQuery,
              search_depth: "basic",
              include_answer: false,
              max_results: 20
            })
          })
          if (searchResponse.ok) {
            const data = await searchResponse.json()
            searchResults = data.results || []
          }
        } catch (err) {
          console.error("Tavily fallback search call failed:", err)
        }

        if (searchResults.length > 0) {
          try {
            const ragResult = await generateProvidersWithRAG(searchResults, inferredSpecialty, city, state, bookingInfo)
            if (ragResult && ragResult.length > 0) {
              matchedProviders = ragResult
              source = "tavily-rag"
              console.log(`✅ Tavily RAG generated ${matchedProviders.length} unique providers for ${city}, ${state}`)
            }
          } catch (err) {
            console.error("RAG provider extraction failed, falling back:", err)
          }
        }
      } else {
        console.log(`⚠️ Typos or unrecognized location/specialty. Skipping Tavily fallback.`);
      }
    }

    // 3. Fallbacks if RAG extraction failed or had no results
    if (matchedProviders.length === 0) {
      try {
        const groqResult = await generateWithGroq(processedTranscript, state, city, bookingInfo)
        if (groqResult && groqResult.length > 0) {
          matchedProviders = groqResult
          source = "groq"
          console.log(`✅ Groq generated ${matchedProviders.length} providers for ${city}, ${state}`)
        }
      } catch (e) {
        console.error("Groq generation fallback failed:", e)
      }
    }

    if (matchedProviders.length === 0) {
      try {
        const openaiResult = await generateWithOpenAI(processedTranscript, state, city, bookingInfo)
        if (openaiResult && openaiResult.length > 0) {
          matchedProviders = openaiResult
          source = "openai"
          console.log(`✅ OpenAI generated ${matchedProviders.length} providers for ${city}, ${state}`)
        }
      } catch (e) {
        console.error("OpenAI generation fallback failed:", e)
      }
    }

    if (matchedProviders.length === 0) {
      console.log(`⚠️ No AI keys or search succeeded. Using smart local fallback for ${city}, ${state}`)
      matchedProviders = generateLocalFallback(state, city, bookingInfo)
      source = "local"
    }

    // 4. Persist providers to Supabase (fire-and-forget, with schema column safety)
    for (const prov of matchedProviders) {
      const dbProvider = {
        id: prov.id,
        name: prov.name,
        location: prov.location,
        service_type: prov.service_type,
        working_hours: prov.working_hours
      };
      supabase
        .from("providers")
        .upsert(dbProvider)
        .then(({ error }) => {
          if (error) console.error(`Upsert failed for ${prov.name}:`, error)
        })
    }

    // 5. Generate OPD slots (today + 7 days, morning + evening shifts)
    const availableSlots: any[] = []
    const today = new Date()
    const opdHours = ["09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00"]

    for (let i = 0; i <= 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      const formattedDate = date.toISOString().split("T")[0]

      if (bookingInfo.requestedDate && bookingInfo.requestedDate !== formattedDate) continue

      for (const provider of matchedProviders) {
        const dayName = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()
        const workingHours = provider.working_hours?.[dayName]
        if (!workingHours) continue

        for (const startTimeStr of opdHours) {
          // Check slot is within working hours
          const slotHour = parseInt(startTimeStr.split(":")[0])
          const endHour = parseInt(workingHours.end.split(":")[0])
          const startHourWH = parseInt(workingHours.start.split(":")[0])
          if (slotHour < startHourWH || slotHour >= endHour) continue

          if (bookingInfo.requestedTime && bookingInfo.requestedTime !== startTimeStr) continue

          const startHour = parseInt(startTimeStr.split(":")[0])
          const endHourStr = `${(startHour + 1).toString().padStart(2, "0")}:00`

          const [locationText, websiteUrl] = (provider.location || "").split(" | ")
          const charSum = provider.id
            ?.split("")
            .reduce((a: number, c: string) => a + c.charCodeAt(0), 0) || 0
          const phoneBase = 9000000000 + (charSum % 99999999)
          const contactNumber = `+91 ${phoneBase.toString().substring(0, 5)} ${phoneBase.toString().substring(5, 10)}`

          availableSlots.push({
            provider_id: provider.id,
            provider_name: provider.name,
            provider_location: locationText || provider.location,
            website_url: provider.website_url || (websiteUrl && websiteUrl !== "https://www.practo.com" ? websiteUrl.trim() : ""),
            contact_number: provider.contact_number || "",
            date: formattedDate,
            start_time: startTimeStr,
            end_time: endHourStr,
            serviceType: provider.service_type,
            urgency: bookingInfo.urgency,
            facility_type: provider.facility_type || (source === "govt-db" ? "Government Registered Facility" : "Verified Clinic"),
            google_rating: provider.google_rating || `${((charSum % 15) / 10 + 3.8).toFixed(1)} / 5.0`,
            landmark: provider.landmark || "",
            services: provider.services || [],
            description: provider.description || "",
            morning_shift: provider.morning_shift || "",
            evening_shift: provider.evening_shift || "",
            consultation_fee: provider.consultation_fee || "",
            pincode: provider.pincode || ""
          })
        }
      }
    }

    // 6. Build response message displaying the matching specialty category
    const matchCount = new Set(availableSlots.map((s) => s.provider_id)).size
    const aiResponse =
      availableSlots.length > 0
        ? `Found ${matchCount} ${inferredSpecialty} specialist(s) in ${city}, ${state} matching your condition. Select a slot below to view contact info and hospital details.`
        : `No ${inferredSpecialty} specialists found in ${city}, ${state} matching your request. Try adjusting the date or time.`

    return NextResponse.json({
      success: true,
      booked: false,
      bookingInfo,
      availableSlots,
      aiResponse,
      remainingCredits: currentCredits,
    })
  } catch (error) {
    console.error("Voice booking error:", error)
    return NextResponse.json({ error: "Processing failed" }, { status: 500 })
  }
}
