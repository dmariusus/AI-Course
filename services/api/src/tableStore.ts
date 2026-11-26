import { TableClient, type TableEntityResult } from '@azure/data-tables'
import { DefaultAzureCredential } from '@azure/identity'
import { applyLessonUpdate, mergeCompletedLessons, parseCompletedLessons, type LessonUpdate } from './progress.js'

type StoredProgress = {
  completedJson: string
  updatedAt: string
}

type StoredProgressResult = TableEntityResult<StoredProgress>

type ProgressSnapshot = {
  completed: string[]
  updatedAt: string | null
}

const rowKey = 'ai-for-everyone'
const maxWriteAttempts = 5
let tableReady: Promise<TableClient> | undefined

export function isStatusCode(error: unknown, statusCode: number): boolean {
  return typeof error === 'object' && error !== null && 'statusCode' in error &&
    (error as { statusCode?: unknown }).statusCode === statusCode
}

export function createTableClient(tableName: string): TableClient {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING
  if (connectionString) return TableClient.fromConnectionString(connectionString, tableName)

  const endpoint = process.env.AZURE_TABLES_ENDPOINT
  if (!endpoint) throw new Error('Configure AZURE_TABLES_ENDPOINT or AZURE_STORAGE_CONNECTION_STRING.')
  return new TableClient(endpoint, tableName, new DefaultAzureCredential())
}

async function getTable(): Promise<TableClient> {
  if (!tableReady) {
    tableReady = (async () => {
      const client = createTableClient(process.env.AZURE_TABLE_NAME || 'CourseProgress')
      await client.createTable()
      return client
    })()
  }
  return tableReady
}

function deserialize(entity: StoredProgressResult): ProgressSnapshot {
  const parsed: unknown = JSON.parse(entity.completedJson)
  const completed = parseCompletedLessons(parsed)
  if (!completed) throw new Error('Stored progress has an invalid completion list.')
  return { completed, updatedAt: entity.updatedAt }
}

async function readEntity(client: TableClient, userKey: string): Promise<StoredProgressResult | null> {
  try {
    return await client.getEntity<StoredProgress>(userKey, rowKey)
  } catch (error) {
    if (isStatusCode(error, 404)) return null
    throw error
  }
}

export async function getProgress(userKey: string): Promise<ProgressSnapshot> {
  const entity = await readEntity(await getTable(), userKey)
  return entity ? deserialize(entity) : { completed: [], updatedAt: null }
}

async function changeProgress(
  userKey: string,
  change: (completed: string[]) => string[],
): Promise<ProgressSnapshot> {
  const client = await getTable()
  for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
    const existing = await readEntity(client, userKey)
    const current = existing ? deserialize(existing).completed : []
    const completed = change(current)
    const updatedAt = new Date().toISOString()
    const entity = {
      partitionKey: userKey,
      rowKey,
      completedJson: JSON.stringify(completed),
      updatedAt,
    }

    try {
      if (existing) {
        await client.updateEntity(entity, 'Replace', { etag: existing.etag })
      } else {
        await client.createEntity(entity)
      }
      return { completed, updatedAt }
    } catch (error) {
      if (isStatusCode(error, 409) || isStatusCode(error, 412)) continue
      throw error
    }
  }
  throw new Error('Progress changed too frequently; retry the update.')
}

export function updateLessonProgress(userKey: string, update: LessonUpdate): Promise<ProgressSnapshot> {
  return changeProgress(userKey, (current) => applyLessonUpdate(current, update))
}

export function importProgress(userKey: string, completed: readonly string[]): Promise<ProgressSnapshot> {
  return changeProgress(userKey, (current) => mergeCompletedLessons(current, completed))
}

export function clearProgress(userKey: string): Promise<ProgressSnapshot> {
  return changeProgress(userKey, () => [])
}
