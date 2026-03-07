import React, { useEffect, useRef } from 'react';
import { Source } from '@/hooks/useStudio';

interface ProgramViewProps {
  activeSource: Source | null;
  onCanvasRef: (canvas: HTMLCanvasElement | null) => void;
  isRecording: boolean;
}

export function ProgramView({ activeSource, onCanvasRef, isRecording }: ProgramViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>();

  // Expose canvas ref to parent
  useEffect(() => {
    if (onCanvasRef) {
      onCanvasRef(canvasRef.current);
    }
  }, [onCanvasRef]);

  // Update hidden video source when active source changes
  useEffect(() => {
    const video = videoRef.current;
    if (video && activeSource?.stream) {
      video.srcObject = activeSource.stream;
      video.play().catch(e => console.error("Error playing video source:", e));
    } else if (video) {
      video.srcObject = null;
    }
  }, [activeSource]);

  // Animation Loop
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (canvas && video) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Clear canvas
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          if (activeSource && !video.paused && !video.ended) {
            // Calculate aspect ratio to fit (contain)
            const videoRatio = video.videoWidth / video.videoHeight || 16/9;
            const canvasRatio = canvas.width / canvas.height;
            
            let drawWidth = canvas.width;
            let drawHeight = canvas.height;
            let offsetX = 0;
            let offsetY = 0;

            if (videoRatio > canvasRatio) {
              // Video is wider than canvas
              drawHeight = drawWidth / videoRatio;
              offsetY = (canvas.height - drawHeight) / 2;
            } else {
              // Video is taller than canvas
              drawWidth = drawHeight * videoRatio;
              offsetX = (canvas.width - drawWidth) / 2;
            }

            ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
          } else if (!activeSource) {
            // Draw "NO SIGNAL"
            ctx.fillStyle = '#333';
            ctx.font = 'bold 40px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('NO SIGNAL', canvas.width / 2, canvas.height / 2);
          }
        }
      }
      
      requestRef.current = requestAnimationFrame(draw);
    };

    requestRef.current = requestAnimationFrame(draw);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [activeSource, isRecording]);

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-800">
      {/* The visible Program Monitor (Canvas) */}
      <canvas 
        ref={canvasRef}
        width={1920}
        height={1080}
        className="w-full h-full object-contain block"
      />
      
      {/* Hidden video element to source the stream */}
      <video 
        ref={videoRef}
        className="hidden"
        muted
        playsInline
        autoPlay
      />
    </div>
  );
}
