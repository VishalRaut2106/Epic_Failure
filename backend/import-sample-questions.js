import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import User from './models/User.js';

const MONGODB_URI = 'mongodb://127.0.0.1:27017/codearena';
const QUESTIONS_DIR = 'v:/Epic_Failure/code_editor/sample-questions';

/**
 * Format input for stdin based on the JSON structure
 */
function formatToStdin(data) {
  if (Array.isArray(data)) {
    return data.map(item => {
      if (Array.isArray(item)) {
        // For array inputs, we might want to flatten them or join with spaces
        // If it's a matrix
        if (item.length > 0 && Array.isArray(item[0])) {
           return item.map(row => row.join(' ')).join('\n');
        }
        return item.join(' ');
      }
      return String(item);
    }).join('\n');
  }
  return String(data);
}

/**
 * Format expected output to string
 */
function formatToStdout(data) {
  if (Array.isArray(data)) {
    return data.join(' ');
  }
  if (typeof data === 'boolean') {
    return data ? 'true' : 'false';
  }
  return String(data);
}

const importQuestions = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected successfully.');

    // Find an admin user to assign as creator
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      admin = await User.findOne();
      if (!admin) {
        console.error('No users found in database. Please create a user first.');
        process.exit(1);
      }
      console.log(`No admin found, using user: ${admin.username}`);
    } else {
      console.log(`Using admin user: ${admin.username}`);
    }

    const files = fs.readdirSync(QUESTIONS_DIR).filter(f => f.endsWith('.json'));
    console.log(`Found ${files.length} question files in ${QUESTIONS_DIR}`);

    let count = 0;
    let skipped = 0;

    for (const file of files) {
      try {
        const filePath = path.join(QUESTIONS_DIR, file);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(fileContent);
        const q = data.question;

        if (!q || !q.title) {
          console.warn(`Skipping invalid file: ${file}`);
          continue;
        }

        // Check if problem already exists
        const existing = await Problem.findOne({ title: q.title });
        if (existing) {
          console.log(`Skipping existing problem: ${q.title}`);
          skipped++;
          continue;
        }

        // Difficulty mapping
        const diffMap = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
        const difficulty = diffMap[q.diff] || 'Easy';

        // Prepare test cases
        const testCases = (data.testcases || []).map((tc, index) => ({
          input: formatToStdin(tc.input),
          output: JSON.stringify(tc.expected), // Ensure it's a string
          explanation: '',
          isPublic: true // Make all public for now to ensure visibility
        }));

        // Prepare examples for the UI
        const examples = (q.examples || []).map(ex => ({
          input: ex.input,
          output: ex.output,
          explanation: (ex.explanations || []).join(' ')
        }));

        // Create new problem
        const problem = new Problem({
          title: q.title,
          description: q.prompt.join('\n\n'),
          difficulty: difficulty,
          tags: q.tags || [],
          constraints: (q.constraints || []).join('\n'),
          examples: examples,
          testCases: testCases,
          codeTemplates: {
            cpp: '#include <iostream>\n#include <vector>\n#include <string>\n\nusing namespace std;\n\nint main() {\n    // Solution here\n    return 0;\n}',
            python: 'import sys\n\ndef solve():\n    # Solution here\n    pass\n\nif __name__ == "__main__":\n    solve()',
            java: 'import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        // Solution here\n    }\n}',
            c: '#include <stdio.h>\n\nint main() {\n    // Solution here\n    return 0;\n}'
          },
          createdBy: admin._id,
          isPublished: true,
          visibility: 'public'
        });

        await problem.save();
        console.log(`Successfully imported: ${q.title}`);
        count++;
      } catch (err) {
        console.error(`Error importing ${file}:`, err.message);
      }
    }

    console.log(`\nImport Summary:`);
    console.log(`- Imported: ${count}`);
    console.log(`- Skipped (Duplicates): ${skipped}`);
    console.log(`- Total Files: ${files.length}\n`);

    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

importQuestions();
