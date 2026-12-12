import type { Capability, EffectiveState, Facility, Village } from '../domain/model';

export type Language = 'en' | 'bn';
export type CardLanguage = Language | 'both';
export const copy = {
  title: ['Village readiness directory', 'গ্রামের স্বাস্থ্যসেবা তথ্য'],
  subtitle: ['Find a village and view dated demonstration records.', 'গ্রাম খুঁজে তারিখসহ প্রদর্শনী তথ্য দেখুন।'],
  mode: ['Community edition', 'কমিউনিটি সংস্করণ'],
  synthetic: ['Synthetic demonstration', 'কৃত্রিম তথ্যের প্রদর্শনী'],
  locked: ['Clinical distribution locked', 'চিকিৎসার কাজে বিতরণের অনুমোদন নেই'],
  urgency: ['Known or suspected snakebite? Seek urgent medical assessment now.', 'সাপে কামড়েছে বা সন্দেহ হলে এখনই জরুরি চিকিৎসা নিন।'],
  urgencyDetail: ['Act even without pain or a visible mark. Do not wait for symptoms, the app or a connection.', 'ব্যথা বা দাগ না থাকলেও দেরি করবেন না। উপসর্গ, অ্যাপ বা সংযোগের জন্য অপেক্ষা করবেন না।'],
  search: ['Find your demonstration village', 'প্রদর্শনীর গ্রাম খুঁজুন'],
  placeholder: ['Search by village name or ID', 'গ্রামের নাম বা আইডি দিয়ে খুঁজুন'],
  noResults: ['No villages match this search. Try a village ID such as V01.', 'এই খোঁজে কোনো গ্রাম মেলেনি। V01-এর মতো একটি গ্রাম আইডি লিখুন।'],
  choose: ['Choose a village to display modelled road times.', 'মডেলের সড়কযাত্রার সময় দেখতে একটি গ্রাম বেছে নিন।'],
  directory: ['Facility directory', 'স্বাস্থ্যকেন্দ্রের তালিকা'],
  awareness: ['Snakebite awareness', 'সাপের কামড় সম্পর্কে সচেতনতা'],
  fallback: ['If the app or connection is unavailable', 'অ্যাপ বা সংযোগ না থাকলে'],
  card: ['Print village card', 'গ্রামের কার্ড ছাপুন'],
  planner: ['Planning workspace', 'পরিকল্পনার কর্মক্ষেত্র'],
  packages: ['Offline packages', 'অফলাইন প্যাকেজ'],
  ready: ['Saved offline directory', 'সংরক্ষিত অফলাইন তালিকা'],
  online: ['Backend reachable', 'স্থানীয় সার্ভারে সংযোগ আছে'],
  slow: ['Backend reachable · slow response', 'স্থানীয় সার্ভারে সংযোগ আছে · সাড়া ধীর'],
  offline: ['Browser reports offline', 'ব্রাউজারে ইন্টারনেট সংযোগ নেই'],
  unavailable: ['Backend unavailable', 'স্থানীয় সার্ভারের সঙ্গে সংযোগ নেই'],
  unexpected: ['Unexpected backend response', 'স্থানীয় সার্ভার থেকে অপ্রত্যাশিত সাড়া'],
  checking: ['Checking backend', 'স্থানীয় সার্ভারের সংযোগ পরীক্ষা চলছে'],
  pending: ['Checking saved directory…', 'সংরক্ষিত তালিকা পরীক্ষা চলছে…'],
  shellPending: ['Directory saved · offline shell preparation pending or unavailable.', 'তালিকা সংরক্ষিত · অফলাইন অ্যাপ প্রস্তুত হচ্ছে বা পাওয়া যাচ্ছে না।'],
  storageIssue: ['Browser storage is unavailable. Use previously distributed printed information.', 'ব্রাউজারে তথ্য সংরক্ষণ করা যাচ্ছে না। আগে বিতরণ করা ছাপা তথ্য ব্যবহার করুন।'],
  corrupt: ['A saved package could not be verified. Check offline packages for recovery.', 'সংরক্ষিত একটি প্যাকেজ যাচাই করা যায়নি। পুনরুদ্ধারের জন্য অফলাইন প্যাকেজ দেখুন।'],
  noPack: ['No usable directory is saved on this browser.', 'এই ব্রাউজারে ব্যবহারযোগ্য কোনো তালিকা সংরক্ষিত নেই।'],
  download: ['Download from the local server or import a validated backup in Offline packages.', 'স্থানীয় সার্ভার থেকে নামান বা অফলাইন প্যাকেজে যাচাইকৃত ব্যাকআপ যোগ করুন।'],
  snapshot: ['Snapshot date', 'তথ্যসংস্করণের তারিখ'],
  saved: ['Package saved', 'প্যাকেজ সংরক্ষণের তারিখ'],
  cached: ['Dated demonstration records. Stock and services may change after the observation.', 'তারিখসহ প্রদর্শনী তথ্য। পর্যবেক্ষণের পরে মজুত ও পরিষেবা বদলাতে পারে।'],
  directoryHelp: ['Facility names are listed alphabetically. Road estimates use an invented graph and support planning only.', 'স্বাস্থ্যকেন্দ্রের নাম বর্ণানুক্রমে সাজানো। যাত্রার হিসাব কৃত্রিম সড়ক মডেলভিত্তিক এবং শুধু পরিকল্পনার জন্য।'],
  noRoute: ['No modelled road route', 'সড়ক মডেলে কোনো পথ নেই'],
  road: ['Modelled road time', 'মডেল অনুযায়ী যাত্রার সময়'],
  min: ['min', 'মিনিট'],
  noContact: ['Official contact field left blank for the demonstration.', 'প্রদর্শনীর জন্য সরকারি যোগাযোগের ঘর খালি।'],
  records: ['Dated capability records', 'তারিখসহ সক্ষমতার তথ্য'],
  undated: ['No verification date', 'যাচাইয়ের তারিখ নেই'],
  observed: ['Observed', 'পর্যবেক্ষণ'],
  source: ['Source', 'উৎস'],
  seed: ['Synthetic fixture', 'কৃত্রিম নমুনা'],
  local: ['Locally published demo record', 'স্থানীয়ভাবে প্রকাশিত প্রদর্শনী তথ্য'],
  rollback: ['Previous publisher version selected', 'প্রকাশকের আগের সংস্করণ বেছে নেওয়া হয়েছে'],
  allUncertain: ['No dated available fields as of this snapshot.', 'এই সংস্করণের তারিখে কোনো সক্ষমতা উপলব্ধ বলে নথিভুক্ত নেই।'],
  awarenessText: ['Some bites are painless or go unnoticed. Symptoms may appear later. This app cannot diagnose or rule out a bite.', 'কিছু কামড়ে ব্যথা হয় না বা টের পাওয়া যায় না। উপসর্গ পরে দেখা দিতে পারে। এই অ্যাপ সাপের কামড় নির্ণয় বা বাদ দিতে পারে না।'],
  breathing: ['Severe breathing difficulty or unconsciousness requires emergency medical help, regardless of cause.', 'কারণ যাই হোক, গুরুতর শ্বাসকষ্ট বা অচেতন হলে জরুরি চিকিৎসার সাহায্য নিন।'],
  unsafe: ['Avoid cutting or sucking the wound, tight tourniquets and traditional remedies. Keep away from the snake.', 'ক্ষত কাটবেন না, চুষবেন না বা শক্ত করে বাঁধবেন না। লোকজ চিকিৎসার ওপর নির্ভর করবেন না। সাপ থেকে দূরে থাকুন।'],
  prevention: ['Use a light at night, wear protective footwear, and keep living areas clear of clutter.', 'রাতে আলো ব্যবহার করুন, সুরক্ষার জুতো পরুন এবং বসবাসের জায়গা পরিষ্কার ও জঞ্জালমুক্ত রাখুন।'],
  draft: ['Awareness and Bengali wording require clinician and native-speaker review before distribution.', 'বিতরণের আগে সচেতনতা বার্তা ও বাংলা অনুবাদ চিকিৎসক এবং বাংলা ভাষাভাষী পর্যালোচনা করবেন।'],
  emergency: ['Emergency coordination', 'জরুরি সহায়তার ব্যবস্থা'],
  emergencyDetail: ['Use locally approved contact information and community arrangements. Authorized contact numbers are blank in this demonstration.', 'স্থানীয়ভাবে অনুমোদিত যোগাযোগের তথ্য ও সহায়তার ব্যবস্থা ব্যবহার করুন। এই প্রদর্শনীতে অনুমোদিত নম্বরের ঘর খালি।'],
  noInternet: ['Without internet, a previously installed shell and saved package can open on this device.', 'ইন্টারনেট না থাকলে আগে থেকে ইনস্টল করা অ্যাপ ও সংরক্ষিত প্যাকেজ এই ফোনে খোলা যাবে।'],
  noVoice: ['Voice service may work without mobile data. With no cellular signal, ordinary cellular calls, SMS and SOS cannot be sent. This app cannot check voice service.', 'মোবাইল ডেটা ছাড়াও ফোন করা যেতে পারে। মোবাইল সিগন্যাল না থাকলে সাধারণ ফোন, এসএমএস বা এসওএস পাঠানো যায় না। এই অ্যাপ ফোনের পরিষেবা পরীক্ষা করতে পারে না।'],
  noGps: ['Search by name or village ID. Location permission and GPS are unnecessary for this schematic directory.', 'নাম বা গ্রাম আইডি দিয়ে খুঁজুন। এই নমুনা তালিকার জন্য ফোনের অবস্থান বা জিপিএস দরকার নেই।'],
  physical: ['Without a phone, power, a prior install or a saved package, use previously distributed printed information and locally authorized preparedness arrangements.', 'ফোন, চার্জ, আগে থেকে ইনস্টল করা অ্যাপ বা সংরক্ষিত প্যাকেজ না থাকলে আগে বিতরণ করা ছাপা তথ্য ও স্থানীয়ভাবে অনুমোদিত সহায়তার ব্যবস্থা ব্যবহার করুন।'],
  printTitle: ['Village information card', 'গ্রামের তথ্য কার্ড'],
  printWarning: ['DEMONSTRATION — NOT FOR CLINICAL USE', 'শুধু প্রদর্শনীর জন্য — চিকিৎসায় ব্যবহার করবেন না'],
  print: ['Print or save PDF', 'ছাপুন বা পিডিএফ সংরক্ষণ করুন'],
  paper: ['Paper size', 'কাগজের মাপ'],
  cardLanguage: ['Card language', 'কার্ডের ভাষা'],
  bilingual: ['Bilingual', 'দ্বিভাষিক'],
  generated: ['Generated', 'তৈরির তারিখ'],
} as const;
export const textFor = (language: Language, key: keyof typeof copy) => copy[key][language === 'en' ? 0 : 1];

const capabilityBn: Record<Capability, string> = {
  antivenom: 'অ্যান্টিভেনম', ventilation: 'কার্যকর ভেন্টিলেশন', dialysis: 'ডায়ালিসিস', trained_staff: 'প্রশিক্ষিত কর্মী',
  emergency_24h: '২৪ ঘণ্টার জরুরি পরিষেবা', oxygen: 'অক্সিজেন', airway_support: 'শ্বাসনালি সহায়তা', power: 'বিদ্যুৎ',
  receiving: 'রোগী গ্রহণের সক্ষমতা', ambulance: 'অ্যাম্বুল্যান্স',
};
const stateBn: Record<EffectiveState, string> = {
  available: 'উপলব্ধ বলে নথিভুক্ত', unavailable: 'অনুপলব্ধ বলে নথিভুক্ত', unknown: 'অজানা', stale: 'পুরোনো তথ্য', conflicting: 'পরস্পরবিরোধী',
};
export { capabilityBn, stateBn };
export const villageName = (village: Village, language: Language) => language === 'bn' ? `নমুনা গ্রাম ${village.id}` : village.name;
export const facilityName = (facility: Facility, language: Language) => language === 'en' ? facility.name
  : `${facility.type === 'PHC' ? 'নমুনা প্রাথমিক স্বাস্থ্যকেন্দ্র' : 'নমুনা হাসপাতাল'} ${facility.id}`;

export function readPreference(key: string) {
  try { return localStorage.getItem('atlas:' + key); } catch { return null; }
}
export function savePreference(key: string, value: string) {
  try { localStorage.setItem('atlas:' + key, value); } catch { /* preference is optional */ }
}
