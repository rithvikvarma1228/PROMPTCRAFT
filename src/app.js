/**
 * PromptCraft App Controller
 */

import {
  generatePromptCraft,
  CATEGORIES,
  TARGET_MODELS,
  TONES
} from './promptcraft-engine.js';

import {
  getSettings,
  saveSettings,
  getHistory,
  addHistoryItem,
  toggleFavorite,
  deleteHistoryItem,
  clearAllHistory,
  TEMPLATES_LIBRARY
} from './storage.js';

import { RippleDistortion } from './RippleDistortion.js';

// Global RippleDistortion background instance
let rippleDistortionInstance = null;

// Application State
const state = {
  currentCategory: 'all',
  currentPromptData: null,
  activeTab: 'generate',
  isGenerating: false,
  settings: getSettings(),
  history: getHistory()
};

// DOM Elements Cache
const el = {
  promptInput: document.getElementById('prompt-input'),
  charCount: document.getElementById('char-count'),
  categoryChipsContainer: document.getElementById('category-chips-container'),
  generateBtn: document.getElementById('generate-btn'),
  clearInputBtn: document.getElementById('clear-input-btn'),
  clarificationBanner: document.getElementById('clarification-banner'),
  clarificationText: document.getElementById('clarification-text'),
  gibberishBanner: document.getElementById('gibberish-banner'),
  gibberishRetryBtn: document.getElementById('gibberish-retry-btn'),
  
  // Advanced Controls
  toggleAdvancedBtn: document.getElementById('toggle-advanced-btn'),
  advancedControlsPanel: document.getElementById('advanced-controls-panel'),
  advancedChevron: document.getElementById('advanced-chevron'),
  selectTargetAi: document.getElementById('select-target-ai'),
  selectTone: document.getElementById('select-tone'),
  selectStyle: document.getElementById('select-style'),

  // Result Section
  resultContainer: document.getElementById('result-container'),
  promptOutputText: document.getElementById('prompt-output-text'),
  copyResultBtn: document.getElementById('copy-result-btn'),
  copyBtnLabel: document.getElementById('copy-btn-label'),
  refineModalOpenBtn: document.getElementById('refine-modal-open-btn'),
  regenerateBtn: document.getElementById('regenerate-btn'),
  saveFavoriteBtn: document.getElementById('save-favorite-btn'),
  favIcon: document.getElementById('fav-icon'),
  
  // Breakdown Accordion
  accordionToggleBtn: document.getElementById('accordion-toggle-btn'),
  accordionBody: document.getElementById('accordion-body'),
  accordionIcon: document.getElementById('accordion-icon'),
  whyItWorksList: document.getElementById('why-it-works-list'),

  // Metadata Panel
  metaTargetAi: document.getElementById('meta-target-ai'),
  metaTone: document.getElementById('meta-tone'),
  metaStyle: document.getElementById('meta-style'),
  metaTokens: document.getElementById('meta-tokens'),
  metaTime: document.getElementById('meta-time'),
  testSimulatorBtn: document.getElementById('test-simulator-btn'),

  // History View
  viewHistory: document.getElementById('view-history'),
  historyGrid: document.getElementById('history-grid'),
  historySearchInput: document.getElementById('history-search-input'),
  historyCategoryFilter: document.getElementById('history-category-filter'),
  historyExportBtn: document.getElementById('history-export-btn'),
  historyClearBtn: document.getElementById('history-clear-btn'),
  historyEmptyState: document.getElementById('history-empty-state'),

  // Templates View
  viewLibrary: document.getElementById('view-library'),
  libraryGrid: document.getElementById('library-grid'),

  // Settings View
  viewSettings: document.getElementById('view-settings'),
  settingsName: document.getElementById('settings-name'),
  settingsEmail: document.getElementById('settings-email'),
  settingsStyleToggle: document.getElementById('settings-style-toggle'),
  settingsDefaultAi: document.getElementById('settings-default-ai'),
  settingsAutocopy: document.getElementById('settings-autocopy'),
  settingsApiKey: document.getElementById('settings-api-key'),
  saveSettingsBtn: document.getElementById('save-settings-btn'),
  changeAvatarBtn: document.getElementById('change-avatar-btn'),

  // Navigation
  navLinks: document.querySelectorAll('.nav-link, .mobile-nav-link'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),
  mobileMenu: document.getElementById('mobile-menu'),

  // Modals
  refineModal: document.getElementById('refine-modal'),
  closeRefineModalBtn: document.getElementById('close-refine-modal-btn'),
  cancelRefineBtn: document.getElementById('cancel-refine-btn'),
  applyRefineBtn: document.getElementById('apply-refine-btn'),
  customRefineInput: document.getElementById('custom-refine-input'),
  
  simulatorModal: document.getElementById('simulator-modal'),
  closeSimulatorModalBtn: document.getElementById('close-simulator-modal-btn'),
  dismissSimulatorBtn: document.getElementById('dismiss-simulator-btn'),
  simulatorOutputBox: document.getElementById('simulator-output-box'),
  simModelName: document.getElementById('sim-model-name'),

  toastContainer: document.getElementById('toast-container'),

  // Ripple Distortion Background Controls
  rippleBg: document.getElementById('ripple-distortion-bg') || document.getElementById('elastic-mesh-bg'),
  ripplePresetDefault: document.getElementById('ripple-preset-default'),
  ripplePresetGrayscale: document.getElementById('ripple-preset-grayscale'),
  rippleSrcInput: document.getElementById('ripple-src-input'),
  rippleReloadImgBtn: document.getElementById('ripple-reload-img-btn'),
  rippleBrushSlider: document.getElementById('ripple-brush-slider'),
  rippleBrushVal: document.getElementById('ripple-brush-val'),
  rippleStrengthSlider: document.getElementById('ripple-strength-slider'),
  rippleStrengthVal: document.getElementById('ripple-strength-val'),
  rippleSwirlSlider: document.getElementById('ripple-swirl-slider'),
  rippleSwirlVal: document.getElementById('ripple-swirl-val'),
  rippleRingsSlider: document.getElementById('ripple-rings-slider'),
  rippleRingsVal: document.getElementById('ripple-rings-val'),
  rippleGrayscaleToggle: document.getElementById('ripple-grayscale-toggle')
};

/**
 * Initialization
 */
function init() {
  applyTheme(state.settings.theme || 'light');
  initRippleDistortion();
  applySettingsToInputs();
  setupEventListeners();
  renderHistoryGrid();
  renderLibraryGrid();
  handleRouting();

  // If there is existing history, preview the latest one by default in result view
  const history = getHistory();
  if (history && history.length > 0) {
    displayResult(history[0], false);
  }
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
  // Navigation & Routing
  window.addEventListener('hashchange', handleRouting);

  el.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const tab = link.getAttribute('data-tab');
      if (tab) {
        switchTab(tab);
        if (el.mobileMenu) el.mobileMenu.classList.add('hidden');
      }
    });
  });

  if (el.mobileMenuBtn) {
    el.mobileMenuBtn.addEventListener('click', () => {
      el.mobileMenu.classList.toggle('hidden');
    });
  }

  // Theme Toggle
  if (el.themeToggleBtn) {
    el.themeToggleBtn.addEventListener('click', toggleTheme);
  }

  // Input events
  el.promptInput.addEventListener('input', () => {
    el.charCount.textContent = `${el.promptInput.value.length} characters`;
    el.clarificationBanner.classList.add('hidden');
    if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');
  });

  el.promptInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleGenerate();
    }
  });

  if (el.clearInputBtn) {
    el.clearInputBtn.addEventListener('click', () => {
      el.promptInput.value = '';
      el.charCount.textContent = '0 characters';
      if (el.clarificationBanner) el.clarificationBanner.classList.add('hidden');
      if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');
      el.promptInput.focus();
    });
  }

  // Gibberish Suggestion Pills & Retry Button
  document.querySelectorAll('.gibberish-suggestion-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const suggestion = btn.getAttribute('data-suggestion');
      el.promptInput.value = suggestion;
      el.charCount.textContent = `${suggestion.length} characters`;
      if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');
      handleGenerate();
    });
  });

  if (el.gibberishRetryBtn) {
    el.gibberishRetryBtn.addEventListener('click', () => {
      el.promptInput.value = '';
      el.charCount.textContent = '0 characters';
      if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');
      el.promptInput.focus();
    });
  }

  // Quick Starters
  document.querySelectorAll('.quick-starter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const starter = btn.getAttribute('data-starter');
      el.promptInput.value = starter;
      el.charCount.textContent = `${starter.length} characters`;
      if (el.clarificationBanner) el.clarificationBanner.classList.add('hidden');
      if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');
      el.promptInput.focus();
    });
  });

  // Category Selector Chips
  el.categoryChipsContainer.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      el.categoryChipsContainer.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.currentCategory = chip.getAttribute('data-category');
    });
  });

  // Advanced Controls Collapse
  if (el.toggleAdvancedBtn) {
    el.toggleAdvancedBtn.addEventListener('click', () => {
      const isHidden = el.advancedControlsPanel.classList.toggle('hidden');
      el.advancedChevron.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
    });
  }

  // Generate Button
  el.generateBtn.addEventListener('click', handleGenerate);

  // Result Actions
  if (el.copyResultBtn) {
    el.copyResultBtn.addEventListener('click', copyCurrentPrompt);
  }

  if (el.regenerateBtn) {
    el.regenerateBtn.addEventListener('click', () => {
      handleGenerate();
    });
  }

  if (el.saveFavoriteBtn) {
    el.saveFavoriteBtn.addEventListener('click', () => {
      if (state.currentPromptData?.id) {
        toggleFavorite(state.currentPromptData.id);
        renderHistoryGrid();
        showToast('Favorite status updated!', 'success');
      }
    });
  }

  // Accordion Toggle
  if (el.accordionToggleBtn) {
    el.accordionToggleBtn.addEventListener('click', () => {
      const isHidden = el.accordionBody.classList.toggle('hidden');
      el.accordionIcon.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
    });
  }

  // Pipeline Run Accordion Toggle
  const pipelineToggleBtn = document.getElementById('pipeline-run-toggle-btn');
  const pipelineBody = document.getElementById('pipeline-run-body');
  const pipelineIcon = document.getElementById('pipeline-run-icon');
  if (pipelineToggleBtn && pipelineBody) {
    pipelineToggleBtn.addEventListener('click', () => {
      const isHidden = pipelineBody.classList.toggle('hidden');
      if (pipelineIcon) {
        pipelineIcon.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
      }
    });
  }

  // Refine Modal
  if (el.refineModalOpenBtn) {
    el.refineModalOpenBtn.addEventListener('click', () => {
      el.refineModal.classList.remove('hidden');
    });
  }

  [el.closeRefineModalBtn, el.cancelRefineBtn].forEach(btn => {
    if (btn) {
      btn.addEventListener('click', () => {
        el.refineModal.classList.add('hidden');
      });
    }
  });

  document.querySelectorAll('.refine-option-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const modifier = btn.getAttribute('data-modifier');
      applyRefineModifier(modifier);
      el.refineModal.classList.add('hidden');
    });
  });

  if (el.applyRefineBtn) {
    el.applyRefineBtn.addEventListener('click', () => {
      const custom = el.customRefineInput.value.trim();
      if (custom) {
        applyCustomRefine(custom);
        el.customRefineInput.value = '';
        el.refineModal.classList.add('hidden');
      }
    });
  }

  // Simulator Preview
  if (el.testSimulatorBtn) {
    el.testSimulatorBtn.addEventListener('click', openPromptSimulator);
  }

  [el.closeSimulatorModalBtn, el.dismissSimulatorBtn].forEach(btn => {
    if (btn) {
      btn.addEventListener('click', () => {
        el.simulatorModal.classList.add('hidden');
      });
    }
  });

  // History Search & Filter
  if (el.historySearchInput) {
    el.historySearchInput.addEventListener('input', renderHistoryGrid);
  }

  if (el.historyCategoryFilter) {
    el.historyCategoryFilter.addEventListener('change', renderHistoryGrid);
  }

  if (el.historyExportBtn) {
    el.historyExportBtn.addEventListener('click', exportHistoryJSON);
  }

  if (el.historyClearBtn) {
    el.historyClearBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all prompt history?')) {
        clearAllHistory();
        renderHistoryGrid();
        showToast('History cleared', 'info');
      }
    });
  }

  // Settings Save
  if (el.saveSettingsBtn) {
    el.saveSettingsBtn.addEventListener('click', handleSaveSettings);
  }

  if (el.changeAvatarBtn) {
    el.changeAvatarBtn.addEventListener('click', () => {
      const newUrl = prompt('Enter image URL for avatar:', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&auto=format&fit=crop&q=80');
      if (newUrl) {
        document.getElementById('settings-avatar-preview').src = newUrl;
        document.getElementById('header-avatar').src = newUrl;
      }
    });
  }

  // Ripple Distortion Background Event Listeners & Live Tuning
  setupRippleControls();
}

/**
 * Initialize Ripple Distortion Background
 */
function initRippleDistortion() {
  const container = document.getElementById('ripple-distortion-bg') || document.getElementById('elastic-mesh-bg');
  if (!container) return;

  const s = state.settings;
  rippleDistortionInstance = new RippleDistortion(container, {
    src: s.rippleSrc || '/hero.jpg',
    brushSize: typeof s.rippleBrushSize === 'number' ? s.rippleBrushSize : 150,
    strength: typeof s.rippleStrength === 'number' ? s.rippleStrength : 0.2,
    swirl: typeof s.rippleSwirl === 'number' ? s.rippleSwirl : 1,
    rings: typeof s.rippleRings === 'number' ? s.rippleRings : 4,
    grayscale: Boolean(s.rippleGrayscale),
    opacity: s.theme === 'dark' ? 0.95 : 1
  });
}

function setupRippleControls() {
  if (!rippleDistortionInstance) return;

  // Preset 1: Vibrant Hero Ripple (Original Colors, brushSize: 150, strength: 0.2, swirl: 1, rings: 4)
  if (el.ripplePresetDefault) {
    el.ripplePresetDefault.addEventListener('click', () => {
      state.settings.rippleSrc = '/hero.jpg';
      state.settings.rippleBrushSize = 150;
      state.settings.rippleStrength = 0.2;
      state.settings.rippleSwirl = 1;
      state.settings.rippleRings = 4;
      state.settings.rippleGrayscale = true;
      saveSettings(state.settings);

      applySettingsToInputs();
      rippleDistortionInstance.updateOptions({
        src: '/hero.jpg',
        brushSize: 150,
        strength: 0.2,
        swirl: 1,
        rings: 4,
        grayscale: true
      });

      el.ripplePresetDefault.classList.add('border-on-surface');
      el.ripplePresetDefault.classList.remove('border-outline-variant');
      if (el.ripplePresetGrayscale) {
        el.ripplePresetGrayscale.classList.remove('border-on-surface');
        el.ripplePresetGrayscale.classList.add('border-outline-variant');
      }
      showToast('Applied Minimal Monochrome background', 'info');
    });
  }

  // Preset 2: Ultra-Light Diffusion
  if (el.ripplePresetGrayscale) {
    el.ripplePresetGrayscale.addEventListener('click', () => {
      state.settings.rippleStrength = 0.08;
      state.settings.rippleGrayscale = true;
      saveSettings(state.settings);

      applySettingsToInputs();
      rippleDistortionInstance.updateOptions({
        strength: 0.08,
        grayscale: true
      });

      el.ripplePresetGrayscale.classList.add('border-on-surface');
      el.ripplePresetGrayscale.classList.remove('border-outline-variant');
      if (el.ripplePresetDefault) {
        el.ripplePresetDefault.classList.remove('border-on-surface');
        el.ripplePresetDefault.classList.add('border-outline-variant');
      }
      showToast('Applied Ultra-Light Diffusion background', 'info');
    });
  }

  // Brush Size Slider
  if (el.rippleBrushSlider && el.rippleBrushVal) {
    el.rippleBrushSlider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      el.rippleBrushVal.textContent = `${val}px`;
      state.settings.rippleBrushSize = val;
      rippleDistortionInstance.updateOptions({ brushSize: val });
    });
  }

  // Strength Slider
  if (el.rippleStrengthSlider && el.rippleStrengthVal) {
    el.rippleStrengthSlider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      el.rippleStrengthVal.textContent = val.toFixed(2);
      state.settings.rippleStrength = val;
      rippleDistortionInstance.updateOptions({ strength: val });
    });
  }

  // Swirl Slider
  if (el.rippleSwirlSlider && el.rippleSwirlVal) {
    el.rippleSwirlSlider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      el.rippleSwirlVal.textContent = val.toFixed(1);
      state.settings.rippleSwirl = val;
      rippleDistortionInstance.updateOptions({ swirl: val });
    });
  }

  // Rings Slider
  if (el.rippleRingsSlider && el.rippleRingsVal) {
    el.rippleRingsSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      el.rippleRingsVal.textContent = val;
      state.settings.rippleRings = val;
      rippleDistortionInstance.updateOptions({ rings: val });
    });
  }

  // Grayscale Toggle
  if (el.rippleGrayscaleToggle) {
    el.rippleGrayscaleToggle.addEventListener('change', (e) => {
      const isGray = e.target.checked;
      state.settings.rippleGrayscale = isGray;
      rippleDistortionInstance.updateOptions({ grayscale: isGray });
    });
  }

  // Source image input & reload button
  if (el.rippleSrcInput) {
    el.rippleSrcInput.addEventListener('change', (e) => {
      const val = e.target.value.trim() || '/hero.jpg';
      state.settings.rippleSrc = val;
      rippleDistortionInstance.updateOptions({ src: val });
    });
  }

  if (el.rippleReloadImgBtn) {
    el.rippleReloadImgBtn.addEventListener('click', () => {
      const val = (el.rippleSrcInput && el.rippleSrcInput.value.trim()) || '/hero.jpg';
      state.settings.rippleSrc = val;
      rippleDistortionInstance.loadTexture(val);
      showToast(`Loaded texture: ${val}`, 'info');
    });
  }
}

/**
 * Handle Prompt Generation
 */
async function handleGenerate() {
  const query = el.promptInput.value.trim();
  if (!query) {
    showToast('Please enter an idea or request first', 'error');
    el.promptInput.focus();
    return;
  }

  if (state.isGenerating) return;
  state.isGenerating = true;

  // Visual loading state
  el.generateBtn.disabled = true;
  el.generateBtn.innerHTML = `
    <span class="inline-block animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
    <span>Engineering Prompt...</span>
  `;
  el.clarificationBanner.classList.add('hidden');
  if (el.gibberishBanner) el.gibberishBanner.classList.add('hidden');

  try {
    const targetAi = el.selectTargetAi.value;
    const tone = el.selectTone.value;
    const style = el.selectStyle.value;

    const result = await generatePromptCraft({
      query,
      category: state.currentCategory,
      targetAi,
      tone,
      style,
      apiKey: state.settings.apiKey
    });

    if (result.isGibberish) {
      if (el.gibberishBanner) el.gibberishBanner.classList.remove('hidden');
      el.resultContainer.classList.add('hidden');
      showToast("I couldn't understand that request", 'warning');
      return;
    }

    if (result.isClarification) {
      el.clarificationText.textContent = result.clarificationQuestion;
      el.clarificationBanner.classList.remove('hidden');
      el.resultContainer.classList.add('hidden');
      showToast('Need a bit more detail to craft the best prompt', 'info');
      return;
    }

    // Save to state and storage
    state.currentPromptData = {
      ...result,
      query
    };

    addHistoryItem(state.currentPromptData);
    displayResult(state.currentPromptData, true);
    renderHistoryGrid();

    showToast('Prompt synthesized successfully!', 'success');

    // Auto-copy if enabled in settings
    if (state.settings.autoCopy) {
      copyCurrentPrompt();
    }

  } catch (err) {
    console.error(err);
    showToast(err.message || 'Generation failed', 'error');
  } finally {
    state.isGenerating = false;
    el.generateBtn.disabled = false;
    el.generateBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="arr-2" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"
        ></path>
      </svg>
      <span class="text">Generate Prompt</span>
      <span class="circle"></span>
      <svg viewBox="0 0 24 24" class="arr-1" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z"
        ></path>
      </svg>
    `;
  }
}

/**
 * Display Result Container
 */
function displayResult(data, scrollIntoView = true) {
  if (!data) return;

  state.currentPromptData = data;
  el.resultContainer.classList.remove('hidden');

  el.promptOutputText.textContent = data.prompt;
  el.metaTargetAi.textContent = data.targetAiName || TARGET_MODELS.find(m => m.id === data.targetAi)?.name || 'ChatGPT (GPT-4)';
  el.metaTone.textContent = data.tone ? (data.tone.charAt(0).toUpperCase() + data.tone.slice(1)) : 'Professional';
  el.metaStyle.textContent = data.style ? (data.style.charAt(0).toUpperCase() + data.style.slice(1)) : 'Detailed';
  el.metaTokens.textContent = `~${data.estimatedTokens || Math.round(data.prompt.length / 4)}`;
  el.metaTime.textContent = data.generationTime || '1.1s';

  // Render Why it works list
  if (data.whyItWorks && Array.isArray(data.whyItWorks)) {
    el.whyItWorksList.innerHTML = data.whyItWorks.map(item => `
      <div class="flex items-start gap-2.5 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant">
        <span class="material-symbols-outlined text-on-surface-variant text-[16px] mt-0.5">check</span>
        <div>
          <strong class="text-xs font-semibold text-on-surface block">${escapeHTML(item.title)}</strong>
          <p class="text-xs text-on-surface-variant mt-0.5 leading-relaxed">${escapeHTML(item.description)}</p>
        </div>
      </div>
    `).join('');
  }

  // Render Pipeline Metrics if available
  const pipelineAccordion = document.getElementById('pipeline-run-accordion');
  if (pipelineAccordion) {
    if (data.pipeline_result) {
      pipelineAccordion.classList.remove('hidden');
      const p = data.pipeline_result;

      const totalTimeSec = (p.latencies?.total / 1000).toFixed(2);
      document.getElementById('pipeline-total-time').textContent = `${totalTimeSec}s`;

      document.getElementById('pipe-val-time').textContent = `${p.latencies?.validation || 0}ms`;
      document.getElementById('pipe-route-time').textContent = `${p.latencies?.routing || 0}ms`;
      document.getElementById('pipe-ext-time').textContent = `${p.latencies?.extraction || 0}ms`;
      document.getElementById('pipe-draft-time').textContent = `${p.latencies?.generation || 0}ms`;
      document.getElementById('pipe-eval-time').textContent = `${p.latencies?.evaluation || 0}ms`;
      document.getElementById('pipe-ref-time').textContent = `${p.latencies?.refinement || 0}ms`;
      document.getElementById('pipe-adapt-time').textContent = `${p.latencies?.adaptation || 0}ms`;

      document.getElementById('pipe-route-details').innerHTML = `Complexity decision: <strong class="text-on-surface uppercase">${p.complexity || 'MEDIUM'}</strong>. Execute pipeline steps according to complexity route.`;

      const extJsonEl = document.getElementById('pipe-ext-json');
      if (p.structured_data) {
        extJsonEl.textContent = JSON.stringify(p.structured_data, null, 2);
        extJsonEl.parentElement.classList.remove('hidden');
      } else {
        extJsonEl.parentElement.classList.add('hidden');
      }

      document.getElementById('pipe-draft-details').textContent = `Draft generated calibrated for target model: ${p.structured_data?.target_ai || 'generic'}.`;

      const rubricsGrid = document.getElementById('pipe-eval-rubrics');
      const feedbackEl = document.getElementById('pipe-eval-feedback');
      if (p.evaluation) {
        rubricsGrid.classList.remove('hidden');
        feedbackEl.classList.add('hidden');

        let criteriaList = [];
        const intent = p.structured_data?.intent || 'general';
        if (intent === 'presentation') {
          criteriaList = [
            { key: 'intent_preservation', label: 'Intent Preserved' },
            { key: 'slide_count', label: 'Slide Structure' },
            { key: 'audience', label: 'Audience Checked' },
            { key: 'objective', label: 'Objective Set' }
          ];
        } else if (intent === 'coding') {
          criteriaList = [
            { key: 'language_specified', label: 'Language Calibrated' },
            { key: 'edge_cases', label: 'Edge Cases Addressed' },
            { key: 'inputs', label: 'Inputs/Outputs Typed' },
            { key: 'testing', label: 'Testing Formatted' }
          ];
        } else if (intent === 'image_generation') {
          criteriaList = [
            { key: 'subject', label: 'Subject Clarity' },
            { key: 'style', label: 'Visual Specificity' },
            { key: 'composition', label: 'Composition Check' },
            { key: 'lighting', label: 'Lighting Check' }
          ];
        } else if (intent === 'research') {
          criteriaList = [
            { key: 'question', label: 'Research Question' },
            { key: 'scope', label: 'Scope Bounded' },
            { key: 'comparison', label: 'Comparison Matrix' },
            { key: 'limitations', label: 'Limitations Checked' }
          ];
        } else if (intent === 'writing') {
          criteriaList = [
            { key: 'purpose', label: 'Purpose Defined' },
            { key: 'tone', label: 'Tone Handled' },
            { key: 'format', label: 'Format Enforced' },
            { key: 'length', label: 'Length Capped' }
          ];
        } else {
          criteriaList = [
            { key: 'intent_preservation', label: 'Intent Preserved' },
            { key: 'clarity', label: 'Clarity / Spec' },
            { key: 'output', label: 'Output Clear' },
            { key: 'assumption', label: 'Assumption Checked' }
          ];
        }

        const issues = p.evaluation.issues || [];
        rubricsGrid.innerHTML = criteriaList.map((c) => {
          const hasIssue = issues.some(iss => iss.criterion.toLowerCase().includes(c.key.replace('_', '')));
          const icon = hasIssue ? '❌' : '✅';
          return `
            <div class="flex items-center gap-1.5">
              <span class="text-[11px]">${icon}</span>
              <span class="text-on-surface-variant font-medium">${c.label}</span>
            </div>
          `;
        }).join('');

        if (issues.length > 0) {
          feedbackEl.innerHTML = `<span class="font-semibold block text-xs">Critique Issues Found (${p.evaluation.score}/15):</span>` + 
            issues.map(iss => `<div class="text-[11px] mt-0.5">• [${iss.criterion}] ${iss.description}</div>`).join('');
          feedbackEl.classList.remove('hidden');
        }
      } else {
        rubricsGrid.classList.add('hidden');
        feedbackEl.classList.add('hidden');
      }

      const refDetails = document.getElementById('pipe-ref-details');
      const refDot = document.getElementById('pipe-ref-dot');
      if (p.refined) {
        refDetails.innerHTML = `<span class="text-amber-500 font-semibold flex items-center gap-1"><span class="material-symbols-outlined text-[13px]">build</span> Refinement applied!</span> The prompt was updated to correct the evaluation failures.`;
        refDot.className = "absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-amber-500 border-4 border-surface flex items-center justify-center";
      } else {
        refDetails.textContent = `No refinement required (criteria met).`;
        refDot.className = "absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-500 border-4 border-surface flex items-center justify-center";
      }

      document.getElementById('pipe-adapt-details').textContent = `Target AI adapter applied lightweight phrasing rules for: "${p.structured_data?.target_ai || 'generic'}".`;

      const pipelineBody = document.getElementById('pipeline-run-body');
      const pipelineIcon = document.getElementById('pipeline-run-icon');
      if (pipelineBody) {
        pipelineBody.classList.remove('hidden');
        if (pipelineIcon) {
          pipelineIcon.style.transform = 'rotate(180deg)';
        }
      }
    } else {
      pipelineAccordion.classList.add('hidden');
    }
  }

  // Automatically open accordion
  el.accordionBody.classList.remove('hidden');
  el.accordionIcon.style.transform = 'rotate(180deg)';

  if (scrollIntoView) {
    el.resultContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * Copy Current Prompt to Clipboard
 */
async function copyCurrentPrompt() {
  const text = el.promptOutputText.textContent;
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    el.copyBtnLabel.textContent = 'Copied!';
    el.copyResultBtn.classList.add('bg-surface-container-low', 'border-on-surface');

    showToast('Prompt copied to clipboard', 'success');

    setTimeout(() => {
      el.copyBtnLabel.textContent = 'Copy Prompt';
      el.copyResultBtn.classList.remove('bg-surface-container-low', 'border-on-surface');
    }, 2000);
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('Copied to clipboard!', 'success');
  }
}

/**
 * Refinement Modifiers
 */
function applyRefineModifier(modifier) {
  if (!state.currentPromptData) return;

  let currentPrompt = state.currentPromptData.prompt;

  switch (modifier) {
    case 'ADD_EDGE_CASES':
      currentPrompt += `\n\nADDITIONAL CONSTRAINTS & EDGE CASES:\n- Handle empty states, invalid or null inputs, and network timeout exceptions gracefully.\n- Include explicit boundary validations and fallback mechanisms for unexpected payloads.`;
      break;
    case 'MAKE_CONCISE':
      currentPrompt = currentPrompt.replace(/\n\n/g, '\n').replace(/Provide a comprehensive.*?\n/g, '');
      currentPrompt += `\nKeep the output strictly concise, dense, and directly actionable with zero filler.`;
      break;
    case 'REQUIRE_JSON':
      currentPrompt += `\n\nOUTPUT FORMAT SPECIFICATION:\nReturn the final result strictly as a valid, well-formed JSON object adhering to clean schema standards without Markdown backtick wrappers.`;
      break;
    case 'STEP_BY_STEP':
      currentPrompt += `\n\nREASONING & VERIFICATION PROTOCOL:\nBefore presenting the final deliverable, outline your step-by-step architectural thought process, verifying every constraint against potential failure points.`;
      break;
  }

  state.currentPromptData.prompt = currentPrompt;
  displayResult(state.currentPromptData, true);
  showToast('Refinement applied to prompt!', 'success');
}

function applyCustomRefine(customInstruction) {
  if (!state.currentPromptData) return;
  state.currentPromptData.prompt += `\n\nCUSTOM REFINEMENT DIRECTIVE:\n${customInstruction}`;
  displayResult(state.currentPromptData, true);
  showToast('Custom directive applied!', 'success');
}

/**
 * Prompt Simulator Execution
 */
function openPromptSimulator() {
  if (!state.currentPromptData) return;

  const current = state.currentPromptData;
  el.simModelName.textContent = current.targetAiName || 'ChatGPT (GPT-4o)';
  el.simulatorOutputBox.textContent = `[Simulating model execution with temperature=0.7...]\n\n`;

  el.simulatorModal.classList.remove('hidden');

  let simulatedResponse = '';
  if (current.category === 'coding') {
    simulatedResponse = `import httpx
import logging
from pydantic import BaseModel, Field
from typing import Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("weather_scraper")

class WeatherMetric(BaseModel):
    temperature_c: float = Field(..., description="Current temperature in Celsius")
    humidity_percent: int = Field(..., ge=0, le=100)
    summary: str

async def fetch_weather_data(city: str) -> Optional[WeatherMetric]:
    url = f"https://api.open-meteo.com/v1/forecast?city={city}"
    async with httpx.AsyncClient(timeout=10.0) as client:
        for attempt in range(3):
            try:
                response = await client.get(url)
                response.raise_for_status()
                data = response.json()
                return WeatherMetric(
                    temperature_c=data["current"]["temperature_2m"],
                    humidity_percent=data["current"]["relative_humidity_2m"],
                    summary="Optimal operational forecast"
                )
            except (httpx.RequestError, httpx.HTTPStatusError) as exc:
                logger.warning(f"Attempt {attempt + 1} failed: {exc}")
                if attempt == 2:
                    raise
    return None`;
  } else if (current.category === 'image') {
    simulatedResponse = `🎨 Diffusion Rendering Initialized:
Resolution: 2048x1152 (16:9)
Prompt Tokens: ${current.prompt}
Applying Octane 8K Shader & Volumetric Lighting Map...
Status: 100% Render Complete.`;
  } else {
    simulatedResponse = `## Executed Deliverable

### 1. Executive Summary & Value Proposition
By adopting this structured approach, your team eliminates cognitive overload and establishes a reliable, repeatable standard.

### 2. Implementation Framework
- **Primary Phase:** Core strategic calibration and immediate high-impact deployment.
- **Secondary Phase:** Systematic iteration with quantifiable metric benchmarking.

### 3. Immediate Action Item
Deploy the asset directly and monitor baseline response rates.`;
  }

  let index = 0;
  const interval = setInterval(() => {
    if (index < simulatedResponse.length) {
      el.simulatorOutputBox.textContent += simulatedResponse.charAt(index);
      index++;
      el.simulatorOutputBox.scrollTop = el.simulatorOutputBox.scrollHeight;
    } else {
      clearInterval(interval);
    }
  }, 12);
}

/**
 * Render History Grid
 */
function renderHistoryGrid() {
  const history = getHistory();
  const search = el.historySearchInput ? el.historySearchInput.value.toLowerCase() : '';
  const filterCat = el.historyCategoryFilter ? el.historyCategoryFilter.value : 'all';

  const filtered = history.filter(item => {
    const matchesSearch = item.query.toLowerCase().includes(search) || item.prompt.toLowerCase().includes(search);
    const matchesCat = filterCat === 'all' || item.category === filterCat;
    return matchesSearch && matchesCat;
  });

  if (filtered.length === 0) {
    el.historyGrid.innerHTML = '';
    el.historyEmptyState.classList.remove('hidden');
    return;
  }

  el.historyEmptyState.classList.add('hidden');

  el.historyGrid.innerHTML = filtered.map(item => {
    const dateFormatted = new Date(item.timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const isFav = item.isFavorite;

    return `
      <div class="card-layer-1 rounded-2xl p-5 flex flex-col justify-between group relative transition-all" data-id="${item.id}">
        <div>
          <!-- Header Bar -->
          <div class="flex items-center justify-between mb-3">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-surface-container-low text-on-surface border border-outline-variant">
              ${escapeHTML(item.category || 'General')}
            </span>
            
            <div class="flex items-center gap-1">
              <button class="history-fav-btn p-1 text-on-surface-variant hover:text-on-surface transition-colors" data-id="${item.id}" title="Toggle Favorite">
                <span class="material-symbols-outlined text-[17px] ${isFav ? 'text-on-surface fill-1' : ''}">${isFav ? 'star' : 'star_border'}</span>
              </button>
              <button class="history-del-btn p-1 text-on-surface-variant hover:text-on-surface transition-colors" data-id="${item.id}" title="Delete">
                <span class="material-symbols-outlined text-[17px]">delete</span>
              </button>
            </div>
          </div>

          <!-- Query Title -->
          <h3 class="font-headline font-semibold text-xs md:text-sm text-on-surface line-clamp-2 mb-2">
            ${escapeHTML(item.query)}
          </h3>

          <!-- Prompt Snippet -->
          <p class="font-mono text-xs text-on-surface-variant line-clamp-3 bg-surface-container-low p-2.5 rounded-lg border border-outline-variant mb-4">
            ${escapeHTML(item.prompt)}
          </p>
        </div>

        <!-- Footer Bar -->
        <div class="pt-3 border-t border-outline-variant flex items-center justify-between text-xs text-on-surface-variant">
          <span>${dateFormatted}</span>
          <div class="flex items-center gap-2">
            <button class="history-copy-btn p-1.5 rounded-md hover:bg-surface-container-low hover:text-on-surface transition-colors" data-prompt="${escapeAttr(item.prompt)}" title="Copy Prompt">
              <span class="material-symbols-outlined text-[15px]">content_copy</span>
            </button>
            <button class="history-reuse-btn btn-secondary text-xs px-2.5 py-1 rounded-md" data-id="${item.id}">
              Reuse & Edit
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Attach card event listeners
  el.historyGrid.querySelectorAll('.history-fav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      toggleFavorite(id);
      renderHistoryGrid();
    });
  });

  el.historyGrid.querySelectorAll('.history-del-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      deleteHistoryItem(id);
      renderHistoryGrid();
      showToast('Item deleted from history', 'info');
    });
  });

  el.historyGrid.querySelectorAll('.history-copy-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const text = btn.getAttribute('data-prompt');
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard!', 'success');
    });
  });

  el.historyGrid.querySelectorAll('.history-reuse-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      const item = getHistory().find(h => h.id === id);
      if (item) {
        el.promptInput.value = item.query;
        el.charCount.textContent = `${item.query.length} characters`;
        if (item.category) {
          state.currentCategory = item.category;
          el.categoryChipsContainer.querySelectorAll('.chip').forEach(c => {
            c.classList.toggle('active', c.getAttribute('data-category') === item.category);
          });
        }
        displayResult(item, false);
        switchTab('generate');
      }
    });
  });
}

/**
 * Render Library Grid
 */
function renderLibraryGrid() {
  if (!el.libraryGrid) return;

  el.libraryGrid.innerHTML = TEMPLATES_LIBRARY.map(tmpl => `
    <div class="card-layer-1 rounded-2xl p-5 md:p-6 flex flex-col justify-between space-y-4">
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-surface-container-low text-on-surface border border-outline-variant">
            ${escapeHTML(tmpl.category)}
          </span>
          <span class="text-xs text-on-surface-variant font-mono">${escapeHTML(tmpl.targetAi)}</span>
        </div>
        <h3 class="font-headline font-semibold text-sm text-on-surface">${escapeHTML(tmpl.title)}</h3>
        <p class="text-xs text-on-surface-variant leading-relaxed">${escapeHTML(tmpl.description)}</p>
      </div>

      <div class="pt-3 border-t border-outline-variant flex justify-end">
        <button class="template-use-btn btn-secondary text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5" data-starter="${escapeAttr(tmpl.query)}" data-cat="${tmpl.category}">
          <span class="material-symbols-outlined text-[15px]">arrow_forward</span> Use Template
        </button>
      </div>
    </div>
  `).join('');

  el.libraryGrid.querySelectorAll('.template-use-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const starter = btn.getAttribute('data-starter');
      const cat = btn.getAttribute('data-cat');
      el.promptInput.value = starter;
      el.charCount.textContent = `${starter.length} characters`;
      if (cat) {
        state.currentCategory = cat;
        el.categoryChipsContainer.querySelectorAll('.chip').forEach(c => {
          c.classList.toggle('active', c.getAttribute('data-category') === cat);
        });
      }
      switchTab('generate');
      el.promptInput.focus();
    });
  });
}

/**
 * Export History
 */
function exportHistoryJSON() {
  const history = getHistory();
  const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `minimal-history-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('History exported as JSON', 'success');
}

/**
 * Settings Management
 */
function applySettingsToInputs() {
  const s = state.settings;
  if (el.settingsName) el.settingsName.value = s.profileName || 'Jane Doe';
  if (el.settingsEmail) el.settingsEmail.value = s.profileEmail || 'jane.doe@example.com';
  if (el.settingsStyleToggle) el.settingsStyleToggle.checked = s.preferredStyle === 'detailed';
  if (el.settingsDefaultAi) el.settingsDefaultAi.value = s.defaultTargetAi || 'gpt4';
  if (el.settingsAutocopy) el.settingsAutocopy.checked = Boolean(s.autoCopy);
  if (el.settingsApiKey) el.settingsApiKey.value = s.apiKey || '';

  if (el.selectStyle) el.selectStyle.value = s.preferredStyle || 'detailed';
  if (el.selectTargetAi) el.selectTargetAi.value = s.defaultTargetAi || 'gpt4';
  if (el.selectTone) el.selectTone.value = s.defaultTone || 'professional';

  // RippleDistortion inputs
  if (el.rippleSrcInput) el.rippleSrcInput.value = s.rippleSrc || '/hero.jpg';
  if (el.rippleBrushSlider) el.rippleBrushSlider.value = typeof s.rippleBrushSize === 'number' ? s.rippleBrushSize : 150;
  if (el.rippleBrushVal) el.rippleBrushVal.textContent = `${typeof s.rippleBrushSize === 'number' ? s.rippleBrushSize : 150}px`;
  if (el.rippleStrengthSlider) el.rippleStrengthSlider.value = typeof s.rippleStrength === 'number' ? s.rippleStrength : 0.2;
  if (el.rippleStrengthVal) el.rippleStrengthVal.textContent = (typeof s.rippleStrength === 'number' ? s.rippleStrength : 0.2).toFixed(2);
  if (el.rippleSwirlSlider) el.rippleSwirlSlider.value = typeof s.rippleSwirl === 'number' ? s.rippleSwirl : 1;
  if (el.rippleSwirlVal) el.rippleSwirlVal.textContent = (typeof s.rippleSwirl === 'number' ? s.rippleSwirl : 1).toFixed(1);
  if (el.rippleRingsSlider) el.rippleRingsSlider.value = typeof s.rippleRings === 'number' ? s.rippleRings : 4;
  if (el.rippleRingsVal) el.rippleRingsVal.textContent = typeof s.rippleRings === 'number' ? s.rippleRings : 4;
  if (el.rippleGrayscaleToggle) el.rippleGrayscaleToggle.checked = Boolean(s.rippleGrayscale);
}

function handleSaveSettings() {
  const updated = {
    ...state.settings,
    profileName: el.settingsName ? el.settingsName.value.trim() : state.settings.profileName,
    profileEmail: el.settingsEmail ? el.settingsEmail.value.trim() : state.settings.profileEmail,
    preferredStyle: el.settingsStyleToggle && el.settingsStyleToggle.checked ? 'detailed' : 'concise',
    defaultTargetAi: el.settingsDefaultAi ? el.settingsDefaultAi.value : state.settings.defaultTargetAi,
    autoCopy: el.settingsAutocopy ? el.settingsAutocopy.checked : state.settings.autoCopy,
    apiKey: el.settingsApiKey ? el.settingsApiKey.value.trim() : state.settings.apiKey,
    rippleSrc: el.rippleSrcInput ? el.rippleSrcInput.value.trim() : state.settings.rippleSrc,
    rippleBrushSize: el.rippleBrushSlider ? parseFloat(el.rippleBrushSlider.value) : state.settings.rippleBrushSize,
    rippleStrength: el.rippleStrengthSlider ? parseFloat(el.rippleStrengthSlider.value) : state.settings.rippleStrength,
    rippleSwirl: el.rippleSwirlSlider ? parseFloat(el.rippleSwirlSlider.value) : state.settings.rippleSwirl,
    rippleRings: el.rippleRingsSlider ? parseInt(el.rippleRingsSlider.value, 10) : state.settings.rippleRings,
    rippleGrayscale: el.rippleGrayscaleToggle ? el.rippleGrayscaleToggle.checked : state.settings.rippleGrayscale
  };

  saveSettings(updated);
  state.settings = updated;
  applySettingsToInputs();
  if (rippleDistortionInstance) {
    rippleDistortionInstance.updateOptions({
      src: updated.rippleSrc,
      brushSize: updated.rippleBrushSize,
      strength: updated.rippleStrength,
      swirl: updated.rippleSwirl,
      rings: updated.rippleRings,
      grayscale: updated.rippleGrayscale
    });
  }
  showToast('Preferences saved successfully!', 'success');
}

/**
 * Theme & UI Utilities
 */
function applyTheme(theme) {
  state.settings.theme = theme;
  saveSettings(state.settings);

  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
    if (el.themeToggleBtn) {
      el.themeToggleBtn.querySelector('.theme-icon').textContent = 'light_mode';
    }
    if (rippleDistortionInstance) {
      rippleDistortionInstance.updateOptions({ opacity: 0.95 });
    }
  } else {
    document.documentElement.classList.add('light');
    document.documentElement.classList.remove('dark');
    if (el.themeToggleBtn) {
      el.themeToggleBtn.querySelector('.theme-icon').textContent = 'dark_mode';
    }
    if (rippleDistortionInstance) {
      rippleDistortionInstance.updateOptions({ opacity: 1.0 });
    }
  }
}

function toggleTheme() {
  const current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
}

function switchTab(tabId) {
  state.activeTab = tabId;
  window.location.hash = tabId;

  // Update Nav active classes
  el.navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('data-tab') === tabId);
  });

  // Toggle View Sections
  document.querySelectorAll('.view-section').forEach(sec => {
    sec.classList.add('hidden');
  });

  const targetView = document.getElementById(`view-${tabId}`);
  if (targetView) {
    targetView.classList.remove('hidden');
  }

  if (tabId === 'history') {
    renderHistoryGrid();
  }
}

function handleRouting() {
  const hash = window.location.hash.replace('#', '') || 'generate';
  if (['generate', 'history', 'library', 'settings'].includes(hash)) {
    switchTab(hash);
  }
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'info';
  if (type === 'success') icon = 'check_circle';
  if (type === 'error') icon = 'error';

  toast.innerHTML = `
    <span class="material-symbols-outlined text-[18px]">${icon}</span>
    <span>${escapeHTML(message)}</span>
  `;

  el.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s forwards';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 2800);
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Start application
document.addEventListener('DOMContentLoaded', init);
