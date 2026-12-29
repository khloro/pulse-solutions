const siegePanels = {
  'Rainbow Six Siege Unlock All': document.querySelector('#r6-details'),
  'Serenity Cheat': document.querySelector('#serenity-details'),
  'Serenity Lite': document.querySelector('#serenity-lite-details')
};
document.querySelectorAll('.product-card [data-open-product]').forEach(button => button.addEventListener('click', () => {
  const name = button.closest('.product-card').dataset.name;
  for (const [product, panel] of Object.entries(siegePanels)) {
    panel.hidden = name !== product;
    if (!panel.hidden && panel.querySelector('input')) panel.querySelector('input').checked = true;
  }
}));
const siegeMedia = {
  unlock: Array.from({length: 13}, (_, i) => `https://bucket.cheatvault.net/products/r6x-unlock-all/${i + 1}.png`),
  serenity: ['https://bucket.cheatvault.net/products/r6-serenity-cheat/g6.png','https://bucket.cheatvault.net/products/r6-serenity-cheat/1.jpg','https://bucket.cheatvault.net/products/r6-serenity-cheat/2.jpg'],
  lite: ['https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/1.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/2.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/3.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/4.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/5.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/6.jpg','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/7.png','https://bucket.cheatvault.net/products/r6-serenity-lite-cheat/8.png']
};
for (const gallery of document.querySelectorAll('.siege-gallery')) {
  for (const [i, url] of siegeMedia[gallery.dataset.gallery].entries()) {
    const link = document.createElement('button'); link.type = 'button'; link.className = 'gallery-thumb'; link.setAttribute('aria-label', `Enlarge product screenshot ${i + 1}`);
    const image = document.createElement('img'); image.src = url; image.alt = `Product screenshot ${i + 1}`; image.loading = 'lazy'; link.append(image); gallery.append(link); link.addEventListener('click', () => openSharedGallery(gallery, i, link));
  }
}

function openSharedGallery(gallery, index, opener) {
  galleryItems = [...gallery.querySelectorAll('img')].map(image => [image.src, image.alt]);
  galleryOpener = opener;
  showGallery(index);
  galleryViewer.hidden = false;
  galleryViewer.querySelector('.gallery-close').focus();
}
