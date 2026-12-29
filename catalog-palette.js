// Match the printed violet ink to the HWID cover, retaining opaque artwork.
(() => {
  const reference = new Image();
  reference.src = 'images/hwid-pulse.png';

  function sample(image) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(image.naturalWidth, 720);
    canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth);
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const frame = context.getImageData(0, 0, canvas.width, canvas.height);
    const bins = Array.from({length: 256}, () => [0, 0, 0, 0]);
    const data = frame.data;
    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i], green = data[i+1], blue = data[i+2];
      if (blue < red || red - green < 5 || blue - green < 12 || green > blue * .74) continue;
      const bin = bins[blue];
      bin[0]++; bin[1] += red; bin[2] += green; bin[3] += blue;
      total++;
    }
    return {canvas, context, frame, bins, total};
  }

  async function match(image, target) {
    await image.decode();
    const source = sample(image);
    if (!source.total || !target.total) return;
    let rank = 0, cumulative = target.bins[0][0], level = 0;
    const palette = source.bins.map(bin => {
      const midpoint = (rank + bin[0] / 2) / source.total * target.total;
      rank += bin[0];
      while (level < 255 && cumulative < midpoint) cumulative += target.bins[++level][0];
      const color = target.bins[level];
      return color.slice(1).map(sum => sum / (color[0] || 1));
    });
    const data = source.frame.data;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i], green = data[i+1], blue = data[i+2];
      if (blue < red || red - green < 5 || blue - green < 12 || green > blue * .74) continue;
      const color = palette[blue];
      for (let channel = 0; channel < 3; channel++) data[i+channel] = color[channel];
    }
    source.context.putImageData(source.frame, 0, 0);
    source.canvas.toBlob(blob => {
      if (blob) image.src = URL.createObjectURL(blob);
    });
  }

  reference.decode().then(() => {
    const target = sample(reference);
    for (const image of document.querySelectorAll('.game-card img')) {
      if (/\/(hwid-pulse|6m-pulse)\.png$/.test(image.src)) continue;
      match(image, target).catch(() => {});
    }
  }).catch(() => {});
})();
