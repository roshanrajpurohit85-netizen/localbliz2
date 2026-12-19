import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { Button } from '../ds';

interface VoiceRecorderPanelProps {
  disabled?: boolean;
  isTranscribing: boolean;
  isExtracting: boolean;
  transcript: string;
  onTranscriptChange: (next: string) => void;
  languageHint: string;
  onLanguageHintChange: (next: string) => void;
  onTranscribeAudio: (blob: Blob) => Promise<void>;
  onExtractTranscript: () => Promise<void>;
  maxAudioBytes: number;
  errorMessage: string | null;
}

const LANGUAGE_OPTIONS = [
  { value: '', label: 'Auto (EN / हिं / मराठी)' },
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)' },
  { value: 'Marathi', label: 'Marathi (मराठी)' },
  { value: 'Hinglish', label: 'Hinglish' },
];

const EXAMPLE_PROMPTS = [
  '“Last month sales were ₹4,20,000, rent ₹45,000, staff salary ₹68,000, and stock purchase ₹1,85,000.”',
  '“Pichhle mahine do lakh bees hazaar ki bikri hui, kiraya pachchees hazaar aur bijli paanch hazaar.”',
  '“May 2026: total sales one lakh twenty thousand, spent fifty thousand.”',
];

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VoiceRecorderPanel: React.FC<VoiceRecorderPanelProps> = ({
  disabled = false,
  isTranscribing,
  isExtracting,
  transcript,
  onTranscriptChange,
  languageHint,
  onLanguageHintChange,
  onTranscribeAudio,
  onExtractTranscript,
  maxAudioBytes,
  errorMessage,
}) => {
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'recorded'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stopTracksAndAnalyser = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopTracksAndAnalyser();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      if (!analyserRef.current || !canvasRef.current) return;
      rafRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const gap = 4;
      const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);
      const step = Math.max(1, Math.floor(bufferLength / barCount));

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i * step] ?? 0;
        const normalized = Math.max(0.08, val / 255);
        const barHeight = Math.max(6, normalized * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;
        ctx.fillStyle = val > 25 ? '#13B8A6' : '#CFD6E0';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }
    };
    render();
  };

  const startRecording = async () => {
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone recording is not supported in this browser. You can type your update below instead.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setMicError('Audio recording is unavailable in this browser. You can type your update below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenType = preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || chosenType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size > maxAudioBytes) {
          setMicError('Recording exceeded the 20 MB limit. Please record a shorter clip.');
          setAudioBlob(null);
          setRecordingState('idle');
        } else if (blob.size > 0) {
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          setAudioBlob(blob);
          setAudioUrl(URL.createObjectURL(blob));
          setRecordingState('recorded');
        } else {
          setRecordingState('idle');
        }
        stopTracksAndAnalyser();
      };

      // Live Web Audio waveform analyser
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 128;
          source.connect(analyser);
          audioCtxRef.current = audioCtx;
          analyserRef.current = analyser;
          drawWaveform();
        }
      } catch {
        // Recording still works without waveform visualization
      }

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setElapsedSec(0);
      setRecordingState('recording');
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopTracksAndAnalyser();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicError(
          'Microphone permission was denied. Enable microphone access in your browser settings, or type your numbers in the box below.'
        );
      } else if (name === 'NotFoundError') {
        setMicError('No microphone was found on this device. You can type your numbers below instead.');
      } else {
        setMicError('Could not start recording. You can type your sales and expenses directly below.');
      }
    }
  };

  const pauseOrResume = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRecordingState('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
      setRecordingState('recording');
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const deleteRecording = () => {
    stopTracksAndAnalyser();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setElapsedSec(0);
    setRecordingState('idle');
    setMicError(null);
  };

  const isBusy = disabled || isTranscribing || isExtracting;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-[26px] sm:text-[30px] leading-[1.12] text-[#10131B] font-normal">
            Tell us how your business performed.
          </h2>
          <p className="text-[14px] text-[#4E5A6B] mt-1">
            Speak naturally in English, Hindi, Marathi, or Hinglish. Indian amounts like “one lakh twenty thousand” or “पाँच हजार” are preserved.
          </p>
        </div>

        <label className="flex flex-col gap-1 shrink-0 min-w-[190px]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5D697A]">
            Language hint
          </span>
          <select
            value={languageHint}
            onChange={(e) => onLanguageHintChange(e.target.value)}
            disabled={isBusy}
            className="h-10 px-3 rounded-[8px] border border-[#CFD6E0] bg-white text-[13.5px] text-[#10131B] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/30 focus:border-[#0B7A6E]"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Recorder Stage */}
      <div className="rounded-[16px] border border-[#E2E6EC] bg-[#F5F6F8] p-6 sm:p-8 flex flex-col items-center text-center gap-5">
        {recordingState === 'idle' && (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void startRecording()}
              aria-label="Start recording"
              className="w-20 h-20 rounded-full bg-[#0B7A6E] text-white inline-flex items-center justify-center shadow-[0_6px_0_#085A51] hover:brightness-105 active:translate-y-[4px] active:shadow-[0_2px_0_#085A51] transition-transform duration-[140ms] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Mic className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="space-y-1">
              <div className="text-[15px] font-semibold text-[#10131B]">
                Start recording
              </div>
              <div className="text-[13px] text-[#4E5A6B]">
                Microphone is requested only when you press record. Audio only.
              </div>
            </div>
          </>
        )}

        {(recordingState === 'recording' || recordingState === 'paused') && (
          <>
            <div className="w-full max-w-md space-y-3">
              <div className="flex items-center justify-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#B03632]">
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-[#D9534F] ${
                    recordingState === 'recording' ? 'opacity-100' : 'opacity-40'
                  }`}
                  aria-hidden="true"
                />
                <span>{recordingState === 'recording' ? 'Recording' : 'Paused'}</span>
                <span className="tabular-nums text-[#10131B] ml-2 font-mono text-[13px]">
                  {formatTimer(elapsedSec)}
                </span>
              </div>
              <canvas
                ref={canvasRef}
                width={380}
                height={56}
                className="w-full h-14 rounded-[10px] bg-white border border-[#E2E6EC] px-2"
                aria-label="Live audio waveform"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button variant="secondary" size="md" onClick={pauseOrResume}>
                {recordingState === 'recording' ? (
                  <>
                    <Pause className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Resume</span>
                  </>
                )}
              </Button>
              <Button variant="dark" size="md" onClick={stopRecording}>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop recording</span>
              </Button>
            </div>
          </>
        )}

        {recordingState === 'recorded' && audioUrl && audioBlob && (
          <div className="w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between gap-2 text-[13px] text-[#4E5A6B]">
              <span className="font-medium text-[#10131B]">
                Voice note ready ({formatTimer(elapsedSec)})
              </span>
              <span className="tabular-nums text-[12px]">
                {(audioBlob.size / 1024).toFixed(0)} KB
              </span>
            </div>
            <audio controls src={audioUrl} className="w-full h-10" />
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                variant="secondary"
                size="md"
                disabled={isBusy}
                onClick={() => void onTranscribeAudio(audioBlob)}
              >
                {isTranscribing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Transcribing…</span>
                  </>
                ) : (
                  <span>Transcribe audio</span>
                )}
              </Button>
              <Button variant="ghost" size="md" disabled={isBusy} onClick={deleteRecording}>
                <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Delete</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => {
                  deleteRecording();
                  void startRecording();
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Re-record</span>
              </Button>
            </div>
          </div>
        )}

        {(micError || errorMessage) && (
          <div
            role="alert"
            className="w-full max-w-lg rounded-[10px] border border-[#F2C3C1] bg-[#FDECEC] px-4 py-3 text-left flex items-start gap-2.5 text-[13px] text-[#B03632]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{micError || errorMessage}</span>
          </div>
        )}
      </div>

      {/* Editable Transcript */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="smart-entry-transcript"
            className="text-[13.5px] font-semibold text-[#10131B]"
          >
            Transcript (review or type directly)
          </label>
          {transcript.trim() && (
            <button
              type="button"
              onClick={() => onTranscriptChange('')}
              disabled={isBusy}
              className="text-[12px] text-[#5D697A] hover:text-[#10131B] cursor-pointer"
            >
              Clear text
            </button>
          )}
        </div>
        <textarea
          id="smart-entry-transcript"
          rows={4}
          value={transcript}
          disabled={isBusy}
          onChange={(e) => onTranscriptChange(e.target.value)}
          placeholder="Your transcribed speech appears here. You can edit any number or word before extracting, or type a quick update directly."
          className="w-full rounded-[12px] border border-[#CFD6E0] bg-white px-4 py-3 text-[14.5px] leading-[1.6] text-[#10131B] placeholder:text-[#5D697A] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/30 focus:border-[#0B7A6E] disabled:bg-[#ECEFF3]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5D697A]">
            <span className="font-medium text-[#4E5A6B]">Try phrasing:</span>
            {EXAMPLE_PROMPTS.map((sample, i) => (
              <button
                key={i}
                type="button"
                disabled={isBusy}
                onClick={() => onTranscriptChange(sample.replace(/^[“"]|[”"]$/g, ''))}
                className="text-left underline decoration-[#CFD6E0] underline-offset-2 hover:text-[#0B7A6E] cursor-pointer"
              >
                Example {i + 1}
              </button>
            ))}
          </div>

          <Button
            variant="primary"
            size="lg"
            disabled={isBusy || !transcript.trim()}
            onClick={() => void onExtractTranscript()}
          >
            {isExtracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Extracting entries…</span>
              </>
            ) : (
              <span>Extract financial entries</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
