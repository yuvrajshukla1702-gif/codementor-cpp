import type { TeacherShowScript } from "./teacher-shows";

// The second visible judge example uses small integers to fit the lesson board.
const cells = [14, 18, 12, 16, 13, 19];

export const streakLesson: TeacherShowScript = {
  id: "smooth-streak-show",
  title: "Longest Smooth Streak",
  subtitle: "Follow six frames and track two counters.",
  kind: "array-scan",
  durationHint: "~1 min",
  practiceIds: ["smooth-streak"],
  steps: [
    {
      cells, chapter: "Goal", board: "Budget ≤ 16 µs", gesture: "think",
      say: "Har number ek frame ka time hai. Kaun se frames lagataar solah microseconds ya usse kam lete hain?",
      sayEn: "Each number is one frame time. Which consecutive frames take sixteen microseconds or less?",
      sayHi: "हर संख्या एक फ़्रेम का समय है। कौन से लगातार फ़्रेम सोलह माइक्रोसेकंड या उससे कम लेते हैं?",
    },
    {
      cells, chapter: "Start", board: "First frame", hi: [0], pointers: { i: 0 },
      stats: { current: 1, best: 1 }, codeLine: "++current;",
      say: "Pehla frame chaudah mein aa gaya. Current aur best dono ek hain.",
      sayEn: "Fourteen fits. Our current run and best run both have length one.",
      sayHi: "पहले फ़्रेम में चौदह लगे। अभी की और सबसे लंबी गिनती दोनों एक हैं।",
    },
    {
      cells, chapter: "Reset", board: "18 > 16", hi: [1], pointers: { i: 1 },
      stats: { current: 0, best: 1 }, codeLine: "current = 0;",
      say: "Atharah budget ke bahar hai. Current zero ho gaya, lekin best abhi bhi ek hai.",
      sayEn: "Eighteen exceeds the budget. Reset the current run to zero and keep the best at one.",
      sayHi: "अठारह सीमा से ज़्यादा है। अभी की गिनती शून्य करो और सबसे लंबी गिनती एक रखो।",
    },
    {
      cells, chapter: "Boundary", board: "16 counts too", hi: [2, 3], pointers: { i: 3 },
      stats: { current: 2, best: 2 }, codeLine: "if (time <= budget) {",
      say: "Baarah se nayi streak shuru hui. Solah bilkul limit par hai, isliye woh bhi count hoga.",
      sayEn: "Twelve starts a new run. Sixteen is exactly on the limit, so it counts too.",
      sayHi: "बारह से नई गिनती शुरू हुई। सोलह ठीक सीमा पर है, इसलिए उसे भी गिनो।",
    },
    {
      cells, chapter: "Record", board: "Three in a row", hi: [2, 3, 4], pointers: { i: 4 },
      stats: { current: 3, best: 3 }, codeLine: "best = max(best, current);",
      say: "Terah bhi time par hai. Ab lagataar teen frames ho gaye. Best ko teen kar do.",
      sayEn: "Thirteen extends the run to three. Update the record right here, even if the array ends.",
      sayHi: "तेरह भी सीमा के अंदर है। लगातार तीन फ़्रेम हो गए। सबसे लंबी गिनती तीन कर दो।",
    },
    {
      cells, chapter: "Result", board: "O(n) time · O(1) space", hi: [2, 3, 4], pointers: { i: 5 },
      stats: { current: 0, best: 3 }, gesture: "celebrate", codeLine: "return best;",
      say: "Unnees ne streak tod di, par best teen hi hai. Ek loop aur do counters mein kaam ho gaya.",
      sayEn: "Nineteen breaks the run. Return the best length, three. We needed one pass and two counters.",
      sayHi: "उन्नीस पर गिनती फिर से शून्य हुई। सबसे लंबी गिनती तीन है। हमने सिर्फ़ एक बार पूरी सूची पढ़ी।",
    },
  ],
};
