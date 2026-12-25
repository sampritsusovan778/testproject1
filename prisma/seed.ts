import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding VidyaSathi — Capacity Connect (MoES / IMD)...");

  const trainerHash = await bcrypt.hash("Trainer@123", 10);
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const traineeHash = await bcrypt.hash("Trainee@123", 10);

  // -------------------------------------------------------------------------
  // 1. Users & Profiles
  // -------------------------------------------------------------------------
  const approvedTrainer = await prisma.user.upsert({
    where: { email: "trainer@imd.gov.in" },
    update: {
      name: "Dr. Arvind Kulkarni",
      role: "TRAINER",
      approvalStatus: "APPROVED",
      division: "Doppler Weather Radar & Cyclone Warning, New Delhi",
      employeeCode: "IMD-FAC-1012",
      passwordHash: trainerHash,
    },
    create: {
      email: "trainer@imd.gov.in",
      passwordHash: trainerHash,
      name: "Dr. Arvind Kulkarni",
      role: "TRAINER",
      approvalStatus: "APPROVED",
      division: "Doppler Weather Radar & Cyclone Warning, New Delhi",
      employeeCode: "IMD-FAC-1012",
    },
  });

  await prisma.trainerProfile.upsert({
    where: { userId: approvedTrainer.id },
    update: {
      cadre: "Scientist-E (Radar Meteorology)",
      qualifications: "Ph.D. Atmospheric Physics, IIT Delhi; Scientist-E (IMD)",
      experienceYears: 14,
      bio: "Lead radar meteorologist overseeing S-Band/C-Band Doppler Weather Radar calibration, cyclone eyewall analysis, and operational nowcasting training across IMD Regional Meteorological Centres.",
      bioEn: "Lead radar meteorologist overseeing S-Band/C-Band Doppler Weather Radar calibration, cyclone eyewall analysis, and operational nowcasting training across IMD Regional Meteorological Centres.",
      bioHi: "एस-बैंड/सी-बैंड डॉप्लर वेदर रडार कैलिब्रेशन, चक्रवात आईवॉल विश्लेषण और परिचालन नाउकास्टिंग प्रशिक्षण के प्रमुख रडार मौसम विज्ञानी।",
      subjectExpertiseTags: ["Doppler Radar", "Cyclone Track", "NWP", "Nowcasting"],
    },
    create: {
      userId: approvedTrainer.id,
      cadre: "Scientist-E (Radar Meteorology)",
      qualifications: "Ph.D. Atmospheric Physics, IIT Delhi; Scientist-E (IMD)",
      experienceYears: 14,
      bio: "Lead radar meteorologist overseeing S-Band/C-Band Doppler Weather Radar calibration, cyclone eyewall analysis, and operational nowcasting training across IMD Regional Meteorological Centres.",
      bioEn: "Lead radar meteorologist overseeing S-Band/C-Band Doppler Weather Radar calibration, cyclone eyewall analysis, and operational nowcasting training across IMD Regional Meteorological Centres.",
      bioHi: "एस-बैंड/सी-बैंड डॉप्लर वेदर रडार कैलिब्रेशन, चक्रवात आईवॉल विश्लेषण और परिचालन नाउकास्टिंग प्रशिक्षण के प्रमुख रडार मौसम विज्ञानी।",
      subjectExpertiseTags: ["Doppler Radar", "Cyclone Track", "NWP", "Nowcasting"],
      avgRating: 0,
      ratingCount: 0,
    },
  });

  const pendingTrainer = await prisma.user.upsert({
    where: { email: "pending.trainer@imd.gov.in" },
    update: {
      name: "Dr. Meera Subramanian",
      role: "TRAINER",
      approvalStatus: "PENDING",
      division: "Regional Meteorological Centre, Chennai",
      passwordHash: trainerHash,
    },
    create: {
      email: "pending.trainer@imd.gov.in",
      passwordHash: trainerHash,
      name: "Dr. Meera Subramanian",
      role: "TRAINER",
      approvalStatus: "PENDING",
      division: "Regional Meteorological Centre, Chennai",
    },
  });

  await prisma.trainerProfile.upsert({
    where: { userId: pendingTrainer.id },
    update: {
      qualifications: "M.Tech. Atmospheric Science, IISc Bengaluru; Scientist-D",
      experienceYears: 9,
      bio: "Specialist in coastal storm surge modeling and northeast monsoon forecasting.",
      subjectExpertiseTags: ["Storm Surge", "Monsoon Dynamics"],
    },
    create: {
      userId: pendingTrainer.id,
      qualifications: "M.Tech. Atmospheric Science, IISc Bengaluru; Scientist-D",
      experienceYears: 9,
      bio: "Specialist in coastal storm surge modeling and northeast monsoon forecasting.",
      subjectExpertiseTags: ["Storm Surge", "Monsoon Dynamics"],
      avgRating: 0,
      ratingCount: 0,
    },
  });

  await prisma.user.upsert({
    where: { email: "admin@imd.gov.in" },
    update: {
      name: "Shri Rajeshwar Nair",
      role: "ADMIN",
      approvalStatus: "APPROVED",
      division: "MoES Nodal Capacity Building Cell, Mausam Bhawan",
      passwordHash: adminHash,
    },
    create: {
      email: "admin@imd.gov.in",
      passwordHash: adminHash,
      name: "Shri Rajeshwar Nair",
      role: "ADMIN",
      approvalStatus: "APPROVED",
      division: "MoES Nodal Capacity Building Cell, Mausam Bhawan",
    },
  });

  const trainee1 = await prisma.user.upsert({
    where: { email: "trainee@imd.gov.in" },
    update: {
      name: "Ananya Mohanty",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "Meteorological Centre, Bhubaneswar",
      employeeCode: "IMD-TRN-2041",
      passwordHash: traineeHash,
    },
    create: {
      email: "trainee@imd.gov.in",
      passwordHash: traineeHash,
      name: "Ananya Mohanty",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "Meteorological Centre, Bhubaneswar",
      employeeCode: "IMD-TRN-2041",
    },
  });

  await prisma.traineeProfile.upsert({
    where: { userId: trainee1.id },
    update: {
      cadre: "Scientific Assistant Cadre",
      designation: "Scientific Assistant (Grade-I)",
      qualifications: "M.Sc. Atmospheric Sciences, University of Calcutta",
      workExperience: "4 years in coastal cyclone watch shift operations and DWR reflectivity monitoring at MC Bhubaneswar.",
      subjectInterests: ["Doppler Weather Radar", "Cyclone Track Forecasting", "Nowcasting"],
      technicalSkills: ["IRIS Radar Viewer", "Python (xarray)", "Dvorak Analysis", "GIS Mapping"],
      baselineCompleted: true,
      competencyBreakdownJson: {
        "IMD-COMP-DWR": 84,
        "IMD-COMP-CYC": 78,
        "IMD-COMP-NWP": 62,
        "IMD-COMP-AGR": 70,
        "IMD-COMP-AVN": 58,
      },
      credentialsJson: [],
    },
    create: {
      userId: trainee1.id,
      cadre: "Scientific Assistant Cadre",
      designation: "Scientific Assistant (Grade-I)",
      qualifications: "M.Sc. Atmospheric Sciences, University of Calcutta",
      workExperience: "4 years in coastal cyclone watch shift operations and DWR reflectivity monitoring at MC Bhubaneswar.",
      subjectInterests: ["Doppler Weather Radar", "Cyclone Track Forecasting", "Nowcasting"],
      technicalSkills: ["IRIS Radar Viewer", "Python (xarray)", "Dvorak Analysis", "GIS Mapping"],
      baselineCompleted: true,
      competencyBreakdownJson: {
        "IMD-COMP-DWR": 84,
        "IMD-COMP-CYC": 78,
        "IMD-COMP-NWP": 62,
        "IMD-COMP-AGR": 70,
        "IMD-COMP-AVN": 58,
      },
      credentialsJson: [],
    },
  });

  const trainee2 = await prisma.user.upsert({
    where: { email: "vikram.deshmukh@imd.gov.in" },
    update: {
      name: "Vikram Deshmukh",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "Climate Research & Services, Pune",
      passwordHash: traineeHash,
    },
    create: {
      email: "vikram.deshmukh@imd.gov.in",
      passwordHash: traineeHash,
      name: "Vikram Deshmukh",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "Climate Research & Services, Pune",
    },
  });

  await prisma.traineeProfile.upsert({
    where: { userId: trainee2.id },
    update: {
      cadre: "Meteorologist Cadre",
      designation: "Meteorologist-A",
      baselineCompleted: true,
      competencyBreakdownJson: {
        "IMD-COMP-DWR": 66,
        "IMD-COMP-CYC": 59,
        "IMD-COMP-NWP": 82,
        "IMD-COMP-AGR": 76,
        "IMD-COMP-AVN": 61,
      },
      credentialsJson: [],
    },
    create: {
      userId: trainee2.id,
      cadre: "Meteorologist Cadre",
      designation: "Meteorologist-A",
      baselineCompleted: true,
      competencyBreakdownJson: {
        "IMD-COMP-DWR": 66,
        "IMD-COMP-CYC": 59,
        "IMD-COMP-NWP": 82,
        "IMD-COMP-AGR": 76,
        "IMD-COMP-AVN": 61,
      },
      credentialsJson: [],
    },
  });

  const trainee3 = await prisma.user.upsert({
    where: { email: "priya.verma@imd.gov.in" },
    update: {
      name: "Priya Verma",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "NWFC HQ, New Delhi",
      passwordHash: traineeHash,
    },
    create: {
      email: "priya.verma@imd.gov.in",
      passwordHash: traineeHash,
      name: "Priya Verma",
      role: "TRAINEE",
      approvalStatus: "APPROVED",
      division: "NWFC HQ, New Delhi",
    },
  });

  await prisma.traineeProfile.upsert({
    where: { userId: trainee3.id },
    update: {
      cadre: "Officer Trainee",
      designation: "Scientific Officer",
      baselineCompleted: false,
      competencyBreakdownJson: {},
      credentialsJson: [],
    },
    create: {
      userId: trainee3.id,
      cadre: "Officer Trainee",
      designation: "Scientific Officer",
      baselineCompleted: false,
      competencyBreakdownJson: {},
      credentialsJson: [],
    },
  });

  const pendingTrainee = await prisma.user.upsert({
    where: { email: "pending.trainee@imd.gov.in" },
    update: {
      name: "Rohan Kulkarni",
      role: "TRAINEE",
      approvalStatus: "PENDING",
      division: "Meteorological Centre, Nagpur",
      passwordHash: traineeHash,
    },
    create: {
      email: "pending.trainee@imd.gov.in",
      passwordHash: traineeHash,
      name: "Rohan Kulkarni",
      role: "TRAINEE",
      approvalStatus: "PENDING",
      division: "Meteorological Centre, Nagpur",
    },
  });

  await prisma.traineeProfile.upsert({
    where: { userId: pendingTrainee.id },
    update: {
      cadre: "Officer Trainee",
      designation: "Junior Scientific Assistant",
      baselineCompleted: false,
      competencyBreakdownJson: {},
      credentialsJson: [],
    },
    create: {
      userId: pendingTrainee.id,
      cadre: "Officer Trainee",
      designation: "Junior Scientific Assistant",
      baselineCompleted: false,
      competencyBreakdownJson: {},
      credentialsJson: [],
    },
  });

  // -------------------------------------------------------------------------
  // 2. Competencies (5)
  // -------------------------------------------------------------------------
  const competencySpecs = [
    {
      code: "IMD-COMP-DWR",
      nameEn: "Doppler Weather Radar Interpretation",
      nameHi: "डॉप्लर वेदर रडार व्याख्या",
      domain: "Remote Sensing & Radar",
      targetScore: 75,
    },
    {
      code: "IMD-COMP-CYC",
      nameEn: "Tropical Cyclone Forecasting",
      nameHi: "उष्णकटिबंधीय चक्रवात पूर्वानुमान",
      domain: "Synoptic & Marine Meteorology",
      targetScore: 80,
    },
    {
      code: "IMD-COMP-NWP",
      nameEn: "Numerical Weather Prediction (NWP)",
      nameHi: "संख्यात्मक मौसम पूर्वानुमान (NWP)",
      domain: "Modeling & Data Assimilation",
      targetScore: 70,
    },
    {
      code: "IMD-COMP-AGR",
      nameEn: "Agrometeorological Advisory",
      nameHi: "कृषि मौसम परामर्श",
      domain: "Applied Meteorology",
      targetScore: 70,
    },
    {
      code: "IMD-COMP-AVN",
      nameEn: "Aviation METAR/TAF Operations",
      nameHi: "विमानन METAR/TAF संचालन",
      domain: "Aviation Services",
      targetScore: 75,
    },
  ];

  const compMap: Record<string, string> = {};
  for (const spec of competencySpecs) {
    const comp = await prisma.competency.upsert({
      where: { code: spec.code },
      update: spec,
      create: spec,
    });
    compMap[spec.code] = comp.id;
  }

  // -------------------------------------------------------------------------
  // 3. Courses (3 published + 1 draft) with fixed IDs for idempotency
  // -------------------------------------------------------------------------
  const coursesSeed = [
    {
      id: "seed-course-dwr-101",
      code: "IMD-101",
      estimatedHours: 1.7,
      titleEn: "Operational Doppler Weather Radar Analysis",
      titleHi: "परिचालन डॉप्लर वेदर रडार विश्लेषण",
      descriptionEn:
        "Comprehensive field training on S-Band and C-Band dual-polarimetric radar products, reflectivity thresholds, radial velocity dealiasing, and convective storm nowcasting across India.",
      descriptionHi:
        "एस-बैंड और सी-बैंड ड्यूल-पोलराइमेट्रिक रडार उत्पादों, रिफ्लेक्टिविटी थ्रेशोल्ड, रेडियल वेग डीएलियासिंग और संवहनीय तूफान नाउकास्टिंग पर विस्तृत प्रशिक्षण।",
      competencyId: compMap["IMD-COMP-DWR"],
      difficulty: "Intermediate",
      isPublished: true,
      modules: [
        {
          id: "seed-mod-dwr-1",
          orderIndex: 0,
          titleEn: "Radar Equation & Scan Strategy Basics",
          titleHi: "रडार समीकरण और स्कैन रणनीति की मूल बातें",
          type: "READING" as const,
          contentUrl: "",
          readingBodyEn:
            "Doppler Weather Radars emit pulsed microwave energy and interpret returned power (dBZ) alongside phase shifts to estimate precipitation intensity and radial wind motion. S-Band radars (2.7–3.0 GHz) excel along coastal cyclone belts due to low attenuation, whereas C-Band and X-Band systems deliver finer resolution for inland and Himalayan valleys.",
          readingBodyHi:
            "डॉप्लर वेदर रडार पल्स्ड माइक्रोवेव ऊर्जा उत्सर्जित करते हैं और वर्षा की तीव्रता तथा रेडियल पवन गति का अनुमान लगाने के लिए लौटी शक्ति (dBZ) एवं फेज़ शिफ्ट की व्याख्या करते हैं।",
          durationMinutes: 25,
        },
        {
          id: "seed-mod-dwr-2",
          orderIndex: 1,
          titleEn: "Interactive DWR Operational Briefing Deck",
          titleHi: "इंटरैक्टिव DWR परिचालन ब्रीफिंग डेक",
          type: "HTML" as const,
          contentUrl: "/resources/doppler-radar-briefing.html",
          readingBodyEn: "",
          readingBodyHi: "",
          durationMinutes: 35,
        },
        {
          id: "seed-mod-dwr-3",
          orderIndex: 2,
          titleEn: "WMO Guide to Instruments — Radar Chapter",
          titleHi: "डब्ल्यूएमओ उपकरण मार्गदर्शिका — रडार अध्याय",
          type: "PDF" as const,
          contentUrl: "https://library.wmo.int/idurl/4/41650",
          readingBodyEn: "",
          readingBodyHi: "",
          durationMinutes: 40,
        },
      ],
    },
    {
      id: "seed-course-cyc-201",
      code: "IMD-204",
      estimatedHours: 1.7,
      titleEn: "Tropical Cyclone Track & Intensity Warning",
      titleHi: "उष्णकटिबंधीय चक्रवात पथ एवं तीव्रता चेतावनी",
      descriptionEn:
        "End-to-end protocols for Dvorak satellite intensity estimation, cone-of-uncertainty bulletins, storm surge advisories, and coastal evacuation coordination for Bay of Bengal and Arabian Sea basins.",
      descriptionHi:
        "बंगाल की खाड़ी और अरब सागर के लिए ड्वोरैक उपग्रह तीव्रता आकलन, अनिश्चितता शंकु बुलेटिन, तूफानी लहर परामर्श और तटीय समन्वय हेतु संपूर्ण प्रोटोकॉल।",
      competencyId: compMap["IMD-COMP-CYC"],
      difficulty: "Advanced",
      isPublished: true,
      modules: [
        {
          id: "seed-mod-cyc-1",
          orderIndex: 0,
          titleEn: "Dvorak Technique & T-Number Classification",
          titleHi: "ड्वोरैक तकनीक और टी-नंबर वर्गीकरण",
          type: "READING" as const,
          contentUrl: "",
          readingBodyEn:
            "The Dvorak technique uses infrared cloud-top brightness temperatures and eye symmetry to derive Current Intensity (CI) numbers. Operational forecasters cross-check satellite CI numbers against buoy pressure observations and coastal radar eyewall signatures before issuing red warnings.",
          readingBodyHi:
            "ड्वोरैक तकनीक इन्फ्रारेड बादल-शीर्ष तापमान और आँख की सममिति का उपयोग कर करंट इंटेंसिटी (CI) संख्याएँ निकालती है।",
          durationMinutes: 30,
        },
        {
          id: "seed-mod-cyc-2",
          orderIndex: 1,
          titleEn: "IMD Cyclone Warning SOP Video Briefing",
          titleHi: "आईएमडी चक्रवात चेतावनी एसओपी वीडियो ब्रीफिंग",
          type: "VIDEO" as const,
          contentUrl: "https://mausam.imd.gov.in/responsive/cycloneinformation.php",
          readingBodyEn: "",
          readingBodyHi: "",
          durationMinutes: 45,
        },
        {
          id: "seed-mod-cyc-3",
          orderIndex: 2,
          titleEn: "Four-Stage Warning Bulletin Template",
          titleHi: "चार-चरणीय चेतावनी बुलेटिन टेम्पलेट",
          type: "PPT" as const,
          contentUrl: "https://rsmcnewdelhi.imd.gov.in/uploads/archive/24/24_b82d63_SOP_Cyclone.pdf",
          readingBodyEn: "",
          readingBodyHi: "",
          durationMinutes: 25,
        },
      ],
    },
    {
      id: "seed-course-nwp-301",
      code: "IMD-301",
      estimatedHours: 1.1,
      titleEn: "High-Resolution NWP & Ensemble Verification",
      titleHi: "उच्च-रिज़ॉल्यूशन NWP एवं एनसेंबल सत्यापन",
      descriptionEn:
        "Practical introduction to WRF and GFS regional model interpretation, bias correction, probabilistic rainfall verification (BS, ETS, POD), and operational forecast synthesis.",
      descriptionHi:
        "डब्ल्यूआरएफ और जीएफएस क्षेत्रीय मॉडल व्याख्या, बायस सुधार, संभाव्य वर्षा सत्यापन और परिचालन पूर्वानुमान संश्लेषण का व्यावहारिक परिचय।",
      competencyId: compMap["IMD-COMP-NWP"],
      difficulty: "Intermediate",
      isPublished: true,
      modules: [
        {
          id: "seed-mod-nwp-1",
          orderIndex: 0,
          titleEn: "Data Assimilation & Initial Condition Sensitivity",
          titleHi: "डेटा आत्मसातीकरण और प्रारंभिक स्थिति संवेदनशीलता",
          type: "READING" as const,
          contentUrl: "",
          readingBodyEn:
            "Accurate synoptic forecasts depend on ingesting radiosonde profiles, AWS surface observations, INSAT-3DR atmospheric motion vectors, and radial radar winds into 3D-Var/4D-Var assimilation cycles.",
          readingBodyHi:
            "सटीक सिनॉप्टिक पूर्वानुमान रेडियोसोंड प्रोफ़ाइल, AWS सतही प्रेक्षणों और रडार पवनों के 3D-Var/4D-Var डेटा आत्मसातीकरण पर निर्भर करते हैं।",
          durationMinutes: 30,
        },
        {
          id: "seed-mod-nwp-2",
          orderIndex: 1,
          titleEn: "Model Verification Metrics Workbook",
          titleHi: "मॉडल सत्यापन मीट्रिक कार्यपुस्तिका",
          type: "PDF" as const,
          contentUrl: "https://www.ecmwf.int/en/forecasts/documentation-and-support",
          readingBodyEn: "",
          readingBodyHi: "",
          durationMinutes: 35,
        },
      ],
    },
    {
      id: "seed-course-avn-draft",
      code: "IMD-108",
      estimatedHours: 0.5,
      titleEn: "Aviation METAR/TAF Quality Assurance (Draft)",
      titleHi: "विमानन METAR/TAF गुणवत्ता आश्वासन (ड्राफ्ट)",
      descriptionEn:
        "Draft faculty module covering aerodrome wind-shear alerts, low-visibility RVR encoding, and SIGMET coordination with AAI ATC units. Held in draft until final SME peer review.",
      descriptionHi:
        "एयरोड्रोम विंड-शियर अलर्ट, लो-विजिबिलिटी RVR एन्कोडिंग और SIGMET समन्वय पर निर्माणाधीन संकाय मॉड्यूल।",
      competencyId: compMap["IMD-COMP-AVN"],
      difficulty: "Beginner",
      isPublished: false,
      modules: [
        {
          id: "seed-mod-avn-1",
          orderIndex: 0,
          titleEn: "METAR Coding Standards & Trend Forecasts",
          titleHi: "METAR कोडिंग मानक और ट्रेंड पूर्वानुमान",
          type: "READING" as const,
          contentUrl: "",
          readingBodyEn:
            "Routine aviation weather reports (METAR) are disseminated half-hourly across major Indian aerodromes. SPECI reports are triggered whenever visibility, ceiling, or wind thresholds cross operational minima.",
          readingBodyHi:
            "प्रमुख भारतीय हवाई अड्डों पर नियमित विमानन मौसम रिपोर्ट (METAR) हर आधे घंटे में जारी की जाती है।",
          durationMinutes: 20,
        },
      ],
    },
  ];

  for (const c of coursesSeed) {
    await prisma.course.upsert({
      where: { id: c.id },
      update: {
        code: c.code,
        estimatedHours: c.estimatedHours,
        titleEn: c.titleEn,
        titleHi: c.titleHi,
        descriptionEn: c.descriptionEn,
        descriptionHi: c.descriptionHi,
        trainerId: approvedTrainer.id,
        competencyId: c.competencyId,
        difficulty: c.difficulty,
        isPublished: c.isPublished,
      },
      create: {
        id: c.id,
        code: c.code,
        estimatedHours: c.estimatedHours,
        titleEn: c.titleEn,
        titleHi: c.titleHi,
        descriptionEn: c.descriptionEn,
        descriptionHi: c.descriptionHi,
        trainerId: approvedTrainer.id,
        competencyId: c.competencyId,
        difficulty: c.difficulty,
        isPublished: c.isPublished,
      },
    });

    for (const m of c.modules) {
      await prisma.module.upsert({
        where: { id: m.id },
        update: {
          courseId: c.id,
          orderIndex: m.orderIndex,
          titleEn: m.titleEn,
          titleHi: m.titleHi,
          type: m.type,
          contentUrl: m.contentUrl,
          readingBodyEn: m.readingBodyEn,
          readingBodyHi: m.readingBodyHi,
          durationMinutes: m.durationMinutes,
        },
        create: {
          id: m.id,
          courseId: c.id,
          orderIndex: m.orderIndex,
          titleEn: m.titleEn,
          titleHi: m.titleHi,
          type: m.type,
          contentUrl: m.contentUrl,
          readingBodyEn: m.readingBodyEn,
          readingBodyHi: m.readingBodyHi,
          durationMinutes: m.durationMinutes,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // 4. Trainer Library Resources (5 assets)
  // -------------------------------------------------------------------------
  const librarySeed = [
    {
      id: "seed-lib-dwr-deck",
      titleEn: "Doppler Weather Radar Briefing Deck (HTML)",
      titleHi: "डॉप्लर वेदर रडार ब्रीफिंग डेक (HTML)",
      descriptionEn:
        "Self-contained 4-slide IMD briefing deck covering radar bands, dBZ reflectivity thresholds, dual-pol hydrometeor signatures, and radial velocity checks.",
      descriptionHi:
        "रडार बैंड, dBZ रिफ्लेक्टिविटी थ्रेशोल्ड, ड्यूल-पोल हस्ताक्षर और रेडियल वेग जांच पर 4-स्लाइड ब्रीफिंग डेक।",
      format: "HTML" as const,
      url: "/resources/doppler-radar-briefing.html",
      competencyId: compMap["IMD-COMP-DWR"],
      courseId: "seed-course-dwr-101",
      fileSizeBytes: null,
      mimeType: "text/html",
    },
    {
      id: "seed-lib-wmo-radar",
      titleEn: "WMO Operational Weather Radar Reference (PDF)",
      titleHi: "डब्ल्यूएमओ परिचालन मौसम रडार संदर्भ (PDF)",
      descriptionEn: "International standards reference for weather radar network maintenance and data quality control.",
      descriptionHi: "मौसम रडार नेटवर्क रखरखाव और डेटा गुणवत्ता नियंत्रण के लिए अंतर्राष्ट्रीय मानक संदर्भ।",
      format: "PDF" as const,
      url: "https://library.wmo.int/idurl/4/41650",
      competencyId: compMap["IMD-COMP-DWR"],
      courseId: "seed-course-dwr-101",
      fileSizeBytes: null,
      mimeType: "application/pdf",
    },
    {
      id: "seed-lib-rsmc-cyclone",
      titleEn: "RSMC New Delhi Cyclone Advisory Portal",
      titleHi: "आरएसएमसी नई दिल्ली चक्रवात परामर्श पोर्टल",
      descriptionEn: "Official Regional Specialized Meteorological Centre cyclone tracks, bulletins, and historical advisories.",
      descriptionHi: "आधिकारिक क्षेत्रीय विशिष्ट मौसम विज्ञान केंद्र चक्रवात पथ, बुलेटिन और ऐतिहासिक परामर्श।",
      format: "LINK" as const,
      url: "https://rsmcnewdelhi.imd.gov.in/",
      competencyId: compMap["IMD-COMP-CYC"],
      courseId: "seed-course-cyc-201",
      fileSizeBytes: null,
      mimeType: null,
    },
    {
      id: "seed-lib-nwp-docs",
      titleEn: "ECMWF NWP Verification & Product Guide",
      titleHi: "ईसीएमडब्ल्यूएफ NWP सत्यापन और उत्पाद मार्गदर्शिका",
      descriptionEn: "Reference guide for medium-range ensemble spread, skill scores, and forecast anomaly interpretation.",
      descriptionHi: "मध्यम दूरी के एनसेंबल स्प्रेड, स्किल स्कोर और विसंगति व्याख्या के लिए संदर्भ मार्गदर्शिका।",
      format: "PDF" as const,
      url: "https://www.ecmwf.int/en/forecasts/documentation-and-support",
      competencyId: compMap["IMD-COMP-NWP"],
      courseId: "seed-course-nwp-301",
      fileSizeBytes: null,
      mimeType: "application/pdf",
    },
    {
      id: "seed-lib-mausam-portal",
      titleEn: "IMD Mausam Operational Observations Portal",
      titleHi: "आईएमडी मौसम परिचालन प्रेक्षण पोर्टल",
      descriptionEn: "Live satellite imagery, radar mosaics, and district-level warning feeds for classroom demonstrations.",
      descriptionHi: "कक्षा प्रदर्शन के लिए लाइव उपग्रह चित्र, रडार मोज़ेक और जिला-स्तरीय चेतावनी फ़ीड।",
      format: "LINK" as const,
      url: "https://mausam.imd.gov.in/",
      competencyId: compMap["IMD-COMP-AGR"],
      courseId: null,
      fileSizeBytes: null,
      mimeType: null,
    },
    {
      id: "seed-lib-study-metar",
      titleEn: "Aviation METAR/TAF Quick Study Notes",
      titleHi: "विमानन METAR/TAF त्वरित अध्ययन नोट्स",
      descriptionEn: "Concise operational study material covering RVR reporting thresholds, wind-shear codes, and SPECI issuance triggers.",
      descriptionHi: "RVR सीमा, विंड-शियर कोड और SPECI जारी करने के मानदंडों पर संक्षिप्त अध्ययन सामग्री।",
      format: "STUDY_MATERIAL" as const,
      url: "/resources/agromet-aviation-briefing.html",
      competencyId: compMap["IMD-COMP-AVN"],
      courseId: null,
      fileSizeBytes: null,
      mimeType: "text/html",
    },
    {
      id: "seed-lib-cyclone-deck",
      titleEn: "Tropical Cyclone Warning Briefing Deck (HTML)",
      titleHi: "उष्णकटिबंधीय चक्रवात चेतावनी ब्रीफिंग डेक (HTML)",
      descriptionEn: "Interactive 3-slide RSMC New Delhi deck covering IMD wind classification, 4-stage alerts, and Dvorak/surge checklist.",
      descriptionHi: "IMD पवन वर्गीकरण, 4-चरणीय चेतावनी और ड्वोरैक जांच सूची पर इंटरैक्टिव ब्रीफिंग डेक।",
      format: "HTML" as const,
      url: "/resources/cyclone-warning-briefing.html",
      competencyId: compMap["IMD-COMP-CYC"],
      courseId: "seed-course-cyc-201",
      fileSizeBytes: null,
      mimeType: "text/html",
    },
    {
      id: "seed-lib-nwp-deck",
      titleEn: "NWP & Ensemble Verification Briefing Deck (HTML)",
      titleHi: "NWP एवं एनसेंबल सत्यापन ब्रीफिंग डेक (HTML)",
      descriptionEn: "Self-contained briefing deck covering 3D-Var/4D-Var observation assimilation and POD/FAR/ETS/Brier scorecards.",
      descriptionHi: "3D-Var/4D-Var डेटा आत्मसातीकरण और POD/FAR/ETS/ब्रायर स्कोरकार्ड पर ब्रीफिंग डेक।",
      format: "HTML" as const,
      url: "/resources/nwp-verification-briefing.html",
      competencyId: compMap["IMD-COMP-NWP"],
      courseId: "seed-course-nwp-301",
      fileSizeBytes: null,
      mimeType: "text/html",
    },
  ];

  for (const item of librarySeed) {
    await prisma.trainerLibraryResource.upsert({
      where: { id: item.id },
      update: { ...item, trainerId: approvedTrainer.id },
      create: { ...item, trainerId: approvedTrainer.id },
    });
  }

  // -------------------------------------------------------------------------
  // 5. Homepage Notices (6 bilingual items, 2 pinned, all 4 categories)
  // -------------------------------------------------------------------------
  const noticesSeed = [
    {
      id: "seed-notice-1",
      titleEn: "Pre-Monsoon 2026 Radar Calibration & Capacity Drive Live",
      titleHi: "प्री-मानसून 2026 रडार कैलिब्रेशन और क्षमता अभियान शुरू",
      bodyEn:
        "All coastal Regional Meteorological Centres are requested to complete the Doppler Weather Radar Interpretation module before 15 May 2026. Live certificate verification is active via QR lookup.",
      bodyHi:
        "सभी तटीय क्षेत्रीय मौसम विज्ञान केंद्रों से अनुरोध है कि वे 15 मई 2026 से पूर्व डॉप्लर वेदर रडार व्याख्या मॉड्यूल पूरा करें। क्यूआर सत्यापन सक्रिय है।",
      category: "ANNOUNCEMENT" as const,
      linkUrl: "/login/trainee",
      isPinned: true,
      createdAt: new Date("2026-12-22T09:00:00Z"),
    },
    {
      id: "seed-notice-2",
      titleEn: "QR Certificate Verification Portal Active — Sample ID Available",
      titleHi: "क्यूआर प्रमाणपत्र सत्यापन पोर्टल सक्रिय — नमूना आईडी उपलब्ध",
      bodyEn:
        "Employers, nodal officers, and trainees can now instantly authenticate issued IMD credentials without signing in. Test using certificate ID IMD-CERT-2026-8421.",
      bodyHi:
        "नोडल अधिकारी और प्रशिक्षु बिना साइन इन किए जारी आईएमडी प्रमाणपत्रों की तुरंत पुष्टि कर सकते हैं। नमूना आईडी IMD-CERT-2026-8421 से जांचें।",
      category: "NOTIFICATION" as const,
      linkUrl: "/verify/IMD-CERT-2026-8421",
      isPinned: true,
      createdAt: new Date("2026-12-21T11:30:00Z"),
    },
    {
      id: "seed-notice-3",
      titleEn: "Bhubaneswar MC Achieves 100% DWR Certification Cohort",
      titleHi: "भुवनेश्वर मौसम केंद्र ने 100% DWR प्रमाणन लक्ष्य हासिल किया",
      bodyEn:
        "Meteorological Centre Bhubaneswar completed the inaugural Doppler Weather Radar Interpretation cohort with clean proctoring logs and exemplary assessment scores.",
      bodyHi:
        "मौसम केंद्र भुवनेश्वर ने स्वच्छ प्रॉक्टरिंग लॉग और उत्कृष्ट स्कोर के साथ प्रथम डॉप्लर वेदर रडार व्याख्या बैच सफलतापूर्वक पूरा किया।",
      category: "ACHIEVEMENT" as const,
      linkUrl: "/verify/IMD-CERT-2026-8421",
      isPinned: false,
      createdAt: new Date("2026-12-19T14:00:00Z"),
    },
    {
      id: "seed-notice-4",
      titleEn: "New Interactive Briefing Deck Added to Shared Faculty Library",
      titleHi: "साझा संकाय पुस्तकालय में नया इंटरैक्टिव ब्रीफिंग डेक जोड़ा गया",
      bodyEn:
        "Dr. Arvind Kulkarni published the self-contained HTML Operational Doppler Weather Radar Briefing Deck covering S/C/X-Band scan strategies and dual-polarimetric thresholds.",
      bodyHi:
        "डॉ. अरविंद कुलकर्णी ने एस/सी/एक्स-बैंड स्कैन रणनीतियों और ड्यूल-पोलराइमेट्रिक थ्रेशोल्ड पर आधारित HTML ब्रीफिंग डेक प्रकाशित किया है।",
      category: "NEW_CONTENT" as const,
      linkUrl: "/login/trainer",
      isPinned: false,
      createdAt: new Date("2026-12-18T10:15:00Z"),
    },
    {
      id: "seed-notice-5",
      titleEn: "Updated Proctoring Policy: Screen-Capture API Disabled",
      titleHi: "अद्यतन प्रॉक्टरिंग नीति: स्क्रीन-कैप्चर API प्रतिबंधित",
      bodyEn:
        "All timed MCQ assessments now operate under strict Permissions-Policy headers alongside webcam presence checks and single-attempt reset audits managed by assigned faculty.",
      bodyHi:
        "सभी समयबद्ध MCQ मूल्यांकन अब सख्त Permissions-Policy हेडर, वेबकैम जांच और संकाय द्वारा संचालित प्रयास रीसेट ऑडिट के अधीन संचालित होते हैं।",
      category: "NOTIFICATION" as const,
      linkUrl: "https://mausam.imd.gov.in/",
      isPinned: false,
      createdAt: new Date("2026-12-15T08:45:00Z"),
    },
    {
      id: "seed-notice-6",
      titleEn: "High-Resolution NWP & Ensemble Verification Course Published",
      titleHi: "उच्च-रिज़ॉल्यूशन NWP और एनसेंबल सत्यापन पाठ्यक्रम प्रकाशित",
      bodyEn:
        "The intermediate curriculum on 3D-Var/4D-Var data assimilation and probabilistic rainfall verification scores is now open to all approved IMD trainees.",
      bodyHi:
        "3D-Var/4D-Var डेटा आत्मसातीकरण और संभाव्य वर्षा सत्यापन स्कोर पर मध्यम स्तर का पाठ्यक्रम अब सभी स्वीकृत प्रशिक्षुओं के लिए उपलब्ध है।",
      category: "NEW_CONTENT" as const,
      linkUrl: "/login/trainee",
      isPinned: false,
      createdAt: new Date("2026-12-12T16:20:00Z"),
    },
  ];

  for (const n of noticesSeed) {
    await prisma.homepageNotice.upsert({
      where: { id: n.id },
      update: n,
      create: n,
    });
  }

  // -------------------------------------------------------------------------
  // 6. Enrollments (33%, 66%, 100%)
  // -------------------------------------------------------------------------
  await prisma.enrollment.upsert({
    where: {
      traineeId_courseId: {
        traineeId: trainee1.id,
        courseId: "seed-course-dwr-101",
      },
    },
    update: {
      status: "COMPLETED",
      progressPct: 100,
      completedModuleIds: ["seed-mod-dwr-1", "seed-mod-dwr-2", "seed-mod-dwr-3"],
    },
    create: {
      traineeId: trainee1.id,
      courseId: "seed-course-dwr-101",
      status: "COMPLETED",
      progressPct: 100,
      completedModuleIds: ["seed-mod-dwr-1", "seed-mod-dwr-2", "seed-mod-dwr-3"],
    },
  });

  await prisma.enrollment.upsert({
    where: {
      traineeId_courseId: {
        traineeId: trainee2.id,
        courseId: "seed-course-dwr-101",
      },
    },
    update: {
      status: "IN_PROGRESS",
      progressPct: 66,
      completedModuleIds: ["seed-mod-dwr-1", "seed-mod-dwr-2"],
    },
    create: {
      traineeId: trainee2.id,
      courseId: "seed-course-dwr-101",
      status: "IN_PROGRESS",
      progressPct: 66,
      completedModuleIds: ["seed-mod-dwr-1", "seed-mod-dwr-2"],
    },
  });

  await prisma.enrollment.upsert({
    where: {
      traineeId_courseId: {
        traineeId: trainee3.id,
        courseId: "seed-course-cyc-201",
      },
    },
    update: {
      status: "IN_PROGRESS",
      progressPct: 33,
      completedModuleIds: ["seed-mod-cyc-1"],
    },
    create: {
      traineeId: trainee3.id,
      courseId: "seed-course-cyc-201",
      status: "IN_PROGRESS",
      progressPct: 33,
      completedModuleIds: ["seed-mod-cyc-1"],
    },
  });

  // -------------------------------------------------------------------------
  // 7. Certificate (IMD-CERT-2026-8421)
  // -------------------------------------------------------------------------
  await prisma.certificate.upsert({
    where: { code: "IMD-CERT-2026-8421" },
    update: {
      traineeId: trainee1.id,
      courseId: "seed-course-dwr-101",
      scorePct: 92.0,
      revokedAt: null,
    },
    create: {
      code: "IMD-CERT-2026-8421",
      traineeId: trainee1.id,
      courseId: "seed-course-dwr-101",
      scorePct: 92.0,
      issuedAt: new Date("2026-12-19T12:00:00Z"),
      revokedAt: null,
    },
  });

  // -------------------------------------------------------------------------
  // 8. Assessments & Questions (1 Baseline + 1 Proctored DWR MCQ with 5 Qs)
  // -------------------------------------------------------------------------
  await prisma.assessment.upsert({
    where: { id: "seed-assess-baseline" },
    update: {
      titleEn: "MoES/IMD Meteorological Competency Baseline Diagnostic",
      titleHi: "MoES/IMD मौसम वैज्ञानिक दक्षता बेसलाइन निदान",
      descriptionEn:
        "Mandatory baseline diagnostic quiz used to compute initial competency breakdown across radar, cyclone, NWP, agro, and aviation domains. Protected from deletion.",
      descriptionHi:
        "रडार, चक्रवात, NWP, कृषि और विमानन क्षेत्रों में प्रारंभिक दक्षता आकलन हेतु अनिवार्य बेसलाइन क्विज़।",
      courseId: null,
      competencyId: null,
      createdById: approvedTrainer.id,
      isBaseline: true,
      durationMinutes: 25,
      passingScore: 60,
      deadline: null,
      maxAttempts: 3,
      enableProctoring: true,
      requireWebcam: true,
    },
    create: {
      id: "seed-assess-baseline",
      titleEn: "MoES/IMD Meteorological Competency Baseline Diagnostic",
      titleHi: "MoES/IMD मौसम वैज्ञानिक दक्षता बेसलाइन निदान",
      descriptionEn:
        "Mandatory baseline diagnostic quiz used to compute initial competency breakdown across radar, cyclone, NWP, agro, and aviation domains. Protected from deletion.",
      descriptionHi:
        "रडार, चक्रवात, NWP, कृषि और विमानन क्षेत्रों में प्रारंभिक दक्षता आकलन हेतु अनिवार्य बेसलाइन क्विज़।",
      courseId: null,
      competencyId: null,
      createdById: approvedTrainer.id,
      isBaseline: true,
      durationMinutes: 25,
      passingScore: 60,
      deadline: null,
      maxAttempts: 3,
      enableProctoring: true,
      requireWebcam: true,
    },
  });

  const baselineQuestions = [
    {
      id: "seed-q-base-1",
      orderIndex: 0,
      promptEn: "Which IMD radar frequency band suffers the least attenuation inside severe cyclone rainbands?",
      promptHi: "गंभीर चक्रवात वर्षा पट्टियों में किस IMD रडार बैंड में सबसे कम क्षीणन होता है?",
      optionsEn: ["S-Band (2.7–3.0 GHz)", "X-Band (9.3–9.5 GHz)", "Ku-Band", "Ka-Band"],
      optionsHi: ["एस-बैंड (2.7–3.0 GHz)", "एक्स-बैंड (9.3–9.5 GHz)", "केयू-बैंड", "केए-बैंड"],
      correctIndex: 0,
      competencyId: compMap["IMD-COMP-DWR"],
    },
    {
      id: "seed-q-base-2",
      orderIndex: 1,
      promptEn: "Which satellite-based method is routinely used by IMD to estimate tropical cyclone Current Intensity (CI)?",
      promptHi: "उष्णकटिबंधीय चक्रवात की वर्तमान तीव्रता (CI) आंकने हेतु IMD किस उपग्रह तकनीक का उपयोग करता है?",
      optionsEn: ["Beaufort Land Scale", "Dvorak Technique", "Palmer Drought Index", "Thornthwaite Method"],
      optionsHi: ["ब्यूफोर्ट लैंड स्केल", "ड्वोरैक तकनीक", "पामर सूखा सूचकांक", "थॉर्नथवेट विधि"],
      correctIndex: 1,
      competencyId: compMap["IMD-COMP-CYC"],
    },
    {
      id: "seed-q-base-3",
      orderIndex: 2,
      promptEn: "3D-Var and 4D-Var techniques in Numerical Weather Prediction are primarily used for:",
      promptHi: "संख्यात्मक मौसम पूर्वानुमान में 3D-Var और 4D-Var तकनीकों का मुख्य उपयोग क्या है?",
      optionsEn: ["Data Assimilation", "Cloud Seeding", "Radar Mounting", "Lightning Arresting"],
      optionsHi: ["डेटा आत्मसातीकरण", "क्लाउड सीडिंग", "रडार माउंटिंग", "तड़ित संरक्षण"],
      correctIndex: 0,
      competencyId: compMap["IMD-COMP-NWP"],
    },
    {
      id: "seed-q-base-4",
      orderIndex: 3,
      promptEn: "At what spatial level does IMD typically issue Gramin Krishi Mausam Sewa (GKMS) agromet advisories?",
      promptHi: "IMD ग्रामीण कृषि मौसम सेवा (GKMS) परामर्श सामान्यतः किस स्तर पर जारी करता है?",
      optionsEn: ["Continental only", "District & Block level", "Single farm sensor only", "Oceanic grid only"],
      optionsHi: ["केवल महाद्वीपीय", "जिला एवं ब्लॉक स्तर", "केवल एकल फार्म सेंसर", "केवल समुद्री ग्रिड"],
      correctIndex: 1,
      competencyId: compMap["IMD-COMP-AGR"],
    },
    {
      id: "seed-q-base-5",
      orderIndex: 4,
      promptEn: "Which aviation report is issued immediately when visibility or wind crosses operational minima between routine METARs?",
      promptHi: "नियमित METAR के बीच दृश्यता या पवन सीमा पार होने पर कौन-सी विमानन रिपोर्ट तुरंत जारी की जाती है?",
      optionsEn: ["CLIMAT", "SPECI", "TEMP", "PILOT"],
      optionsHi: ["CLIMAT", "SPECI", "TEMP", "PILOT"],
      correctIndex: 1,
      competencyId: compMap["IMD-COMP-AVN"],
    },
  ];

  for (const bq of baselineQuestions) {
    await prisma.question.upsert({
      where: { id: bq.id },
      update: { ...bq, assessmentId: "seed-assess-baseline" },
      create: { ...bq, assessmentId: "seed-assess-baseline" },
    });
  }

  await prisma.assessment.upsert({
    where: { id: "seed-assess-dwr-quiz" },
    update: {
      titleEn: "Doppler Weather Radar Certification Quiz",
      titleHi: "डॉप्लर वेदर रडार प्रमाणन क्विज़",
      descriptionEn:
        "Timed, proctored 5-question certification assessment evaluating operational dBZ interpretation, dual-polarimetric products, and Nyquist dealiasing.",
      descriptionHi:
        "परिचालन dBZ व्याख्या, ड्यूल-पोलराइमेट्रिक उत्पादों और नाइक्विस्ट डीएलियासिंग का मूल्यांकन करने वाली समयबद्ध प्रॉक्टर्ड परीक्षा।",
      courseId: "seed-course-dwr-101",
      competencyId: compMap["IMD-COMP-DWR"],
      createdById: approvedTrainer.id,
      isBaseline: false,
      durationMinutes: 20,
      passingScore: 60,
      deadline: new Date("2027-03-31T18:29:59Z"),
      maxAttempts: 3,
      enableProctoring: true,
      requireWebcam: true,
    },
    create: {
      id: "seed-assess-dwr-quiz",
      titleEn: "Doppler Weather Radar Certification Quiz",
      titleHi: "डॉप्लर वेदर रडार प्रमाणन क्विज़",
      descriptionEn:
        "Timed, proctored 5-question certification assessment evaluating operational dBZ interpretation, dual-polarimetric products, and Nyquist dealiasing.",
      descriptionHi:
        "परिचालन dBZ व्याख्या, ड्यूल-पोलराइमेट्रिक उत्पादों और नाइक्विस्ट डीएलियासिंग का मूल्यांकन करने वाली समयबद्ध प्रॉक्टर परीक्षा।",
      courseId: "seed-course-dwr-101",
      competencyId: compMap["IMD-COMP-DWR"],
      createdById: approvedTrainer.id,
      isBaseline: false,
      durationMinutes: 20,
      passingScore: 60,
      deadline: new Date("2027-03-31T18:29:59Z"),
      maxAttempts: 3,
      enableProctoring: true,
      requireWebcam: true,
    },
  });

  const dwrQuestions = [
    {
      id: "seed-q-dwr-1",
      orderIndex: 0,
      promptEn: "Reflectivity values exceeding 55 dBZ inside a convective cell most strongly indicate:",
      promptHi: "संवहनीय सेल के भीतर 55 dBZ से अधिक रिफ्लेक्टिविटी मान किसका संकेत देते हैं?",
      optionsEn: [
        "Very light drizzle",
        "Severe convective core with possible hail",
        "Clear-air temperature inversion",
        "Stratiform cirrus cloud",
      ],
      optionsHi: [
        "बहुत हल्की बूंदाबांदी",
        "संभावित ओलावृष्टि सहित गंभीर संवहनीय कोर",
        "स्वच्छ वायु तापमान व्युत्क्रमण",
        "सिरस बादल",
      ],
      correctIndex: 1,
    },
    {
      id: "seed-q-dwr-2",
      orderIndex: 1,
      promptEn: "Which dual-polarimetric variable is least affected by radar calibration drift and rain attenuation?",
      promptHi: "कौन-सा ड्यूल-पोलराइमेट्रिक चर रडार कैलिब्रेशन ड्रिफ्ट और वर्षा क्षीणन से सबसे कम प्रभावित होता है?",
      optionsEn: [
        "Base Reflectivity (Z)",
        "Specific Differential Phase (KDP)",
        "Spectrum Width (W)",
        "Signal-to-Noise Ratio",
      ],
      optionsHi: [
        "बेस रिफ्लेक्टिविटी (Z)",
        "विशिष्ट विभेदक फेज़ (KDP)",
        "स्पेक्ट्रम चौड़ाई (W)",
        "सिग्नल-टू-नॉइज़ अनुपात",
      ],
      correctIndex: 1,
    },
    {
      id: "seed-q-dwr-3",
      orderIndex: 2,
      promptEn: "A Correlation Coefficient (ρhv / CC) value below 0.85 co-located with strong echoes usually indicates:",
      promptHi: "तेज़ इको के साथ 0.85 से कम सहसंबंध गुणांक (ρhv / CC) सामान्यतः क्या दर्शाता है?",
      optionsEn: [
        "Uniform light stratiform rain",
        "Pure tropical drizzle",
        "Non-meteorological clutter or debris/mixed phase",
        "Optimal radar alignment",
      ],
      optionsHi: [
        "समान हल्की वर्षा",
        "शुद्ध उष्णकटिबंधीय बूंदाबांदी",
        "गैर-मौसम संबंधी क्लटर, मलबा या मिश्रित चरण",
        "उत्तम रडार संरेखण",
      ],
      correctIndex: 2,
    },
    {
      id: "seed-q-dwr-4",
      orderIndex: 3,
      promptEn: "Velocity folding (aliasing) occurs when actual radial wind speeds exceed:",
      promptHi: "वेग फोल्डिंग (अलियासिंग) तब होती है जब वास्तविक रेडियल पवन गति निम्न से अधिक हो जाती है:",
      optionsEn: [
        "The Nyquist velocity",
        "The geostrophic wind",
        "The dew-point depression",
        "The surface gust factor",
      ],
      optionsHi: [
        "नाइक्विस्ट वेग",
        "भू-विक्षेपी पवन",
        "ओसांक अवसाद",
        "सतही झोंका गुणांक",
      ],
      correctIndex: 0,
    },
    {
      id: "seed-q-dwr-5",
      orderIndex: 4,
      promptEn: "Which elevation scan strategy is preferred first when checking low-level cyclone eyewall winds?",
      promptHi: "निचले स्तर की चक्रवात आईवॉल पवनों की जांच के लिए पहले कौन-सा एलिवेशन स्कैन बेहतर है?",
      optionsEn: ["18.0° vertical cut", "0.5° PPI base scan", "Satellite IR only", "Upper-air 200 hPa chart"],
      optionsHi: ["18.0° ऊर्ध्वाधर कट", "0.5° PPI बेस स्कैन", "केवल उपग्रह IR", "ऊपरी वायु 200 hPa चार्ट"],
      correctIndex: 1,
    },
  ];

  for (const q of dwrQuestions) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        ...q,
        assessmentId: "seed-assess-dwr-quiz",
        competencyId: compMap["IMD-COMP-DWR"],
      },
      create: {
        ...q,
        assessmentId: "seed-assess-dwr-quiz",
        competencyId: compMap["IMD-COMP-DWR"],
      },
    });
  }

  // -------------------------------------------------------------------------
  // 9. Submissions (4 rows spanning CLEAN, FLAGGED, AUTO_SUBMITTED)
  // -------------------------------------------------------------------------
  const submissionsSeed = [
    {
      id: "seed-sub-1",
      assessmentId: "seed-assess-dwr-quiz",
      traineeId: trainee1.id,
      attemptNumber: 1,
      scorePct: 92.0,
      passed: true,
      proctoringStatus: "CLEAN" as const,
      violationLogsJson: [],
      submittedAt: new Date("2026-12-19T11:45:00Z"),
    },
    {
      id: "seed-sub-2",
      assessmentId: "seed-assess-dwr-quiz",
      traineeId: trainee2.id,
      attemptNumber: 1,
      scorePct: 40.0,
      passed: false,
      proctoringStatus: "FLAGGED" as const,
      violationLogsJson: [
        {
          timestamp: "2026-12-20T09:12:04Z",
          type: "TAB_SWITCH",
          detail: "Browser focus left assessment window for 7.4 seconds.",
        },
        {
          timestamp: "2026-12-20T09:15:39Z",
          type: "NO_FACE_DETECTED",
          detail: "Webcam frame reported zero faces for 6.1 seconds.",
        },
      ],
      submittedAt: new Date("2026-12-20T09:20:00Z"),
    },
    {
      id: "seed-sub-3",
      assessmentId: "seed-assess-dwr-quiz",
      traineeId: trainee2.id,
      attemptNumber: 2,
      scorePct: 80.0,
      passed: true,
      proctoringStatus: "FLAGGED" as const,
      violationLogsJson: [
        {
          timestamp: "2026-12-21T14:04:18Z",
          type: "COPY_PASTE_ATTEMPT",
          detail: "Clipboard copy shortcut intercepted on question 3.",
        },
      ],
      submittedAt: new Date("2026-12-21T14:15:00Z"),
    },
    {
      id: "seed-sub-4",
      assessmentId: "seed-assess-dwr-quiz",
      traineeId: trainee3.id,
      attemptNumber: 1,
      scorePct: 35.0,
      passed: false,
      proctoringStatus: "AUTO_SUBMITTED" as const,
      violationLogsJson: [
        {
          timestamp: "2026-12-22T06:03:11Z",
          type: "MULTIPLE_FACES",
          detail: "Two faces detected simultaneously inside camera frame.",
        },
        {
          timestamp: "2026-12-22T06:06:28Z",
          type: "TAB_SWITCH",
          detail: "Repeated window blur exceeded integrity threshold (3/3).",
        },
        {
          timestamp: "2026-12-22T06:06:29Z",
          type: "NO_FACE_DETECTED",
          detail: "Assessment auto-submitted under proctoring policy.",
        },
      ],
      submittedAt: new Date("2026-12-22T06:06:30Z"),
    },
  ];

  for (const s of submissionsSeed) {
    await prisma.submission.upsert({
      where: { id: s.id },
      update: s,
      create: s,
    });
  }

  // -------------------------------------------------------------------------
  // 10. Feedback (3 rows) + recompute TrainerProfile.avgRating & ratingCount
  // -------------------------------------------------------------------------
  const feedbackSeed = [
    {
      id: "seed-fb-1",
      courseId: "seed-course-dwr-101",
      trainerId: approvedTrainer.id,
      traineeId: trainee1.id,
      rating: 5,
      comment:
        "Exceptionally clear dual-polarimetric examples. The interactive HTML briefing deck helped our Bhubaneswar watch team interpret spiral band reflectivity faster.",
      createdAt: new Date("2026-12-19T13:10:00Z"),
    },
    {
      id: "seed-fb-2",
      courseId: "seed-course-dwr-101",
      trainerId: approvedTrainer.id,
      traineeId: trainee2.id,
      rating: 5,
      comment:
        "Very practical Nyquist dealiasing tips aligned directly to operational cyclone watch shifts. Bilingual terminology made revision effortless.",
      createdAt: new Date("2026-12-21T15:00:00Z"),
    },
    {
      id: "seed-fb-3",
      courseId: "seed-course-cyc-201",
      trainerId: approvedTrainer.id,
      traineeId: trainee3.id,
      rating: 4,
      comment:
        "Strong structure on Dvorak T-number workflows. Would appreciate an additional case study PDF for Arabian Sea rapid intensification.",
      createdAt: new Date("2026-12-22T08:00:00Z"),
    },
  ];

  for (const fb of feedbackSeed) {
    await prisma.feedback.upsert({
      where: { id: fb.id },
      update: fb,
      create: fb,
    });
  }

  const agg = await prisma.feedback.aggregate({
    where: { trainerId: approvedTrainer.id },
    _avg: { rating: true },
    _count: { id: true },
  });

  await prisma.trainerProfile.update({
    where: { userId: approvedTrainer.id },
    data: {
      avgRating: Number((agg._avg.rating ?? 0).toFixed(2)),
      ratingCount: agg._count.id,
    },
  });

  console.log(
    `Seed complete! Trainer rating recomputed: ${(agg._avg.rating ?? 0).toFixed(2)} (${agg._count.id} reviews).`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
