const schedule = `from bisect import bisect_right

n = int(input())
jobs = [tuple(map(int, input().split()))
        for _ in range(n)]
jobs.sort(key=lambda job: job[1])

# Best reward for each prefix
ends = [end for start, end, w in jobs]
dp = [0] * (n + 1)

for i, (start, end, reward) in enumerate(jobs):
    j = bisect_right(ends, start, 0, i)
    take = dp[j] + reward
    skip = dp[i]
    dp[i + 1] = max(take, skip)

print(dp[n])`;
const greedy =
  schedule.split("#")[0] +
  `total = last = 0
for start, end, reward in jobs:
    if start >= last:
        total += reward
        last = end
print(total)`;
const val = `n = int(input())
assert 1 <= n <= 200000, "N out of range"
`;
const arr =
  val +
  `a = list(map(int, input().split()))
assert len(a)==n, "Expected N values"
assert all(1<=x<=10**9 for x in a), "Invalid value"`;
const read = "n = int(input())\na = list(map(int, input().split()))\n";
const base = {
  ms: 1000,
  custom: false,
  checker:
    "def check(raw, expected, actual):\n    return expected.split() == actual.split()",
  mutants: [],
  gens: [],
  ideas: [],
  existing: "",
  sample: "",
  answer: "",
  validator: "import sys\nassert sys.stdin.read().strip(), 'Empty input'",
  code: "",
  title: "Untitled problem",
  statement: "",
  format: "",
  constraints: "",
};
export { base };
export const demos = [
  {
    ...base,
    title: "Weighted Job Scheduling",
    statement:
      "You are given N jobs. Each job has a start time, an end time, and a reward. Select a subset of non-overlapping jobs to maximize the total reward.\n\nA job may start exactly when another ends. Print the maximum total reward.",
    format:
      "The first line contains an integer N.\nEach of the next N lines contains three integers sᵢ, eᵢ, wᵢ — the start, end, and reward.",
    constraints: "1 ≤ N ≤ 200,000\n0 ≤ sᵢ < eᵢ ≤ 10⁹\n1 ≤ wᵢ ≤ 10⁹",
    code: schedule,
    sample: "3\n1 2 4\n3 5 6\n6 7 2",
    answer: "12",
    existing: "2\n1 2 1\n2 3 2",
    validator:
      val +
      `for _ in range(n):
    s,e,w=map(int,input().split())
    assert 0<=s<e<=10**9 and 1<=w<=10**9, "Invalid job"`,
    ideas: [
      "Touching intervals are compatible.",
      "An early finish can sacrifice a larger reward.",
      "Two smaller rewards can beat a single large job.",
    ],
    mutants: [
      [
        "Earliest finish",
        greedy,
        null,
        false,
        "Assumes greedy selection by earliest end time maximizes total reward, ignoring higher-value overlapping intervals.",
      ],
      [
        "Strict separation",
        schedule.replaceAll("bisect_right", "bisect_left"),
        null,
        false,
        "Uses bisect_left instead of bisect_right, falsely rejecting jobs that start at the exact end time of a prior job.",
      ],
      [
        "Highest reward",
        greedy
          .replace("job[1]", "-job[2]")
          .replace("total = last = 0", "total = 0\nused = []")
          .replace(
            "start >= last",
            "all(end <= a or start >= b for a,b in used)",
          )
          .replace("last = end", "used.append((start,end))"),
        null,
        false,
        "Greedily picks single highest-reward jobs first, failing when two smaller compatible jobs sum to more.",
      ],
    ],
    gens: [
      [
        "Overlapping jobs",
        `print(300)
for i in range(297):
    print(9+i,10+i,1)
print("0 2 4\\n1 5 7\\n3 6 4")`,
        null,
        false,
        "Embeds a 7-reward overlapping trap inside two compatible 4-reward jobs after a long chain to break greedy heuristics.",
      ],
      [
        "Late reward",
        'print("2\\n0 1 2\\n0 2 9")',
        null,
        false,
        "Exposes earliest-finish greedy picking a low-reward early interval (2) over a slightly longer high-reward job (9).",
      ],
      [
        "Endpoint tie",
        'print("2\\n0 1 1\\n1 2 1")',
        null,
        false,
        "Tests touching interval boundary (s_j == e_i) to catch off-by-one binary search incompatibilities.",
      ],
    ],
  },
  {
    ...base,
    title: "Array Sum",
    statement: "Print the exact sum of the N positive integers.",
    format: "N followed by one line of N values.",
    constraints: "1 ≤ N ≤ 200,000\n1 ≤ aᵢ ≤ 10⁹",
    sample: "3\n1 2 3",
    answer: "6",
    existing: "2\n7 8",
    code: read + "print(sum(a))",
    validator: arr,
    ideas: ["The sum may exceed signed 32-bit range.", "N can be one."],
    mutants: [
      [
        "Signed overflow",
        read + "print((sum(a)+2**31)%2**32-2**31)",
        null,
        false,
        "Models 32-bit signed integer wrap-around when cumulative array sum exceeds 2,147,483,647.",
      ],
      [
        "Singleton",
        read + "print(sum(a) if n>1 else 0)",
        null,
        false,
        "Assumes N >= 2 and skips summation when N = 1.",
      ],
    ],
    gens: [
      [
        "Large sum",
        "print(4)\nprint(*[10**9]*4)",
        null,
        false,
        "Forces total sum = 4×10^9 (> 2^31 - 1) with minimal N = 4 to trigger signed 32-bit overflow.",
      ],
      [
        "N = 1",
        'print("1\\n7")',
        null,
        false,
        "Smallest valid boundary N = 1 to expose off-by-one loop bounds or singleton edge assumptions.",
      ],
    ],
  },
  {
    ...base,
    title: "Distinct Elements",
    statement: "Count the number of distinct integers in an array.",
    format: "N followed by one line of N values.",
    constraints: "1 ≤ N ≤ 200,000\n1 ≤ aᵢ ≤ 10⁹",
    ms: 750,
    sample: "3\n1 2 1",
    answer: "2",
    existing: "4\n1 2 3 4",
    code: read + "print(len(set(a)))",
    validator: arr,
    ideas: ["Repeated linear searches become quadratic for distinct keys."],
    mutants: [
      [
        "Quadratic scan",
        read +
          "seen=[]\nfor x in a:\n    if x not in seen: seen.append(x)\nprint(len(seen))",
        null,
        false,
        "Uses O(N) linear membership lookup per item, degrading to O(N^2) when values are unique.",
      ],
    ],
    gens: [
      [
        "Unique stress",
        "print(N)\nprint(*range(1,N+1))",
        200000,
        false,
        "Max-constraint all-distinct stress input (N = 200,000) designed to trigger TLE on O(N^2) solutions.",
      ],
    ],
  },
];
