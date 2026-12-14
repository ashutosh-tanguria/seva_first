import type { Capability, EffectiveState, Facility, Village } from '../domain/model';

export type Language = 'en' | 'bn' | 'hi';
export type CardLanguage = Language | 'both' | 'en-hi';
export const copy = {
  title: ['Village readiness directory', 'গ্রামের স্বাস্থ্যসেবা তথ্য', 'गाँव की तैयारी निर्देशिका'],
  subtitle: ['Find a village and view dated demonstration records.', 'গ্রাম খুঁজে তারিখসহ প্রদর্শনী তথ্য দেখুন।', 'गाँव खोजें और तारीख़ के साथ प्रदर्शन जानकारी देखें।'],
  mode: ['Community edition', 'কমিউনিটি সংস্করণ', 'समुदाय संस्करण'],
  synthetic: ['Synthetic demonstration', 'কৃত্রিম তথ্যের প্রদর্শনী', 'कृत्रिम डेटा प्रदर्शन'],
  locked: ['Clinical distribution locked', 'চিকিৎসার কাজে বিতরণের অনুমোদন নেই', 'क्लिनिकल वितरण लॉक है'],
  urgency: ['Known or suspected snakebite? Seek urgent medical assessment now.', 'সাপে কামড়েছে বা সন্দেহ হলে এখনই জরুরি চিকিৎসা নিন।', 'साँप के काटने का संदेह हो? अभी तुरंत चिकित्सकीय जाँच कराएँ।'],
  urgencyDetail: ['Act even without pain or a visible mark. Do not wait for symptoms, the app or a connection.', 'ব্যথা বা দাগ না থাকলেও দেরি করবেন না। উপসর্গ, অ্যাপ বা সংযোগের জন্য অপেক্ষা করবেন না।', 'दर्द या निशान न हो तब भी देर न करें। लक्षण, ऐप या नेटवर्क का इंतज़ार न करें।'],
  search: ['Find your demonstration village', 'প্রদর্শনীর গ্রাম খুঁজুন', 'प्रदर्शन गाँव खोजें'],
  placeholder: ['Search by village name or ID', 'গ্রামের নাম বা আইডি দিয়ে খুঁজুন', 'गाँव के नाम या आईडी से खोजें'],
  noResults: ['No villages match this search. Try a village ID such as V01.', 'এই খোঁজে কোনো গ্রাম মেলেনি। V01-এর মতো একটি গ্রাম আইডি লিখুন।', 'इस खोज से कोई गाँव नहीं मिला। V01 जैसा गाँव आईडी लिखें।'],
  choose: ['Choose a village to display modelled road times.', 'মডেলের সড়কযাত্রার সময় দেখতে একটি গ্রাম বেছে নিন।', 'मॉडल यात्रा समय देखने के लिए एक गाँव चुनें।'],
  directory: ['Facility directory', 'স্বাস্থ্যকেন্দ্রের তালিকা', 'स्वास्थ्य केंद्र सूची'],
  awareness: ['Snakebite awareness', 'সাপের কামড় সম্পর্কে সচেতনতা', 'साँप के काटने से जुड़ी जागरूकता'],
  fallback: ['If the app or connection is unavailable', 'অ্যাপ বা সংযোগ না থাকলে', 'यदि ऐप या नेटवर्क उपलब्ध न हो'],
  card: ['Print village card', 'গ্রামের কার্ড ছাপুন', 'गाँव कार्ड प्रिंट करें'],
  planner: ['Planning workspace', 'পরিকল্পনার কর্মক্ষেত্র', 'योजना कार्यक्षेत्र'],
  packages: ['Offline packages', 'অফলাইন প্যাকেজ', 'ऑफ़लाइन पैकेज'],
  ready: ['Saved offline directory', 'সংরক্ষিত অফলাইন তালিকা', 'सहेजी गई ऑफ़लाइन सूची'],
  online: ['Backend reachable', 'স্থানীয় সার্ভারে সংযোগ আছে', 'स्थानीय सर्वर उपलब्ध है'],
  slow: ['Backend reachable · slow response', 'স্থানীয় সার্ভারে সংযোগ আছে · সাড়া ধীর', 'स्थानीय सर्वर उपलब्ध · धीमी प्रतिक्रिया'],
  offline: ['Browser reports offline', 'ব্রাউজারে ইন্টারনেট সংযোগ নেই', 'ब्राउज़र ऑफ़लाइन दिखा रहा है'],
  unavailable: ['Backend unavailable', 'স্থানীয় সার্ভারের সঙ্গে সংযোগ নেই', 'स्थानीय सर्वर उपलब्ध नहीं है'],
  unexpected: ['Unexpected backend response', 'স্থানীয় সার্ভার থেকে অপ্রত্যাশিত সাড়া', 'स्थानीय सर्वर से अप्रत्याशित उत्तर'],
  checking: ['Checking backend', 'স্থানীয় সার্ভারের সংযোগ পরীক্ষা চলছে', 'स्थानीय सर्वर की जाँच हो रही है'],
  pending: ['Checking saved directory…', 'সংরক্ষিত তালিকা পরীক্ষা চলছে…', 'सहेजी गई सूची की जाँच हो रही है…'],
  shellPending: ['Directory saved · offline shell preparation pending or unavailable.', 'তালিকা সংরক্ষিত · অফলাইন অ্যাপ প্রস্তুত হচ্ছে বা পাওয়া যাচ্ছে না।', 'सूची सहेजी गई · ऑफ़लाइन ऐप तैयारी बाकी या अनुपलब्ध है।'],
  storageIssue: ['Browser storage is unavailable. Use previously distributed printed information.', 'ব্রাউজারে তথ্য সংরক্ষণ করা যাচ্ছে না। আগে বিতরণ করা ছাপা তথ্য ব্যবহার করুন।', 'ब्राउज़र स्टोरेज उपलब्ध नहीं है। पहले बाँटी गई मुद्रित जानकारी का उपयोग करें।'],
  corrupt: ['A saved package could not be verified. Check offline packages for recovery.', 'সংরক্ষিত একটি প্যাকেজ যাচাই করা যায়নি। পুনরুদ্ধারের জন্য অফলাইন প্যাকেজ দেখুন।', 'सहेजा गया पैकेज सत्यापित नहीं हो सका। रिकवरी के लिए ऑफ़लाइन पैकेज देखें।'],
  noPack: ['No usable directory is saved on this browser.', 'এই ব্রাউজারে ব্যবহারযোগ্য কোনো তালিকা সংরক্ষিত নেই।', 'इस ब्राउज़र में कोई उपयोगी सूची सहेजी नहीं गई है।'],
  download: ['Download from the local server or import a validated backup in Offline packages.', 'স্থানীয় সার্ভার থেকে নামান বা অফলাইন প্যাকেজে যাচাইকৃত ব্যাকআপ যোগ করুন।', 'स्थानीय सर्वर से डाउनलोड करें या ऑफ़लाइन पैकेज में सत्यापित बैकअप आयात करें।'],
  snapshot: ['Snapshot date', 'তথ্যসংস্করণের তারিখ', 'स्नैपशॉट तिथि'],
  saved: ['Package saved', 'প্যাকেজ সংরক্ষণের তারিখ', 'पैकेज सहेजा गया'],
  cached: ['Dated demonstration records. Stock and services may change after the observation.', 'তারিখসহ প্রদর্শনী তথ্য। পর্যবেক্ষণের পরে মজুত ও পরিষেবা বদলাতে পারে।', 'तारीख़ सहित प्रदर्शन जानकारी। जाँच के बाद स्टॉक और सेवाएँ बदल सकती हैं।'],
  directoryHelp: ['Facility names are listed alphabetically. Road estimates use an invented graph and support planning only.', 'স্বাস্থ্যকেন্দ্রের নাম বর্ণানুক্রমে সাজানো। যাত্রার হিসাব কৃত্রিম সড়ক মডেলভিত্তিক এবং শুধু পরিকল্পনার জন্য।', 'स्वास्थ्य केंद्र वर्णानुक्रम में सूचीबद्ध हैं। यात्रा अनुमान कृत्रिम सड़क मॉडल पर हैं और केवल योजना के लिए हैं।'],
  noRoute: ['No modelled road route', 'সড়ক মডেলে কোনো পথ নেই', 'मॉडल में कोई सड़क मार्ग नहीं'],
  road: ['Modelled road time', 'মডেল অনুযায়ী যাত্রার সময়', 'मॉडल सड़क यात्रा समय'],
  min: ['min', 'মিনিট', 'मिनट'],
  noContact: ['Official contact field left blank for the demonstration.', 'প্রদর্শনীর জন্য সরকারি যোগাযোগের ঘর খালি।', 'प्रदर्शन के लिए आधिकारिक संपर्क स्थान खाली रखा गया है।'],
  records: ['Dated capability records', 'তারিখসহ সক্ষমতার তথ্য', 'तारीख़ सहित क्षमता रिकॉर्ड'],
  undated: ['No verification date', 'যাচাইয়ের তারিখ নেই', 'सत्यापन तिथि नहीं'],
  observed: ['Observed', 'পর্যবেক্ষণ', 'जाँच तिथि'],
  source: ['Source', 'উৎস', 'स्रोत'],
  seed: ['Synthetic fixture', 'কৃত্রিম নমুনা', 'कृत्रिम नमूना'],
  local: ['Locally published demo record', 'স্থানীয়ভাবে প্রকাশিত প্রদর্শনী তথ্য', 'स्थानीय रूप से प्रकाशित प्रदर्शन रिकॉर्ड'],
  rollback: ['Previous publisher version selected', 'প্রকাশকের আগের সংস্করণ বেছে নেওয়া হয়েছে', 'प्रकाशक का पिछला संस्करण चुना गया'],
  allUncertain: ['No dated available fields as of this snapshot.', 'এই সংস্করণের তারিখে কোনো সক্ষমতা উপলব্ধ বলে নথিভুক্ত নেই।', 'इस स्नैपशॉट तिथि तक कोई उपलब्ध क्षमता दर्ज नहीं है।'],
  awarenessText: ['Some bites are painless or go unnoticed. Symptoms may appear later. This app cannot diagnose or rule out a bite.', 'কিছু কামড়ে ব্যথা হয় না বা টের পাওয়া যায় না। উপসর্গ পরে দেখা দিতে পারে। এই অ্যাপ সাপের কামড় নির্ণয় বা বাদ দিতে পারে না।', 'कुछ दंश बिना दर्द के या अनजाने में हो सकते हैं। लक्षण बाद में दिख सकते हैं। यह ऐप काटने की पुष्टि या निदान नहीं कर सकता।'],
  breathing: ['Severe breathing difficulty or unconsciousness requires emergency medical help, regardless of cause.', 'কারণ যাই হোক, গুরুতর শ্বাসকষ্ট বা অচেতন হলে জরুরি চিকিৎসার সাহায্য নিন।', 'गंभीर साँस की तकलीफ़ या बेहोशी होने पर, कारण कोई भी हो, तुरंत आपातकालीन चिकित्सा सहायता लें।'],
  unsafe: ['Avoid cutting or sucking the wound, tight tourniquets and traditional remedies. Keep away from the snake.', 'ক্ষত কাটবেন না, চুষবেন না বা শক্ত করে বাঁধবেন না। লোকজ চিকিৎসার ওপর নির্ভর করবেন না। সাপ থেকে দূরে থাকুন।', 'घाव न काटें, न चूसें, कसा हुआ बंधन न बाँधें और घरेलू/पारंपरिक उपचार पर निर्भर न रहें। साँप से दूर रहें।'],
  prevention: ['Use a light at night, wear protective footwear, and keep living areas clear of clutter.', 'রাতে আলো ব্যবহার করুন, সুরক্ষার জুতো পরুন এবং বসবাসের জায়গা পরিষ্কার ও জঞ্জালমুক্ত রাখুন।', 'रात में टॉर्च या रोशनी का उपयोग करें, सुरक्षित जूते पहनें और घर के आसपास साफ़-सफ़ाई रखें।'],
  draft: ['Awareness, Bengali and Hindi wording require clinician and native-speaker review before distribution.', 'বিতরণের আগে সচেতনতা বার্তা ও বাংলা/হিন্দি অনুবাদ চিকিৎসক এবং সংশ্লিষ্ট ভাষাভাষী পর্যালোচনা করবেন।', 'सार्वजनिक वितरण से पहले जागरूकता संदेश और बंगाली/हिन्दी अनुवाद की चिकित्सक व मूल वक्ताओं द्वारा समीक्षा आवश्यक है।'],
  emergency: ['Emergency coordination', 'জরুরি সহায়তার ব্যবস্থা', 'आपातकालीन समन्वय'],
  emergencyDetail: ['Use locally approved contact information and community arrangements. Authorized contact numbers are blank in this demonstration.', 'স্থানীয়ভাবে অনুমোদিত যোগাযোগের তথ্য ও সহায়তার ব্যবস্থা ব্যবহার করুন। এই প্রদর্শনীতে অনুমোদিত নম্বরের ঘর খালি।', 'स्थानीय रूप से अनुमोदित संपर्क जानकारी और सामुदायिक व्यवस्था का उपयोग करें। इस प्रदर्शन में आधिकारिक नंबर खाली हैं।'],
  noInternet: ['Without internet, a previously installed shell and saved package can open on this device.', 'ইন্টারনেট না থাকলে আগে থেকে ইনস্টল করা অ্যাপ ও সংরক্ষিত প্যাকেজ এই ফোনে খোলা যাবে।', 'इंटरनेट के बिना भी, पहले से सहेजा गया ऐप और पैकेज इस डिवाइस पर खुल सकता है।'],
  noVoice: ['Voice service may work without mobile data. With no cellular signal, ordinary cellular calls, SMS and SOS cannot be sent. This app cannot check voice service.', 'মোবাইল ডেটা ছাড়াও ফোন করা যেতে পারে। মোবাইল সিগন্যাল না থাকলে সাধারণ ফোন, এসএমএস বা এসওএস পাঠানো যায় না। এই অ্যাপ ফোনের পরিষেবা পরীক্ষা করতে পারে না।', 'मोबाइल डेटा के बिना भी वॉइस कॉल चल सकती है। मोबाइल सिग्नल न होने पर सामान्य कॉल, एसएमएस या एसओएस नहीं भेजे जा सकते। यह ऐप वॉइस नेटवर्क की जाँच नहीं कर सकता।'],
  noGps: ['Search by name or village ID. Location permission and GPS are unnecessary for this schematic directory.', 'নাম বা গ্রাম আইডি দিয়ে খুঁজুন। এই নমুনা তালিকার জন্য ফোনের অবস্থান বা জিপিএস দরকার নেই।', 'नाम या गाँव आईडी से खोजें। इस नमूना सूची के लिए लोकेशन अनुमति या जीपीएस की आवश्यकता नहीं है।'],
  physical: ['Without a phone, power, a prior install or a saved package, use previously distributed printed information and locally authorized preparedness arrangements.', 'ফোন, চার্জ, আগে থেকে ইনস্টল করা অ্যাপ বা সংরক্ষিত প্যাকেজ না থাকলে আগে বিতরণ করা ছাপা তথ্য ও স্থানীয়ভাবে অনুমোদিত সহায়তার ব্যবস্থা ব্যবহার করুন।', 'फोन, बैटरी, पहले से सहेजे गए ऐप या पैकेज के बिना, पहले से वितरित मुद्रित जानकारी और स्थानीय अनुमोदित व्यवस्थाओं का उपयोग करें।'],
  printTitle: ['Village information card', 'গ্রামের তথ্য কার্ড', 'गाँव सूचना कार्ड'],
  printWarning: ['DEMONSTRATION — NOT FOR CLINICAL USE', 'শুধু প্রদর্শনীর জন্য — চিকিৎসায় ব্যবহার করবেন না', 'केवल प्रदर्शन हेतु — क्लिनिकल उपयोग के लिए नहीं'],
  print: ['Print or save PDF', 'ছাপুন বা পিডিএফ সংরক্ষণ করুন', 'प्रिंट करें या पीडीएफ सहेजें'],
  paper: ['Paper size', 'কাগজের মাপ', 'कागज़ का आकार'],
  cardLanguage: ['Card language', 'কার্ডের ভাষা', 'कार्ड की भाषा'],
  bilingual: ['Bilingual (EN + BN)', 'দ্বিভাষিক (EN + BN)', 'द्विभाषी (EN + BN)'],
  bilingualHi: ['Bilingual (EN + HI)', 'দ্বিভাষিক (EN + HI)', 'द्विभाषी (EN + HI)'],
  generated: ['Generated', 'তৈরির তারিখ', 'निर्माण तिथि'],
} as const;

const langIdx = (language: Language) => language === 'bn' ? 1 : language === 'hi' ? 2 : 0;
export const textFor = (language: Language, key: keyof typeof copy) => copy[key][langIdx(language)];

const capabilityBn: Record<Capability, string> = {
  antivenom: 'অ্যান্টিভেনম', ventilation: 'কার্যকর ভেন্টিলেশন', dialysis: 'ডায়ালিসিস', trained_staff: 'প্রশিক্ষিত কর্মী',
  emergency_24h: '২৪ ঘণ্টার জরুরি পরিষেবা', oxygen: 'অক্সিজেন', airway_support: 'শ্বাসনালি সহায়তা', power: 'বিদ্যুৎ',
  receiving: 'রোগী গ্রহণের সক্ষমতা', ambulance: 'অ্যাম্বুল্যান্স',
};
const capabilityHi: Record<Capability, string> = {
  antivenom: 'एंटीवेनम', ventilation: 'कार्यात्मक वेंटिलेशन', dialysis: 'डायलिसिस', trained_staff: 'प्रशिक्षित स्टाफ़',
  emergency_24h: '24 घंटे आपातकालीन सेवा', oxygen: 'ऑक्सीजन', airway_support: 'वायुमार्ग सहायता', power: 'बिजली',
  receiving: 'रोगी भर्ती क्षमता', ambulance: 'एम्बुलेंस',
};
const stateBn: Record<EffectiveState, string> = {
  available: 'উপলব্ধ বলে নথিভুক্ত', unavailable: 'অনুপলব্ধ বলে নথিভুক্ত', unknown: 'অজানা', stale: 'পুরোনো তথ্য', conflicting: 'পরস্পরবিরোধী',
};
const stateHi: Record<EffectiveState, string> = {
  available: 'उपलब्ध दर्ज', unavailable: 'अनुपलब्ध दर्ज', unknown: 'अज्ञात', stale: 'पुरानी जानकारी', conflicting: 'परस्पर विरोधी',
};
export { capabilityBn, capabilityHi, stateBn, stateHi };

export const villageName = (village: Village, language: Language) =>
  language === 'bn' ? `নমুনা গ্রাম ${village.id}` : language === 'hi' ? `नमूना गाँव ${village.id}` : village.name;

export const facilityName = (facility: Facility, language: Language) =>
  language === 'en' ? facility.name
    : language === 'bn' ? `${facility.type === 'PHC' ? 'নমুনা প্রাথমিক স্বাস্থ্যকেন্দ্র' : 'নমুনা হাসপাতাল'} ${facility.id}`
      : `${facility.type === 'PHC' ? 'नमूना प्राथमिक स्वास्थ्य केंद्र' : 'नमूना अस्पताल'} ${facility.id}`;

export function readPreference(key: string) {
  try { return localStorage.getItem('atlas:' + key); } catch { return null; }
}
export function savePreference(key: string, value: string) {
  try { localStorage.setItem('atlas:' + key, value); } catch { /* preference is optional */ }
}
