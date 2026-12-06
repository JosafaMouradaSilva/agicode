require('dotenv').config();
const mongoose = require('mongoose');
const Service = require('../models/Service');
const catalogo = require('../models/catalogoInicial');

const anteriores = [
  ['landing-pages-alta-conversao', 'R$ 1.500 · até 1 semana', '<p>Landing page desenvolvida para apresentar sua oferta com clareza, adaptar-se a celulares e direcionar visitantes para a ação desejada.</p><p>Valor de referência: R$ 1.500. Prazo estimado: até uma semana, conforme o escopo.</p>'],
  ['crm-administrativo-controle-estoque', 'R$ 6.000 · 1 a 2 meses', '<p>Desenvolvimento de CRM administrativo com controle de estoque, adaptado às necessidades da empresa.</p><p>Valor de referência: R$ 6.000. Prazo estimado: de 1 a 2 meses, conforme o escopo.</p>'],
  ['loja-virtual-carrinho-pagamento-blog', 'R$ 3.000 · 30 dias', '<p>Loja virtual com carrinho, sistema de pagamento e blog para apresentar produtos e publicar conteúdo.</p><p>Valor de referência: R$ 3.000. Prazo estimado: 30 dias, conforme o escopo.</p>'],
  ['classificados-imoveis-blog', 'R$ 2.000 · 15 a 30 dias', '<p>Site de classificados para apresentar imóveis, com blog e recursos de administração de conteúdo.</p><p>Valor de referência: R$ 2.000. Prazo estimado: de 15 a 30 dias, conforme o escopo.</p>'],
  ['plataforma-classificados-anuncios', 'R$ 4.000 · 1 a 2 meses', '<p>Plataforma de classificados com contas de usuário e promoção de anúncios.</p><p>Valor de referência: R$ 4.000. Prazo estimado: de 1 a 2 meses, conforme o escopo.</p>'],
  ['jogo-web-javascript', 'R$ 2.000 · 30 dias', '<p>Criação de jogo para a web em JavaScript, com escopo definido de acordo com sua ideia.</p><p>Valor de referência: R$ 2.000. Prazo estimado: 30 dias, conforme o escopo.</p>'],
  ['jogo-web-login-pagamento', 'R$ 6.000 · 1 a 2 meses', '<p>Desenvolvimento de jogo web acompanhado de página com autenticação de usuários e sistema de pagamento.</p><p>Valor de referência: R$ 6.000. Prazo estimado: de 1 a 2 meses, conforme o escopo.</p>'],
  ['reforma-atualizacao-de-sites', 'A partir de R$ 2.000', '<p>Reforma de sites desatualizados para melhorar sua apresentação e adequá-los às necessidades atuais do negócio.</p><p>Investimento a partir de R$ 2.000. O valor final e o prazo são definidos após análise do trabalho necessário.</p>']
];

async function atualizar() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agicode_web');
    for (const [slug, priceTag, fullDescription] of anteriores) {
      const novo = catalogo.find(service => service.slug === slug);
      const result = await Service.updateOne(
        { slug, priceTag, fullDescription },
        { $set: { priceTag: novo.priceTag, fullDescription: novo.fullDescription } }
      );
      if (result.modifiedCount) {
        console.log(`${slug}: preço atualizado.`);
      } else {
        const current = await Service.findOne({ slug }).select('priceTag fullDescription').lean();
        if (current && current.priceTag === novo.priceTag && current.fullDescription === novo.fullDescription) {
          console.log(`${slug}: já atualizado.`);
        } else {
          console.log(`${slug}: não atualizado; serviço ausente ou personalizado. Revise no painel.`);
        }
      }
    }
    const result = await Service.updateOne(
      { slug: 'criacao-de-sites-institucionais', priceTag: 'A partir de R$ 1.800' },
      { $set: { priceTag: 'A partir de R$ 4.800' } }
    );
    console.log(`Site institucional: ${result.modifiedCount ? 'preço atualizado' : 'preço existente preservado'}.`);
  } catch (error) {
    console.error('Erro ao atualizar preços:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

atualizar();
