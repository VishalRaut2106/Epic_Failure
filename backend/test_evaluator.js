async function testEvaluators() {
  console.log("🚀 Testing /evaluate-code");
  try {
    const resCode = await fetch('http://localhost:5000/api/gemini/evaluate-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: "function add(a, b) { let sum = 0; for(let i=0; i<a; i++) sum++; for(let i=0; i<b; i++) sum++; return sum; }",
        reasoning: "I loop a times and then b times to add the numbers.",
        problemData: {
          title: "Add Two Numbers",
          difficulty: "Easy",
          description: "Write a function that adds two numbers together."
        }
      })
    });
    const codeResult = await resCode.json();
    console.log("✅ /evaluate-code result:\n", JSON.stringify(codeResult, null, 2));
  } catch(e) { console.error("❌ /evaluate-code failed:", e); }

  console.log("\n🚀 Testing /evaluate-review");
  try {
    const resReview = await fetch('http://localhost:5000/api/gemini/evaluate-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        feedback: "this code is ok but you can make it O(1) by simply doing a + b.",
        context: "function add(a, b) { let sum = 0; for(let i=0; i<a; i++) sum++; for(let i=0; i<b; i++) sum++; return sum; }"
      })
    });
    const reviewResult = await resReview.json();
    console.log("✅ /evaluate-review result:\n", JSON.stringify(reviewResult, null, 2));
  } catch(e) { console.error("❌ /evaluate-review failed:", e); }
}

testEvaluators();
