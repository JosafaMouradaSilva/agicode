require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const slugify = require('slugify');

const Settings = require('./models/Settings');
const Service = require('./models/Service');
const Post = require('./models/Post');
const Lead = require('./models/Lead');
const catalogoInicial = require('./models/catalogoInicial');

const app = express();
const isVercel = Boolean(process.env.VERCEL);

const uploadDir = path.join(__dirname, 'public', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (isVercel) {
      const error = new Error('O envio de imagens requer armazenamento persistente configurado na Vercel.');
      error.status = 503;
      return cb(error);
    }
    fs.mkdir(uploadDir, { recursive: true }, error => cb(error, uploadDir));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });
const uploadContentImages = upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'galleryImages' }
]);

function updateContentImages(item, req) {
  const files = req.files || {};
  const cover = files.coverImage && files.coverImage[0];
  if (cover) {
    item.coverImage = '/uploads/' + cover.filename;
  } else if (req.body.removeCoverImage === 'on') {
    item.coverImage = '';
  }

  const removed = req.body.removeGalleryImages
    ? [].concat(req.body.removeGalleryImages)
    : [];
  const existing = item.galleryImages || [];
  if (removed.some(image => !existing.includes(image))) {
    const error = new Error('Uma imagem selecionada não pertence a este conteúdo.');
    error.status = 400;
    throw error;
  }
  item.galleryImages = existing.filter(image => !removed.includes(image));
  item.galleryImages.push(...(files.galleryImages || []).map(file => '/uploads/' + file.filename));
}

async function removeNewUploads(files) {
  for (const file of Object.values(files || {}).flat()) {
    try {
      await fs.promises.unlink(file.path);
    } catch (error) {
      console.error('Erro ao remover upload não salvo:', error);
    }
  }
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

if (isVercel) {
  for (const name of ['MONGO_URI', 'SESSION_SECRET', 'ADMIN_USER', 'ADMIN_PASS']) {
    if (!process.env[name]) {
      throw new Error(`Variável de ambiente obrigatória na Vercel: ${name}`);
    }
  }
}

app.use(session({
  secret: process.env.SESSION_SECRET || 'agicode_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 12 }
}));

let databaseReady;
function initializeDatabase() {
  if (!databaseReady) {
    databaseReady = mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agicode_web')
      .then(async () => {
        await seedInitialData();
        console.log('MongoDB conectado e dados iniciais verificados.');
      })
      .catch(error => {
        databaseReady = undefined;
        throw error;
      });
  }
  return databaseReady;
}

if (isVercel) {
  app.use((req, res, next) => {
    initializeDatabase().then(() => next()).catch(error => {
      console.error('Erro ao iniciar o banco de dados:', error);
      res.status(503).send('Não foi possível conectar ao banco de dados.');
    });
  });
}

app.use(async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.locals.settings = settings;
    res.locals.currentPath = req.path;
    res.locals.siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.locals.isAdmin = !!req.session.isAdmin;
    next();
  } catch (err) {
    next(err);
  }
});

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.redirect('/admin/login');
}

async function seedInitialData() {
  const serviceCount = await Service.countDocuments();
  if (serviceCount === 0) {
    await Service.insertMany([
      {
        title: 'Criação de Sites Institucionais de Alta Conversão',
        slug: 'criacao-de-sites-institucionais',
        shortDescription: 'Sites rápidos, responsivos e estruturados com SEO técnico para atrair clientes no Google e transmitir autoridade imediata.',
        fullDescription: '<p>Seu site é o principal vendedor digital da sua empresa. Desenvolvemos páginas sob medida com carregamento ultra rápido, design exclusivo alinhado à sua marca e estrutura preparada para converter visitantes em contatos comerciais no WhatsApp e e-mail.</p><p>Diferente de templates prontos e lentos, entregamos código limpo, otimizado para Core Web Vitals e totalmente administrável.</p>',
        deliverables: [
          'Design exclusivo e 100% responsivo (Celular, Tablet e Desktop)',
          'Otimização SEO On-Page e estrutura Schema.org para Google',
          'Integração direta com WhatsApp e formulários de captura de leads',
          'Painel administrativo fácil para editar textos, imagens e blog',
          'Configuração de certificado SSL (HTTPS) e performance máxima'
        ],
        priceTag: 'A partir de R$ 4.800',
        metaTitle: 'Criação de Sites Profissionais e Rápidos | AGICODE Soluções Web',
        metaDescription: 'Desenvolvimento de sites institucionais modernos, responsivos e otimizados para o Google. Solicite um orçamento com a AGICODE.',
        order: 1
      },
      {
        title: 'Sistemas Web Sob Medida & ERPs',
        slug: 'sistemas-web-sob-medida-erp',
        shortDescription: 'Automatize processos internos, controle financeiro, estoque, RH e vendas com plataformas web seguras e escaláveis.',
        fullDescription: '<p>Planilhas manuais e sistemas engessados travam o crescimento da sua operação. Construímos sistemas web personalizados (Node.js, React, MongoDB) adaptados exatamente à regra de negócio da sua empresa.</p><p>Tenha controle total em tempo real, relatórios gerenciais, permissões por nível de usuário e integração via APIs.</p>',
        deliverables: [
          'Levantamento completo de requisitos e arquitetura do banco de dados',
          'Painéis gerenciais (Dashboards) com indicadores em tempo real',
          'Controle de acesso por perfil (Administrador, Operador, Cliente)',
          'Integração com APIs externas (WhatsApp, Gateways de Pagamento, Notas)',
          'Suporte técnico e evolução contínua da plataforma'
        ],
        priceTag: 'Sob Consulta',
        metaTitle: 'Desenvolvimento de Sistemas Web e ERP Sob Medida | AGICODE',
        metaDescription: 'Criamos sistemas web personalizados, ERPs e plataformas SaaS para automatizar a gestão da sua empresa.',
        order: 2
      },
      ...catalogoInicial
    ]);
  }

  const postCount = await Post.countDocuments();
  if (postCount === 0) {
    await Post.create({
      title: 'Por que um Site Rápido e Otimizado para SEO Faz Sua Empresa Vender Mais Todos os Dias',
      slug: 'por-que-um-site-rapido-e-otimizado-faz-sua-empresa-vender-mais',
      category: 'Estratégia & SEO',
      excerpt: 'Descubra como a velocidade de carregamento e a estrutura técnica do seu site impactam diretamente o posicionamento no Google e o fechamento de novos clientes.',
      content: '<p>Ter apenas um perfil em redes sociais não garante segurança nem previsibilidade de vendas para uma empresa. Quando um cliente realmente precisa contratar um serviço, o primeiro lugar onde ele pesquisa é no <strong>Google</strong>.</p><h2>1. O Impacto da Velocidade na Conversão</h2><p>Estudos mostram que mais de 50% dos usuários abandonam um site que demora mais de 3 segundos para abrir no celular. Além disso, o próprio algoritmo do Google penaliza páginas lentas nos resultados de busca.</p><h2>2. SEO Técnico: A Base do Posicionamento Orgânico</h2><p>Não basta escrever bons textos; o código do site precisa conversar com os robôs de busca através de tags semânticas, URLs amigáveis, Sitemap XML atualizado e dados estruturados (Schema.org).</p><h2>3. Autoridade e Captura de Leads</h2><p>Um site profissional funciona 24 horas por dia apresentando seus diferenciais, respondendo dúvidas e direcionando o visitante para o seu WhatsApp comercial com total credibilidade.</p>',
      tags: ['SEO', 'Criação de Sites', 'Marketing Digital', 'Performance Web'],
      metaTitle: 'Por que um Site Rápido e Otimizado Faz Sua Empresa Vender Mais | AGICODE',
      metaDescription: 'Entenda como velocidade, SEO técnico e design estratégico transformam o site da sua empresa em um canal previsível de vendas.',
      readTime: 4,
      published: true
    });
  }
}

// Rotas SEO
app.get('/robots.txt', (req, res) => {
  const siteUrl = res.locals.siteUrl;
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml`);
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const siteUrl = res.locals.siteUrl;
    const services = await Service.find().select('slug updatedAt');
    const posts = await Post.find({ published: true }).select('slug updatedAt');

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    const staticPages = ['', '/sobre', '/servicos', '/blog', '/contato'];
    staticPages.forEach(page => {
      xml += `  <url>\n    <loc>${siteUrl}${page}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${page === '' ? '1.0' : '0.8'}</priority>\n  </url>\n`;
    });

    services.forEach(s => {
      xml += `  <url>\n    <loc>${siteUrl}/servicos/${s.slug}</loc>\n    <lastmod>${s.updatedAt.toISOString()}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>\n`;
    });

    posts.forEach(p => {
      xml += `  <url>\n    <loc>${siteUrl}/blog/${p.slug}</loc>\n    <lastmod>${p.updatedAt.toISOString()}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
    });

    xml += `</urlset>`;
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    res.status(500).send('Erro ao gerar sitemap');
  }
});

// Rotas Públicas
app.get('/', async (req, res) => {
  const services = await Service.find().sort({ order: 1, createdAt: -1 }).limit(6);
  const posts = await Post.find({ published: true }).sort({ createdAt: -1 }).limit(3);
  res.render('index', {
    pageTitle: `${res.locals.settings.companyName} | ${res.locals.settings.tagline} - Sites e Sistemas Sob Medida`,
    pageDescription: res.locals.settings.metaDescription,
    services,
    posts
  });
});

app.get('/sobre', async (req, res) => {
  const services = await Service.find().sort({ order: 1 });
  res.render('sobre', {
    pageTitle: `Sobre Nós | ${res.locals.settings.companyName} ${res.locals.settings.tagline}`,
    pageDescription: 'Conheça a AGICODE Soluções Web: engenharia de software, performance e estratégias digitais para escalar empresas.',
    services
  });
});

app.get('/servicos', async (req, res) => {
  const services = await Service.find().sort({ order: 1, createdAt: -1 });
  res.render('servicos', {
    pageTitle: `Nossos Serviços | ${res.locals.settings.companyName} ${res.locals.settings.tagline}`,
    pageDescription: 'Criação de sites institucionais, sistemas web sob medida, ERPs, landing pages e otimização SEO.',
    services
  });
});

app.get('/servicos/:slug', async (req, res) => {
  const service = await Service.findOne({ slug: req.params.slug });
  if (!service) return res.status(404).redirect('/servicos');
  const otherServices = await Service.find({ _id: { $ne: service._id } }).limit(3);
  res.render('servico-detalhe', {
    pageTitle: service.metaTitle || `${service.title} | ${res.locals.settings.companyName}`,
    pageDescription: service.metaDescription || service.shortDescription,
    service,
    otherServices
  });
});

app.get('/blog', async (req, res) => {
  const { q, categoria } = req.query;
  const filter = { published: true };
  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { excerpt: { $regex: q, $options: 'i' } },
      { tags: { $regex: q, $options: 'i' } }
    ];
  }
  if (categoria) {
    filter.category = categoria;
  }
  const posts = await Post.find(filter).sort({ createdAt: -1 });
  const categories = await Post.distinct('category', { published: true });
  res.render('blog', {
    pageTitle: `Blog & Conteúdos Estratégicos | ${res.locals.settings.companyName}`,
    pageDescription: 'Artigos sobre desenvolvimento web, SEO, sistemas sob medida e marketing digital para empresas.',
    posts,
    categories,
    searchQuery: q || '',
    selectedCategory: categoria || ''
  });
});

app.get('/blog/:slug', async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug, published: true });
  if (!post) return res.status(404).redirect('/blog');

  await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }, { timestamps: false });
  post.views += 1;

  const relatedPosts = await Post.find({ _id: { $ne: post._id }, published: true }).limit(3);
  res.render('post-detalhe', {
    pageTitle: post.metaTitle || `${post.title} | Blog ${res.locals.settings.companyName}`,
    pageDescription: post.metaDescription || post.excerpt,
    post,
    relatedPosts
  });
});

app.get('/contato', async (req, res) => {
  const services = await Service.find().sort({ order: 1 });
  res.render('contato', {
    pageTitle: `Solicitar Orçamento | ${res.locals.settings.companyName}`,
    pageDescription: 'Entre em contato com a AGICODE Soluções Web e solicite uma proposta personalizada para o seu site ou sistema.',
    services,
    selectedService: req.query.servico || '',
    success: req.query.enviado === '1'
  });
});

app.post('/contato', async (req, res) => {
  try {
    const { name, email, whatsapp, company, serviceInterest, budgetRange, message } = req.body;
    await Lead.create({
      name,
      email,
      whatsapp,
      company,
      serviceInterest,
      budgetRange,
      message
    });
    res.redirect('/contato?enviado=1');
  } catch (err) {
    res.status(500).send('Erro ao enviar solicitação.');
  }
});

// Rotas Admin
app.get('/admin/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.render('admin/login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  const validUser = process.env.ADMIN_USER || 'admin';
  const validPass = process.env.ADMIN_PASS || 'Agicode@2026';

  if (username === validUser && password === validPass) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  return res.render('admin/login', { error: 'Usuário ou senha inválidos.' });
});

app.get('/admin/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

app.get('/admin', requireAdmin, async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 });
  const services = await Service.find().sort({ order: 1, createdAt: -1 });
  const leads = await Lead.find().sort({ createdAt: -1 });
  res.render('admin/dashboard', {
    posts,
    services,
    leads,
    tab: req.query.tab || 'leads',
    msg: req.query.msg || ''
  });
});

app.post('/admin/settings', requireAdmin, upload.single('logoFile'), async (req, res) => {
  try {
    const settings = await Settings.findOne();
    const {
      email, phone, whatsappNumber, address,
      heroTitle, heroSubtitle, aboutTitle, aboutText,
      instagramUrl, linkedinUrl, githubUrl, metaDescription
    } = req.body;

    settings.email = email;
    settings.phone = phone;
    settings.whatsappNumber = whatsappNumber.replace(/\D/g, '');
    settings.address = address;
    settings.heroTitle = heroTitle;
    settings.heroSubtitle = heroSubtitle;
    settings.aboutTitle = aboutTitle;
    settings.aboutText = aboutText;
    settings.instagramUrl = instagramUrl;
    settings.linkedinUrl = linkedinUrl;
    settings.githubUrl = githubUrl;
    settings.metaDescription = metaDescription;

    if (req.file) {
      settings.logoPath = '/uploads/' + req.file.filename;
    }

    await settings.save();
    res.redirect('/admin?tab=settings&msg=Configurações atualizadas com sucesso!');
  } catch (err) {
    res.status(500).send('Erro ao salvar configurações.');
  }
});

app.post('/admin/posts', requireAdmin, uploadContentImages, async (req, res) => {
  let saved = false;
  try {
    const { id, title, category, excerpt, content, tags, metaTitle, metaDescription, published } = req.body;
    const baseSlug = slugify(title, { lower: true, strict: true });
    const wordCount = content.replace(/<[^>]*>/g, '').split(/\s+/).length;
    const readTime = Math.max(1, Math.ceil(wordCount / 200));
    const tagList = tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [];

    if (id) {
      const post = await Post.findById(id);
      if (!post) {
        const error = new Error('Artigo não encontrado.');
        error.status = 404;
        throw error;
      }
      post.title = title;
      post.category = category;
      post.excerpt = excerpt;
      post.content = content;
      post.tags = tagList;
      post.metaTitle = metaTitle || `${title} | AGICODE`;
      post.metaDescription = metaDescription || excerpt;
      post.readTime = readTime;
      post.published = published === 'on';
      updateContentImages(post, req);
      await post.save();
    } else {
      let slug = baseSlug;
      const exists = await Post.findOne({ slug });
      if (exists) slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

      const post = new Post({
        title,
        slug,
        category,
        excerpt,
        content,
        tags: tagList,
        metaTitle: metaTitle || `${title} | AGICODE`,
        metaDescription: metaDescription || excerpt,
        readTime,
        published: published === 'on'
      });
      updateContentImages(post, req);
      await post.save();
    }
    saved = true;
    res.redirect('/admin?tab=blog&msg=Artigo salvo com sucesso!');
  } catch (err) {
    if (!saved) await removeNewUploads(req.files);
    console.error('Erro ao salvar artigo:', err);
    res.status(err.status || 500).send('Erro ao salvar artigo: ' + err.message);
  }
});

app.post('/admin/posts/delete/:id', requireAdmin, async (req, res) => {
  await Post.findByIdAndDelete(req.params.id);
  res.redirect('/admin?tab=blog&msg=Artigo removido.');
});

app.post('/admin/services', requireAdmin, uploadContentImages, async (req, res) => {
  let saved = false;
  try {
    const { id, title, shortDescription, fullDescription, deliverables, priceTag, metaTitle, metaDescription, order } = req.body;
    const baseSlug = slugify(title, { lower: true, strict: true });
    const delivList = deliverables ? deliverables.split('\n').map(d => d.trim()).filter(Boolean) : [];

    if (id) {
      const service = await Service.findById(id);
      if (!service) {
        const error = new Error('Serviço não encontrado.');
        error.status = 404;
        throw error;
      }
      service.title = title;
      service.shortDescription = shortDescription;
      service.fullDescription = fullDescription;
      service.deliverables = delivList;
      service.priceTag = priceTag;
      service.metaTitle = metaTitle || `${title} | AGICODE`;
      service.metaDescription = metaDescription || shortDescription;
      service.order = Number(order) || 0;
      updateContentImages(service, req);
      await service.save();
    } else {
      let slug = baseSlug;
      const exists = await Service.findOne({ slug });
      if (exists) slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

      const service = new Service({
        title,
        slug,
        shortDescription,
        fullDescription,
        deliverables: delivList,
        priceTag,
        metaTitle: metaTitle || `${title} | AGICODE`,
        metaDescription: metaDescription || shortDescription,
        order: Number(order) || 0
      });
      updateContentImages(service, req);
      await service.save();
    }
    saved = true;
    res.redirect('/admin?tab=services&msg=Serviço salvo com sucesso!');
  } catch (err) {
    if (!saved) await removeNewUploads(req.files);
    console.error('Erro ao salvar serviço:', err);
    res.status(err.status || 500).send('Erro ao salvar serviço: ' + err.message);
  }
});

app.post('/admin/services/delete/:id', requireAdmin, async (req, res) => {
  await Service.findByIdAndDelete(req.params.id);
  res.redirect('/admin?tab=services&msg=Serviço removido.');
});

app.post('/admin/leads/:id/status', requireAdmin, async (req, res) => {
  await Lead.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.redirect('/admin?tab=leads&msg=Status do orçamento atualizado.');
});

app.post('/admin/leads/delete/:id', requireAdmin, async (req, res) => {
  await Lead.findByIdAndDelete(req.params.id);
  res.redirect('/admin?tab=leads&msg=Lead removido.');
});

app.use((err, req, res, next) => {
  console.error('Erro na aplicação:', err);
  res.status(err.status || 500).send(err.status === 503 ? err.message : 'Erro interno do servidor.');
});

module.exports = app;

if (require.main === module && !isVercel) {
  const PORT = process.env.PORT || 3000;
  initializeDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`🚀 Servidor AGICODE rodando em http://localhost:${PORT}`);
        console.log(`🔐 Painel Admin em http://localhost:${PORT}/admin`);
      });
    })
    .catch(err => {
      console.error('❌ Erro ao conectar no MongoDB:', err);
      process.exitCode = 1;
    });
}
