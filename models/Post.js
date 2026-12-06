const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  category: { type: String, default: 'Desenvolvimento Web' },
  excerpt: { type: String, required: true },
  content: { type: String, required: true },
  coverImage: { type: String, default: '' },
  galleryImages: [{ type: String }],
  tags: [{ type: String }],
  metaTitle: { type: String },
  metaDescription: { type: String },
  readTime: { type: Number, default: 4 },
  views: { type: Number, default: 0 },
  published: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
