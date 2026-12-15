// Escape helper for the network chart master (src/net-chart.mjs = _network/blocks/chart.mjs) and src/chart.mjs.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
