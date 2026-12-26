export type Locale = "en" | "hi";

export const LOCALE_COOKIE_NAME = "vs_locale";

export function normalizeLocale(value: string | undefined | null): Locale {
  return value === "hi" ? "hi" : "en";
}

export function pickLocalized(
  locale: Locale,
  en: string | null | undefined,
  hi: string | null | undefined
): string {
  const cleanEn = en?.trim() ?? "";
  const cleanHi = hi?.trim() ?? "";
  if (locale === "hi" && cleanHi) return cleanHi;
  return cleanEn || cleanHi;
}

export interface Dictionary {
  govIndia: string;
  moes: string;
  imd: string;
  portalTitle: string;
  portalSubtitle: string;
  sihBadge: string;
  nav: {
    home: string;
    notices: string;
    courses: string;
    verify: string;
    signIn: string;
    logout: string;
    approvalStatus: string;
    openWorkspace: string;
    menu: string;
    close: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subhead: string;
    getStarted: string;
    verifyCert: string;
    checkApproval: string;
    openTrainer: string;
    openTrainee: string;
    openAdmin: string;
    liveDbNote: string;
  };
  telemetry: {
    heading: string;
    publishedCourses: string;
    coreCompetencies: string;
    approvedFaculty: string;
    libraryResources: string;
  };
  roles: {
    heading: string;
    subhead: string;
    traineeTitle: string;
    traineeDesc: string;
    trainerTitle: string;
    trainerDesc: string;
    adminTitle: string;
    adminDesc: string;
    signInAction: string;
    registerAction: string;
    adminNoSignup: string;
  };
  notices: {
    heading: string;
    subhead: string;
    all: string;
    ANNOUNCEMENT: string;
    NOTIFICATION: string;
    ACHIEVEMENT: string;
    NEW_CONTENT: string;
    pinned: string;
    openLink: string;
    empty: string;
  };
  courses: {
    heading: string;
    subhead: string;
    modules: string;
    minutes: string;
    faculty: string;
    empty: string;
    publishedOnlyNote: string;
  };
  lifecycle: {
    heading: string;
    subhead: string;
    steps: Array<{ num: string; title: string; desc: string }>;
  };
  footer: {
    attribution: string;
    portalLinks: string;
    verification: string;
    accessibility: string;
    accessibilityText: string;
    copyright: string;
  };
}

export const DICT: Record<Locale, Dictionary> = {
  en: {
    govIndia: "Government of India",
    moes: "Ministry of Earth Sciences (MoES)",
    imd: "India Meteorological Department",
    portalTitle: "VidyaSathi",
    portalSubtitle: "Capacity Connect",
    sihBadge: "SIH PS 26075",
    nav: {
      home: "Home",
      notices: "Notices",
      courses: "Courses",
      verify: "Verify Certificate",
      signIn: "Sign In",
      logout: "Logout",
      approvalStatus: "Approval Status",
      openWorkspace: "Workspace",
      menu: "Menu",
      close: "Close",
    },
    hero: {
      eyebrow: "Ministry of Earth Sciences · India Meteorological Department",
      headline: "Institutional Capacity Building & Competency Verification Platform",
      subhead:
        "A unified, bilingual training and assessment portal connecting IMD scientific faculty, operational forecasters, and nodal administrators through verifiable QR credentials and live competency telemetry.",
      getStarted: "Get Started / Sign In",
      verifyCert: "Verify Certificate",
      checkApproval: "Check Approval Status",
      openTrainer: "Open Trainer Workspace",
      openTrainee: "Open Trainee Workspace",
      openAdmin: "Open Admin Workspace",
      liveDbNote: "All metrics, bulletins, and courses are served live from Neon PostgreSQL.",
    },
    telemetry: {
      heading: "Live Platform Telemetry",
      publishedCourses: "Published Courses",
      coreCompetencies: "Core Competencies",
      approvedFaculty: "Approved Faculty",
      libraryResources: "Library Resources",
    },
    roles: {
      heading: "Role-Separated Portal Entry",
      subhead:
        "Select your designated institutional portal. Trainee and Trainer registrations require nodal administrator approval before workspace access.",
      traineeTitle: "Trainee LMS Portal",
      traineeDesc:
        "Access competency-mapped courses, complete baseline diagnostics, attempt proctored assessments, and earn verifiable QR certificates.",
      trainerTitle: "Trainer / Faculty Studio",
      trainerDesc:
        "Author bilingual courses and multi-format modules, manage the shared 25 MB library, publish proctored MCQs, and audit trainee integrity logs.",
      adminTitle: "Admin Nodal Command",
      adminDesc:
        "Approve faculty and trainee accounts, oversee division-wide competency heatmaps, manage homepage bulletins, and revoke credentials.",
      signInAction: "Sign In",
      registerAction: "Register",
      adminNoSignup: "Requires existing Nodal Admin approval",
    },
    notices: {
      heading: "Official Notice Bulletin",
      subhead: "Live announcements, operational notifications, achievements, and new curriculum releases.",
      all: "All",
      ANNOUNCEMENT: "Announcement",
      NOTIFICATION: "Notification",
      ACHIEVEMENT: "Achievement",
      NEW_CONTENT: "New Content",
      pinned: "PINNED",
      openLink: "View Details",
      empty: "No notices available for the selected category.",
    },
    courses: {
      heading: "Featured IMD Courses",
      subhead: "Published operational modules mapped to MoES/IMD core meteorological competencies.",
      modules: "modules",
      minutes: "min",
      faculty: "Faculty",
      empty: "No published courses are currently available.",
      publishedOnlyNote: "Showing published courses only. Draft courses remain in Faculty Studio.",
    },
    lifecycle: {
      heading: "4-Step Closed-Loop Capacity Lifecycle",
      subhead: "How VidyaSathi continuously measures, builds, verifies, and governs meteorological readiness.",
      steps: [
        {
          num: "01",
          title: "Verified Role Onboarding",
          desc: "Role-separated signup routed through nodal Admin approval before workspace activation.",
        },
        {
          num: "02",
          title: "Competency Baseline Quiz",
          desc: "Diagnostic scoring identifies division-level skill gaps and maps tailored training paths.",
        },
        {
          num: "03",
          title: "LMS + Verifiable QR Certs",
          desc: "Multi-format IMD modules and proctored MCQs issue tamper-checkable QR/PDF credentials.",
        },
        {
          num: "04",
          title: "Live MoES/IMD Heatmap",
          desc: "Telemetry feeds division readiness, integrity audit trails, and trainer feedback loops.",
        },
      ],
    },
    footer: {
      attribution:
        "VidyaSathi — Capacity Connect (SIH PS 26075). Institutional prototype aligned to the Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD).",
      portalLinks: "Portal Access",
      verification: "Public Services",
      accessibility: "Standards & Accessibility",
      accessibilityText:
        "Bilingual EN/HI interface designed for high contrast, keyboard navigation, and institutional compliance. Screen-capture APIs are restricted via Permissions-Policy.",
      copyright: "Ministry of Earth Sciences · Government of India",
    },
  },
  hi: {
    govIndia: "भारत सरकार",
    moes: "पृथ्वी विज्ञान मंत्रालय (MoES)",
    imd: "भारत मौसम विज्ञान विभाग",
    portalTitle: "विद्यासाथी",
    portalSubtitle: "क्षमता कनेक्ट",
    sihBadge: "SIH PS 26075",
    nav: {
      home: "मुख्य पृष्ठ",
      notices: "सूचनाएँ",
      courses: "पाठ्यक्रम",
      verify: "प्रमाणपत्र सत्यापन",
      signIn: "साइन इन",
      logout: "लॉग आउट",
      approvalStatus: "अनुमोदन स्थिति",
      openWorkspace: "कार्यक्षेत्र",
      menu: "मेनू",
      close: "बंद करें",
    },
    hero: {
      eyebrow: "पृथ्वी विज्ञान मंत्रालय · भारत मौसम विज्ञान विभाग",
      headline: "संस्थागत क्षमता निर्माण एवं दक्षता सत्यापन मंच",
      subhead:
        "सत्यापन योग्य क्यूआर प्रमाणपत्रों और लाइव दक्षता टेलीमेट्री के माध्यम से आईएमडी वैज्ञानिक संकाय, परिचालन पूर्वानुमानकर्ताओं और नोडल प्रशासकों को जोड़ने वाला एकीकृत द्विभाषी प्रशिक्षण मंच।",
      getStarted: "शुरू करें / साइन इन",
      verifyCert: "प्रमाणपत्र सत्यापित करें",
      checkApproval: "अनुमोदन स्थिति देखें",
      openTrainer: "प्रशिक्षक कार्यक्षेत्र खोलें",
      openTrainee: "प्रशिक्षु कार्यक्षेत्र खोलें",
      openAdmin: "प्रशासक कार्यक्षेत्र खोलें",
      liveDbNote: "सभी आंकड़े, सूचनाएँ और पाठ्यक्रम सीधे Neon PostgreSQL से लाइव प्राप्त होते हैं।",
    },
    telemetry: {
      heading: "लाइव प्लेटफ़ॉर्म टेलीमेट्री",
      publishedCourses: "प्रकाशित पाठ्यक्रम",
      coreCompetencies: "मुख्य दक्षताएँ",
      approvedFaculty: "स्वीकृत संकाय",
      libraryResources: "पुस्तकालय संसाधन",
    },
    roles: {
      heading: "भूमिका-आधारित पोर्टल प्रवेश",
      subhead:
        "अपना निर्धारित संस्थागत पोर्टल चुनें। कार्यक्षेत्र प्रवेश से पहले प्रशिक्षु और प्रशिक्षक पंजीकरण के लिए नोडल प्रशासक अनुमोदन आवश्यक है।",
      traineeTitle: "प्रशिक्षु एलएमएस पोर्टल",
      traineeDesc:
        "दक्षता-मैप किए गए पाठ्यक्रमों तक पहुँचें, बेसलाइन मूल्यांकन पूरा करें, प्रॉक्टर्ड परीक्षा दें और सत्यापन योग्य क्यूआर प्रमाणपत्र प्राप्त करें।",
      trainerTitle: "प्रशिक्षक / संकाय स्टूडियो",
      trainerDesc:
        "द्विभाषी पाठ्यक्रम और बहु-प्रारूप मॉड्यूल तैयार करें, साझा 25 MB पुस्तकालय प्रबंधित करें, प्रॉक्टर्ड MCQ प्रकाशित करें और अखंडता लॉग की समीक्षा करें।",
      adminTitle: "प्रशासक नोडल कमांड",
      adminDesc:
        "संकाय और प्रशिक्षु खातों को स्वीकृत करें, प्रभाग-स्तरीय दक्षता हीटमैप देखें, होमपेज बुलेटिन प्रबंधित करें और प्रमाणपत्र निरस्त करें।",
      signInAction: "साइन इन",
      registerAction: "पंजीकरण करें",
      adminNoSignup: "मौजूदा नोडल प्रशासक की स्वीकृति आवश्यक",
    },
    notices: {
      heading: "आधिकारिक सूचना बुलेटिन",
      subhead: "लाइव घोषणाएँ, परिचालन अधिसूचनाएँ, उपलब्धियाँ और नए पाठ्यक्रम रिलीज़।",
      all: "सभी",
      ANNOUNCEMENT: "घोषणा",
      NOTIFICATION: "अधिसूचना",
      ACHIEVEMENT: "उपलब्धि",
      NEW_CONTENT: "नई सामग्री",
      pinned: "पिन की गई",
      openLink: "विवरण देखें",
      empty: "चयनित श्रेणी के लिए कोई सूचना उपलब्ध नहीं है।",
    },
    courses: {
      heading: "प्रमुख आईएमडी पाठ्यक्रम",
      subhead: "MoES/IMD मुख्य मौसम वैज्ञानिक दक्षताओं से जुड़े प्रकाशित परिचालन मॉड्यूल।",
      modules: "मॉड्यूल",
      minutes: "मिनट",
      faculty: "संकाय",
      empty: "वर्तमान में कोई प्रकाशित पाठ्यक्रम उपलब्ध नहीं है।",
      publishedOnlyNote: "केवल प्रकाशित पाठ्यक्रम दिखाए गए हैं। ड्राफ्ट पाठ्यक्रम संकाय स्टूडियो में रहते हैं।",
    },
    lifecycle: {
      heading: "4-चरणीय क्लोज़्ड-लूप क्षमता चक्र",
      subhead: "विद्यासाथी कैसे मौसम वैज्ञानिक तत्परता को लगातार मापता, विकसित करता और सत्यापित करता है।",
      steps: [
        {
          num: "01",
          title: "सत्यापित भूमिका ऑनबोर्डिंग",
          desc: "कार्यक्षेत्र सक्रियण से पहले नोडल प्रशासक अनुमोदन से गुज़रने वाला भूमिका-आधारित पंजीकरण।",
        },
        {
          num: "02",
          title: "दक्षता बेसलाइन क्विज़",
          desc: "नैदानिक स्कोरिंग प्रभाग-स्तरीय कौशल अंतर की पहचान कर उपयुक्त प्रशिक्षण मार्ग तय करती है।",
        },
        {
          num: "03",
          title: "एलएमएस + क्यूआर प्रमाणपत्र",
          desc: "बहु-प्रारूप आईएमडी मॉड्यूल और प्रॉक्टर्ड MCQ से छेड़छाड़-रोधी QR/PDF प्रमाणपत्र जारी होते हैं।",
        },
        {
          num: "04",
          title: "लाइव MoES/IMD हीटमैप",
          desc: "टेलीमेट्री प्रभाग तत्परता, अखंडता ऑडिट ट्रेल और प्रशिक्षक प्रतिक्रिया चक्र को संचालित करती है।",
        },
      ],
    },
    footer: {
      attribution:
        "विद्यासाथी — क्षमता कनेक्ट (SIH PS 26075)। पृथ्वी विज्ञान मंत्रालय (MoES) और भारत मौसम विज्ञान विभाग (IMD) के अनुरूप संस्थागत प्रोटोटाइप।",
      portalLinks: "पोर्टल प्रवेश",
      verification: "सार्वजनिक सेवाएँ",
      accessibility: "मानक एवं सुगम्यता",
      accessibilityText:
        "उच्च कंट्रास्ट, कीबोर्ड नेविगेशन और संस्थागत अनुपालन के लिए डिज़ाइन किया गया द्विभाषी EN/HI इंटरफ़ेस। Permissions-Policy द्वारा स्क्रीन कैप्चर प्रतिबंधित है।",
      copyright: "पृथ्वी विज्ञान मंत्रालय · भारत सरकार",
    },
  },
};
