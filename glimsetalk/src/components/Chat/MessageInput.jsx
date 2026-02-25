import { useState } from 'react';
import FileUpload from './FileUpload';
import '../../styles/Chat.css';

const MessageInput = ({ onSendMessage, onFileUpload, disabled, placeholder }) => {
  const [message, setMessage] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Clear any previous upload errors
    setUploadError(null);
    
    if ((message.trim() || attachedFile) && !disabled && !isUploading) {
      console.log('Sending message:', { 
        text: message, 
        hasFile: !!attachedFile,
        fileName: attachedFile?.originalname 
      });
      
      onSendMessage(message, attachedFile);
      setMessage('');
      setAttachedFile(null);
    }
  };

  const handleFileUpload = async (fileData) => {
    console.log('File upload received:', fileData);
    setAttachedFile(fileData);
    setUploadError(null);
    
    // If onFileUpload prop is provided, call it (for direct file upload to chat)
    if (onFileUpload) {
      try {
        await onFileUpload(fileData);
      } catch (error) {
        console.error('File upload to chat failed:', error);
        setUploadError('Failed to upload file to chat');
      }
    }
  };

  const handleFileUploadStart = () => {
    setIsUploading(true);
    setUploadError(null);
  };

  const handleFileUploadEnd = () => {
    setIsUploading(false);
  };

  const handleFileUploadError = (error) => {
    console.error('File upload failed:', error);
    setUploadError(error);
    setIsUploading(false);
    setAttachedFile(null);
  };

  const removeAttachment = () => {
    setAttachedFile(null);
    setUploadError(null);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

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

  return (
    <div className="message-input-container">
      {/* Upload Error Display */}
      {uploadError && (
        <div className="upload-error">
          <div className="error-content">
            <span className="error-icon">⚠️</span>
            <span className="error-text">{uploadError}</span>
            <button 
              className="error-dismiss"
              onClick={() => setUploadError(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* File attachment preview */}
      {attachedFile && (
        <div className="attachment-preview">
          <div className="attachment-item">
            <div className="attachment-icon">
              {getFileIcon(attachedFile.mimetype)}
            </div>
            <div className="attachment-info">
              <span className="attachment-name" title={attachedFile.originalname}>
                {attachedFile.originalname.length > 25 
                  ? attachedFile.originalname.substring(0, 25) + '...' 
                  : attachedFile.originalname
                }
              </span>
              <span className="attachment-size">
                {formatFileSize(attachedFile.size)}
              </span>
              {attachedFile.imageMetadata && (
                <span className="attachment-dimensions">
                  {attachedFile.imageMetadata.width}x{attachedFile.imageMetadata.height}
                </span>
              )}
            </div>
            <button
              className="remove-attachment"
              onClick={removeAttachment}
              type="button"
              title="Remove attachment"
            >
              ×
            </button>
          </div>
        </div>
      )}
      
      {/* Upload progress indicator */}
      {isUploading && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div className="progress-indicator"></div>
          </div>
          <span className="progress-text">Uploading...</span>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="message-form">
        <FileUpload 
          onFileUpload={handleFileUpload}
          onUploadStart={handleFileUploadStart}
          onUploadEnd={handleFileUploadEnd}
          onUploadError={handleFileUploadError}
          disabled={disabled || isUploading}
        />
        
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            placeholder || 
            (attachedFile ? "Add a message..." : "Type your message...")
          }
          className="message-input"
          disabled={disabled || isUploading}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        
        <button 
          type="submit" 
          className={`send-button ${(message.trim() || attachedFile) && !disabled && !isUploading ? 'active' : ''}`}
          disabled={disabled || isUploading || (!message.trim() && !attachedFile)}
          title={
            disabled ? 'Disabled' :
            isUploading ? 'Uploading...' :
            (!message.trim() && !attachedFile) ? 'Type a message or upload a file' :
            'Send message'
          }
        >
          {isUploading ? (
            <div className="loading-spinner small"></div>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          )}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
