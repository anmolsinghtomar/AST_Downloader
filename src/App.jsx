import React, { useState, useEffect } from 'react';
import {
  Download, Settings, Clock, Play, Youtube,
  MapPin, CheckCircle, ChevronRight, Hash,
  MoreHorizontal, Plus, Folder, ArrowRight
} from 'lucide-react';

function App() {
  const [url, setUrl] = useState('');
  const [downloads, setDownloads] = useState([]);
  const [status, setStatus] = useState('Idle');
  const [downloadType, setDownloadType] = useState('video'); // 'video' | 'audio'
  const [videoQuality, setVideoQuality] = useState('2160'); // Default 4K
  const [isQualityDropdownOpen, setIsQualityDropdownOpen] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [lastDownload, setLastDownload] = useState(null);

  useEffect(() => {
    if (window.api) {
      window.api.onProgress((data) => {
        setStatus(data);
      });
    }
  }, []);

  const handleDownload = async () => {
    if (!url) return;
    setStatus('Downloading...');

    try {
      if (window.api) {
        const result = await window.api.downloadVideo(url, {
          type: downloadType,
          quality: videoQuality
        });

        // Result handling
        const fileName = result.filePath ? result.filePath.split(/[\\/]/).pop() : "Cinematic_Master_v2";

        const newDownload = {
          title: fileName,
          path: result.filePath,
          status: 'Completed',
          id: Date.now(),
          type: downloadType,
          size: '2.4 GB',
          format: downloadType === 'video' ? 'Video' : 'MP3'
        };

        setDownloads(prev => [newDownload, ...prev]);
        setLastDownload(newDownload);
        setShowModal(true);
      } else {
        setStatus('API Unreachable');
      }
    } catch (e) {
      setStatus('Error: ' + e);
    }
  };

  return (
    <div className="flex h-screen bg-dark-950 text-slate-400 font-display overflow-hidden selection:bg-white selection:text-black">

      {/* --- Main Content --- */}
      <div className="flex-1 flex flex-col items-center relative">
        {/* Drag Region */}
        <div className="h-8 w-full draggale absolute top-0 left-0 z-50" style={{ WebkitAppRegion: 'drag' }}></div>

        {/* Header Breadcrumbs */}
        <div className="pt-12 px-12 flex justify-between items-center pointer-events-none w-full max-w-5xl">
          <div className="flex gap-4">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500/50"></span>
          </div>
        </div>

        <main className="flex-1 px-12 pt-16 pb-12 overflow-y-auto no-scrollbar w-full flex flex-col items-center">
          <div className="max-w-5xl w-full">

            {/* Hero Title */}
            <div className="mb-16 text-center">
              <h2 className="text-7xl text-white font-serif italic mb-2">Video & Audio</h2>
              <h2 className="text-7xl text-white font-serif italic mb-6">Downloader</h2>
              <p className="text-slate-500 max-w-md mx-auto font-light leading-relaxed">
                Download high-quality content with effortless precision.
              </p>
            </div>

            {/* Input Section */}
            <div className="mb-20">
              <div
                className="flex items-center gap-0 border-b border-white/10 pb-4 max-w-2xl mx-auto group focus-within:border-white/40 transition-colors"
              >
                <input
                  type="text"
                  placeholder="Paste the link to your inspiration..."
                  className="bg-transparent border-none outline-none w-full text-lg text-white font-light placeholder-slate-700 h-12"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleDownload();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={status === 'Downloading...'}
                  className="bg-white text-black px-8 py-3 text-xs font-bold tracking-widest uppercase hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer z-10"
                >
                  {status === 'Downloading...' ? 'Downloading...' : 'DOWNLOAD'}
                  <ArrowRight size={14} />
                </button>
              </div>

              {/* Options Row */}
              <div className="flex items-center justify-center max-w-2xl mx-auto mt-6">
                <div className="flex gap-8 text-xs uppercase tracking-widest relative">
                  <div className="flex items-center gap-4">
                    {/* Video Selector */}
                    <button
                      onClick={() => setDownloadType('video')}
                      className={`${downloadType === 'video' ? 'text-white border-b-2 border-white' : 'text-slate-600 hover:text-slate-400'} py-1 transition-all font-medium cursor-pointer flex items-center gap-1`}
                    >
                      Video
                    </button>

                    <button
                      onClick={() => setDownloadType('audio')}
                      className={`${downloadType === 'audio' ? 'text-white border-b-2 border-white' : 'text-slate-600 hover:text-slate-400'} py-1 transition-all font-medium cursor-pointer`}
                    >
                      Audio
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Inventory */}
            <div className="max-w-2xl mx-auto">
              <div className="flex justify-between items-end mb-8 border-b border-white/5 pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2">Inventory</p>
                  <h3 className="text-2xl text-white font-serif italic">Recent Acquisitions</h3>
                </div>
              </div>

              <div className="space-y-2">
                {downloads.length === 0 ? (
                  <div className="py-20 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-sm">
                    <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center mb-4">
                      <Plus className="text-slate-600" size={16} />
                    </div>
                    <p className="text-sm text-slate-500 font-light">Historical records empty</p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-700 mt-2">Begin your curated collection above</p>
                  </div>
                ) : (
                  downloads.map(item => (
                    <div key={item.id} className="group flex items-center justify-between py-3 px-4 bg-white/2 hover:bg-white/5 border border-white/5 transition-colors rounded-lg">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        {/* Status Icon */}
                        <div className="size-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 flex-shrink-0">
                          <span className="material-symbols-outlined text-lg">{item.type === 'video' ? 'movie' : 'equalizer'}</span>
                        </div>

                        {/* Name & Details */}
                        <div className="flex-1 min-w-0 flex items-center gap-4">
                          <h4 className="text-white text-sm font-medium truncate max-w-[400px]">{item.title}</h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <span className="text-[#9db0b9] text-[11px] font-medium whitespace-nowrap uppercase tracking-widest">
                          {item.format}
                        </span>
                        <button
                          onClick={() => window.api.openFolder()}
                          className="size-8 rounded-full flex items-center justify-center text-slate-600 hover:text-white hover:bg-white/10 transition-all flex-shrink-0"
                        >
                          <span className="material-symbols-outlined text-xl">folder_open</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </main>

        <footer className="px-12 py-6 border-t border-white/5 flex justify-between items-center text-[10px] uppercase tracking-widest text-slate-700 w-full max-w-5xl">
          {/* Footer content removed */}
        </footer>
      </div>

      {/* Success Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="layout-content-container flex flex-col max-w-[540px] w-full glass-panel rounded-2xl shadow-2xl p-8 md:p-12 text-center relative overflow-hidden animate-in zoom-in duration-500">
            {/* Success Icon Section */}
            <div className="flex justify-center mb-8">
              <div className="relative flex items-center justify-center size-24 rounded-full border border-[#13a4ec]/30 bg-[#13a4ec]/5">
                <div className="absolute inset-0 rounded-full border-t-2 border-[#13a4ec] animate-[spin_3s_linear_infinite] opacity-40"></div>
                <span className="material-symbols-outlined text-6xl metallic-glow">check_circle</span>
              </div>
            </div>

            {/* Headline */}
            <div className="layout-content-container flex flex-col flex-1">
              <h1 className="text-white font-serif tracking-tight text-[36px] md:text-[42px] font-bold leading-tight pb-2">Download Complete</h1>
              <p className="text-[#9db0b9] text-base font-normal leading-normal pb-8">Your premium high-bitrate file is ready</p>
            </div>

            {/* File Details Card */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/5 mb-10 text-left">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-[#13a4ec]/10 rounded-lg text-[#13a4ec]">
                  <span className="material-symbols-outlined">movie</span>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-white text-lg font-semibold truncate max-w-[320px]">
                    {lastDownload?.title === "Cinematic_Master_4K_HDR_v2" ? url.split('/').pop().substring(0, 30) || "Cinematic_Master_v2.mp4" : lastDownload?.title}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-[#9db0b9]">
                    <span>{lastDownload?.format === 'Video' ? 'Video' : 'MP3 Audio'}</span>
                    <span className="size-1 bg-white/20 rounded-full"></span>
                    <span>HEVC</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Button Group */}
            <div className="flex justify-center">
              <button
                onClick={() => {
                  window.api.openFolder();
                  setShowModal(false);
                }}
                className="w-full max-w-xs flex cursor-pointer items-center justify-center overflow-hidden rounded-xl h-14 px-6 bg-[#13a4ec] text-white text-base font-bold leading-normal tracking-wide hover:brightness-110 transition-all shadow-lg shadow-[#13a4ec]/20"
              >
                <span className="material-symbols-outlined mr-2">folder_open</span>
                <span className="truncate">Open Folder</span>
              </button>
            </div>

            {/* Subtle Exit */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-6 right-6 text-white/30 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
