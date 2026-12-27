/* Aether Strike — WebSocket multiplayer bridge.
   If a WS server URL is configured (?ws=wss://host or localStorage
   aether_ws_url or window.AETHER_WS_URL), HOST/JOIN use the dedicated
   server in /server instead of PeerJS. Otherwise PeerJS P2P fallback
   in multiplayer.js stays active. Same message protocol either way. */
(function wsBridge() {
  var params = new URLSearchParams(window.location.search);
  var WS_URL = params.get('ws') || window.AETHER_WS_URL ||
    (function () { try { return localStorage.getItem('aether_ws_url'); } catch (e) { return null; } })();
  if (!WS_URL) return; // PeerJS fallback

  var sock = null;
  function wsSendRaw(obj) {
    if (sock && sock.readyState === 1) { try { sock.send(JSON.stringify(obj)); } catch (e) {} }
  }
  // Route existing game messages through the server relay.
  mpSend = function (msg) { wsSendRaw({ to: mp.role === 'host' ? 'all' : 'host', msg: msg }); };
  mpBroadcast = function (msg, exceptId) {
    wsSendRaw({ to: mp.role === 'host' ? 'all' : 'host', except: exceptId || null, msg: msg });
  };
  mpSendTo = function (id, msg) { wsSendRaw({ to: id, msg: msg }); };

  function connect(code, wantHost) {
    if (mp.role || mp.connecting) return;
    mpMyName();
    mp.connecting = true; mp.code = code; mpSetConnectedUI();
    mpStatus('Connecting to game server… room ' + code, '');
    try { sock = new WebSocket(WS_URL); }
    catch (e) { mp.connecting = false; mpStatus('❌ Bad server URL: ' + e.message, 'err'); mpSetConnectedUI(); return; }
    var timeout = setTimeout(function () {
      if (mp.connecting) { mpStatus('❌ Server join timed out. Single player ready — DEPLOY.', 'err'); mpDisconnect(); }
    }, 12000);
    sock.onopen = function () {
      wsSendRaw({ t: '__join', room: code, name: mp.name, wantHost: !!wantHost, seed: SEED });
    };
    sock.onmessage = function (ev) {
      var data; try { data = JSON.parse(ev.data); } catch (e) { return; }
      if (data.t === '__welcome') {
        clearTimeout(timeout);
        mp.role = data.role; mp.myId = data.role === 'host' ? 'host' : data.id;
        mp.connecting = false;
        if (mp.role === 'guest') {
          wsSendRaw({ to: 'host', msg: { t: 'hello', name: mp.name, hero: selectedHero,
            petType: pet.type, petName: pet.name, x: playerPos.x, y: playerPos.y, z: playerPos.z } });
          mpStatus('Connected via server — loading the same world (seed check)…', 'ok');
        } else {
          mpStatus('✅ Hosting room ' + mp.code + ' on game server — share the code, friends join the SAME world (seed ' + SEED + '). Then DEPLOY!', 'ok');
          sysChat('Hosting room ' + mp.code + ' (server) — seed ' + SEED);
        }
        mpSetConnectedUI();
        return;
      }
      if (data.t === '__error') {
        clearTimeout(timeout); mp.connecting = false;
        mpStatus('❌ ' + (data.text || 'Server error'), 'err'); mpSetConnectedUI(); return;
      }
      if (data.t === '__leave') {
        if (mp.role === 'host') { mpBroadcast({ t: 'leave', id: data.id }, data.id); mpRemovePlayer(data.id, true); }
        else if (data.id === 'host') mpDisconnect('Host left — you are now single player in this world.');
        return;
      }
      if (data.msg) mpOnData(data.msg, data.from || 'host');
    };
    sock.onclose = function () {
      if (mp.role) mpDisconnect('Server connection closed — single player in this world.');
      else if (mp.connecting) { clearTimeout(timeout); mp.connecting = false; mpSetConnectedUI(); }
    };
    sock.onerror = function () {};
    mp.peer = { destroy: function () { try { sock.close(); } catch (e) {} } };
  }

  mpHost = function () { connect(mpRoomCode(), true); };
  mpJoin = function (rawCode) {
    var code = mpParseCode(rawCode != null ? rawCode : $('joinInput').value);
    if (!code) { mpStatus('Enter a room code (e.g. K7PX2Q) or paste the invite, then JOIN.', 'err'); $('joinInput').focus(); return; }
    connect(code, false);
  };
  window.__aetherWsUrl = WS_URL;
})();
