const kib = (value) => value * 1024;

const mediaConfig = {
  originals: 'Source/Assets/Media/Originals',
  prepared: 'Source/Assets/Media/Prepared',
  cache: '.cache/media',
  video: {
    formats: ['webm', 'mp4'],
    maxWidth: 1280,
    maxHeight: 720,
    quality: 30,
    maxBytes: kib(2048),
    decorative: false,
    loop: false,
    maxDuration: null,
    posterTime: 0,
    poster: {
      format: 'webp',
      quality: 82,
      maxBytes: kib(256),
    },
  },
  image: {
    formats: ['webp', 'avif'],
    quality: 82,
    maxWidth: 1920,
    maxHeight: 1920,
    maxBytes: kib(512),
  },
  pixelArt: {
    formats: ['png', 'webp'],
    quality: 100,
    maxWidth: 1024,
    maxHeight: 1024,
    maxBytes: kib(512),
  },
  svg: { maxBytes: kib(100) },
  assets: [],
};

export default mediaConfig;
