const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const vm = require('node:vm');
const ejs = require('ejs');

const tabs = ['leads', 'blog', 'services', 'settings'];
const settings = {
  companyName: 'Teste', tagline: '', logoPath: '', email: '', phone: '',
  whatsappNumber: '', address: '', heroTitle: '', heroSubtitle: '',
  aboutTitle: '', aboutText: '', metaDescription: '', instagramUrl: '',
  linkedinUrl: '', githubUrl: ''
};

test('painel exibe a aba solicitada e permite alternar entre abas', async () => {
  const file = path.join(__dirname, '..', 'views', 'admin', 'dashboard.ejs');
  let html;
  for (const tab of tabs) {
    html = await ejs.renderFile(file, {
      settings, leads: [], posts: [], services: [], tab, msg: '',
      siteUrl: 'http://localhost:3000', currentPath: '/admin', isAdmin: true
    });
    for (const name of tabs) {
      assert.match(html, new RegExp(`id="tab-${name}" class="tab-panel ${name === tab ? 'active' : ''}"`));
    }
  }

  function element(active) {
    const classes = new Set(active ? ['active'] : []);
    return { classList: {
      add: value => classes.add(value),
      remove: value => classes.delete(value),
      contains: value => classes.has(value)
    } };
  }
  const panels = Object.fromEntries(tabs.map(name => [name, element(name === 'settings')]));
  const buttons = tabs.map(name => element(name === 'settings'));
  const document = {
    querySelectorAll: selector => selector === '.tab-panel' ? Object.values(panels) : buttons,
    getElementById: id => panels[id.replace('tab-', '')]
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const sandbox = { document };
  vm.runInNewContext(script, sandbox);
  tabs.forEach((name, index) => {
    sandbox.showTab(name, buttons[index]);
    tabs.forEach((other, otherIndex) => {
      assert.equal(panels[other].classList.contains('active'), other === name);
      assert.equal(buttons[otherIndex].classList.contains('active'), other === name);
    });
  });
});
