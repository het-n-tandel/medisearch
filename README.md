# MediSearch: Agentic AI Healthcare Directory & Voice Scheduler

MediSearch – an AI‑powered, voice‑guided healthcare scheduling platform that understands and responds in all major Indian languages (Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi, and more). Users can speak or type symptoms in their native language; the system parses meaningful medical terms, instantly searches a pre‑indexed government hospital CSV directory and Supabase for slot storage, and presents matching clinics with real‑time slot availability. It includes offline geocoding caches, secure phone‑number validation with click‑to‑reveal privacy masking, and consultation‑fee validation. Built with Next.js 15 and Tailwind, it’s ready for one‑click deployment on Vercel.

---

## Key Features & Architecture

### 1. Hinglish Voice Parsing & Meaningful Word Detection
*   **Filler Word Stripping**: Cleans vocal transcripts and text inputs by stripping out conversational English fillers (`"umm"`, `"basically"`, `"actually"`) and Hindi/Hinglish filler words (`"haan"`, `"accha"`, `"matlab"`, `"toh"`, `"bhaiya"`, `"ji"`).
*   **Clinical Symptom Verification**: Runs a local rule-based match checking for over 200+ localized clinical symptoms and medical keywords mapped across 33 specialties (e.g., `"dard"`, `"bukhar"`, `"migraine"`, `"fracture"`).
*   **Vocal Validation Layer**: Prevents moving to Step 2 if input is empty or contains no valid medical keywords, prompting the user with helpful local-language tips.

### 2. 0ms 3-Level Hashed Database Cache
*   **O(1) Direct Lookup**: Pre-indexes over 40,000+ government-registered hospitals from the 10 MB CSV database during server startup.
*   **Partitioned Indexing**: Indexes items hierarchically into a memory structure: `globalHospitalCache[State][District][Specialty]`.
*   **Zero Database Latency**: Resolves queries instantly in 0ms, completely avoiding loops, database scans, or file stream buffers on the search path.
*   **Civil Fallback**: Automatically falls back to general medicine and civil hospitals in the same district if highly specialized clinical categories return zero results.

### 3. Rate-Limit Immune Geocoding (Offline Coordinates Cache)
*   **Nominatim Rate Mitigation**: To bypass the strict 1 request per second rate limits of OpenStreetMap's Nominatim geocoder, the system uses a pre-computed coordinates dictionary (`CITY_COORDS` in `lib/city-coords.ts`).
*   **Offline Resolving**: Automatically resolves exact coordinates for 100% of major Indian cities and districts in 0ms.
*   **Statistical fallback**: Computes mathematical averages of existing hospital coordinates in that district as a secondary offline fallback, calling external geocoders only as a final last resort.

### 4. Optimized Website Resolution
*   **Tavily Search Engine**: Resolves missing official hospital websites in under 1 second using single-result Tavily queries (`"${hospitalName} ${city} official website"`).
*   **90%+ Cost Slashes**: Slashes LLM lookup times and token costs by replacing multi-turn OpenAI prompts with highly direct search result extractions.
*   **Hallucination Prevention**: Safely handles unresolvable domains, displaying an inline placeholder card (`Official Website: Not Available`) for smaller local clinics.

### 5. Indian Phone & Consultation Fee Validation
*   **Indian Phone Formatting Rules**: Sanitizes inputs and validates numbers against official 10-digit Indian formats starting with 6, 7, 8, or 9: `/^[6-9]\d{9}$/` (with standard checks handling country codes `+91`, `91`, or leading `0`).
*   **Fee Verification Layer**: Restricts consultation fees strictly to a valid threshold between ₹100 and ₹5000.
*   **Dynamic UI Pruning**: Completely prunes (hides) the row and any call/booking actions if details are corrupt, invalid, or absent from the source database, ensuring absolute data integrity.

### 6. Privacyobfuscation & Reveal Controls (Step 5)
*   **Scraping Protection**: Obfuscates clinical phone numbers by default using a bullet mask (e.g., `+91 90000 •••••`) to protect clinics from bot scrapers.
*   **Interactive Reveals**: Users can click on the masked phone link or the "Reveal & Call Number" button to reveal the clear-text details and initiate the call.

---

## Technical Stack

*   **Core**: HTML5, Next.js 15 (App Router), TypeScript, React.
*   **Styling**: Tailwind CSS.
*   **Icons**: Lucide React.
*   **State & DB**: Supabase client integration for transaction booking.

---

## Environment Variables Configuration

Create a `.env.local` file in the root directory and configure the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI / LLM API Configurations
OPENAI_API_KEY=your-openai-api-key-here
# or GROQ_API_KEY=your-groq-api-key-here
```

---

## Getting Started

### 1. Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/het-n-tandel/medisearch.git
cd medisearch
npm install
```

### 2. Development Server

Start the local Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to test the system.

### 3. Production Build Validation

Compile the application to verify build integrity:

```bash
npm run build
```
---

### Live Demo 

[http://medisearch0.vercel.app](http://medisearch0.vercel.app)
