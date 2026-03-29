import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { Link } from '../entities/Link'

let dataSource: DataSource

export const getDataSource = async () => {
  if (dataSource && dataSource.isInitialized) {
    return dataSource
  }

  dataSource = new DataSource({
    type: 'mongodb',
    url: process.env.DATABASE_URL as string,
    synchronize: true, // TypeORM will handle collection creation
    entities: [Link],
  })

  await dataSource.initialize()
  return dataSource
}
