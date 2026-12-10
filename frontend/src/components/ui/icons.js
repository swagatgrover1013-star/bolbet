/* SVG markup kept as text. The <Icon> component sizes and colours it. */

function svg(inner, filled) {
  return '<svg viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") +
         '" stroke="' + (filled ? "none" : "currentColor") +
         '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>";
}

export const ICONS = {
  masks:   svg('<path d="M3 6h8v7a4 4 0 0 1-8 0V6z"/><path d="M13 6h8v7a4 4 0 0 1-8 0V6z"/>'),
  ball:    svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>'),
  book:    svg('<path d="M4 4h11a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M18 7h2v13H6"/>'),
  heart:   svg('<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>'),
  dice:    svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>'),
  tv:      svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4"/>'),
  cross:   svg('<circle cx="12" cy="12" r="9"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  bolt:    svg('<polygon points="13 2 3 14 11 14 10 22 21 10 13 10"/>', true),
  cap:     svg('<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.5 3 6 3s6-1.5 6-3v-5"/>'),
  cup:     svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5H4a2 2 0 0 0 2 4M17 5h3a2 2 0 0 1-2 4"/>'),
  eye:     svg('<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>'),
  aim:     svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'),
  skull:   svg('<path d="M12 3a7 7 0 0 0-7 7c0 2.7 1.3 4.4 2.6 5.5V18a1 1 0 0 0 1 1h6.8a1 1 0 0 0 1-1v-2.5c1.3-1.1 2.6-2.8 2.6-5.5a7 7 0 0 0-7-7z"/><circle cx="9.3" cy="10.5" r="1.2" fill="currentColor"/><circle cx="14.7" cy="10.5" r="1.2" fill="currentColor"/>'),
  flame:   svg('<path d="M12 2c1 3-2 4-2 7a4 4 0 0 0 8 0c0-2-1-3-1-5 2 1 4 4 4 8a7 7 0 0 1-14 0c0-4 3-6 5-10z"/>', true),
  star:    svg('<path d="M12 2l1.6 5.4L19 9l-5.4 1.6L12 16l-1.6-5.4L5 9l5.4-1.6z"/>', true),
  chat:    svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  code:    svg('<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/>'),
  chevron: svg('<polyline points="6 9 12 15 18 9"/>'),
  check:   svg('<polyline points="5 12 10 17 19 7"/>'),
  edit:    svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  trash:   svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  search:  svg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>'),
  external:svg('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'),
  share:   svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
  layers:  svg('<polygon points="12 2 22 7 12 12 2 7"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>'),
  database:svg('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>')
};
