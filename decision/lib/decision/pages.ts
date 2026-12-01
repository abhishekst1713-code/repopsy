// Exercise on Decision Making — the 23 branching-scenario pages.
// Copied verbatim from the original api/pages.php (HTML entities decoded to characters).
// Text may contain only <strong>, <em> and <u> tags (trusted static content).
// Do NOT edit wording, page numbers or "goto" links.

export type Choice = { letter: string; text: string; goto: number };
export type YnBranch = { type: "note" | "redirect"; text: string; cta: { label: string; goto?: number; action?: "showLearning" } };

export type DecisionPage =
  | { type: "situation"; badge: string; body: string[]; nav_note: string; goto: number }
  | { type: "warning"; badge: string; body: string[]; goto: number }
  | { type: "decision"; badge: string; intro?: string; prompt?: string; note?: string; choices: Choice[] }
  | { type: "reflection"; badge: string; color?: string; intro: string; choices: Choice[] }
  | { type: "passthrough"; badge: string; intro: string; goto: number }
  | { type: "terminal_good"; badge: string; title: string; body: string[]; action_points: true; back_to: number }
  | { type: "terminal_warn"; badge: string; intro: string; prompt: string; body_no: string; body_yes: string }
  | { type: "yn"; badge: string; color?: string; intro: string; prompt: string; has_text_input?: boolean; text_input_label?: string; yes: YnBranch; no: YnBranch };

export const DECISION_PAGES: Record<number, DecisionPage> = {
  "1": {
    "type": "situation",
    "badge": "The Situation",
    "body": [
      "You are the Manager in a large company. One of your young Executives is <strong>Prakash</strong>, who joined straight from college about 3 years ago. You selected him as a level headed sensible person who seemed rather more mature than the average graduate. He has justified your choice although he has a tendency to make up his mind and not easily change it and he does not communicate very readily.",
      "He was initially trained on the job and after 6 months of working he was promoted to Executive. A year later, he became Senior Executive and for the next six months worked very satisfactorily. However, in the last six months his performance has fallen off from the level. He now appears to lack motivation to do an outstanding job. He gets on quite well with other colleagues.",
      "For the last few Mondays, he has been late for work. He has offered reasonable excuses but you are beginning to wonder whether these were correct.",
      "<strong>Today is Monday</strong> and although it is half an hour after the starting time, he has not yet arrived. You know that he has not been working overtime recently, so this cannot be the reason for his late coming."
    ],
    "nav_note": "If you have read this page then go to page ... 3",
    "goto": 3
  },
  "2": {
    "type": "warning",
    "badge": "Warning",
    "body": [
      "<strong>YOU ARE NOT FOLLOWING INSTRUCTIONS</strong> — Nowhere are you instructed to turn to this page.",
      "<strong>REMEMBER:</strong> We said this <u><em>would not</em></u> be like any regular workbook where you follow the pages in sequence. Instead, <u><em>you will skip around</em></u> — depending on the action you decide to take."
    ],
    "goto": 3
  },
  "3": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "You have decided that when he arrives you will....",
    "note": "Of the actions listed below, please check the one you would select. Make a note of the reasoning as to why you selected this course of action.",
    "choices": [
      {
        "letter": "a",
        "text": "Call him to your office and make sure that you get down to the bottom of this late coming. Have a showdown if necessary, but get things cleared up.",
        "goto": 4
      },
      {
        "letter": "b",
        "text": "Ignore the Late coming. Prakash probably has a good reason.",
        "goto": 5
      },
      {
        "letter": "c",
        "text": "Try to find out from his fellow Executives why he is really late on Mondays.",
        "goto": 7
      }
    ]
  },
  "4": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash arrives forty minutes late and is sent to your office. He apologizes and explains that his Mobike had a flat tyre. He assures you that he has replaced it with new tyres and the possibility that it will not happen again.",
    "prompt": "After listening to this you.....",
    "choices": [
      {
        "letter": "a",
        "text": "Tell him that you cannot accept his continued lateness on Mondays and that if it happens again you will dock him for the time lost.",
        "goto": 6
      },
      {
        "letter": "b",
        "text": "You point out that his work has been falling off over the last six months and that you see his lateness as another sign of this. You want improvement in both punctuality and performance.",
        "goto": 11
      },
      {
        "letter": "c",
        "text": "You ask him whether there is some problem behind the pattern of lateness on Mondays. There always seems to be a good reason but if he has a problem you would like to help him.",
        "goto": 23
      }
    ]
  },
  "5": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "You hear a comment in the cafeteria later that week about Prakash always being late on Mondays. The person who said this, works in your department and thinks you are being a weak manager.",
    "prompt": "You decide to .....",
    "choices": [
      {
        "letter": "a",
        "text": "Ignore this comment — Prakash has had good reasons and probably will come on time next Monday.",
        "goto": 6
      },
      {
        "letter": "b",
        "text": "Try to find out from his fellow Executives, why he is really late on Mondays.",
        "goto": 7
      },
      {
        "letter": "c",
        "text": "Call him into your office and make sure he knows where he stands. You cannot afford to tolerate lateness because it undermines discipline. You are determined to get things cleared up even if it means a show down.",
        "goto": 10
      }
    ]
  },
  "6": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "It is now the following Monday and Prakash again has not arrived even though it is forty minutes after starting time. By now the other colleagues are well aware of his recurring Monday routine.",
    "prompt": "You decide to :",
    "choices": [
      {
        "letter": "a",
        "text": "Tell him he has been docked for his lateness and you are not prepared to accept further excuses.",
        "goto": 17
      },
      {
        "letter": "b",
        "text": "Ask for his reason and after hearing it point out his record of lateness and advise him that from now on you will dock him for lost time.",
        "goto": 5
      },
      {
        "letter": "c",
        "text": "You decide to comment on his lateness, but draw his attention fairly discreetly to his performance record. You are wondering if the two are connected, and you would want to help him improve his performance and recover his motivation.",
        "goto": 23
      },
      {
        "letter": "d",
        "text": "You decide to talk to some of the other Executives about Prakash to see if they know the cause of his lateness.",
        "goto": 7
      },
      {
        "letter": "e",
        "text": "Accept his reasons if they seem genuine.",
        "goto": 8
      }
    ]
  },
  "7": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "You know that Prakash is a bachelor living in a flat on his own. You approach one of his friends and he tells you that Prakash has been living it up and attending quite hectic parties and this is why he is late on Mondays.",
    "prompt": "You decide to ..........",
    "choices": [
      {
        "letter": "a",
        "text": "Talk to him about his punctuality. Tell him that while you are not interested in his private life, he must slow down on parties which affect his punctuality and his performance on the job.",
        "goto": 10
      },
      {
        "letter": "b",
        "text": "You decide to ignore his lateness — he will get over it.",
        "goto": 6
      },
      {
        "letter": "c",
        "text": "You decide to have a discussion with Prakash on his work and progress to see if he has a problem here that you can help with.",
        "goto": 14
      }
    ]
  },
  "8": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "It is now several weeks later and Prakash is still coming late on Mondays. In addition you note that several other people are now late or finishing early without permission.",
    "prompt": "You decide to :",
    "choices": [
      {
        "letter": "a",
        "text": "Ignore this — they are a good team and work well. They have risen to emergencies in the past and will do so again.",
        "goto": 9
      },
      {
        "letter": "b",
        "text": "You decide you must act on Prakash — you review his lateness and tell him that you will dock him next time he is late.",
        "goto": 6
      }
    ]
  },
  "9": {
    "type": "yn",
    "badge": "Reflection Point",
    "color": "good",
    "intro": "Two of your men come to you separately, and advise that they are leaving. They comment, among other things, that morale is low and that people have lost their zest for work. They come and go as they please and it’s not possible to feel any longer a part of a team doing a worthwhile job.\n\nYou report this to your Manager. He is very critical of the discipline and motivation of your team. He sets tough goals and a daily progress reporting for you.",
    "prompt": "Do you think he has been unjust to you? Do you feel you have been blamed for something which was really outside your control?",
    "yes": {
      "type": "note",
      "text": "There evidently is no doubt in your mind that you operate in the appropriate way. This exercise can teach you no more. Please put down your workbook.",
      "cta": {
        "label": "Continue to My Learning →",
        "action": "showLearning"
      }
    },
    "no": {
      "type": "note",
      "text": "If your answer is NO, you may be admitting that you have something to learn about managing people. Go back to Page 2 and start again.",
      "cta": {
        "label": "Go back to Page 2",
        "goto": 2
      }
    }
  },
  "10": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash denies hotly that late night parties are in any way related to his lateness. He says he had a valid reason each time but admits Mondays has always been bad for him after a very active weekend. He goes on to say that he is losing interest in work. He points out that six months ago you discussed with him the possibility of his getting a position as a Manager and believes you have forgotten.",
    "choices": [
      {
        "letter": "a",
        "text": "You point out that as far as you are concerned, he will never get the promotion unless he is punctual and does a better job as a Senior Executive.",
        "goto": 11
      },
      {
        "letter": "b",
        "text": "You agree to look into the possibilities of his transfer, but point out that you expect immediate improvement.",
        "goto": 16
      },
      {
        "letter": "c",
        "text": "You ask him how he can demonstrate his ability to work as a Manager. You arrange a meeting for next week to plan an assignment to develop this ability. You expect him to maintain his previous standards of work and be punctual, if he is to be considered for promotion.",
        "goto": 13
      },
      {
        "letter": "d",
        "text": "You are sure the problem is too many late night parties. You tell him his comments regarding the Manager’s job are not relevant. If this happens again you will dock him for the lost time.",
        "goto": 6
      }
    ]
  },
  "11": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "You hear through the grapevine that Prakash is thinking about applying for a job as a Manager in a competitive organisation.",
    "prompt": "You decide to....",
    "choices": [
      {
        "letter": "a",
        "text": "Call him to your office. Tell him what you have heard and ask him what he intends to do.",
        "goto": 12
      },
      {
        "letter": "b",
        "text": "You review his work over the last 6 months and find it acceptable. You decide to talk to him about an assignment to help him develop his potential as a Manager.",
        "goto": 13
      },
      {
        "letter": "c",
        "text": "You decide to ignore the rumor. These are too frequent to be acted upon every one of them.",
        "goto": 15
      }
    ]
  },
  "12": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash denies the rumor. He states that he met a few chaps from the competition at a party and they jokingly made him a job offer. If he was looking for a job, he would do so seriously.",
    "prompt": "You decide to ....",
    "choices": [
      {
        "letter": "a",
        "text": "Proceed no further with this matter and finish the interview by insisting that he improve his punctuality or you will be forced to dock his pay for the time lost.",
        "goto": 20
      },
      {
        "letter": "b",
        "text": "Review his performance and prospects and help to work out an assignment which will develop his potential as a Manager. You agree to have a meeting with him next week.",
        "goto": 13
      }
    ]
  },
  "13": {
    "type": "terminal_good",
    "badge": "✓ Good Outcome",
    "title": "🎉 Satisfactory Outcome Reached!",
    "body": [
      "You have an interesting meeting. Together you develop a work plan and Prakash is enthusiastic about it as it offers additional challenge. Moreover, if he can do it well, his chances of promotion to Manager will improve.",
      "He apologizes for his lateness and assures you he will make it on time on Mondays. You appear to have reached a satisfactory state of affairs. Obviously, you need further action to follow up on his progress and performance. However, things are looking good."
    ],
    "action_points": true,
    "back_to": 12
  },
  "14": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "During the discussion Prakash points out that six months ago, you had mentioned the possibility of his promotion to Manager position. He believes you have forgotten about this because his assignments have continued to be fairly routine and he feels he is not really making progress.\n\nHe denies that his performance has fallen but agrees that he is less strongly motivated than he was six months ago.",
    "prompt": "You tell him :",
    "choices": [
      {
        "letter": "a",
        "text": "As far as you are concerned, he has blotted his record because of his behavior in the last six months. He will really have to improve his performance and punctuality before you consider him for promotion.",
        "goto": 21
      },
      {
        "letter": "b",
        "text": "That he must face the fact that there are plenty of people who want to be promoted to Manager and you would only like to play fair to everyone on the basis of performance. However, if he improves, you will discuss the possibility with him in another 6–9 months time.",
        "goto": 16
      },
      {
        "letter": "c",
        "text": "You agree to help him with an assignment which will develop his potential as a Manager. You set a meeting for next week to work on this issue.",
        "goto": 13
      }
    ]
  },
  "15": {
    "type": "terminal_warn",
    "badge": "⚠ Reflection Point",
    "intro": "The following week, Prakash resigns. He has found a position as a Manager with a competitor. He has been in contact with this competitor for some time now, while in field. He is not bitter, but observes that in your company one does not know where one is going, whereas with the competition he can see his future career path clearly.",
    "prompt": "Do you think you could have done anything to prevent Prakash from reaching the stage of considering other offers? Is the loss a serious one?",
    "body_no": "If your answer is NO to above questions, you are convinced you have done the right thing to both Prakash and the company. Please put the book down. There is nothing more this workbook could teach you.",
    "body_yes": "If your answer to the above questions is YES, return to the past page (after recording the page no. of this page) and consider the alternative course of action."
  },
  "16": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash’s punctuality improves and his performance improves for a short time. Then you hear on the grapevine that he is thinking of applying for another job as a Manager with the competition.",
    "prompt": "You decide to.....",
    "choices": [
      {
        "letter": "a",
        "text": "Call him to your office. Tell him what you heard and ask him what he intends to do.",
        "goto": 12
      },
      {
        "letter": "b",
        "text": "You review his work over the last 6 months and find it acceptable. You decide to talk to him to help him out with an assignment that would help him develop his potential as a Manager.",
        "goto": 13
      },
      {
        "letter": "c",
        "text": "You decide to overlook the rumor. These are too frequent to be acted upon every time you hear them.",
        "goto": 15
      }
    ]
  },
  "17": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash’s reaction was quite strong. He pointed out that he had been doing work at home and he worked overtime as the job required it, without any extra incentives. He stated that you were blowing up the punctuality issue out of proportion to its importance and requested that you restore the pay cut.",
    "prompt": "You decide to :",
    "choices": [
      {
        "letter": "a",
        "text": "Put your foot down, let the cut stand, to show him that his lateness was serious and cannot be tolerated indefinitely. He must learn to act responsibly.",
        "goto": 18
      },
      {
        "letter": "b",
        "text": "Restore the pay and point out that next time you will dock him without any recourse.",
        "goto": 19
      },
      {
        "letter": "c",
        "text": "Restore the pay cut and then quieten him down and get him your point of view — namely that if he comes late, others will get into the habit also.",
        "goto": 11
      },
      {
        "letter": "d",
        "text": "Restore the pay since he has made a good point. Discuss his performance with him tomorrow and see if one of his friends can throw some light on Prakash’s problems.",
        "goto": 7
      }
    ]
  },
  "18": {
    "type": "yn",
    "badge": "⚠ Serious Outcome",
    "color": "warn",
    "intro": "Prakash resigns in anger and walks out of your office. He then proceeds to write an open letter, explaining his reasons for lateness, claiming that you have been totally unreasonable and that you act like a dictator.\n\nYou now face the examination of the way you handle 'personnel' with your Manager.",
    "prompt": "Do you feel confident that you acted correctly? Would you do the same things again in similar situation and circumstances?",
    "yes": {
      "type": "note",
      "text": "Put your workbook down and this aspect will be covered in the discussions following the exercise.",
      "cta": {
        "label": "Continue to My Learning →",
        "action": "showLearning"
      }
    },
    "no": {
      "type": "redirect",
      "text": "Return to Page 3 and follow a different approach to the problem.",
      "cta": {
        "label": "← Go to Page 3",
        "goto": 3
      }
    }
  },
  "19": {
    "type": "reflection",
    "badge": "Reflection",
    "color": "qst",
    "intro": "You have taken a firm stand with Prakash and he knows that now you will not tolerate lateness. He may or may not be late on future Mondays — if he is, what action will you take?",
    "choices": [
      {
        "letter": "→",
        "text": "If you believe you will dock him again, without recourse...",
        "goto": 18
      },
      {
        "letter": "→",
        "text": "If you are uncertain how you would act if and when he comes late, reconsider the other possibilities...",
        "goto": 17
      },
      {
        "letter": "→",
        "text": "If you now think that you have not moved much closer to solving Prakash’s problems and would like more information...",
        "goto": 7
      }
    ]
  },
  "20": {
    "type": "passthrough",
    "badge": "Continues",
    "intro": "Two weeks later Prakash is late again on Monday, and you dock (penalize) him for the lost time, without discussion.\n\nThe next day you arrange to see Prakash and advise him of your actions. You tell him that you do not like doing this but he has left you with no option. You must maintain discipline.",
    "goto": 17
  },
  "21": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "The following week Prakash requested a transfer to Marketing Division. He knows they are looking for someone with his background and he believes that his chances of getting a promotion would be much greater.",
    "choices": [
      {
        "letter": "a",
        "text": "You tell him that this is out of the question since his performance and punctuality both need improvement. You would advise the Marketing Manager about this.",
        "goto": 15
      },
      {
        "letter": "b",
        "text": "You point out that he needs to improve his punctuality before he can get a promotion. You will not block his transfer if he applies since he will probably be punctual while the new job interests him.",
        "goto": 22
      },
      {
        "letter": "c",
        "text": "You agree to help him to work out an assignment which will develop his potential as a Manager and set a date for next week. You agree that when his performance improves you will discuss his request for a transfer again.",
        "goto": 13
      }
    ]
  },
  "22": {
    "type": "yn",
    "badge": "Reflection Point",
    "color": "qst",
    "intro": "Prakash gets a transfer to the Marketing Division. A few months later the Manager complains to you that he is coming to work late on Mondays.",
    "prompt": "Do you think you have helped to improve the situation?",
    "has_text_input": true,
    "text_input_label": "a) What do you tell Prakash's Manager?",
    "yes": {
      "type": "note",
      "text": "You have completed the exercise. Put your workbook down and wait for discussions.",
      "cta": {
        "label": "Continue to My Learning →",
        "action": "showLearning"
      }
    },
    "no": {
      "type": "redirect",
      "text": "Return to page 21 and consider the other alternatives listed there.",
      "cta": {
        "label": "← Go to Page 21",
        "goto": 21
      }
    }
  },
  "23": {
    "type": "decision",
    "badge": "Decision Point",
    "intro": "Prakash again explains why he has been late recently. His reasons appear to be sound. He says there is no problem apart from difficulty in getting up on Mondays, after sleeping late during the weekend. He agrees that he will be punctual from now on.",
    "choices": [
      {
        "letter": "a",
        "text": "You decide that Prakash will be punctual from now on and so plan no further action.",
        "goto": 5
      },
      {
        "letter": "b",
        "text": "You point out that his lateness has worked you up because to you it suggests a falling job interest. You arrange a meeting with him tomorrow to review his work over the last six months to clear up this point.",
        "goto": 14
      },
      {
        "letter": "c",
        "text": "You decide to talk to some of the other colleagues to see if they know the cause of his lateness.",
        "goto": 7
      }
    ]
  }
};

export const DECISION_TOTAL_PAGES = 23;
export const DECISION_FIRST_PAGE = 1;

// Original UI texts (app.js) that are not in pages.php — copied verbatim.
export const UI_TEXT = {
  reasonLabel: "Your reason for this choice",
  reasonPlaceholder: "Why did you choose this action?",
  turnToPage: "Turn to Page",
  actionPointsPrompt: "Please write down 3 action points you will take to follow up:",
  actionPointLabels: ["Action Point 1", "Action Point 2", "Action Point 3"],
  actionPointPlaceholders: [
    "e.g. Schedule weekly check-in meeting...",
    "e.g. Review performance metrics in 30 days...",
    "e.g. Discuss promotion criteria clearly...",
  ],
  putDownWorkbook: "Please put down your workbook!! (Take a small break if you have time)",
  terminalWarnNoTitle: "Well done",
  exerciseCompleteTitle: "✓ Exercise Complete",
  noteTitle: "Note",
};

export const LEARNING_HEADING = "My Learning from the Module";
export const LEARNING_INTRO = "Record your responses.";
export const LEARNING_SECTIONS: { key: "lp" | "kd" | "sd"; step: string | null; prompt: string | null; title: string }[] = [
  { key: "lp", step: null, prompt: null, title: 'Most Significant "learning points"' },
  { key: "kd", step: "Step Two:", prompt: "Identify what it is that you want to keep doing as a result of this Module. Record your responses.", title: 'Most Significant "Keep Doing" Responses' },
  { key: "sd", step: "Step Three:", prompt: "Identify what it is that you want to stop doing as a result of this Module. Record your responses.", title: 'Most Significant "Stop Doing" Responses' },
];

export const TEXT_MAX_LENGTH = 2000;

// Introduction screen, copied verbatim from the original index.html.
export const INTRO_HEADING = "Introduction";
export const INTRO_PARAGRAPHS = [
  "This will be an experiment in a new way of thinking about the way you act as a Manager.",
  "It begins with the statement of a problem which you, the Manager, are having with one of your people. The path down which you proceed in taking an action can and will differ from others. There is no “one path” to follow — just as there is no “one path” in real life. But the path you move down, will depend on your attitudes and actions at each point — and you have a choice.",
  "This exercise will be used differently from any you have seen in the past. Instead of looking at each page sequentially (1,2,3,4...etc) you will decide on page one what action to take — then turn to the page indicated under that choice. Other actions will refer you to other pages back and forth.",
  "After selecting your action choice, please note down your choice and why you chose that particular action — your reasons as to why you felt that choice was the best as understood by you.",
];
