import type { Problem } from "./types";

export const smoothStreak: Problem = {
  id: "smooth-streak",
  title: "Longest Smooth Streak",
  topic: "arrays",
  difficulty: "Easy",
  lesson: `# Longest Smooth Streak

A game records the time taken by each frame in microseconds. A frame is on time if it takes **at most** the given budget.

Return the length of the longest consecutive run of on-time frames. Return 0 if every frame exceeds the budget.

## Example

For times [14, 18, 12, 16, 13, 19] and budget 16, the answer is **3**. The run [12, 16, 13] includes a frame exactly on the limit.

## Input

The first line gives the number of frames and the budget. The second line lists the frame times in order. You can assume 1 to 100,000 frames and positive integers that fit in int.`,
  starterCode: `class Solution {
public:
    int longestSmooth(vector<int>& times, int budget) {
        // Return the longest consecutive run of on-time frames.
        return 0;
    }
};`,
  solutionCode: `class Solution {
public:
    int longestSmooth(vector<int>& times, int budget) {
        int current = 0, best = 0;
        for (int time : times) {
            if (time <= budget) {
                ++current;
                best = max(best, current);
            } else {
                current = 0;
            }
        }
        return best;
    }
};`,
  solutionExplain: "Keep the length of the on-time run ending at the current frame. A late frame breaks that run. Save the largest length seen so far, including runs that reach the last frame. One scan takes O(n) time and O(1) extra space.",
  harness: `#include <bits/stdc++.h>
using namespace std;
// === STUDENT_CODE_START ===
{{CODE}}
// === STUDENT_CODE_END ===
int main() {
    int n, budget;
    if (!(cin >> n >> budget)) return 0;
    vector<int> times(n);
    for (int& time : times) cin >> time;
    cout << Solution().longestSmooth(times, budget) << endl;
}`,
  tests: [
    { input: "10 16666\n14800 15200 21000 13500 16100 14600 15400 18000 14300 14100\n", expected: "4" },
    { input: "6 16\n14 18 12 16 13 19\n", expected: "3" },
    { input: "3 10\n11 12 13\n", expected: "0", hidden: true },
    { input: "1 17\n17\n", expected: "1", hidden: true },
    { input: "5 12\n12 11 12 10 12\n", expected: "5", hidden: true },
    { input: "6 10\n1 11 2 3 4 5\n", expected: "4", hidden: true },
    { input: "5 5\n2 8 3 9 4\n", expected: "1", hidden: true },
  ],
  hints: [
    "Array ko left se right dekho. Budget ke barabar time bhi chalega.",
    "Agar frame late hai toh current streak zero ho jaayegi. Ab tak ki best streak yaad rakho.",
    "Har on-time frame par current badhao aur best = max(best, current) karo.",
  ],
};
