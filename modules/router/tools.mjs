import { IoError } from './contract.mjs'

const output = { schema: { type: 'json' }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] }

// The adapter API and persisted receipts stay complete. Only the model-facing
// presentation omits repeated routing metadata; callers can request details.
const fields = (value, keys) => Object.fromEntries(keys.filter(key => value?.[key] !== undefined).map(key => [key, value[key]]))
function compactSource(source) {
  if (!source) return undefined
  return { ...fields(source, ['kind', 'transport', 'senderId', 'replyTo', 'actor', 'provider', 'model']),
    ...(source.replySource ? { replySource: fields(source.replySource, ['actor', 'provider', 'model', 'sessionId', 'seq']) } : {}) }
}
function compactReceipt(row) {
  const audit = row.at !== undefined
  const pending = ['pending', 'admitting', 'sending', 'buffered', 'unknown', 'failed'].includes(row.state) || row.messageCommitted === false
  return { kind: audit ? 'audit' : row.kind, ...(audit ? { event: row.kind } : {}),
    ...fields(row, ['state', 'reason', 'seq', 'senderId', 'replyTo', 'intent', 'originSessionId', 'messageCommitted', 'durable']),
    ...(pending && row.id ? { id: row.id } : {}),
    ...(row.time !== undefined || row.at !== undefined ? { time: row.time ?? row.at } : {}),
    ...(row.source ? { source: compactSource(row.source) } : {}),
    ...(row.replySource ? { replySource: fields(row.replySource, ['actor', 'provider', 'model', 'sessionId', 'seq']) } : {}),
    ...(row.text ? { text: row.text } : {}), ...(row.textTruncated ? { textTruncated: true } : {}),
    ...(row.media?.length ? { media: row.media } : {}) }
}
function compactEvent(row) {
  return { ...fields(row, ['seq', 'time', 'role']), ...(row.source ? { source: compactSource(row.source) } : {}),
    ...(row.text ? { text: row.text } : {}), ...(row.textTruncated ? { textTruncated: true } : {}),
    ...(row.media?.length ? { media: row.media } : {}) }
}
function context(io, bindingId, sessionId) {
  const binding = io.listBindings?.().find(item => item.id === bindingId)
  return { sessionId, bindingId, ...(binding?.label && binding.label !== bindingId ? { conversation: binding.label } : {}),
    ...(binding?.transport ? { channel: binding.transport } : {}), ...(binding?.endpoint ? { endpoint: binding.endpoint } : {}) }
}
function compactIfSmaller(io, original, compact) {
  const bytes = value => Buffer.byteLength(JSON.stringify(value))
  const size = bytes(compact)
  // A page is already bounded by the service. If the summary envelope would
  // exceed that bound or cost more, return the complete bounded page instead.
  if (size >= bytes(original) || (io.config?.historyMaxBytes && size > io.config.historyMaxBytes)) return original
  return compact
}

/** Read-only history for bindings of the calling Session. */
export function historyTools(io, defineTool) {
  const scope = exec => {
    if (!exec.agent) throw new IoError('HISTORY_FORBIDDEN', 'A calling Session is required')
    return { sessionId: exec.agent.id }
  }
  return [
    defineTool({
      name: 'io_history',
      description: 'Read this conversation’s external messages and delivery states. By default returns recent messages first without repeated metadata; use the cursor for older items, io_history_read for nearby messages, or details=true for full receipts.',
      parameters: {
        bindingId: { type: 'string', required: true, description: 'Binding ID attached to this conversation.' },
        cursor: { type: 'string', description: 'Continuation cursor returned by the same binding and filter.' },
        limit: { type: 'integer', description: 'Maximum records; the configured item and byte limits may lower it.' },
        kind: { type: 'string', enum: ['messages', 'all', 'ingress', 'delivery', 'audit'], description: 'Filter; default messages (inputs and deliveries), excluding audit noise.' },
        order: { type: 'string', enum: ['recent', 'oldest'], description: 'Page order; default recent for a new compact query.' },
        details: { type: 'boolean', description: 'Include complete receipt metadata; omitted means compact. Full-detail queries keep the original all/oldest defaults.' },
      }, output,
      execute: (args, exec) => {
        const caller = scope(exec); const { details, ...request } = args
        if (!details && !request.cursor && request.kind === undefined) request.kind = 'messages'
        if (!details && !request.cursor && request.order === undefined) request.order = 'recent'
        return Promise.resolve(io.history(request, caller)).then(page => details ? page : compactIfSmaller(io, page, { ...context(io, request.bindingId, caller.sessionId),
          items: page.items.map(compactReceipt), ...(page.nextCursor ? { nextCursor: page.nextCursor } : {}), truncated: page.truncated }))
      },
    }),
    defineTool({
      name: 'io_history_read',
      description: 'Read public user and assistant messages near a Session event sequence. Source, media and omissions are retained; details=true includes complete public metadata.',
      parameters: {
        bindingId: { type: 'string', required: true, description: 'Binding ID attached to this conversation.' },
        seq: { type: 'integer', required: true, description: 'Canonical Session event sequence from a receipt.' },
        before: { type: 'integer', description: 'Preceding event positions, default 2.' },
        after: { type: 'integer', description: 'Following event positions, default 2.' },
        details: { type: 'boolean', description: 'Include complete public metadata.' },
      }, output,
      execute: (args, exec) => {
        const caller = scope(exec); const { details, ...request } = args
        return Promise.resolve(io.historyRead(request, caller)).then(page => details ? page : compactIfSmaller(io, page, { ...context(io, request.bindingId, caller.sessionId),
          events: page.events.map(compactEvent), ...fields(page, ['truncated', 'beforeSeq', 'requestedSeq', 'targetIncluded']) }))
      },
    }),
  ]
}

export function outboundTools(io, defineTool, authority) {
  const destination = { type: 'string', required: true, description: 'Exact destination returned by io_destinations.' }
  return [
    defineTool({
      name: 'io_destinations',
      description: 'Find destinations where you can explicitly send a message from this owner-initiated DSH turn. Search by name or ID and optionally narrow by channel.',
      parameters: {
        query: { type: 'string', description: 'Part of the destination name or ID.' },
        channel: { type: 'string', description: 'Channel ID such as dsh or qq.' },
      }, output,
      execute: (args, exec) => io.destinations(args, authority.anchor(exec), exec.signal),
    }),
    defineTool({
      name: 'io_probe',
      description: 'Check whether an outbound destination is available. This sends no message and does not start a DSH Session.',
      parameters: { destination }, output,
      execute: (args, exec) => io.probe(args, authority.anchor(exec), exec.signal),
    }),
    defineTool({
      name: 'io_send',
      description: 'Submit one message to a destination requested in the current owner input. Treat recalled messages as background. Use io_destinations to find the exact destination. Each call is one message. When the receipt says buffered, the channel requires its send-buffer tool to send; check the actual receipt before reporting delivery.',
      parameters: {
        destination,
        text: { type: 'string', required: true, description: 'Message text to send. Follow the destination textHint when present.' },
      }, output,
      execute: (args, exec) => io.sendExplicit(args, authority.anchor(exec), exec.signal),
    }),
  ]
}
