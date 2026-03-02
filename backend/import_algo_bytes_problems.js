import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import User from './models/User.js';

const MONGODB_URI = 'mongodb://127.0.0.1:27017/codearena';
const ALGO_BYTES_DIR = 'v:/Epic_Failure/algo-bytes-main/sample-questions';

// Helper to format algo-bytes JSON inputs to standard stdin
function formatToStdin(data) {
    if (Array.isArray(data)) {
        // If it's a 2D array or mixed, format each
        return data.map(item => {
            if (Array.isArray(item)) {
                // Return length followed by space-separated elements if it's a flat array
                // For simplicity in CP, array length then elements
                if (item.length === 0) return '0';
                if (!Array.isArray(item[0])) {
                    return `${item.length}\n${item.join(' ')}`;
                }
                // If it's a 2D matrix
                return `${item.length} ${item[0].length}\n` + item.map(row => row.join(' ')).join('\n');
            }
            if (typeof item === 'string') return item;
            if (typeof item === 'object') return JSON.stringify(item); // Fallback for complex
            return String(item);
        }).join('\n');
    }
    return String(data);
}

function formatToStdout(data) {
    if (Array.isArray(data)) {
        if (data.length === 0) return '';
        if (!Array.isArray(data[0])) return data.join(' ');
        return data.map(row => row.join(' ')).join('\n');
    }
    if (typeof data === 'boolean') return data ? 'true' : 'false';
    return String(data);
}

const importProblems = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // Find an admin user to attach to
        let user = await User.findOne({ role: 'admin' });
        if (!user) user = await User.findOne(); // grab any if no admin
        const adminId = user ? user._id : new mongoose.Types.ObjectId();

        const files = fs.readdirSync(ALGO_BYTES_DIR).filter(f => f.endsWith('.json'));
        console.log(`Found ${files.length} problem files.`);

        let successCount = 0;

        for (const file of files) {
            try {
                const rawData = fs.readFileSync(path.join(ALGO_BYTES_DIR, file), 'utf-8');
                const parsed = JSON.parse(rawData);
                const q = parsed.question;

                // Make sure we don't insert duplicate titles
                const existing = await Problem.findOne({ title: q.title });
                if (existing) {
                    console.log(`Skipping duplicate: ${q.title}`);
                    continue;
                }

                // Map difficult 1,2,3 to Easy, Medium, Hard
                const diffMap = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
                const difficulty = diffMap[q.diff] || 'Medium';

                // Map test cases
                const testCases = (parsed.testcases || []).map((tc, idx) => {
                    return {
                        input: formatToStdin(tc.input),
                        output: formatToStdout(tc.expected),
                        explanation: '',
                        isPublic: idx < 2 // First 2 cases public, rest hidden
                    };
                });

                // Generate a standard template comment block
                const commentBlock = `// Read inputs from standard input\n// Given arguments: ${q.functionArguments ? q.functionArguments.join(', ') : 'args'}\n`;

                const newConfig = new Problem({
                    title: q.title,
                    description: q.prompt.join('\n\n'),
                    difficulty: difficulty,
                    tags: q.tags || [],
                    companies: [],
                    constraints: (q.constraints || []).join('\n'),
                    examples: (q.examples || []).map(ex => ({
                        input: ex.input || '',
                        output: ex.output || '',
                        explanation: (ex.explanations || []).join(' ')
                    })),
                    testCases: testCases,
                    referenceSolution: [],
                    codeTemplates: {
                        cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    ${commentBlock}    // Write your code here\n    \n    return 0;\n}`,
                        java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        ${commentBlock}        // Write your code here\n        \n    }\n}`,
                        python: `import sys\n\n${commentBlock}# Write your code here\n`,
                        c: `#include <stdio.h>\n\nint main() {\n    ${commentBlock}    // Write your code here\n    \n    return 0;\n}`
                    },
                    timeLimit: 2000,
                    memoryLimit: 256,
                    createdBy: adminId,
                    visibility: 'public',
                    isPublished: true
                });

                await newConfig.save();
                successCount++;
                console.log(`✅ Imported: ${q.title}`);

            } catch (err) {
                console.error(`❌ Failed parsing file ${file}:`, err.message);
            }
        }

        console.log(`\n🎉 Successfully imported ${successCount} out of ${files.length} problems!`);
        process.exit(0);

    } catch (error) {
        console.error('Database Connection Error:', error);
        process.exit(1);
    }
};

importProblems();
