// My Selling Style — 12 scenarios with options A–D.
// Copied verbatim from the original api/questions.php (generated, do not hand-edit).
import "server-only";

export type SellingOption = { l: "A" | "B" | "C" | "D"; t: string };
export type SellingQuestion = { text: string; opts: SellingOption[] };

export const SELLING_QUESTIONS: SellingQuestion[] = [
  {
    "text": "You are selling to a customer who gives your company about 50% of his business a year and one of your competitors the other 50%. Your contact agrees that he wants to do business with your company — but not right now. His budget is spent and he says there will be no funds available for another six months.",
    "opts": [
      {
        "l": "A",
        "t": "Fix a date for five months ahead for you to come and collect the order."
      },
      {
        "l": "B",
        "t": "Acknowledge the problem and discuss it thoroughly with him to see if there are any contingency funds available or whether there is anyone else in the organization who could authorize a budget increase or advance."
      },
      {
        "l": "C",
        "t": "Sympathize with him but point out that you cannot guarantee either quick delivery or the same price/specification in five months' time."
      },
      {
        "l": "D",
        "t": "Double check with him that this is the only barrier to getting the order and if he says yes, ask for an order now but dated six months ahead and not to be processed for six months."
      }
    ]
  },
  {
    "text": "Your client agrees in principle that he will purchase your company's products at the price quoted, but he is not quite sure that its performance will be all that is claimed. You have full authority to make any arrangement necessary to achieve market penetration but you have no existing clients in his particular industry.",
    "opts": [
      {
        "l": "A",
        "t": "Say that the best proof is to purchase it and see for himself. Give him a brief reassurance and then ask directly for the order."
      },
      {
        "l": "B",
        "t": "Give a money-back / no-obligation guarantee."
      },
      {
        "l": "C",
        "t": "Offer him a substantial free trial before giving the order."
      },
      {
        "l": "D",
        "t": "Ask him what he would like you to do to satisfy him that the performance will be as specified."
      }
    ]
  },
  {
    "text": "You are new to your company. Your predecessor left to join a competitor and now covers his old territory. During your first meeting with an established client he is critical of your company's products and tells you all the things which are wrong with your company. You realize that your predecessor has used his inside knowledge to exaggerate all the weaknesses and problems.",
    "opts": [
      {
        "l": "A",
        "t": "Suggest as politely as possible that maybe your predecessor has been exaggerating a bit and that the problems are in fact not very great."
      },
      {
        "l": "B",
        "t": "Listen and make notes about all the criticisms and say you will come back to him when you have investigated."
      },
      {
        "l": "C",
        "t": "Try to gloss over the criticisms and continue the discussion as though they had not been mentioned."
      },
      {
        "l": "D",
        "t": "Take the criticisms and problems one by one and answer each of them individually as best you can."
      }
    ]
  },
  {
    "text": "Your potential customer has made a lot of encouraging noises but despite all your efforts he has not given you that badly needed order. You realize that he is in the process of closing the appointment instead of you closing the sale. From his closing remarks you hear that he will be in touch once he has had a chance to discuss the situation with his boss. Just at that moment his boss enters the room and quickly discusses a non-urgent matter with your contact.",
    "opts": [
      {
        "l": "A",
        "t": "Thank your contact for his time, say that you hope to be hearing from him soon, and leave yourself."
      },
      {
        "l": "B",
        "t": "Introduce yourself to his boss and then make a summarized presentation to him."
      },
      {
        "l": "C",
        "t": "Ask your contact out loud whether this is the person he was referring to and leave it to him to make the next move."
      },
      {
        "l": "D",
        "t": "Ask your contact whether he has any further questions and whether he would like you to answer any questions from his boss in order to save him time later."
      }
    ]
  },
  {
    "text": "You call back on the Director of an industrial unit on whom you have called many times before without success. After discussions he admits that he likes your company's product range but points out that the price differential between you and your competitors is greater than the quality difference merits. He has built his business by being a keen negotiator and it is a matter of personal pride to him that he never buys at list price. He says: 'No discount — no deal.'",
    "opts": [
      {
        "l": "A",
        "t": "Emphasize that you offer a quality service at a fair price and that it is a false economy to buy cheaper."
      },
      {
        "l": "B",
        "t": "Repeat all the benefits of your company's product range emphasizing the good value for money it represents."
      },
      {
        "l": "C",
        "t": "Ring your sales manager to ask if a special discount can be allowed in this case to close the order."
      },
      {
        "l": "D",
        "t": "Say that you appreciate that he likes to buy at favorable prices and that he really drives a hard bargain — but you will need time to consider it."
      }
    ]
  },
  {
    "text": "You are halfway through an apparently successful call when you begin to realize that the Service Manager you are talking to does not actually have the authority to make final decisions — only his Distribution Director can do so. He has not admitted he lacks authority and is putting on a 'big time' act.",
    "opts": [
      {
        "l": "A",
        "t": "Finish the discussion politely but fairly quickly and then try to arrange a later meeting with the Distribution Director alone."
      },
      {
        "l": "B",
        "t": "Get a commitment 'in principle' from him and then suggest that you personally will get a formal order from whoever deals with these matters."
      },
      {
        "l": "C",
        "t": "Try to discuss openly the official organizational relationship between him and his Distribution Director and the possible need to meet his boss."
      },
      {
        "l": "D",
        "t": "Concentrate on trying to sell as effectively as possible to the Service Manager personally so that he will deal with his boss by himself after you have gone."
      }
    ]
  },
  {
    "text": "After many attempts you have finally got in to see an important Purchase Manager who has been using competitive products for a long time. He insists on talking about everything but your services and his need for them. Despite many attempts by you to bring him back to the subject, the time you have allowed for the meeting is nearly over.",
    "opts": [
      {
        "l": "A",
        "t": "Carry on listening because sooner or later he will get on to business."
      },
      {
        "l": "B",
        "t": "Finish the discussion politely, leaving him with your literature, and say you will call to make another appointment."
      },
      {
        "l": "C",
        "t": "Tell him that you have to go now and ask him what next step he would like you to take."
      },
      {
        "l": "D",
        "t": "Ask him directly for an order."
      }
    ]
  },
  {
    "text": "You have made your presentation to a group of Consultants and you thought it went well. But at the end of your talk they have a quick discussion while you are out of the room and then call you back in and say that they cannot make a decision that day.",
    "opts": [
      {
        "l": "A",
        "t": "'You obviously have reservations and doubts which my presentation failed to satisfy — for which I apologize. May I ask you briefly to tell me what they are?'"
      },
      {
        "l": "B",
        "t": "Thank them for their time and attention and then approach your contact after the meeting."
      },
      {
        "l": "C",
        "t": "'I quite appreciate that you need time to make an important decision like this. I will look forward to hearing from you when you are ready.'"
      },
      {
        "l": "D",
        "t": "'I quite understand your position but owing to our own work schedule pressure I have to plan in advance; may I provisionally process the order and wait for your formal confirmation?'"
      }
    ]
  },
  {
    "text": "You have finally been put through on the phone to your prospective buyer. He listens to you in a rather non-committal way. When you suggest a time and date for a meeting he says: 'Although it sounds very interesting, I would prefer you to write to me so that I can study the literature and see if it is of any use to me. I am rather short of time at the moment.'",
    "opts": [
      {
        "l": "A",
        "t": "Agree to put a brochure in the post and promise to call him again in a week's time."
      },
      {
        "l": "B",
        "t": "Explain that although you could send him a brochure it cannot fully answer his questions, so really it is no substitute for a personal visit."
      },
      {
        "l": "C",
        "t": "Sympathize with him about the time pressure he is under and say that you can save his time by explaining face to face more quickly than he can read it."
      },
      {
        "l": "D",
        "t": "Ask him on the telephone all about his company and its need for what you are offering, then write an individually written selling letter to go with your brochure."
      }
    ]
  },
  {
    "text": "You have called to see (by appointment) an Operations Manager with whom you have a good relationship. You are shown into his office where his assistant informs you that the Manager has suddenly been taken into hospital for an indefinite period and that he has taken over, but will not necessarily be following the same policies.",
    "opts": [
      {
        "l": "A",
        "t": "Take the opportunity to underline the benefits of his placing a much higher proportion of his company's business with you."
      },
      {
        "l": "B",
        "t": "Ask whether there are any particular problems caused him by what has happened. Offer to give him every assistance."
      },
      {
        "l": "C",
        "t": "Suggest that you wait for him to let you know what he wants from you once he has had time to settle in."
      },
      {
        "l": "D",
        "t": "Deliberately refrain from talking about business; sympathize with his situation and focus purely on establishing a relationship."
      }
    ]
  },
  {
    "text": "You have an established client who is troublesome and always finds something to query or argue about. At the end of an apparently successful meeting he asks for an official quotation. The morning he receives it, he phones you up and angrily accuses you of deliberately cheating him — claiming the official quotation is Rs.8,90,000 whereas you had worked it out at Rs.8,85,500 when you were in his office.",
    "opts": [
      {
        "l": "A",
        "t": "Complicated matters like this cannot be sorted out on the phone. Say you will come and see him in person to sort it all out."
      },
      {
        "l": "B",
        "t": "Apologize for the fact that you obviously must have made a mistake when you were with him and say this is why his request for an official quotation was such a good idea."
      },
      {
        "l": "C",
        "t": "On the basis that you have invested a lot of time in this order and the difference of Rs.4,500 is insignificant, agree to the lower price."
      },
      {
        "l": "D",
        "t": "Be politely firm on the telephone to show that you have had enough of his messing around. Say that Rs.8,90,000 was definitely the price agreed."
      }
    ]
  },
  {
    "text": "You know that a certain company would benefit from your products but only the Director can make a decision. All his calls are routed through his secretary and after 4 attempts you have been unable to speak to him or get an appointment. She either says he is too busy, or that he is in conference, or that she feels the company does not need what you are offering.",
    "opts": [
      {
        "l": "A",
        "t": "Write a 'Private and Confidential' selling letter directly to the Director."
      },
      {
        "l": "B",
        "t": "Make an unscheduled personal call on the office; try to get to see the Director personally but settle for a meeting with his secretary if this is all you can get."
      },
      {
        "l": "C",
        "t": "Try one more time to get through to the Director by telephone; if the secretary blocks you again then be rather more forceful in insisting the matter can only be discussed with the Director."
      },
      {
        "l": "D",
        "t": "Phone the secretary again and discuss the whole situation with her; ask for information about the company and do not obviously try to get to speak to her boss."
      }
    ]
  }
];

export const SELLING_QUESTION_COUNT = 12;
