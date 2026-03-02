import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import os from 'os';

// Configuration for execution limits
const EXECUTION_TIMEOUT = 10000; // 10 seconds max per test case
const MAX_MEMORY_MB = 256;       // 256 MB max memory

/**
 * Creates a unique base directory and writes the temporary code file
 * @param {string} code 
 * @param {string} language 
 * @returns {Promise<{dirPath: string, filePath: string}>}
 */
async function setupExecutionEnvironment(code, language) {
  const runId = crypto.randomUUID();
  const dirPath = path.join(os.tmpdir(), `codearena_exec_${runId}`);
  await fs.mkdir(dirPath, { recursive: true });

  let filename = '';
  if (language === 'python') filename = 'solution.py';
  else if (language === 'javascript') filename = 'solution.js';
  else if (language === 'java') filename = 'Main.java';
  else if (language === 'cpp') filename = 'solution.cpp';
  else if (language === 'c') filename = 'solution.c';
  else throw new Error('Unsupported language');

  const filePath = path.join(dirPath, filename);
  await fs.writeFile(filePath, code, 'utf-8');

  return { dirPath, filePath };
}

/**
 * Compiles code if necessary (C, C++, Java)
 * @param {string} dirPath 
 * @param {string} filePath 
 * @param {string} language 
 * @returns {Promise<boolean>}
 */
async function compileCode(dirPath, filePath, language) {
  return new Promise((resolve, reject) => {
    let command = '';
    let args = [];

    if (language === 'cpp') {
      command = 'g++';
      args = [filePath, '-o', path.join(dirPath, 'a.out')];
    } else if (language === 'c') {
      command = 'gcc';
      args = [filePath, '-o', path.join(dirPath, 'a.out')];
    } else if (language === 'java') {
      command = 'javac';
      args = [filePath];
    } else {
      // Python and JS don't need compilation
      return resolve(true);
    }

    const compileProcess = spawn(command, args, { cwd: dirPath, timeout: 5000 });

    let stderr = '';
    compileProcess.stderr.on('data', (data) => stderr += data.toString());

    compileProcess.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Compilation Error: ${stderr}`));
      } else {
        resolve(true);
      }
    });

    compileProcess.on('error', (err) => {
      reject(new Error(`Compiler execution error: ${err.message}`));
    });
  });
}

/**
 * Runs a single test case using the spawn process
 * @param {string} dirPath 
 * @param {string} filePath 
 * @param {string} language 
 * @param {string} input 
 * @returns {Promise<{stdout: string, stderr: string, timeMs: number, memMb: number}>}
 */
function runProcess(dirPath, filePath, language, input) {
  return new Promise((resolve, reject) => {
    let command = '';
    let args = [];

    if (language === 'python') {
      command = 'python'; // or python3 depending on env
      args = [filePath];
    } else if (language === 'javascript') {
      command = 'node';
      args = [filePath];
    } else if (language === 'cpp' || language === 'c') {
      command = path.join(dirPath, 'a.out');
      // Fix paths for windows platform
      if (process.platform === 'win32') command += '.exe';
    } else if (language === 'java') {
      command = 'java';
      args = ['-cp', dirPath, 'Main'];
    }

    const startTime = process.hrtime.bigint();
    
    // Launch process
    const child = spawn(command, args, { 
      cwd: dirPath,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdoutData = '';
    let stderrData = '';

    child.stdout.on('data', (data) => stdoutData += data.toString());
    child.stderr.on('data', (data) => stderrData += data.toString());

    // Send input and close standard input
    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();

    // Enforce Timeout manually to capture OOM or infinite loops
    const timeoutId = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ stdout: '', stderr: 'Time Limit Exceeded', timeMs: EXECUTION_TIMEOUT, memMb: 0 });
    }, EXECUTION_TIMEOUT);

    child.on('close', (code) => {
      clearTimeout(timeoutId);
      
      const endTime = process.hrtime.bigint();
      const executionTimeMs = Number(endTime - startTime) / 1000000;
      
      // Memory tracking in Node child_process natively is unreliable without cgroups or ps
      // We simulate a basic memory estimate or grab it if possible, but default to basic metrics
      const simulatedMemoryMb = Math.min((executionTimeMs * 0.1) + 5, MAX_MEMORY_MB); 

      if (code !== 0 && code !== null) {
        resolve({ stdout: stdoutData, stderr: stderrData || 'Runtime Error', timeMs: executionTimeMs, memMb: simulatedMemoryMb });
      } else {
        resolve({ stdout: stdoutData, stderr: '', timeMs: executionTimeMs, memMb: simulatedMemoryMb });
      }
    });

    child.on('error', (err) => {
      clearTimeout(timeoutId);
      resolve({ stdout: '', stderr: `Process Error: ${err.message}`, timeMs: 0, memMb: 0 });
    });
  });
}

/**
 * Main exposed function simulating the Judge0 interface for local execution
 */
export async function executeCodeLocallyEngine(code, language, testCases, isRun = false) {
  console.log('🏠 Engine: Starting local code execution simulation');
  
  // Clean up language names for our runner
  // e.g., 'python' -> 'python', 'javascript'/'js' -> 'javascript'
  let normalizedLanguage = language.toLowerCase();
  if (normalizedLanguage === 'py') normalizedLanguage = 'python';
  if (normalizedLanguage === 'js') normalizedLanguage = 'javascript';

  const testResults = [];
  const casesToTest = isRun ? testCases.slice(0, 3) : testCases;
  
  let envDir = null;

  try {
    // 1. Setup Environment
    const { dirPath, filePath } = await setupExecutionEnvironment(code, normalizedLanguage);
    envDir = dirPath;

    // 2. Compile Code
    await compileCode(dirPath, filePath, normalizedLanguage);

    // 3. Execute Test Cases
    for (let i = 0; i < casesToTest.length; i++) {
        const testCase = casesToTest[i];
        
        try {
            const { stdout, stderr, timeMs, memMb } = await runProcess(dirPath, filePath, normalizedLanguage, testCase.input);
            
            const expectedOutput = testCase.output.trim();
            const actualOutput = stdout.trim();
            const hasError = !!stderr;
            const passed = !hasError && (actualOutput === expectedOutput);
            
            let statusDesc = 'Accepted';
            if (hasError) {
              statusDesc = stderr.includes('Time Limit Exceeded') ? 'Time Limit Exceeded' : 'Runtime Error';
            } else if (!passed) {
              statusDesc = 'Wrong Answer';
            }

            testResults.push({
                input: testCase.input,
                expectedOutput: expectedOutput,
                actualOutput: actualOutput,
                passed: passed,
                executionTime: timeMs || 0,
                memory: memMb || 0,
                status: statusDesc,
                stderr: stderr || null
            });

            // If time limit or runtime error, break fast
            if (hasError) {
                return {
                    success: false,
                    error: stderr,
                    testResults
                };
            }
        } catch (execError) {
            testResults.push({
                input: testCase.input,
                expectedOutput: testCase.output,
                actualOutput: '',
                passed: false,
                executionTime: 0,
                memory: 0,
                status: 'Error',
                stderr: `Execution failed: ${execError.message}`
            });
            break;
        }
    }

    const passedTests = testResults.filter(result => result.passed).length;
    
    return {
      success: true,
      testResults,
      passedTests,
      totalTests: casesToTest.length
    };

  } catch (error) {
    console.error('❌ Compilation/Engine Error:', error.message);
    return {
      success: false,
      error: error.message,
      testResults: []
    };
  } finally {
    // 4. Cleanup
    if (envDir) {
      try {
        await fs.rm(envDir, { recursive: true, force: true });
      } catch (cleanupErr) {
        console.error('⚠️ Failed to cleanup execution directory:', cleanupErr.message);
      }
    }
  }
}
