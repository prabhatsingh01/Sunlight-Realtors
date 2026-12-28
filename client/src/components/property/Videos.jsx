import React, { useState } from 'react';
import { PlayCircle, Loader2, AlertTriangle } from 'lucide-react';
import { getMediaUrl } from '../../utils/api';
import { Modal } from '../Modal';

const isVideoFile = (url) => url.startsWith('/api/media/') || url.startsWith('/uploads/') || /\.(mp4|webm)(\?|$)/i.test(url);

// YouTube and Vimeo page links become their embeddable players.
export const toEmbedUrl = (url) => {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return url;
};

export const VideoPlayer = ({ video, onClose }) => {
  const [state, setState] = useState('loading');
  const file = isVideoFile(video.url);

  return (
    <Modal title={video.title || 'Walkthrough Video'} onClose={onClose} className="max-w-4xl" bodyClassName="bg-black">
      <div className="relative aspect-video w-full">
        {state === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Loader2 className="w-10 h-10 text-white animate-spin" aria-label="Loading video" />
          </div>
        )}
        {state === 'error' ? (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white text-sm p-6 text-center">
            <AlertTriangle className="w-8 h-8 text-[#F39C12]" />
            <p>This video could not be played.</p>
            <a href={getMediaUrl(video.url)} target="_blank" rel="noreferrer" className="underline text-[#F39C12]">
              Open the video directly
            </a>
          </div>
        ) : file ? (
          <video
            src={getMediaUrl(video.url)}
            poster={video.poster ? getMediaUrl(video.poster) : undefined}
            controls
            autoPlay
            playsInline
            onLoadedData={() => setState('ready')}
            onWaiting={() => setState('loading')}
            onPlaying={() => setState('ready')}
            onCanPlay={() => setState('ready')}
            onError={() => setState('error')}
            className="w-full h-full"
          />
        ) : (
          <iframe
            title={video.title || 'Walkthrough video'}
            src={toEmbedUrl(video.url)}
            onLoad={() => setState('ready')}
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
    </Modal>
  );
};

export const VideoGrid = ({ videos, fallbackPoster }) => {
  const [active, setActive] = useState(null);
  return (
    <>
      <div className={`grid gap-5 ${videos.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {videos.map((video, i) => (
          <button
            type="button"
            key={`${video.url}-${i}`}
            onClick={() => setActive(video)}
            aria-label={`Play ${video.title || `walkthrough video ${i + 1}`}`}
            className="group relative aspect-video rounded-xl overflow-hidden shadow-lg bg-[#050D24] border border-slate-200"
          >
            <img
              src={getMediaUrl(video.poster || fallbackPoster)}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <PlayCircle className="w-16 h-16 text-white drop-shadow-lg group-hover:text-[#F39C12] transition-colors" />
            </span>
            {video.title && (
              <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent text-white text-sm font-semibold text-left p-3">
                {video.title}
              </span>
            )}
          </button>
        ))}
      </div>
      {active && <VideoPlayer video={active} onClose={() => setActive(null)} />}
    </>
  );
};
