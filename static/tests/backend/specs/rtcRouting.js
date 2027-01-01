'use strict';

const assert = require('assert').strict;
const common = require('ep_etherpad-lite/tests/backend/common');
const init = require('../init');
const settings = require('ep_etherpad-lite/node/utils/Settings');

// Resolves with the first RTC_MESSAGE the socket receives, or null if none arrives in time.
const nextRtcMessage = (socket, timeoutMs = 2000) => new Promise((resolve) => {
  let timeout = null;
  const onMessage = (msg) => {
    if (msg == null || msg.type !== 'COLLABROOM' || msg.data == null) return;
    if (msg.data.type !== 'RTC_MESSAGE') return;
    clearTimeout(timeout);
    socket.off('message', onMessage);
    resolve(msg.data.payload);
  };
  timeout = setTimeout(() => {
    socket.off('message', onMessage);
    resolve(null);
  }, timeoutMs);
  socket.on('message', onMessage);
});

const sendRtc = (socket, payload) => socket.emit('message', {
  type: 'COLLABROOM',
  component: 'pad',
  data: {type: 'RTC_MESSAGE', payload},
});

describe(__filename, function () {
  let agent;
  const backup = {requireAuthentication: settings.requireAuthentication};
  const sockets = [];

  const join = async (padId) => {
    const res = await agent.get(`/p/${padId}`).expect(200);
    const socket = await common.connect(res);
    sockets.push(socket);
    const {type, data: clientVars} = await common.handshake(socket, padId);
    assert.equal(type, 'CLIENT_VARS');
    return {socket, userId: clientVars.userId};
  };

  before(async function () {
    settings.requireAuthentication = false;
    agent = await init();
  });

  afterEach(async function () {
    while (sockets.length) sockets.pop().close();
  });

  after(async function () {
    settings.requireAuthentication = backup.requireAuthentication;
  });

  it('broadcasts an RTC message to the other users on the pad', async function () {
    const padId = common.randomString();
    const alice = await join(padId);
    const bob = await join(padId);
    const got = nextRtcMessage(bob.socket);
    sendRtc(alice.socket, {data: {type: 'hangup'}});
    const payload = await got;
    assert.ok(payload != null, 'bob should receive the broadcast RTC message');
    assert.equal(payload.from, alice.userId);
    assert.deepEqual(payload.data, {type: 'hangup'});
  });

  it('delivers an addressed RTC message to the named user', async function () {
    const padId = common.randomString();
    const alice = await join(padId);
    const bob = await join(padId);
    const got = nextRtcMessage(bob.socket);
    sendRtc(alice.socket, {to: bob.userId, data: {type: 'offer'}});
    const payload = await got;
    assert.ok(payload != null, 'bob should receive the addressed RTC message');
    assert.equal(payload.from, alice.userId);
    assert.deepEqual(payload.data, {type: 'offer'});
  });

  it('does not deliver an RTC message to a user on another pad', async function () {
    const alice = await join(common.randomString());
    const carol = await join(common.randomString());
    const got = nextRtcMessage(carol.socket, 1000);
    sendRtc(alice.socket, {data: {type: 'hangup'}});
    sendRtc(alice.socket, {to: carol.userId, data: {type: 'offer'}});
    assert.equal(await got, null);
  });
});
