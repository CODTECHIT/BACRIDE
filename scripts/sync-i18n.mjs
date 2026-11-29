import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const en = {
  common: {
    back: 'Back',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    continue: 'Continue',
    language: 'Language',
    logout: 'Log Out',
    settings: 'Settings',
    earnAmount: 'Earn ₹{{amount}}',
  },
  language: {
    title: 'Choose Language',
    subtitle: '22 Indian languages & English',
    searchPlaceholder: 'Search Hindi, Telugu, Tamil, Bengali...',
    noResults: 'No matching language found',
  },
  nav: {
    ride: 'Ride',
    parcel: 'Parcel',
    autoPool: 'Auto Pool',
    profile: 'Profile',
  },
  drawer: {
    home: 'Home',
    chooseRide: 'Choose a Ride',
    parcelDelivery: 'Parcel Delivery',
    history: 'Ride & Parcel History',
    savedPlaces: 'Saved Places',
    notifications: 'Notifications',
    support: 'Help & Support',
    account: 'My Account',
    changeLanguage: 'App Language',
  },
  login: {
    signInTitle: 'Sign in with Mobile Number',
    verifyOtpTitle: 'Verify OTP',
    signInSubtitle: 'Enter your 10-digit mobile number to continue',
    otpSent: '4-digit code sent to +91 {{phone}}',
    mobileNumber: 'Mobile Number',
    sendOtp: 'Send OTP',
    orContinueWith: 'or continue with',
    google: 'Google',
    appleId: 'Apple ID',
    verifyContinue: 'Verify & Continue',
    didntReceive: "Didn't receive code?",
    resendOtp: 'Resend OTP',
    termsNotice: "By continuing, you agree to Bacride's Terms of Service and Privacy Policy.",
  },
  account: {
    title: 'My Account',
    wallet: 'Bacride Wallet',
    addMoney: 'Add Money +',
    recentRides: 'Recent Rides',
    savedPlaces: 'Saved Places',
    referralRewards: 'Referral Rewards',
    supportHelp: 'Support Help',
    rideHistory: 'Ride History',
    parcelHistory: 'Parcel History',
    referralAndRewards: 'Referral & Rewards',
    profileDetails: 'Profile Details',
    helpAndSupport: 'Help & Support',
    appLanguage: 'Language',
  },
  rider: {
    loginTitle: 'Welcome Rider 👋',
    verifyOtpTitle: 'Verify OTP 👋',
    loginSubtitle: 'Login to start earning',
    or: 'or',
    continueWithGoogle: 'Continue with Google',
    completeKyc: 'Complete KYC / Profile',
    home: 'Home',
    trips: 'Trips',
    earnings: 'Earnings',
    wallet: 'Wallet',
    profile: 'Profile',
    partnerHome: 'Partner Home',
    selectTripType: 'Select Trip Type',
    incomingRequests: 'Incoming Requests',
    activeTrip: 'Active Trip',
    earningsWallet: 'Earnings & Wallet',
    registrationKyc: 'Registration & KYC',
    tripHistory: 'Trip History',
    supportSos: 'Support & SOS',
    goOnline: 'Go Online',
    goOffline: 'Go Offline',
  },
  admin: {
    consoleTitle: 'Admin Console',
    centralConsole: 'Central Management Console',
    searchPlaceholder: 'Search...',
    operationsCity: 'Operations City',
    superAdmin: 'Super Admin',
    adminRole: 'Admin',
    dashboard: 'Dashboard',
    operations: 'Operations',
    users: 'Users',
    partners: 'Partners',
    kyc: 'KYC & Verification',
    rides: 'Rides',
    parcels: 'Parcel Delivery',
    tracking: 'Live Tracking',
    finance: 'Finance & Payouts',
    fare: 'Fare & Pricing',
    incentives: 'Incentives & Bonus',
    coupons: 'Coupons & Referrals',
    notifications: 'Notifications & Banners',
    support: 'Support & Tickets',
    sos: 'SOS Alerts',
    reports: 'Reports & Exports',
    cms: 'CMS (Terms, Privacy, FAQ)',
    subadmins: 'Sub-Admins & Roles',
    settings: 'Settings',
    language: 'Language',
  },
};

const translations = {
  en,
  hi: {
    common: { back: 'वापस', close: 'बंद करें', cancel: 'रद्द करें', confirm: 'पुष्टि करें', continue: 'जारी रखें', language: 'भाषा', logout: 'लॉग आउट', settings: 'सेटिंग्स', earnAmount: '₹{{amount}} कमाएं' },
    language: { title: 'भाषा चुनें', subtitle: '22 भारतीय भाषाएं और अंग्रेज़ी', searchPlaceholder: 'हिन्दी, तेलुगु, तमिल, बांग्ला खोजें...', noResults: 'कोई भाषा नहीं मिली' },
    nav: { ride: 'राइड', parcel: 'पार्सल', autoPool: 'ऑटो पूल', profile: 'प्रोफ़ाइल' },
    drawer: { home: 'होम', chooseRide: 'राइड चुनें', parcelDelivery: 'पार्सल डिलीवरी', history: 'राइड और पार्सल इतिहास', savedPlaces: 'सहेजे गए स्थान', notifications: 'सूचनाएं', support: 'सहायता और समर्थन', account: 'मेरा खाता', changeLanguage: 'ऐप भाषा' },
    login: { signInTitle: 'मोबाइल नंबर से साइन इन करें', verifyOtpTitle: 'OTP सत्यापित करें', signInSubtitle: 'जारी रखने के लिए अपना 10-अंकीय मोबाइल नंबर दर्ज करें', otpSent: '+91 {{phone}} पर 4-अंकीय कोड भेजा गया', mobileNumber: 'मोबाइल नंबर', sendOtp: 'OTP भेजें', orContinueWith: 'या इसके साथ जारी रखें', google: 'Google', appleId: 'Apple ID', verifyContinue: 'सत्यापित करें और जारी रखें', didntReceive: 'कोड नहीं मिला?', resendOtp: 'OTP पुनः भेजें', termsNotice: 'जारी रखकर, आप Bacride की सेवा की शर्तों और गोपनीयता नीति से सहमत हैं।' },
    account: { title: 'मेरा खाता', wallet: 'Bacride वॉलेट', addMoney: 'पैसे जोड़ें +', recentRides: 'हाल की राइड्स', savedPlaces: 'सहेजे गए स्थान', referralRewards: 'रेफरल पुरस्कार', supportHelp: 'सहायता', rideHistory: 'राइड इतिहास', parcelHistory: 'पार्सल इतिहास', referralAndRewards: 'रेफरल और पुरस्कार', profileDetails: 'प्रोफ़ाइल विवरण', helpAndSupport: 'सहायता और समर्थन', appLanguage: 'भाषा' },
    rider: {
      loginTitle: 'स्वागत है राइडर 👋', verifyOtpTitle: 'OTP सत्यापित करें 👋', loginSubtitle: 'कमाई शुरू करने के लिए लॉगिन करें', or: 'या', continueWithGoogle: 'Google से जारी रखें', completeKyc: 'KYC / प्रोफ़ाइल पूरा करें',
      home: 'होम', trips: 'ट्रिप्स', earnings: 'कमाई', wallet: 'वॉलेट', profile: 'प्रोफ़ाइल',
      partnerHome: 'पार्टनर होम', selectTripType: 'ट्रिप प्रकार चुनें', incomingRequests: 'आने वाले अनुरोध', activeTrip: 'सक्रिय ट्रिप', earningsWallet: 'कमाई और वॉलेट', registrationKyc: 'पंजीकरण और KYC', tripHistory: 'ट्रिप इतिहास', supportSos: 'सहायता और SOS', goOnline: 'ऑनलाइन जाएं', goOffline: 'ऑफलाइन जाएं',
    },
    admin: {
      consoleTitle: 'एडमिन कंसोल', centralConsole: 'केंद्रीय प्रबंधन कंसोल', searchPlaceholder: 'खोजें...', operationsCity: 'ऑपरेशंस शहर', superAdmin: 'सुपर एडमिन', adminRole: 'एडमिन',
      dashboard: 'डैशबोर्ड', operations: 'ऑपरेशंस', users: 'उपयोगकर्ता', partners: 'पार्टनर्स', kyc: 'KYC और सत्यापन', rides: 'राइड्स', parcels: 'पार्सल डिलीवरी',
      tracking: 'लाइव ट्रैकिंग', finance: 'वित्त और भुगतान', fare: 'किराया और मूल्य', incentives: 'प्रोत्साहन और बोनस', coupons: 'कूपन और रेफरल',
      notifications: 'सूचनाएं और बैनर', support: 'सहायता और टिकट', sos: 'SOS अलर्ट', reports: 'रिपोर्ट और निर्यात', cms: 'CMS (नियम, गोपनीयता)', subadmins: 'सब-एडमिन और भूमिकाएं', settings: 'सेटिंग्स', language: 'भाषा',
    },
  },
  te: {
    common: { back: 'వెనుకకు', close: 'మూసివేయండి', cancel: 'రద్దు చేయండి', confirm: 'నిర్ధారించండి', continue: 'కొనసాగించండి', language: 'భాష', logout: 'లాగ్ అవుట్', settings: 'సెట్టింగ్‌లు', earnAmount: '₹{{amount}} సంపాదించండి' },
    language: { title: 'భాషను ఎంచుకోండి', subtitle: '22 భారతీయ భాషలు & ఆంగ్లం', searchPlaceholder: 'హిందీ, తెలుగు, తమిళం వెతకండి...', noResults: 'భాష కనుగొనబడలేదు' },
    nav: { ride: 'రైడ్', parcel: 'పార్సెల్', autoPool: 'ఆటో పూల్', profile: 'ప్రొఫైల్' },
    drawer: { home: 'హోమ్', chooseRide: 'రైడ్ ఎంచుకోండి', parcelDelivery: 'పార్సెల్ డెలివరీ', history: 'రైడ్ & పార్సెల్ చరిత్ర', savedPlaces: 'సేవ్ చేసిన స్థలాలు', notifications: 'నోటిఫికేషన్లు', support: 'సహాయం & మద్దతు', account: 'నా ఖాతా', changeLanguage: 'యాప్ భాష' },
    login: { signInTitle: 'మొబైల్ నంబర్‌తో సైన్ ఇన్ చేయండి', verifyOtpTitle: 'OTP నిర్ధారించండి', signInSubtitle: 'కొనసాగించడానికి మీ 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి', otpSent: '+91 {{phone}} కు 4-అంకెల కోడ్ పంపబడింది', mobileNumber: 'మొబైల్ నంబర్', sendOtp: 'OTP పంపండి', orContinueWith: 'లేదా దీనితో కొనసాగండి', google: 'Google', appleId: 'Apple ID', verifyContinue: 'నిర్ధారించి కొనసాగించండి', didntReceive: 'కోడ్ రాలేదా?', resendOtp: 'OTP మళ్లీ పంపండి', termsNotice: 'కొనసాగించడం ద్వారా, మీరు Bacride సేవా నిబంధనలు మరియు గోప్యతా విధానానికి అంగీకరిస్తున్నారు.' },
    account: { title: 'నా ఖాతా', wallet: 'Bacride వాలెట్', addMoney: 'డబ్బు జోడించండి +', recentRides: 'ఇటీవలి రైడ్‌లు', savedPlaces: 'సేవ్ చేసిన స్థలాలు', referralRewards: 'రిఫరల్ రివార్డులు', supportHelp: 'సహాయం', rideHistory: 'రైడ్ చరిత్ర', parcelHistory: 'పార్సెల్ చరిత్ర', referralAndRewards: 'రిఫరల్ & రివార్డులు', profileDetails: 'ప్రొఫైల్ వివరాలు', helpAndSupport: 'సహాయం & మద్దతు', appLanguage: 'భాష' },
    rider: {
      loginTitle: 'స్వాగతం రైడర్ 👋', verifyOtpTitle: 'OTP నిర్ధారించండి 👋', loginSubtitle: 'సంపాదన ప్రారంభించడానికి లాగిన్ చేయండి', or: 'లేదా', continueWithGoogle: 'Google తో కొనసాగండి', completeKyc: 'KYC / ప్రొఫైల్ పూర్తి చేయండి',
      home: 'హోమ్', trips: 'ట్రిప్స్', earnings: 'సంపాదన', wallet: 'వాలెట్', profile: 'ప్రొఫైల్',
      partnerHome: 'పార్ట్‌నర్ హోమ్', selectTripType: 'ట్రిప్ రకం ఎంచుకోండి', incomingRequests: 'వచ్చే అభ్యర్థనలు', activeTrip: 'యాక్టివ్ ట్రిప్', earningsWallet: 'సంపాదన & వాలెట్', registrationKyc: 'నమోదు & KYC', tripHistory: 'ట్రిప్ చరిత్ర', supportSos: 'మద్దతు & SOS', goOnline: 'ఆన్‌లైన్ వెళ్ళండి', goOffline: 'ఆఫ్‌లైన్ వెళ్ళండి',
    },
    admin: {
      consoleTitle: 'అడ్మిన్ కన్సోల్', centralConsole: 'కేంద్ర నిర్వహణ కన్సోల్', searchPlaceholder: 'వెతకండి...', operationsCity: 'ఆపరేషన్స్ నగరం', superAdmin: 'సూపర్ అడ్మిన్', adminRole: 'అడ్మిన్',
      dashboard: 'డాష్‌బోర్డ్', operations: 'ఆపరేషన్స్', users: 'వినియోగదారులు', partners: 'పార్ట్‌నర్లు', kyc: 'KYC & ధృవీకరణ', rides: 'రైడ్‌లు', parcels: 'పార్సెల్ డెలివరీ',
      tracking: 'లైవ్ ట్రాకింగ్', finance: 'ఫైనాన్స్ & చెల్లింపులు', fare: 'ధరలు & ఛార్జీలు', incentives: 'ప్రోత్సాహకాలు & బోనస్', coupons: 'కూపన్లు & రిఫరల్స్',
      notifications: 'నోటిఫికేషన్లు & బ్యానర్లు', support: 'మద్దతు & టికెట్లు', sos: 'SOS హెచ్చరికలు', reports: 'నివేదికలు & ఎగుమతులు', cms: 'CMS (నిబంధనలు, FAQ)', subadmins: 'సబ్-అడ్మిన్లు', settings: 'సెట్టింగ్‌లు', language: 'భాష',
    },
  },
  ta: {
    common: { back: 'பின்', close: 'மூடு', cancel: 'ரத்து செய்', confirm: 'உறுதி செய்', continue: 'தொடரவும்', language: 'மொழி', logout: 'வெளியேறு', settings: 'அமைப்புகள்', earnAmount: '₹{{amount}} சம்பாதிக்கவும்' },
    language: { title: 'மொழியைத் தேர்ந்தெடுக்கவும்', subtitle: '22 இந்திய மொழிகள் & ஆங்கிலம்', searchPlaceholder: 'தமிழ், இந்தி, தெலுங்கு தேடுங்கள்...', noResults: 'மொழி கிடைக்கவில்லை' },
    nav: { ride: 'பயணம்', parcel: 'பார்சல்', autoPool: 'ஆட்டோ பூல்', profile: 'சுயவிவரம்' },
    drawer: { home: 'முகப்பு', chooseRide: 'பயணத்தைத் தேர்ந்தெடுக்கவும்', parcelDelivery: 'பார்சல் டெலிவரி', history: 'பயண & பார்சல் வரலாறு', savedPlaces: 'சேமித்த இடங்கள்', notifications: 'அறிவிப்புகள்', support: 'உதவி & ஆதரவு', account: 'என் கணக்கு', changeLanguage: 'செயலி மொழி' },
    login: { signInTitle: 'மொபைல் எண்ணுடன் உள்நுழையவும்', verifyOtpTitle: 'OTP சரிபார்க்கவும்', signInSubtitle: 'தொடர உங்கள் 10-இலக்க மொபைல் எண்ணை உள்ளிடவும்', otpSent: '+91 {{phone}} க்கு 4-இலக்க குறியீடு அனுப்பப்பட்டது', mobileNumber: 'மொபைல் எண்', sendOtp: 'OTP அனுப்பு', orContinueWith: 'அல்லது இதன் மூலம் தொடரவும்', google: 'Google', appleId: 'Apple ID', verifyContinue: 'சரிபார்த்து தொடரவும்', didntReceive: 'குறியீடு வரவில்லையா?', resendOtp: 'OTP மீண்டும் அனுப்பு', termsNotice: 'தொடர்வதன் மூலம், Bacride சேவை விதிமுறைகள் மற்றும் தனியுரிமைக் கொள்கையை ஏற்கிறீர்கள்.' },
    account: { title: 'என் கணக்கு', wallet: 'Bacride வாலட்', addMoney: 'பணம் சேர்க்க +', recentRides: 'சமீபத்திய பயணங்கள்', savedPlaces: 'சேமித்த இடங்கள்', referralRewards: 'பரிந்துரை வெகுமதிகள்', supportHelp: 'உதவி', rideHistory: 'பயண வரலாறு', parcelHistory: 'பார்சல் வரலாறு', referralAndRewards: 'பரிந்துரை & வெகுமதிகள்', profileDetails: 'சுயவிவர விவரங்கள்', helpAndSupport: 'உதவி & ஆதரவு', appLanguage: 'மொழி' },
    rider: {
      loginTitle: 'வரவேற்கிறோம் ரைடர் 👋', verifyOtpTitle: 'OTP சரிபார்க்கவும் 👋', loginSubtitle: 'சம்பாதிக்கத் தொடங்க உள்நுழையவும்', or: 'அல்லது', continueWithGoogle: 'Google மூலம் தொடரவும்', completeKyc: 'KYC / சுயவிவரத்தை முடிக்கவும்',
      home: 'முகப்பு', trips: 'பயணங்கள்', earnings: 'வருமானம்', wallet: 'வாலட்', profile: 'சுயவிவரம்',
      partnerHome: 'பார்ட்னர் முகப்பு', selectTripType: 'பயண வகையைத் தேர்ந்தெடுக்கவும்', incomingRequests: 'வரும் கோரிக்கைகள்', activeTrip: 'செயலில் உள்ள பயணம்', earningsWallet: 'வருமானம் & வாலட்', registrationKyc: 'பதிவு & KYC', tripHistory: 'பயண வரலாறு', supportSos: 'ஆதரவு & SOS', goOnline: 'ஆன்லைன் செல்', goOffline: 'ஆஃப்லைன் செல்',
    },
    admin: {
      consoleTitle: 'நிர்வாக கன்சோல்', centralConsole: 'மைய மேலாண்மை கன்சோல்', searchPlaceholder: 'தேடு...', operationsCity: 'செயல்பாட்டு நகரம்', superAdmin: 'சூப்பர் அட்மின்', adminRole: 'அட்மின்',
      dashboard: 'டாஷ்போர்டு', operations: 'செயல்பாடுகள்', users: 'பயனர்கள்', partners: 'பார்ட்னர்கள்', kyc: 'KYC & சரிபார்ப்பு', rides: 'பயணங்கள்', parcels: 'பார்சல் டெலிவரி',
      tracking: 'நேரடி கண்காணிப்பு', finance: 'நிதி & கட்டணங்கள்', fare: 'கட்டணம் & விலை', incentives: 'ஊக்கத்தொகை & போனஸ்', coupons: 'கூப்பன்கள் & பரிந்துரைகள்',
      notifications: 'அறிவிப்புகள் & பேனர்கள்', support: 'ஆதரவு & டிக்கெட்டுகள்', sos: 'SOS எச்சரிக்கைகள்', reports: 'அறிக்கைகள் & ஏற்றுமதி', cms: 'CMS (விதிமுறைகள்)', subadmins: 'துணை நிர்வாகிகள்', settings: 'அமைப்புகள்', language: 'மொழி',
    },
  },
  bn: {
    common: { back: 'ফিরুন', close: 'বন্ধ করুন', cancel: 'বাতিল', confirm: 'নিশ্চিত করুন', continue: 'এগিয়ে যান', language: 'ভাষা', logout: 'লগ আউট', settings: 'সেটিংস', earnAmount: '₹{{amount}} আয় করুন' },
    language: { title: 'ভাষা বেছে নিন', subtitle: '২২টি ভারতীয় ভাষা ও ইংরেজি', searchPlaceholder: 'বাংলা, হিন্দি, তামিল খুঁজুন...', noResults: 'কোনো ভাষা পাওয়া যায়নি' },
    nav: { ride: 'রাইড', parcel: 'পার্সেল', autoPool: 'অটো পুল', profile: 'প্রোফাইল' },
    drawer: { home: 'হোম', chooseRide: 'রাইড বেছে নিন', parcelDelivery: 'পার্সেল ডেলিভারি', history: 'রাইড ও পার্সেল ইতিহাস', savedPlaces: 'সংরক্ষিত স্থান', notifications: 'বিজ্ঞপ্তি', support: 'সহায়তা ও সমর্থন', account: 'আমার অ্যাকাউন্ট', changeLanguage: 'অ্যাপের ভাষা' },
    login: { signInTitle: 'মোবাইল নম্বর দিয়ে সাইন ইন করুন', verifyOtpTitle: 'OTP যাচাই করুন', signInSubtitle: 'এগিয়ে যেতে আপনার ১০-অঙ্কের মোবাইল নম্বর দিন', otpSent: '+91 {{phone}} নম্বরে ৪-অঙ্কের কোড পাঠানো হয়েছে', mobileNumber: 'মোবাইল নম্বর', sendOtp: 'OTP পাঠান', orContinueWith: 'অথবা চালিয়ে যান', google: 'Google', appleId: 'Apple ID', verifyContinue: 'যাচাই করে এগিয়ে যান', didntReceive: 'কোড পাননি?', resendOtp: 'পুনরায় OTP পাঠান', termsNotice: 'এগিয়ে যাওয়ার মাধ্যমে আপনি Bacride-এর শর্তাবলী এবং গোপনীয়তা নীতিতে সম্মত হচ্ছেন।' },
    account: { title: 'আমার অ্যাকাউন্ট', wallet: 'Bacride ওয়ালেট', addMoney: 'টাকা যোগ করুন +', recentRides: 'সাম্প্রতিক রাইড', savedPlaces: 'সংরক্ষিত স্থান', referralRewards: 'রেফারেল পুরস্কার', supportHelp: 'সহায়তা', rideHistory: 'রাইডের ইতিহাস', parcelHistory: 'পার্সেলের ইতিহাস', referralAndRewards: 'রেফারেল ও পুরস্কার', profileDetails: 'প্রোফাইল বিবরণ', helpAndSupport: 'সহায়তা ও সমর্থন', appLanguage: 'ভাষা' },
    rider: {
      loginTitle: 'স্বাগতম রাইডার 👋', verifyOtpTitle: 'OTP যাচাই করুন 👋', loginSubtitle: 'আয় শুরু করতে লগইন করুন', or: 'অথবা', continueWithGoogle: 'Google দিয়ে চালিয়ে যান', completeKyc: 'KYC / প্রোফাইল সম্পূর্ণ করুন',
      home: 'হোম', trips: 'ট্রিপ', earnings: 'আয়', wallet: 'ওয়ালেট', profile: 'প্রোফাইল',
      partnerHome: 'পার্টনার হোম', selectTripType: 'ট্রিপের ধরন বেছে নিন', incomingRequests: 'আগত অনুরোধ', activeTrip: 'সক্রিয় ট্রিপ', earningsWallet: 'আয় ও ওয়ালেট', registrationKyc: 'নিবন্ধন ও KYC', tripHistory: 'ট্রিপ ইতিহাস', supportSos: 'সহায়তা ও SOS', goOnline: 'অনলাইন যান', goOffline: 'অফলাইন যান',
    },
    admin: {
      consoleTitle: 'অ্যাডমিন কনসোল', centralConsole: 'সেন্ট্রাল ম্যানেজমেন্ট কনসোল', searchPlaceholder: 'খুঁজুন...', operationsCity: 'অপারেশনস শহর', superAdmin: 'সুপার অ্যাডমিন', adminRole: 'অ্যাডমিন',
      dashboard: 'ড্যাশবোর্ড', operations: 'অপারেশনস', users: 'ব্যবহারকারী', partners: 'পার্টনার', kyc: 'KYC ও যাচাইকরণ', rides: 'রাইড', parcels: 'পার্সেল ডেলিভারি',
      tracking: 'লাইভ ট্র্যাকিং', finance: 'অর্থ ও পেআউট', fare: 'ভাড়া ও মূল্য', incentives: 'ইনসেন্টিভ ও বোনাস', coupons: 'কুপন ও রেফারেল',
      notifications: 'বিজ্ঞপ্তি ও ব্যানার', support: 'সহায়তা ও টিকিট', sos: 'SOS সতর্কতা', reports: 'রিপোর্ট ও এক্সপোর্ট', cms: 'CMS (শর্তাবলী, FAQ)', subadmins: 'সাব-অ্যাডমিন', settings: 'সেটিংস', language: 'ভাষা',
    },
  },
  mr: {
    common: { back: 'मागे', close: 'बंद करा', cancel: 'रद्द करा', confirm: 'निश्चित करा', continue: 'पुढे जा', language: 'भाषा', logout: 'लॉग आउट', settings: 'सेटिंग्ज', earnAmount: '₹{{amount}} कमवा' },
    language: { title: 'भाषा निवडा', subtitle: '२२ भारतीय भाषा आणि इंग्रजी', searchPlaceholder: 'मराठी, हिंदी, तेलुगू शोधा...', noResults: 'कोणतीही भाषा सापडली नाही' },
    nav: { ride: 'राईड', parcel: 'पार्सल', autoPool: 'ऑटो पूल', profile: 'प्रोफाइल' },
    drawer: { home: 'होम', chooseRide: 'राईड निवडा', parcelDelivery: 'पार्सल डिलिव्हरी', history: 'राईड आणि पार्सल इतिहास', savedPlaces: 'जतन केलेली ठिकाणे', notifications: 'सूचना', support: 'मदत आणि सहाय्य', account: 'माझे खाते', changeLanguage: 'अॅप भाषा' },
    login: { signInTitle: 'मोबाईल नंबरने साइन इन करा', verifyOtpTitle: 'OTP पडताळा', signInSubtitle: 'पुढे जाण्यासाठी तुमचा १०-अंकी मोबाईल नंबर टाका', otpSent: '+91 {{phone}} वर ४-अंकी कोड पाठवला', mobileNumber: 'मोबाईल नंबर', sendOtp: 'OTP पाठवा', orContinueWith: 'किंवा यासह पुढे जा', google: 'Google', appleId: 'Apple ID', verifyContinue: 'पडताळा आणि पुढे जा', didntReceive: 'कोड मिळाला नाही?', resendOtp: 'OTP पुन्हा पाठवा', termsNotice: 'पुढे जाऊन, तुम्ही Bacride च्या सेवा अटी आणि गोपनीयता धोरणाशी सहमत आहात.' },
    account: { title: 'माझे खाते', wallet: 'Bacride वॉलेट', addMoney: 'पैसे जोडा +', recentRides: 'अलीकडील राईड्स', savedPlaces: 'जतन केलेली ठिकाणे', referralRewards: 'रेफरल बक्षिसे', supportHelp: 'मदत', rideHistory: 'राईड इतिहास', parcelHistory: 'पार्सल इतिहास', referralAndRewards: 'रेफरल आणि बक्षिसे', profileDetails: 'प्रोफाइल तपशील', helpAndSupport: 'मदत आणि सहाय्य', appLanguage: 'भाषा' },
    rider: { loginTitle: 'रायडर पार्टनर साइन इन', loginSubtitle: 'ऑनलाइन येण्यासाठी तुमचा नोंदणीकृत मोबाईल नंबर टाका', home: 'होम', earnings: 'कमाई', wallet: 'वॉलेट', kyc: 'KYC आणि कागदपत्रे', support: 'सहाय्य', goOnline: 'ऑनलाइन जा', goOffline: 'ऑफलाइन जा' },
    admin: { dashboard: 'डॅशबोर्ड', liveRides: 'लाइव्ह राईड्स', riders: 'रायडर्स', customers: 'ग्राहक', parcels: 'पार्सल्स', settings: 'सेटिंग्ज', language: 'भाषा' },
  },
  gu: {
    common: { back: 'પાછળ', close: 'બંધ કરો', cancel: 'રદ કરો', confirm: 'પુષ્ટિ કરો', continue: 'ચાલુ રાખો', language: 'ભાષા', logout: 'લૉગ આઉટ', settings: 'સેટિંગ્સ', earnAmount: '₹{{amount}} કમાઓ' },
    language: { title: 'ભાષા પસંદ કરો', subtitle: '22 ભારતીય ભાષાઓ અને અંગ્રેજી', searchPlaceholder: 'ગુજરાતી, હિન્દી, તમિલ શોધો...', noResults: 'કોઈ ભાષા મળી નથી' },
    nav: { ride: 'રાઇડ', parcel: 'પાર્સલ', autoPool: 'ઑટો પૂલ', profile: 'પ્રોફાઇલ' },
    drawer: { home: 'હોમ', chooseRide: 'રાઇડ પસંદ કરો', parcelDelivery: 'પાર્સલ ડિલિવરી', history: 'રાઇડ અને પાર્સલ ઇતિહાસ', savedPlaces: 'સાચવેલા સ્થળો', notifications: 'સૂચનાઓ', support: 'મદદ અને સપોર્ટ', account: 'મારું ખાતું', changeLanguage: 'એપ ભાષા' },
    login: { signInTitle: 'મોબાઇલ નંબરથી સાઇન ઇન કરો', verifyOtpTitle: 'OTP ચકાસો', signInSubtitle: 'ચાલુ રાખવા માટે તમારો 10-અંકનો મોબાઇલ નંબર દાખલ કરો', otpSent: '+91 {{phone}} પર 4-અંકનો કોડ મોકલ્યો', mobileNumber: 'મોબાઇલ નંબર', sendOtp: 'OTP મોકલો', orContinueWith: 'અથવા આનાથી ચાલુ રાખો', google: 'Google', appleId: 'Apple ID', verifyContinue: 'ચકાસો અને ચાલુ રાખો', didntReceive: 'કોડ મળ્યો નથી?', resendOtp: 'OTP ફરી મોકલો', termsNotice: 'ચાલુ રાખીને, તમે Bacride ની સેવાની શરતો અને ગોપનીયતા નીતિ સાથે સંમત થાઓ છો.' },
    account: { title: 'મારું ખાતું', wallet: 'Bacride વૉલેટ', addMoney: 'પૈસા ઉમેરો +', recentRides: 'તાજેતરની રાઇડ્સ', savedPlaces: 'સાચવેલા સ્થળો', referralRewards: 'રેફરલ પુરસ્કારો', supportHelp: 'મદદ', rideHistory: 'રાઇડ ઇતિહાસ', parcelHistory: 'પાર્સલ ઇતિહાસ', referralAndRewards: 'રેફરલ અને પુરસ્કારો', profileDetails: 'પ્રોફાઇલ વિગતો', helpAndSupport: 'મદદ અને સપોર્ટ', appLanguage: 'ભાષા' },
    rider: { loginTitle: 'રાઇડર પાર્ટનર સાઇન ઇન', loginSubtitle: 'ઑનલાઇન થવા માટે તમારો નોંધાયેલ મોબાઇલ નંબર દાખલ કરો', home: 'હોમ', earnings: 'કમાણી', wallet: 'વૉલેટ', kyc: 'KYC અને દસ્તાવેજો', support: 'સપોર્ટ', goOnline: 'ઑનલાઇન જાઓ', goOffline: 'ઑફલાઇન જાઓ' },
    admin: { dashboard: 'ડેશબોર્ડ', liveRides: 'લાઇવ રાઇડ્સ', riders: 'રાઇડર્સ', customers: 'ગ્રાહકો', parcels: 'પાર્સલ', settings: 'સેટિંગ્સ', language: 'ભાષા' },
  },
  kn: {
    common: { back: 'ಹಿಂದೆ', close: 'ಮುಚ್ಚಿ', cancel: 'ರದ್ದುಮಾಡಿ', confirm: 'ದೃಢೀಕರಿಸಿ', continue: 'ಮುಂದುವರಿಸಿ', language: 'ಭಾಷೆ', logout: 'ಲಾಗ್ ಔಟ್', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', earnAmount: '₹{{amount}} ಗಳಿಸಿ' },
    language: { title: 'ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ', subtitle: '22 ಭಾರತೀಯ ಭಾಷೆಗಳು ಮತ್ತು ಇಂಗ್ಲಿಷ್', searchPlaceholder: 'ಕನ್ನಡ, ಹಿಂದಿ, ತೆಲುಗು ಹುಡುಕಿ...', noResults: 'ಯಾವುದೇ ಭಾಷೆ ಕಂಡುಬಂದಿಲ್ಲ' },
    nav: { ride: 'ರೈಡ್', parcel: 'ಪಾರ್ಸೆಲ್', autoPool: 'ಆಟೋ ಪೂಲ್', profile: 'ಪ್ರೊಫೈಲ್' },
    drawer: { home: 'ಹೋಮ್', chooseRide: 'ರೈಡ್ ಆಯ್ಕೆಮಾಡಿ', parcelDelivery: 'ಪಾರ್ಸೆಲ್ ಡೆಲಿವರಿ', history: 'ರೈಡ್ ಮತ್ತು ಪಾರ್ಸೆಲ್ ಇತಿಹಾಸ', savedPlaces: 'ಉಳಿಸಿದ ಸ್ಥಳಗಳು', notifications: 'ಅಧಿಸೂಚನೆಗಳು', support: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ', account: 'ನನ್ನ ಖಾತೆ', changeLanguage: 'ಆ್ಯಪ್ ಭಾಷೆ' },
    login: { signInTitle: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ', verifyOtpTitle: 'OTP ಪರಿಶೀಲಿಸಿ', signInSubtitle: 'ಮುಂದುವರಿಸಲು ನಿಮ್ಮ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ', otpSent: '+91 {{phone}} ಗೆ 4-ಅಂಕಿಯ ಕೋಡ್ ಕಳುಹಿಸಲಾಗಿದೆ', mobileNumber: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', sendOtp: 'OTP ಕಳುಹಿಸಿ', orContinueWith: 'ಅಥವಾ ಇದರೊಂದಿಗೆ ಮುಂದುವರಿಸಿ', google: 'Google', appleId: 'Apple ID', verifyContinue: 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮುಂದುವರಿಸಿ', didntReceive: 'ಕೋಡ್ ಬಂದಿಲ್ಲವೇ?', resendOtp: 'OTP ಮರುಕಳುಹಿಸಿ', termsNotice: 'ಮುಂದುವರಿಸುವ ಮೂಲಕ, ನೀವು Bacride ನ ಸೇವಾ ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ನೀತಿಗೆ ಸಮ್ಮತಿಸುತ್ತೀರಿ.' },
    account: { title: 'ನನ್ನ ಖಾತೆ', wallet: 'Bacride ವ್ಯಾಲೆಟ್', addMoney: 'ಹಣ ಸೇರಿಸಿ +', recentRides: 'ಇತ್ತೀಚಿನ ರೈಡ್‌ಗಳು', savedPlaces: 'ಉಳಿಸಿದ ಸ್ಥಳಗಳು', referralRewards: 'ರೆಫರಲ್ ಬಹುಮಾನಗಳು', supportHelp: 'ಸಹಾಯ', rideHistory: 'ರೈಡ್ ಇತಿಹಾಸ', parcelHistory: 'ಪಾರ್ಸೆಲ್ ಇತಿಹಾಸ', referralAndRewards: 'ರೆಫರಲ್ ಮತ್ತು ಬಹುಮಾನಗಳು', profileDetails: 'ಪ್ರೊಫೈಲ್ ವಿವರಗಳು', helpAndSupport: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ', appLanguage: 'ಭಾಷೆ' },
    rider: { loginTitle: 'ರೈಡರ್ ಪಾಲುದಾರ ಸೈನ್ ಇನ್', loginSubtitle: 'ಆನ್‌ಲೈನ್ ಹೋಗಲು ನಿಮ್ಮ ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ', home: 'ಹೋಮ್', earnings: 'ಗಳಿಕೆ', wallet: 'ವ್ಯಾಲೆಟ್', kyc: 'KYC ಮತ್ತು ದಾಖಲೆಗಳು', support: 'ಬೆಂಬಲ', goOnline: 'ಆನ್‌ಲೈನ್ ಹೋಗಿ', goOffline: 'ಆಫ್‌ಲೈನ್ ಹೋಗಿ' },
    admin: { dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', liveRides: 'ಲೈವ್ ರೈಡ್‌ಗಳು', riders: 'ರೈಡರ್‌ಗಳು', customers: 'ಗ್ರಾಹಕರು', parcels: 'ಪಾರ್ಸೆಲ್‌ಗಳು', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', language: 'ಭಾಷೆ' },
  },
  ml: {
    common: { back: 'പിന്നിലേക്ക്', close: 'അടയ്ക്കുക', cancel: 'റദ്ദാക്കുക', confirm: 'സ്ഥിരീകരിക്കുക', continue: 'തുടരുക', language: 'ഭാഷ', logout: 'ലോഗ് ഔട്ട്', settings: 'ക്രമീകരണങ്ങൾ', earnAmount: '₹{{amount}} നേടുക' },
    language: { title: 'ഭാഷ തിരഞ്ഞെടുക്കുക', subtitle: '22 ഇന്ത്യൻ ഭാഷകളും ഇംഗ്ലീഷും', searchPlaceholder: 'മലയാളം, ഹിന്ദി, തമിഴ് തിരയുക...', noResults: 'ഭാഷ കണ്ടെത്തിയില്ല' },
    nav: { ride: 'റൈഡ്', parcel: 'പാർസൽ', autoPool: 'ഓട്ടോ പൂൾ', profile: 'പ്രൊഫൈൽ' },
    drawer: { home: 'ഹോം', chooseRide: 'റൈഡ് തിരഞ്ഞെടുക്കുക', parcelDelivery: 'പാർസൽ ഡെലിവറി', history: 'റൈഡ് & പാർസൽ ചരിത്രം', savedPlaces: 'സേവ് ചെയ്ത സ്ഥലങ്ങൾ', notifications: 'അറിയിപ്പുകൾ', support: 'സഹായവും പിന്തുണയും', account: 'എന്റെ അക്കൗണ്ട്', changeLanguage: 'ആപ്പ് ഭാഷ' },
    login: { signInTitle: 'മൊബൈൽ നമ്പർ ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യുക', verifyOtpTitle: 'OTP പരിശോധിക്കുക', signInSubtitle: 'തുടരാൻ നിങ്ങളുടെ 10-അക്ക മൊബൈൽ നമ്പർ നൽകുക', otpSent: '+91 {{phone}} എന്നതിലേക്ക് 4-അക്ക കോഡ് അയച്ചു', mobileNumber: 'മൊബൈൽ നമ്പർ', sendOtp: 'OTP അയയ്ക്കുക', orContinueWith: 'അല്ലെങ്കിൽ ഇതുവഴി തുടരുക', google: 'Google', appleId: 'Apple ID', verifyContinue: 'പരിശോധിച്ച് തുടരുക', didntReceive: 'കോഡ് ലഭിച്ചില്ലേ?', resendOtp: 'OTP വീണ്ടും അയയ്ക്കുക', termsNotice: 'തുടരുന്നതിലൂടെ, Bacride സേവന നിബന്ധനകളും സ്വകാര്യതാ നയവും നിങ്ങൾ അംഗീകരിക്കുന്നു.' },
    account: { title: 'എന്റെ അക്കൗണ്ട്', wallet: 'Bacride വാലറ്റ്', addMoney: 'പണം ചേർക്കുക +', recentRides: 'സമീപകാല റൈഡുകൾ', savedPlaces: 'സേവ് ചെയ്ത സ്ഥലങ്ങൾ', referralRewards: 'റഫറൽ റിവാർഡുകൾ', supportHelp: 'സഹായം', rideHistory: 'റൈഡ് ചരിത്രം', parcelHistory: 'പാർസൽ ചരിത്രം', referralAndRewards: 'റഫറലും റിവാർഡുകളും', profileDetails: 'പ്രൊഫൈൽ വിവരങ്ങൾ', helpAndSupport: 'സഹായവും പിന്തുണയും', appLanguage: 'ഭാഷ' },
    rider: { loginTitle: 'റൈഡർ പാർട്ണർ സൈൻ ഇൻ', loginSubtitle: 'ഓൺലൈൻ ആകാൻ രജിസ്റ്റർ ചെയ്ത മൊബൈൽ നമ്പർ നൽകുക', home: 'ഹോം', earnings: 'വരുമാനം', wallet: 'വാലറ്റ്', kyc: 'KYC & രേഖകൾ', support: 'പിന്തുണ', goOnline: 'ഓൺലൈൻ പോകുക', goOffline: 'ഓഫ്‌ലൈൻ പോകുക' },
    admin: { dashboard: 'ഡാഷ്ബോർഡ്', liveRides: 'ലൈവ് റൈഡുകൾ', riders: 'റൈഡർമാർ', customers: 'ഉപഭോക്താക്കൾ', parcels: 'പാർസലുകൾ', settings: 'ക്രമീകരണങ്ങൾ', language: 'ഭാഷ' },
  },
  pa: {
    common: { back: 'ਪਿੱਛੇ', close: 'ਬੰਦ ਕਰੋ', cancel: 'ਰੱਦ ਕਰੋ', confirm: 'ਪੁਸ਼ਟੀ ਕਰੋ', continue: 'ਜਾਰੀ ਰੱਖੋ', language: 'ਭਾਸ਼ਾ', logout: 'ਲੌਗ ਆਊਟ', settings: 'ਸੈਟਿੰਗਾਂ', earnAmount: '₹{{amount}} ਕਮਾਓ' },
    language: { title: 'ਭਾਸ਼ਾ ਚੁਣੋ', subtitle: '22 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਅਤੇ ਅੰਗਰੇਜ਼ੀ', searchPlaceholder: 'ਪੰਜਾਬੀ, ਹਿੰਦੀ, ਤਮਿਲ ਖੋਜੋ...', noResults: 'ਕੋਈ ਭਾਸ਼ਾ ਨਹੀਂ ਮਿਲੀ' },
    nav: { ride: 'ਰਾਈਡ', parcel: 'ਪਾਰਸਲ', autoPool: 'ਆਟੋ ਪੂਲ', profile: 'ਪ੍ਰੋਫਾਈਲ' },
    drawer: { home: 'ਹੋਮ', chooseRide: 'ਰਾਈਡ ਚੁਣੋ', parcelDelivery: 'ਪਾਰਸਲ ਡਿਲੀਵਰੀ', history: 'ਰਾਈਡ ਅਤੇ ਪਾਰਸਲ ਇਤਿਹਾਸ', savedPlaces: 'ਸੰਭਾਲੇ ਗਏ ਸਥਾਨ', notifications: 'ਸੂਚਨਾਵਾਂ', support: 'ਮਦਦ ਅਤੇ ਸਹਾਇਤਾ', account: 'ਮੇਰਾ ਖਾਤਾ', changeLanguage: 'ਐਪ ਭਾਸ਼ਾ' },
    login: { signInTitle: 'ਮੋਬਾਈਲ ਨੰਬਰ ਨਾਲ ਸਾਈਨ ਇਨ ਕਰੋ', verifyOtpTitle: 'OTP ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ', signInSubtitle: 'ਜਾਰੀ ਰੱਖਣ ਲਈ ਆਪਣਾ 10-ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ ਦਰਜ ਕਰੋ', otpSent: '+91 {{phone}} ਤੇ 4-ਅੰਕਾਂ ਦਾ ਕੋਡ ਭੇਜਿਆ ਗਿਆ', mobileNumber: 'ਮੋਬਾਈਲ ਨੰਬਰ', sendOtp: 'OTP ਭੇਜੋ', orContinueWith: 'ਜਾਂ ਇਸ ਨਾਲ ਜਾਰੀ ਰੱਖੋ', google: 'Google', appleId: 'Apple ID', verifyContinue: 'ਪੁਸ਼ਟੀ ਕਰੋ ਅਤੇ ਜਾਰੀ ਰੱਖੋ', didntReceive: 'ਕੋਡ ਨਹੀਂ ਮਿਲਿਆ?', resendOtp: 'OTP ਦੁਬਾਰਾ ਭੇਜੋ', termsNotice: 'ਜਾਰੀ ਰੱਖ ਕੇ, ਤੁਸੀਂ Bacride ਦੀਆਂ ਸੇਵਾ ਦੀਆਂ ਸ਼ਰਤਾਂ ਅਤੇ ਗੋਪਨੀਯਤਾ ਨੀਤੀ ਨਾਲ ਸਹਿਮਤ ਹੁੰਦੇ ਹੋ।' },
    account: { title: 'ਮੇਰਾ ਖਾਤਾ', wallet: 'Bacride ਵਾਲਿਟ', addMoney: 'ਪੈਸੇ ਸ਼ਾਮਲ ਕਰੋ +', recentRides: 'ਹਾਲੀਆ ਰਾਈਡਾਂ', savedPlaces: 'ਸੰਭਾਲੇ ਗਏ ਸਥਾਨ', referralRewards: 'ਰੈਫਰਲ ਇਨਾਮ', supportHelp: 'ਮਦਦ', rideHistory: 'ਰਾਈਡ ਇਤਿਹਾਸ', parcelHistory: 'ਪਾਰਸਲ ਇਤਿਹਾਸ', referralAndRewards: 'ਰੈਫਰਲ ਅਤੇ ਇਨਾਮ', profileDetails: 'ਪ੍ਰੋਫਾਈਲ ਵੇਰਵੇ', helpAndSupport: 'ਮਦਦ ਅਤੇ ਸਹਾਇਤਾ', appLanguage: 'ਭਾਸ਼ਾ' },
    rider: { loginTitle: 'ਰਾਈਡਰ ਪਾਰਟਨਰ ਸਾਈਨ ਇਨ', loginSubtitle: 'ਔਨਲਾਈਨ ਜਾਣ ਲਈ ਆਪਣਾ ਰਜਿਸਟਰਡ ਮੋਬਾਈਲ ਨੰਬਰ ਦਰਜ ਕਰੋ', home: 'ਹੋਮ', earnings: 'ਕਮਾਈ', wallet: 'ਵਾਲਿਟ', kyc: 'KYC ਅਤੇ ਦਸਤਾਵੇਜ਼', support: 'ਸਹਾਇਤਾ', goOnline: 'ਔਨਲਾਈਨ ਜਾਓ', goOffline: 'ਔਫਲਾਈਨ ਜਾਓ' },
    admin: { dashboard: 'ਡੈਸ਼ਬੋਰਡ', liveRides: 'ਲਾਈਵ ਰਾਈਡਾਂ', riders: 'ਰਾਈਡਰ', customers: 'ਗਾਹਕ', parcels: 'ਪਾਰਸਲ', settings: 'ਸੈਟਿੰਗਾਂ', language: 'ਭਾਸ਼ਾ' },
  },
  ur: {
    common: { back: 'واپس', close: 'بند کریں', cancel: 'منسوخ کریں', confirm: 'تصدیق کریں', continue: 'جاری رکھیں', language: 'زبان', logout: 'لاگ آؤٹ', settings: 'ترتیبات', earnAmount: '₹{{amount}} کمائیں' },
    language: { title: 'زبان منتخب کریں', subtitle: '22 ہندوستانی زبانیں اور انگریزی', searchPlaceholder: 'اردو، ہندی، تیلگو تلاش کریں...', noResults: 'کوئی زبان نہیں ملی' },
    nav: { ride: 'رائیڈ', parcel: 'پارسل', autoPool: 'آٹو پول', profile: 'پروفائل' },
    drawer: { home: 'ہوم', chooseRide: 'رائیڈ منتخب کریں', parcelDelivery: 'پارسل ڈیلیوری', history: 'رائیڈ اور پارسل ہسٹری', savedPlaces: 'محفوظ مقامات', notifications: 'اطلاعات', support: 'مدد اور سپورٹ', account: 'میرا اکاؤنٹ', changeLanguage: 'ایپ کی زبان' },
    login: { signInTitle: 'موبائل نمبر سے سائن ان کریں', verifyOtpTitle: 'OTP کی تصدیق کریں', signInSubtitle: 'جاری رکھنے کے لیے اپنا 10 ہندسوں کا موبائل نمبر درج کریں', otpSent: '+91 {{phone}} پر 4 ہندسوں کا کوڈ بھیجا گیا', mobileNumber: 'موبائل نمبر', sendOtp: 'OTP بھیجیں', orContinueWith: 'یا اس کے ساتھ جاری رکھیں', google: 'Google', appleId: 'Apple ID', verifyContinue: 'تصدیق کریں اور جاری رکھیں', didntReceive: 'کوڈ نہیں ملا؟', resendOtp: 'OTP دوبارہ بھیجیں', termsNotice: 'جاری رکھ کر، آپ Bacride کی سروس کی شرائط اور رازداری کی پالیسی سے اتفاق کرتے ہیں۔' },
    account: { title: 'میرا اکاؤنٹ', wallet: 'Bacride والیٹ', addMoney: 'رقم شامل کریں +', recentRides: 'حالیہ رائیڈز', savedPlaces: 'محفوظ مقامات', referralRewards: 'ریفرل انعامات', supportHelp: 'مدد', rideHistory: 'رائیڈ ہسٹری', parcelHistory: 'پارسل ہسٹری', referralAndRewards: 'ریفرل اور انعامات', profileDetails: 'پروفائل تفصیلات', helpAndSupport: 'مدد اور سپورٹ', appLanguage: 'زبان' },
    rider: { loginTitle: 'رائیڈر پارٹنر سائن ان', loginSubtitle: 'آن لائن جانے کے لیے اپنا رجسٹرڈ موبائل نمبر درج کریں', home: 'ہوم', earnings: 'کمائی', wallet: 'والیٹ', kyc: 'KYC اور دستاویزات', support: 'سپورٹ', goOnline: 'آن لائن جائیں', goOffline: 'آف لائن جائیں' },
    admin: { dashboard: 'ڈیش بورڈ', liveRides: 'لائیو رائیڈز', riders: 'رائیڈرز', customers: 'صارفین', parcels: 'پارسلز', settings: 'ترتیبات', language: 'زبان' },
  },
  or: {
    common: { back: 'ପଛକୁ', close: 'ବନ୍ଦ କରନ୍ତୁ', cancel: 'ବାତିଲ୍', confirm: 'ନିଶ୍ଚିତ କରନ୍ତୁ', continue: 'ଜାରି ରଖନ୍ତୁ', language: 'ଭାଷା', logout: 'ଲଗ୍ ଆଉଟ୍', settings: 'ସେଟିଂସ୍', earnAmount: '₹{{amount}} ରୋଜଗାର କରନ୍ତୁ' },
    language: { title: 'ଭାଷା ବାଛନ୍ତୁ', subtitle: '୨୨ଟି ଭାରତୀୟ ଭାଷା ଏବଂ ଇଂରାଜୀ', searchPlaceholder: 'ଓଡ଼ିଆ, ହିନ୍ଦୀ, ବଙ୍ଗାଳୀ ଖୋଜନ୍ତୁ...', noResults: 'କୌଣସି ଭାଷା ମିଳିଲା ନାହିଁ' },
    nav: { ride: 'ରାଇଡ୍', parcel: 'ପାର୍ସଲ୍', autoPool: 'ଅଟୋ ପୁଲ୍', profile: 'ପ୍ରୋଫାଇଲ୍' },
    account: { title: 'ମୋ ଆକାଉଣ୍ଟ୍', wallet: 'Bacride ୱାଲେଟ୍', addMoney: 'ଟଙ୍କା ଯୋଡ଼ନ୍ତୁ +', appLanguage: 'ଭାଷା' },
  },
  as: {
    common: { back: 'পিছলৈ', close: 'বন্ধ কৰক', cancel: 'বাতিল কৰক', confirm: 'নিশ্চিত কৰক', continue: 'আগবাঢ়ক', language: 'ভাষা', logout: 'লগ আউট', settings: 'ছেটিংছ', earnAmount: '₹{{amount}} উপাৰ্জন কৰক' },
    language: { title: 'ভাষা বাছক', subtitle: '২২টা ভাৰতীয় ভাষা আৰু ইংৰাজী', searchPlaceholder: 'অসমীয়া, হিন্দী, বাংলা বিচাৰক...', noResults: 'কোনো ভাষা পোৱা নগ’ল' },
    nav: { ride: 'ৰাইড', parcel: 'পাৰ্চেল', autoPool: 'অটো পুল', profile: 'প্ৰ’ফাইল' },
    account: { title: 'মোৰ একাউণ্ট', wallet: 'Bacride ৱালেট', addMoney: 'টকা যোগ কৰক +', appLanguage: 'ভাষা' },
  },
  ne: {
    common: { back: 'पछाडि', close: 'बन्द गर्नुहोस्', cancel: 'रद्द गर्नुहोस्', confirm: 'पुष्टि गर्नुहोस्', continue: 'जारी राख्नुहोस्', language: 'भाषा', logout: 'लग आउट', settings: 'सेटिङहरू', earnAmount: '₹{{amount}} कमाउनुहोस्' },
    language: { title: 'भाषा छान्नुहोस्', subtitle: '२२ भारतीय भाषा र अंग्रेजी', searchPlaceholder: 'नेपाली, हिन्दी, बंगाली खोज्नुहोस्...', noResults: 'कुनै भाषा भेटिएन' },
    nav: { ride: 'राइड', parcel: 'पार्सल', autoPool: 'अटो पुल', profile: 'प्रोफाइल' },
    account: { title: 'मेरो खाता', wallet: 'Bacride वालेट', addMoney: 'पैसा थप्नुहोस् +', appLanguage: 'भाषा' },
  },
  mai: {
    common: { back: 'पाछाँ', close: 'बन्द करू', cancel: 'रद्द करू', continue: 'आगाँ बढ़ू', language: 'भाषा' },
    language: { title: 'भाषा चुनू', subtitle: '22 भारतीय भाषा आ अंग्रेजी' },
    account: { title: 'हमर खाता', appLanguage: 'भाषा' },
  },
  sat: {
    common: { back: 'ᱛᱟᱭᱚᱢ', close: 'ᱵᱚᱱᱫᱚ', language: 'ᱯᱟᱹᱨᱥᱤ' },
    language: { title: 'ᱯᱟᱹᱨᱥᱤ ᱵᱟᱪᱷᱟᱣ', subtitle: '22 Indian languages & English' },
  },
  ks: {
    common: { back: 'واپس', close: 'بند', language: 'زبان' },
    language: { title: 'زبان ژارو', subtitle: '22 Indian languages & English' },
  },
  sd: {
    common: { back: 'واپس', close: 'بند ڪريو', language: 'ٻولي' },
    language: { title: 'ٻولي چونڊيو', subtitle: '22 Indian languages & English' },
  },
  kok: {
    common: { back: 'फाटीं', close: 'बंद करात', continue: 'मुखार वचचें', language: 'भास' },
    language: { title: 'भास निवडात', subtitle: '२२ भारतीय भासो आनी इंग्लीश' },
    account: { title: 'म्हजें खातें', appLanguage: 'भास' },
  },
  doi: {
    common: { back: 'पिच्छें', close: 'बंद करो', continue: 'अग्गें बदो', language: 'भाशा' },
    language: { title: 'भाशा चुनो', subtitle: '22 भारतीय भाशां ते अंग्रेजी' },
    account: { title: 'मेरा खाता', appLanguage: 'भाशा' },
  },
  mni: {
    common: { back: 'মতুংদা', close: 'থিংজিনবা', language: 'লোন' },
    language: { title: 'লোন খল্লু', subtitle: '22 Indian languages & English' },
  },
  brx: {
    common: { back: 'उनथिं', close: 'बन्द खालाम', language: 'राव' },
    language: { title: 'राव सायख', subtitle: '22 Indian languages & English' },
  },
  sa: {
    common: { back: 'पृष्ठतः', close: 'पिदधातु', continue: 'अनुवर्तताम्', language: 'भाषा' },
    language: { title: 'भाषां चिनोतु', subtitle: '२२ भारतीयाः भाषाः आङ्ग्लभाषा च' },
    account: { title: 'मम खाता', appLanguage: 'भाषा' },
  },
};

const apps = ['customer-app', 'rider-app', 'admin-panel'];
const sharedFiles = [
  path.join('src', 'i18n', 'languages.ts'),
  path.join('src', 'i18n', 'index.ts'),
  path.join('src', 'components', 'LanguageSelectorModal.tsx'),
];

for (const app of apps) {
  const localesDir = path.join(root, app, 'src', 'i18n', 'locales');
  fs.mkdirSync(localesDir, { recursive: true });

  for (const [code, data] of Object.entries(translations)) {
    fs.writeFileSync(path.join(localesDir, `${code}.json`), JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  if (app !== 'customer-app') {
    for (const rel of sharedFiles) {
      const srcFile = path.join(root, 'customer-app', rel);
      const dstFile = path.join(root, app, rel);
      fs.mkdirSync(path.dirname(dstFile), { recursive: true });
      fs.copyFileSync(srcFile, dstFile);
    }
  }
}

console.log(`Synced ${Object.keys(translations).length} language bundles across ${apps.join(', ')}.`);
