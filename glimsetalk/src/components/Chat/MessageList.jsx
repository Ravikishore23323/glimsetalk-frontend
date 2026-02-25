import '../../styles/Chat.css';

const MessageList = ({ messages, isLoading }) => {
  const renderAttachment = (attachment) => {
    if (!attachment) return null;
    
    if (attachment.mimetype.startsWith('image/')) {
      return (
        <div className="image-attachment">
          <div className="image-container">
            <img
              src={attachment.thumbnailUrl || attachment.url}
              alt={attachment.originalname}
              className="attached-image"
              onClick={() => window.open(attachment.url, '_blank')}
              onError={(e) => {
                // Fallback to main URL if thumbnail fails
                if (e.target.src !== attachment.url) {
                  e.target.src = attachment.url;
                }
              }}
            />
            <div className="image-overlay">
              <div className="image-info">
                <span className="image-size">
                  {attachment.imageMetadata && attachment.imageMetadata.width > 0 ? 
                    `${attachment.imageMetadata.width}x${attachment.imageMetadata.height}` : 
                    'Click to view full size'
                  }
                </span>
                <span className="image-format">
                  {attachment.imageMetadata?.format?.toUpperCase() || 'IMAGE'}
                </span>
              </div>
            </div>
          </div>
          
          {/* Enhanced Image Details */}
          <div className="image-details">
            <div className="image-filename">
              📸 {attachment.originalname}
            </div>
            <div className="image-meta">
              <span className="file-size">
                {attachment.size ? `${(attachment.size / 1024).toFixed(1)} KB` : 'Unknown size'}
              </span>
              {attachment.imageMetadata?.format && (
                <span className="file-type">
                  • {attachment.imageMetadata.format.toUpperCase()}
                </span>
              )}
              {attachment.uploadedAt && (
                <span className="upload-time">
                  • {new Date(attachment.uploadedAt).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
              )}
            </div>
          </div>
          
          {/* Basic Analysis Results (works with simplified backend) */}
          {attachment.analysis && (
            <div className="image-analysis">
              <div className="analysis-header">
                <span className="ai-badge">📋 Image Info</span>
              </div>
              <div className="basic-info">
                <div className="info-item">
                  <strong>Status:</strong> {attachment.analysis.primaryObject || 'Successfully uploaded'}
                </div>
                {attachment.imageMetadata && (
                  <div className="info-item">
                    <strong>Dimensions:</strong> {attachment.imageMetadata.width}x{attachment.imageMetadata.height} pixels
                  </div>
                )}
                {attachment.imageMetadata?.hasAlpha && (
                  <div className="info-item">
                    <strong>Transparency:</strong> Yes
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }
    
    // Enhanced file attachment rendering
    return (
      <div 
        className="file-attachment"
        onClick={() => window.open(attachment.url, '_blank')}
        title={`Click to download ${attachment.originalname}`}
      >
        <div className="file-icon">
          {getFileIcon(attachment.mimetype)}
        </div>
        <div className="file-info">
          <div className="file-name">{attachment.originalname}</div>
          <div className="file-meta">
            <span className="file-size">
              {attachment.size ? formatFileSize(attachment.size) : 'Unknown size'}
            </span>
            <span className="file-type">
              {getFileTypeDisplay(attachment.mimetype)}
            </span>
          </div>
        </div>
        <div className="download-indicator">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
          </svg>
        </div>
      </div>
    );
  };

  // Helper function to get file icon based on mimetype
  const getFileIcon = (mimetype) => {
    if (mimetype.startsWith('image/')) return '🖼️';
    if (mimetype.startsWith('video/')) return '🎥';
    if (mimetype.startsWith('audio/')) return '🎵';
    if (mimetype.includes('pdf')) return '📄';
    if (mimetype.includes('word') || mimetype.includes('document')) return '📝';
    if (mimetype.includes('spreadsheet') || mimetype.includes('excel')) return '📊';
    if (mimetype.includes('zip') || mimetype.includes('archive')) return '🗜️';
    return '📎';
  };

  // Helper function to format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Helper function to get file type display
  const getFileTypeDisplay = (mimetype) => {
    const typeMap = {
      'application/pdf': 'PDF',
      'application/msword': 'DOC',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'application/vnd.ms-excel': 'XLS',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
      'text/plain': 'TXT',
      'application/zip': 'ZIP'
    };
    
    return typeMap[mimetype] || mimetype.split('/')[1]?.toUpperCase() || 'FILE';
  };

  // Helper function to format message text with links, mentions, etc.
  const formatMessageText = (text) => {
    if (!text) return null;
    
    // Split text by newlines and process each line
    return text.split('\n').map((line, index) => (
      <span key={index}>
        {/* Simple URL detection and linking */}
        {line.split(' ').map((word, wordIndex) => {
          if (word.startsWith('http://') || word.startsWith('https://')) {
            return (
              <span key={wordIndex}>
                <a 
                  href={word} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="message-link"
                >
                  {word}
                </a>
                {wordIndex < line.split(' ').length - 1 ? ' ' : ''}
              </span>
            );
          }
          return word + (wordIndex < line.split(' ').length - 1 ? ' ' : '');
        })}
        {index < text.split('\n').length - 1 && <br />}
      </span>
    ));
  };

  return (
    <div className="message-list">
      {messages.length === 0 && (
        <div className="empty-chat">
          <div className="empty-chat-icon">💬</div>
          <p>No messages yet. Start a conversation!</p>
        </div>
      )}

      {messages.map((message, index) => (
        <div 
          key={message.id || index} 
          className={`message ${message.isUser ? 'user' : 'ai'}`}
        >
          <div className="message-avatar">
            {message.isUser ? (
              <span className="user-avatar">👤</span>
            ) : (
              <span className="ai-avatar">🤖</span>
            )}
          </div>
          
          <div className="message-content">
            {message.text && (
              <div className="message-text">
                {formatMessageText(message.text)}
              </div>
            )}
            
            {message.fileAttachment && renderAttachment(message.fileAttachment)}
            
            <div className="message-footer">
              <div className="message-time">
                {message.timestamp || new Date().toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
              
              {message.isUser && (
                <div className="message-status">
                  <span className="sent-indicator">✓</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      
      {/* Enhanced typing indicator */}
      {isLoading && (
        <div className="message ai typing-message">
          <div className="message-avatar">
            <span className="ai-avatar">🤖</span>
          </div>
          <div className="message-content">
            <div className="typing-indicator">
              <div className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <div className="typing-text">AI is thinking...</div>
            </div>
          </div>
        </div>
      )}
      
      {/* Auto-scroll anchor */}
      <div className="scroll-anchor" />
    </div>
  );
};

export default MessageList;
