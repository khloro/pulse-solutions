(() => {
  const badge = document.querySelector('#discord-online');
  if (!badge) return;
  async function refresh() {
    try {
      const response = await fetch('https://discord.com/api/guilds/1076746383421358140/widget.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Discord widget unavailable');
      const widget = await response.json();
      if (!Number.isInteger(widget.presence_count) || widget.presence_count < 0) throw new Error('Invalid count');
      badge.querySelector('b').textContent = widget.presence_count.toLocaleString();
      badge.hidden = false;
    } catch { badge.hidden = true; }
  }
  refresh();
  setInterval(refresh, 5 * 60 * 1000);
})();
