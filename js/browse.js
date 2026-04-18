/* ============================================================
   BROWSE.JS — Browse View Rendering (with Dynamic Locks)
   ============================================================ */

function getCompletedCount(categoryName) {
  const catChallenges = state.challenges.filter(c => c.category === categoryName);
  let completed = 0;
  catChallenges.forEach(c => {
    const logs = state.history.filter(h => h.challengeId === c.id);
    if (logs.some(l => l.score === 100)) completed++;
  });
  return completed;
}

function renderBrowse() {
  const container = document.getElementById('browse-container');
  if (!container) return;

  let html = '';
  const allCategories = [...state.categories, 'Uncategorized'];
  const searchInput = document.getElementById('browse-search');
  const query = searchInput ? searchInput.value.trim() : '';
  let hasResults = false;

  // Retrieve opened category state. Default to first if null.
  let openCat = getSessionParam('browseOpenCat');
  if (!openCat && allCategories.length > 0) {
    openCat = allCategories[0];
  }

  allCategories.forEach(cat => {
    let catChallenges = state.challenges.filter(c => c.category === cat);

    if (query) {
      catChallenges = catChallenges.filter(c =>
        fuzzyMatch(c.title, query) || (c.tags || []).some(t => fuzzyMatch(t, query))
      );
    }

    if (catChallenges.length === 0) return;
    hasResults = true;

    // --- Dynamic Check Lock Status ---
    let isLocked = false;
    let lockMessage = '';

    const req = state.categoryRequirements ? state.categoryRequirements[cat] : null;

    if (req && req.reqCat !== 'None') {
      const completed = getCompletedCount(req.reqCat);
      if (completed < req.count) {
        isLocked = true;
        lockMessage = `Requires ${req.count} completed program(s) in "${escapeHTML(req.reqCat)}" (Currently: ${completed})`;
      }
    }

    // Open if matching search, or if it is the specifically targeted open category
    const isTargetCat = (cat === openCat);
    const isOpenAttr = (query && !isLocked) ? 'open' : (isTargetCat && !isLocked ? 'open' : '');
    const lockedClass = isLocked ? 'folder-locked' : '';
    const lockIcon = isLocked ? `<i data-lucide="lock" class="lock-icon" title="${lockMessage}"></i>` : '';

    html += `
      <details class="snippet-folder ${lockedClass}" style="margin-bottom: 1.5rem;" ${isOpenAttr} ontoggle="if(this.open) setSessionParam('browseOpenCat', '${escapeHTML(cat)}')">
        <summary class="snippet-folder-summary" style="font-size: 1.1rem; padding: 0.75rem 1rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md);">
          <i data-lucide="chevron-right" class="folder-icon"></i>
          ${escapeHTML(cat)} ${lockIcon}
          <span style="margin-left: auto; background: var(--color-primary-subtle); color: var(--color-primary); padding: 0.125rem 0.625rem; border-radius: 1rem; font-size: 0.75rem;">
            ${isLocked ? 'LOCKED' : catChallenges.length}
          </span>
        </summary>
        
        <div class="snippet-folder-content" style="padding-top: 1rem; border-left: none; margin-left: 0; padding-left: 0;">
          ${isLocked ? '' : `
            <div class="card-grid stagger-children">
              ${catChallenges.map(c => {
      const vCount = c.variants.length;
      // Feature: Tally attempt counts
      const attemptsCount = state.history.filter(h => h.challengeId === c.id).length;
      return `
                  <div class="card" id="card-${c.id}">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.5rem;">
                      <h3 style="font-weight:700; font-size:1.1rem; color:var(--text-primary);">${escapeHTML(c.title)}</h3>
                      <span class="version-pill">${vCount} version${vCount !== 1 ? 's' : ''}</span>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:0.375rem; margin-bottom:0.75rem;">
                      <span class="badge badge-neutral"><i data-lucide="rotate-ccw" style="width:12px;height:12px;margin-right:2px;"></i> ${attemptsCount} Attempt${attemptsCount !== 1 ? 's' : ''}</span>
                      ${(c.tags || []).map(t => `<span class="badge badge-primary">${escapeHTML(t)}</span>`).join('')}
                    </div>
                    <p class="line-clamp-2" style="font-size:0.875rem; color:var(--text-secondary); margin-bottom:1rem; min-height:2.5rem;">
                      ${escapeHTML(c.coverDescription || c.variants[0]?.description || 'No description.')}
                    </p>
                    <div style="margin-top:auto;">
                      <button onclick="promptTimer('${c.id}')" class="btn btn-practice" id="practice-btn-${c.id}">
                        <i data-lucide="play" style="width:16px;height:16px;fill:currentColor;"></i> Practice
                      </button>
                    </div>
                  </div>
                `;
    }).join('')}
            </div>
          `}
        </div>
      </details>
    `;
  });

  if (!hasResults && query) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="search-x"></i>
        <h2>No programs found for "${escapeHTML(query)}"</h2>
      </div>`;
  } else {
    container.innerHTML = html || '<p class="empty-state">No challenges found.</p>';
  }

  // Restore Window Scroll Position seamlessly
  setTimeout(() => {
    window.scrollTo(0, getSessionParam('browseScroll') || 0);
  }, 50);

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// --- Timer Modal ---
function promptTimer(challengeId) {
  // Save scroll before triggering overlay/navigating
  setSessionParam('browseScroll', window.scrollY);

  pendingChallengeId = challengeId;
  const challenge = state.challenges.find(c => c.id === challengeId);

  const variantSelect = document.getElementById('timer-variant-select');
  variantSelect.innerHTML = challenge.variants.map(v =>
    `<option value="${v.id}">${escapeHTML(v.name)}</option>`
  ).join('');

  document.getElementById('timer-h').value = '0';
  document.getElementById('timer-m').value = '0';
  document.getElementById('timer-s').value = '0';
  document.getElementById('timer-modal').classList.remove('hidden');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeTimerModal() {
  document.getElementById('timer-modal').classList.add('hidden');
}

function confirmStartPractice() {
  setSessionParam('browseScroll', window.scrollY);

  const h = parseInt(document.getElementById('timer-h').value) || 0;
  const m = parseInt(document.getElementById('timer-m').value) || 0;
  const s = parseInt(document.getElementById('timer-s').value) || 0;
  const vId = document.getElementById('timer-variant-select').value;

  closeTimerModal();

  // Store practice params and navigate
  setSessionParam('practiceChallenge', pendingChallengeId);
  setSessionParam('practiceVariant', vId);
  setSessionParam('timeLimit', (h * 3600) + (m * 60) + s);

  window.location.href = 'practice.html';
}