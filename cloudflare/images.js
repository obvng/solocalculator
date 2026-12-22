import { PhotonImage } from '@cf-wasm/photon/workerd';
import { imageSize } from 'image-size';

// Private service binding. Only process single-frame, bounded raster images.
const worker = {
  async fetch(request) {
    let image;
    try {
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.length > 10485760) return new Response('too_large', {status:413});
      const {width, height, type} = imageSize(bytes);
      if (!['jpg','png','webp'].includes(type)) throw Error();
      if (!width || !height || width > 12000 || height > 12000 || width * height > 8000000)
        return new Response('dimensions', {status:400});
      const view = new DataView(bytes.buffer);
      if (type === 'png' || type === 'webp') {
        const webp = type === 'webp';
        for (let offset = webp ? 12 : 8; offset+8 <= bytes.length;) {
          const tag = view.getUint32(offset+(webp ? 0 : 4));
          if (tag === 0x6163544c || tag === 0x414e494d || tag === 0x414e4d46)
            return new Response('animated', {status:400});
          const n = view.getUint32(offset+(webp ? 4 : 0),webp);
          offset += webp ? 8+n+(n%2) : 12+n;
        }
      }
      image = PhotonImage.new_from_byteslice(bytes);
      if (image.get_width() !== width || image.get_height() !== height) throw Error();
      const result = type === 'jpg' ? image.get_bytes_jpeg(88) : image.get_bytes();
      if (result.length > 10485760) return new Response('too_large', {status:413});
      return new Response(result, {headers:{'Content-Type':type === 'jpg' ? 'image/jpeg':'image/png'}});
    } catch { return new Response('corrupt',{status:400}); }
    finally { image?.free(); }
  }
};
export default worker;
