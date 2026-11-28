import React, { useState, useRef } from 'react';
import { UploadCloud, File, CheckCircle, X, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMb?: number;
  onFileSelect: (file: File | null) => void;
  selectedFile: File | null;
  existingUrl?: string;
  hint?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label = 'Upload Document / Bill',
  accept = '.pdf,.png,.jpg,.jpeg,.xlsx,.csv',
  maxSizeMb = 10,
  onFileSelect,
  selectedFile,
  existingUrl,
  hint,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    setError(null);
    if (!files || files.length === 0) return;
    const file = files[0];

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(`File size exceeds ${maxSizeMb} MB limit.`);
      return;
    }

    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const removeFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-4 transition-all duration-150 cursor-pointer flex flex-col items-center justify-center text-center ${
          dragOver
            ? 'border-indigo-500 bg-indigo-50/40'
            : selectedFile
            ? 'border-emerald-300 bg-emerald-50/30'
            : 'border-slate-300 bg-slate-50 hover:bg-slate-100/70 hover:border-slate-400'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {selectedFile ? (
          <div className="flex items-center justify-between w-full p-2.5 bg-white rounded-lg border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-3 truncate">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div className="text-left truncate">
                <p className="text-sm font-semibold text-slate-800 truncate">{selectedFile.name}</p>
                <p className="text-xs text-slate-500 font-mono">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready to upload
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={removeFile}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="py-2">
            <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              <span className="font-semibold text-indigo-600 hover:text-indigo-700">Click to browse</span> or drag & drop
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Supports PDF, Images, Excel files (Max {maxSizeMb}MB)</p>
          </div>
        )}

        {existingUrl && !selectedFile && (
          <div className="mt-2 text-xs flex items-center gap-1.5 text-slate-500">
            <File className="w-3.5 h-3.5 text-indigo-500" />
            <span>Existing document:</span>
            <a
              href={existingUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-indigo-600 hover:underline truncate max-w-[200px]"
            >
              View Document
            </a>
          </div>
        )}
      </div>

      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}

      {error && (
        <div className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
