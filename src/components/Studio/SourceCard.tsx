import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { X, Mic, MicOff } from 'lucide-react';

interface SourceCardProps {
  id: string;
  label: string;
  type: 'camera' | 'screen' | 'video' | 'image';
  stream?: MediaStream;
  isActive: boolean;
  onClick: () => void;
  onRemove: () => void;
}

export function SourceCard({ id, label, type, stream, isActive, onClick, onRemove }: SourceCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div 
      className={cn(
        "relative aspect-video bg-black rounded-lg overflow-hidden cursor-pointer border-2 transition-all group",
        isActive ? "border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]" : "border-zinc-800 hover:border-zinc-600"
      )}
      onClick={onClick}
    >
      {/* Video Preview */}
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      )}
      
      {/* Label Overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 flex justify-between items-center backdrop-blur-sm">
        <span className="text-xs font-medium text-white truncate">{label}</span>
        <div className="flex gap-2">
           {/* Remove Button */}
           <button 
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="p-1 hover:bg-white/20 rounded-full text-white/70 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Active Indicator */}
      {isActive && (
        <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
          LIVE
        </div>
      )}
    </div>
  );
}
