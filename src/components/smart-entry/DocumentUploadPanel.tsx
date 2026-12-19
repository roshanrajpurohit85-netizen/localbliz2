import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  FileText,
  ImagePlus,
  Loader2,
  Replace,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '../ds';

interface DocumentUploadPanelProps {
  mode: 'image' | 'pdf';
  disabled?: boolean;
  isExtracting: boolean;
  maxImageBytes: number;
  maxPdfBytes: number;
  maxImageCount: number;
  clearAfterExtract: boolean;
  onClearAfterExtractChange: (next: boolean) => void;
  selectedFiles: File[];
  onFilesChange: (files: File[]) => void;
  onExtract: () => Promise<void>;
  errorMessage: string | null;
}

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DocumentUploadPanel: React.FC<DocumentUploadPanelProps> = ({
  mode,
  disabled = false,
  isExtracting,
  maxImageBytes,
  maxPdfBytes,
  maxImageCount,
  clearAfterExtract,
  onClearAfterExtractChange,
  selectedFiles,
  onFilesChange,
  onExtract,
  errorMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const previews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [selectedFiles]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const validateAndAccept = (incoming: FileList | File[], replace = false) => {
    setLocalError(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    if (mode === 'pdf') {
      const file = list[0];
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (file.type !== 'application/pdf' && ext !== 'pdf') {
        setLocalError('Please choose a valid PDF file (.pdf).');
        return;
      }
      if (file.size > maxPdfBytes) {
        setLocalError(`PDF exceeds the ${Math.round(maxPdfBytes / (1024 * 1024))} MB limit.`);
        return;
      }
      if (file.size === 0) {
        setLocalError('The selected PDF file is empty.');
        return;
      }
      onFilesChange([file]);
      return;
    }

    const base = replace ? [] : [...selectedFiles];
    for (const file of list) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!IMAGE_MIMES.has(file.type) && !IMAGE_EXTENSIONS.has(ext)) {
        setLocalError(`"${file.name}" is not a supported image. Use JPG, PNG, or WEBP.`);
        return;
      }
      if (file.size > maxImageBytes) {
        setLocalError(`"${file.name}" exceeds the ${Math.round(maxImageBytes / (1024 * 1024))} MB per-image limit.`);
        return;
      }
      if (file.size === 0) {
        setLocalError(`"${file.name}" is empty.`);
        return;
      }
      if (base.length >= maxImageCount) {
        setLocalError(`You can upload up to ${maxImageCount} pages at once.`);
        break;
      }
      base.push(file);
    }
    onFilesChange(base);
  };

  const removeAt = (idx: number) => {
    setLocalError(null);
    onFilesChange(selectedFiles.filter((_, i) => i !== idx));
  };

  const isBusy = disabled || isExtracting;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-[26px] sm:text-[30px] leading-[1.12] text-[#10131B] font-normal">
          {mode === 'image'
            ? 'Upload a photo of your business records.'
            : 'Upload your financial reports.'}
        </h2>
        <p className="text-[14px] text-[#4E5A6B] mt-1">
          {mode === 'image'
            ? `Snap or upload up to ${maxImageCount} clear pages (JPG, PNG, WEBP) of P&L statements, invoices, receipts, or ledgers.`
            : 'Upload digital or scanned PDF reports (P&L, balance sheet, bank statement, sales register, or invoice) up to 15 MB.'}
        </p>
      </div>

      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept={mode === 'pdf' ? 'application/pdf,.pdf' : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'}
        multiple={mode === 'image'}
        onChange={(e) => {
          if (e.target.files) validateAndAccept(e.target.files, mode === 'pdf');
          e.target.value = '';
        }}
        className="hidden"
      />
      {mode === 'image' && (
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            if (e.target.files) validateAndAccept(e.target.files, false);
            e.target.value = '';
          }}
          className="hidden"
        />
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isBusy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!isBusy && e.dataTransfer.files) {
            validateAndAccept(e.dataTransfer.files, mode === 'pdf');
          }
        }}
        className={`rounded-[16px] border-2 border-dashed p-7 sm:p-9 text-center flex flex-col items-center gap-4 transition-colors ${
          dragging
            ? 'border-[#13B8A6] bg-[#E4F6F4]'
            : 'border-[#CFD6E0] bg-[#F5F6F8] hover:border-[#0B7A6E]/60'
        }`}
      >
        <span className="w-12 h-12 rounded-[12px] bg-white border border-[#E2E6EC] text-[#0B7A6E] inline-flex items-center justify-center">
          {mode === 'pdf' ? (
            <FileText className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <ImagePlus className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
          )}
        </span>

        <div className="space-y-1">
          <p className="text-[15px] font-semibold text-[#10131B]">
            {mode === 'pdf'
              ? 'Drag and drop your PDF here'
              : 'Drag and drop photos here'}
          </p>
          <p className="text-[13px] text-[#4E5A6B]">
            {mode === 'pdf'
              ? 'Supports digitally generated and scanned image PDFs.'
              : 'Keep text sharp and well-lit. Blurry numbers are flagged instead of guessed.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button
            variant="secondary"
            size="md"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{selectedFiles.length > 0 && mode === 'pdf' ? 'Replace PDF' : 'Browse files'}</span>
          </Button>
          {mode === 'image' && (
            <Button
              variant="secondary"
              size="md"
              disabled={isBusy || selectedFiles.length >= maxImageCount}
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Take photo</span>
            </Button>
          )}
        </div>
      </div>

      {(localError || errorMessage) && (
        <div
          role="alert"
          className="rounded-[10px] border border-[#F2C3C1] bg-[#FDECEC] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#B03632]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{localError || errorMessage}</span>
        </div>
      )}

      {/* Selected files preview */}
      {previews.length > 0 && mode === 'image' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold text-[#10131B]">
              {previews.length} {previews.length === 1 ? 'page' : 'pages'} ready
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onFilesChange([])}
              className="text-[#5D697A] hover:text-[#10131B] cursor-pointer"
            >
              Remove all
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {previews.map((item, idx) => (
              <div
                key={`${item.file.name}-${idx}`}
                className="rounded-[12px] border border-[#E2E6EC] bg-white overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#ECEFF3] relative overflow-hidden">
                  <img
                    src={item.url}
                    alt={`Uploaded page ${idx + 1}: ${item.file.name}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-[#10131B]/85 text-white text-[10.5px] font-semibold px-2 py-0.5 tabular-nums">
                    Page {idx + 1}
                  </span>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="font-medium text-[#10131B] truncate">{item.file.name}</div>
                    <div className="text-[#5D697A] tabular-nums">{formatBytes(item.file.size)}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-label={`Remove ${item.file.name}`}
                    onClick={() => removeAt(idx)}
                    className="text-[#5D697A] hover:text-[#B03632] cursor-pointer shrink-0 p-1"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {previews.length > 0 && mode === 'pdf' && (
        <div className="rounded-[14px] border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-[8px] bg-[#E4F6F4] text-[#0B7A6E] inline-flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#10131B] truncate">
                  {previews[0].file.name}
                </div>
                <div className="text-[12px] text-[#5D697A] tabular-nums">
                  PDF Document · {formatBytes(previews[0].file.size)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Replace className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Replace</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => onFilesChange([])}
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Remove</span>
              </Button>
            </div>
          </div>
          <object
            data={previews[0].url}
            type="application/pdf"
            className="w-full h-[260px] bg-[#ECEFF3]"
            aria-label="Uploaded PDF preview"
          >
            <div className="h-[140px] flex items-center justify-center text-[13.5px] text-[#4E5A6B] px-6 text-center">
              Preview unavailable in this viewer. Your PDF is ready to read and extract.
            </div>
          </object>
        </div>
      )}

      {/* Privacy option + primary action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <label className="inline-flex items-start gap-2.5 text-[13px] text-[#4E5A6B] cursor-pointer max-w-md">
          <input
            type="checkbox"
            checked={clearAfterExtract}
            onChange={(e) => onClearAfterExtractChange(e.target.checked)}
            className="mt-1 rounded border-[#CFD6E0] accent-[#0B7A6E]"
          />
          <span>
            Remove the attached file from this screen immediately after extraction. Documents are never saved permanently or retained by AI.
          </span>
        </label>

        <Button
          variant="primary"
          size="lg"
          disabled={isBusy || selectedFiles.length === 0}
          onClick={() => void onExtract()}
        >
          {isExtracting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Reading document…</span>
            </>
          ) : (
            <span>{mode === 'pdf' ? 'Read & extract PDF' : 'Read & extract photo'}</span>
          )}
        </Button>
      </div>
    </div>
  );
};
