import mongoose from 'mongoose';

const connectMongoDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/groupservice';
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Message Schema
const messageSchema = new mongoose.Schema({
  groupId: { type: String, required: true, index: true },
  senderId: { type: String, required: true },
  content: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['TEXT', 'SYSTEM', 'FILE'], 
    default: 'TEXT' 
  },
  edited: { type: Boolean, default: false },
  fileMetadata: {
    fileName: String,
    fileSize: Number,
    mimeType: String,
    storageKey: String,
    thumbnailKey: String,
  },
  reactions: {
    type: Map,
    of: [String], // Array of user IDs
    default: new Map(),
  },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
});

// Compound index for efficient querying
messageSchema.index({ groupId: 1, createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);

export default connectMongoDB;
