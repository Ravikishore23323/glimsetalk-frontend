import { useState, useEffect } from 'react';
import { chatAPI } from '../../services/api';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import '../../styles/Chat.css';

const ChatLayout = ({ chatId }) => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [chatTitle, setChatTitle] = useState('AI Assistant');

  useEffect(() => {
    if (chatId) {
      loadChatMessages();
    } else {
      // Default welcome message for new chat
      setMessages([{
        id: 1,
        text: "Hello! I'm your AI assistant. How can I help you today? You can send me text messages or upload files like images, documents, or other files.",
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setChatTitle('New Chat');
    }
  }, [chatId]);

  const loadChatMessages = async () => {
    setIsLoading(true);
    try {
      const result = await chatAPI.getChatMessages(chatId);
      if (result.success) {
        const loadedMessages = result.data.messages || [];
        setMessages(loadedMessages);
        
        // Set chat title based on first user message or default
        if (loadedMessages.length > 0) {
          const firstUserMessage = loadedMessages.find(msg => msg.isUser);
          if (firstUserMessage) {
            setChatTitle(firstUserMessage.text.length > 30 
              ? firstUserMessage.text.substring(0, 30) + '...' 
              : firstUserMessage.text || 'Chat'
            );
          }
        }
      } else {
        console.error('Failed to load messages:', result.error);
        // Fallback to default message
        setMessages([{
          id: 1,
          text: "Hello! I'm your AI assistant. How can I help you today?",
          isUser: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      setMessages([{
        id: 1,
        text: "Hello! I'm your AI assistant. How can I help you today?",
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Updated to handle both text and file attachments
  const handleSendMessage = async (messageText, fileAttachment = null) => {
    // Create user message with optional file attachment
    const userMessage = {
      id: Date.now(),
      text: messageText || '',
      fileAttachment: fileAttachment,
      isUser: true,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsSending(true);
    
    try {
      // Send message with file attachment to API
      const result = await chatAPI.sendMessage(chatId, messageText, fileAttachment);
      
      if (result.success) {
        // Add AI response from API
        const aiMessage = {
          id: Date.now() + 1,
          text: result.data.ai_response || "I understand your message. This is a response from the AI.",
          isUser: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMessage]);
        
        // Update chat title if this is the first message
        if (!chatId && messageText && !chatTitle.includes('...')) {
          setChatTitle(messageText.length > 30 
            ? messageText.substring(0, 30) + '...' 
            : messageText
          );
        }
      } else {
        // Fallback AI response if API fails
        const fallbackMessage = {
          id: Date.now() + 1,
          text: "I'm sorry, I'm having trouble connecting right now. Please try again later.",
          isUser: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, fallbackMessage]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Add error message with different responses based on error type
      let errorText = "I'm experiencing technical difficulties. Please try again.";
      
      if (error.message?.includes('network') || error.code === 'ERR_NETWORK') {
        errorText = "I'm having trouble connecting to the server. Please check your internet connection and try again.";
      } else if (error.message?.includes('timeout')) {
        errorText = "The request timed out. Please try again.";
      } else if (fileAttachment) {
        errorText = "I'm having trouble processing your file. Please try uploading it again.";
      }
      
      const errorMessage = {
        id: Date.now() + 1,
        text: errorText,
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  // Handle file upload from MessageInput
  const handleFileUpload = async (file) => {
    try {
      setIsSending(true);
      
      // Upload file first
      const uploadResult = await chatAPI.uploadFile(file);
      
      if (uploadResult.success) {
        // Send message with file attachment
        await handleSendMessage('', uploadResult.data.file);
      } else {
        throw new Error(uploadResult.error || 'File upload failed');
      }
    } catch (error) {
      console.error('File upload error:', error);
      
      // Show error message
      const errorMessage = {
        id: Date.now(),
        text: `Failed to upload file "${file.name}". ${error.message || 'Please try again.'}`,
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  // Scroll to bottom when new messages are added
  useEffect(() => {
    const messageContainer = document.querySelector('.message-list');
    if (messageContainer) {
      messageContainer.scrollTop = messageContainer.scrollHeight;
    }
  }, [messages]);

  if (isLoading) {
    return (
      <div className="chat-layout">
        <div className="chat-header">
          <h3>Loading...</h3>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading chat messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-layout">
      <div className="chat-header">
        <h3>{chatTitle}</h3>
        {isSending && (
          <div className="typing-indicator">
            <span>AI is typing...</span>
            <div className="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
      </div>
      
      <MessageList 
        messages={messages} 
        isLoading={isSending}
      />
      
      <MessageInput 
        onSendMessage={handleSendMessage}
        onFileUpload={handleFileUpload}
        disabled={isSending}
        placeholder={
          messages.length <= 1 
            ? "Type your message or upload a file..."
            : "Type your message..."
        }
      />
    </div>
  );
};

export default ChatLayout;
