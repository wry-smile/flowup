import assert from 'node:assert/strict'
import test from 'node:test'
import { releaseChannel } from './channel.mjs'

test('only a matching stable tag updates latest', () => {
  assert.equal(releaseChannel('3.0.0', 'v3.0.0'), 'latest')
  assert.equal(releaseChannel('3.0.0-rc.0', 'v3.0.0-rc.0'), 'next')
  assert.throws(() => releaseChannel('3.0.0-rc.0', 'v3.0.0'), /Expected Git tag/)
  assert.throws(() => releaseChannel('3.0.0-beta.1', 'v3.0.0-beta.1'), /Expected a stable/)
})
