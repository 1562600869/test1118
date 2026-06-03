const STORAGE_KEY = 'japaneseVocabulary';
const POS_TYPES = ['名词', '动词', '形容词', '副词', '其他'];
const POS_COLORS = {
  '名词': '#3b82f6',
  '动词': '#22c55e',
  '形容词': '#f59e0b',
  '副词': '#8b5cf6',
  '其他': '#64748b'
};

let words = [];
let reviewQueue = [];
let currentReviewIndex = 0;
let currentFilter = 'all';

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function getNextReviewDate(rating) {
  const days = rating === 1 ? 7 : rating === 2 ? 3 : 1;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function loadWords() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      words = JSON.parse(stored);
    } catch (e) {
      words = [];
    }
  }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
}

function getTodayReviewWords() {
  const today = getTodayDate();
  return words.filter(word => word.nextReview <= today);
}

function getPosStats() {
  const stats = {};
  POS_TYPES.forEach(pos => stats[pos] = 0);
  words.forEach(word => {
    if (stats.hasOwnProperty(word.pos)) {
      stats[word.pos]++;
    }
  });
  return stats;
}

function updateTodayReviewCount() {
  const count = getTodayReviewWords().length;
  document.getElementById('todayReviewCount').textContent = count;
  
  const noReviewEl = document.getElementById('noReview');
  const startBtn = document.getElementById('startReviewBtn');
  
  if (count === 0) {
    noReviewEl.classList.remove('hidden');
    startBtn.classList.add('hidden');
  } else {
    noReviewEl.classList.add('hidden');
    startBtn.classList.remove('hidden');
  }
}

function drawPieChart() {
  const canvas = document.getElementById('pieChart');
  const ctx = canvas.getContext('2d');
  const stats = getPosStats();
  const total = words.length;
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (total === 0) {
    ctx.beginPath();
    ctx.arc(140, 140, 100, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无数据', 140, 145);
    return;
  }
  
  let startAngle = -Math.PI / 2;
  const centerX = 140;
  const centerY = 140;
  const radius = 100;
  
  POS_TYPES.forEach(pos => {
    const count = stats[pos];
    if (count === 0) return;
    
    const sliceAngle = (count / total) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = POS_COLORS[pos];
    ctx.fill();
    
    const midAngle = startAngle + sliceAngle / 2;
    const labelRadius = radius * 0.65;
    const labelX = centerX + Math.cos(midAngle) * labelRadius;
    const labelY = centerY + Math.sin(midAngle) * labelRadius;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(count.toString(), labelX, labelY);
    
    startAngle = endAngle;
  });
  
  updateChartLegend(stats);
}

function updateChartLegend(stats) {
  const legendEl = document.getElementById('chartLegend');
  legendEl.innerHTML = POS_TYPES
    .filter(pos => stats[pos] > 0)
    .map(pos => `
    <div class="legend-item">
      <span class="legend-color" style="background: ${POS_COLORS[pos]}"></span>
      <span>${pos}: ${stats[pos]}</span>
    </div>
  `).join('');
}

function renderWordList() {
  const listEl = document.getElementById('wordList');
  const emptyEl = document.getElementById('emptyList');
  
  let filteredWords = words;
  if (currentFilter !== 'all') {
    filteredWords = words.filter(word => word.pos === currentFilter);
  }
  
  if (filteredWords.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  
  emptyEl.classList.add('hidden');
  
  listEl.innerHTML = filteredWords.map(word => `
    <div class="word-item">
      <div class="word-info">
        <div class="word-jp">${word.japanese}</div>
        <div class="word-kana">${word.kana}</div>
        <div class="word-meaning">${word.meaning}</div>
      </div>
      <div class="word-meta">
        <span class="pos-tag pos-${word.pos}">${word.pos}</span>
        <div class="review-date">下次复习: ${word.nextReview}</div>
      </div>
      <button class="delete-btn" onclick="deleteWord('${word.id}')">删除</button>
    </div>
  `).join('');
}

function addWord(e) {
  e.preventDefault();
  
  const japanese = document.getElementById('japanese').value.trim();
  const kana = document.getElementById('kana').value.trim();
  const meaning = document.getElementById('meaning').value.trim();
  const pos = document.getElementById('pos').value;
  
  if (!japanese || !kana || !meaning) return;
  if (!POS_TYPES.includes(pos)) {
    alert('请选择有效的词性');
    return;
  }
  
  const newWord = {
    id: generateId(),
    japanese,
    kana,
    meaning,
    pos,
    nextReview: getTodayDate(),
    createdAt: getTodayDate()
  };
  
  words.push(newWord);
  saveWords();
  
  document.getElementById('wordForm').reset();
  updateUI();
}

function deleteWord(id) {
  words = words.filter(word => word.id !== id);
  saveWords();
  updateUI();
}

function startReview() {
  reviewQueue = getTodayReviewWords();
  currentReviewIndex = 0;
  
  if (reviewQueue.length === 0) return;
  
  document.getElementById('startReviewBtn').classList.add('hidden');
  document.getElementById('noReview').classList.add('hidden');
  document.getElementById('reviewArea').classList.remove('hidden');
  
  showCurrentReviewWord();
}

function showCurrentReviewWord() {
  if (currentReviewIndex >= reviewQueue.length) {
    reviewComplete();
    return;
  }
  
  const word = reviewQueue[currentReviewIndex];
  
  document.getElementById('reviewProgress').textContent = 
    `${currentReviewIndex + 1} / ${reviewQueue.length}`;
  
  document.getElementById('reviewWord').textContent = word.japanese;
  document.getElementById('reviewKana').textContent = word.kana;
  document.getElementById('reviewMeaning').textContent = word.meaning;
  
  document.getElementById('reviewKana').classList.add('hidden');
  document.getElementById('reviewMeaning').classList.add('hidden');
  document.getElementById('ratingButtons').classList.add('hidden');
  document.getElementById('revealAnswer').classList.remove('hidden');
}

function revealAnswer() {
  document.getElementById('reviewKana').classList.remove('hidden');
  document.getElementById('reviewMeaning').classList.remove('hidden');
  document.getElementById('ratingButtons').classList.remove('hidden');
  document.getElementById('revealAnswer').classList.add('hidden');
}

function rateWord(rating) {
  const word = reviewQueue[currentReviewIndex];
  const wordInList = words.find(w => w.id === word.id);
  
  if (wordInList) {
    wordInList.nextReview = getNextReviewDate(rating);
    saveWords();
  }
  
  currentReviewIndex++;
  showCurrentReviewWord();
  updateTodayReviewCount();
}

function reviewComplete() {
  document.getElementById('reviewArea').classList.add('hidden');
  document.getElementById('reviewComplete').classList.remove('hidden');
  drawPieChart();
  renderWordList();
}

function backToList() {
  document.getElementById('reviewComplete').classList.add('hidden');
  document.getElementById('startReviewBtn').classList.remove('hidden');
  updateTodayReviewCount();
}

function updateUI() {
  updateTodayReviewCount();
  drawPieChart();
  renderWordList();
}

function init() {
  loadWords();
  updateUI();
  
  document.getElementById('wordForm').addEventListener('submit', addWord);
  document.getElementById('startReviewBtn').addEventListener('click', startReview);
  document.getElementById('revealAnswer').addEventListener('click', revealAnswer);
  document.getElementById('backToList').addEventListener('click', backToList);
  document.getElementById('filterPos').addEventListener('change', (e) => {
    currentFilter = e.target.value;
    renderWordList();
  });
  
  document.querySelectorAll('.rating-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const rating = parseInt(btn.dataset.rating);
      rateWord(rating);
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
