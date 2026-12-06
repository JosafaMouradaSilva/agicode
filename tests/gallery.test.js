const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');

test('galeria renderiza imagens existentes e controles somente quando necessário', async () => {
  const file = path.join(__dirname, '..', 'views', 'partials', 'gallery.ejs');
  const render = images => ejs.renderFile(file, {
    title: 'Teste',
    coverImage: images[0] || '',
    galleryImages: images.slice(1)
  });
  assert.doesNotMatch(await render([]), /data-gallery-slide/);
  const single = await render(['/uploads/principal.png']);
  assert.match(single, /data-gallery-slide/);
  assert.doesNotMatch(single, /data-gallery-next/);
  const multiple = await render(['/uploads/principal.png', '/uploads/adicional.png']);
  assert.equal((multiple.match(/data-gallery-slide/g) || []).length, 2);
  assert.match(multiple, /data-gallery-next/);
});

test('artigos e serviços preservam, acrescentam e removem imagens', async t => {
  const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
  const created = new Set();
  const originalWriteStream = fs.createWriteStream;
  fs.createWriteStream = function(filename, ...args) {
    if (path.dirname(filename) === uploadDir) created.add(filename);
    return originalWriteStream.call(this, filename, ...args);
  };
  t.after(async () => {
    fs.createWriteStream = originalWriteStream;
    for (const filename of created) {
      try {
        await fs.promises.unlink(filename);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
  });

  process.env.ADMIN_USER = 'gallery-test-user';
  process.env.ADMIN_PASS = 'gallery-test-pass';
  process.env.SESSION_SECRET = 'gallery-test-secret';
  const expressPath = require.resolve('express');
  const express = require(expressPath);
  let app;
  function captureExpress() {
    app = express();
    return app;
  }
  Object.assign(captureExpress, express);
  require.cache[expressPath].exports = captureExpress;

  const mongoose = require('mongoose');
  mongoose.connect = () => new Promise(() => {});
  const Settings = require('../models/Settings');
  Settings.findOne = async () => ({ companyName: 'Teste', tagline: '', logoPath: '', metaDescription: '' });
  const Post = require('../models/Post');
  const Service = require('../models/Service');
  const stores = new Map([[Post, new Map()], [Service, new Map()]]);
  for (const model of [Post, Service]) {
    model.findOne = async () => null;
    model.findById = async id => stores.get(model).get(String(id)) || null;
    model.prototype.save = async function() {
      await this.validate();
      stores.get(model).set(String(this._id), this);
      return this;
    };
  }
  require('../server');

  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const login = await fetch(baseUrl + '/admin/login', {
    method: 'POST',
    body: new URLSearchParams({ username: process.env.ADMIN_USER, password: process.env.ADMIN_PASS }),
    redirect: 'manual'
  });
  assert.equal(login.status, 302);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZt0AAAAASUVORK5CYII=', 'base64');

  function formFor(kind, id, files, removed) {
    const form = new FormData();
    const fields = kind === 'posts'
      ? { title: 'Artigo', excerpt: 'Resumo', content: '<p>Texto</p>', published: 'on' }
      : { title: 'Serviço', shortDescription: 'Resumo', fullDescription: '<p>Texto</p>', order: '1' };
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    if (id) form.append('id', id);
    for (const [field, name] of files) form.append(field, new Blob([png], { type: 'image/png' }), name);
    for (const [field, value] of removed) form.append(field, value);
    return form;
  }

  for (const [kind, model] of [['posts', Post], ['services', Service]]) {
    const send = form => fetch(baseUrl + '/admin/' + kind, {
      method: 'POST', headers: { cookie }, body: form, redirect: 'manual'
    });
    let response = await send(formFor(kind, '', [
      ['coverImage', 'principal.png'], ['galleryImages', 'uma.png'], ['galleryImages', 'duas.png']
    ], []));
    assert.equal(response.status, 302);
    const item = [...stores.get(model).values()][0];
    assert.ok(item.coverImage);
    assert.equal(item.galleryImages.length, 2);
    const cover = item.coverImage;
    const previous = [...item.galleryImages];

    response = await send(formFor(kind, String(item._id), [['galleryImages', 'nova.png']], [
      ['removeGalleryImages', previous[0]]
    ]));
    assert.equal(response.status, 302);
    assert.equal(item.coverImage, cover);
    assert.equal(item.galleryImages.length, 2);
    assert.equal(item.galleryImages[0], previous[1]);

    response = await send(formFor(kind, String(item._id), [], [
      ['removeCoverImage', 'on'], ...item.galleryImages.map(image => ['removeGalleryImages', image])
    ]));
    assert.equal(response.status, 302);
    assert.equal(item.coverImage, '');
    assert.equal(item.galleryImages.length, 0);
  }
});
