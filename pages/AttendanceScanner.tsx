
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import { markAttendance, getActivities } from '../services/storage';
import { Activity, Student } from '../types';
import { ArrowLeft, Camera, CheckCircle, XCircle, AlertCircle, Image as ImageIcon, ArrowUp } from 'lucide-react';

const AttendanceScanner: React.FC = () => {
  const { activityId } = useParams<{ activityId: string }>();
  const navigate = useNavigate();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [activity, setActivity] = useState<Activity | null>(null);
  const [cameraError, setCameraError] = useState<string>('');
  const [scanResult, setScanResult] = useState<{
    status: 'idle' | 'processing' | 'success' | 'error' | 'duplicate';
    message: string;
    student?: Student;
  }>({ status: 'idle', message: 'Sẵn sàng quét...' });

  // Refs for logic control
  const lastScanTimeRef = useRef<number>(0);
  const lastCodeRef = useRef<string>('');
  const animationFrameRef = useRef<number>(0);
  const videoFrameCallbackIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0); // Throttle decode (ms)
  const isProcessingRef = useRef<boolean>(false); // Lock async calls

  // Native detector (Chrome/Edge Android/Desktop) is typically faster & more robust
  const barcodeDetectorRef = useRef<any>(null);
  const isDetectingRef = useRef<boolean>(false);
  const barcodeDetectorEnabledRef = useRef<boolean>(true);
  const barcodeDetectorErrorCountRef = useRef<number>(0);
  const lastNativeDetectTimeRef = useRef<number>(0);
  const roiOnlyCounterRef = useRef<number>(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const scheduleNextFrame = () => {
    const video = videoRef.current as any;
    if (!video) return;

    // Prefer per-video-frame callback when supported (more stable than rAF)
    if (typeof video.requestVideoFrameCallback === 'function') {
      videoFrameCallbackIdRef.current = video.requestVideoFrameCallback((now: number) => {
        tick(now);
      });
      return;
    }

    animationFrameRef.current = requestAnimationFrame(() => tick(performance.now()));
  };

  useEffect(() => {
    const init = async () => {
      if (!activityId) return;
      const acts = await getActivities();
      const current = acts.find(a => a.id === activityId);
      if (current) setActivity(current);
    };
    init();

    // Prefer native BarcodeDetector when available
    try {
      const WD = (window as any);
      if (WD?.BarcodeDetector && !barcodeDetectorRef.current) {
        barcodeDetectorRef.current = new WD.BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch {
      barcodeDetectorRef.current = null;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [activityId]);

  const startCamera = async () => {
    setCameraError('');
    try {
      // Prefer environment (back) camera
      const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 120, max: 120 },
            focusMode: { ideal: 'continuous' },
            exposureMode: { ideal: 'continuous' }
          } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play().catch(e => console.error("Play error:", e));

        // Try to enable continuous focus/exposure when supported (Android Chrome/Edge)
        const track = stream.getVideoTracks?.()[0];
        if (track && typeof (track as any).applyConstraints === 'function') {
          (track as any)
            .applyConstraints({
              advanced: [
                { focusMode: 'continuous' },
                { exposureMode: 'continuous' },
                { whiteBalanceMode: 'continuous' },
              ],
            })
            .catch(() => {
              // Ignore unsupported constraints
            });
        }

        // Reset loop state
        lastFrameTimeRef.current = 0;
        lastNativeDetectTimeRef.current = 0;
        isDetectingRef.current = false;
        roiOnlyCounterRef.current = 0;
        scheduleNextFrame();
      }
    } catch (err) {
      console.error("Camera error", err);
      let msg = 'Không thể truy cập camera.';
      if (!window.isSecureContext) {
          msg = 'Lỗi bảo mật: Trình duyệt chặn Camera trên kết nối HTTP (IP LAN). Hãy dùng "Tải ảnh lên" hoặc chạy trên Localhost.';
      } else {
          msg = 'Vui lòng cấp quyền truy cập Camera trên trình duyệt.';
      }
      setCameraError(msg);
      setScanResult({ status: 'error', message: msg });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    const video = videoRef.current as any;
    if (video && typeof video.cancelVideoFrameCallback === 'function' && videoFrameCallbackIdRef.current != null) {
      try {
        video.cancelVideoFrameCallback(videoFrameCallbackIdRef.current);
      } catch {
        // ignore
      }
      videoFrameCallbackIdRef.current = null;
    }
  };

  const tick = (frameNowMs: number) => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {

      // 1) FAST PATH: Native detector (async). Avoid overlapping detect() calls.
      // IMPORTANT: When BarcodeDetector is available, do NOT run jsQR in parallel (it tanks FPS).
      if (barcodeDetectorRef.current && barcodeDetectorEnabledRef.current) {
        const nativeIntervalMs = -1; // run immediately without any delay
        if (!isDetectingRef.current && frameNowMs - lastNativeDetectTimeRef.current >= nativeIntervalMs) {
          lastNativeDetectTimeRef.current = frameNowMs;
          isDetectingRef.current = true;
          barcodeDetectorRef.current
            .detect(videoRef.current)
            .then((barcodes: any[]) => {
              const raw = barcodes?.[0]?.rawValue || barcodes?.[0]?.value;
              if (raw) handleScan(String(raw));
              barcodeDetectorErrorCountRef.current = 0;
            })
            .catch(() => {
              // If the API is flaky/blocked, disable after a few errors and fall back to jsQR
              barcodeDetectorErrorCountRef.current += 1;
              if (barcodeDetectorErrorCountRef.current >= 6) {
                barcodeDetectorEnabledRef.current = false;
              }
            })
            .finally(() => {
              isDetectingRef.current = false;
            });
        }

        scheduleNextFrame();
        return;
      }

      // 2) FALLBACK: jsQR - throttle decode frequency (CPU heavy)
      const jsqrIntervalMs = 16; // ~60fps target for faster detection
      if (frameNowMs - lastFrameTimeRef.current < jsqrIntervalMs) {
        scheduleNextFrame();
        return;
      }
      lastFrameTimeRef.current = frameNowMs;

      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        if (ctx) {
          const videoWidth = videoRef.current.videoWidth;
          const videoHeight = videoRef.current.videoHeight;

          // jsQR with center ROI (much faster than full frame)
          // Scan ROI most frames, and occasionally scan full frame in case the QR is off-center.
          const scanFullFrameEvery = 20; // ~0.33s at ~60fps - scan full frame more often
          roiOnlyCounterRef.current = (roiOnlyCounterRef.current + 1) % scanFullFrameEvery;
          const shouldScanFull = roiOnlyCounterRef.current === 0;

          // Speed trick: most frames try non-inverted first (fast). Occasionally try both for robustness.
          const tryBothInversionEvery = 6; // check both inversions more frequently
          const shouldTryBothInversion = roiOnlyCounterRef.current % tryBothInversionEvery === 0;
          const inversionAttempts = shouldTryBothInversion ? 'attemptBoth' : 'dontInvert';

          const MAX_SIDE = 720; // higher ROI resolution for better accuracy
          if (shouldScanFull) {
            // Full frame but downscaled to keep it fast
            const MAX_ANALYSIS_WIDTH = 960;
            let analysisWidth = videoWidth;
            let analysisHeight = videoHeight;
            if (videoWidth > MAX_ANALYSIS_WIDTH) {
              const scale = MAX_ANALYSIS_WIDTH / videoWidth;
              analysisWidth = MAX_ANALYSIS_WIDTH;
              analysisHeight = videoHeight * scale;
            }
            canvas.width = Math.round(analysisWidth);
            canvas.height = Math.round(analysisHeight);
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts,
            });

            if (code?.data) handleScan(code.data);
          } else {
            // Center ROI crop
            const roiSide = Math.floor(Math.min(videoWidth, videoHeight) * 0.62);
            const sx = Math.floor((videoWidth - roiSide) / 2);
            const sy = Math.floor((videoHeight - roiSide) / 2);
            const outSide = Math.min(MAX_SIDE, roiSide);
            canvas.width = outSide;
            canvas.height = outSide;
            ctx.drawImage(videoRef.current, sx, sy, roiSide, roiSide, 0, 0, outSide, outSide);
            const imageData = ctx.getImageData(0, 0, outSide, outSide);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts,
            });

            if (code?.data) handleScan(code.data);
          }
        }
      }
    }
    scheduleNextFrame();
  };

  const handleScan = async (codeData: string) => {
    const now = Date.now();
    
    // 1. Nếu đang xử lý API call thì bỏ qua
    if (isProcessingRef.current) return;

    // 2. LOGIC MÃ CŨ: Nếu mã vừa quét GIỐNG mã trước đó -> Chờ 0.8 giây
    if (codeData === lastCodeRef.current) {
      if (now - lastScanTimeRef.current < 800) return;
    }

    // 3. LOGIC MÃ MỚI: Quét NGAY LẬP TỨC (Không delay)
    
    // --- START PROCESSING ---
    isProcessingRef.current = true;
    lastScanTimeRef.current = now;
    lastCodeRef.current = codeData;

    // Instant feedback: user feels "nhận liền" even if save takes time
    setScanResult({
      status: 'processing',
      message: `Đã nhận mã: ${codeData}. Đang xử lý...`,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        (navigator as any).vibrate?.(30);
      } catch {
        // ignore
      }
    }

    if (!activityId) {
        isProcessingRef.current = false;
        return;
    }

    try {
        const result = await markAttendance(activityId, codeData);
        
        if (result.status === 'success') {
            setScanResult({
                status: 'success',
                message: 'Điểm danh thành công!',
                student: result.student
            });
        } else if (result.status === 'already_present') {
            setScanResult({
                status: 'duplicate',
                message: 'Sinh viên này đã có mặt!',
                student: result.student
            });
        } else if (result.status === 'student_not_found') {
             setScanResult({
                status: 'error',
                message: `Mã không tồn tại: ${codeData}`
            });
        } else {
            setScanResult({
                status: 'error',
                message: `Lỗi hệ thống`
            });
        }
    } catch (e) {
        console.error(e);
        setScanResult({ status: 'error', message: 'Lỗi kết nối' });
    } finally {
        isProcessingRef.current = false;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const maxFiles = Math.min(files.length, 7);
    let successCount = 0;
    let errorCount = 0;

    setScanResult({
      status: 'processing',
      message: `Đang xử lý ${maxFiles} ảnh...`,
    });

    for (let i = 0; i < maxFiles; i++) {
      const file = files[i];
      
      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = async () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve();
              return;
            }

            // Downscale large images for faster decode
            const MAX_SIDE = 1400;
            let w = img.width;
            let h = img.height;
            const maxCurrent = Math.max(w, h);
            if (maxCurrent > MAX_SIDE) {
              const scale = MAX_SIDE / maxCurrent;
              w = Math.round(w * scale);
              h = Math.round(h * scale);
            }
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(img, 0, 0, w, h);
            
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
            
            if (code && code.data) {
              lastCodeRef.current = ''; 
              lastScanTimeRef.current = 0;
              await handleScan(code.data);
              successCount++;
              
              // Update progress
              setScanResult({
                status: 'processing',
                message: `Đã xử lý ${i + 1}/${maxFiles} - Thành công: ${successCount}`,
              });
              
              // Short delay between scans
              await new Promise(r => setTimeout(r, 500));
            } else {
              errorCount++;
            }
            resolve();
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      });
    }

    // Final result
    setScanResult({
      status: successCount > 0 ? 'success' : 'error',
      message: `Hoàn thành! Thành công: ${successCount}/${maxFiles}${errorCount > 0 ? ` - Lỗi: ${errorCount}` : ''}`,
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getStatusColor = () => {
    switch(scanResult.status) {
      case 'processing': return 'bg-blue-50 border-blue-500 text-blue-800';
      case 'success': return 'bg-green-100 border-green-500 text-green-800';
      case 'duplicate': return 'bg-yellow-100 border-yellow-500 text-yellow-800';
      case 'error': return 'bg-red-100 border-red-500 text-red-800';
      default: return 'bg-white border-gray-200 text-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="p-4 bg-gray-800 text-white flex items-center gap-4 shadow-md z-10">
        <button onClick={() => navigate('/activities')} className="p-2 hover:bg-gray-700 rounded-full">
          <ArrowLeft />
        </button>
        <div className="overflow-hidden">
          <h1 className="font-bold text-lg whitespace-nowrap">Điểm Danh QR</h1>
          <p className="text-sm text-gray-400 truncate">{activity?.name || 'Đang tải...'}</p>
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-black">
        {!cameraError ? (
            <video 
                ref={videoRef} 
                className="absolute inset-0 w-full h-full object-cover opacity-90" 
                muted 
                playsInline
            />
        ) : (
            <div className="text-center p-6 max-w-sm">
                <div className="bg-red-900/50 text-red-200 p-4 rounded-lg border border-red-500 mb-4">
                    <AlertCircle className="mx-auto mb-2" size={32}/>
                    <p className="text-sm">{cameraError}</p>
                </div>
            </div>
        )}
        
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Scanner Frame Overlay */}
        {!cameraError && (
            <div className="relative z-10 w-[90vw] h-[90vw] max-w-[500px] max-h-[500px] sm:w-[600px] sm:h-[600px] sm:max-w-none sm:max-h-none border-2 border-blue-400/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 -mt-0.5 -ml-0.5 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 -mt-0.5 -mr-0.5 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 -mb-0.5 -ml-0.5 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 -mb-0.5 -mr-0.5 rounded-br-lg"></div>
                
                {/* Scanning line animation */}
                <div className="absolute top-0 left-0 w-full h-0.5 bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>

                <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-white/80 text-xs font-medium px-2 py-1 bg-black/40 rounded-full backdrop-blur-sm">
                        Giữ mã QR trong khung
                    </p>
                </div>
            </div>
        )}

        {/* Upload Button */}
        <div className="absolute bottom-6 sm:bottom-8 left-0 right-0 flex justify-center z-20 pointer-events-none px-4">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*"
                multiple
                className="hidden" 
            />
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="pointer-events-auto bg-gradient-to-r from-blue-600 to-blue-700 backdrop-blur border-2 border-blue-400 text-white px-8 py-4 sm:px-10 sm:py-5 rounded-2xl flex items-center gap-3 hover:from-blue-700 hover:to-blue-800 hover:scale-105 active:scale-95 transition-all font-bold text-base sm:text-lg shadow-2xl hover:shadow-blue-500/50 w-full max-w-xs sm:max-w-sm"
            >
                <ImageIcon size={28} className="sm:w-8 sm:h-8 shrink-0" strokeWidth={2.5} /> 
                <div className="flex flex-col items-start leading-tight">
                  <span>Tải ảnh QR</span>
                  <span className="text-xs sm:text-sm font-normal text-blue-200">Tối đa 7 ảnh</span>
                </div>
            </button>
        </div>
      </div>

      {/* Result Panel */}
      <div className="bg-white z-30 shadow-[0_-5px_20px_rgba(0,0,0,0.3)] pb-6 pt-4 px-4 rounded-t-2xl min-h-[180px]">
        <div className={`p-4 rounded-xl border-l-4 flex items-start gap-3 transition-all duration-200 ${getStatusColor()}`}>
            {scanResult.status === 'processing' && <Camera className="shrink-0 text-blue-600 mt-1" size={24} />}
          {scanResult.status === 'success' && <CheckCircle className="shrink-0 text-green-600 mt-1" size={24} />}
          {scanResult.status === 'duplicate' && <AlertCircle className="shrink-0 text-yellow-600 mt-1" size={24} />}
          {scanResult.status === 'error' && <XCircle className="shrink-0 text-red-600 mt-1" size={24} />}
          {scanResult.status === 'idle' && <Camera className="shrink-0 text-gray-400 mt-1" size={24} />}
          
          <div className="flex-1">
            <h3 className="font-bold text-lg leading-tight">
                {scanResult.status === 'idle' ? 'Sẵn sàng' : 
                scanResult.status === 'processing' ? 'Đang xử lý' :
                 scanResult.status === 'success' ? 'Thành công' : 
                 scanResult.status === 'duplicate' ? 'Đã điểm danh' : 'Thất bại'}
            </h3>
            <p className="text-sm mt-1 font-medium opacity-90">{scanResult.message}</p>
            
            {scanResult.student && (
                <div className="mt-3 pt-3 border-t border-black/5 grid grid-cols-1 gap-1 text-sm">
                    <div className="font-bold text-base text-gray-900 uppercase">
                        {scanResult.student.lastName} {scanResult.student.firstName}
                    </div>
                    <div className="text-gray-600 font-mono">
                        MSSV: <span className="font-bold text-gray-800">{scanResult.student.id}</span>
                    </div>
                    <div className="text-gray-500 text-xs">
                        Ngày sinh: {scanResult.student.dob}
                    </div>
                </div>
            )}
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes scan {
            0% { top: 0; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
        }
      `}</style>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-50 p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all duration-300 hover:scale-110"
          title="Quay lại đầu trang"
        >
          <ArrowUp size={24} />
        </button>
      )}
    </div>
  );
};

export default AttendanceScanner;
