const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

test('na Vercel o aplicativo inicia sem gravar no projeto e tenta novamente após falha do banco', async t => {
  process.env.VERCEL = '1';
  process.env.MONGO_URI = 'mongodb://example.invalid/test';
  process.env.SESSION_SECRET = 'test-secret';
  process.env.ADMIN_USER = 'test-admin';
  process.env.ADMIN_PASS = 'test-password';

  const mongoose = require('mongoose');
  let connectionAttempts = 0;
  mongoose.connect = async () => {
    connectionAttempts++;
    if (connectionAttempts === 1) throw new Error('Banco indisponível');
  };
  const Service = require('../models/Service');
  const Post = require('../models/Post');
  const Settings = require('../models/Settings');
  Service.countDocuments = async () => 1;
  Post.countDocuments = async () => 1;
  Service.find = Post.find = () => ({ sort: () => ({ limit: async () => [] }) });
  Settings.findOne = async () => new Settings();

  const originalMkdirSync = fs.mkdirSync;
  const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
  fs.mkdirSync = function(directory, ...args) {
    if (directory === uploadDir) throw new Error('Sistema de arquivos somente para leitura');
    return originalMkdirSync.call(this, directory, ...args);
  };
  let app;
  try {
    app = require('../server');
  } finally {
    fs.mkdirSync = originalMkdirSync;
  }

  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const url = `http://127.0.0.1:${server.address().port}`;

  assert.equal((await fetch(url + '/robots.txt')).status, 503);
  const responses = await Promise.all([fetch(url + '/robots.txt'), fetch(url + '/robots.txt')]);
  assert.deepEqual(responses.map(response => response.status), [200, 200]);
  assert.equal(connectionAttempts, 2);
  const homepage = await fetch(url + '/');
  assert.equal(homepage.status, 200);
  assert.match(await homepage.text(), /Sites e sistemas sob medida/);

  const login = await fetch(url + '/admin/login', {
    method: 'POST',
    body: new URLSearchParams({ username: process.env.ADMIN_USER, password: process.env.ADMIN_PASS }),
    redirect: 'manual'
  });
  assert.equal(login.status, 302);
  const form = new FormData();
  form.append('logoFile', new Blob(['image'], { type: 'image/png' }), 'logo.png');
  const upload = await fetch(url + '/admin/settings', {
    method: 'POST',
    headers: { cookie: login.headers.get('set-cookie').split(';')[0] },
    body: form
  });
  assert.equal(upload.status, 503);
  assert.match(await upload.text(), /armazenamento persistente/);
});
