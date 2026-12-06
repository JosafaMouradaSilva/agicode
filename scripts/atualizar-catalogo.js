require('dotenv').config();
const mongoose = require('mongoose');
const Service = require('../models/Service');
const Settings = require('../models/Settings');
const catalogo = require('../models/catalogoInicial');

const antigos = {
  heroTitle: 'Transformamos Ideias em Sistemas Web e Sites de Alta Conversão',
  heroSubtitle: 'Desenvolvimento sob medida, velocidade extrema e estrutura otimizada para posicionar sua empresa no topo do Google e gerar vendas todos os dias.',
  aboutTitle: 'Engenharia de Software Focada no Crescimento do Seu Negócio',
  aboutText: 'Na AGICODE Soluções Web, unimos arquitetura de sistemas robusta, design moderno e estratégias reais de SEO e conversão. Não entregamos apenas código: construímos ativos digitais preparados para escalar operações, automatizar processos e atrair clientes qualificados.',
  metaDescription: 'AGICODE Soluções Web - Criação de sites profissionais, sistemas web sob medida, ERP e estratégias de SEO para gerar resultados reais.'
};

async function atualizar() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agicode_web');
    let criados = 0;
    for (const service of catalogo) {
      const now = new Date();
      const result = await Service.updateOne(
        { slug: service.slug },
        { $setOnInsert: { ...service, createdAt: now, updatedAt: now } },
        { upsert: true, timestamps: false }
      );
      criados += result.upsertedCount;
    }

    const landing = catalogo.find(service => service.slug === 'landing-pages-alta-conversao');
    const result = await Service.updateOne({
      slug: landing.slug,
      title: 'Landing Pages para Tráfego Pago e Lançamentos',
      priceTag: 'A partir de R$ 1.200',
      shortDescription: 'Páginas focadas em uma única ação: transformar cliques de anúncios (Google Ads e Meta Ads) em leads qualificados.',
      fullDescription: '<p>Não desperdice verba de anúncios enviando clientes para páginas lentas ou confusas. Nossas Landing Pages são projetadas com gatilhos mentais, copywriting persuasivo, carregamento instantâneo e rastreamento completo de conversões.</p>',
      deliverables: [
        'Estrutura de copywriting orientada à conversão (CRO)',
        'Instalação de Pixel Meta, Google Analytics 4 e Google Tag Manager',
        'Velocidade de carregamento acima de 95 no PageSpeed',
        'Botões estratégicos de WhatsApp e formulário rápido'
      ],
      metaTitle: 'Criação de Landing Pages de Alta Conversão | AGICODE',
      metaDescription: 'Aumente o retorno dos seus anúncios com Landing Pages ultra rápidas e focadas em geração de leads.',
      order: 3
    }, { $set: landing });

    let textosAtualizados = 0;
    for (const [field, oldValue] of Object.entries(antigos)) {
      const update = await Settings.updateOne(
        { [field]: oldValue },
        { $set: { [field]: Settings.schema.path(field).defaultValue } }
      );
      textosAtualizados += update.modifiedCount;
    }
    console.log(`${criados} serviço(s) incluído(s); landing page padrão ${result.modifiedCount ? 'atualizada' : 'preservada'}; ${textosAtualizados} texto(s) padrão atualizado(s).`);
    console.log('Serviços existentes personalizados foram preservados; revise os valores no painel.');
  } catch (error) {
    console.error('Erro ao atualizar o catálogo:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

atualizar();
