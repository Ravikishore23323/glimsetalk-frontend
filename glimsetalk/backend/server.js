const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp'); // Keep this for thumbnails

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Create uploads and thumbnails directories
const uploadsDir = path.join(__dirname, 'uploads');
const thumbnailsDir = path.join(__dirname, 'uploads', 'thumbnails');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(thumbnailsDir)) {
  fs.mkdirSync(thumbnailsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Enhanced multer configuration for images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB limit for images
  },
  fileFilter: (req, file, cb) => {
    if (req.route.path === '/api/upload/image') {
      // Strict image validation for image endpoint
      const imageTypes = /jpeg|jpg|png|gif|webp|bmp/;
      const extname = imageTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = imageTypes.test(file.mimetype);
      
      if (mimetype && extname) {
        return cb(null, true);
      } else {
        cb(new Error('Only image files are allowed for image upload'));
      }
    } else {
      // General file validation
      const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|mp4|mp3|wav|zip|webp|bmp/;
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);
      
      if (mimetype && extname) {
        return cb(null, true);
      } else {
        cb(new Error('File type not supported'));
      }
    }
  }
});

// Generate image thumbnail (keep this working feature)
const generateThumbnail = async (imagePath, filename) => {
  try {
    const thumbnailPath = path.join(thumbnailsDir, `thumb_${filename}`);
    
    await sharp(imagePath)
      .resize(200, 200, { 
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);
      
    return {
      success: true,
      thumbnailPath,
      thumbnailUrl: `http://localhost:${PORT}/uploads/thumbnails/thumb_${filename}`
    };
  } catch (error) {
    console.error('Thumbnail generation error:', error);
    return { error: 'Failed to generate thumbnail' };
  }
};

// In-memory database (for demo)
let users = [];
let chats = [];
let messages = [];

// JWT secret
const JWT_SECRET = 'demo-secret-key';

// Test route
app.get('/', (req, res) => {
  res.json({ 
    message: 'GlimTalk Backend is running!',
    version: '1.0.0',
    features: ['Authentication', 'Chat', 'File Upload', 'Image Upload']
  });
});

// Token verification middleware
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// ========================
// AUTHENTICATION ROUTES
// ========================

// Registration route
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    console.log('Registration attempt:', { name, email });
    
    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    // Check if user already exists
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create new user
    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
      provider: 'email',
      createdAt: new Date().toISOString()
    };
    
    // Store user in our "database"
    users.push(newUser);
    
    console.log('✅ User registered successfully:', { id: newUser.id, email: newUser.email });
    
    // Generate tokens
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '24h' });
    const refresh_token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Return user data without password
    const userResponse = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      provider: newUser.provider
    };
    
    res.status(201).json({
      user: userResponse,
      token,
      refresh_token
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Login route
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('🔐 Login attempt:', { email });
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    // Find user by email
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      console.log('❌ User not found for email:', email);
      return res.status(401).json({ message: 'No account found. Please register first.' });
    }
    
    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      console.log('❌ Invalid password for user:', email);
      return res.status(401).json({ message: 'Invalid password. Please check your password and try again.' });
    }
    
    console.log('✅ Login successful for user:', email);
    
    // Generate tokens
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
    const refresh_token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        provider: user.provider,
        avatar: user.avatar 
      },
      token,
      refresh_token
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Social login route (Google)
app.post('/api/auth/social/google', async (req, res) => {
  try {
    const { social_data } = req.body;
    
    console.log('🔐 Google login attempt:', social_data.email);
    
    // Check if user exists
    let user = users.find(u => u.email.toLowerCase() === social_data.email.toLowerCase());
    
    if (!user) {
      // Create new user for Google login
      user = {
        id: Date.now(),
        name: social_data.name,
        email: social_data.email.toLowerCase(),
        provider: 'google',
        googleId: social_data.providerId,
        avatar: social_data.avatar,
        createdAt: new Date().toISOString()
      };
      
      users.push(user);
      console.log('✅ New Google user created:', user.email);
    } else {
      console.log('✅ Existing Google user found:', user.email);
    }
    
    // Generate tokens
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
    const refresh_token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Return user data
    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      provider: user.provider,
      avatar: user.avatar
    };
    
    res.json({
      user: userResponse,
      token,
      refresh_token
    });
  } catch (error) {
    console.error('❌ Google login error:', error);
    res.status(500).json({ message: 'Social login failed', error: error.message });
  }
});

// Get current user route
app.get('/api/auth/me', verifyToken, (req, res) => {
  const user = users.find(u => u.id === req.userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  const userResponse = {
    id: user.id,
    name: user.name,
    email: user.email,
    provider: user.provider,
    avatar: user.avatar
  };
  
  res.json({ user: userResponse });
});

// ========================
// FILE UPLOAD ROUTES
// ========================

// Enhanced image upload route (without AI detection for now)
app.post('/api/upload/image', verifyToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' });
    }

    const imagePath = req.file.path;
    const filename = req.file.filename;
    
    // Generate thumbnail
    const thumbnailResult = await generateThumbnail(imagePath, filename);
    
    // Get image metadata
    let imageInfo;
    try {
      imageInfo = await sharp(imagePath).metadata();
    } catch (error) {
      console.error('Error getting image metadata:', error);
      imageInfo = { width: 0, height: 0, format: 'unknown' };
    }
    
    const fileData = {
      id: Date.now(),
      filename: filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: imagePath,
      url: `http://localhost:${PORT}/uploads/${filename}`,
      thumbnailUrl: thumbnailResult.success ? thumbnailResult.thumbnailUrl : null,
      uploadedBy: req.userId,
      uploadedAt: new Date().toISOString(),
      imageMetadata: {
        width: imageInfo.width || 0,
        height: imageInfo.height || 0,
        format: imageInfo.format || 'unknown',
        hasAlpha: imageInfo.hasAlpha || false
      },
      // Basic analysis without AI
      analysis: {
        primaryObject: 'Image uploaded',
        confidence: '100',
        detectedObjects: [{ object: 'User uploaded image', confidence: '100' }]
      }
    };
    
    console.log('📸 Image uploaded:', {
      filename: fileData.originalname,
      size: `${(fileData.size / 1024).toFixed(1)} KB`,
      dimensions: `${imageInfo.width}x${imageInfo.height}`
    });
    
    res.json({
      success: true,
      file: fileData,
      message: 'Image uploaded successfully! Ready for chat.'
    });
  } catch (error) {
    console.error('❌ Image upload error:', error);
    res.status(500).json({ 
      message: 'Image upload failed', 
      error: error.message 
    });
  }
});

// General file upload route
app.post('/api/upload', verifyToken, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const fileData = {
      id: Date.now(),
      filename: req.file.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      url: `http://localhost:${PORT}/uploads/${req.file.filename}`,
      uploadedBy: req.userId,
      uploadedAt: new Date().toISOString()
    };
    
    console.log('📎 File uploaded:', fileData.originalname, `(${(fileData.size / 1024).toFixed(1)} KB)`);
    
    res.json({
      success: true,
      file: fileData
    });
  } catch (error) {
    console.error('❌ File upload error:', error);
    res.status(500).json({ message: 'File upload failed', error: error.message });
  }
});

// ========================
// CHAT ROUTES
// ========================

// Get chat history
app.get('/api/chats', verifyToken, (req, res) => {
  const userChats = chats.filter(chat => chat.userId === req.userId);
  console.log(`💬 Retrieved ${userChats.length} chats for user ${req.userId}`);
  res.json({ chats: userChats });
});

// Create new chat
app.post('/api/chats', verifyToken, (req, res) => {
  const { title = 'New Chat' } = req.body;
  
  const newChat = {
    id: Date.now(),
    title,
    userId: req.userId,
    lastMessage: "Let's start chatting!",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  chats.push(newChat);
  console.log(`✅ New chat created: ${newChat.title} (ID: ${newChat.id})`);
  res.status(201).json({ chat: newChat });
});

// Get chat messages
app.get('/api/chats/:chatId/messages', verifyToken, (req, res) => {
  const { chatId } = req.params;
  const chatMessages = messages.filter(msg => msg.chatId === parseInt(chatId));
  
  console.log(`💭 Retrieved ${chatMessages.length} messages for chat ${chatId}`);
  res.json({ messages: chatMessages });
});

// Send message with file attachment support
app.post('/api/chats/:chatId/messages', verifyToken, (req, res) => {
  const { chatId } = req.params;
  const { message, fileAttachment } = req.body;
  
  // Store user message with file attachment
  const userMessage = {
    id: Date.now(),
    chatId: parseInt(chatId),
    text: message || '',
    fileAttachment: fileAttachment || null,
    isUser: true,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date()
  };
  messages.push(userMessage);
  
  // Generate AI response based on content
  let aiResponseText;
  if (fileAttachment) {
    if (fileAttachment.mimetype?.startsWith('image/')) {
      // Enhanced AI response for images
      aiResponseText = `I can see you've shared an image! 🖼️ 

**File Details:**
- Name: ${fileAttachment.originalname}
- Size: ${(fileAttachment.size / 1024).toFixed(1)} KB
- Dimensions: ${fileAttachment.imageMetadata?.width}x${fileAttachment.imageMetadata?.height} pixels
- Format: ${fileAttachment.imageMetadata?.format?.toUpperCase() || 'Image'}

This looks like a great image! How can I help you with it? I can discuss what I see, help with image-related questions, or assist with any tasks involving this image!`;
    } else {
      // Regular file response
      const fileType = fileAttachment.mimetype.split('/')[0];
      const fileName = fileAttachment.originalname;
      const fileSize = (fileAttachment.size / 1024).toFixed(1);
      
      switch (fileType) {
        case 'application':
          aiResponseText = `I see you've uploaded a document "${fileName}" (${fileSize} KB). I can help discuss its contents or answer questions about it.`;
          break;
        case 'video':
          aiResponseText = `You've shared a video file "${fileName}" (${fileSize} KB). While I can't watch videos directly, I can help discuss video-related topics!`;
          break;
        case 'audio':
          aiResponseText = `I see you've uploaded an audio file "${fileName}" (${fileSize} KB). I can discuss audio formats, editing, or music-related topics if you'd like!`;
          break;
        default:
          aiResponseText = `I see you've uploaded "${fileName}" (${fileSize} KB). Thanks for sharing! How can I assist you with this file?`;
      }
    }
  } else {
    // Regular AI responses for text messages
    const aiResponses = [
      "That's a great question! I'm here to help you with whatever you need.",
      "I understand what you're asking. Let me provide you with a helpful response.",
      "Excellent point! Based on your message, here's what I think...",
      "I can definitely help you with that. Here's my suggestion...",
      "Interesting! Let me break that down for you...",
      "Good question! Here's my take on what you've shared...",
      "I appreciate you sharing that with me. Let me give you some thoughts...",
      "That's an insightful message. Here's how I can help...",
    ];
    aiResponseText = aiResponses[Math.floor(Math.random() * aiResponses.length)];
  }
  
  const aiResponse = {
    id: Date.now() + 1,
    chatId: parseInt(chatId),
    text: aiResponseText,
    isUser: false,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date()
  };
  
  messages.push(aiResponse);
  
  // Update chat's last message
  const chat = chats.find(c => c.id === parseInt(chatId));
  if (chat) {
    if (fileAttachment) {
      chat.lastMessage = `📸 ${fileAttachment.originalname}`;
    } else {
      chat.lastMessage = aiResponse.text.length > 50 
        ? aiResponse.text.substring(0, 50) + '...' 
        : aiResponse.text;
    }
    chat.updatedAt = new Date().toISOString();
  }
  
  res.json({ 
    ai_response: aiResponse.text,
    message_id: aiResponse.id 
  });
});

// Delete chat
app.delete('/api/chats/:chatId', verifyToken, (req, res) => {
  const { chatId } = req.params;
  const chatToDelete = chats.find(c => c.id === parseInt(chatId) && c.userId === req.userId);
  
  if (!chatToDelete) {
    return res.status(404).json({ message: 'Chat not found' });
  }
  
  // Remove chat and its messages
  chats = chats.filter(chat => chat.id !== parseInt(chatId) || chat.userId !== req.userId);
  messages = messages.filter(msg => msg.chatId !== parseInt(chatId));
  
  console.log(`🗑️ Chat deleted: ${chatToDelete.title} (ID: ${chatId})`);
  res.json({ message: 'Chat deleted successfully' });
});

// Debug route to see registered users
app.get('/api/debug/users', (req, res) => {
  const sanitizedUsers = users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    provider: u.provider,
    createdAt: u.createdAt
  }));
  res.json({ 
    users: sanitizedUsers, 
    total: users.length,
    timestamp: new Date().toISOString()
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    features: ['auth', 'chat', 'file-upload', 'image-upload', 'thumbnails'],
    stats: {
      users: users.length,
      chats: chats.length,
      messages: messages.length
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 =====================================');
  console.log(`🚀 GlimTalk Backend Server Started`);
  console.log(`🚀 =====================================`);
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`📸 Image upload: http://localhost:${PORT}/api/upload/image`);
  console.log(`📁 File upload: http://localhost:${PORT}/api/upload`);
  console.log(`🖼️ Thumbnails: Enabled`);
  console.log(`🔍 Debug: http://localhost:${PORT}/api/debug/users`);
  console.log(`🚀 =====================================`);
  console.log(`✅ Ready to accept connections!`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use!`);
    console.log(`💡 Try: lsof -ti:${PORT} | xargs kill -9`);
  } else {
    console.error('❌ Server error:', err);
  }
});
