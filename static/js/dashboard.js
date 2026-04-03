/* ═════════════════════════════════════════════════════════════
   Dashboard JavaScript — Chart.js + API Integration
   ═════════════════════════════════════════════════════════════ */

// ─── Chart.js Global Config ─────────────────────────────────
Chart.defaults.color = '#9a9ab8';
Chart.defaults.borderColor = 'rgba(139, 92, 246, 0.1)';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.padding = 16;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(10, 10, 30, 0.95)';
Chart.defaults.plugins.tooltip.titleFont = { weight: '700', size: 13 };
Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.borderColor = 'rgba(139, 92, 246, 0.3)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.animation.duration = 800;
Chart.defaults.animation.easing = 'easeOutQuart';

const COLORS = {
  purple: '#8b5cf6',
  blue: '#3b82f6',
  cyan: '#06b6d4',
  green: '#10b981',
  pink: '#ec4899',
  orange: '#f97316',
  red: '#ef4444',
  yellow: '#eab308',
  teal: '#14b8a6',
  indigo: '#6366f1'
};

const CHART_COLORS = [COLORS.purple, COLORS.cyan, COLORS.green, COLORS.orange, COLORS.pink];
const PLATFORM_COLORS = {
  'Instagram': '#E1306C',
  'Twitter': '#1DA1F2',
  'Reddit': '#FF5700',
  'YouTube': '#FF0000',
  'Facebook': '#4267B2'
};

// ─── Utility Functions ──────────────────────────────────────
function formatNumber(num) {
  if (num >= 1e9) return (num / 1e9).toFixed(1) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
  return num.toLocaleString();
}

function animateCounter(element, target, duration = 1500) {
  const start = 0;
  const startTime = performance.now();
  const isFloat = target % 1 !== 0;
  const isPercent = element.dataset.suffix === '%';

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4); // easeOutQuart
    const current = start + (target - start) * eased;

    if (isFloat) {
      element.textContent = current.toFixed(4);
    } else {
      element.textContent = formatNumber(Math.floor(current));
    }

    if (isPercent) {
      element.textContent += '%';
    }

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  requestAnimationFrame(update);
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createGradient(ctx, color1, color2) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, hexToRgba(color1, 0.5));
  gradient.addColorStop(1, hexToRgba(color2, 0.01));
  return gradient;
}

// ─── Scroll Reveal Animation ────────────────────────────────
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ─── Nav Active State ───────────────────────────────────────
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      navItems.forEach(i => i.classList.remove('active'));
      this.classList.add('active');
      const targetId = this.getAttribute('href');
      if (targetId && targetId !== '#') {
        const target = document.querySelector(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });
}

// ─── API Fetch Helper ───────────────────────────────────────
async function fetchAPI(endpoint) {
  try {
    const res = await fetch(`/api/${endpoint}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`Failed to fetch ${endpoint}:`, err);
    return null;
  }
}

// ─── Load KPI Cards ─────────────────────────────────────────
async function loadOverview() {
  const data = await fetchAPI('overview');
  if (!data) return;

  const kpiCards = [
    { id: 'kpi-posts', value: data.total_posts, icon: '📝' },
    { id: 'kpi-engagement', value: data.avg_engagement, icon: '📈' },
    { id: 'kpi-impressions', value: data.total_impressions, icon: '👁️' },
    { id: 'kpi-likes', value: data.total_likes, icon: '❤️' },
    { id: 'kpi-campaigns', value: data.num_campaigns, icon: '🚀' },
    { id: 'kpi-brands', value: data.num_brands, icon: '🏢' }
  ];

  kpiCards.forEach(kpi => {
    const el = document.getElementById(kpi.id);
    if (el) {
      animateCounter(el, kpi.value);
    }
  });

  const topPlatformEl = document.getElementById('kpi-top-platform');
  if (topPlatformEl) topPlatformEl.textContent = data.top_platform;
}

// ─── Platform Comparison Charts ─────────────────────────────
async function loadPlatformComparison() {
  const data = await fetchAPI('platform-comparison');
  if (!data) return;

  const platforms = data.platforms;
  const pColors = platforms.map(p => PLATFORM_COLORS[p] || COLORS.purple);

  // Radar Chart
  const radarCtx = document.getElementById('chart-platform-radar');
  if (radarCtx) {
    new Chart(radarCtx, {
      type: 'radar',
      data: {
        labels: ['Likes', 'Shares', 'Comments', 'Impressions', 'Engagement'],
        datasets: platforms.map((platform, i) => {
          const d = data.data[platform];
          const maxVals = {
            likes: Math.max(...platforms.map(p => data.data[p].avg_likes)),
            shares: Math.max(...platforms.map(p => data.data[p].avg_shares)),
            comments: Math.max(...platforms.map(p => data.data[p].avg_comments)),
            impressions: Math.max(...platforms.map(p => data.data[p].avg_impressions)),
            engagement: Math.max(...platforms.map(p => data.data[p].avg_engagement))
          };
          return {
            label: platform,
            data: [
              d.avg_likes / maxVals.likes * 100,
              d.avg_shares / maxVals.shares * 100,
              d.avg_comments / maxVals.comments * 100,
              d.avg_impressions / maxVals.impressions * 100,
              d.avg_engagement / maxVals.engagement * 100
            ],
            borderColor: pColors[i],
            backgroundColor: hexToRgba(pColors[i], 0.1),
            borderWidth: 2,
            pointBackgroundColor: pColors[i],
            pointBorderColor: '#fff',
            pointRadius: 3,
            pointBorderWidth: 1
          };
        })
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            max: 110,
            ticks: { display: false },
            grid: { color: 'rgba(139, 92, 246, 0.1)' },
            pointLabels: { font: { size: 11, weight: '600' } }
          }
        },
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 } } }
        }
      }
    });
  }

  // Bar Chart — Engagement by Platform
  const barCtx = document.getElementById('chart-platform-engagement');
  if (barCtx) {
    new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: platforms,
        datasets: [
          {
            label: 'Avg Likes',
            data: platforms.map(p => Math.round(data.data[p].avg_likes)),
            backgroundColor: hexToRgba(COLORS.pink, 0.7),
            borderColor: COLORS.pink,
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'Avg Shares',
            data: platforms.map(p => Math.round(data.data[p].avg_shares)),
            backgroundColor: hexToRgba(COLORS.cyan, 0.7),
            borderColor: COLORS.cyan,
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'Avg Comments',
            data: platforms.map(p => Math.round(data.data[p].avg_comments)),
            backgroundColor: hexToRgba(COLORS.green, 0.7),
            borderColor: COLORS.green,
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          x: {
            grid: { display: false }
          }
        },
        plugins: {
          legend: { position: 'top' }
        }
      }
    });
  }
}

// ─── Engagement Trends ──────────────────────────────────────
async function loadEngagementTrends() {
  const data = await fetchAPI('engagement-trends');
  if (!data) return;

  // Monthly Line Chart
  const monthlyCtx = document.getElementById('chart-monthly-trends');
  if (monthlyCtx) {
    const ctx = monthlyCtx.getContext('2d');
    new Chart(monthlyCtx, {
      type: 'line',
      data: {
        labels: data.monthly.labels,
        datasets: [{
          label: 'Avg Engagement Rate',
          data: data.monthly.labels.map(l => data.monthly.data[l].avg_engagement),
          borderColor: COLORS.purple,
          backgroundColor: createGradient(ctx, COLORS.purple, COLORS.purple),
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: COLORS.purple,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: false,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          x: {
            grid: { display: false },
            ticks: { maxRotation: 45 }
          }
        },
        plugins: {
          legend: { display: false }
        },
        interaction: { mode: 'index', intersect: false }
      }
    });
  }

  // Hourly Engagement Bar
  const hourlyCtx = document.getElementById('chart-hourly');
  if (hourlyCtx) {
    const hourLabels = data.hourly.labels.map(h => `${h}:00`);
    const values = data.hourly.values;
    const maxVal = Math.max(...values);
    const barColors = values.map(v => {
      const intensity = v / maxVal;
      return `rgba(139, 92, 246, ${0.3 + intensity * 0.6})`;
    });

    new Chart(hourlyCtx, {
      type: 'bar',
      data: {
        labels: hourLabels,
        datasets: [{
          label: 'Avg Engagement',
          data: values,
          backgroundColor: barColors,
          borderColor: COLORS.purple,
          borderWidth: 1,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: false,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 }, maxRotation: 45 }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  // Day of Week Chart
  const dailyCtx = document.getElementById('chart-daily');
  if (dailyCtx) {
    const ctx = dailyCtx.getContext('2d');
    new Chart(dailyCtx, {
      type: 'line',
      data: {
        labels: data.daily.labels.map(d => d.slice(0, 3)),
        datasets: [{
          label: 'Avg Engagement',
          data: data.daily.values,
          borderColor: COLORS.cyan,
          backgroundColor: createGradient(ctx, COLORS.cyan, COLORS.cyan),
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: COLORS.cyan,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: false,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          x: { grid: { display: false } }
        },
        plugins: { legend: { display: false } }
      }
    });
  }
}

// ─── Campaign Performance ───────────────────────────────────
async function loadCampaignPerformance() {
  const data = await fetchAPI('campaign-performance');
  if (!data) return;

  // Campaign Bar Chart
  const campaignCtx = document.getElementById('chart-campaigns');
  if (campaignCtx) {
    const labels = data.campaigns.labels.slice(0, 15);
    const values = labels.map(l => data.campaigns.data[l].avg_engagement);
    const maxVal = Math.max(...values);
    const barColors = values.map(v => {
      const ratio = v / maxVal;
      if (ratio > 0.8) return hexToRgba(COLORS.green, 0.8);
      if (ratio > 0.5) return hexToRgba(COLORS.cyan, 0.7);
      return hexToRgba(COLORS.purple, 0.6);
    });

    new Chart(campaignCtx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Avg Engagement Rate',
          data: values,
          backgroundColor: barColors,
          borderRadius: 6,
          borderWidth: 0,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  // Campaign Phase Doughnut
  const phaseCtx = document.getElementById('chart-phases');
  if (phaseCtx) {
    const phases = data.phases.labels;
    const phaseValues = phases.map(p => data.phases.data[p].post_count);
    new Chart(phaseCtx, {
      type: 'doughnut',
      data: {
        labels: phases,
        datasets: [{
          data: phaseValues,
          backgroundColor: [
            hexToRgba(COLORS.cyan, 0.8),
            hexToRgba(COLORS.purple, 0.8),
            hexToRgba(COLORS.pink, 0.8)
          ],
          borderWidth: 2,
          borderColor: '#111127',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 16 } }
        }
      }
    });
  }

  // Brand Performance
  const brandCtx = document.getElementById('chart-brands');
  if (brandCtx) {
    const brands = data.brands.labels;
    const engagements = brands.map(b => data.brands.data[b].avg_engagement);
    const sentiments = brands.map(b => data.brands.data[b].avg_sentiment);
    
    new Chart(brandCtx, {
      type: 'bar',
      data: {
        labels: brands,
        datasets: [
          {
            label: 'Avg Engagement',
            data: engagements,
            backgroundColor: hexToRgba(COLORS.purple, 0.7),
            borderColor: COLORS.purple,
            borderWidth: 1,
            borderRadius: 5,
            yAxisID: 'y'
          },
          {
            label: 'Avg Sentiment',
            data: sentiments,
            type: 'line',
            borderColor: COLORS.green,
            backgroundColor: hexToRgba(COLORS.green, 0.1),
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: COLORS.green,
            tension: 0.3,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            position: 'left',
            grid: { color: 'rgba(255,255,255,0.03)' },
            title: { display: true, text: 'Engagement', font: { size: 11 } }
          },
          y1: {
            beginAtZero: false,
            position: 'right',
            grid: { display: false },
            title: { display: true, text: 'Sentiment', font: { size: 11 } }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 }, maxRotation: 45 }
          }
        },
        plugins: { legend: { position: 'top' } }
      }
    });
  }
}

// ─── Sentiment Distribution ─────────────────────────────────
async function loadSentimentDistribution() {
  const data = await fetchAPI('sentiment-distribution');
  if (!data) return;

  // Sentiment Donut
  const sentCtx = document.getElementById('chart-sentiment');
  if (sentCtx) {
    const sentimentColors = {
      'Positive': COLORS.green,
      'Negative': COLORS.red,
      'Neutral': COLORS.yellow
    };
    const labels = Object.keys(data.sentiment);
    const values = Object.values(data.sentiment);

    new Chart(sentCtx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: labels.map(l => hexToRgba(sentimentColors[l] || COLORS.purple, 0.8)),
          borderWidth: 3,
          borderColor: '#111127',
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 16 } }
        }
      }
    });
  }

  // Emotion Distribution
  const emotionCtx = document.getElementById('chart-emotion');
  if (emotionCtx) {
    const emotionLabels = Object.keys(data.emotion);
    const emotionValues = Object.values(data.emotion);
    const emotionColors = [COLORS.pink, COLORS.cyan, COLORS.purple, COLORS.orange, COLORS.green];

    new Chart(emotionCtx, {
      type: 'polarArea',
      data: {
        labels: emotionLabels,
        datasets: [{
          data: emotionValues,
          backgroundColor: emotionColors.map(c => hexToRgba(c, 0.6)),
          borderColor: emotionColors,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { display: false }
          }
        },
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 14 } }
        }
      }
    });
  }

  // Sentiment by Platform (stacked bar)
  const sentPlatCtx = document.getElementById('chart-sentiment-platform');
  if (sentPlatCtx) {
    const platforms = Object.keys(data.sentiment_by_platform);
    const sentLabels = ['Positive', 'Negative', 'Neutral'];
    const sentColors = [COLORS.green, COLORS.red, COLORS.yellow];

    new Chart(sentPlatCtx, {
      type: 'bar',
      data: {
        labels: platforms,
        datasets: sentLabels.map((label, i) => ({
          label: label,
          data: platforms.map(p => data.sentiment_by_platform[p][label] || 0),
          backgroundColor: hexToRgba(sentColors[i], 0.7),
          borderColor: sentColors[i],
          borderWidth: 1,
          borderRadius: 3
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          x: {
            stacked: true,
            grid: { display: false }
          }
        },
        plugins: { legend: { position: 'top' } }
      }
    });
  }

  // Topic Category
  const topicCtx = document.getElementById('chart-topic');
  if (topicCtx) {
    const topicLabels = Object.keys(data.topic_category);
    const topicValues = Object.values(data.topic_category);

    new Chart(topicCtx, {
      type: 'doughnut',
      data: {
        labels: topicLabels,
        datasets: [{
          data: topicValues,
          backgroundColor: CHART_COLORS.concat([COLORS.teal]).map(c => hexToRgba(c, 0.75)),
          borderWidth: 2,
          borderColor: '#111127',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '55%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 12 } }
        }
      }
    });
  }
}

// ─── Model Performance ──────────────────────────────────────
async function loadModelInfo() {
  const data = await fetchAPI('model-info');
  if (!data || data.error) {
    const tableBody = document.getElementById('model-table-body');
    if (tableBody) {
      tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted);">Run the notebook first to see model results</td></tr>';
    }
    return;
  }

  // Model Comparison Table
  const tableBody = document.getElementById('model-table-body');
  if (tableBody) {
    const models = Object.keys(data.comparison.Accuracy);
    tableBody.innerHTML = models.map(model => {
      const isBest = model === data.best_model;
      return `<tr class="${isBest ? 'best-model' : ''}">
        <td>${model}${isBest ? '<span class="best-badge">🏆 Best</span>' : ''}</td>
        <td>${(data.comparison.Accuracy[model] * 100).toFixed(2)}%</td>
        <td>${(data.comparison.Precision[model] * 100).toFixed(2)}%</td>
        <td>${(data.comparison.Recall[model] * 100).toFixed(2)}%</td>
        <td>${(data.comparison['F1-Score'][model] * 100).toFixed(2)}%</td>
      </tr>`;
    }).join('');
  }

  // Feature Importance Chart
  const featCtx = document.getElementById('chart-feature-importance');
  if (featCtx && data.feature_importances) {
    const features = Object.keys(data.feature_importances);
    const importances = Object.values(data.feature_importances);
    const maxImp = Math.max(...importances);
    const barColors = importances.map(v => {
      const ratio = v / maxImp;
      if (ratio > 0.7) return hexToRgba(COLORS.purple, 0.85);
      if (ratio > 0.4) return hexToRgba(COLORS.cyan, 0.7);
      return hexToRgba(COLORS.blue, 0.5);
    });

    new Chart(featCtx, {
      type: 'bar',
      data: {
        labels: features,
        datasets: [{
          label: 'Importance',
          data: importances,
          backgroundColor: barColors,
          borderRadius: 5,
          borderWidth: 0,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.03)' }
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  // Update best model badge
  const bestBadge = document.getElementById('best-model-badge');
  if (bestBadge) {
    bestBadge.textContent = `🏆 ${data.best_model}`;
  }
}

// ─── Forecast/Prediction ────────────────────────────────────
function initForecast() {
  const form = document.getElementById('forecast-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(form);
    const payload = {};
    formData.forEach((value, key) => {
      payload[key] = isNaN(value) ? value : parseFloat(value);
    });

    const btn = form.querySelector('.btn-predict');
    btn.textContent = '🔄 Predicting...';
    btn.disabled = true;

    try {
      const res = await fetch('/api/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (data.error) {
        showPredictionError(data.error);
      } else {
        showPredictionResult(data);
      }
    } catch (err) {
      showPredictionError('Failed to connect to server');
    }

    btn.textContent = '🔮 Predict Sentiment';
    btn.disabled = false;
  });
}

function showPredictionResult(data) {
  const display = document.getElementById('prediction-display');
  if (!display) return;

  const sentimentClass = data.prediction.toLowerCase();
  const sentimentEmoji = {
    'positive': '😊',
    'negative': '😞',
    'neutral': '😐'
  };

  let barsHtml = '';
  for (const [label, prob] of Object.entries(data.probabilities)) {
    const barColor = label === 'Positive' ? COLORS.green : label === 'Negative' ? COLORS.red : COLORS.yellow;
    barsHtml += `
      <div class="confidence-bar-item">
        <span class="bar-label">${label}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${prob * 100}%; background: ${barColor};"></div>
        </div>
        <span class="bar-value">${(prob * 100).toFixed(1)}%</span>
      </div>
    `;
  }

  display.innerHTML = `
    <div style="font-size: 48px; margin-bottom: 4px;">${sentimentEmoji[sentimentClass] || '🤔'}</div>
    <div class="prediction-badge ${sentimentClass}">${data.prediction}</div>
    <div style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">
      Confidence: <strong style="color: var(--text-primary);">${(data.confidence * 100).toFixed(1)}%</strong>
    </div>
    <div class="confidence-bars">${barsHtml}</div>
  `;
}

function showPredictionError(msg) {
  const display = document.getElementById('prediction-display');
  if (!display) return;
  display.innerHTML = `
    <div class="prediction-placeholder">
      <div class="placeholder-icon">⚠️</div>
      <div>${msg}</div>
    </div>
  `;
}

// ─── Mobile Toggle ──────────────────────────────────────────
function initMobileToggle() {
  const toggle = document.getElementById('mobile-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
}

// ─── Initialize Dashboard ───────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 Initializing Dashboard...');
  
  initNavigation();
  initScrollReveal();
  initMobileToggle();
  initForecast();

  // Load all data sections in parallel
  await Promise.all([
    loadOverview(),
    loadPlatformComparison(),
    loadEngagementTrends(),
    loadCampaignPerformance(),
    loadSentimentDistribution(),
    loadModelInfo()
  ]);

  console.log('✅ Dashboard loaded successfully!');
});
