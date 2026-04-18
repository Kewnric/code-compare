/* ============================================================
   UTILS.JS — Utility Functions
   ============================================================ */

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatTimeDisplay(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function calculateSimilarity(s1, s2) {
  if (s1.trim() === s2.trim()) return 0.9;
  if (s1.replace(/\s/g, '') === s2.replace(/\s/g, '')) return 0.8;
  return 0;
}

// Custom Rich Text + Markdown Support
function formatRichText(text) {
  if (!text) return '';
  // 1. Parse markdown if the library is loaded, otherwise fallback to escapeHTML
  let html = typeof marked !== 'undefined' ? marked.parse(text) : escapeHTML(text);

  // 2. Keep your custom color syntax: [[color:text]] → <span style="color: color;">text</span>
  html = html.replace(/\[\[([^:]+):(.*?)\]\]/g, '<span style="color: $1;">$2</span>');
  return html;
}

// Sample text: auto-highlight before colon + rich text
function formatSampleText(text) {
  if (!text) return '';
  let html = escapeHTML(text);
  html = html.replace(/^([^:\n]+):/gm, '<span class="sample-label">$1:</span>');
  html = html.replace(/\[\[([^:]+):(.*?)\]\]/g, '<span style="color: $1;">$2</span>');
  return html;
}

// Fuzzy Match (Subsequence Matching)
function fuzzyMatch(str, pattern) {
  if (!pattern) return true;
  str = str.toLowerCase();
  pattern = pattern.toLowerCase();

  if (str.includes(pattern)) return true;

  let patternIdx = 0;
  let strIdx = 0;
  while (patternIdx < pattern.length && strIdx < str.length) {
    if (pattern[patternIdx] === str[strIdx]) {
      patternIdx++;
    }
    strIdx++;
  }
  return patternIdx === pattern.length;
}
