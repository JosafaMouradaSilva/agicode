const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  companyName: { type: String, default: 'AGICODE' },
  tagline: { type: String, default: 'SOLUÇÕES WEB' },
  logoPath: { type: String, default: '/img/agicode-logo-png.png' },
  email: { type: String, default: 'contato@agicode.com.br' },
  phone: { type: String, default: '(21) 99999-9999' },
  whatsappNumber: { type: String, default: '5521999999999' },
  address: { type: String, default: 'Rio de Janeiro, RJ - Atendimento em todo o Brasil' },
  heroTitle: { type: String, default: 'Sites e sistemas sob medida para o seu negócio' },
  heroSubtitle: { type: String, default: 'Do primeiro contato à entrega: desenvolvimento web, lojas virtuais e sistemas com design profissional e foco nos objetivos da sua empresa.' },
  aboutTitle: { type: String, default: 'Tecnologia com atenção ao seu negócio' },
  aboutText: { type: String, default: 'Na AGICODE, cada projeto começa com uma conversa sobre suas necessidades. Unimos desenvolvimento, design e estrutura de SEO para criar soluções digitais sob medida.' },
  instagramUrl: { type: String, default: '#' },
  linkedinUrl: { type: String, default: '#' },
  githubUrl: { type: String, default: '#' },
  metaDescription: { type: String, default: 'Criação de sites, lojas virtuais, landing pages e sistemas web sob medida no Rio de Janeiro. Solicite uma proposta à AGICODE.' }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
