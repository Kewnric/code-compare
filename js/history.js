/* ============================================================
   HISTORY.JS — Analytics / History Rendering
   ============================================================ */

function renderHeatmap() {
  const container = document.getElementById('heatmap-container');
  if (!container) return;

  const activityMap = {};
  state.history.forEach(log => {
    const dateStr = new Date(log.startTime).toISOString().split('T')[0];
    activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
  });

  let html = '<div class="heatmap-grid">';
  const today = new Date();
  const oneYearAgo = new Date(today);
  oneYearAgo.setDate(today.getDate() - 364);

  for (let i = 0; i < 365; i++) {
    const d = new Date(oneYearAgo);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const count = activityMap[dateStr] || 0;

    let level = 0;
    if (count === 1) level = 1;
    else if (count === 2) level = 2;
    else if (count >= 3 && count <= 4) level = 3;
    else if (count > 4) level = 4;

    html += `<div class="heatmap-cell" data-level="${level}" title="${dateStr}: ${count} submissions"></div>`;
  }
  html += '</div>';
  container.innerHTML = html;
}

function renderSRSQueue() {
  const container = document.getElementById('srs-container');
  if (!container) return;

  const bestScores = {};
  state.history.forEach(log => {
    if (!bestScores[log.challengeId] || log.score > bestScores[log.challengeId].score) {
      bestScores[log.challengeId] = log;
    }
  });

  const reviewQueue = Object.values(bestScores)
    .filter(log => log.score < 100)
    .sort((a, b) => a.score - b.score) 
    .slice(0, 3); 

  if (reviewQueue.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding: 1rem;"><p>You're all caught up! 100% on all attempted challenges.</p></div>`;
    return;
  }

  container.innerHTML = reviewQueue.map(log => {
    const challenge = state.challenges.find(c => c.id === log.challengeId);
    if (!challenge) return '';
    return `
      <div class="card" style="border-left: 4px solid var(--color-warning);">
        <h3 style="font-weight:700; font-size:1rem; margin-bottom:0.5rem;">${escapeHTML(challenge.title)}</h3>
        <p style="font-size: 0.8125rem; color: var(--text-secondary); margin-bottom: 0.75rem;">Your best score: <span style="color:var(--color-warning); font-weight:700;">${log.score}%</span></p>
        <button onclick="window.location.href='index.html'" class="btn btn-secondary btn-sm" style="width:100%;">
          <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> Review Now
        </button>
      </div>
    `;
  }).join('');
}

function renderHistory() {
  renderHeatmap(); 
  renderSRSQueue(); 

  const overviewContainer = document.getElementById('view-history-overview');
  let badgesHtml = '';
  if (state.badges && state.badges.length > 0) {
    badgesHtml = `
      <h2 style="font-size: 1.125rem; margin-bottom: 0.75rem; margin-top: 2rem;">Achievement Badges</h2>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 2rem;">
        ${state.badges.map(b => `
          <div style="background: var(--color-primary-subtle); color: var(--color-primary); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid rgba(99, 102, 241, 0.2); display: flex; align-items: center; gap: 0.5rem; font-weight: 700;">
            <i data-lucide="award" style="width: 20px; height: 20px;"></i> ${escapeHTML(b)}
          </div>
        `).join('')}
      </div>
    `;

    const historyHeader = Array.from(overviewContainer.querySelectorAll('h2')).find(el => el.innerText === 'Full History');
    if (historyHeader) {
      historyHeader.insertAdjacentHTML('beforebegin', badgesHtml);
    }
  }

  const container = document.getElementById('history-container');
  if (!container) return;

  let html = '';
  const allCategories = [...state.categories, 'Uncategorized'];

  allCategories.forEach(cat => {
    const catChallenges = state.challenges.filter(c => c.category === cat);
    if (catChallenges.length === 0) return;

    html += `
      <details class="snippet-folder" style="margin-bottom: 1.5rem;">
        <summary class="snippet-folder-summary" style="font-size: 1.1rem; padding: 0.75rem 1rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md);">
          <i data-lucide="chevron-right" class="folder-icon"></i>
          ${escapeHTML(cat)}
        </summary>
        <div class="snippet-folder-content" style="padding-top: 1rem; border-left: none; margin-left: 0; padding-left: 0;">
          <div class="card-grid stagger-children">
            ${catChallenges.map(c => {
      const logs = state.history.filter(h => h.challengeId === c.id);
      const bestScore = logs.length > 0 ? Math.max(...logs.map(l => l.score)) : null;
      return `
                <div class="card">
                  <h3 style="font-weight:700; font-size:1.1rem; margin-bottom:0.75rem;">${escapeHTML(c.title)}</h3>
                  <div style="display:flex; gap:0.75rem; margin-bottom:1rem;">
                    ${bestScore !== null ? `
                      <div style="display:flex; align-items:center; gap:0.375rem; font-size:0.8125rem;">
                        <i data-lucide="trophy" style="width:14px;height:14px;color:var(--color-warning);"></i>
                        <span style="font-weight:600; color:var(--text-secondary);">Best: ${bestScore}%</span>
                      </div>
                    ` : ''}
                  </div>
                  <button onclick="showHistoryDetail('${c.id}')" class="btn btn-practice">
                    <i data-lucide="history" style="width:16px;height:16px;"></i> View History
                  </button>
                </div>
              `;
    }).join('')}
          </div>
        </div>
      </details>
    `;
  });

  container.innerHTML = html || '<p class="empty-state">No history entries found.</p>';
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function showHistoryDetail(challengeId) {
  const detailSection = document.getElementById('view-history-detail');
  const overviewSection = document.getElementById('view-history-overview');

  if (overviewSection) overviewSection.classList.add('hidden');
  if (detailSection) detailSection.classList.remove('hidden');

  renderHistoryDetail(challengeId);
}

function backToHistoryOverview() {
  const detailSection = document.getElementById('view-history-detail');
  const overviewSection = document.getElementById('view-history-overview');

  if (detailSection) detailSection.classList.add('hidden');
  if (overviewSection) overviewSection.classList.remove('hidden');
}

// Bind globally for checkbox actions
window.toggleAllBulk = function(source) {
  const cbs = document.querySelectorAll('.bulk-history-cb');
  cbs.forEach(cb => cb.checked = source.checked);
};

function renderHistoryDetail(challengeId) {
  const challenge = state.challenges.find(c => c.id === challengeId);
  if (!challenge) return;

  document.getElementById('history-detail-title').innerText = challenge.title;
  const container = document.getElementById('history-detail-container');
  const logs = state.history.filter(h => h.challengeId === challengeId);

  if (logs.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="border:2px dashed var(--border-color); border-radius:var(--radius-lg); background:var(--bg-surface);">
        <i data-lucide="history"></i>
        <h2>No History Yet</h2>
        <p>You haven't practiced this program yet.</p>
      </div>
    `;
  } else {
    // Inject Table and Toggle Checkbox Button
    container.innerHTML = `
      <div style="display:flex; justify-content:flex-end; margin-bottom: 1rem;">
         <button onclick="document.getElementById('history-table').classList.toggle('show-bulk-actions')" class="btn btn-secondary btn-sm">
            <i data-lucide="check-square" style="width:16px;height:16px;"></i> Toggle Bulk Actions
         </button>
      </div>
      <div class="table-container">
        <table class="table" id="history-table">
          <thead>
            <tr>
              <th class="bulk-checkbox-col" style="padding-right:0;"><input type="checkbox" onclick="toggleAllBulk(this)"></th>
              <th>Date</th>
              <th>Version</th>
              <th>Score</th>
              <th style="text-align:right;">Time Spent</th>
              <th style="text-align:center;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${logs.map(entry => `
              <tr>
                <td class="bulk-checkbox-col" style="padding-right:0;"><input type="checkbox" class="bulk-history-cb" value="${entry.id}"></td>
                <td style="color:var(--text-secondary);">
                  ${entry.date}
                  <span style="display:block; font-size:0.75rem; opacity:0.7;">${new Date(entry.startTime).toLocaleTimeString()}</span>
                </td>
                <td style="font-weight:600;">${escapeHTML(entry.challengeTitle.split(' - ')[1] || 'Unknown')}</td>
                <td>
                  <span class="score-badge ${entry.score === 100 ? 'score-perfect' : 'score-partial'}">
                    ${entry.score}%
                  </span>
                </td>
                <td style="text-align:right; color:var(--text-secondary);">${formatTimeDisplay(entry.duration)}</td>
                <td style="text-align:center;">
                  <button onclick="viewHistoricalDiff('${entry.id}', '${challengeId}')" class="btn btn-ghost" title="View Code Comparison" id="view-diff-${entry.id}">
                    <i data-lucide="eye" style="width:16px;height:16px;color:var(--color-primary);"></i>
                  </button>
                  <button onclick="deleteHistoryLog('${entry.id}', '${challengeId}')" class="btn btn-ghost" title="Delete Log" id="delete-log-${entry.id}">
                    <i data-lucide="trash-2" style="width:16px;height:16px;color:var(--color-danger);"></i>
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
  lucide.createIcons();
}

function viewHistoricalDiff(id, challengeId) {
  const entry = state.history.find(h => h.id === id);
  if (!entry) return;
  const diffResults = computeDiffs(entry.userCode || '', entry.expectedCode || '');
  setSessionParam('lastDiffs', diffResults.diffs);
  setSessionParam('solutionBack', 'analytics');
  setSessionParam('solutionChallengeId', challengeId);
  window.location.href = 'solution.html';
}

function deleteHistoryLog(id, challengeId) {
  showConfirm("Delete Record", "Are you sure you want to delete this history record?", () => {
    state.history = state.history.filter(h => h.id !== id);
    saveData();
    renderHistoryDetail(challengeId);
  });
}