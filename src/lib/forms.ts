import { gigTypes, orgTypes } from "@/content/gigs";

/**
 * Where every form posts: src/app/api/forms/route.ts, which saves to the shared
 * Neon database (the admin portal's inbox) and sends the emails.
 */
export const FORM_ACTION = "/api/forms";

export type Field = {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "url" | "number" | "date" | "textarea" | "select" | "checkbox" | "file";
  required?: boolean;
  hint?: string;
  options?: string[];
  placeholder?: string;
  /** File types a file field takes, as in the input's accept attribute. */
  accept?: string;
  /** Lower bound for a number field. */
  min?: number;
  /** Earliest date allowed, counted from the day the form is opened. */
  minDaysAhead?: number;
  /** Turns the "%s" in a checkbox label into a link. */
  link?: { text: string; href: string };
};

export type FormSpec = {
  /** Form name, as /api/forms knows it. */
  name: string;
  fields: Field[];
  submit: string;
  /** The reassuring line beside the submit button. */
  note: string;
  /** Replaces the form once it has been sent. */
  done: { title: string; body: string };
};

/** The countries the site can draw a flag for, then a catch-all. */
const countries = ["India", "United Arab Emirates", "United Kingdom", "Singapore", "Malaysia", "Australia", "Kazakhstan", "Saudi Arabia", "United States", "Somewhere else"];

const conduct: Field = {
  name: "conduct",
  label: "I have read the %s and will run it by them.",
  type: "checkbox",
  required: true,
  link: { text: "code of conduct", href: "/code-of-conduct" },
};

export const chapterForm: FormSpec = {
  name: "chapter-application",
  submit: "Send application",
  note: "No cost, no deadline. We reply to everyone.",
  done: {
    title: "Application received",
    body: "Thank you. We read every one and reply within about a week, usually sooner. While you wait, join the Discord and say hello: that's where your first members will come from.",
  },
  fields: [
    { name: "name", label: "Your name", type: "text", required: true, placeholder: "Priya Nair" },
    { name: "email", label: "Email", type: "email", required: true, placeholder: "you@example.com" },
    {
      name: "phone",
      label: "Phone or WhatsApp",
      type: "tel",
      required: true,
      hint: "So we can reach you quickly about your chapter.",
    },
    {
      name: "city",
      label: "City",
      type: "text",
      required: true,
      placeholder: "London",
      // The apply page names the cities looking for leads (from the admin's chapters).
      hint: "Anywhere you want to start one.",
    },
    { name: "country", label: "Country", type: "select", required: true, options: countries },
    {
      name: "campus",
      label: "Campus",
      type: "text",
      required: false,
      placeholder: "IIT Madras",
      hint: "Only for a campus chapter: your university or college. Leave empty for a city chapter.",
    },
    {
      name: "background",
      label: "What you do",
      type: "text",
      required: true,
      placeholder: "Final year CS student, IIT Madras",
      hint: "Student, researcher, engineer, teacher: whatever fits.",
    },
    {
      name: "coleads",
      label: "Who is with you",
      type: "textarea",
      placeholder: "Aisha, events lead at the coding club. Rahul, physics PhD. Still looking for a third.",
      hint: "Chapters run best with three people. Names and roles if you have them, or tell us you're looking.",
    },
    {
      name: "plan",
      label: "Why your city or campus, and what you would run first",
      type: "textarea",
      required: true,
      placeholder: "There's no quantum community here yet. I'd start with a monthly intro meetup at our campus.",
      hint: "A meetup, a study circle, a campus workshop. Small and specific beats ambitious and vague.",
    },
    { name: "links", label: "A link to you", type: "text", placeholder: "LinkedIn, X or Instagram" },
    {
      name: "headshot",
      label: "A photo of you",
      type: "file",
      required: true,
      accept: "image/*",
      hint: "A clear, recent photo of your face, so the team knows who they're talking to.",
    },
    {
      name: "photo",
      label: "If I lead a chapter, QuantumX can show my name, photo and role on this site.",
      type: "checkbox",
    },
    { ...conduct, label: "I have read the %s and will run my chapter by it." },
  ],
};

export const volunteerForm: FormSpec = {
  name: "volunteer",
  submit: "Join the crew",
  note: "No experience needed. We reply to everyone.",
  done: {
    title: "You're on the list",
    body: "Thank you. We'll reach out before the next event near you. Join the Discord in the meantime: that's where the crew plans each event.",
  },
  fields: [
    { name: "name", label: "Your name", type: "text", required: true, placeholder: "Priya Nair" },
    { name: "email", label: "Email", type: "email", required: true, placeholder: "you@example.com" },
    {
      name: "phone",
      label: "Phone or WhatsApp",
      type: "tel",
      required: true,
      hint: "So the event lead can reach you on the day.",
    },
    { name: "city", label: "City", type: "text", required: true, placeholder: "Bengaluru" },
    { name: "country", label: "Country", type: "select", required: true, options: countries },
    {
      name: "background",
      label: "What you do",
      type: "text",
      required: true,
      placeholder: "Second year physics student, Christ University",
      hint: "Student, researcher, engineer, designer: whatever fits.",
    },
    {
      name: "availability",
      label: "How often you can help",
      type: "select",
      required: true,
      options: [
        "Every event near me",
        "Once or twice a month",
        "Every couple of months",
        "A few times a year",
        "Whenever I can",
      ],
    },
    {
      name: "why",
      label: "Why you want to help",
      type: "textarea",
      required: true,
      placeholder: "I helped run our college tech fest and want to meet more people into quantum.",
      hint: "Please don't use AI. Be yourself: a line or two in your own words is plenty. Tell us if you've helped run events before.",
    },
    { name: "links", label: "A link to you", type: "text", placeholder: "LinkedIn, GitHub or Instagram" },
    {
      name: "headshot",
      label: "A photo of you",
      type: "file",
      required: true,
      accept: "image/*",
      hint: "A clear, recent photo of your face, so the event lead knows who to look for.",
    },
    {
      name: "photo",
      label: "If I join the crew, QuantumX can show my name, photo and role on this site.",
      type: "checkbox",
    },
    { ...conduct, label: "I have read the %s and will follow it at events." },
  ],
};

export const gigForm: FormSpec = {
  name: "gig",
  submit: "Send the role",
  note: "Free to post. We check every listing before it goes up.",
  done: {
    title: "Role received",
    body: "Thank you. We check every listing and put it on the board within a few days, then let you know. Join the Discord to tell the community about it too.",
  },
  fields: [
    { name: "role", label: "Role", type: "text", required: true, placeholder: "Quantum Software Engineer" },
    { name: "company", label: "Company or lab", type: "text", required: true, placeholder: "IBM Research" },
    { name: "orgType", label: "Organisation type", type: "select", required: true, options: [...orgTypes] },
    { name: "location", label: "Location", type: "text", required: true, placeholder: "Bengaluru, India" },
    { name: "setup", label: "Where the work happens", type: "select", required: true, options: ["On-site", "Hybrid", "Remote"] },
    { name: "type", label: "Type", type: "select", required: true, options: [...gigTypes] },
    {
      name: "url",
      label: "Link to the listing",
      type: "url",
      required: true,
      placeholder: "https://...",
      hint: "Your own careers page or job post. That's where people apply.",
    },
    { name: "closes", label: "Closing date", type: "date", hint: "Leave it empty if it's open until filled." },
    {
      name: "about",
      label: "Anything we should know",
      type: "textarea",
      placeholder: "Open to final year students. No visa sponsorship.",
      hint: "Who it suits, whether students can apply, visa sponsorship. Optional.",
    },
    { name: "contact", label: "Your name", type: "text", required: true, placeholder: "Priya Nair" },
    { name: "email", label: "Your email", type: "email", required: true, placeholder: "you@company.com", hint: "We use it only to confirm the listing." },
  ],
};

export const speakerForm: FormSpec = {
  name: "speaker",
  submit: "Apply to speak",
  note: "Online or at any chapter. We reply to everyone.",
  done: {
    title: "Thanks, we've got it",
    body: "We'll be in touch when there's a session that fits, usually within a couple of weeks. Join the Discord in the meantime: that's where chapters look for speakers.",
  },
  fields: [
    { name: "name", label: "Your name", type: "text", required: true, placeholder: "Priya Nair" },
    { name: "email", label: "Email", type: "email", required: true, placeholder: "you@example.com" },
    { name: "phone", label: "Phone or WhatsApp", type: "tel" },
    {
      name: "social",
      label: "LinkedIn or X",
      type: "text",
      required: true,
      placeholder: "linkedin.com/in/... or @handle",
    },
    { name: "workplace", label: "Where you work", type: "text", required: true, placeholder: "IBM Research" },
    { name: "jobTitle", label: "Your title", type: "text", required: true, placeholder: "Quantum Software Engineer" },
  ],
};

/** How far ahead an event has to be for us to have time to ship swag and budget food. */
export const LEAD_DAYS = 45;

export const eventForm: FormSpec = {
  name: "event-support",
  submit: "Send request",
  note: `Ask at least ${LEAD_DAYS} days before the event. We reply within a week.`,
  done: {
    title: "Request received",
    body: "Thank you. We'll come back within a week with what we can cover, and questions if we have any. Join the Discord in the meantime: we can put your event in front of everyone nearby.",
  },
  fields: [
    { name: "organiser", label: "Your name", type: "text", required: true, placeholder: "Priya Nair" },
    { name: "email", label: "Email", type: "email", required: true, placeholder: "you@example.com" },
    {
      name: "phone",
      label: "Phone or WhatsApp",
      type: "tel",
      hint: "So we can reach you while the event is being set up.",
    },
    {
      name: "org",
      label: "Who is running it",
      type: "text",
      required: true,
      placeholder: "Quantum Computing Club, IIT Madras",
      hint: "A university club, a lab, a company or an informal group. Say so if it's just you.",
    },
    {
      name: "organiserLinks",
      label: "A link to you or your group",
      type: "url",
      placeholder: "https://linkedin.com/in/...",
    },
    { name: "title", label: "Event name", type: "text", required: true, placeholder: "Qiskit Fall Fest Kochi" },
    {
      name: "format",
      label: "Format",
      type: "select",
      required: true,
      options: ["Meetup", "Workshop", "Hackathon", "Talk or panel", "Conference", "Study circle or course", "Something else"],
    },
    {
      name: "date",
      label: "Date",
      type: "date",
      required: true,
      minDaysAhead: LEAD_DAYS,
      hint: `At least ${LEAD_DAYS} days out, so swag reaches you and we can budget the food.`,
    },
    { name: "city", label: "City", type: "text", required: true, placeholder: "Kochi" },
    { name: "country", label: "Country", type: "select", required: true, options: countries },
    {
      name: "venue",
      label: "Venue",
      type: "textarea",
      required: true,
      placeholder: "Central Lecture Theatre, IIT Madras, Chennai 600036",
      hint: "Name and address. If it's online, name the platform instead.",
    },
    {
      name: "attendees",
      label: "Expected attendance",
      type: "number",
      required: true,
      min: 1,
      placeholder: "80",
      hint: "Your honest estimate, not the seat count.",
    },
    {
      name: "registration",
      label: "Registration link",
      type: "url",
      required: true,
      placeholder: "https://luma.com/...",
      hint: "Luma, Eventbrite, a form: anything people sign up on. A draft page is fine.",
    },
    {
      name: "about",
      label: "What the event is, and who it's for",
      type: "textarea",
      required: true,
      placeholder: "A half-day Qiskit workshop for undergrads, with two talks and a hands-on session.",
      hint: "The agenda, the speakers you have lined up, and who you expect in the room.",
    },
    {
      name: "support",
      label: "What you need from us",
      type: "select",
      required: true,
      options: ["Swag", "Food and drinks", "Both"],
    },
    {
      name: "needs",
      label: "What that looks like",
      type: "textarea",
      required: true,
      placeholder: "Lunch for 80 at about ₹250 a head, and 60 tees (mostly M and L).",
      hint: "Headcount for food, rough numbers and tee sizes for swag, and a quote or a per-head cost if you have one.",
    },
    {
      name: "branding",
      label: "QuantumX goes on the event page and the slides as a supporter, and I'll send photos and a headcount afterwards.",
      type: "checkbox",
      required: true,
    },
    { ...conduct, label: "I have read the %s and will run the event by it." },
  ],
};
