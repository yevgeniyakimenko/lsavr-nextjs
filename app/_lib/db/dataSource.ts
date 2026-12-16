import 'reflect-metadata'
import * as mongodb from 'mongodb'
import { DataSource } from 'typeorm'
import { Link } from '@/_lib/entities/Link'
import { Pairing } from '@/_lib/entities/Pairing'
import { RateLimit } from '@/_lib/entities/RateLimit'

const globalForTypeOrm = globalThis as unknown as {
  typeormDataSource?: DataSource
  typeormInitPromise?: Promise<DataSource>
}

export const getDataSource = async (): Promise<DataSource> => {
  if (globalForTypeOrm.typeormDataSource?.isInitialized) {
    return globalForTypeOrm.typeormDataSource
  }

  if (globalForTypeOrm.typeormInitPromise) {
    return globalForTypeOrm.typeormInitPromise
  }

  const dataSource = new DataSource({
    type: 'mongodb',
    url: process.env.DATABASE_URL as string,
    synchronize: true, // TypeORM will handle collection creation
    entities: [Link, Pairing, RateLimit],
    driver: mongodb,
  })

  globalForTypeOrm.typeormInitPromise = (async () => {
    try {
      await dataSource.initialize()
      globalForTypeOrm.typeormDataSource = dataSource
      return dataSource
    } catch (error) {
      globalForTypeOrm.typeormInitPromise = undefined
      throw error
    }
  })()

  return globalForTypeOrm.typeormInitPromise
}
