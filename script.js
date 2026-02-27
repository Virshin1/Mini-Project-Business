/* ============================================================
   Zomato Restaurant Analytics Dashboard – Bengaluru
   Pure vanilla JS + Chart.js 4
   ============================================================ */

(() => {
  'use strict';

  // ── State ────────────────────────────────────────────────────
  let RAW_DATA = [];
  let filteredData = [];
  const TABLE_PAGE_SIZE = 100;
  const charts = {};

  const CLUSTER_COLORS = [
    'rgba(59,130,246,.65)',   // 0 – blue
    'rgba(16,185,129,.65)',   // 1 – emerald
    'rgba(139,92,246,.65)',   // 2 – violet
  ];
  const CLUSTER_BORDERS = [
    'rgba(59,130,246,.9)',
    'rgba(16,185,129,.9)',
    'rgba(139,92,246,.9)',
  ];

  // ── DOM shortcut ─────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  // ── Init ─────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const res = await fetch('zomato_cleaned.json');
      RAW_DATA = await res.json();
      filteredData = [...RAW_DATA];
      hideLoader();
      bindEvents();
      update();
    } catch (err) {
      console.error('Failed to load data:', err);
      $('loader').querySelector('.loader-text').textContent =
        'Error loading data. Ensure zomato_cleaned.json is in the same directory.';
    }
  });

  function hideLoader() {
    const el = $('loader');
    el.classList.add('hidden');
    setTimeout(() => el.remove(), 500);
  }

  // ── Filter Logic ─────────────────────────────────────────────
  function applyFilters() {
    const rMin = +$('filter-rating-min').value;
    const rMax = +$('filter-rating-max').value;
    const cMin = +$('filter-cost-min').value;
    const cMax = +$('filter-cost-max').value;
    const cluster = $('filter-cluster').value;
    const demand  = $('filter-demand').value;

    filteredData = RAW_DATA.filter((d) => {
      if (d.rate < rMin || d.rate > rMax) return false;
      if (d.approx_cost_for_two < cMin || d.approx_cost_for_two > cMax) return false;
      if (cluster !== 'all' && d.cluster !== +cluster) return false;
      if (demand  !== 'all' && d.high_demand !== +demand) return false;
      return true;
    });
    update();
  }

  function resetFilters() {
    $('filter-rating-min').value = 0;
    $('filter-rating-max').value = 5;
    $('filter-cost-min').value = 0;
    $('filter-cost-max').value = 6000;
    $('filter-cluster').value = 'all';
    $('filter-demand').value = 'all';
    updateRangeLabels();
    filteredData = [...RAW_DATA];
    update();
  }

  function updateRangeLabels() {
    $('rating-val').textContent =
      `${(+$('filter-rating-min').value).toFixed(1)} – ${(+$('filter-rating-max').value).toFixed(1)}`;
    $('cost-val').textContent =
      `${(+$('filter-cost-min').value).toLocaleString()} – ${(+$('filter-cost-max').value).toLocaleString()}`;
  }

  // ── Bind Events ──────────────────────────────────────────────
  function bindEvents() {
    const ids = [
      'filter-rating-min', 'filter-rating-max',
      'filter-cost-min',   'filter-cost-max',
      'filter-cluster',    'filter-demand',
    ];
    ids.forEach((id) => {
      $(id).addEventListener('input', () => {
        updateRangeLabels();
        applyFilters();
      });
    });

    $('btn-reset-filters').addEventListener('click', resetFilters);
    $('btn-predict').addEventListener('click', predictRevenue);
    $('btn-csv').addEventListener('click', downloadCSV);
    $('table-search').addEventListener('input', renderTable);
    $('pred-rating').addEventListener('input', () => {
      $('pred-rating-val').textContent = (+$('pred-rating').value).toFixed(1);
    });
  }

  // ── Master Update ────────────────────────────────────────────
  function update() {
    updateKPIs();
    renderCharts();
    renderTable();
    renderInsights();
  }

  // ── KPIs ─────────────────────────────────────────────────────
  function updateKPIs() {
    const n = filteredData.length;
    if (n === 0) {
      $('kpi-rating').textContent  = '--';
      $('kpi-cost').textContent    = '--';
      $('kpi-revenue').textContent = '--';
      $('kpi-total').textContent   = '0';
      $('kpi-demand').textContent  = '--';
      return;
    }
    const avgRate = filteredData.reduce((s, d) => s + d.rate, 0) / n;
    const avgCost = filteredData.reduce((s, d) => s + d.approx_cost_for_two, 0) / n;
    const avgRev  = filteredData.reduce((s, d) => s + d.revenue, 0) / n;
    const hd      = filteredData.filter((d) => d.high_demand === 1).length;

    $('kpi-rating').textContent  = avgRate.toFixed(2);
    $('kpi-cost').textContent    = `₹${Math.round(avgCost).toLocaleString()}`;
    $('kpi-revenue').textContent = `₹${formatCompact(avgRev)}`;
    $('kpi-total').textContent   = n.toLocaleString();
    $('kpi-demand').textContent  = `${((hd / n) * 100).toFixed(1)}%`;
  }

  function formatCompact(num) {
    if (num >= 1e7) return (num / 1e7).toFixed(2) + ' Cr';
    if (num >= 1e5) return (num / 1e5).toFixed(2) + ' L';
    if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
    return Math.round(num).toLocaleString();
  }

  // ── Charts shared config ─────────────────────────────────────
  const FONT = { family: "'Inter', sans-serif" };
  const chartBase = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { font: { ...FONT, size: 11 }, usePointStyle: true, padding: 14, boxWidth: 8 },
      },
    },
    scales: {
      x: {
        ticks: { font: { ...FONT, size: 10 } },
        grid: { color: 'rgba(0,0,0,.03)' },
      },
      y: {
        ticks: { font: { ...FONT, size: 10 } },
        grid: { color: 'rgba(0,0,0,.05)' },
      },
    },
  };

  function axisTitle(text) {
    return { display: true, text, font: { ...FONT, size: 11, weight: '600' }, color: '#64748b' };
  }

  function renderCharts() {
    renderScatter();
    renderClusterBar();
    renderRevenueHist();
    renderDemandPricing();
    renderRatingHist();
  }

  /* 1 – Scatter: Pricing vs Rating */
  function renderScatter() {
    destroyChart('scatter');
    const sample = downsample(filteredData, 2000);
    const datasets = [0, 1, 2].map((c) => ({
      label: `Cluster ${c}`,
      data: sample.filter((d) => d.cluster === c).map((d) => ({ x: d.approx_cost_for_two, y: d.rate })),
      backgroundColor: CLUSTER_COLORS[c],
      pointRadius: 2.5,
      pointHoverRadius: 4,
    }));
    charts.scatter = new Chart($('chart-scatter'), {
      type: 'scatter',
      data: { datasets },
      options: {
        ...chartBase,
        plugins: {
          ...chartBase.plugins,
          tooltip: { callbacks: { label: (ctx) => `Cost: ₹${ctx.parsed.x}  |  Rating: ${ctx.parsed.y}` } },
        },
        scales: {
          x: { ...chartBase.scales.x, title: axisTitle('Cost for Two (₹)') },
          y: { ...chartBase.scales.y, title: axisTitle('Rating'), min: 0, max: 5 },
        },
      },
    });
  }

  /* 2 – Cluster Distribution */
  function renderClusterBar() {
    destroyChart('cluster');
    const counts = [0, 1, 2].map((c) => filteredData.filter((d) => d.cluster === c).length);
    charts.cluster = new Chart($('chart-cluster'), {
      type: 'bar',
      data: {
        labels: ['Cluster 0', 'Cluster 1', 'Cluster 2'],
        datasets: [{
          label: 'Restaurants',
          data: counts,
          backgroundColor: CLUSTER_COLORS,
          borderColor: CLUSTER_BORDERS,
          borderWidth: 1,
          borderRadius: 5,
        }],
      },
      options: {
        ...chartBase,
        plugins: { ...chartBase.plugins, legend: { display: false } },
        scales: {
          x: { ...chartBase.scales.x },
          y: { ...chartBase.scales.y, beginAtZero: true, title: axisTitle('Count') },
        },
      },
    });
  }

  /* 3 – Revenue Histogram */
  function renderRevenueHist() {
    destroyChart('revenue');
    const revenues = filteredData.map((d) => d.revenue);
    const { labels, bins } = histogram(revenues, 15);
    charts.revenue = new Chart($('chart-revenue'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Restaurants',
          data: bins,
          backgroundColor: 'rgba(139,92,246,.45)',
          borderColor: 'rgba(139,92,246,.8)',
          borderWidth: 1,
          borderRadius: 3,
        }],
      },
      options: {
        ...chartBase,
        plugins: { ...chartBase.plugins, legend: { display: false } },
        scales: {
          x: { ...chartBase.scales.x, title: axisTitle('Revenue (₹)') },
          y: { ...chartBase.scales.y, beginAtZero: true, title: axisTitle('Count') },
        },
      },
    });
  }

  /* 4 – Demand vs Pricing */
  function renderDemandPricing() {
    destroyChart('demand');
    const bucketLabels = ['0–200', '200–500', '500–1K', '1K–2K', '2K+'];
    const getBucket = (c) => {
      if (c < 200)  return 0;
      if (c < 500)  return 1;
      if (c < 1000) return 2;
      if (c < 2000) return 3;
      return 4;
    };
    const high = Array(5).fill(0);
    const low  = Array(5).fill(0);
    filteredData.forEach((d) => {
      const b = getBucket(d.approx_cost_for_two);
      d.high_demand === 1 ? high[b]++ : low[b]++;
    });
    charts.demand = new Chart($('chart-demand'), {
      type: 'bar',
      data: {
        labels: bucketLabels,
        datasets: [
          { label: 'High Demand', data: high, backgroundColor: 'rgba(244,63,94,.5)', borderRadius: 4 },
          { label: 'Low Demand',  data: low,  backgroundColor: 'rgba(59,130,246,.4)', borderRadius: 4 },
        ],
      },
      options: {
        ...chartBase,
        scales: {
          x: { ...chartBase.scales.x, title: axisTitle('Cost Range (₹)') },
          y: { ...chartBase.scales.y, beginAtZero: true, title: axisTitle('Count') },
        },
      },
    });
  }

  /* 5 – Rating Histogram */
  function renderRatingHist() {
    destroyChart('rating');
    const ratings = filteredData.map((d) => d.rate);
    const labels = [];
    const bins = [];
    for (let r = 1.0; r <= 5.0; r += 0.2) {
      const lo = +r.toFixed(1);
      const hi = +(r + 0.2).toFixed(1);
      labels.push(`${lo}–${hi}`);
      bins.push(ratings.filter((v) => v >= lo && v < hi).length);
    }
    charts.rating = new Chart($('chart-rating'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Restaurants',
          data: bins,
          backgroundColor: 'rgba(59,130,246,.4)',
          borderColor: 'rgba(59,130,246,.75)',
          borderWidth: 1,
          borderRadius: 3,
        }],
      },
      options: {
        ...chartBase,
        plugins: { ...chartBase.plugins, legend: { display: false } },
        scales: {
          x: { ...chartBase.scales.x, title: axisTitle('Rating') },
          y: { ...chartBase.scales.y, beginAtZero: true, title: axisTitle('Count') },
        },
      },
    });
  }

  function destroyChart(key) {
    if (charts[key]) { charts[key].destroy(); charts[key] = null; }
  }

  // ── Histogram helper ─────────────────────────────────────────
  function histogram(values, numBins) {
    if (!values.length) return { labels: [], bins: [] };
    let realMin = Infinity, realMax = -Infinity;
    for (const v of values) {
      if (v < realMin) realMin = v;
      if (v > realMax) realMax = v;
    }
    const step = (realMax - realMin) / numBins || 1;
    const labels = [];
    const bins = Array(numBins).fill(0);
    for (let i = 0; i < numBins; i++) {
      labels.push(`${formatCompact(realMin + i * step)}–${formatCompact(realMin + (i + 1) * step)}`);
    }
    for (const v of values) {
      let idx = Math.floor((v - realMin) / step);
      if (idx >= numBins) idx = numBins - 1;
      if (idx < 0) idx = 0;
      bins[idx]++;
    }
    return { labels, bins };
  }

  function downsample(arr, maxN) {
    if (arr.length <= maxN) return arr;
    const step = arr.length / maxN;
    const out = [];
    for (let i = 0; i < maxN; i++) out.push(arr[Math.floor(i * step)]);
    return out;
  }

  // ── Revenue Predictor ────────────────────────────────────────
  function predictRevenue() {
    const rating = +$('pred-rating').value;
    const votes  = +$('pred-votes').value;
    const cost   = +$('pred-cost').value;
    const revenue = rating * votes * cost;

    const el = $('predictor-result');
    $('pred-result-value').textContent =
      `₹${revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    el.style.display = 'block';
    el.style.animation = 'none';
    el.offsetHeight; // reflow
    el.style.animation = 'fadeIn .3s ease';
  }

  // ── Data Table ───────────────────────────────────────────────
  function renderTable() {
    const q = ($('table-search')?.value || '').toLowerCase();
    let rows = filteredData;
    if (q) {
      rows = rows.filter((d) =>
        Object.values(d).some((v) => String(v).toLowerCase().includes(q))
      );
    }
    const display = rows.slice(0, TABLE_PAGE_SIZE);
    $('table-body').innerHTML = display.map((d, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${d.rate.toFixed(1)}</td>
        <td>₹${d.approx_cost_for_two.toLocaleString()}</td>
        <td>${d.votes.toLocaleString()}</td>
        <td><span class="cluster-badge cluster-${d.cluster}">${d.cluster}</span></td>
        <td>₹${formatCompact(d.revenue)}</td>
        <td><span class="status-${d.online_order ? 'yes' : 'no'}">${d.online_order ? 'Yes' : 'No'}</span></td>
        <td><span class="status-${d.high_demand ? 'yes' : 'no'}">${d.high_demand ? 'Yes' : 'No'}</span></td>
      </tr>
    `).join('');
    $('table-info').textContent =
      `Showing ${display.length} of ${rows.length} restaurants (${filteredData.length} filtered)`;
  }

  // ── CSV Download ─────────────────────────────────────────────
  function downloadCSV() {
    const header = 'Rating,Cost,Votes,Cluster,Revenue,Online Order,High Demand\n';
    const body = filteredData.map((d) =>
      `${d.rate},${d.approx_cost_for_two},${d.votes},${d.cluster},${d.revenue},${d.online_order},${d.high_demand}`
    ).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zomato_filtered_data.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Business Insights ────────────────────────────────────────
  const INSIGHT_COLORS = ['blue', 'emerald', 'amber', 'rose', 'violet', 'indigo'];

  function renderInsights() {
    const n = filteredData.length;
    if (n === 0) {
      $('insights-grid').innerHTML =
        '<p style="color:var(--text-muted);font-size:.84rem">No data matches the current filters.</p>';
      return;
    }

    // Per-cluster stats
    const clusterStats = [0, 1, 2].map((c) => {
      const items = filteredData.filter((d) => d.cluster === c);
      const cnt = items.length;
      return {
        cluster: c,
        count: cnt,
        avgRev:  cnt ? items.reduce((s, d) => s + d.revenue, 0) / cnt : 0,
        avgCost: cnt ? items.reduce((s, d) => s + d.approx_cost_for_two, 0) / cnt : 0,
        avgRate: cnt ? items.reduce((s, d) => s + d.rate, 0) / cnt : 0,
      };
    }).sort((a, b) => b.avgRev - a.avgRev);
    const top = clusterStats[0];

    // Rating segments
    const highRated = filteredData.filter((d) => d.rate >= 4.0);
    const lowRated  = filteredData.filter((d) => d.rate < 4.0);
    const hrRev = highRated.length ? highRated.reduce((s, d) => s + d.revenue, 0) / highRated.length : 0;
    const lrRev = lowRated.length  ? lowRated.reduce((s, d) => s + d.revenue, 0) / lowRated.length  : 0;

    // Online ordering
    const online  = filteredData.filter((d) => d.online_order === 1);
    const offline = filteredData.filter((d) => d.online_order === 0);
    const onPct  = online.length  ? (online.filter((d) => d.high_demand === 1).length / online.length * 100) : 0;
    const offPct = offline.length ? (offline.filter((d) => d.high_demand === 1).length / offline.length * 100) : 0;

    // Pricing quartiles
    const costs = filteredData.map((d) => d.approx_cost_for_two).sort((a, b) => a - b);
    const q25 = costs[Math.floor(costs.length * 0.25)];
    const q75 = costs[Math.floor(costs.length * 0.75)];

    const hdPct = (filteredData.filter((d) => d.high_demand === 1).length / n * 100).toFixed(1);

    const insights = [
      {
        tag: 'Revenue',
        title: 'Premium Cluster Revenue',
        metric: `₹${formatCompact(top.avgRev)}`,
        metricLabel: `Cluster ${top.cluster} avg revenue`,
        text: `Average cost of ₹${Math.round(top.avgCost)} for two. Leading all clusters in revenue generation.`,
      },
      {
        tag: 'Pricing',
        title: 'Optimal Pricing Range',
        metric: `₹${q25} – ₹${q75}`,
        metricLabel: 'Interquartile range',
        text: `Restaurants within this range capture 50% of the market share.`,
      },
      {
        tag: 'Correlation',
        title: 'Rating vs Revenue',
        metric: `${hrRev > lrRev ? Math.round(hrRev / lrRev * 100 - 100) + '%' : '—'}`,
        metricLabel: 'Revenue premium for 4.0+ rated',
        text: `High-rated restaurants earn ₹${formatCompact(hrRev)} avg vs ₹${formatCompact(lrRev)} for sub-4.0.`,
      },
      {
        tag: 'Online',
        title: 'Online Ordering Impact',
        metric: `+${(onPct - offPct).toFixed(1)}pp`,
        metricLabel: 'Demand lift from online orders',
        text: `${onPct.toFixed(1)}% online high-demand vs ${offPct.toFixed(1)}% offline restaurants.`,
      },
      {
        tag: 'Demand',
        title: 'Demand Concentration',
        metric: `${hdPct}%`,
        metricLabel: 'High demand restaurants',
        text: `${filteredData.filter((d) => d.high_demand === 1).length.toLocaleString()} of ${n.toLocaleString()} filtered restaurants qualify.`,
      },
      {
        tag: 'Quality',
        title: 'Top-Rated Segment',
        metric: `${highRated.length.toLocaleString()}`,
        metricLabel: `${(highRated.length / n * 100).toFixed(1)}% of total`,
        text: `Restaurants with ratings of 4.0 or above, forming the premium tier.`,
      },
    ];

    $('insights-grid').innerHTML = insights.map((ins, i) => `
      <div class="insight-card" data-color="${INSIGHT_COLORS[i]}">
        <div class="insight-tag">${ins.tag}</div>
        <div class="insight-metric">${ins.metric}</div>
        <div class="insight-metric-label">${ins.metricLabel}</div>
        <div class="insight-divider"></div>
        <div class="insight-title">${ins.title}</div>
        <div class="insight-text">${ins.text}</div>
      </div>
    `).join('');
  }
})();
