import React from 'react';
import { useStudio } from '@/hooks/useStudio';
import { ProgramView } from './ProgramView';
import { SourceCard } from './SourceCard';
import { Camera, Monitor, Download, Circle, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StudioLayout() {
  const {
    sources,
    activeSourceId,
    isRecording,
    canvasRef,
    addCameraSource,
    addScreenSource,
    removeSource,
    switchSource,
    startRecording,
    stopRecording,
    downloadRecording,
    hasRecording
  } = useStudio();

  const activeSource = sources.find(s => s.id === activeSourceId) || null;

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-white overflow-hidden font-sans">
      {/* Header */}
      <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-4 bg-zinc-900/50 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Monitor size={18} className="text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">StreamSwitch</h1>
        </div>
        
        <div className="flex items-center gap-4">
          {isRecording && (
            <div className="flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-red-500">RECORDING</span>
            </div>
          )}
          <div className="text-zinc-400 text-sm font-mono">
            {new Date().toLocaleTimeString()}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left: Program View (The Stage) */}
        <div className="flex-1 p-4 lg:p-6 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Program Monitor</h2>
            <div className="flex gap-2">
                {!isRecording ? (
                    <button 
                        onClick={startRecording}
                        disabled={!activeSource}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full font-medium transition-all"
                    >
                        <Circle size={16} fill="currentColor" />
                        Start Recording
                    </button>
                ) : (
                    <button 
                        onClick={stopRecording}
                        className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-full font-medium transition-all border border-zinc-700"
                    >
                        <Square size={16} fill="currentColor" />
                        Stop
                    </button>
                )}
                
                {hasRecording && !isRecording && (
                    <button 
                        onClick={downloadRecording}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-medium transition-all"
                    >
                        <Download size={16} />
                        Download
                    </button>
                )}
            </div>
          </div>
          
          <div className="flex-1 flex items-center justify-center min-h-[300px]">
            <ProgramView 
                activeSource={activeSource} 
                onCanvasRef={(ref) => { canvasRef.current = ref; }}
                isRecording={isRecording}
            />
          </div>
        </div>

        {/* Right/Bottom: Sources Grid */}
        <div className="lg:w-96 border-t lg:border-t-0 lg:border-l border-zinc-800 bg-zinc-900/30 flex flex-col">
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Sources</h2>
            <div className="flex gap-2">
                <button 
                    onClick={addCameraSource}
                    className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 hover:text-white transition-colors"
                    title="Add Camera"
                >
                    <Camera size={18} />
                </button>
                <button 
                    onClick={addScreenSource}
                    className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 hover:text-white transition-colors"
                    title="Share Screen"
                >
                    <Monitor size={18} />
                </button>
                {/* 
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 hover:text-white transition-colors"
                    title="Add Media"
                >
                    <Upload size={18} />
                </button>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="video/*,image/*" 
                    onChange={handleFileUpload}
                />
                */}
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                {sources.map((source) => (
                    <SourceCard
                        key={source.id}
                        {...source}
                        isActive={activeSourceId === source.id}
                        onClick={() => switchSource(source.id)}
                        onRemove={() => removeSource(source.id)}
                    />
                ))}
                
                {sources.length === 0 && (
                    <div className="col-span-2 lg:col-span-1 border-2 border-dashed border-zinc-800 rounded-lg p-8 flex flex-col items-center justify-center text-zinc-500 gap-2">
                        <p>No sources added</p>
                        <p className="text-xs text-center">Click the buttons above to add a camera or screen share.</p>
                    </div>
                )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
