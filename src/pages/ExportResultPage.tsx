import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { PhotoStripCanvas } from '../components/PhotoStripCanvas';
import { usePhotobooth } from '../context/PhotoboothContext';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  renderStripGifBlob,
  renderStripToDataUrl,
  renderStripVideoBlob,
  type RenderedVideoResult,
} from '../utils/stripRenderer';

export const ExportResultPage: React.FC = () => {
  const {
    photos,
    videoClips,
    videoMirrored,
    config,
    selectedTemplate,
    startNewPhotoboothSession,
    navigate,
  } = usePhotobooth();

  const isMobile = useIsMobile();
  const [previewMode, setPreviewMode] = useState<'photo' | 'video' | 'gif'>('photo');
  const [flipHorizontal, setFlipHorizontal] = useState<boolean>(false);
  const [flipVertical, setFlipVertical] = useState<boolean>(false);
  const [renderedVideo, setRenderedVideo] = useState<{
    result: RenderedVideoResult;
    flipH: boolean;
    flipV: boolean;
  } | null>(null);
  const [renderedGif, setRenderedGif] = useState<{
    result: RenderedVideoResult;
    flipH: boolean;
    flipV: boolean;
  } | null>(null);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    return () => {
      if (renderedVideo?.result.url) {
        URL.revokeObjectURL(renderedVideo.result.url);
      }
    };
  }, [renderedVideo]);

  useEffect(() => {
    return () => {
      if (renderedGif?.result.url) {
        URL.revokeObjectURL(renderedGif.result.url);
      }
    };
  }, [renderedGif]);

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPhoto = async (format: 'png' | 'jpg') => {
    setStatus('loading');
    setStatusMessage(`Đang xuất ảnh ${format.toUpperCase()}...`);
    try {
      const dataUrl = await renderStripToDataUrl(photos, config, {
        highRes: true,
        format: format === 'jpg' ? 'image/jpeg' : 'image/png',
        quality: 0.96,
      });
      triggerDownload(dataUrl, `image.${format}`);
      setStatus('success');
      setStatusMessage(`Đã tải xuống ảnh ${format.toUpperCase()}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất ảnh thất bại.';
      setStatus('error');
      setStatusMessage(msg);
    }
  };

  const ensureVideoRendered = async (
    flipH = flipHorizontal,
    flipV = flipVertical
  ): Promise<RenderedVideoResult> => {
    if (
      renderedVideo &&
      renderedVideo.flipH === flipH &&
      renderedVideo.flipV === flipV
    ) {
      return renderedVideo.result;
    }
    setVideoProgress(0);
    const result = await renderStripVideoBlob(
      photos,
      config,
      videoClips,
      (pct) => {
        setVideoProgress(pct);
      },
      { flipHorizontal: flipH, flipVertical: flipV, matchPhotoMirror: videoMirrored }
    );
    setRenderedVideo({ result, flipH, flipV });
    return result;
  };

  const ensureGifRendered = async (
    flipH = flipHorizontal,
    flipV = flipVertical
  ): Promise<RenderedVideoResult> => {
    if (
      renderedGif &&
      renderedGif.flipH === flipH &&
      renderedGif.flipV === flipV
    ) {
      return renderedGif.result;
    }
    setVideoProgress(0);
    const result = await renderStripGifBlob(
      photos,
      config,
      videoClips,
      (pct) => {
        setVideoProgress(pct);
      },
      { flipHorizontal: flipH, flipVertical: flipV, matchPhotoMirror: videoMirrored }
    );
    setRenderedGif({ result, flipH, flipV });
    return result;
  };

  const handleSwitchToVideoPreview = async (
    flipH = flipHorizontal,
    flipV = flipVertical
  ) => {
    setPreviewMode('video');
    if (
      renderedVideo &&
      renderedVideo.flipH === flipH &&
      renderedVideo.flipV === flipV
    ) {
      return;
    }
    setStatus('loading');
    setStatusMessage('Đang tạo bản xem trước video...');
    try {
      await ensureVideoRendered(flipH, flipV);
      setStatus('success');
      setStatusMessage('Video đã sẵn sàng.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo video trên trình duyệt này.';
      setStatus('error');
      setStatusMessage(msg);
      setPreviewMode('photo');
    }
  };

  const handleSwitchToGifPreview = async (
    flipH = flipHorizontal,
    flipV = flipVertical
  ) => {
    setPreviewMode('gif');
    if (
      renderedGif &&
      renderedGif.flipH === flipH &&
      renderedGif.flipV === flipV
    ) {
      return;
    }
    setStatus('loading');
    setStatusMessage('Đang tạo bản xem trước GIF...');
    try {
      await ensureGifRendered(flipH, flipV);
      setStatus('success');
      setStatusMessage('GIF đã sẵn sàng.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo GIF trên trình duyệt này.';
      setStatus('error');
      setStatusMessage(msg);
      setPreviewMode('photo');
    }
  };

  const handleToggleFlip = (axis: 'horizontal' | 'vertical') => {
    if (status === 'loading') return;
    const nextH = axis === 'horizontal' ? !flipHorizontal : flipHorizontal;
    const nextV = axis === 'vertical' ? !flipVertical : flipVertical;
    setFlipHorizontal(nextH);
    setFlipVertical(nextV);
    setRenderedVideo(null);
    setRenderedGif(null);
    if (previewMode === 'video') {
      void handleSwitchToVideoPreview(nextH, nextV);
    } else if (previewMode === 'gif') {
      void handleSwitchToGifPreview(nextH, nextV);
    }
  };

  const handleDownloadVideo = async () => {
    setStatus('loading');
    setStatusMessage('Đang xuất video...');
    try {
      const result = await ensureVideoRendered(flipHorizontal, flipVertical);
      triggerDownload(result.url, `video.${result.extension}`);
      setPreviewMode('video');
      setStatus('success');
      setStatusMessage(`Đã tải xuống video (${result.extension.toUpperCase()}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất video thất bại.';
      setStatus('error');
      setStatusMessage(msg);
    }
  };

  const handleDownloadGif = async () => {
    setStatus('loading');
    setStatusMessage('Đang tạo file GIF...');
    try {
      const result = await ensureGifRendered(flipHorizontal, flipVertical);
      triggerDownload(result.url, 'image.gif');
      setPreviewMode('gif');
      setStatus('success');
      setStatusMessage('Đã tải xuống ảnh động GIF.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất GIF thất bại.';
      setStatus('error');
      setStatusMessage(msg);
    }
  };

  return (
    <div className="min-h-screen lg:flex lg:items-center lg:justify-center pb-6 lg:pb-0">
      <div className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 lg:py-8 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center">
          {/* LEFT: Crisp Strip / Video / GIF Preview on #D7E4F9 */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-1">
            {previewMode === 'video' && renderedVideo ? (
              <video
                src={renderedVideo.result.url}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-h-[42vh] lg:max-h-[540px] w-auto shadow-[0_14px_34px_-12px_rgba(20,38,85,0.22)] bg-black"
              />
            ) : previewMode === 'gif' && renderedGif ? (
              <img
                src={renderedGif.result.url}
                alt="GIF Preview"
                className="max-h-[42vh] lg:max-h-[540px] w-auto shadow-[0_14px_34px_-12px_rgba(20,38,85,0.22)] bg-white"
              />
            ) : (
              <PhotoStripCanvas
                widthPx={isMobile ? 132 : 205}
                photos={photos}
                config={config}
              />
            )}
          </div>

          {/* RIGHT: Single Clean Pure-White Card matching Page 1 */}
          <div className="lg:col-span-7 rounded-[24px] lg:rounded-[28px] bg-white p-4 sm:p-8 shadow-[0_18px_45px_-16px_rgba(24,42,88,0.16)] space-y-5 sm:space-y-6">
            {/* Header inside card */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('editor')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]"
                title="Quay lại chọn sticker"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#181A1F]">
                  Xem Lại &amp; Tải Xuống
                </h1>
                <p className="text-xs sm:text-sm text-[#646B78]">
                  {selectedTemplate.name} • Lưu ảnh hoặc video kỷ niệm của bạn.
                </p>
              </div>
            </div>

            {/* Preview Switch + Video Flip Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-full bg-[#F3F4F6] p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('photo')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    previewMode === 'photo'
                      ? 'bg-[#181A1F] text-white'
                      : 'text-[#646B78] hover:text-[#181A1F]'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Ảnh
                </button>
                <button
                  type="button"
                  onClick={() => void handleSwitchToVideoPreview()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    previewMode === 'video'
                      ? 'bg-[#181A1F] text-white'
                      : 'text-[#646B78] hover:text-[#181A1F]'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  Video
                </button>
                <button
                  type="button"
                  onClick={() => void handleSwitchToGifPreview()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    previewMode === 'gif'
                      ? 'bg-[#181A1F] text-white'
                      : 'text-[#646B78] hover:text-[#181A1F]'
                  }`}
                >
                  GIF
                </button>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={status === 'loading'}
                  onClick={() => handleToggleFlip('horizontal')}
                  className={`justify-center inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 sm:py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    flipHorizontal
                      ? 'bg-[#1A3C8F] text-white'
                      : 'bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  Lật ngang
                </button>
                <button
                  type="button"
                  disabled={status === 'loading'}
                  onClick={() => handleToggleFlip('vertical')}
                  className={`justify-center inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 sm:py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    flipVertical
                      ? 'bg-[#1A3C8F] text-white'
                      : 'bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]'
                  }`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  Lật dọc
                </button>
              </div>
            </div>

            {/* Download Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadPhoto('png')}
                className="inline-flex items-center justify-between rounded-2xl bg-[#1A3C8F] px-4 py-4 text-left text-white hover:bg-[#142F73] transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-semibold">Tải xuống Ảnh</div>
                  <div className="text-[11px] text-white/75">image.png</div>
                </div>
                <Download className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadVideo()}
                className="inline-flex items-center justify-between rounded-2xl bg-[#181A1F] px-4 py-4 text-left text-white hover:bg-[#2B2F3A] transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-semibold">Tải xuống Video</div>
                  <div className="text-[11px] text-white/75">video.mp4</div>
                </div>
                <Film className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadGif()}
                className="inline-flex items-center justify-between rounded-2xl bg-[#F3F5FA] border border-[#D6E0F5] px-4 py-4 text-left text-[#1A3C8F] hover:bg-[#E7EEFC] transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-semibold">Tải xuống GIF</div>
                  <div className="text-[11px] text-[#646B78]">image.gif</div>
                </div>
                <Download className="h-4 w-4 shrink-0" />
              </button>
            </div>

            {status !== 'idle' && (
              <div
                className={`inline-flex items-center gap-2 text-xs font-medium ${
                  status === 'error' ? 'text-rose-600' : 'text-[#181A1F]'
                }`}
              >
                {status === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {status === 'success' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                {status === 'error' && <AlertCircle className="h-3.5 w-3.5 text-rose-600" />}
                <span>
                  {statusMessage}
                  {status === 'loading' && videoProgress > 0 ? ` (${videoProgress}%)` : ''}
                </span>
              </div>
            )}

            {/* Card Footer */}
            <div className="pt-3 border-t border-[#E5E9F2] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadPhoto('jpg')}
                className="text-xs font-medium text-[#646B78] hover:text-[#181A1F] disabled:opacity-50"
              >
                Tải bản JPG nhẹ hơn →
              </button>

              <button
                type="button"
                onClick={() => startNewPhotoboothSession()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-5 py-2.5 text-xs font-medium text-[#181A1F] hover:bg-[#E5E7EB]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chụp phiên mới
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
