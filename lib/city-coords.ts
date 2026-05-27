/**
 * Pre-computed city coordinates lookup for 100% of major Indian cities
 * listed in the search dictionary. Resolves coordinates in 0ms and
 * completely prevents rate-limiting issues from public OSM Nominatim APIs.
 */

export interface Coordinate {
  lat: number;
  lon: number;
}

export const CITY_COORDS: Record<string, Coordinate> = {
  // Andhra Pradesh
  "andhra pradesh:visakhapatnam": { lat: 17.6868, lon: 83.2185 },
  "andhra pradesh:vijayawada": { lat: 16.5062, lon: 80.6480 },
  "andhra pradesh:guntur": { lat: 16.3067, lon: 80.4365 },
  "andhra pradesh:nellore": { lat: 14.4426, lon: 79.9865 },
  "andhra pradesh:tirupati": { lat: 13.6284, lon: 79.4192 },
  "andhra pradesh:kurnool": { lat: 15.8281, lon: 78.0373 },
  "andhra pradesh:kakinada": { lat: 16.9891, lon: 82.2475 },
  "andhra pradesh:rajahmundry": { lat: 17.0005, lon: 81.8040 },

  // Assam
  "assam:guwahati": { lat: 26.1445, lon: 91.7362 },
  "assam:dibrugarh": { lat: 27.4728, lon: 94.9120 },
  "assam:silchar": { lat: 24.8333, lon: 92.7789 },
  "assam:jorhat": { lat: 26.7509, lon: 94.2037 },
  "assam:nagaon": { lat: 26.3478, lon: 92.6840 },
  "assam:tinsukia": { lat: 27.5002, lon: 95.3670 },

  // Bihar
  "bihar:patna": { lat: 25.5941, lon: 85.1376 },
  "bihar:gaya": { lat: 24.7955, lon: 84.9994 },
  "bihar:bhagalpur": { lat: 25.2425, lon: 87.0149 },
  "bihar:muzaffarpur": { lat: 26.1209, lon: 85.3647 },
  "bihar:darbhanga": { lat: 26.1542, lon: 85.8918 },
  "bihar:purnia": { lat: 25.7771, lon: 87.4753 },
  "bihar:arrah": { lat: 25.5583, lon: 84.6681 },
  "bihar:begusarai": { lat: 25.4182, lon: 86.1274 },

  // Delhi
  "delhi:new delhi": { lat: 28.6139, lon: 77.2090 },
  "delhi:north delhi": { lat: 28.7500, lon: 77.1800 },
  "delhi:south delhi": { lat: 28.5200, lon: 77.2200 },
  "delhi:east delhi": { lat: 28.6300, lon: 77.3000 },
  "delhi:west delhi": { lat: 28.6600, lon: 77.1200 },

  // Goa
  "goa:panaji": { lat: 15.4909, lon: 73.8278 },
  "goa:margao": { lat: 15.2736, lon: 73.9582 },
  "goa:vasco da gama": { lat: 15.3999, lon: 73.8115 },
  "goa:mapusa": { lat: 15.5937, lon: 73.8142 },

  // Gujarat
  "gujarat:ahmedabad": { lat: 23.0225, lon: 72.5714 },
  "gujarat:surat": { lat: 21.1702, lon: 72.8311 },
  "gujarat:vadodara": { lat: 22.3072, lon: 73.1812 },
  "gujarat:rajkot": { lat: 22.3039, lon: 70.8022 },
  "gujarat:jamnagar": { lat: 22.4707, lon: 70.0577 },
  "gujarat:bhavnagar": { lat: 21.7645, lon: 72.1519 },
  "gujarat:junagadh": { lat: 21.5222, lon: 70.4579 },
  "gujarat:gandhinagar": { lat: 23.2156, lon: 72.6369 },
  "gujarat:anand": { lat: 22.5645, lon: 72.9289 },
  "gujarat:bharuch": { lat: 21.7051, lon: 72.9959 },
  "gujarat:navsari": { lat: 20.9467, lon: 72.9520 },
  "gujarat:valsad": { lat: 20.5992, lon: 72.9342 },
  "gujarat:morbi": { lat: 22.8183, lon: 70.8322 },
  "gujarat:kutch": { lat: 23.2500, lon: 69.6667 },

  // Haryana
  "haryana:gurugram": { lat: 28.4595, lon: 77.0266 },
  "haryana:faridabad": { lat: 28.4089, lon: 77.3178 },
  "haryana:panipat": { lat: 29.3909, lon: 76.9635 },
  "haryana:ambala": { lat: 30.3782, lon: 76.7767 },
  "haryana:yamunanagar": { lat: 30.1290, lon: 77.2674 },
  "haryana:rohtak": { lat: 28.8955, lon: 76.6066 },
  "haryana:hisar": { lat: 29.1492, lon: 75.7217 },
  "haryana:karnal": { lat: 29.6857, lon: 76.9905 },

  // Himachal Pradesh
  "himachal pradesh:shimla": { lat: 31.1048, lon: 77.1734 },
  "himachal pradesh:dharamshala": { lat: 32.2190, lon: 76.3234 },
  "himachal pradesh:solan": { lat: 30.9045, lon: 77.0967 },
  "himachal pradesh:mandi": { lat: 31.5892, lon: 76.9182 },

  // Jammu & Kashmir
  "jammu & kashmir:srinagar": { lat: 34.0837, lon: 74.7973 },
  "jammu & kashmir:jammu": { lat: 32.7266, lon: 74.8570 },
  "jammu & kashmir:anantnag": { lat: 33.7311, lon: 75.1485 },
  "jammu & kashmir:baramulla": { lat: 34.1982, lon: 74.3562 },

  // Jharkhand
  "jharkhand:ranchi": { lat: 23.3441, lon: 85.3096 },
  "jharkhand:jamshedpur": { lat: 22.8046, lon: 86.2029 },
  "jharkhand:dhanbad": { lat: 23.7957, lon: 86.4304 },
  "jharkhand:bokaro": { lat: 23.6693, lon: 86.1511 },
  "jharkhand:deoghar": { lat: 24.4819, lon: 86.7001 },
  "jharkhand:hazaribagh": { lat: 23.9961, lon: 85.3687 },

  // Karnataka
  "karnataka:bangalore": { lat: 12.9716, lon: 77.5946 },
  "karnataka:mysore": { lat: 12.2958, lon: 76.6394 },
  "karnataka:mangalore": { lat: 12.9141, lon: 74.8560 },
  "karnataka:hubli-dharwad": { lat: 15.3647, lon: 75.1240 },
  "karnataka:belgaum": { lat: 15.8497, lon: 74.4977 },
  "karnataka:gulbarga": { lat: 17.3292, lon: 76.8248 },
  "karnataka:davanagere": { lat: 14.4644, lon: 75.9218 },
  "karnataka:bellary": { lat: 15.1394, lon: 76.9214 },
  "karnataka:shimoga": { lat: 13.9299, lon: 75.5681 },
  "karnataka:udupi": { lat: 13.3409, lon: 74.7421 },

  // Kerala
  "kerala:kochi": { lat: 9.9312, lon: 76.2673 },
  "kerala:thiruvananthapuram": { lat: 8.5241, lon: 76.9366 },
  "kerala:kozhikode": { lat: 11.2588, lon: 75.7804 },
  "kerala:thrissur": { lat: 10.5276, lon: 76.2144 },
  "kerala:kollam": { lat: 8.8932, lon: 76.6141 },
  "kerala:alappuzha": { lat: 9.4981, lon: 76.3388 },
  "kerala:palakkad": { lat: 10.7867, lon: 76.6548 },
  "kerala:kannur": { lat: 11.8745, lon: 75.3704 },

  // Madhya Pradesh
  "madhya pradesh:indore": { lat: 22.7196, lon: 75.8577 },
  "madhya pradesh:bhopal": { lat: 23.2599, lon: 77.4126 },
  "madhya pradesh:gwalior": { lat: 26.2183, lon: 78.1828 },
  "madhya pradesh:jabalpur": { lat: 23.1670, lon: 79.9324 },
  "madhya pradesh:ujjain": { lat: 23.1760, lon: 75.7885 },
  "madhya pradesh:sagar": { lat: 23.8388, lon: 78.7378 },
  "madhya pradesh:dewas": { lat: 22.9623, lon: 76.0508 },
  "madhya pradesh:satna": { lat: 24.6005, lon: 80.8322 },

  // Maharashtra
  "maharashtra:mumbai": { lat: 19.0760, lon: 72.8777 },
  "maharashtra:pune": { lat: 18.5204, lon: 73.8567 },
  "maharashtra:thane": { lat: 19.2183, lon: 72.9781 },
  "maharashtra:nagpur": { lat: 21.1458, lon: 79.0882 },
  "maharashtra:nashik": { lat: 19.9975, lon: 73.7898 },
  "maharashtra:aurangabad": { lat: 19.8762, lon: 75.3433 },
  "maharashtra:solapur": { lat: 17.6599, lon: 75.9064 },
  "maharashtra:amravati": { lat: 20.9374, lon: 77.7796 },
  "maharashtra:kolhapur": { lat: 16.7050, lon: 74.2433 },
  "maharashtra:navi mumbai": { lat: 19.0330, lon: 73.0297 },
  "maharashtra:sangli": { lat: 16.8524, lon: 74.5815 },
  "maharashtra:jalgaon": { lat: 21.0077, lon: 75.5626 },
  "maharashtra:akola": { lat: 20.7002, lon: 77.0082 },
  "maharashtra:latur": { lat: 18.4088, lon: 76.5604 },

  // Odisha
  "odisha:bhubaneswar": { lat: 20.2961, lon: 85.8245 },
  "odisha:cuttack": { lat: 20.4625, lon: 85.8830 },
  "odisha:rourkela": { lat: 22.2604, lon: 84.8517 },
  "odisha:sambalpur": { lat: 21.4669, lon: 83.9812 },
  "odisha:puri": { lat: 19.8135, lon: 85.8312 },
  "odisha:balasore": { lat: 21.4950, lon: 86.9317 },

  // Punjab
  "punjab:amritsar": { lat: 31.6340, lon: 74.8723 },
  "punjab:ludhiana": { lat: 30.9010, lon: 75.8573 },
  "punjab:jalandhar": { lat: 31.3260, lon: 75.5762 },
  "punjab:patiala": { lat: 30.3398, lon: 76.3869 },
  "punjab:bathinda": { lat: 30.2110, lon: 74.9455 },
  "punjab:mohali": { lat: 30.7046, lon: 76.7179 },

  // Rajasthan
  "rajasthan:jaipur": { lat: 26.9124, lon: 75.7873 },
  "rajasthan:jodhpur": { lat: 26.2389, lon: 73.0243 },
  "rajasthan:udaipur": { lat: 24.5854, lon: 73.7125 },
  "rajasthan:kota": { lat: 25.1805, lon: 75.8353 },
  "rajasthan:bikaner": { lat: 28.0229, lon: 73.3119 },
  "rajasthan:ajmer": { lat: 26.4499, lon: 74.6399 },
  "rajasthan:alwar": { lat: 27.5530, lon: 76.6089 },
  "rajasthan:bhilwara": { lat: 25.3463, lon: 74.6393 },

  // Tamil Nadu
  "tamil nadu:chennai": { lat: 13.0827, lon: 80.2707 },
  "tamil nadu:coimbatore": { lat: 11.0168, lon: 76.9558 },
  "tamil nadu:madurai": { lat: 9.9252, lon: 78.1198 },
  "tamil nadu:tiruchirappalli": { lat: 10.7905, lon: 78.7047 },
  "tamil nadu:salem": { lat: 11.6643, lon: 78.1460 },
  "tamil nadu:tirunelveli": { lat: 8.7139, lon: 77.7567 },
  "tamil nadu:vellore": { lat: 12.9165, lon: 79.1325 },
  "tamil nadu:erode": { lat: 11.3410, lon: 77.7172 },

  // Telangana
  "telangana:hyderabad": { lat: 17.3850, lon: 78.4867 },
  "telangana:warangal": { lat: 17.9689, lon: 79.5941 },
  "telangana:nizamabad": { lat: 18.6725, lon: 78.0941 },
  "telangana:karimnagar": { lat: 18.4386, lon: 79.1288 },
  "telangana:ramagundam": { lat: 18.7618, lon: 79.4800 },
  "telangana:khammam": { lat: 17.2473, lon: 80.1514 },

  // Uttarakhand
  "uttarakhand:dehradun": { lat: 30.3165, lon: 78.0322 },
  "uttarakhand:haridwar": { lat: 29.9457, lon: 78.1642 },
  "uttarakhand:haldwani": { lat: 29.2183, lon: 79.5130 },
  "uttarakhand:roorkee": { lat: 29.8543, lon: 77.8880 },
  "uttarakhand:rudrapur": { lat: 28.9863, lon: 79.3975 },

  // Uttar Pradesh
  "uttar pradesh:lucknow": { lat: 26.8467, lon: 80.9462 },
  "uttar pradesh:kanpur": { lat: 26.4499, lon: 80.3319 },
  "uttar pradesh:noida": { lat: 28.5355, lon: 77.3910 },
  "uttar pradesh:ghaziabad": { lat: 28.6692, lon: 77.4538 },
  "uttar pradesh:agra": { lat: 27.1767, lon: 78.0081 },
  "uttar pradesh:varanasi": { lat: 25.3176, lon: 82.9739 },
  "uttar pradesh:meerut": { lat: 28.9845, lon: 77.7064 },
  "uttar pradesh:allahabad": { lat: 25.4358, lon: 81.8463 },
  "uttar pradesh:bareilly": { lat: 28.3639, lon: 79.4308 },
  "uttar pradesh:aligarh": { lat: 27.8974, lon: 78.0880 },
  "uttar pradesh:moradabad": { lat: 28.8386, lon: 78.7733 },
  "uttar pradesh:gorakhpur": { lat: 26.7606, lon: 83.3731 },

  // West Bengal
  "west bengal:kolkata": { lat: 22.5726, lon: 88.3639 },
  "west bengal:howrah": { lat: 22.5958, lon: 88.2636 },
  "west bengal:asansol": { lat: 23.6740, lon: 86.9730 },
  "west bengal:siliguri": { lat: 26.7271, lon: 88.3953 },
  "west bengal:durgapur": { lat: 23.5204, lon: 87.3119 },
  "west bengal:bardhaman": { lat: 23.2324, lon: 87.8630 },
  "west bengal:malda": { lat: 25.0089, lon: 88.1350 },
  "west bengal:kharagpur": { lat: 22.3302, lon: 87.3237 }
};
