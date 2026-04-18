/* ============================================================
   DIALOGS.JS — Modal / Dialog System
   ============================================================ */

function showMessage(title, message, isError = false) {
  const modal = document.getElementById('dialog-modal');
  document.getElementById('dialog-title').innerText = title;
  document.getElementById('dialog-msg').innerText = message;
  document.getElementById('dialog-icon').innerHTML = isError
    ? '<i data-lucide="alert-circle" class="modal-icon-svg" style="color: var(--color-danger);"></i>'
    : '<i data-lucide="info" class="modal-icon-svg" style="color: var(--color-primary);"></i>';
  document.getElementById('dialog-actions').innerHTML = `
    <button onclick="document.getElementById('dialog-modal').classList.add('hidden')" class="btn btn-secondary" style="flex:1;">OK</button>
  `;
  modal.classList.remove('hidden');
  lucide.createIcons();
}

function showConfirm(title, message, onConfirm) {
  const modal = document.getElementById('dialog-modal');
  document.getElementById('dialog-title').innerText = title;
  document.getElementById('dialog-msg').innerText = message;
  document.getElementById('dialog-icon').innerHTML = '<i data-lucide="help-circle" class="modal-icon-svg" style="color: var(--color-warning);"></i>';

  const btnContainer = document.getElementById('dialog-actions');
  btnContainer.innerHTML = `
    <button id="dlg-cancel" class="btn btn-secondary" style="flex:1;">Cancel</button>
    <button id="dlg-confirm" class="btn btn-danger" style="flex:1;">Confirm</button>
  `;

  document.getElementById('dlg-cancel').onclick = () => modal.classList.add('hidden');
  document.getElementById('dlg-confirm').onclick = () => {
    modal.classList.add('hidden');
    onConfirm();
  };

  modal.classList.remove('hidden');
  lucide.createIcons();
}

function showResultModal(score, isPerfect) {
  const modal = document.getElementById('result-modal');
  const iconContainer = document.getElementById('rm-icon');
  const titleEl = document.getElementById('rm-title');
  const descEl = document.getElementById('rm-desc');
  const actionsEl = document.getElementById('rm-actions');

  if (isPerfect) {
    iconContainer.innerHTML = '<i data-lucide="check-circle-2" class="modal-icon-svg" style="color: var(--color-success);"></i>';
    titleEl.innerText = 'Congratulations!';
    descEl.innerText = "Logic matched perfectly! (Spacing/Formatting ignored)";
    actionsEl.innerHTML = `
      <button onclick="closeResultModal(); window.location.href='index.html';" class="btn btn-primary" style="flex:1;">Continue</button>
    `;
  } else {
    iconContainer.innerHTML = '<i data-lucide="alert-circle" class="modal-icon-svg" style="color: var(--color-warning);"></i>';
    titleEl.innerText = score + '% Match';
    descEl.innerText = "You're getting there! Review your syntax and logic compared to the solution.";
    actionsEl.innerHTML = `
      <button onclick="retryPractice()" class="btn btn-secondary" style="flex:1;">
        <i data-lucide="refresh-ccw" style="width:18px;height:18px;"></i> Retry
      </button>
      <button onclick="closeResultModal(); goToSolution();" class="btn btn-primary" style="flex:1;">
        <i data-lucide="file-text" style="width:18px;height:18px;"></i> Check Solution
      </button>
    `;
  }

  modal.classList.remove('hidden');
  lucide.createIcons();
}

function closeResultModal() {
  document.getElementById('result-modal').classList.add('hidden');
}
