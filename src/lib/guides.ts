export interface LearningGuide {
  slug: string;
  title: string;
  description: string;
  updatedAt: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    checklist?: string[];
  }>;
}

export const LEARNING_GUIDES: LearningGuide[] = [
  {
    slug: "how-to-choose-a-tutor",
    title: "How to choose a tutor for your learning goals",
    description:
      "A practical checklist for comparing tutor profiles, teaching formats, availability, and rates before starting lessons.",
    updatedAt: "2026-03-20",
    sections: [
      {
        heading: "Start with a specific outcome",
        paragraphs: [
          "Write down what you want to be able to do after a few lessons. A concrete goal such as solving a set of algebra problems, preparing for an interview, or building a small application helps you and an instructor agree on a useful plan.",
          "Include your current level, deadline if you have one, and topics you find difficult. You can post a learning requirement on ChalkUp to describe these details to instructors.",
        ],
        checklist: [
          "Name the subject or skill and the level you are starting from.",
          "Describe the result you want and any important timing constraints.",
          "Decide whether you prefer online lessons, in-person lessons, or either.",
        ],
      },
      {
        heading: "Compare how instructors teach",
        paragraphs: [
          "Look beyond a headline. Read the instructor’s introduction, qualifications, experience, languages, availability, teaching format, and listed rate. Choose someone whose approach and schedule fit the way you learn.",
          "Ask how a first lesson is structured, what preparation is useful, and how progress will be reviewed. A clear answer helps set expectations before you commit.",
        ],
      },
      {
        heading: "Agree on practical details",
        paragraphs: [
          "Confirm the lesson length, location or meeting method, cancellation expectations, rate unit, and payment arrangements directly with the instructor. Keep personal contact information private until you are comfortable sharing it.",
        ],
      },
    ],
  },
  {
    slug: "prepare-for-your-first-online-lesson",
    title: "How to prepare for your first online lesson",
    description:
      "Simple steps to help learners and instructors make an online tutoring session focused and productive.",
    updatedAt: "2026-03-20",
    sections: [
      {
        heading: "Share context in advance",
        paragraphs: [
          "Send the instructor a short note describing your goal, current level, and the topic you want to work on. If you have an assignment or example problem, share only material you are allowed to distribute.",
        ],
        checklist: [
          "Write down one main goal for the session.",
          "Gather relevant notes, questions, or practice material.",
          "Tell the instructor what you have already tried.",
        ],
      },
      {
        heading: "Check your setup",
        paragraphs: [
          "Choose a quiet place, test your audio and internet connection, and keep a notebook or digital document ready. If screen sharing or a digital whiteboard will help, agree on the tool before the session.",
        ],
      },
      {
        heading: "Finish with next steps",
        paragraphs: [
          "Reserve a few minutes to summarize what you learned, clarify remaining questions, and agree on a manageable practice task. A brief recap gives both learner and instructor a shared plan for the next meeting.",
        ],
      },
    ],
  },
];

export function getLearningGuide(slug: string): LearningGuide | undefined {
  return LEARNING_GUIDES.find((guide) => guide.slug === slug);
}
