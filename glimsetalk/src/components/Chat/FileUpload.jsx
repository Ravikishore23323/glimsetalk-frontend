import { useState, useRef } from 'react';
import { chatAPI } from '../../services/api';
import './FileUpload.css';

const FileUpload = ({ 
  onFileUpload, 
  onUploadStart, 
  onUploadEnd, 
  onUploadError, 
  disabled 
}) => {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (files) => {
    const file = files[0];
    if (file) {
      uploadFile(file);
    }
  };

  const uploadFile = async (file) => {
    // Validate file size (15MB limit)
    if (file.size > 15 * 1024 * 1024) {
      onUploadError?.('File too large. Maximum size is 15MB.');
      return;
    }

    // Validate file type
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|mp4|mp3|wav|zip|webp|bmp/;
    const extname = allowedTypes.test(file.name.split('.').pop().toLowerCase());
    if (!extname) {
      onUploadError?.('File type not supported.');
      return;
    }

    onUploadStart?.();
    
    try {
      console.log('Starting file upload:', file.name);
      
      // Use specific image upload endpoint for images
      const result = file.type.startsWith('image/') 
        ? await chatAPI.uploadImage(file)
        : await chatAPI.uploadFile(file);
      
      console.log('Upload result:', result);
      
      if (result.success) {
        onFileUpload(result.data.file);
        console.log('File uploaded successfully:', result.data.file.originalname);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      onUploadError?.(error.message || 'File upload failed');
    } finally {
      onUploadEnd?.();
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) {
      setDragOver(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    if (!disabled) {
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        handleFileSelect(files);
      }
    }
  };

  const openFileDialog = () => {
    if (fileInputRef.current && !disabled) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="file-upload-container">
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFileSelect(Array.from(e.target.files))}
        style={{ display: 'none' }}
        accept="image/*,application/*,.txt,.pdf,.doc,.docx,.zip,.mp3,.mp4,.wav"
        disabled={disabled}
      />
      
      <button
        className="upload-btn"
        onClick={openFileDialog}
        disabled={disabled}
        title="Upload file"
        type="button"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
        </svg>
      </button>
      
      {/* Drag and drop overlay */}
      {dragOver && (
        <div
          className="drag-overlay"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="drag-content">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
            </svg>
            <p>Drop file here to upload</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
