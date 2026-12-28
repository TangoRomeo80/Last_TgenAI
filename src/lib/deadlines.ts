export const STANDARD_DEADLINE_LABELS = [
  "Paper Submission Opens",
  "Full Paper Deadline",
  "Notification of Acceptance",
  "Camera-Ready & Registration",
] as const;

export type DeadlineLabel = (typeof STANDARD_DEADLINE_LABELS)[number];
