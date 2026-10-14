// CONTENT PENDING APPROVAL
// Safe for client consumption

export interface StyleDetail {
  key: string;
  name: string;
  description: string;
  effectiveness: "more" | "less";
}

export const STYLE_DESCRIPTIONS: Record<string, string> = {
  Deserter:
    "Uninvolved and passive. Avoids responsibility and commitment, and does little to help the team or the work move forward.",
  Missionary:
    "Puts harmony and being liked ahead of results. Avoids conflict even when the work suffers.",
  Autocrat:
    "Puts the task first and pushes it through. Gives orders, expects obedience, and pays little attention to people's views.",
  Compromiser:
    "Sees the need for both task and people, but cannot decide between them. Tries to please everyone, so decisions tend to be weak.",
  Bureaucrat:
    "Works by rules, systems and procedures. Conscientious and fair, and maintains control through process.",
  Developer:
    "Trusts people and invests in them. Builds capability and gets results by developing the team.",
  "Benevolent Autocrat":
    "Knows what is needed and gets it done, firmly but without creating resentment.",
  Executive:
    "Sets high standards for both task and people. Treats people as individuals and gets results through teamwork.",
};

export const MORE_EFFECTIVE_STYLES = [
  "Bureaucrat",
  "Developer",
  "Benevolent Autocrat",
  "Executive",
] as const;

export const LESS_EFFECTIVE_STYLES = [
  "Deserter",
  "Missionary",
  "Autocrat",
  "Compromiser",
] as const;

export const ALL_STYLES = [
  "Deserter",
  "Missionary",
  "Autocrat",
  "Compromiser",
  "Bureaucrat",
  "Developer",
  "Benevolent Autocrat",
  "Executive",
] as const;
