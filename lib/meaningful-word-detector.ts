/**
 * Meaningful Word Detector
 * Highly optimized rule-based utility to filter out filler words,
 * conversational fluff, and polite framing in English/Hindi/Hinglish,
 * extracting only the core clinical medical meaning and keywords.
 */

export class MeaningfulWordDetector {
  // Conversational fluff & filler words to clean/strip
  private static FILLERS_ENGLISH = [
    /\b(umm|uhh|like|actually|basically|you\s*know|hello|hi|hey|greetings|dear|assistant|system|booking|appointment|scheduler|robot|ai|voice|agent)\b/gi,
    /\b(want\s*to\s*book|need\s*to\s*find|book\s*an\s*appointment|find\s*a\s*doctor|i\s*need\s*a|i\s*have\s*a|i\s*want\s*a|give\s*me\s*a|looking\s*for\s*a|show\s*me\s*a|can\s*you\s*please|could\s*you\s*please|please\s*find\s*me|help\s*me\s*to\s*find|get\s*me\s*an|arrange\s*a|schedule\s*an|i\s*would\s*like\s*to|do\s*you\s*have)\b/gi,
    /\b(please|kindly|sir|maam|madam|boss|friend|thanks|thank\s*you|regards|appreciate)\b/gi
  ];

  private static FILLERS_HINDI = [
    /\b(haan|accha|acha|matlab|toh|toh\s*phir|ki|hai|tha|raha|rahi|naam|bhaiya|didi|ji|kripya|aap|tum|mera|meri|mujhe|hum|hume|apne|ko|se|ka|ki|ke|me|mein|par)\b/gi,
    /\b(appointment\s*chahiye|appointment\s*chaheiye|book\s*karna\s*hai|doctor\s*se\s*milna\s*hai|dikhana\s*hai|dikhao|dikhaye|appointment\s*book|book\s*kar\s*do|bulao|le\s*chalo|dhundo|dhund\s*do|khoj\s*do|milo|milna\s*hai)\b/gi
  ];

  // Root medical terms indicating a meaningful healthcare query
  private static MEDICAL_ROOTS = [
    // General symptoms & categories
    "pain", "fever", "cold", "cough", "ache", "doctor", "hospital", "clinic", "dentist", "specialist",
    "heart", "cardiac", "chest", "bp", "pressure", "tooth", "teeth", "dental", "gum", "skin", "rash",
    "hair", "acne", "brain", "head", "migraine", "nerve", "child", "baby", "kid", "pediatric", "vaccine",
    "cancer", "tumor", "bone", "joint", "fracture", "spine", "ortho", "eye", "vision", "cataract", "mental",
    "anxiety", "stress", "sleep", "insomnia", "kidney", "urine", "stone", "stomach", "gastric", "liver",
    "digest", "diabetes", "thyroid", "hormone", "lung", "breath", "asthma", "tb", "pregnancy", "women",
    "period", "gynec", "ear", "nose", "throat", "ent", "sinus", "weakness", "checkup", "consult",
    "injury", "accident", "wound", "blood", "sugar", "diabetic", "swelling", "allergy", "infection",
    "physician", "surgeon", "consultant", "opd", "ward", "sprain", "burn", "flu", "check-up",

    // Specialty exact terms
    "ophthalmology", "dermatology", "cardiology", "neurology", "pediatrics", "oncology", "orthopedics",
    "psychiatry", "nephrology", "gastroenterology", "endocrinology", "pulmonology", "gynaecology",
    "urology", "rheumatology", "haematology", "physiotherapy", "nutrition", "diet", "plastic surgery",
    "ayurveda", "homeopathy", "diagnostics", "pathology", "radiology", "geriatrics", "sexology", "hepatology",

    // Hindi & Transliterated/native terms
    "dard", "bukhar", "sardi", "khansi", "haddi", "dil", "khoon", "sugar", "pet", "sir", "sar",
    "aankh", "kaan", "gala", "daant", "tvacha", "baal", "kamzor", "pathri", "saans", "dam", "khajli", "khujli",
    "gath", "rasoli", "chinta", "tension", "peshab", "chhati", "dast", "vomit", "vomting", "ulti",
    "दर्द", "बुखार", "सर्दी", "खांसी", "डॉक्टर", "अस्पताल", "हड्डी", "दिल", "खून", "पेट", "सिर", "आंँख",
    "कान", "गला", "दांत", "त्वचा", "बाल", "कमजोरी", "पथरी", "सांस", "दम"
  ];

  /**
   * Cleans the transcript by removing conversational fluff and fillers.
   */
  public static cleanTranscript(text: string): string {
    if (!text) return "";
    let cleaned = text;

    // Apply English filler cleaners
    for (const regex of this.FILLERS_ENGLISH) {
      cleaned = cleaned.replace(regex, " ");
    }

    // Apply Hindi filler cleaners
    for (const regex of this.FILLERS_HINDI) {
      cleaned = cleaned.replace(regex, " ");
    }

    // Normalize spacing
    return cleaned.replace(/\s+/g, " ").trim();
  }

  /**
   * Detects if the given text has a valid medical meaning (illness/symptoms/specialist/hospital request).
   * Supports multi-language detection.
   */
  public static detectMeaning(text: string, lang: string = "en-IN"): {
    isValid: boolean;
    cleanedText: string;
    detectedKeywords: string[];
    reason?: string;
  } {
    const raw = text || "";
    const cleaned = this.cleanTranscript(raw);
    const lowerCleaned = cleaned.toLowerCase();

    // Non-English languages are auto-passed on the frontend to avoid rigid English-based keyword validation
    if (lang !== "en-IN" && lang !== "en-US") {
      return {
        isValid: raw.trim().length >= 3,
        cleanedText: cleaned,
        detectedKeywords: [raw.trim()]
      };
    }

    // Extract matched medical keywords
    const detectedKeywords: string[] = [];
    for (const root of this.MEDICAL_ROOTS) {
      // Use boundary regex or direct contains for specific matching
      const regex = new RegExp(`\\b${root}\\b`, "i");
      if (regex.test(lowerCleaned) || lowerCleaned.includes(root)) {
        detectedKeywords.push(root);
      }
    }

    // Check validation constraints
    const isValid = detectedKeywords.length > 0 && cleaned.length >= 3;

    return {
      isValid,
      cleanedText: cleaned,
      detectedKeywords,
      reason: isValid 
        ? undefined 
        : "No clear medical symptom, doctor, or department terms were detected in the description. Please speak or type clearly about your specific condition."
    };
  }
}
