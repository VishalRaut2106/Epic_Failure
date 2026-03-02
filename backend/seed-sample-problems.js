import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import User from './models/User.js';

const MONGODB_URI = 'mongodb://127.0.0.1:27017/codearena';

const sampleProblems = [
  {
    serialNumber: 1,
    title: 'Two Sum',
    description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    companies: ['Google', 'Amazon', 'Microsoft'],
    constraints: '2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nOnly one valid answer exists.',
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
      }
    ],
    testCases: [
      { input: '[2,7,11,15]\n9', output: '[0,1]', isPublic: true },
      { input: '[3,2,4]\n6', output: '[1,2]', isPublic: true },
      { input: '[3,3]\n6', output: '[0,1]', isPublic: false }
    ],
    codeTemplates: {
      cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};',
      python: 'class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        ',
      java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}'
    },
    isPublished: true
  },
  {
    serialNumber: 2,
    title: 'Palindrome Number',
    description: 'Given an integer `x`, return `true` if `x` is a palindrome, and `false` otherwise.',
    difficulty: 'Easy',
    tags: ['Math'],
    companies: ['Google', 'Meta'],
    constraints: '-2^31 <= x <= 2^31 - 1',
    examples: [
      { input: 'x = 121', output: 'true', explanation: '121 reads as 121 from left to right and from right to left.' },
      { input: 'x = -121', output: 'false', explanation: 'From left to right, it reads -121. From right to left, it becomes 121-. Therefore it is not a palindrome.' }
    ],
    testCases: [
      { input: '121', output: 'true', isPublic: true },
      { input: '-121', output: 'false', isPublic: true },
      { input: '10', output: 'false', isPublic: false }
    ],
    codeTemplates: {
      cpp: 'class Solution {\npublic:\n    bool isPalindrome(int x) {\n        \n    }\n};',
      python: 'class Solution:\n    def isPalindrome(self, x: int) -> bool:\n        ',
      java: 'class Solution {\n    public boolean isPalindrome(int x) {\n        \n    }\n}'
    },
    isPublished: true
  },
  {
    serialNumber: 3,
    title: 'Longest Substring Without Repeating Characters',
    description: 'Given a string `s`, find the length of the longest substring without repeating characters.',
    difficulty: 'Medium',
    tags: ['Hash Table', 'String', 'Sliding Window'],
    companies: ['Amazon', 'Microsoft', 'Bloomberg'],
    constraints: '0 <= s.length <= 5 * 10^4\ns consists of English letters, digits, symbols and spaces.',
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", with the length of 3.' }
    ],
    testCases: [
      { input: '"abcabcbb"', output: '3', isPublic: true },
      { input: '"bbbbb"', output: '1', isPublic: true },
      { input: '"pwwkew"', output: '3', isPublic: false }
    ],
    codeTemplates: {
      cpp: 'class Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        \n    }\n};',
      python: 'class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        ',
      java: 'class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        \n    }\n}'
    },
    isPublished: true
  },
  {
    serialNumber: 4,
    title: 'Median of Two Sorted Arrays',
    description: 'Given two sorted arrays `nums1` and `nums2` of size `m` and `n` respectively, return the median of the two sorted arrays.\n\nThe overall run time complexity should be O(log (m+n)).',
    difficulty: 'Hard',
    tags: ['Array', 'Binary Search', 'Divide and Conquer'],
    companies: ['Google', 'Microsoft', 'Goldman Sachs'],
    constraints: 'nums1.length == m\nnums2.length == n\n0 <= m <= 1000\n0 <= n <= 1000\n1 <= m + n <= 2000\n-10^6 <= nums1[i], nums2[i] <= 10^6',
    examples: [
      { input: 'nums1 = [1,3], nums2 = [2]', output: '2.00000', explanation: 'merged array = [1,2,3] and median is 2.' }
    ],
    testCases: [
      { input: '[1,3]\n[2]', output: '2.00000', isPublic: true },
      { input: '[1,2]\n[3,4]', output: '2.50000', isPublic: true }
    ],
    codeTemplates: {
      cpp: 'class Solution {\npublic:\n    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {\n        \n    }\n};',
      python: 'class Solution:\n    def findMedianSortedArrays(self, nums1: List[int], nums2: List[int]) -> float:\n        ',
      java: 'class Solution {\n    public double findMedianSortedArrays(int[] nums1, int[] nums2) {\n        \n    }\n}'
    },
    isPublished: true
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('No admin user found. Please run setup-admin.js first.');
      process.exit(1);
    }

    for (const pData of sampleProblems) {
      const existing = await Problem.findOne({ serialNumber: pData.serialNumber });
      if (existing) {
        console.log(`Problem ${pData.serialNumber} already exists, skipping...`);
        continue;
      }

      const problem = new Problem({
        ...pData,
        createdBy: admin._id
      });
      await problem.save();
      console.log(`Added problem: ${problem.title}`);
    }

    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding problems:', error);
    process.exit(1);
  }
}

seed();
