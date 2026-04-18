/* ============================================================
   STUDY.JS — Training Grounds: Snippets, Try Coding, 
   Related Challenges & Written Study
   ============================================================ */

let activeSnippetId = null;
let currentSnippetVariants = [];
let activeExampleIndex = 0;
let tryCodingTargetCodes = [];
let tryCodingTargetStarterCode = ''; 

// --- Tab Switching ---
function switchStudyTab(tabId, btnEl) {
  document.querySelectorAll('.study-tab').forEach(el => el.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  document.querySelectorAll('.study-tab-pane').forEach(el => el.classList.add('hidden'));
  document.getElementById('tab-' + tabId).classList.remove('hidden');

  if (tabId === 'snippets') {
    renderSnippetList();
  }
}

// --- Snippet Manager ---
function renderStudyArea() {
  renderSnippetList();
}

function renderSnippetList() {
  const container = document.getElementById('snippet-list-container');
  if (!container) return; 

  const searchInput = document.getElementById('snippet-search');
  const query = searchInput ? searchInput.value.trim() : '';

  let html = '';
  const allCategories = [...(state.snippetCategories || []), 'Uncategorized'];

  let hasResults = false;

  // Retrieve opened category state. Default to first if null.
  let openCat = getSessionParam('studyOpenCat');
  if (!openCat && allCategories.length > 0) {
    openCat = allCategories[0];
  }

  allCategories.forEach(cat => {
    let catSnippets = (state.snippets || []).filter(s => (s.category || 'Uncategorized') === cat);

    if (query) {
      catSnippets = catSnippets.filter(s =>
        fuzzyMatch(s.title, query) || (s.tags || []).some(t => fuzzyMatch(t, query))
      );
    }

    if (catSnippets.length === 0) return;
    hasResults = true;

    // Open if matching search, or if it is the specifically targeted open category
    const isTargetCat = (cat === openCat);
    const isOpenAttr = query ? 'open' : (isTargetCat ? 'open' : '');

    html += `
      <details class="snippet-folder" ${isOpenAttr} ontoggle="if(this.open) setSessionParam('studyOpenCat', '${escapeHTML(cat)}')">
        <summary class="snippet-folder-summary">
          <i data-lucide="chevron-right" class="folder-icon"></i>
          ${escapeHTML(cat)}
          <span style="margin-left: auto; background: var(--bg-surface-hover); padding: 0.125rem 0.375rem; border-radius: 1rem; font-size: 0.65rem; color: var(--text-primary); text-shadow: none;">${catSnippets.length}</span>
        </summary>
        <div class="snippet-folder-content">
          ${catSnippets.map(s => `
            <div class="snippet-list-item ${activeSnippetId === s.id ? 'active' : ''}" onclick="selectSnippet('${s.id}')">
              <div class="snippet-list-title">${escapeHTML(s.title)}</div>
              ${s.tags && s.tags.length > 0 ? `
                <div style="display:flex; gap:0.25rem; margin-top:0.375rem; flex-wrap:wrap;">
                  ${s.tags.map(t => `<span class="badge badge-primary" style="font-size:0.6rem; padding:0.125rem 0.375rem;">${escapeHTML(t)}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </details>
    `;
  });

  if (!hasResults && query) {
    container.innerHTML = `<p style="color:var(--text-tertiary); font-size:0.875rem; padding: 1rem; text-align:center;">No snippets found for "${escapeHTML(query)}"</p>`;
  } else {
    container.innerHTML = html || `<p style="color:var(--text-tertiary); font-size:0.875rem; padding: 1rem; text-align:center;">No snippets available.</p>`;
  }

  // Restore Sidebar Scroll Position seamlessly
  setTimeout(() => {
    const sidebar = document.querySelector('.study-sidebar');
    if (sidebar) sidebar.scrollTop = getSessionParam('studySidebarScroll') || 0;
  }, 50);

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function selectSnippet(id) {
  const sidebar = document.querySelector('.study-sidebar');
  if (sidebar) setSessionParam('studySidebarScroll', sidebar.scrollTop);

  activeSnippetId = id;
  renderSnippetList(); 
  renderSnippetDetail();
}

function renderSnippetDetail() {
  const container = document.getElementById('snippet-detail-container');
  const snippet = (state.snippets || []).find(s => s.id === activeSnippetId);

  if (!snippet) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="mouse-pointer-click"></i>
        <h2>Select a snippet</h2>
        <p>Choose a code snippet from the left pane to view its details.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  const commentsContent = snippet.comments
    ? (snippet.comments.startsWith('<') ? snippet.comments : escapeHTML(snippet.comments))
    : 'No specific comments attached to this snippet.';

  container.innerHTML = `
    <div class="snippet-detail">
      <div class="snippet-detail-header">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: var(--text-primary); margin-bottom: 0.5rem;">${escapeHTML(snippet.title)}</h2>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          <span class="badge badge-neutral">${escapeHTML(snippet.category || 'Uncategorized')}</span>
          ${(snippet.tags || []).map(t => `<span class="badge badge-primary">${escapeHTML(t)}</span>`).join('')}
        </div>
      </div>
      
      <div class="snippet-detail-body">
        
        <div class="snippet-rich-desc ql-snow" style="line-height: 1.6; color: var(--text-secondary); margin-bottom: 2rem;">
          <div class="ql-editor" style="padding:0;">
             ${snippet.description || '<p>No description provided.</p>'}
          </div>
        </div>
        
        <div style="margin-bottom: 2rem;">
          <h3 style="font-size: 1.125rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--text-primary);">Comments & Notes</h3>
          <div class="snippet-comments-display ql-snow" style="background: var(--bg-surface-hover); border: 1px solid var(--border-color); border-left: 3px solid var(--color-accent); padding: 0.625rem 1rem; border-radius: var(--radius-md); font-size: 0.875rem; color: var(--text-secondary); line-height: 1.5;">
            <div class="ql-editor" style="padding:0; font-family: inherit; font-size: inherit;">
               ${commentsContent}
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          <button class="btn btn-primary" onclick="openExamplesModal()" id="view-examples-btn">
            <i data-lucide="code" style="width: 16px; height: 16px;"></i> View Examples (${(snippet.examples || []).length})
          </button>
          <button class="btn btn-secondary" onclick="openTryCodingModal()" id="try-coding-btn" style="border-color: var(--color-accent); color: var(--color-accent);">
            <i data-lucide="terminal" style="width: 16px; height: 16px;"></i> Try Coding
          </button>
          <button class="btn btn-secondary" onclick="openRelatedChallengesModal()" id="related-challenges-btn">
            <i data-lucide="link" style="width: 16px; height: 16px;"></i> Related Challenges
          </button>
        </div>
      </div>
    </div>
  `;
  lucide.createIcons();
}

function openExamplesModal() {
  const snippet = (state.snippets || []).find(s => s.id === activeSnippetId);
  if (!snippet) return;

  currentSnippetVariants = snippet.examples || [];
  activeExampleIndex = 0;

  document.getElementById('examples-modal-title').innerText = `${snippet.title} — Examples`;
  const modal = document.getElementById('examples-modal');
  modal.classList.remove('hidden');

  renderExamplesModal();
}

function closeExamplesModal() {
  document.getElementById('examples-modal').classList.add('hidden');
}

function renderExamplesModal() {
  const tabsContainer = document.getElementById('examples-tabs');
  const contentContainer = document.getElementById('examples-content');

  if (currentSnippetVariants.length === 0) {
    tabsContainer.innerHTML = '';
    contentContainer.innerHTML = `<div class="empty-state" style="padding: 2rem;">
      <i data-lucide="code" style="width: 32px; height: 32px; margin-bottom: 1rem; opacity: 0.5;"></i>
      <h3 style="font-weight: 600;">No examples</h3>
      <p style="font-size: 0.875rem; color: var(--text-tertiary);">No code examples have been added to this snippet yet.</p>
    </div>`;
    lucide.createIcons();
    return;
  }

  tabsContainer.innerHTML = currentSnippetVariants.map((ex, i) => `
    <div onclick="switchExampleTab(${i})" class="variant-tab ${i === activeExampleIndex ? 'active' : ''}">
      ${escapeHTML(ex.name || 'Example ' + (i + 1))}
    </div>
  `).join('');

  const activeEx = currentSnippetVariants[activeExampleIndex];
  const codeStr = activeEx.code || '';

  const highlightSet = new Set();
  if (activeEx.highlightLines) {
    activeEx.highlightLines.split(',').forEach(part => {
      const p = part.trim();
      if (p.includes('-')) {
        const [start, end] = p.split('-').map(Number);
        if (!isNaN(start) && !isNaN(end)) {
          for (let l = start; l <= end; l++) highlightSet.add(l);
        }
      } else {
        const num = Number(p);
        if (!isNaN(num)) highlightSet.add(num);
      }
    });
  }

  const lines = codeStr.split('\n');
  const highlightedLines = lines.map((line, idx) => {
    const lineNum = idx + 1;
    const highlighted = syntaxHighlight(line);
    if (highlightSet.has(lineNum)) {
      return `<span class="example-line example-line-highlight">${highlighted}\n</span>`;
    }
    return `<span class="example-line">${highlighted}\n</span>`;
  }).join('');

  contentContainer.innerHTML = `
    <div class="editor-container" style="min-height: 200px; border-radius: var(--radius-md); height: auto; display: block; overflow: hidden;">
      <pre id="example-view-pre" class="editor-pre" style="position: relative; height: auto; overflow-x: auto; overflow-y: hidden;"><code id="example-view-code" style="height: auto;">${highlightedLines}</code></pre>
    </div>
  `;

  const ta = contentContainer.querySelector('textarea');
  const pre = contentContainer.querySelector('.editor-pre');
  if (ta && pre) {
    ta.addEventListener('scroll', () => {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
    });
  }
}

function switchExampleTab(idx) {
  activeExampleIndex = idx;
  renderExamplesModal();
}

function openTryCodingModal() {
  const snippet = (state.snippets || []).find(s => s.id === activeSnippetId);
  if (!snippet) return;

  const examples = snippet.examples || [];
  if (examples.length === 0) {
    if (typeof showMessage === 'function') {
      showMessage("No Examples", "This snippet has no code examples to practice with. Add examples in the Admin panel first.", true);
    }
    return;
  }

  let targetIndices = snippet.tryCodingTargetIndices;
  if (!targetIndices || targetIndices.length === 0) {
    targetIndices = [snippet.tryCodingExampleIndex || 0];
  }
  
  targetIndices = targetIndices.filter(idx => idx >= 0 && idx < examples.length);
  if (targetIndices.length === 0) targetIndices = [0];

  tryCodingTargetCodes = targetIndices.map(idx => examples[idx].code || '');
  tryCodingTargetStarterCode = snippet.starterCode || '';

  const targetNames = targetIndices.map(idx => examples[idx].name || ('Example ' + (idx + 1))).join(' OR ');

  document.getElementById('try-coding-title').innerHTML = `
    <i data-lucide="terminal" style="width:24px; height:24px; display:inline; vertical-align:middle; margin-right:0.5rem;"></i>
    Try Coding — ${escapeHTML(snippet.title)}
  `;
  document.getElementById('try-coding-desc').innerHTML = `
    <strong>Target:</strong> ${escapeHTML(targetNames)} — Type the code from memory, then click <strong>Check Code</strong> to compare.
  `;

  const textarea = document.getElementById('try-coding-textarea');
  const codeEl = document.getElementById('try-coding-code');
  textarea.value = tryCodingTargetStarterCode;
  codeEl.innerHTML = syntaxHighlight(tryCodingTargetStarterCode) + '<br/>';

  const resultEl = document.getElementById('try-coding-result');
  resultEl.style.display = 'none';
  resultEl.innerHTML = '';

  document.getElementById('try-coding-modal').classList.remove('hidden');

  if (typeof setupSpecificEditor === 'function') {
    setupSpecificEditor('try-coding-textarea', 'try-coding-pre', 'try-coding-code', false);
  }

  const finalTA = document.getElementById('try-coding-textarea');
  finalTA.addEventListener('input', () => {
    const codePreEl = document.getElementById('try-coding-code');
    if (codePreEl) {
      codePreEl.innerHTML = syntaxHighlight(finalTA.value) + '<br/>';
    }
  });

  lucide.createIcons();
  finalTA.focus();
}

function closeTryCodingModal() {
  document.getElementById('try-coding-modal').classList.add('hidden');
}

function resetTryCoding() {
  const textarea = document.getElementById('try-coding-textarea');
  const codeEl = document.getElementById('try-coding-code');
  
  textarea.value = tryCodingTargetStarterCode;
  codeEl.innerHTML = syntaxHighlight(tryCodingTargetStarterCode) + '<br/>';

  const resultEl = document.getElementById('try-coding-result');
  resultEl.style.display = 'none';
  resultEl.innerHTML = '';
  textarea.focus();
}

function checkTryCoding() {
  const textarea = document.getElementById('try-coding-textarea');
  const userCode = textarea.value;

  if (!userCode.trim()) {
    if (typeof showMessage === 'function') {
      showMessage("Empty Code", "Please type some code before checking.", true);
    }
    return;
  }

  let bestPercentage = -1;
  let isPerfect = false;

  for (const targetCode of tryCodingTargetCodes) {
    const { diffs, scoreCount, cLinesLen } = computeDiffs(userCode, targetCode);
    const percentage = Math.min(Math.round((scoreCount / cLinesLen) * 100), 100);
    
    if (percentage > bestPercentage) {
      bestPercentage = percentage;
    }
  }

  isPerfect = bestPercentage === 100;
  const percentage = bestPercentage;

  const resultEl = document.getElementById('try-coding-result');
  resultEl.style.display = 'block';

  if (isPerfect) {
    resultEl.innerHTML = `
      <div style="background: var(--color-success-bg); border: 1px solid var(--color-success); border-radius: var(--radius-md); padding: 1rem; display: flex; align-items: center; gap: 0.75rem;">
        <i data-lucide="check-circle-2" style="width:28px; height:28px; color: var(--color-success); flex-shrink:0;"></i>
        <div>
          <div style="font-weight: 700; color: var(--color-success); font-size: 1.125rem;">Perfect Match! 🎉</div>
          <div style="font-size: 0.8125rem; color: var(--text-secondary);">Your code matches the target exactly. Well done!</div>
        </div>
      </div>
    `;
  } else {
    resultEl.innerHTML = `
      <div style="background: var(--color-warning-bg); border: 1px solid var(--color-warning); border-radius: var(--radius-md); padding: 1rem; display: flex; align-items: center; gap: 0.75rem;">
        <div style="background: var(--color-warning); color: white; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.875rem; flex-shrink:0;">${percentage}%</div>
        <div>
          <div style="font-weight: 700; color: var(--color-warning); font-size: 1.125rem;">${percentage}% Match</div>
          <div style="font-size: 0.8125rem; color: var(--text-secondary);">Keep practicing! Review your code and try again.</div>
        </div>
      </div>
    `;
  }

  lucide.createIcons();
}

function openRelatedChallengesModal() {
  document.getElementById('related-challenges-modal').classList.remove('hidden');
  const searchInput = document.getElementById('related-search');
  if (searchInput) searchInput.value = '';
  renderRelatedChallengesList();
  lucide.createIcons();
}

function closeRelatedChallengesModal() {
  document.getElementById('related-challenges-modal').classList.add('hidden');
}

function renderRelatedChallengesList() {
  const container = document.getElementById('related-challenges-list');
  const searchInput = document.getElementById('related-search');
  const query = searchInput ? searchInput.value.trim() : '';

  const snippet = (state.snippets || []).find(s => s.id === activeSnippetId);
  if (!snippet) return;

  const linkedIds = snippet.relatedChallenges || [];
  let challenges = state.challenges.filter(c => linkedIds.includes(c.id));

  if (query) {
    challenges = challenges.filter(c =>
      fuzzyMatch(c.title, query) ||
      (c.tags || []).some(t => fuzzyMatch(t, query)) ||
      fuzzyMatch(c.category || '', query)
    );
  }

  if (challenges.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 2rem;">
        <i data-lucide="search-x" style="width: 32px; height: 32px; margin-bottom: 0.75rem; opacity: 0.5;"></i>
        <h3 style="font-weight: 600;">No linked challenges found</h3>
        <p style="font-size: 0.8125rem; color: var(--text-tertiary);">
          ${query ? `No results for "${escapeHTML(query)}"` : 'No related challenges have been linked to this snippet yet. Link them in the Admin panel.'}
        </p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  container.innerHTML = challenges.map(c => `
    <div class="related-challenge-item" style="display: flex; align-items: center; gap: 1rem; padding: 0.875rem 1rem; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md); transition: all 150ms ease; cursor: pointer;" onmouseover="this.style.borderColor='var(--color-primary)'; this.style.background='var(--color-primary-subtle)'" onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='var(--bg-surface)'">
      <div style="flex: 1;">
        <div style="font-weight: 700; font-size: 0.9375rem; color: var(--text-primary); margin-bottom: 0.25rem;">${escapeHTML(c.title)}</div>
        <div style="display: flex; gap: 0.375rem; align-items: center; flex-wrap: wrap;">
          <span class="badge badge-neutral" style="font-size: 0.625rem;">${escapeHTML(c.category || 'Uncategorized')}</span>
          ${(c.tags || []).slice(0, 3).map(t => `<span class="badge badge-primary" style="font-size: 0.6rem;">${escapeHTML(t)}</span>`).join('')}
          <span style="font-size: 0.75rem; color: var(--text-tertiary); margin-left: auto;">${c.variants.length} version${c.variants.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
      <button onclick="event.stopPropagation(); navigateToChallenge('${c.id}')" class="btn btn-practice" style="width: auto; padding: 0.5rem 1rem; font-size: 0.8125rem;">
        <i data-lucide="play" style="width:14px;height:14px;fill:currentColor;"></i> Practice
      </button>
    </div>
  `).join('');

  lucide.createIcons();
}

function navigateToChallenge(challengeId) {
  // Capture scroll specific to Training Grounds
  const sidebar = document.querySelector('.study-sidebar');
  if (sidebar) setSessionParam('studySidebarScroll', sidebar.scrollTop);

  closeRelatedChallengesModal();
  promptTimer(challengeId);
}

// ──────────────────────────────────────────────────
// FEATURE: Timer Modal Logic
// ──────────────────────────────────────────────────
function promptTimer(challengeId) {
  const sidebar = document.querySelector('.study-sidebar');
  if (sidebar) setSessionParam('studySidebarScroll', sidebar.scrollTop);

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
  const sidebar = document.querySelector('.study-sidebar');
  if (sidebar) setSessionParam('studySidebarScroll', sidebar.scrollTop);

  const h = parseInt(document.getElementById('timer-h').value) || 0;
  const m = parseInt(document.getElementById('timer-m').value) || 0;
  const s = parseInt(document.getElementById('timer-s').value) || 0;
  const vId = document.getElementById('timer-variant-select').value;

  closeTimerModal();

  setSessionParam('practiceChallenge', pendingChallengeId);
  setSessionParam('practiceVariant', vId);
  setSessionParam('timeLimit', (h * 3600) + (m * 60) + s);

  window.location.href = 'practice.html';
}