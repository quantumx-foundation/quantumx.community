export const areas = [
  "Foundations",
  "Algorithms",
  "Hardware and error correction",
  "Quantum machine learning",
  "Cryptography",
  "Tools and SDKs",
] as const;

export const resourceTypes = ["Course", "Book", "Paper", "Tool", "Video", "Workshop recording"] as const;

export type Area = (typeof areas)[number];
export type ResourceType = (typeof resourceTypes)[number];

export type Resource = {
  title: string;
  /** Authors or publisher. */
  by: string;
  url: string;
  area: Area;
  type: ResourceType;
  /** One line on why it's worth your time. */
  note: string;
  level: "Beginner" | "Intermediate" | "Advanced";
};

/** The resource library at /resources is managed in the admin portal (Website, Resources). */
