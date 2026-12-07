/* NEXORA STAR V2.0 — original room effects and optional LiveKit client */
(() => {
  const $ = id => document.getElementById(id);
  let mediaRoom = null, mediaClient = null, mediaBusy = false;
  const giftFX = {
    'Star Gift': { icon: '🌟', title: 'STAR BURST', cls: 'fx-star' },
    'Rose Gift': { icon: '🌹', title: 'ROSE BLOOM', cls: 'fx-rose' },
    'Galaxy Gift': { icon: '🌌', title: 'GALAXY WAVE', cls: 'fx-galaxy' },
    'Crown Gift': { icon: '👑', title: 'ROYAL ARRIVAL', cls: 'fx-crown' }
  };
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  window.showGift = function (event) {
    const host = $('giftOverlay'); if (!host) return;
    const fx = giftFX[event.gift_name] || {icon:event.emoji || '✦',title:'STAR MOMENT',cls:'fx-star'};
    host.hidden = false;
    host.innerHTML = `<div class="gift-cinema ${fx.cls}"><div class="gift-cinema-rays"></div><div class="gift-cinema-orbit orbit-a"></div><div class="gift-cinema-orbit orbit-b"></div><div class="gift-cinema-icon">${fx.icon}</div><div class="gift-cinema-title">${fx.title}</div><div class="gift-cinema-name">${safe(event.sender_name || 'NEXORA MEMBER')} mengirim ${safe(event.gift_name || 'gift')}</div><div class="gift-cinema-sub">+${Number(event.coins || 0).toLocaleString('id-ID')} STAR COINS</div><div class="gift-cinema-sparks">✦　✧　✦　✧　✦</div></div>`;
    clearTimeout(window.__nexoraGiftTimer);
    window.__nexoraGiftTimer = setTimeout(() => { host.hidden = true; host.innerHTML = ''; }, 4300);
  };

  async function loadServerGiftCatalog() {
    const host = document.querySelector('.gift-catalog'); if (!host) return;
    try {
      const response = await fetch('/api/gifts/catalog');
      if (!response.ok) return;
      const items = await response.json();
      host.innerHTML = items.map((g,i) => `<button class="gift-choice ${i===0?'selected':''}" data-gift="${safe(g.name)}"><span>${safe(g.emoji)}</span><b>${safe(g.name.replace(' Gift',''))}</b><small>${Number(g.coins).toLocaleString('id-ID')} coins</small></button>`).join('');
      host.querySelectorAll('[data-gift]').forEach(btn => btn.addEventListener('click', () => {
        host.querySelectorAll('.gift-choice').forEach(x => x.classList.remove('selected'));
        btn.classList.add('selected');
        window.chooseGift(btn.dataset.gift, Number((items.find(x=>x.name===btn.dataset.gift)||{}).coins||0), btn);
      }));
      if (items[0]) window.chooseGift(items[0].name, items[0].coins, host.querySelector('.gift-choice'));
    } catch (error) { console.warn('Gift catalog unavailable', error); }
  }

  async function getMediaRoom() {
    if (mediaRoom && mediaRoom.state === 'connected') return mediaRoom;
    if (mediaBusy) throw new Error('Sedang menghubungkan media room. Coba lagi.');
    mediaBusy = true;
    try {
      if (!window.activeRoom) throw new Error('Masuk ke room terlebih dahulu.');
      const authToken = localStorage.getItem('ns_token');
      const response = await fetch('/api/voice/token', {method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+authToken},body:JSON.stringify({room:'nexora-room-'+window.activeRoom})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Token media gagal dibuat.');
      if (!mediaClient) mediaClient = await import('https://esm.sh/livekit-client@2.15.6');
      mediaRoom = new mediaClient.Room({adaptiveStream:true,dynacast:true});
      mediaRoom.on(mediaClient.RoomEvent.TrackSubscribed, (track, publication, participant) => {
        const element = track.attach(); element.dataset.participant = participant.identity;
        if (track.kind === 'video') { element.className = 'remote-video'; $('liveMedia')?.appendChild(element); }
        else { element.autoplay = true; element.style.display = 'none'; document.body.appendChild(element); }
      });
      mediaRoom.on(mediaClient.RoomEvent.TrackUnsubscribed, track => track.detach().forEach(el => el.remove()));
      mediaRoom.on(mediaClient.RoomEvent.Disconnected, () => { mediaRoom = null; });
      await mediaRoom.connect(data.url, data.token);
      if ($('liveStatus')) $('liveStatus').textContent = 'Terhubung ke media room. Aktifkan mikrofon/kamera sesuai kebutuhan.';
      return mediaRoom;
    } finally { mediaBusy = false; }
  }

  window.toggleLiveMic = async function () {
    try {
      const room = await getMediaRoom();
      const enabled = room.localParticipant.isMicrophoneEnabled;
      await room.localParticipant.setMicrophoneEnabled(!enabled);
      if ($('micToggle')) $('micToggle').textContent = enabled ? '🎙️ Aktifkan mikrofon' : '🔇 Matikan mikrofon';
      if ($('liveStatus')) $('liveStatus').textContent = enabled ? 'Mikrofon dimatikan.' : 'Mikrofon aktif.';
    } catch (e) { if ($('liveStatus')) $('liveStatus').textContent = e.message; else alert(e.message); }
  };

  window.toggleLiveCamera = async function () {
    try {
      const room = await getMediaRoom();
      const enabled = room.localParticipant.isCameraEnabled;
      await room.localParticipant.setCameraEnabled(!enabled);
      if ($('liveMedia')) $('liveMedia').hidden = false;
      if ($('cameraToggle')) $('cameraToggle').textContent = enabled ? '📹 Aktifkan kamera' : '📷 Matikan kamera';
      if ($('liveStatus')) $('liveStatus').textContent = enabled ? 'Kamera dimatikan.' : 'Kamera aktif. Izinkan akses kamera jika diminta.';
      if (!enabled) room.localParticipant.getTrackPublications().forEach(pub => { if (pub.track?.kind === 'video') { const el = pub.track.attach(); el.className='local-video'; $('liveMedia')?.prepend(el); } });
    } catch (e) { if ($('liveStatus')) $('liveStatus').textContent = e.message; else alert(e.message); }
  };

  const originalJoin = window.joinRoom;
  window.joinRoom = async function(id, name) { const result = await originalJoin(id, name); window.activeRoom = Number(id); if ($('liveStatus')) $('liveStatus').textContent='Room siap. Audio/video tersedia jika LiveKit dikonfigurasi.'; return result; };
  const originalLeave = window.leaveRoom;
  window.leaveRoom = async function () {
    if (mediaRoom) { try { await mediaRoom.disconnect(); } catch {} mediaRoom = null; }
    if ($('liveMedia')) { $('liveMedia').innerHTML=''; $('liveMedia').hidden=true; }
    if ($('micToggle')) $('micToggle').textContent='🎙️ Aktifkan mikrofon';
    if ($('cameraToggle')) $('cameraToggle').textContent='📹 Aktifkan kamera';
    if ($('liveStatus')) $('liveStatus').textContent='Keluar dari media room.';
    window.activeRoom = null;
    if (originalLeave) return originalLeave();
  };

  document.addEventListener('DOMContentLoaded', loadServerGiftCatalog);
  loadServerGiftCatalog();
})();
