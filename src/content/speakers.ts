export type Speaker = {
  name: string;
  title: string;
  /** Photo lives at /images/speakers/<slug>.webp. */
  slug: string;
};

/** People who have spoken at QuantumX events, workshops and community sessions. */
export const speakers: Speaker[] = [
  { name: "Anders Indset", title: "Founder & Chairman, tomorrowmensch AG", slug: "anders-indset" },
  { name: "Fida AbdulRasheed", title: "Quantum Computing & AI Practitioner", slug: "fida-abdulrasheed" },
  { name: "Dr. Subarna Roy", title: "Chief Data Scientist & Quantum Ambassador, IBM", slug: "subarna-roy" },
  { name: "Shaik Aleem Ur Rehaman", title: "Principal Design Engineer, Microsoft", slug: "shaik-aleem-ur-rehaman" },
  { name: "Vandna Chaturvedi", title: "C-DAC India", slug: "vandna-chaturvedi" },
  { name: "Dr. Toji Thomas", title: "Technical Support Engineer, Thorlabs", slug: "toji-thomas" },
  { name: "Dr. Kameshwari AVS", title: "Assistant Professor, VIT Vellore", slug: "kameshwari-avs" },
  { name: "Dr. Manjunath R Kounte", title: "Dean-Academics, Professor & HOD, Electronics and Communication Engineering", slug: "manjunath-r-kounte" },
  { name: "Dr. Tabassum Ara", title: "Professor & Head, AI & ML, HKBK College of Engineering", slug: "tabassum-ara" },
  { name: "Zachary Pederson", title: "Management Team, Girls in Quantum", slug: "zachary-pederson" },
  { name: "Vyahriti Vootla", title: "Research, Girls in Quantum", slug: "vyahriti-vootla" },
  { name: "Ishita Anand", title: "Project and Team Management, Girls in Quantum", slug: "ishita-anand" },
  { name: "Astha", title: "Content and Design, Girls in Quantum", slug: "astha" },
  { name: "Dhruv Sachdeva", title: "Quantum Content Lead, tomorrowmensch & IBM Qiskit Advocate", slug: "dhruv-sachdeva" },
  { name: "Shafi Shoukath", title: "Founder, WOI.eco", slug: "shafi-shoukath" },
  { name: "Amar Dixit", title: "CEO, WOI India", slug: "amar-dixit" },
  { name: "Akash Deb", title: "Founder & CEO, Elato AI", slug: "akash-deb" },
  { name: "Akshat Agarwal", title: "Founder, Arrayah Australia", slug: "akshat-agarwal" },
  { name: "Raul John Aju", title: "CEO, ThinkCraft.learn", slug: "raul-john-aju" },
  { name: "Ajmal Ibn Mohammed Althaf", title: "Head of Growth & Scientific Lead, QuantumX Foundation", slug: "ajmal" },
  { name: "Muhammed Ameen Sulaiman", title: "Head of Operations, QuantumX Foundation", slug: "ameen" },
  { name: "Abdul Samad", title: "Head of Ventures, QuantumX Foundation", slug: "abdul-samad" },
  { name: "Shreyansu Panda", title: "Research Engineer, QuantumX Foundation", slug: "shreyansu-panda" },
];
