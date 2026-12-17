import { NODE_NAME } from '../constant'
import type { Node, NodeAPI, NodeDef } from 'node-red'
import { defaults, type Settings } from '../model'
export default function register(RED: NodeAPI) {
  function ReactShowcase(this: Node, config: NodeDef & { settings: Settings }) {
    RED.nodes.createNode(this, config)
    this.on('input', (msg, send, done) => {
      msg.payload = structuredClone(config.settings ?? defaults)
      send(msg)
      done()
    })
  }
  RED.nodes.registerType(NODE_NAME, ReactShowcase)
}
