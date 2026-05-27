import { createServerClient } from "./supabase"
import OpenAI from "openai"

const supabase = createServerClient()

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
})



// Adaptive Data Kernel (ADK) for learning user patterns
export class AdaptiveDataKernel {
  static async updateUserPattern(userId: string, patternType: string, patternData: any) {
    const { data: existingPattern } = await supabase
      .from("adk_patterns")
      .select("*")
      .eq("user_id", userId)
      .eq("pattern_type", patternType)
      .single()

    if (existingPattern) {
      // Update existing pattern with increased confidence and usage
      await supabase
        .from("adk_patterns")
        .update({
          pattern_data: patternData,
          usage_count: existingPattern.usage_count + 1,
          confidence_score: Math.min(0.99, existingPattern.confidence_score + 0.05),
          last_used: new Date().toISOString(),
        })
        .eq("id", existingPattern.id)
    } else {
      // Create new pattern
      await supabase.from("adk_patterns").insert({
        user_id: userId,
        pattern_type: patternType,
        pattern_data: patternData,
        confidence_score: 0.7,
      })
    }
  }

  static async getUserPatterns(userId: string) {
    const { data } = await supabase
      .from("adk_patterns")
      .select("*")
      .eq("user_id", userId)
      .order("confidence_score", { ascending: false })

    return data || []
  }
}

// Model Context Protocol (MCP) for priority decisions
export class ModelContextProtocol {
  static calculatePriority(factors: {
    urgency: "low" | "normal" | "high" | "emergency"
    userPreference: number
    providerAvailability: number
    historicalSuccess: number
  }): number {
    const urgencyWeights = { low: 1, normal: 2, high: 3, emergency: 5 }

    return (
      urgencyWeights[factors.urgency] * 0.4 +
      factors.userPreference * 0.3 +
      factors.providerAvailability * 0.2 +
      factors.historicalSuccess * 0.1
    )
  }

  static async prioritizeAppointmentOptions(options: any[], userId: string) {
    const userPatterns = await AdaptiveDataKernel.getUserPatterns(userId)

    return options
      .map((option) => ({
        ...option,
        priority: this.calculatePriority({
          urgency: option.urgency || "normal",
          userPreference: this.calculateUserPreference(option, userPatterns),
          providerAvailability: option.availabilityScore || 0.5,
          historicalSuccess: option.historicalSuccess || 0.5,
        }),
      }))
      .sort((a, b) => b.priority - a.priority)
  }

  private static calculateUserPreference(option: any, patterns: any[]): number {
    let score = 0.5

    patterns.forEach((pattern) => {
      if (pattern.pattern_type === "time_preference") {
        const preferredHours = pattern.pattern_data.preferred_hours || []
        const optionHour = new Date(`2000-01-01T${option.start_time}`).getHours()
        if (preferredHours.includes(optionHour)) {
          score += 0.2 * pattern.confidence_score
        }
      }
    })

    return Math.min(1, score)
  }
}

// Enhanced AI Scheduling Engine with local processing
export class AISchedulingEngine {
  static async processVoiceBooking(transcript: string, userId: string) {
    // Get user patterns for context
    const userPatterns = await AdaptiveDataKernel.getUserPatterns(userId)

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-openai-api-key-here" || process.env.OPENAI_API_KEY === "") {
      console.warn("OPENAI_API_KEY is not configured. Falling back to local parser.")
      return this.parseTranscriptLocally(transcript, userPatterns)
    }

    try {
      const todayStr = new Date().toISOString().split("T")[0] // e.g., "2026-05-24"
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an AI appointment booking assistant. The current date is ${todayStr}.
Analyze the user's vocal transcript and output a JSON object with the following fields:
- serviceType: Detect based on transcript. Must be exactly one of: "doctor", "dentist", "beauty_salon", "consultant". Default is "doctor".
- urgency: Detect how urgent it is. Must be exactly one of: "low", "normal", "high", "emergency". Default is "normal".
- providerName: Extract specific doctor or hospital names mentioned (e.g. "Rajesh", "Sneha", "Hetal", "Vikram", "Amit", "Priya", "Rohan", "Vijay", "Apollo", "Manipal", "Fortis", "Kokilaben"). Return null if not specified.
- symptomsOrReason: Extract any symptoms or reason for booking (e.g., "toothache", "fever", "skin rash", "chest pain", "haircut", "consultation"). Return null if not specified.
- requestedDate: Parse relative dates (like "tomorrow" -> add 1 day to ${todayStr}, "next Monday", etc.) into a "YYYY-MM-DD" string. Return null if not specified.
- requestedTime: Parse requested time (e.g. "9 AM" -> "09:00", "2 PM" -> "14:00", "11:30 AM" -> "11:00") into a "HH:00" string (round to nearest hour start). Return null if not specified.
- notes: The raw voice transcript.

Output ONLY valid raw JSON. Do not wrap in markdown code blocks.`,
          },
          {
            role: "user",
            content: transcript,
          },
        ],
        response_format: { type: "json_object" },
      })

      const content = response.choices[0]?.message?.content
      if (content) {
        return JSON.parse(content)
      }
    } catch (err) {
      console.error("OpenAI transcript processing error:", err)
    }

    // Fallback if OpenAI fails
    return this.parseTranscriptLocally(transcript, userPatterns)
  }

  private static parseTranscriptLocally(transcript: string, userPatterns: any[]) {
    const lowerTranscript = transcript.toLowerCase()

    // Service type detection with pattern learning
    let serviceType = "doctor" // default

    // Check user patterns first
    const servicePattern = userPatterns.find((p) => p.pattern_type === "service_preference")
    if (servicePattern && servicePattern.confidence_score > 0.8) {
      serviceType = servicePattern.pattern_data.preferred_service || "doctor"
    }

    // Override with explicit mentions
    if (lowerTranscript.includes("dentist") || lowerTranscript.includes("dental") || lowerTranscript.includes("tooth") || lowerTranscript.includes("teeth")) {
      serviceType = "dentist"
    } else if (lowerTranscript.includes("hair") || lowerTranscript.includes("beauty") || lowerTranscript.includes("salon") || lowerTranscript.includes("skin")) {
      serviceType = "beauty_salon"
    } else if (lowerTranscript.includes("business") || lowerTranscript.includes("consultant") || lowerTranscript.includes("advice")) {
      serviceType = "consultant"
    }

    // Urgency detection
    let urgency = "normal"
    if (lowerTranscript.includes("emergency") || lowerTranscript.includes("urgent") || lowerTranscript.includes("severe") || lowerTranscript.includes("pain")) {
      urgency = "high"
    }

    // Provider / Hospital name detection
    let providerName = null
    const names = ["rajesh", "sneha", "hetal", "vikram", "amit", "priya", "rohan", "vijay", "apollo", "manipal", "fortis", "kokilaben"]
    for (const name of names) {
      const regex = new RegExp(`\\b${name}\\b`, "i")
      if (regex.test(lowerTranscript)) {
        providerName = name.charAt(0).toUpperCase() + name.slice(1)
        break
      }
    }

    // Symptoms / Reason detection - comprehensive keyword list (200+ terms, 30+ specialties)
    let symptomsOrReason = null

    // Each entry: [keyword, specialty label] — ordered longest-first to avoid short partial matches
    const symptomMap: [string, string][] = [
      // ── Cardiology ──────────────────────────────────────────────────
      ["chest tightness",       "chest tightness - Cardiology"],
      ["heart attack",          "heart attack - Cardiology"],
      ["heart failure",         "heart failure - Cardiology"],
      ["heart problem",         "heart disease - Cardiology"],
      ["heart disease",         "heart disease - Cardiology"],
      ["bypass surgery",        "cardiac bypass - Cardiology"],
      ["angioplasty",           "angioplasty - Cardiology"],
      ["irregular heartbeat",   "arrhythmia - Cardiology"],
      ["palpitation",           "palpitations - Cardiology"],
      ["chest pain",            "chest pain - Cardiology"],
      ["heart pain",            "chest pain - Cardiology"],
      ["blood pressure",        "hypertension - Cardiology"],
      ["hypertension",          "hypertension - Cardiology"],
      ["high bp",               "hypertension - Cardiology"],
      ["low bp",                "hypotension - Cardiology"],
      ["angina",                "angina - Cardiology"],
      ["cardiac",               "cardiac condition - Cardiology"],
      ["cardio",                "cardiac condition - Cardiology"],
      ["cardiologist",          "cardiac condition - Cardiology"],
      ["ecg",                   "ECG - Cardiology"],
      ["heartbeat",             "heartbeat issue - Cardiology"],
      ["bp",                    "blood pressure - Cardiology"],

      // ── Dental ──────────────────────────────────────────────────────
      ["root canal",            "root canal - Dentistry"],
      ["tooth decay",           "tooth decay - Dentistry"],
      ["wisdom tooth",          "wisdom tooth - Dentistry"],
      ["dental implant",        "dental implant - Dentistry"],
      ["mouth ulcer",           "mouth ulcer - Dentistry"],
      ["jaw pain",              "jaw pain - Dentistry"],
      ["gum bleeding",          "gum bleeding - Dentistry"],
      ["gum problem",           "gum disease - Dentistry"],
      ["gum pain",              "gum pain - Dentistry"],
      ["toothache",             "toothache - Dentistry"],
      ["tooth pain",            "toothache - Dentistry"],
      ["tooth ache",            "toothache - Dentistry"],
      ["cavity",                "dental cavity - Dentistry"],
      ["braces",                "dental braces - Dentistry"],
      ["dental",                "dental issue - Dentistry"],
      ["dentist",               "dental issue - Dentistry"],
      ["teeth",                 "dental issue - Dentistry"],
      ["tooth",                 "dental issue - Dentistry"],

      // ── Dermatology ─────────────────────────────────────────────────
      ["skin infection",        "skin infection - Dermatology"],
      ["fungal infection",      "fungal infection - Dermatology"],
      ["skin allergy",          "skin allergy - Dermatology"],
      ["skin problem",          "skin condition - Dermatology"],
      ["skin rash",             "skin rash - Dermatology"],
      ["hair fall",             "hair fall - Dermatology"],
      ["hair loss",             "hair loss - Dermatology"],
      ["pigmentation",          "pigmentation - Dermatology"],
      ["vitiligo",              "vitiligo - Dermatology"],
      ["urticaria",             "urticaria - Dermatology"],
      ["psoriasis",             "psoriasis - Dermatology"],
      ["ringworm",              "ringworm - Dermatology"],
      ["sunburn",               "sunburn - Dermatology"],
      ["scabies",               "scabies - Dermatology"],
      ["eczema",                "eczema - Dermatology"],
      ["dandruff",              "dandruff - Dermatology"],
      ["warts",                 "warts - Dermatology"],
      ["moles",                 "moles - Dermatology"],
      ["hives",                 "hives - Dermatology"],
      ["pimple",                "acne - Dermatology"],
      ["acne",                  "acne - Dermatology"],
      ["rash",                  "skin rash - Dermatology"],
      ["itching",               "itching - Dermatology"],
      ["dermatology",           "skin condition - Dermatology"],

      // ── Neurology ───────────────────────────────────────────────────
      ["memory loss",           "memory loss - Neurology"],
      ["multiple sclerosis",    "multiple sclerosis - Neurology"],
      ["brain tumor",           "brain tumor - Neurology"],
      ["spinal cord",           "spinal cord - Neurology"],
      ["parkinson",             "Parkinson's - Neurology"],
      ["alzheimer",             "Alzheimer's - Neurology"],
      ["nerve weakness",        "nerve weakness - Neurology"],
      ["nerve pain",            "nerve pain - Neurology"],
      ["epilepsy",              "epilepsy - Neurology"],
      ["paralysis",             "paralysis - Neurology"],
      ["migraine",              "migraine - Neurology"],
      ["headache",              "headache - Neurology"],
      ["head pain",             "headache - Neurology"],
      ["seizure",               "seizure - Neurology"],
      ["tremors",               "tremors - Neurology"],
      ["numbness",              "numbness - Neurology"],
      ["tingling",              "tingling - Neurology"],
      ["dizziness",             "dizziness - Neurology"],
      ["vertigo",               "vertigo - Neurology"],
      ["stroke",                "stroke - Neurology"],
      ["neurologist",           "neurological - Neurology"],
      ["brain",                 "brain issue - Neurology"],

      // ── Pediatrics ──────────────────────────────────────────────────
      ["child fever",           "child fever - Pediatrics"],
      ["child cough",           "child cough - Pediatrics"],
      ["child specialist",      "child care - Pediatrics"],
      ["growth problem",        "growth issue - Pediatrics"],
      ["vaccination",           "vaccination - Pediatrics"],
      ["newborn",               "newborn care - Pediatrics"],
      ["pediatric",             "child health - Pediatrics"],
      ["infant",                "infant care - Pediatrics"],
      ["baby",                  "baby care - Pediatrics"],
      ["child",                 "child health - Pediatrics"],
      ["kid",                   "child health - Pediatrics"],
      ["children",              "child health - Pediatrics"],

      // ── Oncology ────────────────────────────────────────────────────
      ["breast cancer",         "breast cancer - Oncology"],
      ["lung cancer",           "lung cancer - Oncology"],
      ["blood cancer",          "blood cancer - Oncology"],
      ["chemotherapy",          "chemotherapy - Oncology"],
      ["radiation therapy",     "radiation - Oncology"],
      ["leukemia",              "leukemia - Oncology"],
      ["lymphoma",              "lymphoma - Oncology"],
      ["carcinoma",             "carcinoma - Oncology"],
      ["malignant",             "cancer - Oncology"],
      ["biopsy",                "biopsy - Oncology"],
      ["cancer",                "cancer - Oncology"],
      ["tumor",                 "tumor - Oncology"],
      ["lump",                  "lump - Oncology"],
      ["oncology",              "cancer - Oncology"],

      // ── Orthopedics ─────────────────────────────────────────────────
      ["lower back pain",       "lower back pain - Orthopedics"],
      ["sports injury",         "sports injury - Orthopedics"],
      ["slip disc",             "slip disc - Orthopedics"],
      ["spondylitis",           "spondylitis - Orthopedics"],
      ["osteoporosis",          "osteoporosis - Orthopedics"],
      ["knee pain",             "knee pain - Orthopedics"],
      ["knee problem",          "knee problem - Orthopedics"],
      ["shoulder pain",         "shoulder pain - Orthopedics"],
      ["joint pain",            "joint pain - Orthopedics"],
      ["bone pain",             "bone pain - Orthopedics"],
      ["back pain",             "back pain - Orthopedics"],
      ["neck pain",             "neck pain - Orthopedics"],
      ["wrist pain",            "wrist pain - Orthopedics"],
      ["ankle pain",            "ankle pain - Orthopedics"],
      ["foot pain",             "foot pain - Orthopedics"],
      ["hip pain",              "hip pain - Orthopedics"],
      ["fracture",              "fracture - Orthopedics"],
      ["broken bone",           "fracture - Orthopedics"],
      ["arthritis",             "arthritis - Orthopedics"],
      ["sciatica",              "sciatica - Orthopedics"],
      ["ligament",              "ligament injury - Orthopedics"],
      ["tendon",                "tendon injury - Orthopedics"],
      ["muscle pain",           "muscle pain - Orthopedics"],
      ["spine",                 "spinal issue - Orthopedics"],
      ["orthopedic",            "orthopedic - Orthopedics"],

      // ── Ophthalmology ───────────────────────────────────────────────
      ["blurry vision",         "blurry vision - Ophthalmology"],
      ["vision problem",        "vision problem - Ophthalmology"],
      ["eye infection",         "eye infection - Ophthalmology"],
      ["eye problem",           "eye problem - Ophthalmology"],
      ["eye pain",              "eye pain - Ophthalmology"],
      ["dry eyes",              "dry eyes - Ophthalmology"],
      ["watery eyes",           "watery eyes - Ophthalmology"],
      ["eye redness",           "eye redness - Ophthalmology"],
      ["conjunctivitis",        "conjunctivitis - Ophthalmology"],
      ["cataract",              "cataract - Ophthalmology"],
      ["glaucoma",              "glaucoma - Ophthalmology"],
      ["retina",                "retina - Ophthalmology"],
      ["squint",                "squint - Ophthalmology"],
      ["glasses",               "vision - Ophthalmology"],
      ["spectacles",            "vision - Ophthalmology"],
      ["ophthalmology",         "eye condition - Ophthalmology"],

      // ── Psychiatry ──────────────────────────────────────────────────
      ["panic attack",          "panic disorder - Psychiatry"],
      ["mental health",         "mental health - Psychiatry"],
      ["sleep problem",         "sleep disorder - Psychiatry"],
      ["mood disorder",         "mood disorder - Psychiatry"],
      ["eating disorder",       "eating disorder - Psychiatry"],
      ["substance abuse",       "addiction - Psychiatry"],
      ["schizophrenia",         "schizophrenia - Psychiatry"],
      ["bipolar",               "bipolar disorder - Psychiatry"],
      ["insomnia",              "insomnia - Psychiatry"],
      ["anxiety",               "anxiety - Psychiatry"],
      ["depression",            "depression - Psychiatry"],
      ["stress",                "stress - Psychiatry"],
      ["phobia",                "phobia - Psychiatry"],
      ["addiction",             "addiction - Psychiatry"],
      ["ocd",                   "OCD - Psychiatry"],
      ["ptsd",                  "PTSD - Psychiatry"],
      ["adhd",                  "ADHD - Psychiatry"],
      ["autism",                "Autism - Psychiatry"],
      ["attention deficit hyperactivity disorder", "ADHD - Psychiatry"],
      ["attention deficit",     "ADHD - Psychiatry"],
      ["counselling",           "counselling - Psychiatry"],
      ["therapy",               "therapy - Psychiatry"],
      ["psychiatry",            "psychiatric - Psychiatry"],
      ["psychologist",          "psychological - Psychiatry"],

      // ── Nephrology ──────────────────────────────────────────────────
      ["kidney failure",        "kidney failure - Nephrology"],
      ["kidney stone",          "kidney stone - Nephrology"],
      ["kidney infection",      "kidney infection - Nephrology"],
      ["kidney pain",           "kidney pain - Nephrology"],
      ["urine problem",         "urine problem - Nephrology"],
      ["proteinuria",           "proteinuria - Nephrology"],
      ["creatinine",            "kidney function - Nephrology"],
      ["dialysis",              "dialysis - Nephrology"],
      ["kidney",                "kidney - Nephrology"],
      ["nephrology",            "kidney - Nephrology"],

      // ── Gastroenterology ────────────────────────────────────────────
      ["stomach ache",          "stomach pain - Gastroenterology"],
      ["stomach pain",          "stomach pain - Gastroenterology"],
      ["fatty liver",           "fatty liver - Gastroenterology"],
      ["gallstone",             "gallstone - Gastroenterology"],
      ["hepatitis",             "hepatitis - Gastroenterology"],
      ["colonoscopy",           "colonoscopy - Gastroenterology"],
      ["endoscopy",             "endoscopy - Gastroenterology"],
      ["gastroenterology",      "gastrointestinal - Gastroenterology"],
      ["acidity",               "acidity - Gastroenterology"],
      ["gastric",               "gastric - Gastroenterology"],
      ["jaundice",              "jaundice - Gastroenterology"],
      ["constipation",          "constipation - Gastroenterology"],
      ["diarrhea",              "diarrhea - Gastroenterology"],
      ["bloating",              "bloating - Gastroenterology"],
      ["gas problem",           "gas - Gastroenterology"],
      ["vomiting",              "vomiting - Gastroenterology"],
      ["nausea",                "nausea - Gastroenterology"],
      ["digestion",             "digestion - Gastroenterology"],
      ["ulcer",                 "ulcer - Gastroenterology"],
      ["liver",                 "liver - Gastroenterology"],
      ["ibs",                   "IBS - Gastroenterology"],
      ["colitis",               "colitis - Gastroenterology"],

      // ── Endocrinology ───────────────────────────────────────────────
      ["hypoglycemia",          "hypoglycemia - Endocrinology"],
      ["weight gain",           "weight - Endocrinology"],
      ["weight loss",           "weight - Endocrinology"],
      ["diabetes",              "diabetes - Endocrinology"],
      ["thyroid",               "thyroid - Endocrinology"],
      ["hormone",               "hormonal - Endocrinology"],
      ["obesity",               "obesity - Endocrinology"],
      ["insulin",               "diabetes - Endocrinology"],
      ["adrenal",               "adrenal - Endocrinology"],

      // ── Pulmonology ─────────────────────────────────────────────────
      ["breathing problem",     "breathing - Pulmonology"],
      ["shortness of breath",   "breathlessness - Pulmonology"],
      ["chest congestion",      "chest congestion - Pulmonology"],
      ["breathlessness",        "breathlessness - Pulmonology"],
      ["tuberculosis",          "tuberculosis - Pulmonology"],
      ["pneumonia",             "pneumonia - Pulmonology"],
      ["bronchitis",            "bronchitis - Pulmonology"],
      ["pulmonology",           "lung condition - Pulmonology"],
      ["wheezing",              "wheezing - Pulmonology"],
      ["asthma",                "asthma - Pulmonology"],
      ["copd",                  "COPD - Pulmonology"],
      ["lung",                  "lung - Pulmonology"],
      ["cough",                 "cough - Pulmonology"],
      ["tb",                    "tuberculosis - Pulmonology"],

      // ── Gynaecology ─────────────────────────────────────────────────
      ["irregular periods",     "irregular periods - Gynaecology"],
      ["white discharge",       "discharge - Gynaecology"],
      ["period problem",        "period - Gynaecology"],
      ["gynecology",            "women's health - Gynaecology"],
      ["gynaecology",           "women's health - Gynaecology"],
      ["miscarriage",           "miscarriage - Gynaecology"],
      ["menopause",             "menopause - Gynaecology"],
      ["fertility",             "fertility - Gynaecology"],
      ["pregnancy",             "pregnancy - Gynaecology"],
      ["menstrual",             "menstrual - Gynaecology"],
      ["abortion",              "gynaecology - Gynaecology"],
      ["uterus",                "uterus - Gynaecology"],
      ["ovary",                 "ovary - Gynaecology"],
      ["pcod",                  "PCOD - Gynaecology"],
      ["pcos",                  "PCOS - Gynaecology"],
      ["ivf",                   "IVF - Gynaecology"],

      // ── ENT ─────────────────────────────────────────────────────────
      ["ear infection",         "ear infection - ENT"],
      ["ear problem",           "ear problem - ENT"],
      ["ear pain",              "ear pain - ENT"],
      ["hearing loss",          "hearing loss - ENT"],
      ["nasal congestion",      "nasal - ENT"],
      ["runny nose",            "runny nose - ENT"],
      ["sore throat",           "sore throat - ENT"],
      ["throat pain",           "throat pain - ENT"],
      ["sinusitis",             "sinusitis - ENT"],
      ["adenoids",              "adenoids - ENT"],
      ["voice problem",         "voice - ENT"],
      ["sneezing",              "sneezing - ENT"],
      ["tonsil",                "tonsillitis - ENT"],
      ["sinus",                 "sinusitis - ENT"],
      ["nose",                  "nasal - ENT"],
      ["ent",                   "ENT condition"],

      // ── Urology ─────────────────────────────────────────────────────
      ["urine infection",       "urine infection - Urology"],
      ["urinary problem",       "urinary - Urology"],
      ["incontinence",          "incontinence - Urology"],
      ["prostate",              "prostate - Urology"],
      ["bladder",               "bladder - Urology"],
      ["urologist",             "urological - Urology"],
      ["urology",               "urological - Urology"],
      ["uti",                   "UTI - Urology"],

      // ── Rheumatology ────────────────────────────────────────────────
      ["rheumatoid",            "rheumatoid arthritis - Rheumatology"],
      ["rheumatology",          "rheumatic - Rheumatology"],
      ["autoimmune",            "autoimmune - Rheumatology"],
      ["inflammation",          "inflammation - Rheumatology"],
      ["lupus",                 "lupus - Rheumatology"],
      ["gout",                  "gout - Rheumatology"],

      // ── Haematology ─────────────────────────────────────────────────
      ["blood problem",         "blood disorder - Haematology"],
      ["blood disorder",        "blood disorder - Haematology"],
      ["thalassemia",           "thalassemia - Haematology"],
      ["sickle cell",           "sickle cell - Haematology"],
      ["anaemia",               "anaemia - Haematology"],
      ["anemia",                "anaemia - Haematology"],
      ["haemoglobin",           "haemoglobin - Haematology"],
      ["hemoglobin",            "haemoglobin - Haematology"],
      ["platelet",              "platelet - Haematology"],

      // ── Vascular Surgery ────────────────────────────────────────────
      ["varicose vein",         "varicose vein - Vascular Surgery"],
      ["blood clot",            "blood clot - Vascular Surgery"],
      ["peripheral artery",     "vascular - Vascular Surgery"],
      ["vascular",              "vascular - Vascular Surgery"],
      ["dvt",                   "DVT - Vascular Surgery"],

      // ── Physiotherapy ───────────────────────────────────────────────
      ["physiotherapy",         "physiotherapy - Physiotherapy"],
      ["rehabilitation",        "rehabilitation - Physiotherapy"],
      ["exercise therapy",      "exercise therapy - Physiotherapy"],
      ["physio",                "physiotherapy - Physiotherapy"],

      // ── Nutrition / Dietetics ───────────────────────────────────────
      ["weight management",     "weight management - Nutrition"],
      ["dietician",             "diet - Nutrition"],
      ["nutritionist",          "nutrition - Nutrition"],
      ["nutrition",             "nutrition - Nutrition"],
      ["diet",                  "diet - Nutrition"],

      // ── Cosmetic / Plastic Surgery ──────────────────────────────────
      ["cosmetic surgery",      "cosmetic surgery - Plastic Surgery"],
      ["plastic surgery",       "plastic surgery - Plastic Surgery"],
      ["rhinoplasty",           "rhinoplasty - Plastic Surgery"],
      ["liposuction",           "liposuction - Plastic Surgery"],
      ["nose job",              "rhinoplasty - Plastic Surgery"],
      ["facelift",              "facelift - Plastic Surgery"],
      ["cosmetic",              "cosmetic - Plastic Surgery"],

      // ── General Medicine ────────────────────────────────────────────
      ["general checkup",       "general checkup - General Medicine"],
      ["routine checkup",       "routine checkup - General Medicine"],
      ["health checkup",        "health checkup - General Medicine"],
      ["blood test",            "blood test - General Medicine"],
      ["body ache",             "body ache - General Medicine"],
      ["body pain",             "body pain - General Medicine"],
      ["weakness",              "weakness - General Medicine"],
      ["fatigue",               "fatigue - General Medicine"],
      ["fever",                 "fever - General Medicine"],
      ["cold",                  "cold - General Medicine"],
      ["infection",             "infection - General Medicine"],
      ["flu",                   "flu - General Medicine"],
      ["checkup",               "checkup - General Medicine"],
      ["consultation",          "consultation - General Medicine"],
    ]

    for (const [kw, label] of symptomMap) {
      const regex = new RegExp(`\\b${kw}\\b`, "i")
      if (regex.test(lowerTranscript)) {
        symptomsOrReason = label
        break
      }
    }
    // If no keyword matched, pass the full transcript as the reason so Groq can infer
    if (!symptomsOrReason) {
      symptomsOrReason = transcript
    }

    // Relative date parsing (e.g. "tomorrow", "today", "monday", etc.)
    let requestedDate = null
    const today = new Date()
    
    if (lowerTranscript.includes("tomorrow")) {
      const tomorrow = new Date(today)
      tomorrow.setDate(today.getDate() + 1)
      requestedDate = tomorrow.toISOString().split("T")[0]
    } else if (lowerTranscript.includes("today")) {
      requestedDate = today.toISOString().split("T")[0]
    } else {
      // Find weekdays: "monday", "tuesday", etc.
      const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
      for (let i = 0; i < 7; i++) {
        if (lowerTranscript.includes(weekdays[i])) {
          const nextDay = new Date(today)
          const currentDayIdx = today.getDay()
          const targetDayIdx = i
          let daysToAdd = targetDayIdx - currentDayIdx
          if (daysToAdd <= 0) {
            daysToAdd += 7 // Next week's weekday
          }
          nextDay.setDate(today.getDate() + daysToAdd)
          requestedDate = nextDay.toISOString().split("T")[0]
          break
        }
      }
    }

    // Time parsing (e.g. "9 am", "2 pm", "10:00", etc.)
    let requestedTime = null
    const ampmMatch = lowerTranscript.match(/(\d{1,2})\s*(am|pm)/)
    const colonMatch = lowerTranscript.match(/(\d{1,2}):(\d{2})/)
    
    if (ampmMatch) {
      let hour = parseInt(ampmMatch[1], 10)
      const ampm = ampmMatch[2]
      if (ampm === "pm" && hour < 12) {
        hour += 12
      } else if (ampm === "am" && hour === 12) {
        hour = 0
      }
      requestedTime = `${hour.toString().padStart(2, "0")}:00`
    } else if (colonMatch) {
      let hour = parseInt(colonMatch[1], 10)
      requestedTime = `${hour.toString().padStart(2, "0")}:00`
    }

    return {
      serviceType,
      urgency,
      providerName,
      symptomsOrReason,
      requestedDate,
      requestedTime,
      notes: transcript,
    }
  }

  static async generateConversationalResponse(bookingInfo: any, availableSlots: any[]) {
    const serviceTypeText = bookingInfo.serviceType.replace("_", " ")
    const slotsCount = availableSlots.length

    if (slotsCount === 0) {
      return `I'm sorry, but I couldn't find any available ${serviceTypeText} appointments at the moment. Would you like to try a different service or time?`
    }

    const responses = [
      `Wonderful! I found ${slotsCount} available ${serviceTypeText} appointments. Here are your best options.`,
      `Great news! There are ${slotsCount} ${serviceTypeText} slots available. Let me show you the top choices.`,
      `Perfect! I've found ${slotsCount} ${serviceTypeText} appointments that work for you.`,
    ]

    return responses[Math.floor(Math.random() * responses.length)]
  }

  static async findOptimalSlots(booking: any, userId: string) {
    // Get available providers for the service type
    const { data: providers } = await supabase.from("providers").select("*").eq("service_type", booking.serviceType)

    if (!providers?.length) {
      throw new Error(`No providers found for ${booking.serviceType}`)
    }

    // Generate available slots for next 30 days
    const availableSlots = await this.generateAvailableSlots(providers, booking)

    // Use MCP to prioritize slots
    const prioritizedSlots = await ModelContextProtocol.prioritizeAppointmentOptions(availableSlots, userId)

    return prioritizedSlots.slice(0, 5) // Return top 5 options
  }

  private static async generateAvailableSlots(providers: any[], booking: any) {
    const slots = []
    const today = new Date()

    for (let i = 1; i <= 30; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)

      for (const provider of providers) {
        const dayName = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()
        const workingHours = provider.working_hours[dayName]

        if (workingHours) {
          const startHour = Number.parseInt(workingHours.start.split(":")[0])
          const endHour = Number.parseInt(workingHours.end.split(":")[0])

          for (let hour = startHour; hour < endHour; hour++) {
            // Check if slot is available (not booked)
            const { data: existingAppointment } = await supabase
              .from("appointments")
              .select("id")
              .eq("provider_id", provider.id)
              .eq("appointment_date", date.toISOString().split("T")[0])
              .eq("start_time", `${hour.toString().padStart(2, "0")}:00`)
              .single()

            if (!existingAppointment) {
              slots.push({
                provider_id: provider.id,
                provider_name: provider.name,
                provider_location: provider.location,
                date: date.toISOString().split("T")[0],
                start_time: `${hour.toString().padStart(2, "0")}:00`,
                end_time: `${(hour + 1).toString().padStart(2, "0")}:00`,
                availabilityScore: Math.random() * 0.5 + 0.5,
                urgency: booking.urgency,
              })
            }
          }
        }
      }
    }

    return slots
  }
}

// Agent-to-Agent Communication System
export class AgentCommunicationSystem {
  static async initiateA2AConflictResolution(appointmentId: string, conflictType: string) {
    const conflictMessage = {
      type: "conflict_detected",
      appointmentId,
      conflictType,
      timestamp: new Date().toISOString(),
      suggestedActions: this.generateLocalConflictResolutions(conflictType),
    }

    await supabase.from("agent_communications").insert({
      appointment_id: appointmentId,
      agent_type: "system_agent",
      message_type: "conflict_resolution",
      message_content: conflictMessage,
      priority_level: 4,
    })

    return conflictMessage
  }

  private static generateLocalConflictResolutions(conflictType: string) {
    const resolutions = {
      high_priority_booking: [
        "Notify provider of urgent appointment request",
        "Check for emergency time slots",
        "Offer expedited booking process",
      ],
      scheduling_conflict: [
        "Suggest alternative time slots",
        "Check provider availability",
        "Offer rescheduling options",
      ],
      default: ["Review appointment details", "Contact provider for confirmation", "Suggest alternative options"],
    }

    return resolutions[conflictType] || resolutions.default
  }

  static async processAgentMessage(agentType: string, messageType: string, content: any) {
    // Simple local response generation
    const responses = {
      conflict_resolution: `${agentType} has processed the ${messageType} and suggests reviewing the available options.`,
      booking_confirmation: `${agentType} confirms the booking request has been processed successfully.`,
      default: `${agentType} has received and processed the ${messageType} request.`,
    }

    return responses[messageType] || responses.default
  }
}
