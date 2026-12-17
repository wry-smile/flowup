import type { Node, NodeAPI, NodeDef } from 'node-red'
import { defaults, type Settings } from '@flowup-internal/ui-vue/showcase/model'
import { traceMessage } from '@runtime-shared/trace'
import { NODE_NAME } from '../constant'

export default function register(RED: NodeAPI) {
  function VueShowcase(this: Node, config: NodeDef & { settings?: Settings }) {
    RED.nodes.createNode(this, config)
    const settings = { ...defaults, ...config.settings }
    this.on('input', (msg, send, done) => {
      this.status({ fill: 'green', shape: 'dot', text: 'normal' })
      msg.payload = {
        ...traceMessage(msg.payload, 'vue'),
        showcase: structuredClone(settings),
      }
      send(msg)
      done()
    })
  }
  RED.nodes.registerType(NODE_NAME, VueShowcase)
}
