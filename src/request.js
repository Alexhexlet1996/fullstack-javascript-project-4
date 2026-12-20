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
         const images = $('img, script, link').map((i, el) => {
         const tagName = el.tagName.toLowerCase()
         if(!$(el).attr(obj.dispatcher(tagName))) {  
          return () => Promise.resolve() 
        }
         const string = $(el).attr(obj.dispatcher(tagName)) // вот тут мы получаем нужный атрибут

         const fullURL = new URL(string, url).href

         if (new URL(string, url).origin !== new URL(url).origin) {  //вот тут проверяем его на локальный домен
           return () => Promise.resolve()                            // тут же начинаем готовить подготовку имени для замены в HTML
        }
         const noProtocol = fullURL.replace(/http:\/\/|https:\/\//, '')
         
         const ext = path.extname(noProtocol)
         let baseName // это у нас расширение
         if(ext === '') {
          baseName = noProtocol.replace(regexpMain, '-') + '.html'
         }
         else {
          baseName = noProtocol.slice(0, -ext.length).replace(regexpMain, '-') + ext
         }
         
         let imgName = `${dirName}${baseName}` // вот тут получаем строку для замены в HTML
        
         let fileName = path.resolve(dir, imgName)

         $(el).attr(obj.dispatcher(tagName), imgName)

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

function dispatcher (item) {
  return obj[item]
} 

let obj = {
dispatcher,
img: 'src',
link: 'href',
script: 'src'
} 

