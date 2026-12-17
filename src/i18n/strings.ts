export type AppLocale = 'en' | 'hi';

export interface CopyDictionary {
  brand: {
    name: string;
    tagline: string;
    shortTagline: string;
    description15: string;
    governingQuestion: string;
  };
  nav: {
    home: string;
    myBusiness: string;
    myMarket: string;
    actions: string;
    assistant: string;
    profile: string;
    dataConnections: string;
    notifications: string;
    security: string;
    account: string;
    signOut: string;
    signIn: string;
  };
  businessTabs: {
    overview: string;
    revenue: string;
    expenses: string;
    profitability: string;
    healthSwot: string;
    reports: string;
  };
  marketTabs: {
    competitors: string;
    customers: string;
    marketAnalysis: string;
  };
  provenance: {
    entered: string;
    calculated: string;
    estimate: string;
    ai: string;
    sample: string;
    fromSource: (source: string, date?: string) => string;
  };
  common: {
    next: string;
    back: string;
    save: string;
    cancel: string;
    retry: string;
    seeDetails: string;
    hideDetails: string;
    viewAll: string;
    startHere: string;
    start: string;
    notEntered: string;
    noPriorPeriod: string;
    removeSample: string;
    editProfile: string;
    addNumbers: string;
  };
}

const EN: CopyDictionary = {
  brand: {
    name: 'LocalBiz AI',
    tagline: "Know why your shop's profit moved—and what to fix next.",
    shortTagline: 'Plain-English advisor for independent Indian businesses',
    description15:
      'LocalBiz AI shows Indian business owners why profit changed, what customers say, and next steps.',
    governingQuestion: 'What happened, why, and what should I do next?',
  },
  nav: {
    home: 'Home',
    myBusiness: 'My Business',
    myMarket: 'My Market',
    actions: 'Actions',
    assistant: 'Assistant',
    profile: 'Business profile',
    dataConnections: 'Data connections',
    notifications: 'Notifications',
    security: 'Security',
    account: 'Account',
    signOut: 'Sign out',
    signIn: 'Sign in',
  },
  businessTabs: {
    overview: 'Overview',
    revenue: 'Revenue',
    expenses: 'Expenses',
    profitability: 'Profitability',
    healthSwot: 'Health & SWOT',
    reports: 'Reports',
  },
  marketTabs: {
    competitors: 'Competitors',
    customers: 'Customers',
    marketAnalysis: 'Market Analysis',
  },
  provenance: {
    entered: 'Entered by you',
    calculated: 'Calculated',
    estimate: 'Estimate',
    ai: 'AI explanation',
    sample: 'Sample data',
    fromSource: (source, date) => (date ? `From ${source}, ${date}` : `From ${source}`),
  },
  common: {
    next: 'Next',
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    retry: 'Try again',
    seeDetails: 'See details',
    hideDetails: 'Hide details',
    viewAll: 'View all',
    startHere: 'Start here',
    start: 'Start',
    notEntered: 'Not entered',
    noPriorPeriod: 'No previous month',
    removeSample: 'Remove sample data',
    editProfile: 'Edit profile',
    addNumbers: 'Add numbers',
  },
};

const HI: CopyDictionary = {
  brand: {
    name: 'LocalBiz AI',
    tagline: 'जानिए आपकी दुकान का मुनाफ़ा क्यों बदला—और आगे क्या सुधारें।',
    shortTagline: 'भारतीय व्यापारियों के लिए सरल व्यवसाय सलाहकार',
    description15:
      'LocalBiz AI दिखाता है कि मुनाफ़ा क्यों बदला, ग्राहक क्या कहते हैं, और अगला कदम क्या हो।',
    governingQuestion: 'क्या हुआ, क्यों हुआ, और अब मुझे क्या करना चाहिए?',
  },
  nav: {
    home: 'होम',
    myBusiness: 'मेरा व्यवसाय',
    myMarket: 'मेरा बाज़ार',
    actions: 'कार्य',
    assistant: 'सलाहकार',
    profile: 'व्यवसाय प्रोफ़ाइल',
    dataConnections: 'डेटा कनेक्शन',
    notifications: 'सूचनाएँ',
    security: 'सुरक्षा',
    account: 'खाता',
    signOut: 'साइन आउट',
    signIn: 'साइन इन',
  },
  businessTabs: {
    overview: 'सारांश',
    revenue: 'बिक्री (आय)',
    expenses: 'खर्च',
    profitability: 'मुनाफ़ा',
    healthSwot: 'स्वास्थ्य व SWOT',
    reports: 'रिपोर्ट',
  },
  marketTabs: {
    competitors: 'प्रतिस्पर्धी',
    customers: 'ग्राहक',
    marketAnalysis: 'बाज़ार विश्लेषण',
  },
  provenance: {
    entered: 'आपने दर्ज किया',
    calculated: 'गणना से प्राप्त',
    estimate: 'अनुमान',
    ai: 'AI व्याख्या',
    sample: 'नमूना डेटा',
    fromSource: (source, date) => (date ? `${source} से, ${date}` : `${source} से`),
  },
  common: {
    next: 'आगे',
    back: 'पीछे',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    retry: 'फिर से कोशिश करें',
    seeDetails: 'विवरण देखें',
    hideDetails: 'विवरण छिपाएँ',
    viewAll: 'सभी देखें',
    startHere: 'यहाँ से शुरू करें',
    start: 'शुरू करें',
    notEntered: 'दर्ज नहीं',
    noPriorPeriod: 'पिछला महीना नहीं',
    removeSample: 'नमूना डेटा हटाएँ',
    editProfile: 'प्रोफ़ाइल बदलें',
    addNumbers: 'आँकड़े जोड़ें',
  },
};

export const DICTIONARIES: Record<AppLocale, CopyDictionary> = { en: EN, hi: HI };

const LOCALE_KEY = 'localbiz_locale_v1';

export function getSavedLocale(): AppLocale {
  try {
    const v = localStorage.getItem(LOCALE_KEY);
    return v === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLocale(locale: AppLocale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore storage errors
  }
}
