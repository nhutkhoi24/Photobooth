import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { PhotoStripCanvas } from '../components/PhotoStripCanvas';
import { usePhotobooth } from '../context/PhotoboothContext';
import {
  renderStripToDataUrl,
  renderStripVideoBlob,
  type RenderedVideoResult,
} from '../utils/stripRenderer';

export const ExportResultPage: React.FC = () => {
  const {
    photos,
    videoClips,
    config,
    selectedTemplate,
    startNewPhotoboothSession,
    navigate,
  } = usePhotobooth();

  const [previewMode, setPreviewMode] = useState<'photo' | 'video'>('photo');
  const [renderedVideo, setRenderedVideo] = useState<RenderedVideoResult | null>(null);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    return () => {
      if (renderedVideo?.url) {
        URL.revokeObjectURL(renderedVideo.url);
      }
    };
  }, [renderedVideo]);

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
      const slug = selectedTemplate.id || 'nhutkhoi24';
      triggerDownload(dataUrl, `nhutkhoi24-${slug}.${format}`);
      setStatus('success');
      setStatusMessage(`Đã tải xuống ảnh ${format.toUpperCase()}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất ảnh thất bại.';
      setStatus('error');
      setStatusMessage(msg);
    }
  };

  const ensureVideoRendered = async (): Promise<RenderedVideoResult> => {
    if (renderedVideo) return renderedVideo;
    setVideoProgress(0);
    const result = await renderStripVideoBlob(photos, config, videoClips, (pct) => {
      setVideoProgress(pct);
    });
    setRenderedVideo(result);
    return result;
  };

  const handleSwitchToVideoPreview = async () => {
    setPreviewMode('video');
    if (renderedVideo) return;
    setStatus('loading');
    setStatusMessage('Đang tạo bản xem trước video...');
    try {
      await ensureVideoRendered();
      setStatus('success');
      setStatusMessage('Video đã sẵn sàng.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo video trên trình duyệt này.';
      setStatus('error');
      setStatusMessage(msg);
      setPreviewMode('photo');
    }
  };

  const handleDownloadVideo = async () => {
    setStatus('loading');
    setStatusMessage('Đang xuất video...');
    try {
      const result = await ensureVideoRendered();
      const slug = selectedTemplate.id || 'nhutkhoi24';
      triggerDownload(result.url, `nhutkhoi24-${slug}.${result.extension}`);
      setPreviewMode('video');
      setStatus('success');
      setStatusMessage(`Đã tải xuống video (${result.extension.toUpperCase()}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất video thất bại.';
      setStatus('error');
      setStatusMessage(msg);
    }
  };

  return (
    <div className="min-h-screen bg-[#D7E4F9] flex items-center justify-center">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT: Crisp Strip / Video Preview on #D7E4F9 */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            {previewMode === 'video' && renderedVideo ? (
              <video
                src={renderedVideo.url}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-h-[540px] w-auto shadow-[0_14px_34px_-12px_rgba(20,38,85,0.22)] bg-black"
              />
            ) : (
              <PhotoStripCanvas
                widthPx={205}
                photos={photos}
                config={config}
              />
            )}
          </div>

          {/* RIGHT: Single Clean Pure-White Card matching Page 1 */}
          <div className="lg:col-span-7 rounded-[28px] bg-white p-6 sm:p-8 shadow-[0_18px_45px_-16px_rgba(24,42,88,0.16)] space-y-6">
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

            {/* Preview Switch */}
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
            </div>

            {/* Download Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadPhoto('png')}
                className="inline-flex items-center justify-between rounded-2xl bg-[#1A3C8F] px-5 py-4 text-left text-white hover:bg-[#142F73] transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-semibold">Tải xuống Ảnh</div>
                  <div className="text-[11px] text-white/75">PNG sắc nét</div>
                </div>
                <Download className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => void handleDownloadVideo()}
                className="inline-flex items-center justify-between rounded-2xl bg-[#181A1F] px-5 py-4 text-left text-white hover:bg-[#2B2F3A] transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-semibold">Tải xuống Video</div>
                  <div className="text-[11px] text-white/75">Clip chuyển động</div>
                </div>
                <Film className="h-4 w-4" />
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
