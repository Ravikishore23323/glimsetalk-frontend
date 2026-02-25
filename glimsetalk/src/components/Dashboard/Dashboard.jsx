import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { chatAPI } from '../../services/api';
import TopBar from './TopBar';
import Sidebar from './Sidebar';
import ChatLayout from '../Chat/ChatLayout';
import '../../styles/Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeChat, setActiveChat] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadChatHistory();
  }, []);

  const loadChatHistory = async () => {
    try {
      const result = await chatAPI.getChatHistory();
      if (result.success) {
        setChatHistory(result.data.chats || []);
        // Set active chat to the first one if available
        if (result.data.chats && result.data.chats.length > 0) {
          setActiveChat(result.data.chats[0].id);
        }
      } else {
        console.error('Failed to load chat history:', result.error);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const result = await chatAPI.createChat();
      if (result.success) {
        const newChat = result.data.chat;
        setChatHistory(prev => [newChat, ...prev]);
        setActiveChat(newChat.id);
      } else {
        console.error('Failed to create new chat:', result.error);
        // Fallback: create a temporary chat
        const tempChat = {
          id: Date.now(),
          title: 'New Chat',
          lastMessage: "Let's start a new conversation!",
          isTemporary: true
        };
        setChatHistory(prev => [tempChat, ...prev]);
        setActiveChat(tempChat.id);
      }
    } catch (error) {
      console.error('Error creating new chat:', error);
    }
  };

  const handleDeleteChat = async (chatId) => {
    try {
      const result = await chatAPI.deleteChat(chatId);
      if (result.success) {
        setChatHistory(prev => prev.filter(chat => chat.id !== chatId));
        
        // If deleted chat was active, switch to first available chat
        if (activeChat === chatId) {
          const remainingChats = chatHistory.filter(chat => chat.id !== chatId);
          setActiveChat(remainingChats.length > 0 ? remainingChats[0].id : null);
        }
      } else {
        console.error('Failed to delete chat:', result.error);
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="dashboard">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <TopBar user={user} onLogout={logout} />
      <div className="dashboard-content">
        <Sidebar 
          chatHistory={chatHistory}
          activeChat={activeChat}
          onChatSelect={setActiveChat}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
        />
        <ChatLayout chatId={activeChat} />
      </div>
    </div>
  );
};

export default Dashboard;
