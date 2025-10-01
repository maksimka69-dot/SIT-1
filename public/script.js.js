// Полностью обновлённый script.js с поддержкой /api/download и /api/upload
class SpeedTest {
  constructor() {
    this.startBtn = document.getElementById('startBtn');
    this.buttonText = document.getElementById('buttonText');
    this.progressBar = document.getElementById('progressBar');
    this.loadingAnimation = document.getElementById('loadingAnimation');
    this.downloadSpeed = document.getElementById('downloadSpeed');
    this.uploadSpeed = document.getElementById('uploadSpeed');
    this.ping = document.getElementById('ping');
    this.duration = document.getElementById('duration');
    this.status = document.getElementById('status');
    this.themeToggle = document.getElementById('themeToggle');
    this.tabBtns = document.querySelectorAll('.tab-btn');
    this.tabContents = document.querySelectorAll('.tab-content');
    this.providersComparison = document.getElementById('providersComparison');
    
    this.testResults = [];
    this.speedChart = null;
    
    this.providers = [
      { name: "Ростелеком", download: 50, upload: 10, ping: 25 },
      { name: "МТС", download: 100, upload: 20, ping: 20 },
      { name: "Билайн", download: 75, upload: 15, ping: 30 },
      { name: "Мегафон", download: 80, upload: 18, ping: 22 },
      { name: "Дом.ru", download: 200, upload: 40, ping: 15 },
      { name: "Акадо", download: 150, upload: 30, ping: 18 }
    ];
    
    this.init();
  }

  init() {
    if (this.startBtn) this.startBtn.addEventListener('click', () => this.startFullTest());
    if (this.themeToggle) this.themeToggle.addEventListener('click', () => this.toggleTheme());
    this.setupTabs();
    this.loadHistory();
    this.initChart();
    this.updateProvidersComparison();
  }

  setupTabs() {
    this.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.tabBtns.forEach(b => b.classList.remove('active'));
        this.tabContents.forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tabElement = document.getElementById(`${btn.dataset.tab}-tab`);
        if (tabElement) tabElement.classList.add('active');
      });
    });
  }

  toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    if (this.themeToggle) this.themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    if (this.speedChart) {
      this.speedChart.destroy();
      this.initChart();
      this.updateChart();
    }
  }

  initChart() {
    const ctx = document.getElementById('speedChart')?.getContext('2d');
    if (!ctx) return;
    this.speedChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          { label: 'Загрузка (Мбит/с)', data: [], borderColor: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.1)', tension: 0.4, fill: true },
          { label: 'Выгрузка (Мбит/с)', data: [], borderColor: '#2196F3', backgroundColor: 'rgba(33,150,243,0.1)', tension: 0.4, fill: true }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: 'История скорости интернета' } },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Скорость (Мбит/с)' } },
          x: { title: { display: true, text: 'Дата и время' } }
        }
      }
    });
  }

  async startFullTest() {
    this.setTestState(true);
    this.showLoading(true);
    try {
      const results = {};
      
      this.updateStatus('Пинг...');
      results.ping = await this.testPing();
      this.ping.textContent = results.ping + ' мс';
      
      this.updateStatus('Загрузка (50 МБ)...');
      results.download = await this.testDownload();
      this.downloadSpeed.textContent = results.download.speed.toFixed(2) + ' Мбит/с';
      
      this.updateStatus('Выгрузка (20 МБ)...');
      results.upload = await this.testUpload();
      this.uploadSpeed.textContent = results.upload.speed.toFixed(2) + ' Мбит/с';
      
      results.timestamp = new Date();
      results.duration = ((results.download.time + results.upload.time) / 1000).toFixed(2);
      this.duration.textContent = results.duration + ' сек';
      
      this.updateStatus('Готово!');
      this.saveResult(results);
      this.updateHistory();
      this.updateChart();
    } catch (error) {
      console.error('Ошибка:', error);
      this.updateStatus('Ошибка: ' + (error.message || 'Неизвестно'));
    } finally {
      this.setTestState(false);
      this.showLoading(false);
    }
  }

  async testPing() {
    const times = [];
    for (let i = 0; i < 3; i++) {
      try {
        const start = performance.now();
        await fetch('/api/download?size=1000', { cache: 'no-store' });
        times.push(performance.now() - start);
      } catch (e) {}
    }
    return times.length ? Math.round(times.reduce((a,b)=>a+b,0)/times.length) : 999;
  }

  async testDownload() {
    const url = '/api/download?t=' + Date.now();
    const start = performance.now();
    let total = 0;
    const res = await fetch(url);
    const reader = res.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      const progress = Math.min(90, (total / (50 * 1024 * 1024)) * 90);
      this.progressBar.style.width = `${progress}%`;
    }
    const end = performance.now();
    const speed = (total * 8) / ((end - start) / 1000) / 1e6;
    this.progressBar.style.width = '100%';
    return { speed, time: end - start };
  }

  async testUpload() {
    const data = new Uint8Array(20 * 1024 * 1024); // 20 МБ
    const start = performance.now();
    await fetch('/api/upload', { method: 'POST', body: data });
    const end = performance.now();
    const speed = (data.length * 8) / ((end - start) / 1000) / 1e6;
    return { speed, time: end - start };
  }

  // ... остальные методы (saveResult, loadHistory, updateHistory, updateChart, updateProvidersComparison, getSpeedClass, setTestState, showLoading, updateStatus) — оставь как в твоём оригинальном коде
  // Они работают корректно и не требуют изменений

  saveResult(results) {
    const result = {
      timestamp: results.timestamp,
      download: results.download.speed,
      upload: results.upload.speed,
      ping: results.ping,
      duration: results.duration
    };
    this.testResults.push(result);
    localStorage.setItem('speedTestHistory', JSON.stringify(this.testResults));
    this.updateProvidersComparison(result);
  }

  loadHistory() {
    try {
      const saved = localStorage.getItem('speedTestHistory');
      if (saved) this.testResults = JSON.parse(saved);
    } catch (e) {
      this.testResults = [];
    }
  }

  updateHistory() {
    const el = document.getElementById('historyList');
    if (!el) return;
    if (this.testResults.length === 0) {
      el.innerHTML = '<p>Пока нет результатов тестов</p>';
      return;
    }
    el.innerHTML = this.testResults.slice(-10).reverse().map(r => {
      const d = new Date(r.timestamp);
      return `
        <div class="history-item">
          <div class="history-date">${d.toLocaleDateString()} ${d.toLocaleTimeString()}</div>
          <div class="history-results">
            <div class="history-download">📥 ${r.download.toFixed(2)} Мбит/с</div>
            <div class="history-upload">📤 ${r.upload.toFixed(2)} Мбит/с</div>
            <div class="history-ping">📡 ${r.ping} мс</div>
          </div>
        </div>
      `;
    }).join('');
  }

  updateChart() {
    if (!this.speedChart || this.testResults.length === 0) return;
    const labels = this.testResults.slice(-10).map(r => {
      const d = new Date(r.timestamp);
      return `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
    });
    const down = this.testResults.slice(-10).map(r => r.download);
    const up = this.testResults.slice(-10).map(r => r.upload);
    this.speedChart.data.labels = labels;
    this.speedChart.data.datasets[0].data = down;
    this.speedChart.data.datasets[1].data = up;
    this.speedChart.update();
  }

  updateProvidersComparison(yourResult) {
    if (!this.providersComparison) return;
    if (!yourResult) {
      this.providersComparison.innerHTML = '<p>Пройдите тест, чтобы сравнить результаты</p>';
      return;
    }
    let html = `
      <div class="provider-item" style="background: rgba(102, 126, 234, 0.1); border-left: 3px solid #667eea;">
        <span class="provider-name">Ваш результат</span>
        <span class="provider-speed">
          <span class="your-speed">📥 ${yourResult.download.toFixed(1)} Мбит/с</span>
          <span class="your-speed">📤 ${yourResult.upload.toFixed(1)} Мбит/с</span>
          <span class="your-speed">📡 ${yourResult.ping} мс</span>
        </span>
      </div><hr style="margin:10px 0;border-color:rgba(0,0,0,0.1);">
    `;
    const sorted = this.providers.map(p => ({...p, diff: Math.abs(p.download - yourResult.download)}))
      .sort((a,b) => a.diff - b.diff);
    sorted.slice(0,3).forEach(p => {
      const cls = this.getSpeedClass(yourResult.download, p.download);
      html += `
        <div class="provider-item">
          <span class="provider-name">${p.name}</span>
          <span class="provider-speed">
            <span class="${cls}">📥 ${p.download} Мбит/с</span>
            <span>📤 ${p.upload} Мбит/с</span>
            <span>📡 ${p.ping} мс</span>
          </span>
        </div>
      `;
    });
    const best = sorted[0];
    const rec = yourResult.download > best.download + 20 ? `Ваша скорость выше, чем у ${best.name}!` :
               yourResult.download < best.download - 20 ? `Рассмотрите провайдера ${best.name} для большей скорости.` :
               `Ваши результаты близки к ${best.name}.`;
    html += `<div class="recommendation"><h4>💡 Рекомендация</h4><p>${rec}</p></div>`;
    this.providersComparison.innerHTML = html;
  }

  getSpeedClass(user, prov) {
    const d = user - prov;
    return d > 10 ? 'speed-better' : d < -10 ? 'speed-worse' : 'speed-similar';
  }

  setTestState(testing) {
    if (this.startBtn) this.startBtn.disabled = testing;
    if (this.buttonText) this.buttonText.textContent = testing ? 'Тестирование...' : 'Начать тест';
    if (this.startBtn) this.startBtn.classList.toggle('testing', testing);
    if (!testing && this.progressBar) this.progressBar.style.width = '0%';
  }

  showLoading(show) {
    if (this.loadingAnimation) this.loadingAnimation.classList.toggle('active', show);
  }

  updateStatus(text) {
    if (this.status) this.status.textContent = text;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
    const toggle = document.getElementById('themeToggle');
    if (toggle) toggle.textContent = '☀️';
  }
  window.speedTest = new SpeedTest();
});