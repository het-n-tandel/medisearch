"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Mic, X, MapPin, ArrowRight, Volume2, Phone, Globe, Info, ArrowLeft, Search } from "lucide-react"
import { MeaningfulWordDetector } from "@/lib/meaningful-word-detector"

const INDIAN_LOCATIONS: Record<string, string[]> = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati", "Kurnool", "Kakinada", "Rajahmundry"],
  "Assam": ["Guwahati", "Dibrugarh", "Silchar", "Jorhat", "Nagaon", "Tinsukia"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga", "Purnia", "Arrah", "Begusarai"],
  "Delhi": ["New Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Jamnagar", "Bhavnagar", "Junagadh", "Gandhinagar", "Anand", "Bharuch", "Navsari", "Valsad", "Morbi", "Kutch"],
  "Haryana": ["Gurugram", "Faridabad", "Panipat", "Ambala", "Yamunanagar", "Rohtak", "Hisar", "Karnal"],
  "Himachal Pradesh": ["Shimla", "Dharamshala", "Solan", "Mandi"],
  "Jammu & Kashmir": ["Srinagar", "Jammu", "Anantnag", "Baramulla"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Deoghar", "Hazaribagh"],
  "Karnataka": ["Bangalore", "Mysore", "Mangalore", "Hubli-Dharwad", "Belgaum", "Gulbarga", "Davanagere", "Bellary", "Shimoga", "Udupi"],
  "Kerala": ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kollam", "Alappuzha", "Palakkad", "Kannur"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Gwalior", "Jabalpur", "Ujjain", "Sagar", "Dewas", "Satna"],
  "Maharashtra": ["Mumbai", "Pune", "Thane", "Nagpur", "Nashik", "Aurangabad", "Solapur", "Amravati", "Kolhapur", "Navi Mumbai", "Sangli", "Jalgaon", "Akola", "Latur"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Sambalpur", "Puri", "Balasore"],
  "Punjab": ["Amritsar", "Ludhiana", "Jalandhar", "Patiala", "Bathinda", "Mohali"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner", "Ajmer", "Alwar", "Bhilwara"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Vellore", "Erode"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Ramagundam", "Khammam"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Haldwani", "Roorkee", "Rudrapur"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Noida", "Ghaziabad", "Agra", "Varanasi", "Meerut", "Allahabad", "Bareilly", "Aligarh", "Moradabad", "Gorakhpur"],
  "West Bengal": ["Kolkata", "Howrah", "Asansol", "Siliguri", "Durgapur", "Bardhaman", "Malda", "Kharagpur"]
}

const SUPPORTED_LANGUAGES = [
  { code: "en-IN", name: "English (India)", native: "English" },
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "en-US", name: "English (US)", native: "English (US)" }
]

const isMedicalTranscriptValid = (text: string, lang: string): boolean => {
  return MeaningfulWordDetector.detectMeaning(text, lang).isValid;
};

const LOCALIZATIONS: Record<string, Record<string, string>> = {
  "en-IN": {
    step1Title: "Describe Your Medical Need",
    step1Desc: "Use voice or type your symptom or specialty needed",
    tapSpeak: "Tap to speak your medical need",
    listening: "🎙 Listening... speak now",
    heard: "Heard:",
    orType: "or type below",
    inputPlaceholder: "e.g. I need an orthopedic doctor for knee pain",
    go: "Go",
    step2Title: "Confirm Your Request",
    step2Desc: "Is this what you said? Confirm or re-record",
    weHeard: "We heard:",
    confirmProceed: "Confirm & Proceed",
    reRecord: "Re-record / Try Again",
    step3Title: "Choose Your Location",
    step3Desc: "Select your Indian state and city/district",
    selectState: "Select State",
    selectCity: "Select City/District",
    searchDoctors: "Search Doctors",
    back: "Back",
    resetWizard: "Reset Wizard",
    step4Title: "Doctor & Hospital Suggestions",
    step4Desc: "Browse real-world medical specialists matching your criteria",
    selectSlot: "Select Slot",
    viewWebsite: "View Website",
    step5Title: "OPD Schedule & Contact Hub",
    step5Desc: "Real-world contact and OPD information",
    realWorldInfo: "Real-World Information",
    hospitalClinic: "Hospital / Clinic",
    specialist: "Specialist",
    opdFee: "Consultation OPD Fee:",
    atReception: "₹500 - ₹1000 (At Reception)",
    reception: "Hospital Reception:",
    visitPortal: "Visit Official Hospital Portal",
    callNow: "Call Hospital Now",
    searchAnother: "Search Another Specialist",
    morningOPD: "Morning OPD Shift:",
    eveningOPD: "Evening OPD Shift:",
    keyServices: "Core Services Offered:"
  },
  "en-US": {
    step1Title: "Describe Your Medical Need",
    step1Desc: "Use voice or type your symptom or specialty needed",
    tapSpeak: "Tap to speak your medical need",
    listening: "🎙 Listening... speak now",
    heard: "Heard:",
    orType: "or type below",
    inputPlaceholder: "e.g. I need an orthopedic doctor for knee pain",
    go: "Go",
    step2Title: "Confirm Your Request",
    step2Desc: "Is this what you said? Confirm or re-record",
    weHeard: "We heard:",
    confirmProceed: "Confirm & Proceed",
    reRecord: "Re-record / Try Again",
    step3Title: "Choose Your Location",
    step3Desc: "Select your Indian state and city/district",
    selectState: "Select State",
    selectCity: "Select City/District",
    searchDoctors: "Search Doctors",
    back: "Back",
    resetWizard: "Reset Wizard",
    step4Title: "Doctor & Hospital Suggestions",
    step4Desc: "Browse real-world medical specialists matching your criteria",
    selectSlot: "Select Slot",
    viewWebsite: "View Website",
    step5Title: "OPD Schedule & Contact Hub",
    step5Desc: "Real-world contact and OPD information",
    realWorldInfo: "Real-World Information",
    hospitalClinic: "Hospital / Clinic",
    specialist: "Specialist",
    opdFee: "Consultation OPD Fee:",
    atReception: "₹500 - ₹1000 (At Reception)",
    reception: "Hospital Reception:",
    visitPortal: "Visit Official Hospital Portal",
    callNow: "Call Hospital Now",
    searchAnother: "Search Another Specialist",
    morningOPD: "Morning OPD Shift:",
    eveningOPD: "Evening OPD Shift:",
    keyServices: "Core Services Offered:"
  },
  "hi-IN": {
    step1Title: "अपनी चिकित्सा आवश्यकता बताएं",
    step1Desc: "अपनी लक्षण या आवश्यक विशेषता बोलें या लिखें",
    tapSpeak: "अपनी आवश्यकता बोलने के लिए टैप करें",
    listening: "🎙 सुन रहा हूँ... अब बोलें",
    heard: "सुना गया:",
    orType: "या नीचे लिखें",
    inputPlaceholder: "जैसे: मुझे घुटने के दर्द के लिए आर्थोपेडिक डॉक्टर चाहिए",
    go: "जाएं",
    step2Title: "अपने अनुरोध की पुष्टि करें",
    step2Desc: "क्या आपने यही कहा? पुष्टि करें या फिर से रिकॉर्ड करें",
    weHeard: "हमने सुना:",
    confirmProceed: "पुष्टि करें और आगे बढ़ें",
    reRecord: "फिर से रिकॉर्ड करें",
    step3Title: "अपना स्थान चुनें",
    step3Desc: "अपने भारतीय राज्य और शहर/जिले का चयन करें",
    selectState: "राज्य चुनें",
    selectCity: "शहर/जिला चुनें",
    searchDoctors: "डॉक्टर खोजें",
    back: "पीछे",
    resetWizard: "विज़ार्ड रीसेट करें",
    step4Title: "डॉक्टर और अस्पताल के सुझाव",
    step4Desc: "अपने मानदंडों से मेल खाने वाले वास्तविक डॉक्टरों को ब्राउज़ करें",
    selectSlot: "चयन करें",
    viewWebsite: "वेबसाइट देखें",
    step5Title: "ओपीडी अनुसूची और संपर्क हब",
    step5Desc: "वास्तविक संपर्क और ओपीडी जानकारी",
    realWorldInfo: "वास्तविक जानकारी",
    hospitalClinic: "अस्पताल / क्लिनिक",
    specialist: "विशेषज्ञ",
    opdFee: "ओपीडी परामर्श शुल्क:",
    atReception: "₹500 - ₹1000 (काउंटर पर)",
    reception: "अस्पताल रिसेप्शन:",
    visitPortal: "आधिकारिक अस्पताल पोर्टल पर जाएं",
    callNow: "अस्पताल को अभी कॉल करें",
    searchAnother: "दूसरा विशेषज्ञ खोजें",
    morningOPD: "सुबह की ओपीडी:",
    eveningOPD: "शाम की ओपीडी:",
    keyServices: "प्रमुख चिकित्सा सेवाएं:"
  },
  "mr-IN": {
    step1Title: "तुमची वैद्यकीय गरज सांगा",
    step1Desc: "तुमचे लक्षण किंवा आवश्यक विभाग बोला किंवा टाईप करा",
    tapSpeak: "बोलण्यासाठी स्पर्श करा",
    listening: "🎙 ऐकत आहे... आता बोला",
    heard: "ऐकले:",
    orType: "किंवा खाली टाईप करा",
    inputPlaceholder: "उदा: मला गुडघेदुखीसाठी ऑर्थोपेडिक डॉक्टर हवे आहेत",
    go: "जा",
    step2Title: "तुमच्या विनंतीची खात्री करा",
    step2Desc: "तुम्ही हेच बोललात का? खात्री करा किंवा पुन्हा रेकॉर्ड करा",
    weHeard: "आम्ही ऐकले:",
    confirmProceed: "खात्री करा आणि पुढे जा",
    reRecord: "पुन्हा रेकॉर्ड करा",
    step3Title: "तुमचे ठिकाण निवडा",
    step3Desc: "तुमचे भारतीय राज्य आणि शहर/जिल्हा निवडा",
    selectState: "राज्य निवडा",
    selectCity: "शहर/जिल्हा निवडा",
    searchDoctors: "डॉक्टर शोधा",
    back: "मागे",
    resetWizard: "रीसेट करा",
    step4Title: "डॉक्टर आणि रुग्णालय सुचवणे",
    step4Desc: "तुमच्या आवश्यकतेनुसार सर्वोत्तम रुग्णालय निवडा",
    selectSlot: "निवडा",
    viewWebsite: "वेबसाइट पहा",
    step5Title: "ओपीडी वेळापत्रक आणि संपर्क केंद्र",
    step5Desc: "वास्तविक संपर्क आणि ओपीडी माहिती",
    realWorldInfo: "वास्तविक माहिती",
    hospitalClinic: "रुग्णालय / क्लिनिक",
    specialist: "विशेषज्ञ",
    opdFee: "ओपीडी सल्ला फी:",
    atReception: "₹५०० - ₹१००० (रिसेप्शनवर)",
    reception: "रुग्णालय रिसेप्शन:",
    visitPortal: "अधिकृत रुग्णालय पोर्टलला भेट द्या",
    callNow: "रुग्णालयाला कॉल करा",
    searchAnother: "इतर विशेषज्ञ शोधा",
    morningOPD: "सकाळची ओपीडी:",
    eveningOPD: "संध्याकाळची ओपीडी:",
    keyServices: "प्रमुख वैद्यकीय सेवा:"
  },
  "gu-IN": {
    step1Title: "તમારી તબીબી જરૂરિયાત જણાવો",
    step1Desc: "તમારા લક્ષણ અથવા જરૂરી વિભાગ બોલો અથવા ટાઈપ કરો",
    tapSpeak: "બોલવા માટે ટેપ કરો",
    listening: "🎙 સાંભળી રહ્યા છીએ... હવે બોલો",
    heard: "સાંભળ્યું:",
    orType: "અથવા નીચે ટાઈપ કરો",
    inputPlaceholder: "દા.ત. મને ઘૂંટણના દુખાવા માટે ઓર્થોપેડિક ડોક્ટર જોઈએ છે",
    go: "જાઓ",
    step2Title: "તમારી વિનંતીની ખાતરી કરો",
    step2Desc: "શું તમે આ જ કહ્યું? ખાતરી કરો અથવા ફરીથી રેકોર્ડ કરો",
    weHeard: "અમે સાંભળ્યું:",
    confirmProceed: "ખાતરી કરો અને આગળ વધો",
    reRecord: "ફરીથી રેકોર્ડ કરો",
    step3Title: "તમારું સ્થાન પસંદ કરો",
    step3Desc: "તમારા ભારતીય રાજ્ય અને શહેર/જીલ્લાની પસંદગી કરો",
    selectState: "રાજ્ય પસંદ કરો",
    selectCity: "શહેર/જીલ્લો પસંદ કરો",
    searchDoctors: "ડોક્ટર શોધો",
    back: "પાછા જાઓ",
    resetWizard: "રીસેટ કરો",
    step4Title: "ડોક્ટર અને હોસ્પિટલના સૂચનો",
    step4Desc: "તમારા માપદંડ સાથે મેળ ખાતા વાસ્તવિક ડોકટરો જુઓ",
    selectSlot: "પસંદ કરો",
    viewWebsite: "વેબસાઈટ જુઓ",
    step5Title: "ઓપીડી સમયપત્રક અને સંપર્ક કેન્દ્ર",
    step5Desc: "વાસ્તવિક સંપર્ક અને ઓપીડી માહિતી",
    realWorldInfo: "વાસ્તવિક માહિતી",
    hospitalClinic: "હોસ્પિટલ / ક્લિનિક",
    specialist: "નિષ્ણાત ડોક્ટર",
    opdFee: "ઓપીડી પરામર્શ ફી:",
    atReception: "₹૫૦૦ - ₹૧૦૦૦ (કાઉન્ટર પર)",
    reception: "હોસ્પિટલ રિસેપ્શન:",
    visitPortal: "સત્તાવાર હોસ્પિટલ પોર્ટલની મુલાકાત લો",
    callNow: "હોસ્પિટલને કોલ કરો",
    searchAnother: "બીજા નિષ્ણાત શોધો",
    morningOPD: "સવારની ઓપીડી શિફ્ટ:",
    eveningOPD: "સાંજની ઓપીડી શિફ્ટ:",
    keyServices: "મુખ્ય તબીબી સેવાઓ:"
  }
};

export default function HomePage() {
  const [showWizard, setShowWizard] = useState(false)
  const [selectedLang, setSelectedLang] = useState("en-IN")
  const [dialHour, setDialHour] = useState(9)
  const [dialMinute, setDialMinute] = useState(0)
  const [dialMeridiem, setDialMeridiem] = useState<"AM" | "PM">("AM")
  const [activeStep, setActiveStep] = useState(1)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [error, setError] = useState("")
  const [aiResponse, setAiResponse] = useState("")
  const [slots, setSlots] = useState<any[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isFetchingDetails, setIsFetchingDetails] = useState(false)

  const [selectedState, setSelectedState] = useState("Maharashtra")
  const [selectedCity, setSelectedCity] = useState("Mumbai")
  const [cityInputFocus, setCityInputFocus] = useState(false)

  const [selectedProvider, setSelectedProvider] = useState<any | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>("")
  const [selectedSlot, setSelectedSlot] = useState<any | null>(null)
  const [bookedAppointment, setBookedAppointment] = useState<any>(null)
  const [providerSearchTerm, setProviderSearchTerm] = useState("")
  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false)

  const isValidIndianPhone = (phoneStr: string): boolean => {
    if (!phoneStr) return false;
    const cleaned = phoneStr.replace(/\D/g, "");
    if (cleaned.length === 10) {
      return /^[6-9]\d{9}$/.test(cleaned);
    }
    if (cleaned.length === 12 && cleaned.startsWith("91")) {
      return /^[6-9]\d{9}$/.test(cleaned.slice(2));
    }
    if (cleaned.length === 11 && cleaned.startsWith("0")) {
      return /^[6-9]\d{9}$/.test(cleaned.slice(1));
    }
    return false;
  };

  const getObfuscatedPhone = (phoneStr: string): string => {
    if (!phoneStr) return "";
    const digits = phoneStr.replace(/\D/g, "");
    if (digits.length < 5) return "•••••";
    let digitIndex = 0;
    const totalDigits = digits.length;
    return phoneStr.split("").map(char => {
      if (/\d/.test(char)) {
        digitIndex++;
        if (digitIndex > totalDigits - 5) {
          return "•";
        }
      }
      return char;
    }).join("");
  };

  const isValidConsultationFee = (feeStr: string | number | null | undefined): boolean => {
    if (feeStr === undefined || feeStr === null) return false;
    if (typeof feeStr === "number") {
      return feeStr >= 100 && feeStr <= 5000;
    }
    const cleanStr = String(feeStr).trim();
    if (!cleanStr) return false;
    const numbers = cleanStr.match(/\d+/g);
    if (!numbers || numbers.length === 0) return false;
    return numbers.every(numStr => {
      const val = parseInt(numStr, 10);
      return val >= 100 && val <= 5000;
    });
  };

  const TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440001"
  const recognitionRef = useRef<any>(null)
  const silenceTimerRef = useRef<any>(null)
  const latestTranscriptRef = useRef("")

  const t = (key: string): string => {
    const dict = LOCALIZATIONS[selectedLang] || LOCALIZATIONS["en-IN"];
    return dict[key] || LOCALIZATIONS["en-IN"][key] || "";
  };

  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const availableCities = INDIAN_LOCATIONS[selectedState]
    if (availableCities && availableCities.length > 0) {
      setSelectedCity(availableCities[0])
    }
  }, [selectedState])

  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = "en-US"
      utterance.rate = 1.0
      window.speechSynthesis.speak(utterance)
    }
  }

  const startVoiceBooking = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop()
      setIsListening(false)
      return
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError("Web Speech API is not supported in this browser. Please use Chrome or Safari.")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = selectedLang
    recognitionRef.current = recognition

    setIsListening(true)
    setError("")
    setTranscript("")
    latestTranscriptRef.current = ""

    recognition.onresult = (event: any) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      let finalTranscript = ""
      let interimTranscript = ""
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript
        else interimTranscript += event.results[i][0].transcript
      }
      const currentText = finalTranscript + interimTranscript
      if (currentText.trim()) {
        setTranscript(currentText)
        latestTranscriptRef.current = currentText
      }
      silenceTimerRef.current = setTimeout(() => {
        recognition.stop()
      }, 2500)
    }

    recognition.onerror = (event: any) => {
      if (event.error === "no-speech") {
        setError("No speech detected. Please try again.")
      } else if (event.error === "service-not-allowed") {
        if (selectedLang !== "en-IN" && selectedLang !== "en-US") {
          const langObj = SUPPORTED_LANGUAGES.find(l => l.code === selectedLang);
          const langName = langObj ? `${langObj.native} (${langObj.name})` : "your selected language";
          setError(`Voice recognition in ${langName} is not supported by your current browser (e.g. Brave or Safari). You can still type your symptoms in ${langObj?.native || "this language"} in the box below (it will be translated automatically), or switch to English for voice search.`);
        } else {
          setError("Microphone service is blocked or not allowed. Please check your browser's site permissions, operating system privacy settings, or try another browser (e.g. Google Chrome).");
        }
      } else if (event.error === "not-allowed") {
        setError("Microphone permission was denied. Please click the camera/microphone icon in your browser address bar to allow access.")
      } else if (event.error === "network") {
        setError("Speech recognition requires an active internet connection. Please verify your network and try again.")
      } else {
        setError(`Microphone error: ${event.error}`)
      }
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      const spokenText = latestTranscriptRef.current.trim()
      if (spokenText) {
        if (isMedicalTranscriptValid(spokenText)) {
          setActiveStep(2)
        } else {
          setError("No medical keywords or symptoms detected. Please speak clearly about your symptom or specialty. Auto-retrying in 2 seconds...")
          setTranscript("")
          latestTranscriptRef.current = ""
          setTimeout(() => {
            startVoiceBooking()
          }, 2000)
        }
      }
    }

    recognition.start()
  }

  const handleManualSubmit = (text: string) => {
    if (!text.trim()) return
    if (isMedicalTranscriptValid(text)) {
      setTranscript(text.trim())
      setError("")
      setActiveStep(2)
    } else {
      setError("Please enter a valid symptom or medical term (e.g. 'chest pain', 'fever').")
    }
  }

  const handleTranscriptConfirm = () => setActiveStep(3)
  const handleTranscriptReject = () => { setTranscript(""); setActiveStep(1) }

  const handleSearchDoctors = async () => {
    if (!selectedCity.trim()) { setError("Please select a City/District."); return }
    setIsAnalyzing(true)
    setError("")
    setSlots([])
    setSelectedProvider(null)
    setSelectedDate("")
    setSelectedSlot(null)
    try {
      const response = await fetch("/api/voice-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, userId: TEST_USER_ID, state: selectedState, city: selectedCity.trim() }),
      })
      const data = await response.json()
      if (data.success) {
        setAiResponse(data.aiResponse)
        setSlots(data.availableSlots || [])
        speakText(data.aiResponse)
        setActiveStep(4)
      } else {
        setError(data.error || "Failed to analyze your request.")
      }
    } catch {
      setError("Failed to search clinics. Please try again.")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleSelectProvider = async (provider: any) => {
    setIsFetchingDetails(true)
    setError("")
    try {
      const locParts = provider.provider_location.split(",")
      const hospitalName = locParts[0]?.trim() || provider.provider_location
      const specialtyMatch = provider.provider_name.match(/\(([^)]+)\)/)
      const specialty = specialtyMatch 
        ? specialtyMatch[1] 
        : (provider.provider_name.includes("Department") 
            ? provider.provider_name.replace("Department", "").trim() 
            : (provider.provider_name.includes("OPD") 
                ? provider.provider_name.replace("OPD", "").trim() 
                : provider.provider_name || provider.serviceType))

      const response = await fetch("/api/provider-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerName: hospitalName,
          location: provider.provider_location,
          specialty: specialty,
          provider: provider
        })
      })

      const data = await response.json()
      if (data.success && data.details) {
        const merged = {
          ...provider,
          contact_number: data.details.contact_number,
          website_url: data.details.website_url,
          provider_name: data.details.specialist,
          consultation_fee: data.details.consultation_fee,
          morning_shift: data.details.morning_shift,
          evening_shift: data.details.evening_shift,
          facility_type: data.details.facility_type,
          google_rating: data.details.google_rating,
          landmark: data.details.landmark,
          services: data.details.services,
          description: data.details.description
        }
        setIsPhoneRevealed(false)
        setBookedAppointment(merged)
        setActiveStep(5)
      } else {
        setIsPhoneRevealed(false)
        setBookedAppointment(provider)
        setActiveStep(5)
      }
    } catch (err) {
      console.error("Failed to fetch detailed provider info:", err)
      setIsPhoneRevealed(false)
      setBookedAppointment(provider)
      setActiveStep(5)
    } finally {
      setIsFetchingDetails(false)
    }
  }

  const handleConfirmTiming = (slot: any) => {
    if (!slot) return
    setIsPhoneRevealed(false)
    setBookedAppointment(slot)
    speakText(`Real world information loaded for ${slot.provider_name} at ${slot.provider_location}. You can call them directly at ${slot.contact_number}.`)
    setActiveStep(5)
  }

  const handleResetWizard = () => {
    setTranscript("")
    setSlots([])
    setAiResponse("")
    setIsPhoneRevealed(false)
    setBookedAppointment(null)
    setSelectedProvider(null)
    setSelectedDate("")
    setSelectedSlot(null)
    setActiveStep(1)
  }

  const suggestedCities = INDIAN_LOCATIONS[selectedState]?.filter(c =>
    c.toLowerCase().includes(selectedCity.toLowerCase())
  ) || []

  const uniqueProviders = slots.reduce((acc: any[], slot: any) => {
    if (!acc.some(p => p.provider_id === slot.provider_id)) {
      acc.push({
        provider_id: slot.provider_id,
        provider_name: slot.provider_name,
        provider_location: slot.provider_location,
        website_url: slot.website_url,
        contact_number: slot.contact_number,
        serviceType: slot.serviceType,
        urgency: slot.urgency
      })
    }
    return acc
  }, [])

  const filteredProviders = useMemo(() => {
    if (!providerSearchTerm.trim()) return uniqueProviders;
    const term = providerSearchTerm.toLowerCase();
    return uniqueProviders.filter(prov => {
      const name = prov.provider_name.toLowerCase();
      const loc = prov.provider_location.toLowerCase();
      return name.includes(term) || loc.includes(term);
    });
  }, [uniqueProviders, providerSearchTerm]);

  const providerDates = selectedProvider ? Array.from(new Set(
    slots.filter(s => s.provider_id === selectedProvider.provider_id).map(s => s.date)
  )).sort() as string[] : []

  const providerTimes = useMemo(() => {
    return selectedProvider && selectedDate ? slots
      .filter(s => s.provider_id === selectedProvider.provider_id && s.date === selectedDate)
      .filter(s => {
        const todayStr = (() => {
          const d = new Date()
          const year = d.getFullYear()
          const month = String(d.getMonth() + 1).padStart(2, '0')
          const day = String(d.getDate()).padStart(2, '0')
          return `${year}-${month}-${day}`
        })()
        
        if (s.date === todayStr) {
          const now = new Date()
          const currentHour = now.getHours()
          const currentMinute = now.getMinutes()
          const [slotHour, slotMin] = s.start_time.split(":").map(Number)
          return slotHour > currentHour || (slotHour === currentHour && slotMin > currentMinute)
        }
        return true
      })
      .sort((a, b) => a.start_time.localeCompare(b.start_time)) : []
  }, [slots, selectedProvider, selectedDate])

  useEffect(() => {
    if (selectedProvider) {
      if (providerTimes.length > 0) {
        const activeSlot = selectedSlot || providerTimes[0]
        const [h, m] = activeSlot.start_time.split(":").map(Number)
        const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h
        const meridiem = h >= 12 ? "PM" : "AM"
        setDialHour(h12)
        setDialMinute(m)
        setDialMeridiem(meridiem)
        if (!selectedSlot) {
          setSelectedSlot(activeSlot)
        }
      } else {
        const defaultHour12 = 9
        const defaultMin = 0
        const defaultMeridiem = "AM"
        setDialHour(defaultHour12)
        setDialMinute(defaultMin)
        setDialMeridiem(defaultMeridiem)
        
        let h24 = defaultHour12
        if (defaultMeridiem === "PM" && defaultHour12 < 12) h24 += 12
        if (defaultMeridiem === "AM" && defaultHour12 === 12) h24 = 0
        const timeStr = `${h24.toString().padStart(2, "0")}:${defaultMin.toString().padStart(2, "0")}`
        
        const newSlot = {
          provider_id: selectedProvider.provider_id,
          provider_name: selectedProvider.provider_name,
          provider_location: selectedProvider.provider_location,
          website_url: selectedProvider.website_url,
          contact_number: selectedProvider.contact_number,
          serviceType: selectedProvider.serviceType,
          urgency: selectedProvider.urgency,
          date: selectedDate,
          start_time: timeStr
        }
        setSelectedSlot(newSlot)
      }
    }
  }, [selectedProvider, selectedDate, providerTimes])

  const updateSlotFromDial = (h12: number, min: number, meridiem: "AM" | "PM") => {
    let h24 = h12
    if (meridiem === "PM" && h12 < 12) h24 += 12
    if (meridiem === "AM" && h12 === 12) h24 = 0
    const timeStr = `${h24.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`
    
    const match = providerTimes.find(s => s.start_time.startsWith(timeStr.substring(0, 5)))
    if (match) {
      setSelectedSlot(match)
    } else if (selectedProvider) {
      const newSlot = {
        provider_id: selectedProvider.provider_id,
        provider_name: selectedProvider.provider_name,
        provider_location: selectedProvider.provider_location,
        website_url: selectedProvider.website_url,
        contact_number: selectedProvider.contact_number,
        serviceType: selectedProvider.serviceType,
        urgency: selectedProvider.urgency,
        date: selectedDate,
        start_time: timeStr
      }
      setSelectedSlot(newSlot)
    }
  }

  const changeDialTime = (slot: any) => {
    if (!slot) return
    const [h, m] = slot.start_time.split(":").map(Number)
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h
    const meridiem = h >= 12 ? "PM" : "AM"
    setDialHour(h12)
    setDialMinute(m)
    setDialMeridiem(meridiem)
    setSelectedSlot(slot)
  }

  const STEPS = [
    { num: 1, label: "Describe" },
    { num: 2, label: "Confirm" },
    { num: 3, label: "Location" },
    { num: 4, label: "Suggestions" },
    { num: 5, label: "Info Hub" }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4ca1af]/10 via-white to-[#ffcc00]/10 text-slate-900">

      {/* ── HEADER ── */}
      <div className="backdrop-blur-md bg-white/90 border-b border-[#4ca1af]/20 sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {showWizard && (
              <button 
                onClick={() => {
                  setShowWizard(false)
                  handleResetWizard()
                }}
                className="mr-1 py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-all"
              >
                ← Home
              </button>
            )}
            <img src="/medi_search_logo.png" alt="MediSearch Logo" className="w-10 h-10 object-contain rounded-xl shadow-md border border-[#4ca1af]/20 bg-white" />
            <div>
              <h1 className="text-xl font-bold text-[#4ca1af] tracking-tight">MediSearch</h1>
              <p className="text-[10px] text-slate-500 font-medium">Real-World Healthcare Directory</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="bg-[#4ca1af]/10 text-[#4ca1af] border border-[#4ca1af]/30 text-xs font-semibold px-3 py-1">
              All India
            </Badge>
            {!showWizard && (
              <Button 
                onClick={() => setShowWizard(true)}
                className="bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white font-bold py-1.5 px-4 rounded-xl text-xs shadow-sm border-0 h-8"
              >
                Launch Search
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      {!showWizard ? (
        <div className="max-w-5xl mx-auto px-6 py-12 md:py-20 space-y-16">
          {/* Hero Content + Mockup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left side text */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <Badge className="bg-[#4ca1af]/10 text-[#4ca1af] border border-[#4ca1af]/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full">
                ✨ Voice-Powered Directory Search
              </Badge>
              <h2 className="text-3xl md:text-5xl font-extrabold text-slate-800 leading-tight tracking-tight">
                Find Verified <span className="text-[#4ca1af]">Hospitals &amp; OPDs</span> in Real-Time
              </h2>
              <p className="text-slate-600 text-sm md:text-base leading-relaxed max-w-xl">
                Simply speak or type your symptoms. Our advanced voice AI understands your medical need, determines clinic urgency, and matches you with real-time OPD shifts across all Indian states and districts — 100% free.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Button 
                  onClick={() => setShowWizard(true)}
                  className="bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white font-bold text-sm px-6 py-3 h-12 rounded-xl shadow-lg border-0 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-95"
                >
                  <Mic className="w-4 h-4" />
                  Launch Voice Search
                </Button>
                <a href="#how-it-works" className="h-12 flex items-center justify-center">
                  <Button variant="outline" className="border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-6 h-12 rounded-xl text-sm transition-all">
                    How it Works
                  </Button>
                </a>
              </div>
            </div>

            {/* Right side Mockup Container */}
            <div className="lg:col-span-5 relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-[#4ca1af]/20 to-[#ffcc00]/20 blur-3xl rounded-full" />
              
              {/* Simulated UI Mockup */}
              <Card className="relative border border-slate-200 bg-white/80 backdrop-blur-md shadow-2xl rounded-3xl overflow-hidden max-w-md mx-auto">
                <div className="bg-[#4ca1af]/15 border-b border-[#4ca1af]/10 px-4 py-3 flex justify-between items-center">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff867a]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffcc00]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[10px] font-bold text-[#4ca1af] uppercase tracking-wider">MediSearch Live Preview</span>
                </div>
                
                <CardContent className="p-5 space-y-4">
                  {/* Step 1 Preview */}
                  <div className="space-y-3">
                    <div className="flex justify-center">
                      <div className="w-14 h-14 bg-gradient-to-br from-[#4ca1af] to-[#4ca1af]/70 rounded-full flex items-center justify-center shadow-lg">
                        <Mic className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <div className="bg-[#4ca1af]/5 border border-[#4ca1af]/10 rounded-2xl p-3 text-xs text-left">
                      <p className="text-[#4ca1af] font-bold uppercase tracking-widest text-[9px] mb-0.5">Voice Input</p>
                      <p className="text-slate-700 italic font-medium leading-relaxed">
                        "I'm feeling severe pain in my lower stomach since morning, looking for an emergency consult in Mumbai."
                      </p>
                    </div>
                  </div>

                  {/* Simulated Clinic Card */}
                  <div className="border border-slate-100 bg-slate-50/50 rounded-xl p-3.5 space-y-2 text-left">
                    <div className="flex justify-between items-start gap-1">
                      <h4 className="font-bold text-xs text-slate-800">Apollo Spectra Hospital</h4>
                      <Badge className="bg-[#ffcc00]/20 text-[#4ca1af] border border-[#ffcc00]/30 text-[9px] font-semibold scale-90 origin-right">
                        Verified OPD
                      </Badge>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-snug flex items-start gap-1">
                      <MapPin className="w-3 h-3 text-[#ff867a] shrink-0 mt-0.5" />
                      Chembur, Mumbai, Maharashtra
                    </p>
                    <div className="h-px bg-slate-200 my-1" />
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-500">OPD Shift: <span className="font-semibold text-slate-700">09:00 AM - 01:00 PM</span></span>
                      <span className="font-bold text-emerald-600">Active Now</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Statistics Strip */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-md">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-200">
              <div className="space-y-1">
                <p className="text-3xl md:text-4xl font-extrabold text-[#4ca1af]">28+</p>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Indian States Covered</p>
              </div>
              <div className="space-y-1 pt-4 md:pt-0">
                <p className="text-3xl md:text-4xl font-extrabold text-[#4ca1af]">700+</p>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Districts Included</p>
              </div>
              <div className="space-y-1 pt-4 md:pt-0">
                <p className="text-3xl md:text-4xl font-extrabold text-[#ffcc00]">Real-Time</p>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">OPD Duty Status</p>
              </div>
              <div className="space-y-1 pt-4 md:pt-0">
                <p className="text-3xl md:text-4xl font-extrabold text-emerald-600">₹0</p>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Service Booking Fees</p>
              </div>
            </div>
          </div>

          {/* Key Advantages Grid */}
          <div className="space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Engineered for Reliable Healthcare Access</h3>
              <p className="text-xs text-slate-500">Commercial aggregators prioritize paid sponsorships. MediSearch prioritizes clinical truth.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Feature 1 */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow text-left space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#4ca1af]/10 flex items-center justify-center">
                  <Mic className="w-5 h-5 text-[#4ca1af]" />
                </div>
                <h4 className="font-bold text-slate-800 text-sm tracking-tight">Hands-Free Voice Search</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Speak comfortably in your natural phrasing. Our integrated voice model parses complex symptoms, maps medical jargon, and matches appropriate doctors.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow text-left space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#ffcc00]/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-[#ffcc00]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="font-bold text-slate-800 text-sm tracking-tight">Active OPD Duty Tracking</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Avoid showing up during closed shifts. MediSearch verifies real-world doctor attendance and displays active consultation slots dynamically.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow text-left space-y-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h4 className="font-bold text-slate-800 text-sm tracking-tight">100% Bias-Free Listings</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  No hidden marketing commissions, zero listing prioritization. We provide direct reception numbers and official patient portals for direct coordination.
                </p>
              </div>
            </div>
          </div>

          {/* Workflow Section */}
          <div id="how-it-works" className="space-y-8 scroll-mt-24 border-t border-slate-200 pt-16">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h3 className="text-2xl font-bold text-slate-800 tracking-tight">How the Directory Connects You</h3>
              <p className="text-xs text-slate-500">Four simple steps to access direct healthcare contact schedules.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2 text-left bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                <div className="text-sm font-extrabold text-[#4ca1af] tracking-wider uppercase">Step 01</div>
                <h4 className="font-bold text-slate-800 text-xs">Describe Symptoms</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Describe what you feel via speech or type normal symptoms (e.g. "persistent fever and cold").</p>
              </div>
              <div className="space-y-2 text-left bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                <div className="text-sm font-extrabold text-[#4ca1af] tracking-wider uppercase">Step 02</div>
                <h4 className="font-bold text-slate-800 text-xs">Verify Transcript</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Review the voice-transcribed medical request to ensure clinical inputs match your spoken needs.</p>
              </div>
              <div className="space-y-2 text-left bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                <div className="text-sm font-extrabold text-[#ffcc00] tracking-wider uppercase">Step 03</div>
                <h4 className="font-bold text-slate-800 text-xs">Confirm Location</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Select any state and local district in India to narrow the search down to clinics in your proximity.</p>
              </div>
              <div className="space-y-2 text-left bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                <div className="text-sm font-extrabold text-[#ff867a] tracking-wider uppercase">Step 04</div>
                <h4 className="font-bold text-slate-800 text-xs">Call and Consult</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Obtain official verified hospital reception desks, active slots, guidelines, and consult fee estimates.</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 relative min-h-[500px]">
          {/* Deep Detail Fetch Loading Overlay */}
          {isFetchingDetails && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 rounded-3xl flex flex-col items-center justify-center space-y-4 transition-all duration-300">
              <div className="w-16 h-16 rounded-full bg-[#4ca1af]/10 border border-[#4ca1af]/30 flex items-center justify-center shadow-lg relative">
                <span className="absolute inset-0 w-full h-full rounded-full border-2 border-t-[#4ca1af] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                <Globe className="w-6 h-6 text-[#4ca1af] animate-pulse" />
              </div>
              <div className="text-center space-y-1">
                <h4 className="font-extrabold text-slate-800 text-sm tracking-tight">Retrieving Verified Contact &amp; Doctor Info...</h4>
                <p className="text-xs text-slate-500 max-w-[300px] mx-auto px-4">AI is searching the web to extract direct hospital desk numbers, active specialists, and consult fee estimates.</p>
              </div>
            </div>
          )}

        {/* Progress Steps */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            {STEPS.map((step, i) => (
              <div key={step.num} className="flex items-center">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    activeStep > step.num
                      ? "bg-[#4ca1af] text-white"
                      : activeStep === step.num
                        ? "bg-[#ffcc00] text-slate-900 ring-2 ring-[#ffcc00]/40"
                        : "bg-slate-100 text-slate-400"
                  }`}>
                    {activeStep > step.num ? "✓" : step.num}
                  </div>
                  <span className={`text-[10px] font-medium hidden sm:block ${activeStep === step.num ? "text-[#4ca1af]" : "text-slate-400"}`}>
                    {step.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`h-0.5 w-8 sm:w-16 mx-1 rounded transition-all ${activeStep > step.num ? "bg-[#4ca1af]" : "bg-slate-200"}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Banner */}
        <div className="bg-gradient-to-r from-[#4ca1af]/10 to-[#ffcc00]/10 border border-[#4ca1af]/20 rounded-2xl px-6 py-4">
          <p className="text-xs font-bold text-[#4ca1af] uppercase tracking-widest mb-0.5">
            Step {activeStep} of 5
          </p>
          <h2 className="text-lg font-bold text-slate-800">
            {activeStep === 1 && t("step1Title")}
            {activeStep === 2 && t("step2Title")}
            {activeStep === 3 && t("step3Title")}
            {activeStep === 4 && t("step4Title")}
            {activeStep === 5 && t("step5Title")}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeStep === 1 && t("step1Desc")}
            {activeStep === 2 && t("step2Desc")}
            {activeStep === 3 && t("step3Desc")}
            {activeStep === 4 && t("step4Desc")}
            {activeStep === 5 && t("step5Desc")}
          </p>
        </div>

        {/* ── STEP 1: VOICE / TEXT INPUT ── */}
        {activeStep === 1 && (
          <Card className="border border-slate-200 bg-white shadow-md rounded-2xl">
            <CardContent className="p-6 space-y-6">
              <div className="flex flex-col items-center gap-4">
                {/* Dynamic Language Selection Dropdown */}
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-1.5 shadow-sm text-xs font-semibold text-slate-600 transition-all focus-within:ring-2 focus-within:ring-[#4ca1af]/20">
                  <Globe className="w-3.5 h-3.5 text-[#4ca1af] shrink-0" />
                  <select
                    value={selectedLang}
                    onChange={(e) => setSelectedLang(e.target.value)}
                    className="bg-transparent outline-none border-none cursor-pointer text-slate-700 font-bold focus:ring-0 pr-1 py-0"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code} className="text-slate-800 font-medium bg-white">
                        {lang.native} ({lang.name})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  id="voice-btn"
                  onClick={startVoiceBooking}
                  className={`w-24 h-24 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 ${
                    isListening
                      ? "bg-[#ff867a] scale-110 ring-4 ring-[#ff867a]/30 animate-pulse"
                      : "bg-gradient-to-br from-[#4ca1af] to-[#4ca1af]/80 hover:scale-105"
                  }`}
                >
                  <Mic className="w-10 h-10 text-white" />
                </button>
                <p className="text-sm text-slate-500 font-medium">
                  {isListening ? t("listening") : t("tapSpeak")}
                </p>
              </div>

              {transcript && (
                <div className="bg-[#4ca1af]/5 border border-[#4ca1af]/20 rounded-xl p-4">
                  <p className="text-xs text-[#4ca1af] font-bold uppercase tracking-widest mb-1">{t("heard")}</p>
                  <p className="text-slate-800 font-medium">{transcript}</p>
                </div>
              )}

              <div className="relative">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span>{t("orType")}</span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>
                <ManualTextInput onSubmit={handleManualSubmit} placeholder={t("inputPlaceholder")} buttonText={t("go")} />
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── STEP 2: CONFIRM TRANSCRIPT ── */}
        {activeStep === 2 && (
          <Card className="border border-slate-200 bg-white shadow-md rounded-2xl">
            <CardContent className="p-6 space-y-5">
              <div className="bg-[#ffcc00]/10 border border-[#ffcc00]/40 rounded-xl p-5">
                <p className="text-xs font-bold text-[#ffcc00] uppercase tracking-widest mb-2">{t("weHeard")}</p>
                <p className="text-slate-800 text-lg font-semibold leading-snug">&ldquo;{transcript}&rdquo;</p>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={handleTranscriptReject}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl py-3 font-semibold text-xs sm:text-sm"
                >
                  <X className="w-4 h-4 mr-1" /> {t("reRecord")}
                </Button>
                <Button
                  onClick={handleTranscriptConfirm}
                  className="flex-[2] bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white border-0 rounded-xl py-3 font-bold shadow-md text-xs sm:text-sm"
                >
                  {t("confirmProceed")} <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── STEP 3: LOCATION SELECTOR ── */}
        {activeStep === 3 && (
          <Card className="border border-slate-200 bg-white shadow-md rounded-2xl">
            <CardContent className="p-6 space-y-5">
              <div className="space-y-3">
                <label className="text-xs font-bold text-[#4ca1af] uppercase tracking-widest">{t("selectState")}</label>
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4ca1af]/40"
                >
                  {Object.keys(INDIAN_LOCATIONS).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 relative">
                <label className="text-xs font-bold text-[#ffcc00] uppercase tracking-widest">{t("selectCity")}</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    onFocus={() => setCityInputFocus(true)}
                    onBlur={() => setTimeout(() => setCityInputFocus(false), 150)}
                    placeholder="Type city name..."
                    className="w-full pl-9 pr-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#4ca1af]/40"
                  />
                </div>
                {cityInputFocus && suggestedCities.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-48 overflow-y-auto mt-1">
                    {suggestedCities.map((city) => (
                      <button
                        key={city}
                        onMouseDown={() => { setSelectedCity(city); setCityInputFocus(false) }}
                        className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-[#4ca1af]/10 transition-colors"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => setActiveStep(2)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl py-3 font-semibold text-xs sm:text-sm"
                >
                  {t("back")}
                </Button>
                <Button
                  onClick={handleSearchDoctors}
                  disabled={isAnalyzing}
                  className="flex-[2] bg-[#ff867a] hover:bg-[#ff867a]/90 text-white border-0 font-bold py-3 rounded-xl shadow-md flex items-center justify-center gap-2 text-xs sm:text-sm"
                >
                  {isAnalyzing ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ...
                    </>
                  ) : (
                    <>
                      {t("searchDoctors")}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── STEP 4: DOCTOR & HOSPITAL SUGGESTIONS ── */}
        {activeStep === 4 && (
          <div className="space-y-4">

            {/* AI Response bubble */}
            {aiResponse && !selectedProvider && (
              <Card className="border-l-4 border-[#4ca1af] bg-[#4ca1af]/5 border border-[#4ca1af]/20 shadow-sm rounded-xl">
                <CardContent className="p-4 flex gap-3 items-start">
                  <Volume2
                    className="w-5 h-5 text-[#4ca1af] shrink-0 mt-0.5 cursor-pointer hover:scale-110 transition-transform"
                    onClick={() => speakText(aiResponse)}
                  />
                  <p className="text-slate-700 text-sm font-medium leading-relaxed">{aiResponse}</p>
                </CardContent>
              </Card>
            )}

            {/* Search Input */}
            {uniqueProviders.length > 0 && (
              <div className="relative">
                <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={providerSearchTerm}
                  onChange={(e) => setProviderSearchTerm(e.target.value)}
                  placeholder="Search by hospital name or locality (e.g., Civil, Lunsikui)..."
                  className="w-full pl-9 pr-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#4ca1af]/40 shadow-sm"
                />
              </div>
            )}

            {/* Suggestions Grid */}
            {uniqueProviders.length > 0 ? (
              <div className="space-y-4">
                {filteredProviders.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-slate-800 text-sm uppercase tracking-widest">Matching Hospitals</h3>
                      <Badge variant="outline" className="text-xs text-[#4ca1af] border-[#4ca1af]/40 bg-[#4ca1af]/5">
                        {filteredProviders.length} Found
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredProviders.map((prov, index) => {
                        const locParts = prov.provider_location.split(",")
                        const hospitalName = locParts[0]?.trim() || prov.provider_location
                        const hospitalAddress = locParts.slice(1).join(",").trim()
                        const specialtyMatch = prov.provider_name.match(/\(([^)]+)\)/)
                        const specialty = specialtyMatch 
                          ? specialtyMatch[1] 
                          : (prov.provider_name.includes("Department") 
                              ? prov.provider_name.replace("Department", "").trim() 
                              : (prov.provider_name.includes("OPD") 
                                  ? prov.provider_name.replace("OPD", "").trim() 
                                  : prov.provider_name || prov.serviceType))
                        return (
                          <Card key={index} className="border border-slate-200 bg-white hover:border-[#4ca1af]/40 hover:shadow-md transition-all duration-200 rounded-2xl overflow-hidden">
                            <div className="p-5 space-y-3">
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <div className="w-8 h-8 rounded-xl bg-[#4ca1af]/10 border border-[#4ca1af]/20 flex items-center justify-center shrink-0 mt-0.5">
                                    <svg className="w-4 h-4 text-[#4ca1af]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                  </div>
                                  <h4 className="font-bold text-base text-slate-800 leading-tight">{hospitalName}</h4>
                                </div>
                                <Badge className="bg-[#ffcc00]/20 text-[#4ca1af] border border-[#ffcc00]/40 capitalize shrink-0 text-xs">
                                  {prov.serviceType.replace("_", " ")}
                                </Badge>
                              </div>
                              <div className="space-y-1.5 text-sm">
                                <div className="flex items-center gap-2 text-slate-600 font-medium">
                                  <svg className="w-3.5 h-3.5 shrink-0 text-[#4ca1af]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  <span className="text-xs">{specialty}</span>
                                </div>
                                <div className="flex items-start gap-2 text-slate-500">
                                  <MapPin className="w-3.5 h-3.5 text-[#ff867a] shrink-0 mt-0.5" />
                                  <span className="text-xs leading-snug">{hospitalAddress}</span>
                                </div>
                              </div>
                            </div>
                            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200">
                              <Button
                                onClick={() => handleSelectProvider(prov)}
                                className="w-full bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white text-xs font-bold py-2 h-9 rounded-xl border-0 shadow-sm"
                              >
                                {t("selectSlot")}
                              </Button>
                            </div>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10 bg-white border border-slate-200 rounded-2xl shadow-sm">
                    <p className="text-slate-500 text-sm">No clinics or hospitals match your search term.</p>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-200 pt-4 mt-2">
                  <Button
                    onClick={() => setActiveStep(3)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl px-5"
                  >
                    {t("back")}
                  </Button>
                  <Button
                    onClick={handleResetWizard}
                    className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl px-5"
                  >
                    {t("resetWizard")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 bg-white border border-slate-200 rounded-xl space-y-4">
                <p className="text-slate-500 text-base">No medical appointment slots matched your criteria.</p>
                <Button onClick={() => setActiveStep(3)} className="bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white border-0 font-semibold px-6 rounded-xl">
                  Change Location
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 5: INFORMATION HUB ── */}
        {activeStep === 5 && bookedAppointment && (
          <div className="space-y-6 max-w-lg mx-auto">
            <Card className="border border-slate-200 bg-white rounded-3xl p-6 shadow-xl">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 bg-[#4ca1af]/10 border border-[#4ca1af]/30 rounded-full flex items-center justify-center shadow-md">
                  <Info className="w-6 h-6 text-[#4ca1af]" />
                </div>
              </div>
              <h3 className="text-center font-bold text-xl text-slate-800 tracking-wide mb-1">{t("step5Title")}</h3>
              <p className="text-center text-xs font-bold text-[#4ca1af] uppercase tracking-widest mb-5">{t("realWorldInfo")}</p>

              <div className="border-t border-slate-200 py-4 space-y-3">
                <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
                  <span className="text-slate-400 text-xs uppercase tracking-widest">{t("hospitalClinic")}</span>
                  <span className="font-bold text-lg text-slate-800 leading-tight">{bookedAppointment.provider_location.split(",")[0]?.trim()}</span>
                  <span className="text-slate-500 text-xs">{bookedAppointment.provider_location.split(",").slice(1).join(",").trim()}</span>
                  {bookedAppointment.landmark && (
                    <span className="text-slate-400 text-xs italic mt-0.5 block">
                      📍 {bookedAppointment.landmark}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {bookedAppointment.facility_type && (
                      <span className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border border-slate-200">
                        {bookedAppointment.facility_type}
                      </span>
                    )}
                    {bookedAppointment.google_rating && (
                      <span className="text-xs text-amber-500 font-bold flex items-center gap-0.5">
                        ★ {bookedAppointment.google_rating}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-start text-sm border-b border-slate-100 pb-2">
                  <span className="text-slate-500 shrink-0">{t("specialist")}:</span>
                  <span className="font-semibold text-[#4ca1af] text-right max-w-[240px]">
                    {bookedAppointment.provider_name}
                  </span>
                </div>

                {bookedAppointment.pincode && (
                  <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Pincode:</span>
                    <span className="font-semibold text-slate-700">{bookedAppointment.pincode}</span>
                  </div>
                )}

                {bookedAppointment.morning_shift && (
                  <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{t("morningOPD") || "Morning OPD Shift:"}</span>
                    <span className="font-semibold text-slate-700">{bookedAppointment.morning_shift}</span>
                  </div>
                )}

                {bookedAppointment.evening_shift && (
                  <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{t("eveningOPD") || "Evening OPD Shift:"}</span>
                    <span className="font-semibold text-slate-700">{bookedAppointment.evening_shift}</span>
                  </div>
                )}

                {bookedAppointment.consultation_fee && isValidConsultationFee(bookedAppointment.consultation_fee) && (
                  <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{t("opdFee")}</span>
                    <span className="font-bold text-emerald-600">
                      {String(bookedAppointment.consultation_fee).startsWith("₹") ? "" : "₹"}
                      {bookedAppointment.consultation_fee}{" "}
                      {(() => {
                        const fullText = t("atReception");
                        const match = fullText.match(/\(([^)]+)\)/);
                        return match ? `(${match[1]})` : fullText;
                      })()}
                    </span>
                  </div>
                )}

                {bookedAppointment.contact_number && isValidIndianPhone(bookedAppointment.contact_number) && (
                  <div className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{t("reception")}</span>
                    {isPhoneRevealed ? (
                      <a 
                        href={`tel:${bookedAppointment.contact_number.replace(/\s+/g, "")}`} 
                        className="font-bold text-[#ff867a] flex items-center gap-1 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {bookedAppointment.contact_number}
                      </a>
                    ) : (
                      <button 
                        onClick={() => {
                          setIsPhoneRevealed(true);
                          console.log("Phone number revealed by user action");
                        }} 
                        className="font-semibold text-[#ff867a] flex items-center gap-1 hover:underline cursor-pointer bg-transparent border-0 p-0"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {getObfuscatedPhone(bookedAppointment.contact_number)}
                        <span className="text-[10px] bg-[#ff867a]/10 text-[#ff867a] px-1.5 py-0.5 rounded ml-1 font-normal">Click to reveal</span>
                      </button>
                    )}
                  </div>
                )}

                {bookedAppointment.services && bookedAppointment.services.length > 0 && (
                  <div className="border-b border-slate-100 py-3 space-y-1.5">
                    <span className="text-slate-400 text-xs uppercase tracking-widest block">{t("keyServices") || "Core Services Offered:"}</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {bookedAppointment.services.map((service: string, index: number) => (
                        <span key={index} className="bg-[#4ca1af]/5 text-[#4ca1af] text-xs font-semibold px-2.5 py-1 rounded-full border border-[#4ca1af]/10">
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {bookedAppointment.description && (
                  <p className="text-slate-600 text-xs leading-relaxed pt-2">
                    {bookedAppointment.description}
                  </p>
                )}


              </div>
              <div className="flex flex-col gap-2 pt-2">
                {(!bookedAppointment.website_url || bookedAppointment.website_url.toUpperCase() === "NOT_AVAILABLE" || bookedAppointment.website_url === "0") ? (
                  <div className="w-full bg-slate-100 text-slate-400 border border-slate-200 py-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider select-none shadow-inner">
                    <Globe className="w-4 h-4 text-slate-300" />
                    Official Website: Not Available
                  </div>
                ) : (
                  <a href={bookedAppointment.website_url} target="_blank" rel="noopener noreferrer" className="w-full">
                    <Button className="w-full bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white border-0 font-bold py-3 rounded-xl shadow-md flex items-center justify-center gap-2">
                      <Globe className="w-4 h-4" />
                      {t("visitPortal")}
                    </Button>
                  </a>
                )}
                {bookedAppointment.contact_number && isValidIndianPhone(bookedAppointment.contact_number) && (
                  isPhoneRevealed ? (
                    <a href={`tel:${bookedAppointment.contact_number.replace(/\s+/g, "")}`} className="w-full">
                      <Button variant="outline" className="w-full border-slate-300 hover:bg-slate-50 text-slate-700 py-3 rounded-xl flex items-center justify-center gap-2">
                        <Phone className="w-4 h-4 text-[#ff867a]" />
                        {t("callNow")}
                      </Button>
                    </a>
                  ) : (
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setIsPhoneRevealed(true);
                        console.log("Phone number revealed via Call Now button click");
                      }}
                      className="w-full border-slate-300 hover:bg-slate-50 text-slate-700 py-3 rounded-xl flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4 text-[#ff867a]" />
                      Reveal & Call Number
                    </Button>
                  )
                )}
              </div>
            </Card>

            <div className="flex justify-center gap-3">
              <Button
                onClick={() => setActiveStep(4)}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl px-6 py-2.5 font-semibold text-sm flex items-center gap-1.5 shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                {t("back") || "Back"}
              </Button>
              <Button
                onClick={handleResetWizard}
                className="bg-transparent hover:bg-[#4ca1af]/10 text-[#4ca1af] hover:text-[#4ca1af] border border-[#4ca1af]/40 rounded-xl px-6 py-2.5 font-semibold text-sm shadow-sm"
              >
                {t("searchAnother")}
              </Button>
            </div>
          </div>
        )}

        {/* Error display */}
        {error && (
          <div className="text-center">
            <Badge variant="destructive" className="px-4 py-2 rounded-xl text-sm font-semibold">
              {error}
            </Badge>
          </div>
        )}

        </div>
      )}

      {/* ── FOOTER ── */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-6 text-center space-y-1">
          <p className="text-sm font-semibold text-[#4ca1af]">MediSearch</p>
          <p className="text-xs text-slate-400">Real-World Healthcare Directory &middot; All India Districts</p>
        </div>
      </footer>

    </div>
  )
}

// ── Separate component to avoid hook-order issues ──
function ManualTextInput({ onSubmit, placeholder, buttonText }: { onSubmit: (text: string) => void, placeholder: string, buttonText: string }) {
  const [value, setValue] = useState("")
  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { onSubmit(value); setValue("") } }}
        placeholder={placeholder}
        className="flex-1 border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-[#4ca1af]/40"
      />
      <Button
        onClick={() => { onSubmit(value); setValue("") }}
        className="bg-[#4ca1af] hover:bg-[#4ca1af]/90 text-white border-0 rounded-xl px-5 font-semibold"
      >
        {buttonText}
      </Button>
    </div>
  )
}
