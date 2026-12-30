const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('./helpers/app');

const html = fs.readFileSync(path.join(__dirname, '..', 'legacy-dashboard.html'), 'utf8');

test('legacy actions use native buttons and point at existing details, values or chart metrics', () => {
  assert.doesNotMatch(html, /<(?:div|span)\b[^>]*\bonclick\s*=/i);
  const buttons = [...html.matchAll(/<button\b[^>]*>/gi)].map(match => match[0]);
  const actions = buttons.filter(tag => /class="(?:pill|dd-item|theme-btn|sky-toggle|ov-st|metric-action)"/.test(tag));
  assert.equal(actions.length, 24);
  for (const tag of actions) {
    assert.match(tag, /type="button"/);
    if (/class="(?:pill|sky-toggle)"/.test(tag)) {
      assert.match(tag, /aria-expanded="false"/);
      assert.match(tag, /aria-controls="/);
    } else if (tag.includes('metric-action')) {
      const [, metric] = tag.match(/openExplorerWith\('([^']+)'\)/);
      assert.ok(html.includes(`<option value="${metric}">`), metric);
      assert.match(tag, /aria-label="[^"]+"/);
      assert.match(tag, /aria-describedby="/);
    } else {
      assert.match(tag, /aria-pressed="(?:true|false)"/);
    }
    for (const [, ids] of tag.matchAll(/aria-(?:controls|labelledby|describedby)="([^"]+)"/g)) {
      for (const id of ids.split(' ')) assert.ok(html.includes(`id="${id}"`), id);
    }
  }
});

test('theme changes update the pressed state even when local storage is unavailable', () => {
  const page = app({ storageFailure: true });
  page.run(`
    globalThis.choices = ['darkblue', 'dark', 'light'].map(theme => ({
      dataset: {theme}, classList: {toggle() {}},
      setAttribute(key, value) { this[key] = value; }
    }));
    document.querySelectorAll = selector => selector === '.theme-btn' ? choices : [];
  `);
  for (const theme of ['light', 'dark', 'darkblue']) {
    page.run(`setTheme('${theme}')`);
    assert.equal(page.run(`choices.filter(c => c['aria-pressed'] === 'true').map(c => c.dataset.theme).join()`), theme);
    assert.equal(page.run(`preferences.getItem("meteoTheme")`), theme);
  }
});
