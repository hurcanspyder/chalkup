import type { LearningCategory, LearningSkill } from "@/lib/types";

export interface SubjectFaq {
  question: string;
  answer: string;
}

export interface SubjectLandingConfig {
  categorySlug: string;
  categoryName: string;
  skillSlug: string;
  name: string;
  subjectNames: string[];
  title: string;
  description: string;
  heading: string;
  introduction: string;
  learningTopics: string[];
  tutorTypes: string[];
  faqs: SubjectFaq[];
  related: string[];
  curated: boolean;
}

const curatedSubjectLandings: SubjectLandingConfig[] = [
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "mathematics",
    name: "Mathematics",
    subjectNames: ["Mathematics", "Maths", "Math"],
    title: "Maths Tutors Online and Near You",
    description:
      "Find Maths tutors online or near you. Compare ChalkUp teacher profiles by subjects, experience, teaching format, location, and listed fees.",
    heading: "Find a Maths Tutor Online or Near You",
    introduction:
      "Explore Mathematics teachers and private tutors on ChalkUp. Compare the subjects and teaching formats listed on their profiles, then discuss your class level, syllabus, and goals with a suitable tutor.",
    learningTopics: [
      "Build understanding of number, algebra, and mathematical reasoning.",
      "Work through geometry, measurement, and other topics at your current level.",
      "Practise problem-solving with a learning plan discussed with your tutor.",
    ],
    tutorTypes: [
      "Online Maths tutors whose profiles list online teaching.",
      "Local tuition teachers offering in-person lessons where available.",
      "Private tutors who can discuss your school level and learning goals.",
    ],
    faqs: [
      {
        question: "Can I find a Maths tutor for Class 10?",
        answer:
          "Search Mathematics tutors and review each profile’s listed subjects and experience. Confirm your Class 10 board, syllabus, schedule, and availability with the teacher before arranging lessons.",
      },
      {
        question: "Can I find an online Maths tutor?",
        answer:
          "Yes. Compare profiles that list online teaching. Use the profile details to discuss your topics, preferred schedule, and lesson format with the tutor.",
      },
    ],
    related: ["physics", "chemistry", "computer-science"],
    curated: true,
  },
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "physics",
    name: "Physics",
    subjectNames: ["Physics"],
    title: "Physics Teachers Online and Near You",
    description:
      "Explore Physics tutors online and in person. Compare teacher profiles, teaching formats, locations, and listed fees on ChalkUp.",
    heading: "Find a Physics Teacher Online or Near You",
    introduction:
      "Browse Physics teachers and tutors on ChalkUp. Check profile details for teaching format, experience, and location, then discuss your current level and the Physics topics you want to understand.",
    learningTopics: [
      "Strengthen understanding of core Physics concepts and scientific reasoning.",
      "Discuss mechanics, electricity, waves, or other topics relevant to your course.",
      "Practise working through numerical problems and explaining your approach.",
    ],
    tutorTypes: [
      "Online Physics tutors for remote lessons across India.",
      "In-person Physics teachers where a local profile offers that format.",
      "Private tutors who can discuss school, college, or personal learning goals.",
    ],
    faqs: [
      {
        question: "Can I find a Physics teacher near me?",
        answer:
          "Search the teacher directory by city and choose in-person teaching. Check the tutor’s service area and confirm lesson location and availability directly.",
      },
      {
        question: "Can a Physics tutor help with numerical problems?",
        answer:
          "You can discuss the topics and practice format you need with a tutor. Review their profile and confirm that your course level and goals are a fit.",
      },
    ],
    related: ["mathematics", "chemistry", "biology"],
    curated: true,
  },
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "chemistry",
    name: "Chemistry",
    subjectNames: ["Chemistry"],
    title: "Chemistry Tutors Online and Near You",
    description:
      "Find Chemistry tutors online or in person. Compare ChalkUp profiles by listed subjects, location, teaching format, experience, and fees.",
    heading: "Find a Chemistry Tutor Online or Near You",
    introduction:
      "Explore Chemistry tutors on ChalkUp and compare the information each teacher shares on their profile. Discuss your course, current level, and the Chemistry topics you want to work on before choosing lessons.",
    learningTopics: [
      "Review foundational Chemistry concepts and scientific vocabulary.",
      "Work through topics such as reactions, bonding, and the periodic table as needed.",
      "Practise applying concepts to questions from your course or study goals.",
    ],
    tutorTypes: [
      "Online Chemistry tutors whose profiles offer remote lessons.",
      "Local private tutors offering in-person teaching where listed.",
      "Teachers who can discuss school or college Chemistry topics with you.",
    ],
    faqs: [
      {
        question: "Can I find a Chemistry tutor for Class 12?",
        answer:
          "Search Chemistry tutors and review their listed subjects and experience. Contact a tutor to confirm your board, Class 12 syllabus, topics, and lesson availability.",
      },
      {
        question: "Are Chemistry lessons available online?",
        answer:
          "Some ChalkUp teachers list online teaching. Use the Online option in the tutor directory and confirm the lesson format with the teacher.",
      },
    ],
    related: ["mathematics", "physics", "biology"],
    curated: true,
  },
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "biology",
    name: "Biology",
    subjectNames: ["Biology"],
    title: "Biology Tutors Online and Near You",
    description:
      "Explore Biology teachers and private tutors on ChalkUp. Compare listed subjects, experience, teaching mode, location, and fees.",
    heading: "Find a Biology Tutor Online or Near You",
    introduction:
      "Find Biology teachers and tutors whose profiles list the subjects and teaching formats you need. Discuss your course level, study goals, and preferred lesson approach directly with a prospective tutor.",
    learningTopics: [
      "Build a clear understanding of biological concepts and terminology.",
      "Review topics such as cells, organisms, and human biology based on your course.",
      "Practise explaining processes and preparing for assessments with tutor guidance.",
    ],
    tutorTypes: [
      "Online Biology tutors for lessons from anywhere in India.",
      "In-person teachers in locations covered by their profiles.",
      "Private tutors who can discuss your course level and study plan.",
    ],
    faqs: [
      {
        question: "Can I find an online Biology tutor?",
        answer:
          "Use the Online filter in ChalkUp’s teacher directory to explore profiles that list online teaching. Contact a tutor to discuss your course and schedule.",
      },
      {
        question: "How do I choose a Biology teacher?",
        answer:
          "Compare the subjects, experience, teaching mode, location, and fees listed on profiles. Ask the teacher whether they can support your specific course and learning goals.",
      },
    ],
    related: ["chemistry", "physics", "mathematics"],
    curated: true,
  },
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "english",
    name: "English",
    subjectNames: ["English"],
    title: "English Teachers Online and Near You",
    description:
      "Find English teachers and tutors online or locally. Compare ChalkUp profiles by teaching format, location, experience, and listed fees.",
    heading: "Find an English Teacher Online or Near You",
    introduction:
      "Explore English teachers on ChalkUp for support with school subjects, reading, writing, grammar, or communication goals. Review each profile and discuss the type of English lessons you are looking for.",
    learningTopics: [
      "Practise reading comprehension, vocabulary, and written expression.",
      "Work on grammar and clear communication at a pace that suits your goals.",
      "Discuss school English or everyday language practice with a tutor.",
    ],
    tutorTypes: [
      "Online English teachers for remote lessons.",
      "Local English tutors offering in-person teaching where available.",
      "Private tutors who can discuss academic or communication goals.",
    ],
    faqs: [
      {
        question: "Can I find an English-speaking teacher online?",
        answer:
          "Explore English and English-speaking teacher profiles, then use the Online filter to find educators who list remote lessons. Confirm your goals and schedule with the teacher.",
      },
      {
        question: "Can an English tutor help with speaking practice?",
        answer:
          "Discuss your speaking goals with prospective teachers and check whether their profile lists relevant English or communication skills.",
      },
    ],
    related: ["english-speaking", "computer-science", "mathematics"],
    curated: true,
  },
  {
    categorySlug: "academic-learning",
    categoryName: "Academic Learning",
    skillSlug: "computer-science",
    name: "Computer Science",
    subjectNames: ["Computer Science"],
    title: "Computer Science Tutors Online and Near You",
    description:
      "Compare Computer Science tutors on ChalkUp. Explore actual teacher profiles by listed skills, experience, location, teaching mode, and fees.",
    heading: "Find a Computer Science Tutor",
    introduction:
      "Browse Computer Science teachers and tutors on ChalkUp. Compare the topics and teaching formats listed on their profiles, then discuss your current experience and the concepts or projects you want to learn.",
    learningTopics: [
      "Explore computing concepts and programming fundamentals at your level.",
      "Practise breaking problems into steps and reasoning about possible solutions.",
      "Discuss coursework, projects, and relevant programming languages with a tutor.",
    ],
    tutorTypes: [
      "Online Computer Science tutors for remote lessons.",
      "In-person teachers where a profile lists local availability.",
      "Private tutors who can discuss coursework or programming goals.",
    ],
    faqs: [
      {
        question: "Can I find a Computer Science tutor online?",
        answer:
          "Use the Online filter to view teacher profiles that list online lessons. Review their listed skills and confirm the programming topics you want to study.",
      },
      {
        question: "Can a tutor help me learn programming?",
        answer:
          "Some instructors list programming skills on their profiles. Compare those skills with your goals and discuss the language and level directly with the tutor.",
      },
    ],
    related: ["python", "java", "cpp"],
    curated: true,
  },
  {
    categorySlug: "professional-digital-skills",
    categoryName: "Professional and Digital Skills",
    skillSlug: "python",
    name: "Python",
    subjectNames: ["Python", "Python Programming"],
    title: "Python Tutors Online and Near You",
    description:
      "Find Python tutors online or in person. Compare teacher profiles by programming skills, experience, location, teaching format, and listed fees.",
    heading: "Find a Python Tutor Online or Near You",
    introduction:
      "Explore Python teachers and tutors on ChalkUp. Check which programming skills and teaching formats they list, then discuss your experience, goals, and the kind of practice you want.",
    learningTopics: [
      "Get started with Python syntax, data types, and program flow.",
      "Practise writing small programs and debugging common errors.",
      "Explore libraries or project work that fit your current learning goals.",
    ],
    tutorTypes: [
      "Online Python tutors for remote coding lessons.",
      "Local programming teachers offering in-person sessions where listed.",
      "Private tutors who can discuss beginner or continuing-learning goals.",
    ],
    faqs: [
      {
        question: "Can I find a Python tutor online in India?",
        answer:
          "Yes. Browse Python teacher profiles and select Online in the directory. Check each profile and contact the teacher to discuss your level and schedule.",
      },
      {
        question: "Do I need programming experience before learning Python?",
        answer:
          "Requirements vary by teacher and lesson. Tell a prospective tutor your current experience and ask whether their teaching approach suits your starting level.",
      },
    ],
    related: ["computer-science", "java", "cpp"],
    curated: true,
  },
  {
    categorySlug: "professional-digital-skills",
    categoryName: "Professional and Digital Skills",
    skillSlug: "java",
    name: "Java",
    subjectNames: ["Java", "Java Programming"],
    title: "Java Programming Teachers Online and Near You",
    description:
      "Find Java programming teachers and tutors on ChalkUp. Compare listed skills, teaching formats, locations, experience, and fees.",
    heading: "Find a Java Programming Teacher",
    introduction:
      "Explore tutors who list Java or Java programming among their subjects. Review their profile details and discuss your coding experience, learning objectives, and preferred lesson format.",
    learningTopics: [
      "Learn Java syntax, program structure, and core language concepts.",
      "Practise object-oriented programming and solving coding exercises.",
      "Discuss coursework or small projects that match your current level.",
    ],
    tutorTypes: [
      "Online Java tutors for guided remote coding practice.",
      "In-person programming teachers where local lessons are listed.",
      "Private tutors who can discuss beginner or ongoing Java study.",
    ],
    faqs: [
      {
        question: "Can I find a Java programming teacher online?",
        answer:
          "Browse Java tutor profiles and use the Online filter to find teachers listing remote lessons. Confirm the topics and schedule directly with a teacher.",
      },
      {
        question: "Will a Java tutor help with my course or project?",
        answer:
          "Instructors describe their skills on their profiles. Share your course or project goals with a prospective tutor to check whether they can support them.",
      },
    ],
    related: ["computer-science", "python", "cpp"],
    curated: true,
  },
  {
    categorySlug: "professional-digital-skills",
    categoryName: "Professional and Digital Skills",
    skillSlug: "cpp",
    name: "C++",
    subjectNames: ["C++", "C++ Programming"],
    title: "C++ Tutors Online and Near You",
    description:
      "Explore C++ programming tutors on ChalkUp. Compare actual profiles by listed skills, teaching mode, location, experience, and fees.",
    heading: "Find a C++ Programming Tutor",
    introduction:
      "Browse teachers who list C++ or C++ programming on ChalkUp. Compare profile details and discuss your current coding level, study goals, and the type of practice you need.",
    learningTopics: [
      "Work with C++ syntax, types, functions, and program structure.",
      "Practise object-oriented concepts and problem-solving techniques.",
      "Discuss data structures, coursework, or coding exercises with a tutor.",
    ],
    tutorTypes: [
      "Online C++ tutors for remote coding lessons.",
      "In-person programming teachers in areas covered by their profiles.",
      "Private tutors who can discuss coursework or programming practice.",
    ],
    faqs: [
      {
        question: "Can I find an online C++ tutor?",
        answer:
          "Use the Online filter in the tutor directory to explore teachers listing online instruction. Check the profile and discuss your C++ goals with the tutor.",
      },
      {
        question: "Can a C++ teacher help with data structures?",
        answer:
          "Some teacher profiles list data structures or related programming skills. Review the profile and confirm the specific topics with the teacher.",
      },
    ],
    related: ["computer-science", "python", "java"],
    curated: true,
  },
  {
    categorySlug: "music-performing-arts",
    categoryName: "Music and Performing Arts",
    skillSlug: "guitar",
    name: "Guitar",
    subjectNames: ["Guitar"],
    title: "Guitar Teachers Online and Near You",
    description:
      "Find guitar teachers and tutors on ChalkUp. Explore actual profiles by location, teaching format, experience, and listed fees.",
    heading: "Find a Guitar Teacher Online or Near You",
    introduction:
      "Explore guitar teachers and compare the lesson formats, experience, and locations they list. Discuss your playing experience, musical interests, and practice goals with a prospective instructor.",
    learningTopics: [
      "Build familiarity with guitar setup, basic technique, and regular practice.",
      "Work on chords, rhythm, or songs based on your current experience.",
      "Discuss a practice plan and musical goals with your guitar teacher.",
    ],
    tutorTypes: [
      "Online guitar teachers offering remote lessons where listed.",
      "Local instructors who offer in-person guitar sessions.",
      "Private teachers who can discuss your experience and preferred style.",
    ],
    faqs: [
      {
        question: "Can I find a guitar teacher near me?",
        answer:
          "Search guitar profiles by city and select in-person teaching. Review the service area and confirm lesson location and availability with the teacher.",
      },
      {
        question: "Are online guitar lessons available?",
        answer:
          "Some teachers may list online lessons. Check the teaching mode on each profile and discuss whether the format works for your instrument and goals.",
      },
    ],
    related: ["music"],
    curated: true,
  },
  {
    categorySlug: "languages-communication",
    categoryName: "Languages and Communication",
    skillSlug: "english-speaking",
    name: "English Speaking",
    subjectNames: ["English Speaking", "Spoken English", "English Conversation"],
    title: "English Speaking Teachers Online and Near You",
    description:
      "Explore English speaking teachers on ChalkUp. Compare actual profiles by teaching mode, location, listed experience, and fees.",
    heading: "Find an English Speaking Teacher",
    introduction:
      "Browse teachers who list spoken English, English speaking, or conversation skills. Review their profile and discuss your confidence, fluency, and communication goals before arranging lessons.",
    learningTopics: [
      "Practise everyday conversation and expressing ideas clearly.",
      "Build vocabulary and listening confidence through guided practice.",
      "Discuss pronunciation and speaking goals with a prospective teacher.",
    ],
    tutorTypes: [
      "Online English conversation teachers for remote practice.",
      "Local English speaking tutors offering in-person lessons where available.",
      "Private tutors who can discuss your communication goals.",
    ],
    faqs: [
      {
        question: "Can I learn spoken English online?",
        answer:
          "Browse English-speaking profiles and select Online in the tutor directory. Contact a teacher to discuss lesson activities and your preferred schedule.",
      },
      {
        question: "How do I choose an English speaking tutor?",
        answer:
          "Compare the skills and teaching mode listed on each profile. Explain your goals, such as conversation practice or confidence, and confirm the tutor can support them.",
      },
    ],
    related: ["english", "computer-science", "guitar"],
    curated: true,
  },
  {
    categorySlug: "music-performing-arts",
    categoryName: "Music and Performing Arts",
    skillSlug: "music",
    name: "Music",
    subjectNames: ["Music"],
    title: "Music Teachers Online and Near You",
    description:
      "Explore music teachers on ChalkUp. Compare listed subjects, experience, teaching formats, locations, and fees.",
    heading: "Find a Music Teacher Online or Near You",
    introduction:
      "Explore music teachers on ChalkUp and review the subjects and teaching formats listed on their profiles. Discuss your instrument, musical interests, experience, and lesson goals with an instructor.",
    learningTopics: [
      "Explore musical foundations and practice approaches suited to your goals.",
      "Discuss rhythm, listening, or music theory with a prospective teacher.",
      "Find an instructor whose listed skills match your instrument or interests.",
    ],
    tutorTypes: [
      "Online music teachers for remote instruction where listed.",
      "Local music instructors who offer in-person lessons.",
      "Private teachers whose profile lists your instrument or area of interest.",
    ],
    faqs: [
      {
        question: "Can I find a music teacher near me?",
        answer:
          "Search teacher profiles by city and select in-person teaching. Check each instructor’s profile for location and service-area details.",
      },
      {
        question: "Can I learn music online?",
        answer:
          "Some instructors list online lessons. Review their teaching mode and discuss whether the format is suitable for the instrument or skill you want to learn.",
      },
    ],
    related: ["guitar"],
    curated: true,
  },
];

export const SUBJECT_LANDINGS = curatedSubjectLandings;

export function normalizeSubjectName(name: string): string {
  return name.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

export function getSubjectLandingConfig(
  categorySlug: string,
  skillSlug: string
): SubjectLandingConfig | undefined {
  return curatedSubjectLandings.find(
    (landing) =>
      landing.categorySlug === categorySlug && landing.skillSlug === skillSlug
  );
}

export function getSubjectLandingHref(subjectName: string): string | undefined {
  const normalized = normalizeSubjectName(subjectName);
  const landing = curatedSubjectLandings.find((candidate) =>
    candidate.subjectNames.some((name) => normalizeSubjectName(name) === normalized)
  );
  return landing
    ? `/learn/${landing.categorySlug}/${landing.skillSlug}`
    : undefined;
}

export function getRelatedSubjectLandings(
  landing: SubjectLandingConfig
): SubjectLandingConfig[] {
  return landing.related
    .map((skillSlug) =>
      curatedSubjectLandings.find((candidate) => candidate.skillSlug === skillSlug)
    )
    .filter((candidate): candidate is SubjectLandingConfig => Boolean(candidate));
}

export function createCatalogSubjectLanding(
  category: LearningCategory,
  skill: LearningSkill
): SubjectLandingConfig {
  return {
    categorySlug: category.slug,
    categoryName: category.name,
    skillSlug: skill.slug,
    name: skill.name,
    subjectNames: [skill.name],
    title: `Find ${skill.name} Tutors Online and Near You`,
    description:
      `Explore ChalkUp teacher profiles for ${skill.name}. Compare listed skills, teaching formats, locations, and fees, then discuss your learning goals with an instructor.`,
    heading: `Find a ${skill.name} Tutor or Teacher`,
    introduction:
      `Explore teacher profiles that list ${skill.name}. Compare the information each instructor shares and contact a teacher to discuss your experience, goals, and preferred lesson format.`,
    learningTopics: [
      `Discuss your current level and goals for learning ${skill.name}.`,
      `Explore practice and lesson topics that match your interests.`,
      `Agree a learning plan and teaching format directly with an instructor.`,
    ],
    tutorTypes: [
      `Online ${skill.name} teachers whose profiles list remote instruction.`,
      `In-person ${skill.name} tutors where local lessons are listed.`,
      `Private instructors who can discuss your learning goals.`,
    ],
    faqs: [
      {
        question: `Can I find an online ${skill.name} tutor?`,
        answer:
          `Use the Online filter in the directory and review profiles that list online teaching. Contact a teacher to discuss your goals and schedule.`,
      },
      {
        question: `How do I choose a ${skill.name} teacher?`,
        answer:
          `Compare the skills, experience, teaching format, location, and fees on each profile. Confirm the instructor can support your learning goals before arranging lessons.`,
      },
    ],
    related: category.skills
      .filter((candidate) => candidate.slug !== skill.slug)
      .slice(0, 3)
      .map((candidate) => candidate.slug),
    curated: false,
  };
}
