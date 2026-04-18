/* ============================================================
   ADMIN.JS — Admin Panel (CRUD, Categories, Variants, Tags)
   ============================================================ */

let currentAdminMode = 'practice'; // 'practice' or 'study'
let studyQuillEditor = null;
let studyCommentsQuillEditor = null; 
let studyModeState = null;
let adminCategoryFilter = 'All'; 

function renderAdmin() {
  if (currentAdminMode === 'study') return renderStudyAdmin();
  closeAdminForm();

  const tbody = document.getElementById('admin-table-body');
  if (!tbody) return;

  // 1. Inject Dynamic Category Filter UI
  let filterContainer = document.getElementById('admin-filter-container');
  if (!filterContainer) {
    const tableContainer = document.querySelector('.table-container');
    if (tableContainer) {
      filterContainer = document.createElement('div');
      filterContainer.id = 'admin-filter-container';
      filterContainer.style.marginBottom = '1rem';
      tableContainer.parentNode.insertBefore(filterContainer, tableContainer);
    }
  }
  if (filterContainer) {
    filterContainer.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem; background: var(--bg-surface-hover); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
        <i data-lucide="filter" style="width:16px; height:16px; color:var(--text-tertiary);"></i>
        <label class="form-label" style="margin: 0;">Filter Programs:</label>
        <select onchange="adminCategoryFilter = this.value; renderAdmin()" class="form-select" style="width: auto; padding: 0.25rem 2rem 0.25rem 0.75rem;">
          <option value="All" ${adminCategoryFilter === 'All' ? 'selected' : ''}>All Categories</option>
          ${['Uncategorized', ...state.categories].map(c => `<option value="${c}" ${adminCategoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
    `;
  }

  // 2. Filter challenges based on dropdown
  let filteredChallenges = state.challenges;
  if (adminCategoryFilter !== 'All') {
    filteredChallenges = filteredChallenges.filter(c => c.category === adminCategoryFilter);
  }

  // 3. Render Table
  if (filteredChallenges.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state" style="padding:2rem;"><p>No programs found in this category.</p></td></tr>';
  } else {
    tbody.innerHTML = filteredChallenges.map(c => `
      <tr>
        <td style="font-weight:600; color:var(--text-primary);">${escapeHTML(c.title)}</td>
        <td style="font-weight:600; color:var(--text-tertiary);">${c.variants.length}</td>
        <td>
          <select onchange="updateChallengeCategory('${c.id}', this.value)" class="form-select" style="width:auto; padding:0.375rem 0.5rem; font-size:0.8125rem;">
            ${['Uncategorized', ...state.categories].map(cat =>
      `<option value="${cat}" ${c.category === cat ? 'selected' : ''}>${cat}</option>`
    ).join('')}
          </select>
        </td>
        <td style="display:flex; gap:0.5rem;">
          <button onclick="openAdminForm('${c.id}')" class="btn btn-ghost" title="Edit"><i data-lucide="edit-2" style="width:16px;height:16px;color:var(--color-primary);"></i></button>
          <button onclick="deleteChallenge('${c.id}')" class="btn btn-ghost" title="Delete"><i data-lucide="trash-2" style="width:16px;height:16px;color:var(--color-danger);"></i></button>
        </td>
      </tr>
    `).join('');
  }

  // Categories list (With Drag & Drop Reordering)
  const catList = document.getElementById('admin-category-list');
  if (catList) {
    catList.innerHTML = state.categories.map((cat, index) => `
      <li class="category-item" draggable="true" data-index="${index}" 
          ondragstart="handleDragStart(event)" 
          ondragover="handleDragOver(event)" 
          ondrop="handleDrop(event)"
          style="cursor: grab; display: flex; justify-content: space-between; align-items: center; background: var(--bg-surface); padding: 0.5rem 0.75rem; border: 1px solid var(--border-color); border-radius: var(--radius-md); margin-bottom: 0.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <i data-lucide="grip-vertical" style="width:16px;height:16px;color:var(--text-tertiary);"></i>
          <span>${escapeHTML(cat)}</span>
        </div>
        <button onclick="removeCategory('${escapeHTML(cat)}')" class="btn btn-ghost" style="padding:0.25rem;" title="Remove">
          <i data-lucide="x" style="width:16px;height:16px;color:var(--color-danger);"></i>
        </button>
      </li>
    `).join('');
  }

  // Render Unlock Rules dynamically (Improved UI)
  const lockRulesContainer = document.getElementById('admin-lock-rules');
  if (lockRulesContainer) {
    lockRulesContainer.innerHTML = state.categories.map(cat => {
      const req = state.categoryRequirements[cat] || { reqCat: 'None', count: 1 };
      return `
        <div class="category-item" style="flex-direction: column; align-items: stretch; gap: 0.75rem; padding: 0.875rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="font-weight:600; font-size:0.95rem; display:flex; align-items:center; gap:0.375rem;">
              <i data-lucide="${req.reqCat !== 'None' ? 'lock' : 'unlock'}" style="width:16px;height:16px;color:var(${req.reqCat !== 'None' ? '--color-warning' : '--text-tertiary'});"></i>
              ${escapeHTML(cat)}
            </div>
            ${req.reqCat !== 'None' ? `<span class="badge badge-warning" style="font-size:0.6rem;">LOCKED</span>` : `<span class="badge badge-neutral" style="font-size:0.6rem;">UNLOCKED</span>`}
          </div>
          <div style="display:flex; gap:0.5rem; align-items:center; background: var(--bg-surface); padding: 0.5rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
            <span style="font-size:0.75rem; color:var(--text-secondary); white-space:nowrap;">Requires</span>
            <input type="number" min="1" value="${req.count}" onchange="updateLockRule('${escapeHTML(cat)}', 'count', this.value)" class="form-input" style="width:50px; padding:0.25rem; text-align:center; height:28px; font-size:0.8rem;">
            <span style="font-size:0.75rem; color:var(--text-secondary); white-space:nowrap;">wins in</span>
            <select onchange="updateLockRule('${escapeHTML(cat)}', 'reqCat', this.value)" class="form-select" style="flex:1; padding:0.25rem 0.5rem; height:28px; font-size:0.8rem; min-width:80px;">
              <option value="None" ${req.reqCat === 'None' ? 'selected' : ''}>None</option>
              ${state.categories.filter(c => c !== cat).map(c => `<option value="${escapeHTML(c)}" ${req.reqCat === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    }).join('');
  }

  lucide.createIcons();
}

// --- Admin Form ---
function openAdminForm(id) {
  if (currentAdminMode === 'study') return openStudyForm(id);

  const formContainer = document.getElementById('admin-form-container');
  formContainer.classList.remove('hidden');

  const catSelect = document.getElementById('admin-category');
  catSelect.innerHTML = ['Uncategorized', ...state.categories].map(c => `<option value="${c}">${c}</option>`).join('');

  if (id === 'new') {
    adminState = {
      id: 'new', title: '', category: state.categories[0] || 'Uncategorized', coverDescription: '',
      tags: [],
      variants: [{ id: generateId(), name: 'Version 1', description: '', starterCode: '', code: '', samples: [] }],
      activeVariantIndex: 0
    };
  } else {
    const c = state.challenges.find(ch => ch.id === id);
    adminState = JSON.parse(JSON.stringify(c));
    if (!adminState.tags) adminState.tags = [];
    adminState.activeVariantIndex = 0;
  }

  document.getElementById('admin-form-title').innerText = id === 'new' ? 'Create Program' : 'Edit Program';
  document.getElementById('admin-title').value = adminState.title;
  document.getElementById('admin-category').value = adminState.category;
  document.getElementById('admin-cover-desc').value = adminState.coverDescription || '';
  document.getElementById('admin-tag-input').value = '';

  renderAdminTags();
  renderAdminVariantForm();
}

function closeAdminForm() {
  const el = document.getElementById('admin-form-container');
  if (el) el.classList.add('hidden');
  adminState = null;
}

// --- Tags ---
function renderAdminTags() {
  if (!adminState) return;
  const container = document.getElementById('admin-tags-list');
  container.innerHTML = adminState.tags.map((t, idx) => `
    <span class="tag">
      ${escapeHTML(t)}
      <button onclick="removeAdminTag(${idx})" title="Remove tag"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
    </span>
  `).join('');
  lucide.createIcons();
}

function addAdminTag() {
  const input = document.getElementById('admin-tag-input');
  const val = input.value.trim();
  if (val && !adminState.tags.includes(val)) {
    adminState.tags.push(val);
    renderAdminTags();
    input.value = '';
  }
}

function removeAdminTag(idx) {
  adminState.tags.splice(idx, 1);
  renderAdminTags();
}

// --- Variant Form ---
function renderAdminVariantForm() {
  if (!adminState || !adminState.variants) return;
  
  // Directly render tabs on load identical to Edit Snippet examples cycling
  const tabsContainer = document.getElementById('admin-variant-tabs');
  tabsContainer.innerHTML = adminState.variants.map((v, i) => `
    <div onclick="switchAdminVariant(${i})" class="variant-tab ${i === adminState.activeVariantIndex ? 'active' : ''}">
      ${escapeHTML(v.name || 'Unnamed')}
      ${adminState.variants.length > 1 ? `<span onclick="event.stopPropagation(); deleteAdminVariant(${i})" class="variant-tab-close"><i data-lucide="x" style="width:12px;height:12px;"></i></span>` : ''}
    </div>
  `).join('');

  const activeVar = adminState.variants[adminState.activeVariantIndex]; 
  const contentContainer = document.getElementById('admin-variant-content');
  
  contentContainer.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:1rem;">
      <div>
        <label class="form-label">Version Name</label>
        <input value="${escapeHTML(activeVar.name)}" oninput="updateActiveVariantField('name', this.value)" class="form-input" />
      </div>
      <div>
        <label class="form-label-inline"><span>Instruction / Description</span></label>
        <textarea rows="3" oninput="updateActiveVariantField('description', this.value)" class="form-textarea">${escapeHTML(activeVar.description)}</textarea>
      </div>

      <div style="display:flex; flex-direction:column; flex:1; min-height:180px;">
        <label class="form-label" style="color:var(--color-accent);">Starter Code (Pre-filled for the user)</label>
        <div class="editor-container" style="flex:1; border-color:var(--color-accent);">
          <pre id="admin-starter-pre" class="editor-pre"><code id="admin-starter-code"></code></pre>
          <textarea id="admin-starter-ta" spellcheck="false" class="editor-textarea" placeholder="// Add starter boilerplate here..."></textarea>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; flex:1; min-height:220px;">
        <label class="form-label" style="color:var(--color-success);">Target Correct Code (Hidden solution)</label>
        <div class="editor-container" style="flex:1; border-color:var(--color-success);">
          <pre id="admin-target-pre" class="editor-pre"><code id="admin-target-code"></code></pre>
          <textarea id="admin-target-ta" spellcheck="false" class="editor-textarea" placeholder="function() { ... }"></textarea>
        </div>
      </div>
      
      <div class="divider"></div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
        <label class="form-label" style="margin-bottom:0;">Sample Outputs</label>
        <button onclick="addAdminSample()" class="btn btn-ghost btn-sm" style="color:var(--color-primary); font-weight:600;">
          <i data-lucide="plus-circle" style="width:14px;height:14px;"></i> Add Sample
        </button>
      </div>
      <div id="admin-samples-list" style="display:flex; flex-direction:column; gap:0.75rem;">
         ${activeVar.samples.map((s, sampleIdx) => `
           <div class="sample-item">
             <div style="flex:1; display:flex; flex-direction:column; gap:0.5rem;">
               <input value="${escapeHTML(s.title)}" oninput="updateSampleField(${sampleIdx}, 'title', this.value)" placeholder="Sample Title" class="form-input" style="font-weight:600; font-size:0.8125rem; padding:0.375rem 0.5rem;" />
               <textarea rows="2" oninput="updateSampleField(${sampleIdx}, 'content', this.value)" placeholder="Sample content..." class="form-textarea" style="font-family:var(--font-mono); font-size:0.75rem; min-height:40px; padding:0.375rem 0.5rem;">${escapeHTML(s.content)}</textarea>
             </div>
             <button onclick="deleteAdminSample(${sampleIdx})" class="btn btn-ghost" style="padding:0.25rem;" title="Delete Sample">
               <i data-lucide="trash-2" style="width:16px;height:16px;color:var(--color-danger);"></i>
             </button>
           </div>
         `).join('') + (activeVar.samples.length === 0 ? '<p style="font-size:0.75rem; color:var(--text-tertiary); font-style:italic;">No samples added.</p>' : '')}
      </div>
    </div>
  `;

  // Initialize Starter Code Editor and bind changes properly
  const starterTA = document.getElementById('admin-starter-ta');
  const starterPre = document.getElementById('admin-starter-code');
  starterTA.value = activeVar.starterCode || '';
  starterPre.innerHTML = syntaxHighlight(activeVar.starterCode || '') + '<br/>';
  if (typeof setupSpecificEditor === 'function') {
    setupSpecificEditor('admin-starter-ta', 'admin-starter-pre', 'admin-starter-code', false, 'starterCode');
  }
  const finalStarterTA = document.getElementById('admin-starter-ta');
  if (finalStarterTA) finalStarterTA.addEventListener('input', (e) => updateActiveVariantField('starterCode', e.target.value));

  // Initialize Target Code Editor and bind changes properly
  const targetTA = document.getElementById('admin-target-ta');
  const targetPre = document.getElementById('admin-target-code');
  targetTA.value = activeVar.code || '';
  targetPre.innerHTML = syntaxHighlight(activeVar.code || '') + '<br/>';
  if (typeof setupSpecificEditor === 'function') {
    setupSpecificEditor('admin-target-ta', 'admin-target-pre', 'admin-target-code', false, 'code');
  }
  const finalTargetTA = document.getElementById('admin-target-ta');
  if (finalTargetTA) finalTargetTA.addEventListener('input', (e) => updateActiveVariantField('code', e.target.value));

  lucide.createIcons();
}

function switchAdminVariant(idx) {
  // Sync logic identical to Study Example tabs (complete re-render)
  adminState.activeVariantIndex = idx;
  renderAdminVariantForm();
}

function addAdminVariant() {
  const vLen = adminState.variants.length + 1;
  adminState.variants.push({
    id: generateId(),
    name: `Version ${vLen}`,
    description: '',
    starterCode: '',
    code: '',
    samples: []
  });
  adminState.activeVariantIndex = adminState.variants.length - 1;
  renderAdminVariantForm();
}

function deleteAdminVariant(idx) {
  showConfirm("Delete Version", "Remove this variant entirely?", () => {
    adminState.variants.splice(idx, 1);
    adminState.activeVariantIndex = Math.max(0, adminState.activeVariantIndex - 1);
    renderAdminVariantForm();
  });
}

function updateActiveVariantField(field, value) {
  if (adminState && adminState.variants[adminState.activeVariantIndex]) {
    adminState.variants[adminState.activeVariantIndex][field] = value;
    if (field === 'name') {
      const tabs = document.getElementById('admin-variant-tabs');
      if (tabs && tabs.children[adminState.activeVariantIndex]) {
        // Safe modification of text node without breaking close icon
        tabs.children[adminState.activeVariantIndex].childNodes[0].nodeValue = " " + value + " ";
      }
    }
  }
}

function addAdminSample() {
  adminState.variants[adminState.activeVariantIndex].samples.push({
    title: `Sample Output ${adminState.variants[adminState.activeVariantIndex].samples.length + 1}`,
    content: ''
  });
  renderAdminVariantForm();
}

function updateSampleField(idx, field, value) {
  adminState.variants[adminState.activeVariantIndex].samples[idx][field] = value;
}

function deleteAdminSample(idx) {
  adminState.variants[adminState.activeVariantIndex].samples.splice(idx, 1);
  renderAdminVariantForm();
}

function saveAdminForm() {
  const title = adminState.title.trim();
  if (!title) return showMessage("Error", "Program Title is required.", true);

  let isValid = true;
  adminState.variants.forEach((v) => {
    if (!v.name.trim() || !v.code.trim()) {
      isValid = false;
    }
  });

  if (!isValid) return showMessage("Error", "All versions must have a name and correct code defined.", true);

  if (adminState.id === 'new') {
    state.challenges.push({ ...adminState, id: generateId() });
  } else {
    state.challenges = state.challenges.map(c => c.id === adminState.id ? adminState : c);
  }

  saveData();
  renderAdmin();
}

// --- Category & Challenge Admin ---
function updateChallengeCategory(id, newCat) {
  state.challenges = state.challenges.map(c => c.id === id ? { ...c, category: newCat } : c);
  saveData();
}

function deleteChallenge(id) {
  showConfirm("Delete Challenge", "Are you sure you want to delete this challenge program?", () => {
    state.challenges = state.challenges.filter(c => c.id !== id);
    saveData();
    renderAdmin();
  });
}

function addCategory() {
  const input = document.getElementById('new-category-input');
  const val = input.value.trim();
  if (val && !state.categories.includes(val)) {
    state.categories.push(val);
    saveData();
    input.value = '';
    renderAdmin();
  }
}

function removeCategory(cat) {
  showConfirm("Delete Category", "Are you sure? Challenges in this category will become Uncategorized.", () => {
    state.categories = state.categories.filter(c => c !== cat);
    // Re-assign orphaned challenges to 'Uncategorized'
    state.challenges = state.challenges.map(c =>
      c.category === cat ? { ...c, category: 'Uncategorized' } : c
    );
    saveData();
    renderAdmin();
  });
}

// --- Feature 5: Admin Toggle & Study Area Management --- //

function toggleAdminMode(mode) {
  currentAdminMode = mode;
  document.getElementById('admin-toggles').dataset.active = mode;
  document.getElementById('admin-practice-wrapper').classList.toggle('hidden', mode !== 'practice');
  document.getElementById('admin-study-wrapper').classList.toggle('hidden', mode !== 'study');

  const btnText = document.getElementById('new-btn-text');
  if (btnText) btnText.innerText = mode === 'practice' ? 'New Program' : 'New Snippet';

  const newProgramBtn = document.getElementById('new-program-btn');
  if (newProgramBtn) {
    newProgramBtn.classList.remove('hidden');
  }

  renderAdmin();
}

function initQuill() {
  if (!studyQuillEditor && window.Quill) {
    studyQuillEditor = new Quill('#study-desc-editor', {
      theme: 'snow',
      modules: {
        toolbar: [
          ['bold', 'italic', 'underline', 'strike'],
          [{ 'color': [] }, { 'background': [] }],
          [{ 'list': 'ordered' }, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1'}],
          ['clean']
        ]
      }
    });

    // Bind to state changes
    studyQuillEditor.on('text-change', function () {
      if (studyModeState) {
        studyModeState.description = studyQuillEditor.root.innerHTML;
      }
    });

    studyCommentsQuillEditor = new Quill('#study-comments-editor', {
      theme: 'snow',
      modules: {
        toolbar: [
          ['bold', 'italic', 'underline', 'strike'],
          [{ 'color': [] }, { 'background': [] }],
          [{ 'list': 'ordered' }, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1'}],
          ['image', 'clean']
        ]
      }
    });

    studyCommentsQuillEditor.on('text-change', function () {
      if (studyModeState) {
        studyModeState.comments = studyCommentsQuillEditor.root.innerHTML;
      }
    });
  }
}

function renderStudyAdmin() {
  closeStudyForm();

  const tbody = document.getElementById('study-table-body');
  if (!tbody) return;

  if (!state.snippets || state.snippets.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state" style="padding:2rem;"><p>No snippets inside Training Grounds.</p></td></tr>';
  } else {
    tbody.innerHTML = state.snippets.map(s => `
      <tr>
        <td style="font-weight:600; color:var(--text-primary);">${escapeHTML(s.title)}</td>
        <td style="font-weight:600; color:var(--text-tertiary);">${(s.examples || []).length}</td>
        <td>
          <select onchange="updateSnippetCategory('${s.id}', this.value)" class="form-select" style="width:auto; padding:0.375rem 0.5rem; font-size:0.8125rem;">
            ${['Uncategorized', ...(state.snippetCategories || [])].map(cat =>
      `<option value="${cat}" ${s.category === cat ? 'selected' : ''}>${cat}</option>`
    ).join('')}
          </select>
        </td>
        <td style="display:flex; gap:0.5rem;">
          <button onclick="openStudyForm('${s.id}')" class="btn btn-ghost" title="Edit">
            <i data-lucide="edit-2" style="width:16px;height:16px;color:var(--color-primary);"></i>
          </button>
          <button onclick="deleteStudySnippet('${s.id}')" class="btn btn-ghost" title="Delete">
            <i data-lucide="trash-2" style="width:16px;height:16px;color:var(--color-danger);"></i>
          </button>
        </td>
      </tr>
    `).join('');
  }

  // Categories list
  const catList = document.getElementById('study-category-list');
  if (catList) {
    catList.innerHTML = (state.snippetCategories || []).map(cat => `
      <li class="category-item">
        <span>${escapeHTML(cat)}</span>
        <button onclick="removeStudyCategory('${escapeHTML(cat)}')" class="btn btn-ghost" style="padding:0.25rem;" title="Remove">
          <i data-lucide="x" style="width:16px;height:16px;color:var(--color-danger);"></i>
        </button>
      </li>
    `).join('');
  }

  lucide.createIcons();
}

function openStudyForm(id) {
  document.getElementById('admin-study-wrapper').classList.remove('hidden');
  document.getElementById('study-form-container').classList.remove('hidden');
  initQuill();

  // Populate category dropdown
  const catSelect = document.getElementById('study-category');
  catSelect.innerHTML = ['Uncategorized', ...(state.snippetCategories || [])].map(c => `<option value="${c}">${c}</option>`).join('');

  if (id === 'new') {
    studyModeState = {
      id: 'new',
      title: '',
      category: (state.snippetCategories && state.snippetCategories[0]) || 'Uncategorized',
      description: '',
      comments: '',
      tags: [],
      relatedChallenges: [],
      starterCode: '',
      examples: [{ id: generateId(), name: 'Example 1', code: '', highlightLines: '' }],
      activeExampleIndex: 0,
      tryCodingTargetIndices: [0]
    };
  } else {
    const s = state.snippets.find(x => x.id === id);
    studyModeState = JSON.parse(JSON.stringify(s));
    if (!studyModeState.tags) studyModeState.tags = [];
    if (!studyModeState.relatedChallenges) studyModeState.relatedChallenges = [];
    if (!studyModeState.starterCode) studyModeState.starterCode = '';
    if (!studyModeState.examples) studyModeState.examples = [];
    if (!studyModeState.tryCodingTargetIndices) {
       studyModeState.tryCodingTargetIndices = [studyModeState.tryCodingExampleIndex || 0];
    }
    studyModeState.activeExampleIndex = 0;
  }

  // Set fields
  document.getElementById('study-form-title').innerText = id === 'new' ? 'New Snippet' : 'Edit Snippet';
  document.getElementById('study-title').value = studyModeState.title;
  document.getElementById('study-category').value = studyModeState.category;
  document.getElementById('study-tag-input').value = '';

  if (studyQuillEditor) {
    studyQuillEditor.root.innerHTML = studyModeState.description || '';
  }
  if (studyCommentsQuillEditor) {
    studyCommentsQuillEditor.root.innerHTML = studyModeState.comments || '';
  }

  // Setup Global Starter Code
  const gStarterTA = document.getElementById('study-global-starter-textarea');
  const gStarterPre = document.getElementById('study-global-starter-code');
  if (gStarterTA && gStarterPre) {
      gStarterTA.value = studyModeState.starterCode || '';
      gStarterPre.innerHTML = syntaxHighlight(studyModeState.starterCode || '') + '<br/>';
      if (typeof setupSpecificEditor === 'function') {
        setupSpecificEditor('study-global-starter-textarea', 'study-global-starter-pre', 'study-global-starter-code', false);
      }
      const finalGStarterTA = document.getElementById('study-global-starter-textarea');
      if (finalGStarterTA) {
          finalGStarterTA.addEventListener('input', (e) => {
              studyModeState.starterCode = e.target.value;
          });
      }
  }

  renderStudyTags();
  renderStudyRelatedChallenges();
  renderStudyExamplesForm();
}

function closeStudyForm() {
  const el = document.getElementById('study-form-container');
  if (el) el.classList.add('hidden');
  studyModeState = null;
}

function saveStudyForm() {
  if (!studyModeState) return;

  if (studyQuillEditor) {
    studyModeState.description = studyQuillEditor.root.innerHTML;
  }
  if (studyCommentsQuillEditor) {
    studyModeState.comments = studyCommentsQuillEditor.root.innerHTML;
  }

  const title = studyModeState.title.trim();
  if (!title) return showMessage("Error", "Snippet Title is required.", true);

  if (!state.snippets) state.snippets = [];

  delete studyModeState.activeExampleIndex; // don't persist UI state
  delete studyModeState.tryCodingExampleIndex; // legacy cleanup

  if (studyModeState.id === 'new') {
    state.snippets.push({ ...studyModeState, id: generateId() });
  } else {
    state.snippets = state.snippets.map(s => s.id === studyModeState.id ? studyModeState : s);
  }

  saveData();
  renderStudyAdmin();
}

function deleteStudySnippet(id) {
  showConfirm("Delete Snippet", "Are you sure you want to delete this snippet?", () => {
    state.snippets = state.snippets.filter(s => s.id !== id);
    saveData();
    renderStudyAdmin();
  });
}

function updateSnippetCategory(id, newCat) {
  state.snippets = state.snippets.map(s => s.id === id ? { ...s, category: newCat } : s);
  saveData();
}

function addStudyCategory() {
  const input = document.getElementById('new-study-category-input');
  const val = input.value.trim();
  if (!state.snippetCategories) state.snippetCategories = [];
  if (val && !state.snippetCategories.includes(val)) {
    state.snippetCategories.push(val);
    saveData();
    input.value = '';
    renderStudyAdmin();
  }
}

function removeStudyCategory(cat) {
  state.snippetCategories = state.snippetCategories.filter(c => c !== cat);
  if (state.snippets) {
    state.snippets = state.snippets.map(s => s.category === cat ? { ...s, category: 'Uncategorized' } : s);
  }
  saveData();
  renderStudyAdmin();
}

function renderStudyTags() {
  if (!studyModeState) return;
  const container = document.getElementById('study-tags-list');
  container.innerHTML = studyModeState.tags.map((t, idx) => `
    <span class="tag">
      ${escapeHTML(t)}
      <button onclick="removeStudyTag(${idx})" title="Remove tag"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
    </span>
  `).join('');
  lucide.createIcons();
}

function addStudyTag() {
  const input = document.getElementById('study-tag-input');
  const val = input.value.trim();
  if (val && !studyModeState.tags.includes(val)) {
    studyModeState.tags.push(val);
    renderStudyTags();
    input.value = '';
  }
}

function removeStudyTag(idx) {
  studyModeState.tags.splice(idx, 1);
  renderStudyTags();
}

// === Linked Related Challenges Admin Logic ===
function renderStudyRelatedChallenges() {
  if (!studyModeState) return;
  const selectList = document.getElementById('study-challenge-select');
  const container = document.getElementById('study-related-challenges-list');

  // Filter out challenges already linked
  const available = state.challenges.filter(c => !(studyModeState.relatedChallenges || []).includes(c.id));
  
  if (selectList) {
      selectList.innerHTML = available.map(c => `<option value="${c.id}">${escapeHTML(c.title)}</option>`).join('');
  }

  if (container) {
      container.innerHTML = (studyModeState.relatedChallenges || []).map(id => {
          const c = state.challenges.find(ch => ch.id === id);
          if (!c) return '';
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-surface-hover); padding:0.5rem 0.75rem; border-radius:var(--radius-md); border:1px solid var(--border-color);">
              <span style="font-size:0.875rem; font-weight:600;">${escapeHTML(c.title)}</span>
              <button onclick="removeStudyRelatedChallenge('${id}')" class="btn btn-ghost btn-sm" style="color:var(--color-danger); padding:0.25rem;">
                <i data-lucide="x" style="width:14px;height:14px;"></i>
              </button>
            </div>
          `;
      }).join('');
      lucide.createIcons();
  }
}

function addStudyRelatedChallenge() {
  const select = document.getElementById('study-challenge-select');
  if (select && select.value) {
      if (!studyModeState.relatedChallenges) studyModeState.relatedChallenges = [];
      studyModeState.relatedChallenges.push(select.value);
      renderStudyRelatedChallenges();
  }
}

function removeStudyRelatedChallenge(id) {
  if (!studyModeState.relatedChallenges) return;
  studyModeState.relatedChallenges = studyModeState.relatedChallenges.filter(cid => cid !== id);
  renderStudyRelatedChallenges();
}

// === Try Coding Target Manager ===
function updateTryCodingTargets(cb) {
  const idx = parseInt(cb.value);
  if (!studyModeState.tryCodingTargetIndices) {
     studyModeState.tryCodingTargetIndices = [studyModeState.tryCodingExampleIndex || 0];
  }
  if (cb.checked) {
     if (!studyModeState.tryCodingTargetIndices.includes(idx)) {
        studyModeState.tryCodingTargetIndices.push(idx);
     }
  } else {
     studyModeState.tryCodingTargetIndices = studyModeState.tryCodingTargetIndices.filter(i => i !== idx);
  }
}


// === Examples Form ===
function renderStudyExamplesForm() {
  if (!studyModeState) return;

  const tabsContainer = document.getElementById('study-examples-tabs');
  tabsContainer.innerHTML = studyModeState.examples.map((ex, i) => `
    <div onclick="switchStudyExampleTab(${i})" class="variant-tab ${i === studyModeState.activeExampleIndex ? 'active' : ''}">
      ${escapeHTML(ex.name || 'Unnamed')}
      <span onclick="event.stopPropagation(); removeStudyExample(${i})" class="variant-tab-close"><i data-lucide="x" style="width:12px;height:12px;"></i></span>
    </div>
  `).join('');

  // Handle Try Coding targets checkboxes
  const targetsContainer = document.getElementById('try-coding-targets-container');
  if (targetsContainer) {
    let targetIndices = studyModeState.tryCodingTargetIndices || [0];
    targetsContainer.innerHTML = studyModeState.examples.map((ex, i) => `
      <label style="display:flex; align-items:center; gap:0.25rem; cursor:pointer; background: var(--bg-surface); padding: 0.25rem 0.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-sm);">
        <input type="checkbox" value="${i}" onchange="updateTryCodingTargets(this)" ${targetIndices.includes(i) ? 'checked' : ''} />
        ${escapeHTML(ex.name || 'Example ' + (i + 1))}
      </label>
    `).join('');
  }

  const activeIdx = studyModeState.activeExampleIndex;
  const activeEx = studyModeState.examples[activeIdx];
  const contentContainer = document.getElementById('study-examples-content');

  if (!activeEx) {
    contentContainer.innerHTML = '<p class="empty-state">No examples added.</p>';
    return;
  }

  contentContainer.innerHTML = `
    <div>
      <label class="form-label">Example Name</label>
      <input value="${escapeHTML(activeEx.name)}" oninput="updateStudyExampleField('name', this.value)" class="form-input" />
    </div>
    <div>
      <label class="form-label" title="Format: '3', '2-5', '1,4'">Lines to Highlight (Context)</label>
      <input value="${escapeHTML(activeEx.highlightLines || '')}" oninput="updateStudyExampleField('highlightLines', this.value)" class="form-input" placeholder="e.g. 2-4" />
    </div>

    <div style="display:flex; flex-direction:column; flex:1; min-height:220px;">
      <label class="form-label" style="color:var(--color-success);">Target Correct Code (Hidden solution)</label>
      <div class="editor-container" style="flex:1; border-color:var(--color-success);">
        <pre id="study-example-target-pre" class="editor-pre"><code id="study-example-target-code"></code></pre>
        <textarea id="study-example-target-textarea" spellcheck="false" class="editor-textarea" placeholder="function() { ... }"></textarea>
      </div>
    </div>
  `;

  // Provide syntax highlighting & binding for Target Code
  const targetTA = document.getElementById('study-example-target-textarea');
  const targetPre = document.getElementById('study-example-target-code');
  targetTA.value = activeEx.code || '';
  targetPre.innerHTML = syntaxHighlight(activeEx.code || '') + '<br/>';
  if (typeof setupSpecificEditor === 'function') {
    setupSpecificEditor('study-example-target-textarea', 'study-example-target-pre', 'study-example-target-code', false);
  }
  const finalTargetTA = document.getElementById('study-example-target-textarea') || targetTA;
  finalTargetTA.addEventListener('input', (e) => updateStudyExampleField('code', e.target.value));

  lucide.createIcons();
}

function switchStudyExampleTab(idx) {
  studyModeState.activeExampleIndex = idx;
  renderStudyExamplesForm();
}

function addStudyExample() {
  studyModeState.examples.push({
    id: generateId(),
    name: 'Example ' + (studyModeState.examples.length + 1),
    code: '',
    highlightLines: ''
  });
  studyModeState.activeExampleIndex = studyModeState.examples.length - 1;
  renderStudyExamplesForm();
}

function removeStudyExample(idx) {
  studyModeState.examples.splice(idx, 1);
  studyModeState.activeExampleIndex = Math.max(0, studyModeState.activeExampleIndex - 1);
  
  // Cleanup target indices automatically
  if (studyModeState.tryCodingTargetIndices) {
    studyModeState.tryCodingTargetIndices = studyModeState.tryCodingTargetIndices
      .filter(i => i !== idx)
      .map(i => i > idx ? i - 1 : i);
  }

  renderStudyExamplesForm();
}

function updateStudyExampleField(field, value) {
  if (studyModeState && studyModeState.examples[studyModeState.activeExampleIndex]) {
    studyModeState.examples[studyModeState.activeExampleIndex][field] = value;
    if (field === 'name') {
      // Light update text in tab without rerouting focus
      const tabs = document.getElementById('study-examples-tabs');
      if (tabs && tabs.children[studyModeState.activeExampleIndex]) {
        tabs.children[studyModeState.activeExampleIndex].childNodes[0].nodeValue = " " + value + " ";
      }
      // Re-render target names dynamically
      const targetsContainer = document.getElementById('try-coding-targets-container');
      if (targetsContainer) {
         let targetIndices = studyModeState.tryCodingTargetIndices || [0];
         targetsContainer.innerHTML = studyModeState.examples.map((ex, i) => `
          <label style="display:flex; align-items:center; gap:0.25rem; cursor:pointer; background: var(--bg-surface); padding: 0.25rem 0.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-sm);">
            <input type="checkbox" value="${i}" onchange="updateTryCodingTargets(this)" ${targetIndices.includes(i) ? 'checked' : ''} />
            ${escapeHTML(ex.name || 'Example ' + (i + 1))}
          </label>
        `).join('');
      }
    }
  }
}

// --- Skill Tree Lock Rules ---
function updateLockRule(targetCat, field, value) {
  if (!state.categoryRequirements) state.categoryRequirements = {};

  if (!state.categoryRequirements[targetCat]) {
    state.categoryRequirements[targetCat] = { reqCat: 'None', count: 1 };
  }

  state.categoryRequirements[targetCat][field] = field === 'count' ? parseInt(value) || 1 : value;

  // Clean up if set to None to save space
  if (state.categoryRequirements[targetCat].reqCat === 'None') {
    delete state.categoryRequirements[targetCat];
  }

  saveData();
  renderAdmin();
}

// --- Drag and Drop Logic for Categories ---
let draggedCategoryIndex = null;

function handleDragStart(e) {
  draggedCategoryIndex = parseInt(e.currentTarget.getAttribute('data-index'));
  e.dataTransfer.effectAllowed = 'move';
  e.currentTarget.style.opacity = '0.5';
}

function handleDragOver(e) {
  e.preventDefault(); // Necessary to allow dropping
  e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
  e.preventDefault();
  const targetElement = e.currentTarget;
  const targetIndex = parseInt(targetElement.getAttribute('data-index'));

  if (draggedCategoryIndex !== null && draggedCategoryIndex !== targetIndex) {
    // Swap the categories in the state array
    const draggedItem = state.categories.splice(draggedCategoryIndex, 1)[0];
    state.categories.splice(targetIndex, 0, draggedItem);

    saveData();
    renderAdmin(); // Re-render the UI
  }
  draggedCategoryIndex = null;
}

function switchTrainingAdminTab(tabId) {
  document.querySelectorAll('.study-tab').forEach(el => el.classList.remove('active'));
  const btn = document.getElementById('training-tab-' + tabId);
  if (btn) btn.classList.add('active');

  document.querySelectorAll('.training-view').forEach(el => el.classList.add('hidden'));
  const view = document.getElementById('training-view-' + tabId);
  if (view) view.classList.remove('hidden');
}