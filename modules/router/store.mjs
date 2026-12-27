import { createHash } from 'node:crypto'
import { TABLE_NAMES, IoError, identityKey, jsonCopy } from './contract.mjs'

const encodedKey = /^dshk_[a-f0-9]{64}$/i
const windowsDevice = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/i
/** Keep existing file-safe keys and give compound identifiers bounded filenames. */
function diskKey(key) {
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(key) && !encodedKey.test(key) && !windowsDevice.test(key)) return key
  return 'dshk_' + createHash('sha256').update(JSON.stringify(key)).digest('hex')
}
const logicalKey = {
  bindings: value => value.id,
  traces: value => value.key,
  deliveries: value => value.deliveryId,
  cursors: value => value.sessionId,
  audit: value => identityKey(value.kind, value.id, value.state),
}

// Transient indexes contain keys and sort fields, never message bodies. Rebuild from
// durable records on first enumeration, update only after a successful put.
function reference(table, row) {
  return table === 'bindings' ? row.sessionId : table === 'traces' ? row.traceId : row.bufferId
}
function setMember(groups, field, key, add) {
  if (!field) return
  if (add) {
    let keys = groups.get(field)
    if (!keys) { keys = new Set(); groups.set(field, keys) }
    keys.add(key)
  } else {
    const keys = groups.get(field)
    if (keys?.delete(key) && !keys.size) groups.delete(field)
  }
}
class IndexedStore {
  indexes = new Map()
  seed(table, rows) {
    if ((table === 'traces' || table === 'deliveries' || table === 'bindings') && !this.indexes.has(table)) {
      this.indexes.set(table, { byKey: new Map(), byReference: new Map(), pending: new Map() })
      for (const [key, row] of rows) this.record(table, key, row)
    }
    return rows
  }
  record(table, key, row) {
    const index = this.indexes.get(table)
    if (!index) return
    const prior = index.byKey.get(key)
    const ref = reference(table, row)
    const pending = row.state === 'pending' || table === 'traces' && row.state === 'admitting' ? row.bindingId : undefined
    const { bindingId, createdAt } = row
    if (prior && prior.ref === ref && prior.pending === pending && prior.bindingId === bindingId && prior.createdAt === createdAt) return
    if (prior?.ref !== ref) {
      setMember(index.byReference, prior?.ref, key, false)
      setMember(index.byReference, ref, key, true)
    }
    if (prior?.pending !== pending) {
      setMember(index.pending, prior?.pending, key, false)
      setMember(index.pending, pending, key, true)
    }
    index.byKey.set(key, { ref, pending, bindingId, createdAt })
  }
  indexFor(table) {
    if (!this.indexes.has(table)) this.seed(table, this.entries(table))
    return this.indexes.get(table)
  }
  recordCount(table) { return this.indexFor(table).byKey.size }
  hasSession(sessionId) { return this.indexFor('bindings').byReference.has(sessionId) }
  sessionBindings(sessionId) {
    const keys = this.indexFor('bindings').byReference.get(sessionId) ?? []
    return Array.from(keys, key => this.get('bindings', key)).filter(b => b?.sessionId === sessionId)
  }
  historyEntries(table) {
    return table === 'traces' || table === 'deliveries' ? this.indexFor(table).byKey : this.entries(table)
  }
  pendingCount(table, bindingId) { return this.indexFor(table).pending.get(bindingId)?.size ?? 0 }
  pendingRows(table, bindingId) {
    const keys = this.indexFor(table).pending.get(bindingId) ?? []
    return Array.from(keys, key => [key, this.get(table, key)])
  }
  byReference(table, id) {
    const keys = this.indexFor(table).byReference.get(id)
    if (keys?.size !== 1) return
    const key = keys.values().next().value
    const row = this.get(table, key)
    if (row && reference(table, row) === id) return [key, row]
  }
}

/** Deterministic test store; production uses DomainStore and never silently falls back to memory. */
export class MemoryStore extends IndexedStore {
  constructor(seed = {}) { super(); this.tables = new Map(TABLE_NAMES.map(name => [name, new Map(Object.entries(jsonCopy(seed[name] ?? {})))])) }
  get(table, key) { const value = this.tables.get(table)?.get(key); return value === undefined ? undefined : jsonCopy(value) }
  entries(table) { return this.seed(table, [...this.tables.get(table).entries()].map(([key, value]) => [key, jsonCopy(value)])) }
  async put(table, key, value) {
    if (!this.tables.has(table)) throw new IoError('UNKNOWN_TABLE', table)
    const row = jsonCopy(value)
    this.tables.get(table).set(key, row)
    this.record(table, key, row)
  }
  async close() {}
  snapshot() { return jsonCopy(Object.fromEntries([...this.tables].map(([name, values]) => [name, Object.fromEntries(values)]))) }
}
/** storageDomain handle adapter. Every write resolves only after the backend accepts it. */
export class DomainStore extends IndexedStore {
  constructor(domain, spec) { super(); this.domain = domain; this.spec = spec }
  get(table, key) {
    const value = this.domain.table(table).get(diskKey(key))
    return value === undefined ? undefined : jsonCopy(value)
  }
  entries(table) {
    return this.seed(table, [...this.domain.table(table).entries()].map(([key, value]) => [
      encodedKey.test(key) ? logicalKey[table](value) : key, jsonCopy(value),
    ]))
  }
  async put(table, key, value) {
    const schema = this.spec?.tables[table]?.valueSchema
    const row = schema ? schema.parse(jsonCopy(value)) : jsonCopy(value)
    await this.domain.table(table).put(diskKey(key), row)
    this.record(table, key, row)
  }
  close() { return this.domain.close() }
}
