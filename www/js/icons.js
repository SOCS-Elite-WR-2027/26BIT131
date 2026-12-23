(function (globalScope) {
  'use strict';

  var ICONS = {
    home:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 10.5L12 3l9 7.5" />' +
      '<path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />' +
      '</svg>',
    book:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />' +
      '<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />' +
      '<line x1="9" y1="7" x2="16" y2="7" />' +
      '<line x1="9" y1="11" x2="14" y2="11" />' +
      '</svg>',
    shield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 2l8 3.5V11c0 5-3.4 9.2-8 10.8C7.4 20.2 4 16 4 11V5.5L12 2z" />' +
      '<path d="M9 12l2 2 4-4" />' +
      '</svg>',
    phone:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />' +
      '</svg>',
    alert:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />' +
      '<line x1="12" y1="9" x2="12" y2="13" />' +
      '<circle cx="12" cy="17" r="0.8" fill="currentColor" />' +
      '</svg>',
    checklist:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="4" y="3" width="16" height="18" rx="2" />' +
      '<path d="M8 9l1.5 1.5L12.5 7.5" />' +
      '<line x1="14.5" y1="9" x2="17" y2="9" />' +
      '<path d="M8 15l1.5 1.5L12.5 13.5" />' +
      '<line x1="14.5" y1="15" x2="17" y2="15" />' +
      '</svg>',
    bookmark:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />' +
      '</svg>',
    users:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />' +
      '<circle cx="9" cy="7" r="4" />' +
      '<path d="M23 21v-2a4 4 0 0 0-3-3.87" />' +
      '<path d="M16 3.13a4 4 0 0 1 0 7.75" />' +
      '</svg>',
    lock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="11" width="18" height="11" rx="2" />' +
      '<path d="M7 11V7a5 5 0 0 1 10 0v4" />' +
      '<circle cx="12" cy="16" r="1.2" fill="currentColor" />' +
      '</svg>',
    property:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />' +
      '<polyline points="14 2 14 8 20 8" />' +
      '<line x1="8" y1="13" x2="16" y2="13" />' +
      '<line x1="8" y1="17" x2="13" y2="17" />' +
      '</svg>',
    bank:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="12 2 2 7 22 7 12 2" />' +
      '<line x1="6" y1="11" x2="6" y2="17" />' +
      '<line x1="10" y1="11" x2="10" y2="17" />' +
      '<line x1="14" y1="11" x2="14" y2="17" />' +
      '<line x1="18" y1="11" x2="18" y2="17" />' +
      '<rect x="3" y="19" width="18" height="2" rx="1" />' +
      '</svg>',
    health:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .7-4.5 2-1.5-1.3-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />' +
      '<line x1="12" y1="8" x2="12" y2="14" />' +
      '<line x1="9" y1="11" x2="15" y2="11" />' +
      '</svg>',
    scales:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="12" y1="3" x2="12" y2="20" />' +
      '<line x1="5" y1="7" x2="19" y2="7" />' +
      '<path d="M5 7L2.5 13h5L5 7z" />' +
      '<path d="M19 7l-2.5 6h5L19 7z" />' +
      '<line x1="8" y1="20" x2="16" y2="20" />' +
      '</svg>',
    speaker:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />' +
      '<path d="M15.54 8.46a5 5 0 0 1 0 7.07" />' +
      '<path d="M19.07 4.93a10 10 0 0 1 0 14.14" />' +
      '</svg>',
    share:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="18" cy="5" r="3" />' +
      '<circle cx="6" cy="12" r="3" />' +
      '<circle cx="18" cy="19" r="3" />' +
      '<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />' +
      '<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />' +
      '</svg>',
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="8" />' +
      '<line x1="21" y1="21" x2="16.65" y2="16.65" />' +
      '</svg>',
    quiz:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" />' +
      '<path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />' +
      '<circle cx="12" cy="17" r="0.9" fill="currentColor" />' +
      '</svg>',
    award:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="8" r="6" />' +
      '<path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />' +
      '</svg>'
  };

  var CATEGORY_ICON_KEYS = {
    all: 'book',
    elder: 'shield',
    cyber: 'lock',
    property: 'property',
    banking: 'bank',
    health: 'health',
    consumer: 'scales'
  };

  function getIcon(name, className) {
    var svg = ICONS[name] || ICONS.shield;
    if (!className) return svg;
    return svg.replace('<svg ', '<svg class="' + className + '" ');
  }

  function getCategoryIcon(catId, className) {
    var key = CATEGORY_ICON_KEYS[catId] || 'scales';
    return getIcon(key, className);
  }

  globalScope.SilverSafeIcons = {
    getIcon: getIcon,
    getCategoryIcon: getCategoryIcon
  };
})(typeof window !== 'undefined' ? window : globalThis);
