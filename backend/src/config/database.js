import { createClient } from '@libsql/client'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))

function createDatabaseFacade(client) {
  const prepare = (sql) => ({
    get: async (...args) => {
      const result = await client.execute({ sql, args })
      return result.rows[0]
    },
    all: async (...args) => {
      const result = await client.execute({ sql, args })
      return result.rows
    },
    run: async (...args) => {
      const result = await client.execute({ sql, args })
      return {
        changes: Number(result.rowsAffected),
        lastInsertRowid: Number(result.lastInsertRowid),
      }
    },
  })

  return {
    prepare,
    executeMultiple: (sql) => client.executeMultiple(sql),
    transaction: async (callback) => {
      const transaction = await client.transaction('write')
      const transactionalDb = createDatabaseFacade(transaction)
      try {
        const result = await callback(transactionalDb)
        await transaction.commit()
        return result
      } catch (error) {
        await transaction.rollback()
        throw error
      }
    },
    close: () => client.close(),
  }
}

export async function openDatabase({ databaseUrl, databaseAuthToken, dbPath }) {
  let url = databaseUrl
  if (!url) {
    const localPath = dbPath === ':memory:' ? null : path.resolve(dbPath)
    if (localPath) fs.mkdirSync(path.dirname(localPath), { recursive: true })
    url = localPath ? pathToFileURL(localPath).href : 'file::memory:'
  }

  const client = createClient({
    url,
    ...(databaseAuthToken ? { authToken: databaseAuthToken } : {}),
  })
  await client.execute('PRAGMA foreign_keys = ON')
  return createDatabaseFacade(client)
}

export function schemaPath() {
  return path.resolve(currentDirectory, '../database/schema.sql')
}
