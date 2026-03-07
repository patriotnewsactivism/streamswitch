import { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export type SourceType = 'camera' | 'screen' | 'video' | 'image';

export interface Source {
  id: string;
  type: SourceType;
  label: string;
  stream?: MediaStream;
  url?: string;
  isActive: boolean;
  muted: boolean;
}

export function useStudio() {
  const [sources, setSources] = useState<Source[]>([]);
  const [activeSourceId, setActiveSourceId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);

  // Audio Mixing Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const sourceNodesRef = useRef<Map<string, MediaStreamAudioSourceNode>>(new Map());
  const gainNodesRef = useRef<Map<string, GainNode>>(new Map());

  // Initialize Audio Context
  const initAudio = () => {
    if (!audioContextRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      audioContextRef.current = ctx;
      audioDestinationRef.current = dest;
    }
    return { ctx: audioContextRef.current, dest: audioDestinationRef.current };
  };

  const connectAudio = (id: string, stream: MediaStream) => {
    const { ctx, dest } = initAudio();
    if (!ctx || !dest) return;

    if (stream.getAudioTracks().length > 0) {
      const sourceNode = ctx.createMediaStreamSource(stream);
      const gainNode = ctx.createGain();
      
      sourceNode.connect(gainNode);
      gainNode.connect(dest);
      
      // Default to muted unless it's the first source (which becomes active immediately)
      // We will update gains in useEffect
      gainNode.gain.value = 0;

      sourceNodesRef.current.set(id, sourceNode);
      gainNodesRef.current.set(id, gainNode);
    }
  };

  const disconnectAudio = (id: string) => {
    const sourceNode = sourceNodesRef.current.get(id);
    const gainNode = gainNodesRef.current.get(id);
    
    if (sourceNode) sourceNode.disconnect();
    if (gainNode) gainNode.disconnect();
    
    sourceNodesRef.current.delete(id);
    gainNodesRef.current.delete(id);
  };

  // Update Audio Gains when active source changes (Audio Follows Video)
  useEffect(() => {
    gainNodesRef.current.forEach((gainNode, id) => {
      // Linear ramp to avoid clicks
      const currentTime = audioContextRef.current?.currentTime || 0;
      if (id === activeSourceId) {
        gainNode.gain.setTargetAtTime(1, currentTime, 0.1);
      } else {
        gainNode.gain.setTargetAtTime(0, currentTime, 0.1);
      }
    });
  }, [activeSourceId]);

  const addCameraSource = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const newSource: Source = {
        id: uuidv4(),
        type: 'camera',
        label: `Camera ${sources.length + 1}`,
        stream,
        isActive: false,
        muted: false,
      };
      
      connectAudio(newSource.id, stream);
      
      setSources((prev) => [...prev, newSource]);
      if (!activeSourceId) setActiveSourceId(newSource.id);
    } catch (err) {
      console.error("Error accessing camera:", err);
    }
  };

  const addScreenSource = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const newSource: Source = {
        id: uuidv4(),
        type: 'screen',
        label: `Screen ${sources.length + 1}`,
        stream,
        isActive: false,
        muted: false,
      };
      
      connectAudio(newSource.id, stream);

      setSources((prev) => [...prev, newSource]);
      if (!activeSourceId) setActiveSourceId(newSource.id);
      
      stream.getVideoTracks()[0].onended = () => {
        removeSource(newSource.id);
      };
    } catch (err) {
      console.error("Error accessing screen:", err);
    }
  };

  const removeSource = (id: string) => {
    setSources((prev) => {
      const source = prev.find((s) => s.id === id);
      if (source?.stream) {
        source.stream.getTracks().forEach((track) => track.stop());
      }
      disconnectAudio(id);

      const newSources = prev.filter((s) => s.id !== id);
      if (activeSourceId === id && newSources.length > 0) {
        setActiveSourceId(newSources[0].id);
      } else if (newSources.length === 0) {
        setActiveSourceId(null);
      }
      return newSources;
    });
  };

  const switchSource = (id: string) => {
    setActiveSourceId(id);
  };

  const mimeTypeRef = useRef<string>('video/webm');

  // ...

  const startRecording = () => {
    if (!canvasRef.current) return;
    
    // Resume AudioContext if suspended
    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }

    const stream = canvasRef.current.captureStream(30); // 30 FPS
    
    // Add mixed audio track
    if (audioDestinationRef.current) {
      const mixedAudioTrack = audioDestinationRef.current.stream.getAudioTracks()[0];
      if (mixedAudioTrack) {
        stream.addTrack(mixedAudioTrack);
      }
    }

    let mimeType = 'video/webm;codecs=vp9';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/mp4'; // Safari fallback
        if (!MediaRecorder.isTypeSupported(mimeType)) {
             console.error("No supported mime type found for MediaRecorder");
             return;
        }
      }
    }
    
    mimeTypeRef.current = mimeType;

    const mediaRecorder = new MediaRecorder(stream, { mimeType });
    mediaRecorderRef.current = mediaRecorder;
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        setRecordedChunks((prev) => [...prev, event.data]);
      }
    };
    
    mediaRecorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const downloadRecording = () => {
    if (recordedChunks.length === 0) return;
    const blob = new Blob(recordedChunks, { type: mimeTypeRef.current });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    document.body.appendChild(a);
    a.style.display = 'none';
    a.href = url;
    // Extract extension from mimeType
    const ext = mimeTypeRef.current.split('/')[1].split(';')[0];
    a.download = `recording-${new Date().toISOString()}.${ext}`;
    a.click();
    window.URL.revokeObjectURL(url);
    setRecordedChunks([]);
  };

  return {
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
    hasRecording: recordedChunks.length > 0,
  };
}
