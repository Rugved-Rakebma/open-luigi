import React from 'react';
import { X, File, FileText, FileCode, FileImage } from 'lucide-react';

export interface AttachedFile {
  id: string;
  file: File;
  resourceId?: string;
  preview?: string;
  status: 'pending' | 'uploading' | 'ready' | 'error';
  errorMessage?: string;
}

interface FileAttachmentProps {
  attachment: AttachedFile;
  onRemove: (id: string) => void;
}

const getFileIcon = (file: File) => {
  const type = file.type;
  const name = file.name.toLowerCase();
  
  if (type.startsWith('image/')) {
    return <FileImage className="w-4 h-4" />;
  }
  
  // Check for code files by extension
  const codeExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.rs', '.go', '.java', '.cpp', '.c'];
  if (codeExtensions.some(ext => name.endsWith(ext))) {
    return <FileCode className="w-4 h-4" />;
  }
  
  // Check for text files
  if (type.startsWith('text/') || name.endsWith('.md') || name.endsWith('.txt')) {
    return <FileText className="w-4 h-4" />;
  }
  
  return <File className="w-4 h-4" />;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const FileAttachment: React.FC<FileAttachmentProps> = ({ attachment, onRemove }) => {
  const { file, status, preview, errorMessage } = attachment;
  
  return (
    <div className={`
      inline-flex items-center gap-2 px-3 py-1.5 rounded-lg
      border transition-colors
      ${status === 'error' 
        ? 'border-red-500 bg-red-50 dark:bg-red-950/20' 
        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
      }
      ${status === 'uploading' ? 'opacity-70' : ''}
    `}>
      {/* Image preview or file icon */}
      {preview && file.type.startsWith('image/') ? (
        <img 
          src={preview} 
          alt={file.name} 
          className="w-8 h-8 rounded object-cover"
        />
      ) : (
        <div className="text-gray-500 dark:text-gray-400">
          {getFileIcon(file)}
        </div>
      )}
      
      {/* File info */}
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium truncate max-w-[150px]">
          {file.name}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {formatFileSize(file.size)}
          {status === 'uploading' && ' • Uploading...'}
          {status === 'error' && errorMessage && ` • ${errorMessage}`}
        </span>
      </div>
      
      {/* Remove button */}
      <button
        onClick={() => onRemove(attachment.id)}
        className="ml-2 p-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        disabled={status === 'uploading'}
      >
        <X className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
      </button>
      
      {/* Status indicator */}
      {status === 'uploading' && (
        <div className="ml-1">
          <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-blue-500 rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
};