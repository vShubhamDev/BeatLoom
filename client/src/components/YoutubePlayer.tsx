'use client';
import { useState } from 'react';

export default function YoutubePlayer() {
  const [url, setUrl] = useState('');
  const [audioSrc, setAudioSrc] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePlay = (e: React.FormEvent) => {
    e.preventDefault();
    if (url) {
      setLoading(true);
      // Fetch from the local backend API running on the expected port
      // (Client's proxy normally handles this, so we can use a relative or absolute URL)
      setAudioSrc(`http://localhost:5000/api/audio?url=${encodeURIComponent(url)}`);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-20 p-6 bg-white rounded-lg shadow-md font-sans text-gray-800">
      <h1 className="text-2xl font-bold mb-6 text-center text-blue-600">YouTube Audio Player</h1>
      <form onSubmit={handlePlay} className="flex gap-4">
        <input 
          type="url" 
          placeholder="Paste YouTube Video URL" 
          value={url} 
          onChange={(e) => setUrl(e.target.value)} 
          required 
          className="flex-grow p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 bg-white text-black"
        />
        <button 
          type="submit" 
          className="px-6 py-3 bg-blue-600 text-white font-semibold rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Load Audio'}
        </button>
      </form>

      {audioSrc && (
        <div className="mt-8 p-4 bg-gray-50 rounded border border-gray-100">
          <h3 className="text-lg font-medium mb-3 text-black">Now Playing</h3>
          <audio controls src={audioSrc} autoPlay className="w-full">
            Your browser does not support the audio element.
          </audio>
        </div>
      )}
    </div>
  );
}