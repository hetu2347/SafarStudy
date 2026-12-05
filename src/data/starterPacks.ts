import type { DestinationPreset, StudyPack, ProgressStats, AppSettings, AlertSettings } from '../types';

export const GOAL_LABELS: Record<string, { label: string; short: string; color: string; bg: string; desc: string }> = {
  exam: {
    label: 'Exam Preparation',
    short: 'Exam Prep',
    color: 'text-indigo-700',
    bg: 'bg-indigo-50 border-indigo-200',
    desc: 'High-yield concepts, memory hooks & MCQ drills',
  },
  coding: {
    label: 'Coding & Tech',
    short: 'Coding',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-200',
    desc: 'Algorithms, patterns, syntax & real-world trade-offs',
  },
  aptitude: {
    label: 'Aptitude & Reasoning',
    short: 'Aptitude',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
    desc: 'Mental shortcuts, formulas & speed-solving tricks',
  },
  interview: {
    label: 'Interview Preparation',
    short: 'Interview',
    color: 'text-rose-700',
    bg: 'bg-rose-50 border-rose-200',
    desc: 'Crisp frameworks, STAR answers & follow-up traps',
  },
};

export const LANGUAGE_LABELS: Record<string, { name: string; native: string; bcp47: string }> = {
  en: { name: 'English', native: 'English', bcp47: 'en-IN' },
  hi: { name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN' },
  mr: { name: 'Marathi', native: 'मराठी', bcp47: 'mr-IN' },
};

export const DESTINATION_PRESETS: DestinationPreset[] = [
  {
    id: 'dest-dadar',
    name: 'Dadar Station',
    line: 'Western & Central Line',
    city: 'Mumbai',
    lat: 19.0178,
    lng: 72.8478,
    radiusMeters: 800,
    estimatedMinutes: 18,
  },
  {
    id: 'dest-andheri',
    name: 'Andheri Metro Hub',
    line: 'Blue Line 1 / Western',
    city: 'Mumbai',
    lat: 19.1197,
    lng: 72.8464,
    radiusMeters: 800,
    estimatedMinutes: 22,
  },
  {
    id: 'dest-hinjewadi',
    name: 'Hinjewadi Phase 1',
    line: 'Pune IT Corridor',
    city: 'Pune',
    lat: 18.5913,
    lng: 73.7389,
    radiusMeters: 1000,
    estimatedMinutes: 25,
  },
  {
    id: 'dest-majestic',
    name: 'Majestic (Kempegowda)',
    line: 'Purple & Green Metro',
    city: 'Bengaluru',
    lat: 12.9767,
    lng: 77.5713,
    radiusMeters: 800,
    estimatedMinutes: 15,
  },
  {
    id: 'dest-rajiv-chowk',
    name: 'Rajiv Chowk Metro',
    line: 'Blue & Yellow Line',
    city: 'New Delhi',
    lat: 28.6328,
    lng: 77.2197,
    radiusMeters: 800,
    estimatedMinutes: 20,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
  geminiModel: 'gemini-3.8-flash',
  speechRate: 1.0,
  autoSaveOffline: true,
};

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  sound: true,
  vibration: true,
  notification: true,
  radiusMeters: 800,
  fallbackTimerMinutes: 15,
};

const todayISO = () => new Date().toISOString().slice(0, 10);

export const DEFAULT_PROGRESS: ProgressStats = {
  totalLessonsCompleted: 4,
  totalFlashcardsReviewed: 9,
  quizzesTaken: 2,
  totalScoreSum: 7,
  totalQuestionsSum: 8,
  streakDays: 3,
  lastStudyDate: todayISO(),
  commuteMinutesLogged: 45,
  dailyActivity: (() => {
    const map: Record<string, number> = {};
    const now = new Date();
    const sample = [15, 0, 20, 10, 25, 15, 20];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      map[d.toISOString().slice(0, 10)] = sample[6 - i];
    }
    return map;
  })(),
};

export const STARTER_PACKS: StudyPack[] = [
  {
    id: 'pack-coding-dsa',
    title: 'Sliding Window & Two Pointers',
    subtitle: 'Master O(n) array & string problems in one metro ride',
    topic: 'Sliding Window and Two Pointers in Data Structures',
    goal: 'coding',
    language: 'en',
    commuteMinutes: 15,
    sourceType: 'topic',
    createdAt: Date.now() - 86400000 * 2,
    savedOffline: true,
    geminiPowered: false,
    summary:
      'Two Pointers and Sliding Window reduce brute-force O(n^2) nested loops into clean O(n) single passes. Use Two Pointers on sorted arrays or palindromes, Fixed Sliding Window for subarrays of size k, and Variable Sliding Window when expanding/shrinking until a constraint holds.',
    lessons: [
      {
        id: 'dsa-l1',
        title: '1. Why Brute Force Fails & How Two Pointers Think',
        durationMinutes: 5,
        keyTakeaway: 'Two indices moving monotonically touch each element at most twice, giving O(n) time and O(1) space.',
        content:
          'When searching pairs in a sorted array, checking every (i, j) pair takes O(n^2). Instead, place left at index 0 and right at n - 1. If the sum is too large, move right inward; if too small, move left outward. Every step eliminates an entire row or column of combinations.',
        analogy:
          'Think of two friends walking toward each other from opposite ends of a train coach to meet at seat 42—you never walk past the same seat twice.',
        completed: true,
      },
      {
        id: 'dsa-l2',
        title: '2. Fixed vs Variable Sliding Window',
        durationMinutes: 5,
        keyTakeaway: 'Add the incoming right element, remove the outgoing left element—never recompute the whole window.',
        content:
          'For fixed-size k (like max sum of k consecutive elements), slide the window by adding nums[right] and subtracting nums[right - k]. For variable-size windows (like longest substring without repeating characters), expand right greedily and shrink left inside a while loop whenever the window becomes invalid.',
        analogy:
          'Like looking through a train window: as the train moves forward, one new tree enters on the right and one leaves on the left, while the view in between stays intact.',
        completed: true,
      },
      {
        id: 'dsa-l3',
        title: '3. Common Interview Pitfalls',
        durationMinutes: 5,
        keyTakeaway: 'Watch out for negative numbers in variable sum windows—monotonicity breaks!',
        content:
          'Standard variable sliding window works for positive numbers because adding elements increases the sum and shrinking decreases it. If negative numbers exist (e.g., Subarray Sum Equals K), switch to Prefix Sum + HashMap instead.',
        analogy:
          'If stepping forward can randomly teleport you backward, simply walking forward until you pass the stop will miss it—use a route map (HashMap) instead.',
        completed: false,
      },
    ],
    flashcards: [
      {
        id: 'dsa-f1',
        front: 'When does a Variable Sliding Window fail for subarray sums?',
        back: 'When the array contains negative numbers, because expanding the window does not monotonically increase the sum.',
        hint: 'Think about monotonicity when adding a new number.',
        mastered: true,
        reviewCount: 2,
      },
      {
        id: 'dsa-f2',
        front: 'What is the time & space complexity of Two Pointers on a sorted array?',
        back: 'O(n) time and O(1) auxiliary space.',
        hint: 'Each pointer only moves in one direction.',
        mastered: true,
        reviewCount: 2,
      },
      {
        id: 'dsa-f3',
        front: 'What are the 3 steps inside a Variable Sliding Window loop?',
        back: '1) Expand right and update state, 2) While window is invalid, shrink left and update state, 3) Record best valid answer.',
        hint: 'Expand, Repair, Record.',
        mastered: false,
        reviewCount: 1,
      },
    ],
    quiz: [
      {
        id: 'dsa-q1',
        question: 'Which technique best solves "Longest Substring Without Repeating Characters"?',
        options: [
          'Fixed-size Sliding Window',
          'Variable Sliding Window + HashSet/Map',
          'Binary Search on unsorted characters',
          'Recursion with 3D DP',
        ],
        correctIndex: 1,
        explanation: 'A variable window expands right and shrinks left using a Set/Map whenever a duplicate character appears, achieving O(n) time.',
      },
      {
        id: 'dsa-q2',
        question: 'Why should you avoid Sliding Window for "Subarray Sum Equals K" with negative integers?',
        options: [
          'Arrays with negatives cannot be indexed in O(1)',
          'Shrinking the window is not guaranteed to decrease the sum',
          'HashMaps do not support negative keys',
          'It requires O(n log n) sorting first',
        ],
        correctIndex: 1,
        explanation: 'Negative numbers break monotonicity; Prefix Sum + HashMap handles arbitrary integers in O(n).',
      },
      {
        id: 'dsa-q3',
        question: 'In a fixed window of size k, how do you update the window sum at index i >= k?',
        options: [
          'Re-loop from i - k + 1 to i',
          'sum += nums[i] - nums[i - k]',
          'sum = nums[i] + nums[k]',
          'Sort the window at each step',
        ],
        correctIndex: 1,
        explanation: 'Adding the entering element and subtracting the leaving element updates the sum in O(1) per step.',
      },
    ],
    quizScores: [100],
  },
  {
    id: 'pack-aptitude-hindi',
    title: 'समय, गति और दूरी (Time, Speed & Distance)',
    subtitle: 'प्रतियोगी परीक्षाओं के लिए तेज़ शॉर्टकट और ट्रेन के सवाल',
    topic: 'Time Speed and Distance Aptitude Shortcuts',
    goal: 'aptitude',
    language: 'hi',
    commuteMinutes: 10,
    sourceType: 'topic',
    createdAt: Date.now() - 86400000,
    savedOffline: true,
    geminiPowered: false,
    summary:
      'दूरी = गति × समय। km/h से m/s में बदलने के लिए 5/18 से गुणा करें और m/s से km/h के लिए 18/5 से। समान दिशा में चलती दो ट्रेनों की सापेक्ष गति (v1 - v2) और विपरीत दिशा में (v1 + v2) होती है।',
    lessons: [
      {
        id: 'hi-l1',
        title: '1. यूनिट कन्वर्ज़न का गोल्डन नियम (5/18 और 18/5)',
        durationMinutes: 5,
        keyTakeaway: 'km/h → m/s के लिए × 5/18 (छोटी इकाई = छोटा अंश 5); m/s → km/h के लिए × 18/5।',
        content:
          'परीक्षा में अक्सर गति km/h में और ट्रेन की लंबाई मीटर में दी जाती है। 1 km/h = 1000m / 3600s = 5/18 m/s होता है। जैसे 72 km/h = 72 × (5/18) = 20 m/s।',
        analogy:
          'याद रखने की ट्रिक: बड़े (km/h) से छोटे (m/s) में जाते समय ऊपर छोटा नंबर (5) रखें, और छोटे से बड़े में जाते समय ऊपर बड़ा नंबर (18) रखें।',
        completed: true,
      },
      {
        id: 'hi-l2',
        title: '2. सापेक्ष गति (Relative Speed) और औसत गति',
        durationMinutes: 5,
        keyTakeaway: 'समान दूरी के लिए औसत गति = 2xy / (x + y), कभी (x+y)/2 नहीं!',
        content:
          'जब दो ट्रेनें एक-दूसरे की ओर आएं तो गति जुड़ती है (v1 + v2), और एक ही दिशा में जाएं तो घटती है (|v1 - v2|)। यदि कोई व्यक्ति समान दूरी x और y की गति से तय करे, तो औसत गति हमेशा हरात्मक माध्य 2xy/(x+y) होती है।',
        analogy:
          'जैसे मेट्रो की दो ट्रेनें आमने-सामने से गुज़रें तो तेज़ लगती हैं (जोड़), और साथ-साथ चलें तो धीमी लगती हैं (घटाव)।',
        completed: false,
      },
    ],
    flashcards: [
      {
        id: 'hi-f1',
        front: '90 km/h को m/s में कैसे बदलें?',
        back: '90 × (5/18) = 25 m/s।',
        hint: '5/18 से गुणा करें।',
        mastered: true,
        reviewCount: 1,
      },
      {
        id: 'hi-f2',
        front: 'जब कोई ट्रेन किसी खंभे को पार करती है तो तय की गई दूरी क्या होती है?',
        back: 'केवल ट्रेन की अपनी लंबाई (L), क्योंकि खंभे की चौड़ाई नगण्य होती है।',
        hint: 'खंभे की तुलना में प्लेटफॉर्म की लंबाई सोचें।',
        mastered: false,
        reviewCount: 1,
      },
    ],
    quiz: [
      {
        id: 'hi-q1',
        question: 'यदि एक ट्रेन 54 km/h की गति से चल रही है, तो उसकी गति m/s में क्या होगी?',
        options: ['12 m/s', '15 m/s', '18 m/s', '20 m/s'],
        correctIndex: 1,
        explanation: '54 × (5/18) = 3 × 5 = 15 m/s।',
      },
      {
        id: 'hi-q2',
        question: 'आप ऑफिस 40 km/h से जाते हैं और 60 km/h से लौटते हैं। औसत गति क्या है?',
        options: ['50 km/h', '48 km/h', '52 km/h', '45 km/h'],
        correctIndex: 1,
        explanation: 'समान दूरी के लिए औसत गति = 2×40×60 / (40+60) = 4800 / 100 = 48 km/h।',
      },
    ],
    quizScores: [75],
  },
  {
    id: 'pack-marathi-exam',
    title: 'भारतीय राज्यघटना: मूलभूत हक्क (Fundamental Rights)',
    subtitle: 'MPSC व स्पर्धा परीक्षांसाठी झटपट उजळणी',
    topic: 'Fundamental Rights Indian Constitution Articles 12 to 35',
    goal: 'exam',
    language: 'mr',
    commuteMinutes: 15,
    sourceType: 'topic',
    createdAt: Date.now() - 3600000 * 6,
    savedOffline: true,
    geminiPowered: false,
    summary:
      'भारतीय संविधानाच्या भाग III (कलम 12 ते 35) मध्ये 6 मूलभूत हक्क दिले आहेत. याला भारताचा "मॅग्ना कार्टा" म्हणतात. कलम 32 (घटनात्मक उपाययोजनांचा हक्क) हा संविधानाचा आत्मा असल्याचे डॉ. बाबासाहेब आंबेडकर यांनी सांगितले.',
    lessons: [
      {
        id: 'mr-l1',
        title: '1. सहा मूलभूत हक्क आणि त्यांची कलमे',
        durationMinutes: 5,
        keyTakeaway: 'समानता (14-18), स्वातंत्र्य (19-22), शोषणाविरुद्ध (23-24), धर्मस्वातंत्र्य (25-28), सांस्कृतिक व शैक्षणिक (29-30), घटनात्मक उपाययोजना (32).',
        content:
          'मूळ संविधानात 7 मूलभूत हक्क होते. 44 व्या घटनादुरुस्तीने (1978) मालमत्तेचा हक्क (कलम 31) काढून कलम 300A अंतर्गत कायदेशीर हक्क बनवला. आणीबाणीच्या काळातही कलम 20 आणि 21 निलंबित होऊ शकत नाहीत.',
        analogy:
          'प्रवासातील सुरक्षा कवचाप्रमाणे—इतर सुविधा थांबू शकतात, पण कलम 20 व 21 हे नेहमी चालू राहणारे इमर्जन्सी ब्रेक आहेत.',
        completed: true,
      },
      {
        id: 'mr-l2',
        title: '2. कलम 32 आणि 5 रिट्स (Writs)',
        durationMinutes: 5,
        keyTakeaway: 'Habeas Corpus, Mandamus, Prohibition, Certiorari आणि Quo-Warranto हे 5 रिट्स सर्वोच्च न्यायालय कलम 32 नुसार काढते.',
        content:
          'जर मूलभूत हक्कांचे उल्लंघन झाले तर नागरिक थेट सर्वोच्च न्यायालयात (कलम 32) किंवा उच्च न्यायालयात (कलम 226) जाऊ शकतात. डॉ. आंबेडकर यांनी कलम 32 ला संविधानाचे हृदय आणि आत्मा म्हटले आहे.',
        analogy:
          'हे लोकल ट्रेनच्या तिकीट तपासनीसासारखे नसून थेट स्टेशन मास्तरकडे तक्रार करण्याचा जलद मार्ग आहे.',
        completed: false,
      },
    ],
    flashcards: [
      {
        id: 'mr-f1',
        front: 'कोणत्या घटनादुरुस्तीने मालमत्तेचा हक्क मूलभूत हक्कातून काढण्यात आला?',
        back: '44 वी घटनादुरुस्ती, 1978 (आता कलम 300A मध्ये कायदेशीर हक्क आहे).',
        hint: '1978 मधील दुरुस्ती लक्षात ठेवा.',
        mastered: false,
        reviewCount: 0,
      },
      {
        id: 'mr-f2',
        front: 'कलम 17 कशाशी संबंधित आहे?',
        back: 'अस्पृश्यता निवारण (Abolition of Untouchability).',
        hint: 'समानतेच्या हक्कातील (14-18) एक महत्त्वाचे कलम.',
        mastered: true,
        reviewCount: 1,
      },
    ],
    quiz: [
      {
        id: 'mr-q1',
        question: 'राष्ट्रीय आणीबाणीच्या काळातही कोणती कलमे निलंबित केली जाऊ शकत नाहीत?',
        options: ['कलम 14 व 15', 'कलम 19 व 20', 'कलम 20 व 21', 'कलम 25 व 26'],
        correctIndex: 2,
        explanation: '44 व्या घटनादुरुस्तीनुसार कलम 20 (गुन्ह्याबद्दल दोषसिद्धी संरक्षण) आणि कलम 21 (जीवित व व्यक्तिगत स्वातंत्र्य) कधीही निलंबित होत नाहीत.',
      },
      {
        id: 'mr-q2',
        question: 'डॉ. बाबासाहेब आंबेडकर यांनी संविधानाचा "हृदय आणि आत्मा" कशाला म्हटले आहे?',
        options: ['कलम 14', 'कलम 21', 'कलम 32', 'प्रस्तावना'],
        correctIndex: 2,
        explanation: 'कलम 32 (घटनात्मक उपाययोजनांचा हक्क) नागरिकांना थेट सर्वोच्च न्यायालयात जाण्याचा अधिकार देते.',
      },
    ],
    quizScores: [],
  },
  {
    id: 'pack-interview-sys',
    title: 'REST vs GraphQL vs gRPC — System Design',
    subtitle: 'Crisp trade-offs to nail backend & architecture interviews',
    topic: 'REST vs GraphQL vs gRPC API Design Tradeoffs',
    goal: 'interview',
    language: 'en',
    commuteMinutes: 10,
    sourceType: 'topic',
    createdAt: Date.now() - 3600000 * 2,
    savedOffline: false,
    geminiPowered: false,
    summary:
      'Choose REST for public, cache-friendly CRUD APIs; GraphQL when diverse clients (mobile/web) need flexible nested queries without over-fetching; and gRPC (HTTP/2 + Protobuf) for low-latency, strongly typed internal microservice communication.',
    lessons: [
      {
        id: 'int-l1',
        title: '1. The 30-Second Interview Framing',
        durationMinutes: 5,
        keyTakeaway: 'Never say one is "better"—frame the choice around caching, payload size, and team boundaries.',
        content:
          'Interviewers test judgment, not memorization. Start with: "REST maximizes HTTP caching and simplicity for public APIs; GraphQL eliminates over/under-fetching for complex UI screens; gRPC excels in internal service-to-service calls with binary Protobuf over HTTP/2."',
        analogy:
          'REST is a fixed combo meal, GraphQL is a custom thali where you pick exact items, and gRPC is an express cargo train between two warehouses.',
        completed: false,
      },
      {
        id: 'int-l2',
        title: '2. Follow-Up Traps to Watch Out For',
        durationMinutes: 5,
        keyTakeaway: 'GraphQL complicates HTTP caching and N+1 queries; gRPC needs grpc-web for browsers.',
        content:
          'If you recommend GraphQL, proactively mention solving N+1 database queries with DataLoader and handling rate limiting via query complexity limits. If you recommend gRPC, mention that browsers do not natively speak raw gRPC without an Envoy/grpc-web proxy.',
        analogy:
          'An express cargo train is super fast between hubs, but you still need a last-mile van (proxy) to deliver to a home doorstep (browser).',
        completed: false,
      },
    ],
    flashcards: [
      {
        id: 'int-f1',
        front: 'Why is HTTP caching harder in GraphQL than in REST?',
        back: 'GraphQL typically sends POST requests to a single /graphql endpoint, whereas REST uses cacheable GET URLs per resource.',
        hint: 'Think about HTTP methods and URLs.',
        mastered: false,
        reviewCount: 0,
      },
      {
        id: 'int-f2',
        front: 'What two technologies power gRPC performance?',
        back: 'Protocol Buffers (binary serialization) and HTTP/2 (multiplexed streaming).',
        hint: 'Serialization format + transport protocol.',
        mastered: false,
        reviewCount: 0,
      },
    ],
    quiz: [
      {
        id: 'int-q1',
        question: 'Which protocol is ideal for high-throughput internal microservice-to-microservice calls?',
        options: ['REST over HTTP/1.1', 'GraphQL over POST', 'gRPC over HTTP/2', 'SOAP XML'],
        correctIndex: 2,
        explanation: 'gRPC uses compact binary Protobuf payloads and multiplexed HTTP/2 streams for low-latency internal RPC.',
      },
    ],
    quizScores: [],
  },
];
