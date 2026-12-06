const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  shortDescription: { type: String, required: true },
  fullDescription: { type: String, required: true },
  deliverables: [{ type: String }],
  priceTag: { type: String, default: 'Sob Consulta' },
  coverImage: { type: String, default: '' },
  galleryImages: [{ type: String }],
  iconSvg: { type: String, default: 'code' },
  metaTitle: { type: String },
  metaDescription: { type: String },
  featured: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);
