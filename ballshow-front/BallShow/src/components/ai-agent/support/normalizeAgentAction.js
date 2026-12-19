import { normalizeDemoAssetKey } from './demoAssetCatalog.js'

const TARGET_KEY_ALIASES = Object.freeze({
  'home-index': {
    'demo-button': 'home-demo-trigger',
    'demo-entry': 'home-demo-stage',
    'demo-entry-area': 'home-demo-stage',
    'demo-guide': 'home-demo-stage',
    'demo-guide-area': 'home-demo-stage',
    'demo-stage': 'home-demo-stage',
    'feature-nav': 'home-quick-keys',
    'feature-entry': 'home-quick-keys',
    'feature-entry-area': 'home-quick-keys',
    'function-nav': 'home-quick-keys',
    'function-entry': 'home-quick-keys',
    'function-entry-area': 'home-quick-keys',
    'guide-area': 'home-demo-stage',
    'guide-stage': 'home-demo-stage',
    'home-feature-nav': 'home-quick-keys',
    'home-nav': 'home-quick-keys',
    'home-navigation': 'home-quick-keys',
    'nav-bar': 'home-quick-keys',
    'quick-links': 'home-quick-keys',
    'quick-nav': 'home-quick-keys',
    'core-showcase': 'home-showcase',
    'hero-showcase': 'home-showcase',
    'showcase-area': 'home-showcase',
    'showcase-stage': 'home-demo-stage',
    'hot-content': 'home-hot-post-card',
    'hot-post': 'home-hot-post-card'
  },
  'shot-chart': {
    'control-panel': 'filter-panel',
    'filter-area': 'filter-panel',
    filters: 'filter-panel',
    'heatmap-area': 'heatmap-stage',
    'heatmap-board': 'heatmap-stage',
    'heatmap-panel': 'heatmap-stage',
    'heatmap-region': 'heatmap-stage',
    'shot-chart-stage': 'heatmap-stage',
    'stats-panel': 'zone-stats',
    'zone-analysis': 'zone-stats',
    'zone-summary': 'zone-stats'
  },
  'reid-image-search': {
    'best-match': 'result-top1',
    'result-area': 'result-panel',
    'result-card': 'result-top1',
    'top-result': 'result-top1',
    'top1-result': 'result-top1',
    'upload-area': 'upload-dropzone',
    'upload-panel': 'upload-dropzone'
  },
  market: {
    'function-nav': 'tab-bar',
    'market-nav': 'tab-bar',
    'nav-bar': 'tab-bar',
    tabs: 'tab-bar'
  },
  'pose-match': {
    'result-area': 'result-panel',
    'upload-area': 'upload-dropzone',
    'upload-panel': 'upload-dropzone'
  },
  'pose-training': {
    'camera-area': 'canvas-area',
    'canvas-panel': 'canvas-area',
    'training-canvas': 'canvas-area',
    'training-mode-grid': 'mode-grid'
  },
  'pose-analyze': {
    'mode-tabs': 'mode-switch',
    'mode-toggle': 'mode-switch',
    'result-area': 'result-panel',
    'upload-area': 'upload-panel',
    'upload-dropzone': 'upload-panel'
  },
  'shooting-lab': {
    'result-area': 'result-panel',
    'upload-area': 'upload-panel',
    'upload-dropzone': 'upload-panel'
  }
})

const BUTTON_KEY_ALIASES = Object.freeze({
  'home-index': {
    'demo-button': 'home-demo-trigger',
    'play-demo-button': 'home-demo-trigger',
    'start-demo': 'home-demo-trigger',
    'start-demo-button': 'home-demo-trigger'
  },
  'reid-image-search': {
    'search-btn': 'search-button',
    'start-search': 'search-button',
    'submit-button': 'search-button'
  },
  'shot-chart': {
    'generate-heatmap': 'load-heatmap-btn',
    'load-button': 'load-heatmap-btn',
    'load-heatmap-button': 'load-heatmap-btn'
  },
  'pose-match': {
    'match-btn': 'submit-button',
    'match-button': 'submit-button',
    'start-match': 'submit-button'
  },
  'pose-analyze': {
    'analyze-btn': 'analyze-button',
    'start-analyze': 'analyze-button',
    'submit-button': 'analyze-button'
  },
  'shooting-lab': {
    'analyze-btn': 'analyze-button',
    'start-analyze': 'analyze-button',
    'submit-button': 'analyze-button'
  }
})

const FIELD_KEY_ALIASES = Object.freeze({
  market: {
    activeTab: 'active-tab'
  },
  'pose-analyze': {
    'mode-switch': 'analyze-mode',
    'mode-tabs': 'analyze-mode',
    'mode-toggle': 'analyze-mode'
  }
})

function normalizeText(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function normalizeMappedValue(pageKey, value, aliases) {
  const normalizedPageKey = normalizeText(pageKey)
  const normalizedValue = normalizeText(value)
  if (!normalizedPageKey || !normalizedValue) {
    return normalizedValue
  }
  return aliases[normalizedPageKey]?.[normalizedValue] || normalizedValue
}

export function normalizeAgentAction(action) {
  if (!action?.payload || typeof action.payload !== 'object') {
    return action
  }

  const pageKey = normalizeText(action.payload.pageKey)
  if (!pageKey) {
    return action
  }

  const payload = { ...action.payload }
  let changed = false

  const assignIfChanged = (key, nextValue) => {
    if (payload[key] !== nextValue && nextValue !== undefined) {
      payload[key] = nextValue
      changed = true
    }
  }

  if ('targetKey' in payload) {
    assignIfChanged('targetKey', normalizeMappedValue(pageKey, payload.targetKey, TARGET_KEY_ALIASES))
  }
  if ('elementKey' in payload) {
    assignIfChanged('elementKey', normalizeMappedValue(pageKey, payload.elementKey, TARGET_KEY_ALIASES))
  }
  if ('buttonKey' in payload) {
    assignIfChanged('buttonKey', normalizeMappedValue(pageKey, payload.buttonKey, BUTTON_KEY_ALIASES))
  }
  if ('fieldKey' in payload) {
    assignIfChanged('fieldKey', normalizeMappedValue(pageKey, payload.fieldKey, FIELD_KEY_ALIASES))
  }
  if ('assetKey' in payload) {
    assignIfChanged('assetKey', normalizeDemoAssetKey(payload.assetKey))
  }

  return changed ? { ...action, payload } : action
}
