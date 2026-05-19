/**
 * generateQuestions
 *
 * Orchestrates the question generation workflow:
 * 1. Validates API key and job title input
 * 2. Constructs a structured prompt for the LLM
 * 3. Calls the Google Gemini API directly from the browser
 * 4. Parses the numbered list response
 * 5. Renders results or displays error feedback
 *
 * Design decisions:
 * - Direct browser API calls eliminate backend complexity and deployment overhead.
 * - Runtime API key injection (never hardcoded) ensures credentials never leak to source control.
 * - Gemini-3-flash-preview provides the documented REST surface for this app's generation flow.
 * - Numbered list format enables deterministic parsing without complex JSON extraction.
 * - Structured error handling with user-friendly messages improves UX during failures.
 */
async function generateQuestions() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const jobTitle = document.getElementById('jobTitle').value.trim();
  const btn = document.getElementById('generateBtn');
  const loading = document.getElementById('loading');
  const results = document.getElementById('results');
  const errorMsg = document.getElementById('errorMsg');
  const apiDetails = document.getElementById('apiDetails');

  // ── Input validation ────────────────────────────────────────────────
  if (!apiKey) {
    showError('Please enter your Gemini API key above.');
    apiDetails.open = true;
    return;
  }

  // Detect non-Gemini API keys and warn user
  if (apiKey.startsWith('sk-') || apiKey.startsWith('key-') || apiKey.startsWith('sk_')) {
    showError('This appears to be an OpenAI (GPT) or Anthropic (Claude) API key. Please use a Google Gemini API key instead.');
    apiDetails.open = true;
    return;
  }

  if (!jobTitle) {
    showError('Please enter a job title before generating questions.');
    return;
  }

  // ── Reset UI state ──────────────────────────────────────────────────
  hideError();
  results.classList.remove('visible');
  loading.classList.add('visible');
  btn.disabled = true;

  try {
    // ── Build the prompt ──────────────────────────────────────────────
    // Structured prompt with clear role definition, output format specification,
    // and explicit constraints against generic questions. The numbered list
    // format enables reliable regex-based parsing without fragile JSON extraction.
    const systemPrompt = `You are an expert interviewer and talent acquisition specialist.
When given a job title, you MUST generate exactly 3 interview questions that are:
- Specific to the real responsibilities and challenges of that role
- A mix of behavioral, situational, and role-knowledge questions
- Concise (one sentence each), open-ended, and thought-provoking
- Free of generic questions like "tell me about yourself"

CRITICAL: Your response must ALWAYS be formatted as a numbered list with exactly 3 items, nothing else:
1. First interview question here
2. Second interview question here
3. Third interview question here

Do not add any text before or after this list. Do not explain. Only the 3 numbered questions.`;

    const userMessage = `${systemPrompt}\n\nJob title: ${jobTitle}`;

    // ── API call ─────────────────────────────────────────────────────
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: userMessage }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 1000,
        },
      }),
    });

    // ── Error handling for non-2xx responses ─────────────────────────
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const detail = errBody?.error?.message || `HTTP ${response.status}`;
      throw new Error(detail);
    }

    const data = await response.json();

    // ── Extract text from the response ──────────────────────────────
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) throw new Error('Empty response received from the API.');

    console.log('Raw API response:', rawText);

    // ── Parse the numbered list ──────────────────────────────────────
    // Extract questions by removing leading digit+dot patterns, trim whitespace,
    // filter empty lines, and cap output to 3 items as per prompt specification.
    const questions = rawText
      .split(/\n/)
      .map((line) => line.replace(/^\d+\.\s*/, '').trim())
      .filter((line) => line.length > 0)
      .slice(0, 3);

    console.log('Parsed questions:', questions);

    if (questions.length === 0) {
      throw new Error('Could not parse questions from the response. Please try again.');
    }

    // ── Render results ──────────────────────────────────────────────
    renderResults(jobTitle, questions);
  } catch (err) {
    showError(err.message || 'Something went wrong. Please check your API key and try again.');
  } finally {
    // Always restore UI regardless of success or failure
    loading.classList.remove('visible');
    btn.disabled = false;
  }
}

/**
 * renderResults
 * Injects question cards into the DOM and reveals the results section.
 */
function renderResults(jobTitle, questions) {
  const results = document.getElementById('results');
  const header = document.getElementById('resultsHeader');
  const list = document.getElementById('questionsList');

  header.textContent = `Interview questions for ${jobTitle}`;
  list.innerHTML = '';

  questions.forEach((q, i) => {
    const item = document.createElement('div');
    item.className = 'question-item';
    item.innerHTML = `
      <div class="question-num">${i + 1}</div>
      <p class="question-text">${escapeHtml(q)}</p>
    `;
    list.appendChild(item);
  });

  results.classList.add('visible');

  // Scroll the results into view smoothly
  results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * showError — displays a user-facing error message
 */
function showError(message) {
  const el = document.getElementById('errorMsg');
  el.textContent = message;
  el.classList.add('visible');
}

/**
 * hideError — clears any visible error message
 */
function hideError() {
  const el = document.getElementById('errorMsg');
  el.textContent = '';
  el.classList.remove('visible');
}

/**
 * escapeHtml
 * Prevents XSS by escaping user-controlled strings before inserting
 * them into innerHTML. Always sanitize dynamic content.
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// Allow submitting with the Enter key from the job title field
document.getElementById('jobTitle').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') generateQuestions();
});

