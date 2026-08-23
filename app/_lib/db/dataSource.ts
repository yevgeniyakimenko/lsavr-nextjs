import 'reflect-metadata'
import * as mongodb from 'mongodb'
import { DataSource } from 'typeorm'
import { Link } from '@/_lib/entities/Link'

let dataSource: DataSource

export const getDataSource = async () => {
  if (dataSource?.isInitialized) {
    return dataSource
  }

  dataSource = new DataSource({
    type: 'mongodb',
    url: process.env.DATABASE_URL as string,
    synchronize: true, // TypeORM will handle collection creation
    entities: [Link],
    driver: mongodb,
  })

  await dataSource.initialize()
  return dataSource
}
