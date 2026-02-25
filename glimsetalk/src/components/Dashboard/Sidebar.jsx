import '../../styles/Dashboard.css';

const Sidebar = ({ chatHistory, activeChat, onChatSelect, onNewChat, onDeleteChat }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      return 'Today';
    } else if (diffDays === 2) {
      return 'Yesterday';
    } else if (diffDays <= 7) {
      return `${diffDays - 1} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <button className="btn btn-primary new-chat-btn" onClick={onNewChat}>
          + New Chat
        </button>
      </div>
      
      <div className="chat-history">
        <h3>Recent Chats</h3>
        <div className="chat-list">
          {chatHistory.length === 0 ? (
            <div className="empty-state">
              <p>No chats yet. Start your first conversation!</p>
            </div>
          ) : (
            chatHistory.map(chat => (
              <div 
                key={chat.id} 
                className={`chat-item ${activeChat === chat.id ? 'active' : ''}`}
                onClick={() => onChatSelect(chat.id)}
              >
                <div className="chat-item-content">
                  <div className="chat-title">{chat.title || 'New Chat'}</div>
                  <div className="chat-preview">
                    {chat.lastMessage || 'No messages yet'}
                  </div>
                  <div className="chat-date">
                    {formatDate(chat.updatedAt || chat.createdAt)}
                  </div>
                </div>
                <button
                  className="delete-chat-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('Are you sure you want to delete this chat?')) {
                      onDeleteChat(chat.id);
                    }
                  }}
                  title="Delete chat"
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
