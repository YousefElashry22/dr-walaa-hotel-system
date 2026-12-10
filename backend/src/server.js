import app from './app.js'
import { config } from './config/environment.js'

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Dar Al-Diyafa API listening on port ${config.port}`)
})
