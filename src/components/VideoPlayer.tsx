"use client";

interface Props {
  mp4: string;
  webm?: string;
  thumbnail: string;
  name: string;
}

export default function VideoPlayer({ mp4, webm, thumbnail, name }: Props) {
  return (
    <video
      controls
      poster={thumbnail}
      className="w-full rounded-lg bg-black"
      preload="none"
    >
      {webm && <source src={webm} type="video/webm" />}
      <source src={mp4} type="video/mp4" />
      <p className="text-gray-400 text-sm p-4">Your browser does not support video playback.</p>
    </video>
  );
}
