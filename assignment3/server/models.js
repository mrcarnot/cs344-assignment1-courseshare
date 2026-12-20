import mongoose from 'mongoose';

export const TYPES = ['Notes', 'Slides', 'Past paper', 'Link'];
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  bookmarks: [{ type: Schema.Types.ObjectId, ref: 'Material' }],
});

const materialSchema = new Schema({
  title: { type: String, required: [true, 'Title is required.'], trim: true,
           minlength: [5, 'Title must be at least 5 characters.'], maxlength: [80, 'Title can be at most 80 characters.'] },
  titleKey: { type: String },   // lower-case title, for the duplicate check
  course: { type: String, required: [true, 'Course code is required.'],
            match: [/^[A-Z]{2,4}[0-9]{3}$/, 'Course code must be 2 to 4 letters and 3 digits, e.g. CS344.'] },
  type: { type: String, required: [true, 'Type is required.'], enum: { values: TYPES, message: 'Choose a type from the list.' } },
  week: { type: Number, default: null, min: [1, 'Week must be from 1 to 16.'], max: [16, 'Week must be from 1 to 16.'],
          validate: { validator: v => v === null || Number.isInteger(v), message: 'Week must be a whole number.' } },
  url: { type: String, required: [true, 'Link is required.'], trim: true, maxlength: 500,
         validate: { validator: v => /^https?:\/\//i.test(v) && URL.canParse(v), message: 'Enter a full http:// or https:// link.' } },
  author: { type: String, required: true },
  desc: { type: String, default: '', trim: true, maxlength: [200, 'Description can be at most 200 characters.'] },
  baseHelpful: { type: Number, default: 0 },
  helpfulBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  created: { type: String, default: () => new Date().toLocaleDateString('en-CA') },
});
materialSchema.pre('validate', function () { this.titleKey = this.title?.toLowerCase(); });
materialSchema.index({ course: 1, titleKey: 1 }, { unique: true });

export const User = model('User', userSchema);
export const Material = model('Material', materialSchema);
