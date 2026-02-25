import { useState, useRef } from 'react';
import { chatAPI } from '../../services/api';
import './ImageUpload.css';

const ImageUpload = ({ onImageUpload, disabled }) => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageSelect = (files) => {
    const file = files[0];
    if (file && file.type.startsWith('image/')) {
      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(file);
      
      uploadImage(file);
    } else {
      alert('Please select a valid image file');
    }
  };

  const uploadImage = async (file) => {
    setUploading(true);
    
    try {
      const result = await chatAPI.uploadImage(file);
      if (result.success) {
        onImageUpload(result.data.file);
        setPreview(null);
      } else {
        alert('Image upload failed: ' + result.error);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleImageSelect(files);
    }
  };

  const openFileDialog = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="image-upload-container">
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleImageSelect(Array.from(e.target.files))}
        style={{ display: 'none' }}
        accept="image/*"
        disabled={disabled}
      />
      
      <button
        className="image-upload-btn"
        onClick={openFileDialog}
        disabled={disabled || uploading}
        title="Upload image with AI detection"
      >
        {uploading ? (
          <div className="upload-spinner"></div>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19M21,19L18.5,16.5L13.5,21.5H19V19M5,19L8.5,15.5L11,18L15.5,13.5L19,17V5H5V19Z" />
          </svg>
        )}
      </button>
      
      {/* Image preview */}
      {preview && (
        <div className="image-preview">
          <img src={preview} alt="Preview" />
          <button 
            className="remove-preview"
            onClick={() => setPreview(null)}
          >
            ×
          </button>
        </div>
      )}
      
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
              <path d="M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19M21,19L18.5,16.5L13.5,21.5H19V19M5,19L8.5,15.5L11,18L15.5,13.5L19,17V5H5V19Z" />
            </svg>
            <p>Drop image here for AI analysis</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
