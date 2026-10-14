// Negotiation Style — 12 negotiating situations with options A–D.
// Copied verbatim from the original api/questions.php (generated, do not hand-edit).
import "server-only";

export type Situation = { id: number; title: string; text: string; options: Record<"A"|"B"|"C"|"D", string> };

export const NEGOTIATION_SITUATIONS: Situation[] = [
  {
    "id": 1,
    "title": "Negotiating Situation 1",
    "text": "A regular client has not paid recent invoices after a fire stopped production and caused financial difficulties.",
    "options": {
      "A": "Leave matters until the company has overcome its financial problems.",
      "B": "Say your company never negotiates on credit terms; payment must be made as agreed.",
      "C": "Agree to extended credit but charge a very high premium for delayed payment.",
      "D": "Schedule staged payments at a low premium covering the cost of delay."
    }
  },
  {
    "id": 2,
    "title": "Negotiating Situation 2",
    "text": "You almost completed a major contract. The buyer says if you reduce the price on this deal, they may switch all future business to you.",
    "options": {
      "A": "Speak to your Financial Director about a small discount.",
      "B": "Get the buyer to discuss the possible future business in more detail.",
      "C": "Offer an attractive discount to secure the present contract.",
      "D": "Stress that no discounts can be given under any circumstances."
    }
  },
  {
    "id": 3,
    "title": "Negotiating Situation 3",
    "text": "A client who always pays on time asks for an extra 30 days' credit; you estimate this concession costs 1.5%.",
    "options": {
      "A": "Extend credit but charge a 2% premium.",
      "B": "Explain that your terms of payment are non-negotiable.",
      "C": "Agree and charge a 1.5% premium.",
      "D": "Help them this time but charge a 1.7% premium."
    }
  },
  {
    "id": 4,
    "title": "Negotiating Situation 4",
    "text": "You are about to land a contract for six fork-lift trucks. As a final concession the buyer wants your company name painted on the trucks.",
    "options": {
      "A": "Agree and waive any charge in view of the size of the contract.",
      "B": "Say you must check with your Finance Director to see what to charge.",
      "C": "Do it but charge Rs. 250 for all six trucks.",
      "D": "Agree but advise there will be a Rs. 325 charge."
    }
  },
  {
    "id": 5,
    "title": "Negotiating Situation 5",
    "text": "You sold audio-visual equipment worth Rs. 1,50,000 to a local authority. They now want more but say two items supplied earlier were faulty (Rs. 2,500).",
    "options": {
      "A": "Issue a credit note for Rs. 2,500.",
      "B": "Arrange replacement equipment while the faulty pieces are repaired.",
      "C": "Delay any decision until your technical department has examined them.",
      "D": "Supply two new pieces immediately in exchange for the faulty items."
    }
  },
  {
    "id": 6,
    "title": "Negotiating Situation 6",
    "text": "You supply computer software to a company having problems implementing it. They ask if you can provide training.",
    "options": {
      "A": "Send training consultants to their branches, charging only a nominal fee for travel and subsistence.",
      "B": "Suggest they send staff on your open training course for the full fee.",
      "C": "Arrange for specialists to visit their branches at no charge.",
      "D": "Say on-site training is not usual but you will check if it is possible this time."
    }
  },
  {
    "id": 7,
    "title": "Negotiating Situation 7",
    "text": "Before approving a Rs. 150,000 contract the client presses for one final concession, preferring a cash discount.",
    "options": {
      "A": "Offer corporate hospitality worth Rs. 3,000.",
      "B": "Say you are not in a position to offer further concessions.",
      "C": "Offer a discount of 1%.",
      "D": "Offer free advertising worth Rs. 3,000."
    }
  },
  {
    "id": 8,
    "title": "Negotiating Situation 8",
    "text": "As CEO of a small airline your New York–London flight is overbooked in business class, but there is spare capacity in economy.",
    "options": {
      "A": "Apologise and ask business-class passengers to take economy seats, assuring free drinks.",
      "B": "Offer Rs. 5,000 cash to any business-class passenger prepared to travel economy.",
      "C": "Offer a free London–Paris business-class return ticket later to anyone who trades down.",
      "D": "Hope that some business-class passengers do not check in."
    }
  },
  {
    "id": 9,
    "title": "Negotiating Situation 9",
    "text": "A Managing Director of a new business won't start talking about your vending machines unless you guarantee a 5% discount.",
    "options": {
      "A": "Guarantee the 5% discount if he signs immediately.",
      "B": "Explain that there can be no discounts from the quoted price.",
      "C": "Offer a reduced discount of 2.5%.",
      "D": "Note his request and then outline all the benefits of your offer."
    }
  },
  {
    "id": 10,
    "title": "Negotiating Situation 10",
    "text": "You service kilns for cement manufacturers. Competitors are full for the next two months but you have spare capacity; a company urgently needs service.",
    "options": {
      "A": "Carry out the service straight away but charge a little more than your standard fee.",
      "B": "Carry out the service straight away at your standard fee.",
      "C": "Substantially increase your fee, using your strong position.",
      "D": "Decline to change your schedule but offer to carry out the service in about two months at standard fees."
    }
  },
  {
    "id": 11,
    "title": "Negotiating Situation 11",
    "text": "You have started an interior design business and a big builder offers a contract but only at 75% of your quoted rates.",
    "options": {
      "A": "Reject their offer outright.",
      "B": "Accept because the contract will help get your name known.",
      "C": "Demand your full rates for a first-class job.",
      "D": "Offer a small reduction if they guarantee at least one year's work."
    }
  },
  {
    "id": 12,
    "title": "Negotiating Situation 12",
    "text": "You need to replace your car and advertise it for sale. The guide price is Rs. 87,500 in its current condition.",
    "options": {
      "A": "Advertise the car without naming a price.",
      "B": "Advertise at Rs. 87,500 or nearest offer.",
      "C": "Advertise at Rs. 92,500.",
      "D": "Advertise at Rs. 87,500 firm (no offers)."
    }
  }
];
