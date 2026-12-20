import axios from "axios"
import fsp from "node:fs/promises"
import path from 'path'
import * as cheerio from 'cheerio'

export default (url, dir = process.cwd(), loadingProcess = () => {}) => {
    const regexpMain = /[^a-zA-Z0-9]+/g
    const result = url.replace(/http:\/\/|https:\/\//, '').replace(regexpMain, '-')
    const fullPath = path.resolve(dir, result + '.html')
    let content = ""
    const dirName = result + '_files/'
    let $

    return axios.get(url)
     .then((response) => { 
      content = response.data
      return fsp.mkdir(path.resolve(dir, dirName), { recursive: true })
    })
     .then(() => {
         $ = cheerio.load(content)
         const images = $('img').map((i, el) => {
         const string = $(el).attr('src')

         const fullURL = new URL(string, url).href

         if (new URL(string, url).origin !== new URL(url).origin) {
           return () => Promise.resolve()
        }
         const noProtocol = fullURL.replace(/http:\/\/|https:\/\//, '')

         const ext = path.extname(noProtocol) // это у нас расширение
         const baseName = noProtocol.slice(0, -ext.length).replace(regexpMain, '-') + ext

         let imgName = `${dirName}${baseName}`
        
         let fileName = path.resolve(dir, imgName)

         $(el).attr('src', imgName)

         return () => { 
          
          loadingProcess(`✔ ${fullURL}`)
          return axios.get(fullURL, { responseType: 'arraybuffer' })
           .then((response) => fsp.writeFile(fileName, response.data)) 
        }
      }).get()
       return images.reduce((acc, request) => {
          return acc.then(() => request())
        }, Promise.resolve())
      
     })
     .then(() => fsp.writeFile(fullPath, $.html(), 'utf-8'))
     .then(() => fullPath)
}