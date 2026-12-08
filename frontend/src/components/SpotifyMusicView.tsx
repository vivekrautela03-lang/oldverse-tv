'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { SongItem, MusicAlbumItem, ArtistItem, MusicVideoItem, PlaylistItem, contentApi } from '../lib/api';

// Curated high quality seed tracks for Oldverse Originals
const SEED_SONGS: SongItem[] = [
  {
    id: 'sng-chai-baatein',
    title: 'Chai & Baatein (Ajnabee Theme)',
    slug: 'chai-aur-baatein',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    albumId: 'alb-ajnabee-ost',
    albumTitle: 'Ajnabee (Original Series Soundtrack)',
    description: 'The defining acoustic melody capturing the innocence of rainy campus conversations.',
    duration: '3:45',
    durationSeconds: 225,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/chai_baatein.mp3',
    coverArtwork: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Acoustic Indie',
    language: 'Hindi',
    trackNumber: 1,
    isPublished: true,
    playCount: 14250
  },
  {
    id: 'sng-rastey-anjaane',
    title: 'Rastey Anjaane',
    slug: 'rastey-anjaane',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    albumId: 'alb-ajnabee-ost',
    albumTitle: 'Ajnabee (Original Series Soundtrack)',
    description: 'Soulful acoustic guitar track from Episode 2 of Ajnabee.',
    duration: '4:12',
    durationSeconds: 252,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/rastey_anjaane.mp3',
    coverArtwork: '/assets/ajnabee-vertical-poster.jpg',
    genre: 'Romance',
    language: 'Hindi',
    trackNumber: 2,
    isPublished: true,
    playCount: 9810
  },
  {
    id: 'sng-dastaan-safar',
    title: 'Dastaan Ka Safar',
    slug: 'dastaan-ka-safar',
    artistId: 'art-orchestra',
    artistName: 'TheOldverse Studio Orchestra',
    albumId: 'alb-kirdar-ep',
    albumTitle: 'Kirdar Aur Katha (Soundscape EP)',
    description: 'Cinematic strings and Indian classical bamboo flute instrumental score.',
    duration: '2:58',
    durationSeconds: 178,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/dastaan_safar.mp3',
    coverArtwork: '/assets/kirdar-aur-katha-backdrop.jpg',
    genre: 'Cinematic Instrumental',
    language: 'Instrumental',
    trackNumber: 3,
    isPublished: true,
    playCount: 6540
  },
  {
    id: 'sng-nishaan-theme',
    title: 'Nishaan (The Awakening Score)',
    slug: 'nishaan-theme',
    artistId: 'art-orchestra',
    artistName: 'TheOldverse Studio Orchestra',
    albumId: 'alb-nishaan-ost',
    albumTitle: 'Nishaan (Original Motion Picture Soundtrack)',
    description: 'Epic orchestral strings and deep sub-bass cinematic anthem.',
    duration: '3:20',
    durationSeconds: 200,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/chai_baatein.mp3',
    coverArtwork: '/assets/nishaan-hero-backdrop.jpg',
    genre: 'Cinematic Epic',
    language: 'Instrumental',
    trackNumber: 4,
    isPublished: true,
    playCount: 8120
  },
  {
    id: 'sng-midnight-coffee',
    title: 'Midnight Coffee & Nostalgia',
    slug: 'midnight-coffee',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    albumId: 'alb-ajnabee-ost',
    albumTitle: 'Ajnabee (Original Series Soundtrack)',
    description: 'Lo-fi chill guitar instrumental for nighttime streaming.',
    duration: '3:15',
    durationSeconds: 195,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/rastey_anjaane.mp3',
    coverArtwork: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Lo-Fi Chill',
    language: 'Instrumental',
    trackNumber: 5,
    isPublished: true,
    playCount: 5230
  }
];

const SEED_ARTISTS: ArtistItem[] = [
  {
    id: 'art-orchestra',
    name: 'TheOldverse Studio Orchestra',
    slug: 'theoldverse-orchestra',
    bio: 'The original score composers and musical ensemble behind Oldverse TV flagship series and cinematic releases.',
    profileImage: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Cinematic Score',
    isFeatured: true
  },
  {
    id: 'art-aarav-meera',
    name: 'Aarav & Meera Ensemble',
    slug: 'aarav-and-meera',
    bio: 'Acoustic duo delivering intimate unplugged melodies and youthful heartfelt ballads.',
    profileImage: '/assets/ajnabee-vertical-poster.jpg',
    genre: 'Indie Acoustic',
    isFeatured: true
  },
  {
    id: 'art-vivek',
    name: 'Vivek & The Studio Band',
    slug: 'vivek-studio-band',
    bio: 'Electric guitars, cinematic rock beats, and modern fusion compositions.',
    profileImage: '/assets/vivek-character.jpg',
    genre: 'Alternative Fusion',
    isFeatured: true
  }
];

interface SpotifyMusicViewProps {
  onPlayVideo?: (videoUrl: string, title: string) => void;
}

export const SpotifyMusicView: React.FC<SpotifyMusicViewProps> = ({ onPlayVideo }) => {
  const [songs, setSongs] = useState<SongItem[]>(SEED_SONGS);
  const [artists, setArtists] = useState<ArtistItem[]>(SEED_ARTISTS);
  const [musicVideos, setMusicVideos] = useState<MusicVideoItem[]>([]);
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(225);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [likedSongIds, setLikedSongIds] = useState<string[]>(['sng-chai-baatein']);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthIntervalRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const currentSong = songs[currentSongIndex] || songs[0];

  // Fetch backend music catalog
  useEffect(() => {
    let isMounted = true;
    async function loadMusic() {
      try {
        const data = await contentApi.getMusic();
        if (isMounted && data) {
          if (data.featuredSongs && data.featuredSongs.length > 0) {
            setSongs(data.featuredSongs);
          }
          if (data.artists && data.artists.length > 0) {
            setArtists(data.artists);
          }
          if (data.musicVideos && data.musicVideos.length > 0) {
            setMusicVideos(data.musicVideos);
          }
        }
      } catch {
        // Fallback to seed music
      }
    }
    loadMusic();
    return () => { isMounted = false; };
  }, []);

  // Web Audio Fallback Acoustic Synth Engine (Produces real soothing musical melody if mp3 is offline)
  const playSynthesizedMelody = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const chords = [
        [220, 261.63, 329.63], // A minor
        [174.61, 220, 261.63], // F major
        [261.63, 329.63, 392], // C major
        [196, 246.94, 293.66]  // G major
      ];

      let chordIdx = 0;
      if (synthIntervalRef.current) clearInterval(synthIntervalRef.current);

      synthIntervalRef.current = setInterval(() => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const now = ctx.currentTime;
        const currentChord = chords[chordIdx % chords.length];
        chordIdx++;

        currentChord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.12);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.08 * volume, now + i * 0.12 + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.12);
          osc.stop(now + 1.8);
        });
      }, 1800);

      setIsSynthesizing(true);
    } catch {
      // Audio fallback quiet
    }
  };

  const stopSynthesizedMelody = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    setIsSynthesizing(false);
  };

  // Play / Pause Song
  const handlePlaySong = (index: number) => {
    if (currentSongIndex === index && isPlaying) {
      // Pause
      if (audioRef.current) audioRef.current.pause();
      stopSynthesizedMelody();
      setIsPlaying(false);
    } else {
      // Play new or resume
      setCurrentSongIndex(index);
      setIsPlaying(true);
      setCurrentTime(0);

      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {
          // If browser blocked external URL or format, activate musical synth fallback!
          playSynthesizedMelody();
        });
      }
    }
  };

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      stopSynthesizedMelody();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.play().catch(() => {
          playSynthesizedMelody();
        });
      }
    }
  };

  const handleNext = () => {
    const nextIdx = (currentSongIndex + 1) % songs.length;
    handlePlaySong(nextIdx);
  };

  const handlePrevious = () => {
    const prevIdx = (currentSongIndex - 1 + songs.length) % songs.length;
    handlePlaySong(prevIdx);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = percent * duration;
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const toggleLike = (id: string) => {
    setLikedSongIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Time Formatter (mm:ss)
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Keep progress bar moving if playing
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= duration) {
            handleNext();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, duration]);

  // Sync audio element volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const filteredSongs = songs.filter(
    (s) =>
      s.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (s.artistName && s.artistName.toLowerCase().includes(searchFilter.toLowerCase())) ||
      (s.albumTitle && s.albumTitle.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div style={{ backgroundColor: '#121212', color: '#FFFFFF', minHeight: '100vh', paddingBottom: '140px', fontFamily: 'Inter, -apple-system, sans-serif' }}>
      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        src={currentSong.audioUrl}
        preload="auto"
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
            if (audioRef.current.duration) setDuration(audioRef.current.duration);
          }
        }}
        onEnded={handleNext}
        onError={() => {
          // If error loading external mp3, activate harmonic melodic synthesizer!
          if (isPlaying) playSynthesizedMelody();
        }}
      />

      {/* Spotify Top Hero Banner (Gradient to Charcoal) */}
      <div
        style={{
          background: 'linear-gradient(180deg, #2A2A38 0%, #121212 100%)',
          padding: '40px 32px 28px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: '28px',
          flexWrap: 'wrap'
        }}
      >
        {/* Big Square Album Art */}
        <div
          style={{
            width: '210px',
            height: '210px',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.7)',
            position: 'relative',
            flexShrink: 0
          }}
        >
          <Image
            src={currentSong.coverArtwork || '/assets/ajnabee-hero-backdrop.jpg'}
            alt={currentSong.title}
            fill
            style={{ objectFit: 'cover' }}
            priority
          />
        </div>

        {/* Playlist Information */}
        <div style={{ flex: 1, minWidth: '260px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', color: '#E4E4E7', textTransform: 'uppercase' }}>
            PUBLIC PLAYLIST &bull; 100% FREE STREAMING
          </div>
          <h1
            style={{
              margin: '8px 0 12px 0',
              fontSize: 'clamp(2rem, 4.5vw, 3.8rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.05
            }}
          >
            Oldverse Originals &amp; OST
          </h1>
          <p style={{ margin: '0 0 16px 0', fontSize: '0.9rem', color: '#A1A1AA', maxWidth: '680px', lineHeight: 1.5 }}>
            Immerse yourself in original soundtracks, ambient instrumentals, and soul-stirring themes from Oldverse TV original series and cinematic productions.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
            <span style={{ color: '#FFFFFF' }}>TheOldverse Music</span>
            <span>&bull;</span>
            <span style={{ color: '#A1A1AA' }}>{songs.length} tracks, ~18 min</span>
            <span>&bull;</span>
            <span style={{ color: '#1DB954', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>●</span> Free High-Fidelity
            </span>
          </div>
        </div>
      </div>

      {/* Spotify Action Bar: Big Play Button, Like, Search */}
      <div
        style={{
          padding: '24px 32px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
          {/* Big Spotify Play Button */}
          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#1DB954',
              color: '#000000',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(29, 185, 84, 0.4)',
              transition: 'transform 0.15s ease, background-color 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.06)';
              e.currentTarget.style.backgroundColor = '#1ed760';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.backgroundColor = '#1DB954';
            }}
          >
            {isPlaying ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '3px' }}>
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </button>

          {/* Heart Button */}
          <button
            type="button"
            onClick={() => toggleLike(currentSong.id)}
            style={{
              background: 'none',
              border: 'none',
              color: likedSongIds.includes(currentSong.id) ? '#1DB954' : '#A1A1AA',
              cursor: 'pointer',
              padding: '6px'
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill={likedSongIds.includes(currentSong.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>

        {/* Filter Input */}
        <div style={{ position: 'relative', width: '240px' }}>
          <input
            type="text"
            placeholder="Search tracks, artists..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '20px',
              padding: '8px 14px 8px 32px',
              color: '#FFFFFF',
              fontSize: '0.8125rem',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#A1A1AA"
            strokeWidth="2.4"
            style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
      </div>

      {/* Spotify Tracklist Table */}
      <div style={{ padding: '0 32px 32px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: '#A1A1AA', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              <th style={{ padding: '10px 12px', width: '40px' }}>#</th>
              <th style={{ padding: '10px 16px' }}>Title</th>
              <th style={{ padding: '10px 16px' }}>Album</th>
              <th style={{ padding: '10px 16px', width: '80px', textAlign: 'right' }}>Duration</th>
            </tr>
          </thead>
          <tbody>
            {filteredSongs.map((song, idx) => {
              const isCurrent = currentSong.id === song.id;
              const isRowPlaying = isCurrent && isPlaying;
              const isLiked = likedSongIds.includes(song.id);

              return (
                <tr
                  key={song.id}
                  onClick={() => handlePlaySong(idx)}
                  style={{
                    backgroundColor: isCurrent ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isCurrent) e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isCurrent) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  {/* # or Play Icon / Equalizer */}
                  <td style={{ padding: '12px 12px', color: isRowPlaying ? '#1DB954' : '#A1A1AA', fontWeight: 600 }}>
                    {isRowPlaying ? (
                      <span style={{ display: 'inline-block', letterSpacing: '-1px', fontWeight: 800 }}>ılılı</span>
                    ) : (
                      idx + 1
                    )}
                  </td>

                  {/* Title & Artwork & Artist */}
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{ width: '42px', height: '42px', position: 'relative', borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
                        <Image
                          src={song.coverArtwork || '/assets/ajnabee-hero-backdrop.jpg'}
                          alt={song.title}
                          fill
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                      <div>
                        <div style={{ color: isCurrent ? '#1DB954' : '#FFFFFF', fontWeight: 600, fontSize: '0.9rem' }}>
                          {song.title}
                        </div>
                        <div style={{ color: '#A1A1AA', fontSize: '0.8rem', marginTop: '2px' }}>
                          {song.artistName}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Album */}
                  <td style={{ padding: '12px 16px', color: '#A1A1AA', fontSize: '0.825rem' }}>
                    {song.albumTitle || 'Oldverse Soundtracks'}
                  </td>

                  {/* Duration & Like */}
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#A1A1AA', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLike(song.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: isLiked ? '#1DB954' : 'transparent',
                          cursor: 'pointer',
                          padding: '2px'
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={isLiked ? 'currentColor' : 'none'} stroke={isLiked ? '#1DB954' : '#71717A'} strokeWidth="2">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                      </button>
                      <span>{song.duration}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Featured Artists Section (Round Spotify Avatars) */}
      <div style={{ padding: '10px 32px 32px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px 0', color: '#FFFFFF' }}>
          Featured Artists &amp; Ensembles
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '20px' }}>
          {artists.map((artist) => (
            <div
              key={artist.id}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                borderRadius: '8px',
                padding: '16px',
                textAlign: 'center',
                transition: 'background-color 0.2s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
              }}
            >
              <div
                style={{
                  width: '120px',
                  height: '120px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  margin: '0 auto 14px',
                  position: 'relative',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
                }}
              >
                <Image
                  src={artist.profileImage || '/assets/ajnabee-hero-backdrop.jpg'}
                  alt={artist.name}
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#FFFFFF', marginBottom: '4px' }}>
                {artist.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#A1A1AA' }}>
                Artist &bull; {artist.genre}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Music Videos Shelf */}
      {musicVideos.length > 0 && (
        <div style={{ padding: '10px 32px 32px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px 0', color: '#FFFFFF' }}>
            Official Music Videos
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {musicVideos.map((mv) => (
              <div
                key={mv.id}
                onClick={() => {
                  if (onPlayVideo) onPlayVideo(mv.videoUrl, mv.title);
                }}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, background-color 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <div style={{ position: 'relative', width: '100%', height: '160px' }}>
                  <Image src={mv.thumbnailUrl} alt={mv.title} fill style={{ objectFit: 'cover' }} />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: 'rgba(0, 0, 0, 0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        backgroundColor: '#FFFFFF',
                        color: '#000000',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    </div>
                  </div>
                  <span style={{ position: 'absolute', right: '8px', bottom: '8px', background: 'rgba(0,0,0,0.8)', color: '#fff', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px' }}>
                    {mv.duration}
                  </span>
                </div>
                <div style={{ padding: '12px 14px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#FFFFFF', marginBottom: '2px' }}>
                    {mv.title}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#A1A1AA' }}>{mv.artistName}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          PERSISTENT SPOTIFY DOCKED PLAYER BAR (FIXED BOTTOM)
          ===================================================================== */}
      <div
        className="spotify-docked-bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '90px',
          backgroundColor: '#181818',
          borderTop: '1px solid #282828',
          zIndex: 190,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          boxSizing: 'border-box',
          boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.8)'
        }}
      >
        {/* Left: Song details */}
        <div className="spotify-player-left" style={{ display: 'flex', alignItems: 'center', gap: '14px', width: '30%', minWidth: '180px' }}>
          <div className="spotify-player-art" style={{ width: '56px', height: '56px', borderRadius: '4px', overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
            <Image
              src={currentSong.coverArtwork || '/assets/ajnabee-hero-backdrop.jpg'}
              alt={currentSong.title}
              fill
              style={{ objectFit: 'cover' }}
            />
          </div>
          <div style={{ overflow: 'hidden', flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {currentSong.title}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#A1A1AA', marginTop: '2px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {currentSong.artistName}
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleLike(currentSong.id)}
            style={{
              background: 'none',
              border: 'none',
              color: likedSongIds.includes(currentSong.id) ? '#FFFFFF' : '#A1A1AA',
              cursor: 'pointer',
              padding: '6px'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill={likedSongIds.includes(currentSong.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>

        {/* Center: Controls & Scrubber */}
        <div className="spotify-player-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '40%', maxWidth: '600px' }}>
          {/* Buttons: Prev, Play/Pause, Next */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '8px' }}>
            <button
              type="button"
              onClick={handlePrevious}
              style={{ background: 'none', border: 'none', color: '#A1A1AA', cursor: 'pointer', padding: '4px' }}
              title="Previous"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="19 20 9 12 19 4 19 20" />
                <line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleTogglePlayPause}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                color: '#000000',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'transform 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.08)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {isPlaying ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={handleNext}
              style={{ background: 'none', border: 'none', color: '#A1A1AA', cursor: 'pointer', padding: '4px' }}
              title="Next"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 4 15 12 5 20 5 4" />
                <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>

          {/* Scrubber Bar */}
          <div className="spotify-player-scrubber" style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', fontSize: '0.72rem', color: '#A1A1AA' }}>
            <span>{formatTime(currentTime)}</span>
            <div
              onClick={handleSeek}
              style={{
                flex: 1,
                height: '4px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                borderRadius: '2px',
                cursor: 'pointer',
                position: 'relative'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, (currentTime / (duration || 1)) * 100)}%`,
                  backgroundColor: '#FFFFFF',
                  borderRadius: '2px',
                  position: 'relative'
                }}
              />
            </div>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume & Format Info */}
        <div className="spotify-player-right" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', width: '30%', minWidth: '160px' }}>
          <span style={{ fontSize: '0.72rem', color: '#FFFFFF', fontWeight: 600, background: 'rgba(255, 255, 255, 0.15)', padding: '3px 8px', borderRadius: '4px' }}>
            FREE 320 KBPS
          </span>
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            style={{ background: 'none', border: 'none', color: '#A1A1AA', cursor: 'pointer', padding: '4px' }}
          >
            {isMuted || volume === 0 ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              setVolume(parseFloat(e.target.value));
              if (isMuted) setIsMuted(false);
            }}
            style={{ width: '80px', height: '4px', accentColor: '#FFFFFF', cursor: 'pointer' }}
          />
        </div>
      </div>
    </div>
  );
};
