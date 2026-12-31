import { useRef, useState } from 'react';
import { MAX_FILE_BYTES } from '../core/parse';

interface FileInputProps {
  isCustomFile: boolean;
  error: string | null;
  onLoadText: (text: string, label: string) => void;
  onResetSample: () => void;
}

export function FileInput({
  isCustomFile,
  error,
  onLoadText,
  onResetSample,
}: FileInputProps) {
  const [pasteText, setPasteText] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const readFile = (file: File) => {
    setLocalError(null);
    if (file.size > MAX_FILE_BYTES) {
      setLocalError(
        `This file is larger than 2 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB). Please choose a smaller JSON file.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onLoadText(content, file.name);
    };
    reader.onerror = () => {
      setLocalError('Could not read that file from your device.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onLoadText(pasteText, 'Pasted JSON');
  };

  const shownError = localError ?? error;

  return (
    <section className="section-block section-card anim-in" id="try-file" aria-labelledby="try-file-heading">
      <div className="section-header-row">
        <div>
          <h2 id="try-file-heading" className="section-title">
            Try another file
          </h2>
          <p className="section-sub">
            Upload a JSON file or paste filing data below. Files are processed in your browser only and are never sent anywhere.
          </p>
        </div>
      </div>

      <div
        className={`drop-zone ${isDragging ? 'drop-zone-active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          id="json-file-input"
          onChange={handleFileChange}
        />
        <div className="drop-zone-copy">
          <p className="drop-zone-title">Drop a company .json file here</p>
          <p className="privacy-note">Processed in your browser only · Max 2 MB</p>
        </div>
        <div className="drop-zone-actions">
          <button
            type="button"
            className="primary-btn"
            onClick={() => inputRef.current?.click()}
          >
            Choose JSON file
          </button>
          {isCustomFile && (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setLocalError(null);
                setPasteText('');
                onResetSample();
              }}
            >
              Back to sample
            </button>
          )}
        </div>
      </div>

      <form className="paste-form" onSubmit={handlePasteSubmit}>
        <label htmlFor="paste-json" className="paste-label">
          Or paste JSON text
        </label>
        <textarea
          id="paste-json"
          className="paste-textarea"
          rows={5}
          placeholder='{"company": "Example Pvt Ltd", "filings": [...]}'
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
        />
        <div className="paste-actions">
          <button type="submit" className="secondary-btn">
            Read pasted JSON
          </button>
        </div>
      </form>

      {shownError && (
        <div className="error-banner" role="alert">
          <strong>Could not read that file:</strong> {shownError}
        </div>
      )}
    </section>
  );
}
