import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  FlipHorizontal2,
  RotateCcw,
  SwitchCamera,
  Upload,
  Zap,
} from 'lucide-react';
import { FilterPicker } from '../components/FilterPicker';
import { PhotoStripCanvas } from '../components/PhotoStripCanvas';
import { usePhotobooth } from '../context/PhotoboothContext';
import { SAMPLE_FOUR_CUTS } from '../data/samplePhotos';
import { useIsMobile } from '../hooks/useIsMobile';
import { getRakkaFilter } from '../utils/rakkaFilters';

type CameraStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'demo';

export const CameraStudioPage: React.FC = () => {
  const {
    selectedTemplate,
    config,
    setFilter,
    photos,
    setPhotos,
    setVideoClips,
    setVideoMirrored,
    replacePhotoAt,
    retakeTargetIndex,
    setRetakeTargetIndex,
    navigate,
  } = usePhotobooth();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrorMode, setMirrorMode] = useState<boolean>(true);
  const [flashEnabled, setFlashEnabled] = useState<boolean>(true);
  const [countdownDuration, setCountdownDuration] = useState<3 | 5 | 10>(5);

  const [capturedList, setCapturedList] = useState<string[]>(() =>
    retakeTargetIndex !== null ? [...photos] : []
  );
  const [isShooting, setIsShooting] = useState<boolean>(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [demoPoseIdx, setDemoPoseIdx] = useState<number>(0);
  const [captureHint, setCaptureHint] = useState<string>('');

  const totalShots = selectedTemplate.slotsCount ?? 4;
  const isSingleRetake = retakeTargetIndex !== null;
  const isCaptureComplete = capturedList.length >= totalShots;
  const isMobile = useIsMobile();
  const activeFilter = getRakkaFilter(config.filterId);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment' = facingMode) => {
      stopStream();
      setCameraStatus('requesting');
      setErrorMsg('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('denied');
        setErrorMsg('Trình duyệt không hỗ trợ webcam trực tiếp.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('active');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Chưa có quyền camera.';
        setCameraStatus('denied');
        setErrorMsg(message);
      }
    },
    [facingMode, stopStream]
  );

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  useEffect(() => {
    if (cameraStatus !== 'demo') return;
    const timer = window.setInterval(() => {
      setDemoPoseIdx((p) => (p + 1) % SAMPLE_FOUR_CUTS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [cameraStatus]);

  const captureSingleFrame = useCallback(
    (shotIdx: number): string => {
      if (cameraStatus === 'active' && videoRef.current && videoRef.current.videoWidth > 0) {
        const video = videoRef.current;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const targetRatio = 4 / 3;
        let sx = 0;
        let sy = 0;
        let sw = vw;
        let sh = vh;
        if (vw / vh > targetRatio) {
          sw = vh * targetRatio;
          sx = (vw - sw) / 2;
        } else {
          sh = vw / targetRatio;
          sy = (vh - sh) / 2;
        }

        const canvas = document.createElement('canvas');
        canvas.width = 960;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (mirrorMode) {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          return canvas.toDataURL('image/jpeg', 0.92);
        }
      }

      return SAMPLE_FOUR_CUTS[shotIdx % SAMPLE_FOUR_CUTS.length];
    },
    [cameraStatus, mirrorMode]
  );

  const triggerFlash = useCallback(() => {
    if (!flashEnabled) return;
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 420);
  }, [flashEnabled]);

  const recordClipDuringCountdown = useCallback(
    (seconds: number): Promise<string | null> => {
      return new Promise((resolve) => {
        const stream = streamRef.current;
        if (
          cameraStatus !== 'active' ||
          !stream ||
          typeof MediaRecorder === 'undefined'
        ) {
          window.setTimeout(() => resolve(null), seconds * 1000);
          return;
        }

        let recorder: MediaRecorder | null = null;
        const chunks: BlobPart[] = [];
        const clipStartDelay = Math.max(0, (seconds - 2) * 1000);

        const startRecTimer = window.setTimeout(() => {
          try {
            recorder = new MediaRecorder(stream);
            recorder.ondataavailable = (e) => {
              if (e.data && e.data.size > 0) chunks.push(e.data);
            };
            recorder.start(100);
          } catch {
            recorder = null;
          }
        }, clipStartDelay);

        window.setTimeout(() => {
          window.clearTimeout(startRecTimer);
          if (recorder && recorder.state !== 'inactive') {
            recorder.onstop = () => {
              const blob = new Blob(chunks, { type: recorder?.mimeType || 'video/webm' });
              resolve(URL.createObjectURL(blob));
            };
            recorder.stop();
          } else {
            resolve(null);
          }
        }, seconds * 1000);
      });
    },
    [cameraStatus]
  );

  const runCaptureSequence = async () => {
    if (isShooting) return;
    if (cameraStatus === 'idle' || cameraStatus === 'denied') {
      setCameraStatus('demo');
    }

    setIsShooting(true);

    const runCountdownWithClip = (seconds: number): Promise<string | null> => {
      let rem = seconds;
      setCountdownValue(rem);
      const interval = window.setInterval(() => {
        rem -= 1;
        if (rem <= 0) {
          window.clearInterval(interval);
          setCountdownValue(null);
        } else {
          setCountdownValue(rem);
        }
      }, 1000);

      return recordClipDuringCountdown(seconds);
    };

    if (isSingleRetake && retakeTargetIndex !== null) {
      const clipUrl = await runCountdownWithClip(countdownDuration);
      triggerFlash();
      const frame = captureSingleFrame(retakeTargetIndex);
      replacePhotoAt(retakeTargetIndex, frame);
      setVideoMirrored(mirrorMode);
      if (clipUrl) {
        setVideoClips((prev) => {
          const next = [...prev];
          next[retakeTargetIndex] = clipUrl;
          return next;
        });
      }
      setCapturedList((prev) => {
        const copy = [...prev];
        copy[retakeTargetIndex] = frame;
        return copy;
      });
      setIsShooting(false);
      setRetakeTargetIndex(null);
      window.setTimeout(() => navigate('editor'), 450);
      return;
    }

    const startIndex = capturedList.length >= totalShots ? 0 : capturedList.length;
    const workingPhotos = startIndex === 0 ? [] : [...capturedList];
    const workingClips: (string | null)[] = [null, null, null, null];
    if (startIndex === 0) {
      setCapturedList([]);
    }

    for (let i = startIndex; i < totalShots; i++) {
      const clipUrl = await runCountdownWithClip(countdownDuration);
      triggerFlash();
      const frame = captureSingleFrame(i);
      workingPhotos.push(frame);
      workingClips[i] = clipUrl;
      setCapturedList([...workingPhotos]);
      await new Promise((r) => window.setTimeout(r, 550));
    }

    setPhotos(workingPhotos);
    setVideoClips(workingClips);
    setVideoMirrored(mirrorMode);
    setIsShooting(false);
    window.setTimeout(() => navigate('editor'), 550);
  };

  const handleResetSession = () => {
    setCapturedList([]);
    setVideoClips([null, null, null, null]);
    setRetakeTargetIndex(null);
  };

  const handleUploadSlot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files)
      .slice(0, totalShots)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setCapturedList((prev) => {
              const next = [...prev, reader.result as string].slice(0, totalShots);
              if (next.length >= totalShots) {
                setPhotos(next);
                setVideoClips([null, null, null, null]);
              }
              return next;
            });
          }
        };
        reader.readAsDataURL(file);
      });
  };

  return (
    <div className="min-h-screen lg:flex lg:items-center lg:justify-center pb-24 lg:pb-0">
      <div className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 lg:py-8 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-7 items-center">
          {/* LEFT: Clean 4:3 Camera Viewfinder */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] sm:rounded-[28px] bg-[#181A1F] shadow-[0_18px_45px_-16px_rgba(24,42,88,0.22)] flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ filter: activeFilter.cssFilter || undefined }}
                className={`h-full w-full object-cover ${
                  cameraStatus === 'active' ? 'block' : 'hidden'
                } ${mirrorMode ? '-scale-x-100' : ''}`}
              />

              {cameraStatus === 'demo' && (
                <img
                  src={SAMPLE_FOUR_CUTS[demoPoseIdx]}
                  alt="Demo camera"
                  style={{ filter: activeFilter.cssFilter || undefined }}
                  className={`h-full w-full object-cover ${
                    mirrorMode ? '-scale-x-100' : ''
                  }`}
                />
              )}

              {(cameraStatus === 'idle' ||
                cameraStatus === 'requesting' ||
                cameraStatus === 'denied') && (
                <div className="flex flex-col items-center justify-center p-5 pb-16 sm:p-6 text-center text-white max-w-sm space-y-3 sm:space-y-4">
                  <Camera className="h-9 w-9 text-white/80" />
                  <p className="text-sm text-white/80">
                    {cameraStatus === 'denied'
                      ? errorMsg || 'Chưa có quyền truy cập camera.'
                      : cameraStatus === 'requesting'
                        ? 'Đang mở camera...'
                        : 'Mở camera để chụp hoặc dùng chế độ Demo / tải ảnh lên.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="rounded-full bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1A3C8F]"
                    >
                      Mở Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraStatus('demo')}
                      className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#181A1F] hover:bg-[#F3F4F6]"
                    >
                      Dùng Demo
                    </button>
                  </div>
                </div>
              )}

              {/* Countdown Overlay */}
              {countdownValue !== null && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#181A1F]/30">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-4xl font-semibold text-[#181A1F] shadow-xl animate-pop-in">
                    {countdownValue}
                  </div>
                </div>
              )}

              {flashActive && (
                <div className="pointer-events-none absolute inset-0 bg-white animate-flash-burst z-30" />
              )}

              {/* Minimal Shutter Bar */}
              <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-4 px-4">
                <button
                  type="button"
                  onClick={() => setMirrorMode((m) => !m)}
                  title="Lật gương"
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    mirrorMode ? 'bg-white text-[#181A1F]' : 'bg-white/25 text-white'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  disabled={isShooting}
                  onClick={runCaptureSequence}
                  aria-label="Chụp ảnh"
                  className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-white transition-transform ${
                    isShooting
                      ? 'bg-[#FBC5EC] scale-95 cursor-wait'
                      : 'bg-[#1A3C8F] hover:scale-105'
                  }`}
                >
                  <Camera className="h-6 w-6 text-white" />
                </button>

                <button
                  type="button"
                  onClick={() => setFlashEnabled((f) => !f)}
                  title="Flash"
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    flashEnabled ? 'bg-[#FFDCA8] text-[#181A1F]' : 'bg-white/25 text-white'
                  }`}
                >
                  <Zap className="h-4 w-4" />
                </button>

                {cameraStatus === 'active' && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = facingMode === 'user' ? 'environment' : 'user';
                      setFacingMode(next);
                      startCamera(next);
                    }}
                    title="Đổi camera"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25 text-white hover:bg-white/35 transition-colors"
                  >
                    <SwitchCamera className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Single Clean Pure-White Card matching Page 1 */}
          <div className="lg:col-span-6 rounded-[24px] sm:rounded-[28px] bg-white p-4 sm:p-8 shadow-[0_18px_45px_-16px_rgba(24,42,88,0.16)] space-y-4 sm:space-y-5">
            {/* Header inside card */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('templates')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]"
                  title="Quay lại chọn khung"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#181A1F]">
                    Chụp {totalShots} Tấm Ảnh
                  </h1>
                  <p className="text-xs text-[#646B78]">
                    {selectedTemplate.name} • {Math.min(capturedList.length, totalShots)}/{totalShots} ảnh
                  </p>
                </div>
              </div>
            </div>

            {/* Controls + Live Frame Preview (always side-by-side so mobile stays compact) */}
            <div className="grid grid-cols-[1fr_auto] gap-3 sm:gap-5 items-center">
              <div className="min-w-0 space-y-4">
                {/* Timer Row */}
                <div className="space-y-1.5">
                  <div className="text-[13px] font-medium text-[#181A1F]">Hẹn giờ</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([3, 5, 10] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={isShooting}
                        onClick={() => setCountdownDuration(sec)}
                        className={`rounded-full py-1.5 text-xs font-medium transition-colors ${
                          countdownDuration === sec
                            ? 'bg-[#181A1F] text-white'
                            : 'bg-[#F3F4F6] text-[#646B78] hover:text-[#181A1F]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Source / Actions Row */}
                <div className="space-y-1.5">
                  <div className="text-[13px] font-medium text-[#181A1F]">Nguồn</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        cameraStatus === 'active'
                          ? 'bg-[#1A3C8F] text-white'
                          : 'bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]'
                      }`}
                    >
                      Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraStatus('demo')}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        cameraStatus === 'demo'
                          ? 'bg-[#1A3C8F] text-white'
                          : 'bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]'
                      }`}
                    >
                      Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#181A1F] hover:bg-[#E5E7EB]"
                    >
                      <Upload className="h-3 w-3" />
                      Tải ảnh
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('templates')}
                      className="rounded-full bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#181A1F] hover:bg-[#E5E7EB]"
                    >
                      Đổi khung
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleUploadSlot}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Live Selected Frame Filling Preview */}
              <div className="flex items-center justify-center rounded-[18px] sm:rounded-[20px] bg-[#D7E4F9]/45 p-2 sm:p-2.5">
                <PhotoStripCanvas
                  photos={capturedList}
                  config={{ ...config, stickers: [], texts: [] }}
                  widthPx={isMobile ? 64 : 78}
                  allowEmptySlots
                />
              </div>
            </div>

            {/* Easy Visual Category Filter Grid */}
            <FilterPicker
              selectedFilterId={config.filterId}
              previewImageUrl={capturedList[0] ?? SAMPLE_FOUR_CUTS[demoPoseIdx]}
              onSelectFilter={setFilter}
              maxHeightClass="max-h-[196px]"
            />

            {/* Capture Reminder Banner */}
            {captureHint && !isCaptureComplete && (
              <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-medium text-amber-800 animate-pop-in">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{captureHint}</span>
              </div>
            )}

            {/* Card Footer (fixed bottom bar on mobile) */}
            <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E9F2] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 lg:static lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:pt-3">
              <button
                type="button"
                disabled={isShooting}
                onClick={() => {
                  setCaptureHint('');
                  handleResetSession();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-4 py-2.5 text-xs font-medium text-[#181A1F] hover:bg-[#E5E7EB] disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chụp lại
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isShooting) {
                    setCaptureHint('Đang trong quá trình chụp ảnh, vui lòng đợi hoàn tất.');
                    return;
                  }
                  if (!isCaptureComplete) {
                    setCaptureHint(
                      `Bạn cần chụp đủ ${totalShots} ảnh (hiện tại ${capturedList.length}/${totalShots}) rồi mới qua bước chọn Sticker.`
                    );
                    return;
                  }
                  const filled = [...capturedList];
                  while (filled.length < 4) {
                    filled.push(capturedList[filled.length % capturedList.length] ?? SAMPLE_FOUR_CUTS[0]);
                  }
                  setPhotos(filled);
                  navigate('editor');
                }}
                className={`flex-1 sm:flex-initial justify-center inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors active:scale-[0.98] ${
                  isCaptureComplete && !isShooting
                    ? 'bg-[#1A3C8F] hover:bg-[#142F73]'
                    : 'bg-[#1A3C8F]/55 hover:bg-[#1A3C8F]/70'
                }`}
              >
                Chọn Sticker
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
