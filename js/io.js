/* ============================================================
   IO.JS — Import / Export Handlers
   ============================================================ */

function handleDataExport() {
  const data = {
    categories: state.categories,
    snippetCategories: state.snippetCategories,
    snippets: state.snippets,
    challenges: state.challenges,
    history: state.history,
    activeAttempts: state.activeAttempts
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `code_platform_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function handleDataImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (parsed.challenges && parsed.categories) {
        state.categories = parsed.categories;
        state.snippetCategories = parsed.snippetCategories || state.snippetCategories;
        state.snippets = parsed.snippets || [];
        state.challenges = migrateLegacyData(parsed.challenges);
        state.history = parsed.history || [];
        state.activeAttempts = parsed.activeAttempts || {};
        saveData();
        showMessage("Success", "Data imported successfully.");
        // Refresh current page
        window.location.reload();
      }
    } catch (err) {
      showMessage("Error", "Invalid backup file.", true);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}
