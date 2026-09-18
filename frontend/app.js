// ==========================================================================
// StudySnap AI v2.0 - Frontend Application Controller
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {

  const API_BASE_URL = window.location.origin.includes('http') 
    ? window.location.origin 
    : 'http://localhost:8000';

  // --- Theme Management ---
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const themeLabel = document.getElementById('themeLabel');

  function initTheme() {
    const savedTheme = localStorage.getItem('studySnapTheme') || 'dark';
    setTheme(savedTheme);
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('studySnapTheme', theme);
    if (theme === 'light') {
      themeIcon.textContent = '☀️';
      themeLabel.textContent = 'Light';
    } else {
      themeIcon.textContent = '🌙';
      themeLabel.textContent = 'Dark';
    }
  }

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  initTheme();

  // --- DOM Elements ---
  const modeBadge = document.getElementById('modeBadge');
  const modeText = document.getElementById('modeText');
  const historyBtn = document.getElementById('historyBtn');
  const historyCountBadge = document.getElementById('historyCountBadge');

  const inputSection = document.getElementById('inputSection');
  const notesInput = document.getElementById('notesInput');
  const charCount = document.getElementById('charCount');
  const generateBtn = document.getElementById('generateBtn');
  const errorAlert = document.getElementById('errorAlert');
  const errorMessage = document.getElementById('errorMessage');
  const presetButtons = document.querySelectorAll('.btn-preset');
  const diffButtons = document.querySelectorAll('.btn-diff');
  const numQuestionsSelect = document.getElementById('numQuestionsSelect');
  const timerToggle = document.getElementById('timerToggle');

  const viewTabs = document.getElementById('viewTabs');
  const tabQuiz = document.getElementById('tabQuiz');
  const tabFlashcards = document.getElementById('tabFlashcards');
  const flashcardCountBadge = document.getElementById('flashcardCountBadge');

  const quizSection = document.getElementById('quizSection');
  const currentQIndex = document.getElementById('currentQIndex');
  const totalQCount = document.getElementById('totalQCount');
  const timerDisplay = document.getElementById('timerDisplay');
  const progressBarFill = document.getElementById('progressBarFill');
  const quizModeIndicator = document.getElementById('quizModeIndicator');
  const questionText = document.getElementById('questionText');
  const optionsContainer = document.getElementById('optionsContainer');
  const explanationBox = document.getElementById('explanationBox');
  const explanationText = document.getElementById('explanationText');
  const nextBtn = document.getElementById('nextBtn');

  const flashcardsSection = document.getElementById('flashcardsSection');
  const fcCurrentIndex = document.getElementById('fcCurrentIndex');
  const fcTotalCount = document.getElementById('fcTotalCount');
  const flashcardElement = document.getElementById('flashcardElement');
  const flashcardInner = flashcardElement.querySelector('.flashcard-inner');
  const fcFrontText = document.getElementById('fcFrontText');
  const fcBackText = document.getElementById('fcBackText');
  const fcPrevBtn = document.getElementById('fcPrevBtn');
  const fcFlipBtn = document.getElementById('fcFlipBtn');
  const fcNextBtn = document.getElementById('fcNextBtn');

  const resultsSection = document.getElementById('resultsSection');
  const scorePercentage = document.getElementById('scorePercentage');
  const correctScore = document.getElementById('correctScore');
  const totalScoreCount = document.getElementById('totalScoreCount');
  const resultTitle = document.getElementById('resultTitle');
  const resultSubtitle = document.getElementById('resultSubtitle');
  const statCorrect = document.getElementById('statCorrect');
  const statIncorrect = document.getElementById('statIncorrect');
  const statAccuracy = document.getElementById('statAccuracy');
  const retakeBtn = document.getElementById('retakeBtn');
  const retryIncorrectBtn = document.getElementById('retryIncorrectBtn');
  const viewFcFromResultsBtn = document.getElementById('viewFcFromResultsBtn');
  const newQuizBtn = document.getElementById('newQuizBtn');

  const historyModal = document.getElementById('historyModal');
  const closeHistoryBtn = document.getElementById('closeHistoryBtn');
  const historyList = document.getElementById('historyList');

  // --- Preset Notes Data ---
  const SAMPLE_NOTES = {
    biology: `Photosynthesis is the chemical process by which green plants convert light energy into chemical energy stored in glucose. It occurs inside chloroplasts using chlorophyll. Equation: 6CO2 + 6H2O + light -> C6H12O6 + 6O2. Light-dependent reactions happen in thylakoid membranes generating ATP and NADPH, while light-independent reactions (Calvin Cycle) happen in the stroma synthesizing glucose.`,
    cs: `An algorithm is a step-by-step procedure for computational problem solving. Linear search examines elements sequentially with O(n) runtime. Binary search operates on sorted arrays by repeatedly halving the search space with O(log n) time complexity. QuickSort uses divide-and-conquer with an average O(n log n) runtime. Hash tables offer O(1) average lookup performance.`,
    history: `The Industrial Revolution originated in Great Britain during the mid-18th century, shifting agrarian economies to mechanized industrial manufacturing. James Watt's steam engine powered factory machinery and locomotives. Urbanization rapidly increased as workers moved to factory cities. The factory system led to mass production and early labor regulations.`
  };

  // --- State Variables ---
  let activeDifficulty = 'medium';
  let currentQuestions = [];
  let currentFlashcards = [];
  let userAnswers = []; // stores selected index per question
  let activeQuestionIndex = 0;
  let activeFcIndex = 0;
  let activeEngineMode = 'demo';
  let timerInterval = null;
  let timerSecondsLeft = 300; // 5 mins

  // --- Health Check ---
  async function checkHealth() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      if (response.ok) {
        const data = await response.json();
        activeEngineMode = data.mode;
        updateEngineBadge(data.mode, data.has_api_key);
      } else {
        updateEngineBadge('demo', false);
      }
    } catch (err) {
      console.warn('Backend connection failed, defaulting to Demo Mode.');
      updateEngineBadge('demo', false);
    }
  }

  function updateEngineBadge(mode, hasKey) {
    if (mode === 'ai' && hasKey) {
      modeBadge.className = 'badge badge-ai';
      modeText.textContent = '⚡ AI Powered';
    } else {
      modeBadge.className = 'badge badge-demo';
      modeText.textContent = '💡 Demo Mode';
    }
  }

  checkHealth();
  updateHistoryBadge();

  // --- Input Controls & Handlers ---
  notesInput.addEventListener('input', () => {
    const len = notesInput.value.length;
    charCount.textContent = `${len} char${len === 1 ? '' : 's'}`;
    if (len >= 10) hideError();
  });

  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset');
      if (SAMPLE_NOTES[key]) {
        notesInput.value = SAMPLE_NOTES[key];
        notesInput.dispatchEvent(new Event('input'));
        notesInput.focus();
      }
    });
  });

  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      diffButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeDifficulty = btn.getAttribute('data-diff');
    });
  });

  function showError(msg) {
    errorMessage.textContent = msg;
    errorAlert.classList.remove('hidden');
  }

  function hideError() {
    errorAlert.classList.add('hidden');
  }

  // --- API Call & Generation ---
  generateBtn.addEventListener('click', async () => {
    const notes = notesInput.value.trim();

    if (!notes || notes.length < 10) {
      showError('Please paste at least 10 characters of study notes to generate your quiz.');
      return;
    }

    hideError();
    setLoadingState(true);

    const numQ = parseInt(numQuestionsSelect.value, 10) || 5;

    try {
      const response = await fetch(`${API_BASE_URL}/api/generate-quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: notes,
          num_questions: numQ,
          difficulty: activeDifficulty
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to generate quiz questions.');
      }

      if (!data.questions || data.questions.length === 0) {
        throw new Error('No quiz questions generated. Try pasting more descriptive notes.');
      }

      currentQuestions = data.questions;
      currentFlashcards = data.flashcards || [];
      activeEngineMode = data.mode;
      userAnswers = new Array(currentQuestions.length).fill(null);

      // Save initial quiz to local history
      saveQuizToHistory(notes, activeDifficulty, currentQuestions, currentFlashcards);

      // Show View Tabs & Start Quiz
      viewTabs.classList.remove('hidden');
      flashcardCountBadge.textContent = currentFlashcards.length;
      switchViewTab('quiz');
      startQuiz();

    } catch (err) {
      console.error('Quiz Generation Error:', err);
      showError(err.message || 'An error occurred while communicating with the server.');
    } finally {
      setLoadingState(false);
    }
  });

  function setLoadingState(isLoading) {
    const btnText = generateBtn.querySelector('.btn-text');
    const spinner = generateBtn.querySelector('.spinner');

    if (isLoading) {
      generateBtn.disabled = true;
      btnText.textContent = 'Generating Package...';
      spinner.classList.remove('hidden');
    } else {
      generateBtn.disabled = false;
      btnText.textContent = '✨ Generate Quiz & Flashcards';
      spinner.classList.add('hidden');
    }
  }

  // --- View Tabs Switcher ---
  tabQuiz.addEventListener('click', () => switchViewTab('quiz'));
  tabFlashcards.addEventListener('click', () => switchViewTab('flashcards'));

  function switchViewTab(tab) {
    if (tab === 'quiz') {
      tabQuiz.classList.add('active');
      tabFlashcards.classList.remove('active');
      flashcardsSection.classList.add('hidden');
      if (resultsSection.classList.contains('hidden')) {
        quizSection.classList.remove('hidden');
      }
    } else {
      tabFlashcards.classList.add('active');
      tabQuiz.classList.remove('active');
      quizSection.classList.add('hidden');
      resultsSection.classList.add('hidden');
      flashcardsSection.classList.remove('hidden');
      renderFlashcard(activeFcIndex);
    }
  }

  // --- Quiz Play Logic ---
  function startQuiz() {
    activeQuestionIndex = 0;
    userAnswers = new Array(currentQuestions.length).fill(null);

    inputSection.classList.add('hidden');
    resultsSection.classList.add('hidden');
    quizSection.classList.remove('hidden');

    quizModeIndicator.textContent = activeEngineMode === 'ai' 
      ? `⚡ AI (${activeDifficulty.toUpperCase()})` 
      : `💡 Demo (${activeDifficulty.toUpperCase()})`;

    // Timer Setup
    if (timerToggle.checked) {
      timerDisplay.classList.remove('hidden');
      startTimer(300); // 5 minutes
    } else {
      timerDisplay.classList.add('hidden');
      stopTimer();
    }

    renderQuestion(activeQuestionIndex);
  }

  function renderQuestion(index) {
    const qData = currentQuestions[index];
    const total = currentQuestions.length;

    explanationBox.classList.add('hidden');
    nextBtn.disabled = userAnswers[index] === null;

    currentQIndex.textContent = index + 1;
    totalQCount.textContent = total;
    const progressPercent = ((index + 1) / total) * 100;
    progressBarFill.style.width = `${progressPercent}%`;

    questionText.textContent = `${index + 1}. ${qData.question}`;

    optionsContainer.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];

    qData.options.forEach((optText, optIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.innerHTML = `
        <span class="option-letter">${letters[optIdx]}</span>
        <span class="option-text">${escapeHtml(optText)}</span>
      `;

      if (userAnswers[index] !== null) {
        btn.classList.add('answered');
        btn.disabled = true;
        if (optIdx === qData.answer_index) btn.classList.add('correct');
        else if (optIdx === userAnswers[index]) btn.classList.add('incorrect');
      }

      btn.addEventListener('click', () => handleOptionSelect(index, optIdx, qData.answer_index, qData.explanation));
      optionsContainer.appendChild(btn);
    });

    if (userAnswers[index] !== null) {
      explanationText.textContent = qData.explanation || 'Correct based on your notes.';
      explanationBox.classList.remove('hidden');
    }

    nextBtn.textContent = (index === total - 1) ? 'View Results 🏆' : 'Next Question ➡️';
  }

  function handleOptionSelect(qIndex, selectedIndex, correctIndex, explanation) {
    userAnswers[qIndex] = selectedIndex;

    const optionBtns = optionsContainer.querySelectorAll('.option-btn');
    optionBtns.forEach((btn, idx) => {
      btn.classList.add('answered');
      btn.disabled = true;
      if (idx === correctIndex) btn.classList.add('correct');
      else if (idx === selectedIndex) btn.classList.add('incorrect');
    });

    explanationText.textContent = explanation || 'Correct based on your notes.';
    explanationBox.classList.remove('hidden');

    nextBtn.disabled = false;
  }

  nextBtn.addEventListener('click', () => {
    activeQuestionIndex++;
    if (activeQuestionIndex < currentQuestions.length) {
      renderQuestion(activeQuestionIndex);
    } else {
      finishQuiz();
    }
  });

  // --- Timer Controls ---
  function startTimer(seconds) {
    stopTimer();
    timerSecondsLeft = seconds;
    updateTimerUI();

    timerInterval = setInterval(() => {
      timerSecondsLeft--;
      updateTimerUI();

      if (timerSecondsLeft <= 0) {
        stopTimer();
        alert('⏱️ Time is up! Submitting your quiz now.');
        finishQuiz();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    timerDisplay.classList.remove('warning-pulse');
  }

  function updateTimerUI() {
    const mins = Math.floor(timerSecondsLeft / 60);
    const secs = timerSecondsLeft % 60;
    const format = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    timerDisplay.textContent = `⏱️ ${format}`;

    if (timerSecondsLeft <= 30) {
      timerDisplay.classList.add('warning-pulse');
    }
  }

  // --- Quiz Completion & Score Summary ---
  function finishQuiz() {
    stopTimer();
    quizSection.classList.add('hidden');
    resultsSection.classList.remove('hidden');

    let correctCount = 0;
    currentQuestions.forEach((q, idx) => {
      if (userAnswers[idx] === q.answer_index) correctCount++;
    });

    const total = currentQuestions.length;
    const incorrectCount = total - correctCount;
    const percentage = Math.round((correctCount / total) * 100);

    scorePercentage.textContent = `${percentage}%`;
    correctScore.textContent = correctCount;
    totalScoreCount.textContent = total;

    statCorrect.textContent = correctCount;
    statIncorrect.textContent = incorrectCount;
    statAccuracy.textContent = `${percentage}%`;

    const scoreCircleOuter = document.querySelector('.score-circle-outer');
    let color = '#2563eb';
    if (percentage >= 80) color = '#059669';
    else if (percentage < 60) color = '#dc2626';

    scoreCircleOuter.style.background = `conic-gradient(${color} ${percentage}%, #e2e8f0 ${percentage}%)`;

    if (percentage === 100) {
      resultTitle.textContent = '🎯 Perfect Score!';
      resultSubtitle.textContent = 'Mastery achieved! You correctly answered every question.';
    } else if (percentage >= 80) {
      resultTitle.textContent = '🌟 Great Job!';
      resultSubtitle.textContent = 'You have a strong understanding of these study notes.';
    } else if (percentage >= 60) {
      resultTitle.textContent = '📚 Good Effort!';
      resultSubtitle.textContent = 'Review your notes once more to lock in key details.';
    } else {
      resultTitle.textContent = '💡 Keep Practicing!';
      resultSubtitle.textContent = 'Reread the notes or try studying flashcards.';
    }

    // Toggle "Retry Incorrect" button visibility
    if (incorrectCount > 0) {
      retryIncorrectBtn.classList.remove('hidden');
    } else {
      retryIncorrectBtn.classList.add('hidden');
    }
  }

  // --- Flashcard Controller ---
  function renderFlashcard(index) {
    if (!currentFlashcards || currentFlashcards.length === 0) return;

    activeFcIndex = index;
    const fc = currentFlashcards[index];
    const total = currentFlashcards.length;

    fcCurrentIndex.textContent = index + 1;
    fcTotalCount.textContent = total;

    // Reset flip
    flashcardInner.classList.remove('flipped');

    fcFrontText.textContent = fc.front;
    fcBackText.textContent = fc.back;

    fcPrevBtn.disabled = index === 0;
    fcNextBtn.disabled = index === total - 1;
  }

  flashcardElement.addEventListener('click', () => {
    flashcardInner.classList.toggle('flipped');
  });

  fcFlipBtn.addEventListener('click', () => {
    flashcardInner.classList.toggle('flipped');
  });

  fcPrevBtn.addEventListener('click', () => {
    if (activeFcIndex > 0) renderFlashcard(activeFcIndex - 1);
  });

  fcNextBtn.addEventListener('click', () => {
    if (activeFcIndex < currentFlashcards.length - 1) renderFlashcard(activeFcIndex + 1);
  });

  viewFcFromResultsBtn.addEventListener('click', () => {
    switchViewTab('flashcards');
  });

  // --- Retake & Retry Handlers ---
  retakeBtn.addEventListener('click', () => {
    resultsSection.classList.add('hidden');
    startQuiz();
  });

  retryIncorrectBtn.addEventListener('click', () => {
    // Filter only missed questions
    const missedQuestions = [];
    currentQuestions.forEach((q, idx) => {
      if (userAnswers[idx] !== q.answer_index) {
        missedQuestions.push(q);
      }
    });

    if (missedQuestions.length > 0) {
      currentQuestions = missedQuestions;
      resultsSection.classList.add('hidden');
      startQuiz();
    }
  });

  newQuizBtn.addEventListener('click', () => {
    stopTimer();
    viewTabs.classList.add('hidden');
    resultsSection.classList.add('hidden');
    quizSection.classList.add('hidden');
    flashcardsSection.classList.add('hidden');
    inputSection.classList.remove('hidden');
    notesInput.value = '';
    charCount.textContent = '0 chars';
    hideError();
    notesInput.focus();
  });

  // --- LocalStorage Recent Quiz History (Latest 5) ---
  function saveQuizToHistory(notes, difficulty, questions, flashcards) {
    let history = getHistory();
    const newEntry = {
      id: Date.now(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      snippet: notes.substring(0, 45) + '...',
      difficulty: difficulty,
      numQuestions: questions.length,
      questions: questions,
      flashcards: flashcards
    };

    history.unshift(newEntry);
    if (history.length > 5) history = history.slice(0, 5); // Keep latest 5

    localStorage.setItem('studySnapHistory', JSON.stringify(history));
    updateHistoryBadge();
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem('studySnapHistory')) || [];
    } catch (e) {
      return [];
    }
  }

  function updateHistoryBadge() {
    const history = getHistory();
    historyCountBadge.textContent = history.length;
  }

  historyBtn.addEventListener('click', () => {
    renderHistoryModal();
    historyModal.classList.remove('hidden');
  });

  closeHistoryBtn.addEventListener('click', () => {
    historyModal.classList.add('hidden');
  });

  historyModal.addEventListener('click', (e) => {
    if (e.target === historyModal) historyModal.classList.add('hidden');
  });

  function renderHistoryModal() {
    const history = getHistory();
    historyList.innerHTML = '';

    if (history.length === 0) {
      historyList.innerHTML = '<p class="text-muted" style="text-align:center; padding:20px;">No saved quizzes yet. Generate your first quiz!</p>';
      return;
    }

    history.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <div class="history-info">
          <h4>${escapeHtml(item.snippet)}</h4>
          <p>Diff: ${item.difficulty.toUpperCase()} &bull; ${item.numQuestions} Qs &bull; ${item.date}</p>
        </div>
        <span class="history-score">Reload ➡️</span>
      `;

      div.addEventListener('click', () => {
        currentQuestions = item.questions;
        currentFlashcards = item.flashcards || [];
        activeDifficulty = item.difficulty;
        userAnswers = new Array(currentQuestions.length).fill(null);

        historyModal.classList.add('hidden');
        viewTabs.classList.remove('hidden');
        flashcardCountBadge.textContent = currentFlashcards.length;
        switchViewTab('quiz');
        startQuiz();
      });

      historyList.appendChild(div);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

});
