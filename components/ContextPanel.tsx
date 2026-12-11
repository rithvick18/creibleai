import React, { useRef, useState } from 'react';
import { FileText, ShieldCheck, Lock, FileUp, Trash2 } from 'lucide-react';
import { MEDICAL_CONTEXT, LEGAL_CONTEXT } from '../constants';
import { extractDocumentText } from '../utils/fileParser';

interface ContextPanelProps {
  contextText: string;
  setContextText: (text: string) => void;
}

const ContextPanel: React.FC<ContextPanelProps> = ({ contextText, setContextText }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsParsing(true);
    try {
      const text = await extractDocumentText(file);
      setContextText(text);
      setLoadedFileName(file.name);
    } catch (error) {
      console.error('Error reading file:', error);
      setLoadedFileName(null);
      setUploadError(error instanceof Error ? error.message : 'Error reading file. Please try again.');
    } finally {
      setIsParsing(false);
      event.target.value = '';
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const clearContext = () => {
    setContextText('');
    setLoadedFileName(null);
    setUploadError(null);
  };
  return (
    <div className="flex flex-col h-full bg-[#0A0A0A] border-l border-[#1F1F1F] relative overflow-hidden">
      
      {/* Document Header */}
      <div className="h-16 flex items-center justify-between px-6 border-b border-[#1F1F1F] bg-[#0A0A0A]/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#1F1F1F] text-[#A1A1AA]">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-medium text-[#EDEDED]">Active Document:</h2>
            <p className="text-xs text-[#A1A1AA] truncate max-w-[180px]">
              {isParsing ? 'Extracting text...' : loadedFileName || (contextText.trim() ? 'Custom context' : 'No document loaded')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleImportClick}
            disabled={isParsing}
            className="p-2 text-[#A1A1AA] hover:text-white transition-colors disabled:opacity-40"
            title="Import document (.pdf, .txt, .md, .csv, .json)"
          >
            <FileUp className="w-5 h-5" />
          </button>
          <button 
            onClick={clearContext}
            className="p-2 text-[#A1A1AA] hover:text-white transition-colors"
            title="Clear context"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Quick Selectors */}
      <div className="flex items-center gap-2 px-6 py-3 border-b border-[#1F1F1F] bg-[#050505]">
        <button 
           onClick={() => { setContextText(MEDICAL_CONTEXT); setLoadedFileName('Medical Template'); setUploadError(null); }}
           className="text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded bg-[#1F1F1F] text-[#A1A1AA] hover:text-white border border-transparent hover:border-[#333] transition-all"
        >
          Load Medical
        </button>
        <button 
           onClick={() => { setContextText(LEGAL_CONTEXT); setLoadedFileName('Legal Template'); setUploadError(null); }}
           className="text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded bg-[#1F1F1F] text-[#A1A1AA] hover:text-white border border-transparent hover:border-[#333] transition-all"
        >
          Load Legal
        </button>
      </div>

      {uploadError && (
        <div className="px-6 py-2.5 bg-red-500/10 border-b border-red-500/20 text-xs text-red-300 flex items-center justify-between gap-2">
          <span>{uploadError}</span>
          <button onClick={() => setUploadError(null)} className="text-red-300/70 hover:text-red-200 text-[10px] uppercase font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Document Content */}
      <div className="flex-1 relative overflow-hidden group">
        <textarea
          className="w-full h-full bg-[#050505] text-[#D4D4D8] text-sm font-mono leading-relaxed p-8 focus:outline-none resize-none custom-scrollbar selection:bg-indigo-500/30"
          value={contextText}
          onChange={(e) => setContextText(e.target.value)}
          spellCheck={false}
          placeholder="Paste high-stakes document content here..."
        />
        
        {/* Context Lock Overlay Notification */}
        <div className="absolute bottom-8 left-6 right-6 z-20">
          <div className="bg-[#18181B]/90 backdrop-blur-xl border border-[#27272A] rounded-xl p-4 flex items-start gap-4 shadow-2xl shadow-black/50">
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
               <ShieldCheck className="w-6 h-6 text-blue-400" />
            </div>
            <div className="flex-1">
               <div className="flex items-center justify-between mb-1">
                 <h3 className="text-sm font-semibold text-white">Context Lock Active</h3>
                 <button className="text-[#71717A] hover:text-white">
                   <Lock className="w-3 h-3" />
                 </button>
               </div>
               <p className="text-xs text-[#A1A1AA] leading-relaxed">
                 Creíble Lock active. AI is constrained strictly to information present in this document to prevent hallucination.
               </p>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.json,.pdf"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
};

export default ContextPanel;