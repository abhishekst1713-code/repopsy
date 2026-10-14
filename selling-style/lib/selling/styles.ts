// My Selling Style — style names, descriptions, traits and tips.
// Copied verbatim from the original api/_common.php selling_styles(). Display content, safe for the client.
export type SellingStyleKey = "AM" | "AD" | "ADV" | "SA";
export type SellingStyle = { name: string; short: string; cls: string; color: string; desc: string; traits: string[]; tips: string[] };

export const SELLING_STYLES: Record<SellingStyleKey, SellingStyle> = {
  "AM": {
    "name": "The Assertive Closer",
    "short": "Assertive",
    "cls": "am",
    "color": "#FF6B6B",
    "desc": "Bold, direct, and driven by results. You don't leave a meeting without attempting to close.",
    "traits": [
      "Bold Closer",
      "Results-Driven",
      "High Urgency"
    ],
    "tips": [
      "Practise active listening.",
      "Read subtle signals.",
      "Invest in discovery questions.",
      "Experiment with 'soft close' techniques.",
      "Develop patience for long cycles."
    ]
  },
  "AD": {
    "name": "The Adaptive Diplomat",
    "short": "Adaptive",
    "cls": "ad",
    "color": "#74B9FF",
    "desc": "You read rooms exceptionally well and adapt your approach to match the buyer's context.",
    "traits": [
      "Context Reader",
      "Politically Savvy",
      "Creative"
    ],
    "tips": [
      "Avoid over-adapting.",
      "Set personal boundaries.",
      "Build consensus.",
      "Strengthen closing instincts.",
      "Document your wins."
    ]
  },
  "ADV": {
    "name": "The Trusted Advisor",
    "short": "Advisory",
    "cls": "adv",
    "color": "#55EFC4",
    "desc": "Clients see you as a partner, not a vendor. You invest time diagnosing real needs.",
    "traits": [
      "Diagnostician",
      "Long-term Builder",
      "Expert Communicator"
    ],
    "tips": [
      "Set clear timelines.",
      "Create urgency.",
      "Balance discovery with decisiveness.",
      "Present confidently.",
      "Ask for referrals."
    ]
  },
  "SA": {
    "name": "The Sympathetic Partner",
    "short": "Sympathetic",
    "cls": "sa",
    "color": "#A29BFE",
    "desc": "You lead with genuine care. Your warmth and deep listening create loyal relationships.",
    "traits": [
      "Nurturer",
      "Patient Listener",
      "Empathy Leader"
    ],
    "tips": [
      "Transition to business naturally.",
      "Ask for the order decisively.",
      "Set internal deadlines.",
      "Develop a signature close.",
      "Uncover referrals proactively."
    ]
  }
};
