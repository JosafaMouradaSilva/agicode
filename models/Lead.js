const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  whatsapp: { type: String, required: true },
  company: { type: String, default: '' },
  serviceInterest: { type: String, required: true },
  budgetRange: { type: String, default: 'A definir' },
  message: { type: String, required: true },
  status: {
    type: String,
    enum: ['Novo', 'Em Negociação', 'Fechado', 'Arquivado'],
    default: 'Novo'
  }
}, { timestamps: true });

module.exports = mongoose.model('Lead', leadSchema);
