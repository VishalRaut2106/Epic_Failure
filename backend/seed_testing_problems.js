import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import User from './models/User.js';

const MONGODB_URI = 'mongodb://127.0.0.1:27017/codearena';

const seedProblems = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // Find or create a user for createdBy
        let user = await User.findOne();
        if (!user) {
            user = new User({
                username: 'admin_test1',
                email: 'admin_test1@example.com',
                password: 'password123',
                role: 'admin'
            });
            await user.save();
            console.log('Created a dummy user');
        }

        const testUserObjId = user._id;

        // Delete existing ones to avoid duplicates if re-running
        await Problem.deleteMany({ title: { $in: ['Print Hello World', 'Sum of Two Numbers'] } });

        const problem1 = new Problem({
            title: 'Print Hello World',
            description: 'Write a program that prints exactly "Hello World" (without quotes) to standard output.',
            difficulty: 'Easy',
            tags: ['Basics', 'Output'],
            companies: [],
            constraints: 'None',
            examples: [
                {
                    input: '',
                    output: 'Hello World',
                    explanation: 'Standard output should be exactly "Hello World"'
                }
            ],
            testCases: [
                {
                    input: ' ',
                    output: 'Hello World',
                    explanation: '',
                    isPublic: true
                }
            ],
            referenceSolution: [
                {
                    language: 'python',
                    completeCode: 'print("Hello World")'
                }
            ],
            codeTemplates: {
                cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    \n    return 0;\n}',
                java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n        \n    }\n}',
                python: '# Write your code here\n',
                c: '#include <stdio.h>\n\nint main() {\n    // Write your code here\n    \n    return 0;\n}'
            },
            timeLimit: 2000,
            memoryLimit: 256,
            createdBy: testUserObjId,
            visibility: 'public',
            isPublished: true
        });

        const problem2 = new Problem({
            title: 'Sum of Two Numbers',
            description: 'Write a program that reads two space-separated integers from standard input and prints their sum.',
            difficulty: 'Easy',
            tags: ['Math', 'Basics'],
            companies: [],
            constraints: '-1000 <= A, B <= 1000',
            examples: [
                {
                    input: '5 7',
                    output: '12',
                    explanation: '5 + 7 = 12'
                }
            ],
            testCases: [
                {
                    input: '5 7',
                    output: '12',
                    explanation: 'Test case with positive numbers',
                    isPublic: true
                },
                {
                    input: '-1 1',
                    output: '0',
                    explanation: 'Test case with positive and negative numbers',
                    isPublic: true
                },
                {
                    input: '-5 -5',
                    output: '-10',
                    explanation: '',
                    isPublic: false
                }
            ],
            referenceSolution: [
                {
                    language: 'python',
                    completeCode: 'a, b = map(int, input().split())\nprint(a + b)'
                }
            ],
            codeTemplates: {
                cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    // Read input and print sum\n    \n    return 0;\n}',
                java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        // Read input and print sum\n        \n    }\n}',
                python: '# Read input and print sum\n',
                c: '#include <stdio.h>\n\nint main() {\n    int a, b;\n    // Read input and print sum\n    \n    return 0;\n}'
            },
            timeLimit: 2000,
            memoryLimit: 256,
            createdBy: testUserObjId,
            visibility: 'public',
            isPublished: true
        });

        await problem1.save();
        console.log('Saved Problem 1: Print Hello World');

        await problem2.save();
        console.log('Saved Problem 2: Sum of Two Numbers');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding problems:', error);
        process.exit(1);
    }
};

seedProblems();
