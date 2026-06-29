// ==================== STATE ====================
let currentUser = null;
let currentSet = null;
let currentPlayMode = 'flashcard';
let currentCardIndex = 0;
let flipped = false;
let selectedMode = 'classic';
let selectedSetForHost = null;
let selectedSetForOptions = null;
let matchSelections = [];
let matchPairs = [];
let matchMatched = 0;
let quizCurrent = 0;
let quizScore = 0;
let writeCurrent = 0;
let writeScore = 0;
let activityLog = [];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  loadUser();
  initDiscoverSets();
  renderAll();

  // Game mode card selection
  document.querySelectorAll('.game-mode-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.game-mode-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedMode = card.dataset.mode;
    });
  });

  // Close user menu when clicking outside
  document.addEventListener('click', (e) => {
    const btn = document.getElementById('avatar-btn');
    const menu = document.getElementById('user-menu');
    if (menu && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
      menu.classList.remove('show');
    }
  });

  // Enter key on write input
  const writeInput = document.getElementById('write-input');
  if (writeInput) {
    writeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') checkWrite();
    });
  }
});

// ==================== NAVIGATION ====================
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId)?.classList.add('active');
  window.scrollTo(0, 0);

  // Auto-add 2 starter cards when opening create page
  if (pageId === 'page-create-set') {
    setTimeout(() => {
      const container = document.getElementById('cards-container');
      if (container && container.children.length === 0) {
        addCard();
        addCard();
      }
    }, 0);
  }
}

function showSection(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-' + sectionId)?.classList.add('active');
  document.querySelectorAll('.sidebar-link').forEach(l => {
    l.classList.remove('active');
    if (l.dataset.section === sectionId) l.classList.add('active');
  });
  toggleUserMenu(false);
  renderAll();
}

// ==================== AUTH ====================
function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  if (!email || !pass) { showToast('Please fill all fields'); return; }

  const user = JSON.parse(localStorage.getItem('sb_user') || '{}');
  if (user.email === email && user.password === pass) {
    currentUser = user;
    localStorage.setItem('sb_current', JSON.stringify(user));
    showPage('page-dashboard');
    showSection('home');
    renderAll();
    showToast('Welcome back, ' + user.username + '!');
  } else {
    showToast('Invalid credentials');
  }
}

function doSignup() {
  const username = document.getElementById('signup-username').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass = document.getElementById('signup-pass').value;
  if (!username || !email || !pass) { showToast('Please fill all fields'); return; }
  if (pass.length < 6) { showToast('Password must be at least 6 characters'); return; }

  const user = { username, email, password: pass };
  localStorage.setItem('sb_user', JSON.stringify(user));
  localStorage.setItem('sb_current', JSON.stringify(user));
  currentUser = user;
  initDefaultData();
  showPage('page-dashboard');
  showSection('home');
  renderAll();
  showToast('Account created! Welcome, ' + username + '!');
}

function doLogout() {
  currentUser = null;
  localStorage.removeItem('sb_current');
  showPage('page-landing');
  showToast('Logged out successfully');
}

function loadUser() {
  const saved = localStorage.getItem('sb_current');
  if (saved) {
    currentUser = JSON.parse(saved);
    showPage('page-dashboard');
    showSection('home');
  }
}

function toggleUserMenu(force) {
  const menu = document.getElementById('user-menu');
  if (typeof force === 'boolean') {
    menu.classList.toggle('show', force);
  } else {
    menu.classList.toggle('show');
  }
}

// ==================== DATA ====================
function initDefaultData() {
  if (!localStorage.getItem('sb_sets')) {
    const defaultSets = [
      {
        id: Date.now() + 1,
        title: 'Biology: Cell Structure',
        description: 'Learn the parts of a cell',
        public: true,
        cards: [
          {term: 'Nucleus', definition: 'The control center of the cell containing DNA'},
          {term: 'Mitochondria', definition: 'Powerhouse of the cell, produces ATP'},
          {term: 'Ribosome', definition: 'Makes proteins by assembling amino acids'},
          {term: 'Cell Membrane', definition: 'Protective barrier that controls what enters and exits'},
          {term: 'Cytoplasm', definition: 'Gel-like fluid inside the cell where organelles float'}
        ],
        createdAt: new Date().toISOString(),
        owner: currentUser?.email || 'demo'
      },
      {
        id: Date.now() + 2,
        title: 'World Capitals',
        description: 'Capital cities of the world',
        public: true,
        cards: [
          {term: 'France', definition: 'Paris'},
          {term: 'Japan', definition: 'Tokyo'},
          {term: 'Brazil', definition: 'Brasília'},
          {term: 'Egypt', definition: 'Cairo'},
          {term: 'Australia', definition: 'Canberra'}
        ],
        createdAt: new Date().toISOString(),
        owner: currentUser?.email || 'demo'
      }
    ];
    localStorage.setItem('sb_sets', JSON.stringify(defaultSets));
  }
  if (!localStorage.getItem('sb_stats')) {
    localStorage.setItem('sb_stats', JSON.stringify({
      streak: 3, correct: 42, games: 8, wins: 3, accuracy: 78
    }));
  }
  if (!localStorage.getItem('sb_blooks')) {
    localStorage.setItem('sb_blooks', JSON.stringify(['fox','panda','butterfly']));
  }
  if (!localStorage.getItem('sb_coins')) {
    localStorage.setItem('sb_coins', '150');
  }
  if (!localStorage.getItem('sb_activity')) {
    localStorage.setItem('sb_activity', JSON.stringify([
      {text: 'Played Biology: Cell Structure', time: '2 hours ago'},
      {text: 'Created World Capitals set', time: '1 day ago'}
    ]));
  }
}

function getSets() {
  return JSON.parse(localStorage.getItem('sb_sets') || '[]');
}

function saveSets(sets) {
  localStorage.setItem('sb_sets', JSON.stringify(sets));
}

function getStats() {
  return JSON.parse(localStorage.getItem('sb_stats') || '{}');
}

function saveStats(stats) {
  localStorage.setItem('sb_stats', JSON.stringify(stats));
}

function getBlooks() {
  return JSON.parse(localStorage.getItem('sb_blooks') || '[]');
}

function getCoins() {
  return parseInt(localStorage.getItem('sb_coins') || '0');
}

function getActivity() {
  return JSON.parse(localStorage.getItem('sb_activity') || '[]');
}

function addActivity(text) {
  const act = getActivity();
  act.unshift({text, time: 'Just now'});
  localStorage.setItem('sb_activity', JSON.stringify(act.slice(0, 20)));
}

// ==================== RENDERING ====================
function renderAll() {
  if (!currentUser) return;
  document.getElementById('dash-username').textContent = currentUser.username;
  document.getElementById('menu-username').textContent = currentUser.username;
  document.getElementById('menu-email').textContent = currentUser.email;
  document.getElementById('avatar-letter').textContent = currentUser.username.charAt(0).toUpperCase();

  renderSets();
  renderRecentSets();
  renderDiscover();
  renderHostSets();
  renderBlooks();
  renderStats();
  renderAchievements();
  renderActivity();
}

function renderSets() {
  const sets = getSets().filter(s => s.owner === currentUser.email);
  const grid = document.getElementById('my-sets-grid');
  const empty = document.getElementById('my-sets-empty');
  if (!grid) return;
  if (!sets.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';
  grid.innerHTML = sets.map(s => createSetCardHTML(s)).join('');
}

function renderRecentSets() {
  const sets = getSets().filter(s => s.owner === currentUser.email).slice(0, 3);
  const grid = document.getElementById('recent-sets-grid');
  if (grid) grid.innerHTML = sets.map(s => createSetCardHTML(s)).join('');
}

function renderDiscover() {
  const sets = getSets().filter(s => s.public);
  const grid = document.getElementById('discover-grid');
  if (grid) grid.innerHTML = sets.map(s => createSetCardHTML(s)).join('');
}

function renderHostSets() {
  const sets = getSets().filter(s => s.owner === currentUser.email);
  const container = document.getElementById('host-sets-list');
  if (!container) return;
  if (!sets.length) {
    container.innerHTML = '<p class="empty-hint">Create a set first!</p>';
    return;
  }
  container.innerHTML = sets.map(s => `
    <div class="set-card" style="padding:1rem;margin-bottom:0.5rem;animation:none" onclick="selectHostSet(${s.id}, this)">
      <div class="set-card-title">${escapeHtml(s.title)}</div>
      <div class="set-card-meta">${s.cards.length} cards</div>
    </div>
  `).join('');
}

function selectHostSet(id, el) {
  selectedSetForHost = id;
  document.querySelectorAll('.host-sets-list .set-card').forEach(c => {
    c.style.borderColor = '';
    c.style.boxShadow = '';
  });
  el.style.borderColor = 'var(--primary)';
  el.style.boxShadow = '0 0 0 3px rgba(108, 99, 255, 0.2)';
}

function createSetCardHTML(s) {
  return `
    <div class="set-card" onclick="openSetOptions(${s.id})">
      <div class="set-card-title">${escapeHtml(s.title)}</div>
      <div class="set-card-meta">${s.cards.length} cards • ${s.public ? '🌎 Public' : '🔒 Private'}</div>
    </div>
  `;
}

function renderBlooks() {
  const unlocked = getBlooks();
  const allBlooks = [
    {id:'fox', emoji:'🦊', name:'Foxy', color:'#6C63FF'},
    {id:'panda', emoji:'🐼', name:'Panda', color:'#FF6584'},
    {id:'butterfly', emoji:'🦋', name:'Flutter', color:'#43D9B8'},
    {id:'frog', emoji:'🐸', name:'Froggy', color:'#FFB347'},
    {id:'lion', emoji:'🦁', name:'Leo', color:'#FF6B6B'},
    {id:'octopus', emoji:'🐙', name:'Octo', color:'#4ECDC4'},
    {id:'unicorn', emoji:'🦄', name:'Uni', color:'#D946EF'},
    {id:'dragon', emoji:'🐲', name:'Draco', color:'#F97316'},
    {id:'robot', emoji:'🤖', name:'Bot', color:'#64748B'},
    {id:'alien', emoji:'👽', name:'Zorp', color:'#84CC16'},
    {id:'ghost', emoji:'👻', name:'Boo', color:'#A855F7'},
    {id:'rocket', emoji:'🚀', name:'Blast', color:'#3B82F6'},
    {id:'dino', emoji:'🦖', name:'Rex', color:'#22C55E'},
    {id:'cat', emoji:'😺', name:'Whiskers', color:'#EC4899'},
    {id:'dog', emoji:'🐶', name:'Buddy', color:'#EAB308'},
    {id:'penguin', emoji:'🐧', name:'Chilly', color:'#06B6D4'},
    {id:'koala', emoji:'🐨', name:'Napster', color:'#8B5CF6'},
    {id:'tiger', emoji:'🐯', name:'Stripes', color:'#F59E0B'}
  ];
  const coinsEl = document.getElementById('blook-coins');
  const unlockedEl = document.getElementById('blook-unlocked');
  const grid = document.getElementById('blooks-grid');
  if (coinsEl) coinsEl.textContent = getCoins();
  if (unlockedEl) unlockedEl.textContent = unlocked.length;
  if (grid) {
    grid.innerHTML = allBlooks.map(b => `
      <div class="blook-card ${unlocked.includes(b.id) ? 'unlocked' : ''}">
        <div class="blook-emoji">${b.emoji}</div>
        <div class="blook-name">${b.name}</div>
      </div>
    `).join('');
  }
}

function renderStats() {
  const stats = getStats();
  const streak = document.getElementById('stat-streak');
  const correct = document.getElementById('stat-correct');
  const games = document.getElementById('stat-games');
  const wins = document.getElementById('stat-wins');
  const fill = document.getElementById('accuracy-fill');
  const label = document.getElementById('accuracy-label');

  if (streak) streak.textContent = stats.streak || 0;
  if (correct) correct.textContent = stats.correct || 0;
  if (games) games.textContent = stats.games || 0;
  if (wins) wins.textContent = stats.wins || 0;
  const acc = stats.accuracy || 0;
  if (fill) fill.style.width = acc + '%';
  if (label) label.textContent = acc + '% correct across all sessions';
}

function renderAchievements() {
  const achievements = [
    {icon: '🔥', name: 'Streak'},
    {icon: '🏆', name: 'Winner'},
    {icon: '🧠', name: 'Smart'},
    {icon: '⚡', name: 'Speed'},
    {icon: '🎯', name: 'Accurate'},
    {icon: '📚', name: 'Scholar'}
  ];
  const row = document.getElementById('achievements-row');
  if (row) {
    row.innerHTML = achievements.map(a => `
      <div class="achievement-badge" title="${a.name}">${a.icon}</div>
    `).join('');
  }
}

function renderActivity() {
  const act = getActivity();
  const list = document.getElementById('activity-list');
  if (!list) return;
  if (!act.length) {
    list.innerHTML = '<p class="empty-hint">No activity yet. Play a game or study a set!</p>';
    return;
  }
  list.innerHTML = act.map(a => `
    <div class="activity-item">
      <span>${escapeHtml(a.text)}</span>
      <span style="color:var(--text-secondary);font-size:0.85rem">${a.time}</span>
    </div>
  `).join('');
}

// ==================== SET MANAGEMENT ====================
function addCard() {
  const container = document.getElementById('cards-container');
  if (!container) return;
  const num = container.children.length + 1;
  const div = document.createElement('div');
  div.className = 'card-editor';
  div.innerHTML = `
    <div class="card-num">${num}</div>
    <div class="card-inputs">
      <input type="text" placeholder="Term" class="card-term"/>
      <input type="text" placeholder="Definition" class="card-def"/>
    </div>
    <button class="card-del" onclick="this.parentElement.remove(); renumberCards()" title="Delete card">🗑</button>
  `;
  container.appendChild(div);
  div.scrollIntoView({behavior: 'smooth'});
}

function renumberCards() {
  document.querySelectorAll('.card-num').forEach((el, i) => el.textContent = i + 1);
}

function saveSet() {
  const title = document.getElementById('set-title').value.trim();
  const desc = document.getElementById('set-description').value.trim();
  const isPublic = document.getElementById('set-public').checked;
  if (!title) { showToast('Please enter a set title'); return; }

  const cards = [];
  document.querySelectorAll('.card-editor').forEach(editor => {
    const term = editor.querySelector('.card-term').value.trim();
    const def = editor.querySelector('.card-def').value.trim();
    if (term && def) cards.push({term, definition: def});
  });

  if (cards.length < 2) { showToast('Add at least 2 cards'); return; }

  const sets = getSets();
  sets.push({
    id: Date.now(),
    title,
    description: desc,
    public: isPublic,
    cards,
    createdAt: new Date().toISOString(),
    owner: currentUser.email
  });
  saveSets(sets);
  addActivity('Created set: ' + title);
  showToast('Set saved successfully!');
  document.getElementById('set-title').value = '';
  document.getElementById('set-description').value = '';
  document.getElementById('cards-container').innerHTML = '';
  showPage('page-dashboard');
  showSection('my-sets');
  renderAll();
}

function openSetOptions(id) {
  selectedSetForOptions = id;
  const sets = getSets();
  const set = sets.find(s => s.id === id);
  if (!set) return;
  const titleEl = document.getElementById('set-options-title');
  if (titleEl) titleEl.textContent = set.title;
  openModal('set-options-modal');
}

function playSet() {
  closeModal('set-options-modal');
  const sets = getSets();
  const set = sets.find(s => s.id === selectedSetForOptions);
  if (!set) return;
  currentSet = set;
  const playName = document.getElementById('play-set-name');
  if (playName) playName.textContent = set.title;
  startPlayMode('flashcard');
  showPage('page-play');
}

function startPlayMode(mode) {
  currentPlayMode = mode;
  document.querySelectorAll('.play-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  document.querySelectorAll('.play-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById('play-' + mode);
  if (panel) panel.classList.add('active');
  const badge = document.getElementById('play-mode-badge');
  if (badge) badge.textContent = mode.charAt(0).toUpperCase() + mode.slice(1);

  if (mode === 'flashcard') initFlashcard();
  if (mode === 'quiz') initQuiz();
  if (mode === 'match') initMatch();
  if (mode === 'write') initWrite();
}

function setPlayMode(mode) {
  startPlayMode(mode);
}

function initFlashcard() {
  currentCardIndex = 0;
  flipped = false;
  renderFlashcard();
}

function renderFlashcard() {
  if (!currentSet || !currentSet.cards.length) return;
  const card = currentSet.cards[currentCardIndex];
  const counter = document.getElementById('fc-counter');
  if (counter) counter.textContent = `${currentCardIndex + 1} / ${currentSet.cards.length}`;
  const fc = document.getElementById('flashcard');
  if (fc) fc.classList.remove('flipped');
  flipped = false;
  const front = document.getElementById('fc-front');
  const back = document.getElementById('fc-back');
  if (front) front.textContent = card.term;
  if (back) back.textContent = card.definition;
  updateProgress();
}

function flipCard() {
  const fc = document.getElementById('flashcard');
  if (fc) fc.classList.toggle('flipped');
  flipped = !flipped;
}

function nextCard() {
  if (currentCardIndex < currentSet.cards.length - 1) {
    currentCardIndex++;
    renderFlashcard();
  } else {
    showToast('You finished the set! 🎉');
    recordPlay();
  }
}

function prevCard() {
  if (currentCardIndex > 0) {
    currentCardIndex--;
    renderFlashcard();
  }
}

function markKnow() {
  nextCard();
  incrementStat('correct');
}

function markForgot() {
  nextCard();
}

function initQuiz() {
  quizCurrent = 0;
  quizScore = 0;
  renderQuiz();
}

function renderQuiz() {
  if (!currentSet || !currentSet.cards.length) return;
  const card = currentSet.cards[quizCurrent];
  const qNum = document.getElementById('quiz-q-num');
  const qText = document.getElementById('quiz-question');
  if (qNum) qNum.textContent = `Q${quizCurrent + 1}`;
  if (qText) qText.textContent = card.definition;

  const options = [card.term];
  const otherCards = currentSet.cards.filter((_, i) => i !== quizCurrent);
  while (options.length < 4 && otherCards.length > 0) {
    const random = Math.floor(Math.random() * otherCards.length);
    const term = otherCards[random].term;
    if (!options.includes(term)) options.push(term);
    otherCards.splice(random, 1);
  }
  options.sort(() => Math.random() - 0.5);

  const optsDiv = document.getElementById('quiz-options');
  if (optsDiv) {
    optsDiv.innerHTML = options.map(opt => `
      <div class="quiz-option" onclick="selectQuizOption('${escapeHtml(opt)}', '${escapeHtml(card.term)}', this)">${escapeHtml(opt)}</div>
    `).join('');
  }

  const feedback = document.getElementById('quiz-feedback');
  if (feedback) {
    feedback.className = 'quiz-feedback';
    feedback.innerHTML = '';
  }
  updateProgress();
}

function selectQuizOption(selected, correct, el) {
  const feedback = document.getElementById('quiz-feedback');
  const isCorrect = selected === correct;
  if (isCorrect) {
    el.classList.add('correct');
    if (feedback) {
      feedback.className = 'quiz-feedback correct show';
      feedback.innerHTML = '✅ Correct!';
    }
    quizScore++;
    incrementStat('correct');
  } else {
    el.classList.add('wrong');
    document.querySelectorAll('.quiz-option').forEach(o => {
      if (o.textContent === correct) o.classList.add('correct');
      o.classList.add('disabled');
    });
    if (feedback) {
      feedback.className = 'quiz-feedback wrong show';
      feedback.innerHTML = '❌ Wrong! The answer was: ' + correct;
    }
  }

  setTimeout(() => {
    quizCurrent++;
    if (quizCurrent < currentSet.cards.length) {
      renderQuiz();
    } else {
      if (feedback) {
        feedback.className = 'quiz-feedback correct show';
        feedback.innerHTML = `Quiz complete! Score: ${quizScore}/${currentSet.cards.length}`;
      }
      recordPlay();
      incrementStat('games');
      if (quizScore === currentSet.cards.length) incrementStat('wins');
    }
  }, 1500);
}

function initMatch() {
  matchSelections = [];
  matchMatched = 0;
  if (!currentSet || !currentSet.cards.length) return;
  const items = [];
  currentSet.cards.forEach((c, i) => {
    items.push({text: c.term, type: 'term', index: i});
    items.push({text: c.definition, type: 'def', index: i});
  });
  items.sort(() => Math.random() - 0.5);
  matchPairs = items;

  const grid = document.getElementById('match-grid');
  if (grid) {
    grid.innerHTML = items.map((item, i) => `
      <div class="match-cell" data-index="${i}" data-pair="${item.index}" onclick="selectMatchCell(${i})">${escapeHtml(item.text)}</div>
    `).join('');
  }
  const result = document.getElementById('match-result');
  if (result) result.textContent = '';
  updateProgress();
}

function selectMatchCell(index) {
  const cells = document.querySelectorAll('.match-cell');
  const cell = cells[index];
  if (cell.classList.contains('matched') || cell.classList.contains('selected')) return;

  cell.classList.add('selected');
  matchSelections.push({index, pair: cell.dataset.pair, el: cell});

  if (matchSelections.length === 2) {
    const [a, b] = matchSelections;
    if (a.pair === b.pair && a.index !== b.index) {
      setTimeout(() => {
        a.el.classList.remove('selected');
        a.el.classList.add('matched');
        b.el.classList.remove('selected');
        b.el.classList.add('matched');
        matchMatched++;
        matchSelections = [];
        updateProgress();
        if (matchMatched === currentSet.cards.length) {
          const result = document.getElementById('match-result');
          if (result) result.textContent = '🎉 All matched! Great job!';
          recordPlay();
          incrementStat('games');
          incrementStat('wins');
        }
      }, 300);
    } else {
      a.el.classList.add('wrong');
      b.el.classList.add('wrong');
      setTimeout(() => {
        a.el.classList.remove('selected', 'wrong');
        b.el.classList.remove('selected', 'wrong');
        matchSelections = [];
      }, 600);
    }
  }
}

function initWrite() {
  writeCurrent = 0;
  writeScore = 0;
  renderWrite();
}

function renderWrite() {
  if (!currentSet || !currentSet.cards.length) return;
  const card = currentSet.cards[writeCurrent];
  const term = document.getElementById('write-term');
  const input = document.getElementById('write-input');
  if (term) term.textContent = card.term;
  if (input) {
    input.value = '';
    input.focus();
  }
  const feedback = document.getElementById('write-feedback');
  if (feedback) feedback.className = 'write-feedback';
  updateProgress();
}

function checkWrite() {
  const inputEl = document.getElementById('write-input');
  const input = (inputEl?.value || '').trim().toLowerCase();
  const card = currentSet.cards[writeCurrent];
  const correct = card.definition.toLowerCase();
  const feedback = document.getElementById('write-feedback');

  if (input === correct) {
    if (feedback) {
      feedback.className = 'write-feedback correct show';
      feedback.innerHTML = '✅ Correct!';
    }
    writeScore++;
    incrementStat('correct');
  } else {
    if (feedback) {
      feedback.className = 'write-feedback wrong show';
      feedback.innerHTML = `❌ The answer was: ${escapeHtml(card.definition)}`;
    }
  }

  setTimeout(() => {
    writeCurrent++;
    if (writeCurrent < currentSet.cards.length) {
      renderWrite();
    } else {
      if (feedback) {
        feedback.className = 'write-feedback correct show';
        feedback.innerHTML = `Complete! Score: ${writeScore}/${currentSet.cards.length}`;
      }
      recordPlay();
      incrementStat('games');
      if (writeScore === currentSet.cards.length) incrementStat('wins');
    }
  }, 1500);
}

function updateProgress() {
  let total = 0, current = 0;
  if (currentPlayMode === 'flashcard') {
    total = currentSet.cards.length;
    current = currentCardIndex + 1;
  } else if (currentPlayMode === 'quiz') {
    total = currentSet.cards.length;
    current = quizCurrent + 1;
  } else if (currentPlayMode === 'match') {
    total = currentSet.cards.length;
    current = matchMatched;
  } else if (currentPlayMode === 'write') {
    total = currentSet.cards.length;
    current = writeCurrent + 1;
  }
  const pct = total > 0 ? (current / total) * 100 : 0;
  const fill = document.getElementById('play-progress-fill');
  if (fill) fill.style.width = pct + '%';
}

function recordPlay() {
  if (currentSet) addActivity('Studied ' + currentSet.title);
  const stats = getStats();
  const totalGames = (stats.games || 0) + 1;
  const totalCorrect = stats.correct || 0;
  stats.accuracy = Math.min(100, Math.round((totalCorrect / (totalGames * 5 + 1)) * 100));
  saveStats(stats);

  const coins = getCoins();
  localStorage.setItem('sb_coins', (coins + 10).toString());
  const unlocked = getBlooks();
  if (Math.random() > 0.7) {
    const all = ['fox','panda','butterfly','frog','lion','octopus','unicorn','dragon','robot','alien','ghost','rocket','dino','cat','dog','penguin','koala','tiger'];
    const available = all.filter(b => !unlocked.includes(b));
    if (available.length) {
      const newBlook = available[Math.floor(Math.random() * available.length)];
      unlocked.push(newBlook);
      localStorage.setItem('sb_blooks', JSON.stringify(unlocked));
      showToast('🎉 Unlocked ' + newBlook + '!');
    }
  }
  renderBlooks();
  renderStats();
  renderActivity();
}

function incrementStat(key) {
  const stats = getStats();
  stats[key] = (stats[key] || 0) + 1;
  saveStats(stats);
  renderStats();
}

// ==================== HOST / JOIN GAME ====================
function joinGame() {
  openModal('join-modal');
}

function submitJoinGame() {
  const code = document.getElementById('join-code-input').value.trim();
  const name = document.getElementById('join-name-input').value.trim();
  if (!code || !name) { showToast('Enter code and name'); return; }
  if (code.length !== 6) { showToast('Code must be 6 digits'); return; }
  closeModal('join-modal');
  showToast(`Joined game ${code}! Get ready...`);
  setTimeout(() => {
    showToast('🎉 Game starting now! (Demo mode)');
  }, 2000);
}

function startHostGame() {
  if (!selectedSetForHost) { showToast('Select a set first'); return; }
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const bigCode = document.getElementById('big-code');
  if (bigCode) bigCode.textContent = code;
  const display = document.getElementById('game-code-display');
  if (display) display.style.display = 'block';
  showToast('Game hosted! Share the code.');
}

function copyGameCode() {
  const code = document.getElementById('big-code').textContent;
  navigator.clipboard.writeText(code).then(() => showToast('Code copied!'));
}

// ==================== SET OPTIONS ====================
function assignSet() {
  closeModal('set-options-modal');
  const link = 'https://studyblast.app/set/' + selectedSetForOptions;
  navigator.clipboard.writeText(link).then(() => showToast('Assignment link copied!'));
}

function copySetLink() {
  assignSet();
}

function editSet() {
  closeModal('set-options-modal');
  showToast('Edit feature coming soon!');
}

function deleteSet() {
  if (!confirm('Delete this set? This cannot be undone.')) return;
  let sets = getSets();
  sets = sets.filter(s => s.id !== selectedSetForOptions);
  saveSets(sets);
  closeModal('set-options-modal');
  renderAll();
  showToast('Set deleted');
}

// ==================== AI GENERATION ====================
function generateAI() {
  openModal('ai-modal');
}

function runAIGenerate() {
  const text = document.getElementById('ai-input-text').value.trim();
  const count = parseInt(document.getElementById('ai-count').value) || 10;
  if (!text) { showToast('Paste some text first'); return; }

  const loading = document.getElementById('ai-loading');
  if (loading) loading.style.display = 'block';

  setTimeout(() => {
    const cards = simpleAIGenerate(text, count);
    const container = document.getElementById('cards-container');
    cards.forEach(c => {
      const num = container.children.length + 1;
      const div = document.createElement('div');
      div.className = 'card-editor';
      div.innerHTML = `
        <div class="card-num">${num}</div>
        <div class="card-inputs">
          <input type="text" value="${escapeHtml(c.term)}" class="card-term"/>
          <input type="text" value="${escapeHtml(c.def)}" class="card-def"/>
        </div>
        <button class="card-del" onclick="this.parentElement.remove(); renumberCards()">🗑</button>
      `;
      container.appendChild(div);
    });
    if (loading) loading.style.display = 'none';
    closeModal('ai-modal');
    showToast(`Generated ${cards.length} cards!`);
  }, 1500);
}

function simpleAIGenerate(text, count) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const cards = [];
  for (let i = 0; i < Math.min(count, sentences.length); i++) {
    const s = sentences[i].trim();
    const words = s.split(' ');
    if (words.length > 5) {
      cards.push({
        term: words.slice(0, Math.min(4, words.length)).join(' ') + '...',
        def: s
      });
    }
  }
  while (cards.length < count) {
    cards.push({term: 'Term ' + (cards.length + 1), def: 'Definition from text'});
  }
  return cards.slice(0, count);
}

// ==================== PASTE VOCABULARY ====================
function openPasteModal() {
  openModal('paste-modal');
}

function runPasteVocab() {
  const text = document.getElementById('paste-input-text').value.trim();
  if (!text) { showToast('Paste some text first'); return; }

  const cards = parsePastedVocab(text);
  if (!cards.length) { showToast('No valid cards found. Use format: Word - Definition'); return; }

  const container = document.getElementById('cards-container');
  cards.forEach(c => {
    const num = container.children.length + 1;
    const div = document.createElement('div');
    div.className = 'card-editor';
    div.innerHTML = `
      <div class="card-num">${num}</div>
      <div class="card-inputs">
        <input type="text" value="${escapeHtml(c.term)}" class="card-term"/>
        <input type="text" value="${escapeHtml(c.definition)}" class="card-def"/>
      </div>
      <button class="card-del" onclick="this.parentElement.remove(); renumberCards()">🗑</button>
    `;
    container.appendChild(div);
  });

  closeModal('paste-modal');
  showToast(`Added ${cards.length} cards!`);
  setTimeout(() => {
    const last = container.lastElementChild;
    if (last) last.scrollIntoView({behavior: 'smooth'});
  }, 100);
}

function parsePastedVocab(text) {
  const lines = text.split('\n');
  const cards = [];
  const seen = new Set();
  for (const raw of lines) {
    const line = raw.trim().replace(/^\u200B+/, '').replace(/\u200B+$/, '');
    if (!line) continue;
    // Match separator: space + dash/em-dash/en-dash + space
    const match = line.match(/^(.+?)\s*[-–—]\s*(.+)$/);
    if (match) {
      const term = match[1].trim();
      const definition = match[2].trim();
      if (term && definition) {
        const key = term.toLowerCase() + '|' + definition.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          cards.push({term, definition});
        }
      }
    }
  }
  return cards;
}

// ==================== IMPORT CSV ====================
function importCSV() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.csv';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const lines = event.target.result.split('\n').filter(l => l.trim());
      const container = document.getElementById('cards-container');
      let added = 0;
      lines.forEach((line) => {
        const parts = line.split(',').map(p => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2 && parts[0] && parts[1]) {
          const num = container.children.length + 1;
          const div = document.createElement('div');
          div.className = 'card-editor';
          div.innerHTML = `
            <div class="card-num">${num}</div>
            <div class="card-inputs">
              <input type="text" value="${escapeHtml(parts[0])}" class="card-term"/>
              <input type="text" value="${escapeHtml(parts[1])}" class="card-def"/>
            </div>
            <button class="card-del" onclick="this.parentElement.remove(); renumberCards()">🗑</button>
          `;
          container.appendChild(div);
          added++;
        }
      });
      showToast('Imported ' + added + ' cards');
    };
    reader.readAsText(file);
  };
  input.click();
}

// ==================== FILTER ====================
function filterSets() {
  const query = (document.getElementById('sets-filter')?.value || '').toLowerCase();
  const sort = document.getElementById('sets-sort')?.value || 'newest';
  let sets = getSets().filter(s => s.owner === currentUser.email);

  if (query) sets = sets.filter(s => s.title.toLowerCase().includes(query));

  if (sort === 'az') sets.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === 'oldest') sets.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  else sets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const grid = document.getElementById('my-sets-grid');
  if (grid) grid.innerHTML = sets.map(s => createSetCardHTML(s)).join('');
}

// ==================== MODALS & TOAST ====================
function openModal(id) {
  document.getElementById(id)?.classList.add('show');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('show');
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ==================== UTILS ====================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function initDiscoverSets() {
  initDefaultData();
}
